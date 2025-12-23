const db = require('../config/database');
const { auditLog } = require('../middleware/auditLog');

// Create sale order (POS)
exports.createSaleOrder = async (req, res) => {
  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');

    const {
      customerId,
      items, // [{productId, quantity, price, discountPercent}]
      discountAmount = 0,
      discountPercent = 0,
      paymentMethod,
      paidAmount,
      notes,
      invoiceType = 'retail'
    } = req.body;

    if (!items || items.length === 0) {
      throw new Error('Đơn hàng phải có ít nhất 1 sản phẩm');
    }

    // Generate invoice number
    const invoiceNumber = `HD${Date.now()}`;

    // Check stock and calculate totals - BATCH QUERIES to avoid N+1
    let subtotal = 0;
    const allowNegativeStock = process.env.ALLOW_NEGATIVE_STOCK === 'true';

    // Separate variants and regular products
    const variantItems = items.filter(item => item.variantId);
    const regularItems = items.filter(item => !item.variantId);
    const variantIds = variantItems.map(item => item.variantId);
    const productIds = regularItems.map(item => item.productId);

    // Batch check stock for variants
    let variantStockMap = new Map();
    if (variantIds.length > 0) {
      const variantStockResult = await client.query(
        'SELECT id, stock_quantity as quantity FROM product_variants WHERE id = ANY($1::int[])',
        [variantIds]
      );
      variantStockResult.rows.forEach(row => {
        variantStockMap.set(row.id, row.quantity);
      });
    }

    // Batch check stock for regular products
    let productStockMap = new Map();
    if (productIds.length > 0) {
      const productStockResult = await client.query(
        'SELECT product_id, quantity FROM inventory WHERE product_id = ANY($1::int[])',
        [productIds]
      );
      productStockResult.rows.forEach(row => {
        productStockMap.set(row.product_id, row.quantity);
      });
    }

    // Batch get product names for error messages (only if needed)
    let productNameMap = new Map();
    let variantNameMap = new Map();
    const needProductNames = !allowNegativeStock && (variantIds.length > 0 || productIds.length > 0);
    
    if (needProductNames && productIds.length > 0) {
      const productNameResult = await client.query(
        'SELECT id, name FROM products WHERE id = ANY($1::int[])',
        [productIds]
      );
      productNameResult.rows.forEach(row => {
        productNameMap.set(row.id, row.name);
      });
    }

    if (needProductNames && variantIds.length > 0) {
      const variantNameResult = await client.query(
        'SELECT v.id, v.variant_name, p.name as product_name FROM product_variants v JOIN products p ON v.product_id = p.id WHERE v.id = ANY($1::int[])',
        [variantIds]
      );
      variantNameResult.rows.forEach(row => {
        variantNameMap.set(row.id, { variant: row.variant_name, product: row.product_name });
      });
    }

    // Validate stock and calculate totals
    for (const item of items) {
      let stockQuantity = 0;
      if (item.variantId) {
        stockQuantity = variantStockMap.get(item.variantId) || 0;
      } else {
        stockQuantity = productStockMap.get(item.productId) || 0;
      }

      if (stockQuantity < item.quantity) {
        if (!allowNegativeStock) {
          let productName;
          if (item.variantId) {
            const nameData = variantNameMap.get(item.variantId);
            productName = nameData ? `${nameData.product} - ${nameData.variant}` : 'Sản phẩm';
          } else {
            productName = productNameMap.get(item.productId) || 'Sản phẩm';
          }
          throw new Error(`Sản phẩm "${productName}" không đủ hàng trong kho (còn ${stockQuantity}, cần ${item.quantity})`);
        }
      }

      // Calculate item total
      const itemDiscount = (item.price * item.quantity * (item.discountPercent || 0)) / 100;
      const itemTotal = (item.price * item.quantity) - itemDiscount;
      subtotal += itemTotal;
    }

    // Calculate totals with per-item VAT
    let totalVatAmount = 0;
    const orderDiscount = discountAmount || (subtotal * discountPercent / 100);
    const afterDiscount = subtotal - orderDiscount;
    
    // Calculate VAT based on each item's VAT percentage
    for (const item of items) {
      const itemDiscount = (item.price * item.quantity * (item.discountPercent || 0)) / 100;
      const itemSubtotal = (item.price * item.quantity) - itemDiscount;
      const itemVat = itemSubtotal * ((item.vatPercent ?? 0) / 100);
      totalVatAmount += itemVat;
    }
    
    const vatAmount = totalVatAmount;
    const totalAmount = afterDiscount + vatAmount;

    const paymentStatus = paidAmount >= totalAmount ? 'paid' : (paidAmount > 0 ? 'partial' : 'pending');

    // Create sales order
    const saleResult = await client.query(`
      INSERT INTO sales_orders 
        (invoice_number, customer_id, subtotal, discount_amount, discount_percent, 
         vat_amount, total_amount, payment_status, payment_method, paid_amount, 
         notes, invoice_type, created_by)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
      RETURNING *
    `, [invoiceNumber, customerId, subtotal, orderDiscount, discountPercent,
        vatAmount, totalAmount, paymentStatus, paymentMethod, paidAmount,
        notes, invoiceType, req.user.id]);

    const saleOrderId = saleResult.rows[0].id;

    // Insert sale items - BATCH INSERT using unnest
    const itemData = items.map(item => {
      const itemDiscount = (item.price * item.quantity * (item.discountPercent || 0)) / 100;
      const itemTotal = (item.price * item.quantity) - itemDiscount;
      return {
        saleOrderId,
        productId: item.productId,
        variantId: item.variantId || null,
        quantity: item.quantity,
        price: item.price,
        discountPercent: item.discountPercent || 0,
        discountAmount: itemDiscount,
        vatPercent: item.vatPercent ?? 0,
        amount: itemTotal
      };
    });

    if (itemData.length > 0) {
      await client.query(`
        INSERT INTO sales_order_items 
          (sales_order_id, product_id, variant_id, quantity, price, discount_percent, discount_amount, vat_percent, amount)
        SELECT * FROM UNNEST(
          $1::int[], $2::int[], $3::int[], $4::int[], $5::numeric[], 
          $6::numeric[], $7::numeric[], $8::numeric[], $9::numeric[]
        )
      `, [
        itemData.map(d => d.saleOrderId),
        itemData.map(d => d.productId),
        itemData.map(d => d.variantId),
        itemData.map(d => d.quantity),
        itemData.map(d => d.price),
        itemData.map(d => d.discountPercent),
        itemData.map(d => d.discountAmount),
        itemData.map(d => d.vatPercent),
        itemData.map(d => d.amount)
      ]);
    }

    // Batch update inventory - variants using unnest
    if (variantItems.length > 0) {
        await client.query(`
        UPDATE product_variants pv
        SET stock_quantity = stock_quantity - u.quantity,
            updated_at = CURRENT_TIMESTAMP
        FROM UNNEST($1::int[], $2::int[]) AS u(id, quantity)
        WHERE pv.id = u.id
      `, [
        variantItems.map(v => v.variantId),
        variantItems.map(v => v.quantity)
      ]);
    }

    // Batch update inventory - regular products using unnest
    if (regularItems.length > 0) {
        await client.query(`
        UPDATE inventory inv
        SET quantity = inv.quantity - u.quantity,
            last_updated = CURRENT_TIMESTAMP
        FROM UNNEST($1::int[], $2::int[]) AS u(product_id, quantity)
        WHERE inv.product_id = u.product_id
      `, [
        regularItems.map(p => p.productId),
        regularItems.map(p => p.quantity)
      ]);
    }

    // Create transaction record
    if (paidAmount > 0) {
      const transactionNumber = `TT${Date.now()}`;
      await client.query(`
        INSERT INTO transactions 
          (transaction_number, transaction_type, ref_type, ref_id, amount, payment_method, description, created_by)
        VALUES ($1, 'sale', 'sales_order', $2, $3, $4, $5, $6)
      `, [transactionNumber, saleOrderId, paidAmount, paymentMethod, `Thanh toán đơn hàng ${invoiceNumber}`, req.user.id]);
    }

    // Update customer debt if applicable
    if (customerId && paidAmount < totalAmount) {
      await client.query(`
        UPDATE customers 
        SET current_debt = current_debt + $1
        WHERE id = $2
      `, [totalAmount - paidAmount, customerId]);
    }

    await client.query('COMMIT');

    // Audit log
    await auditLog(req.user.id, 'CREATE', 'sales_order', saleOrderId, null, saleResult.rows[0], req);

    res.status(201).json(saleResult.rows[0]);
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Create sale order error:', error);
    res.status(500).json({ message: error.message || 'Lỗi tạo đơn hàng' });
  } finally {
    client.release();
  }
};

// Get sale order by ID
exports.getSaleOrder = async (req, res) => {
  try {
    const { id } = req.params;

    const orderResult = await db.query(`
      SELECT so.*, c.name as customer_name, c.phone as customer_phone, c.address as customer_address,
             u.full_name as created_by_name
      FROM sales_orders so
      LEFT JOIN customers c ON so.customer_id = c.id
      LEFT JOIN users u ON so.created_by = u.id
      WHERE so.id = $1
    `, [id]);

    if (orderResult.rows.length === 0) {
      return res.status(404).json({ message: 'Không tìm thấy đơn hàng' });
    }

    const itemsResult = await db.query(`
      SELECT soi.*, 
             p.name as product_name,
             p.sku, 
             p.unit,
             p.image_url,
             CASE 
               WHEN soi.variant_id IS NOT NULL THEN p.name || ' - ' || pv.variant_name
               ELSE p.name
             END as display_name,
             CASE 
               WHEN soi.variant_id IS NOT NULL THEN pv.stock_quantity
               ELSE COALESCE(i.quantity, 0)
             END as stock_quantity
      FROM sales_order_items soi
      JOIN products p ON soi.product_id = p.id
      LEFT JOIN product_variants pv ON soi.variant_id = pv.id
      LEFT JOIN inventory i ON p.id = i.product_id AND soi.variant_id IS NULL
      WHERE soi.sales_order_id = $1
    `, [id]);

    res.json({
      ...orderResult.rows[0],
      items: itemsResult.rows
    });
  } catch (error) {
    console.error('Get sale order error:', error);
    res.status(500).json({ message: 'Lỗi lấy thông tin đơn hàng' });
  }
};

// Get all sales orders with pagination
exports.getSaleOrders = async (req, res) => {
  try {
    const { page = 1, limit = 50, status, startDate, endDate, search } = req.query;
    const offset = (page - 1) * limit;

    let query = `
      SELECT so.*, c.name as customer_name, u.full_name as created_by_name
      FROM sales_orders so
      LEFT JOIN customers c ON so.customer_id = c.id
      LEFT JOIN users u ON so.created_by = u.id
      WHERE 1=1
    `;
    const params = [];
    let paramIndex = 1;

    if (status) {
      query += ` AND so.status = $${paramIndex++}`;
      params.push(status);
    }

    if (startDate) {
      query += ` AND DATE(so.created_at) >= $${paramIndex++}`;
      params.push(startDate);
    }

    if (endDate) {
      query += ` AND DATE(so.created_at) <= $${paramIndex++}`;
      params.push(endDate);
    }

    if (search) {
      query += ` AND (so.invoice_number ILIKE $${paramIndex} OR c.name ILIKE $${paramIndex})`;
      params.push(`%${search}%`);
      paramIndex++;
    }

    query += ` ORDER BY so.created_at DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    params.push(limit, offset);

    const result = await db.query(query, params);

    res.json(result.rows);
  } catch (error) {
    console.error('Get sale orders error:', error);
    res.status(500).json({ message: 'Lỗi lấy danh sách đơn hàng' });
  }
};

// Suspend sale order (giữ đơn hàng)
exports.suspendSaleOrder = async (req, res) => {
  try {
    const { id } = req.params;

    await db.query(
      'UPDATE sales_orders SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
      ['suspended', id]
    );

    await auditLog(req.user.id, 'SUSPEND', 'sales_order', id, null, null, req);

    res.json({ message: 'Đã giữ đơn hàng' });
  } catch (error) {
    console.error('Suspend sale order error:', error);
    res.status(500).json({ message: 'Lỗi giữ đơn hàng' });
  }
};

// Cancel sale order
exports.cancelSaleOrder = async (req, res) => {
  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');

    const { id } = req.params;
    const { reason } = req.body;

    // Get order details
    const orderResult = await client.query('SELECT * FROM sales_orders WHERE id = $1', [id]);
    if (orderResult.rows.length === 0) {
      throw new Error('Không tìm thấy đơn hàng');
    }

    const order = orderResult.rows[0];

    if (order.status === 'cancelled') {
      throw new Error('Đơn hàng đã bị hủy trước đó');
    }

    // Get order items
    const itemsResult = await client.query(
      'SELECT * FROM sales_order_items WHERE sales_order_id = $1',
      [id]
    );

    // Restore inventory
    for (const item of itemsResult.rows) {
      await client.query(
        'UPDATE inventory SET quantity = quantity + $1, last_updated = CURRENT_TIMESTAMP WHERE product_id = $2',
        [item.quantity, item.product_id]
      );
    }

    // Update order status
    await client.query(
      'UPDATE sales_orders SET status = $1, notes = $2, updated_at = CURRENT_TIMESTAMP WHERE id = $3',
      ['cancelled', reason, id]
    );

    // Update customer debt
    if (order.customer_id && order.paid_amount < order.total_amount) {
      await client.query(
        'UPDATE customers SET current_debt = current_debt - $1 WHERE id = $2',
        [order.total_amount - order.paid_amount, order.customer_id]
      );
    }

    await client.query('COMMIT');

    await auditLog(req.user.id, 'CANCEL', 'sales_order', id, order, { status: 'cancelled', reason }, req);

    res.json({ message: 'Đã hủy đơn hàng' });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Cancel sale order error:', error);
    res.status(500).json({ message: error.message || 'Lỗi hủy đơn hàng' });
  } finally {
    client.release();
  }
};

// Get suspended orders
exports.getSuspendedOrders = async (req, res) => {
  try {
    const result = await db.query(`
      SELECT so.*, c.name as customer_name
      FROM sales_orders so
      LEFT JOIN customers c ON so.customer_id = c.id
      WHERE so.status = 'suspended'
      ORDER BY so.updated_at DESC
    `);

    res.json(result.rows);
  } catch (error) {
    console.error('Get suspended orders error:', error);
    res.status(500).json({ message: 'Lỗi lấy danh sách đơn giữ' });
  }
};

// Make payment for sale order
exports.makePayment = async (req, res) => {
  const client = await db.getClient();
  try {
    await client.query('BEGIN');
    const saleId = req.params.id;
    const { amount, paymentMethod, notes } = req.body;

    if (!amount || amount <= 0) {
      return res.status(400).json({ message: 'Số tiền thanh toán không hợp lệ' });
    }

    // Get current sale order
    const saleResult = await client.query(
      'SELECT * FROM sales_orders WHERE id = $1',
      [saleId]
    );

    if (saleResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Không tìm thấy đơn hàng' });
    }

    const sale = saleResult.rows[0];
    const currentPaid = parseFloat(sale.paid_amount || 0);
    const totalAmount = parseFloat(sale.total_amount);
    const remaining = totalAmount - currentPaid;

    if (amount > remaining) {
      await client.query('ROLLBACK');
      return res.status(400).json({ message: 'Số tiền thanh toán vượt quá số nợ' });
    }

    const newPaidAmount = currentPaid + parseFloat(amount);
    let newPaymentStatus = 'pending';
    
    if (newPaidAmount >= totalAmount) {
      newPaymentStatus = 'paid';
    } else if (newPaidAmount > 0) {
      newPaymentStatus = 'partial';
    }

    // Update sales order
    await client.query(
      `UPDATE sales_orders 
       SET paid_amount = $1, payment_status = $2, updated_at = NOW()
       WHERE id = $3`,
      [newPaidAmount, newPaymentStatus, saleId]
    );

    // Insert payment record
    await client.query(
      `INSERT INTO sale_payments 
       (sale_order_id, amount, payment_method, notes, created_by, created_at)
       VALUES ($1, $2, $3, $4, $5, NOW())`,
      [saleId, amount, paymentMethod || 'cash', notes || '', req.user.id]
    );

    // Update customer debt if customer exists
    if (sale.customer_id) {
      await client.query(
        `UPDATE customers 
         SET current_debt = current_debt - $1
         WHERE id = $2`,
        [amount, sale.customer_id]
      );
    }

    await client.query('COMMIT');
    res.json({ 
      message: 'Đã ghi nhận thanh toán',
      paidAmount: newPaidAmount,
      paymentStatus: newPaymentStatus
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Make payment error:', error);
    res.status(500).json({ message: 'Lỗi thanh toán' });
  } finally {
    client.release();
  }
};

// ============ DRAFT ORDERS ============

// Create or update draft order
exports.saveDraftOrder = async (req, res) => {
  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');

    const {
      id, // If provided, update existing draft
      customerId,
      items = [],
      discountAmount = 0,
      discountPercent = 0,
      paymentMethod,
      notes,
      invoiceType = 'retail'
    } = req.body;

    // Calculate totals (no stock check for drafts)
    let subtotal = 0;
    
    for (const item of items) {
      const itemDiscount = (item.price * item.quantity * (item.discountPercent || 0)) / 100;
      const itemTotal = (item.price * item.quantity) - itemDiscount;
      subtotal += itemTotal;
    }

    // Calculate VAT
    let totalVatAmount = 0;
    const orderDiscount = discountAmount || (subtotal * discountPercent / 100);
    const afterDiscount = subtotal - orderDiscount;
    
    for (const item of items) {
      const itemDiscount = (item.price * item.quantity * (item.discountPercent || 0)) / 100;
      const itemSubtotal = (item.price * item.quantity) - itemDiscount;
      const itemVat = itemSubtotal * ((item.vatPercent ?? 0) / 100);
      totalVatAmount += itemVat;
    }
    
    const vatAmount = totalVatAmount;
    const totalAmount = afterDiscount + vatAmount;

    let saleResult;
    
    if (id) {
      // Update existing draft
      const checkResult = await client.query(
        'SELECT id, status FROM sales_orders WHERE id = $1',
        [id]
      );
      
      if (checkResult.rows.length === 0) {
        throw new Error('Không tìm thấy đơn hàng');
      }
      
      if (checkResult.rows[0].status !== 'draft') {
        throw new Error('Chỉ có thể cập nhật đơn hàng ở trạng thái draft');
      }

      // Update order
      saleResult = await client.query(`
        UPDATE sales_orders 
        SET customer_id = $1, subtotal = $2, discount_amount = $3, discount_percent = $4,
            vat_amount = $5, total_amount = $6, payment_method = $7, notes = $8,
            invoice_type = $9, updated_at = CURRENT_TIMESTAMP
        WHERE id = $10
        RETURNING *
      `, [customerId, subtotal, orderDiscount, discountPercent, vatAmount, totalAmount,
          paymentMethod, notes, invoiceType, id]);

      // Delete old items
      await client.query('DELETE FROM sales_order_items WHERE sales_order_id = $1', [id]);
    } else {
      // Create new draft
      const invoiceNumber = `HD${Date.now()}`;
      saleResult = await client.query(`
        INSERT INTO sales_orders 
          (invoice_number, customer_id, status, subtotal, discount_amount, discount_percent, 
           vat_amount, total_amount, payment_status, payment_method, paid_amount, 
           notes, invoice_type, created_by)
        VALUES ($1, $2, 'draft', $3, $4, $5, $6, $7, 'pending', $8, 0, $9, $10, $11)
        RETURNING *
      `, [invoiceNumber, customerId, subtotal, orderDiscount, discountPercent,
          vatAmount, totalAmount, paymentMethod, notes, invoiceType, req.user.id]);
    }

    const saleOrderId = saleResult.rows[0].id;

    // Insert items
    if (items.length > 0) {
      const itemData = items.map(item => {
        const itemDiscount = (item.price * item.quantity * (item.discountPercent || 0)) / 100;
        const itemTotal = (item.price * item.quantity) - itemDiscount;
        return {
          saleOrderId,
          productId: item.productId,
          variantId: item.variantId || null,
          quantity: item.quantity,
          price: item.price,
          discountPercent: item.discountPercent || 0,
          discountAmount: itemDiscount,
          vatPercent: item.vatPercent ?? 0,
          amount: itemTotal
        };
      });

      await client.query(`
        INSERT INTO sales_order_items 
          (sales_order_id, product_id, variant_id, quantity, price, discount_percent, discount_amount, vat_percent, amount)
        SELECT * FROM UNNEST(
          $1::int[], $2::int[], $3::int[], $4::int[], $5::numeric[], 
          $6::numeric[], $7::numeric[], $8::numeric[], $9::numeric[]
        )
      `, [
        itemData.map(d => d.saleOrderId),
        itemData.map(d => d.productId),
        itemData.map(d => d.variantId),
        itemData.map(d => d.quantity),
        itemData.map(d => d.price),
        itemData.map(d => d.discountPercent),
        itemData.map(d => d.discountAmount),
        itemData.map(d => d.vatPercent),
        itemData.map(d => d.amount)
      ]);
    }

    await client.query('COMMIT');

    // Get full order with items
    const itemsResult = await db.query(`
      SELECT soi.*, 
             p.name as product_name,
             p.sku, 
             p.unit,
             CASE 
               WHEN soi.variant_id IS NOT NULL THEN p.name || ' - ' || pv.variant_name
               ELSE p.name
             END as display_name
      FROM sales_order_items soi
      JOIN products p ON soi.product_id = p.id
      LEFT JOIN product_variants pv ON soi.variant_id = pv.id
      WHERE soi.sales_order_id = $1
    `, [saleOrderId]);

    res.json({
      ...saleResult.rows[0],
      items: itemsResult.rows
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Save draft order error:', error);
    res.status(500).json({ message: error.message || 'Lỗi lưu đơn tạm' });
  } finally {
    client.release();
  }
};

// Get draft orders
exports.getDraftOrders = async (req, res) => {
  try {
    const result = await db.query(`
      SELECT so.*, c.name as customer_name
      FROM sales_orders so
      LEFT JOIN customers c ON so.customer_id = c.id
      WHERE so.status = 'draft' AND so.created_by = $1
      ORDER BY so.updated_at DESC
    `, [req.user.id]);

    // Get items for each order
    const ordersWithItems = await Promise.all(result.rows.map(async (order) => {
      const itemsResult = await db.query(`
        SELECT soi.*, 
               p.name as product_name,
               p.sku, 
               p.unit,
               p.image_url,
               CASE 
                 WHEN soi.variant_id IS NOT NULL THEN p.name || ' - ' || pv.variant_name
                 ELSE p.name
               END as display_name,
               CASE 
                 WHEN soi.variant_id IS NOT NULL THEN pv.stock_quantity
                 ELSE COALESCE(i.quantity, 0)
               END as stock_quantity
        FROM sales_order_items soi
        JOIN products p ON soi.product_id = p.id
        LEFT JOIN product_variants pv ON soi.variant_id = pv.id
        LEFT JOIN inventory i ON p.id = i.product_id AND soi.variant_id IS NULL
        WHERE soi.sales_order_id = $1
      `, [order.id]);

      return {
        ...order,
        items: itemsResult.rows
      };
    }));

    res.json(ordersWithItems);
  } catch (error) {
    console.error('Get draft orders error:', error);
    res.status(500).json({ message: 'Lỗi lấy danh sách đơn tạm' });
  }
};

// Complete draft order (convert to completed order)
exports.completeDraftOrder = async (req, res) => {
  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');

    const { id } = req.params;
    const {
      paymentMethod,
      paidAmount = 0
    } = req.body;

    // Get draft order
    const orderResult = await client.query(
      'SELECT * FROM sales_orders WHERE id = $1',
      [id]
    );

    if (orderResult.rows.length === 0) {
      throw new Error('Không tìm thấy đơn hàng');
    }

    const order = orderResult.rows[0];

    if (order.status !== 'draft') {
      throw new Error('Chỉ có thể hoàn thành đơn hàng ở trạng thái draft');
    }

    // Get order items
    const itemsResult = await client.query(
      'SELECT * FROM sales_order_items WHERE sales_order_id = $1',
      [id]
    );

    if (itemsResult.rows.length === 0) {
      throw new Error('Đơn hàng phải có ít nhất 1 sản phẩm');
    }

    // Check stock
    const allowNegativeStock = process.env.ALLOW_NEGATIVE_STOCK === 'true';
    const variantItems = itemsResult.rows.filter(item => item.variant_id);
    const regularItems = itemsResult.rows.filter(item => !item.variant_id);
    const variantIds = variantItems.map(item => item.variant_id);
    const productIds = regularItems.map(item => item.product_id);

    // Batch check stock for variants
    let variantStockMap = new Map();
    if (variantIds.length > 0) {
      const variantStockResult = await client.query(
        'SELECT id, stock_quantity as quantity FROM product_variants WHERE id = ANY($1::int[])',
        [variantIds]
      );
      variantStockResult.rows.forEach(row => {
        variantStockMap.set(row.id, row.quantity);
      });
    }

    // Batch check stock for regular products
    let productStockMap = new Map();
    if (productIds.length > 0) {
      const productStockResult = await client.query(
        'SELECT product_id, quantity FROM inventory WHERE product_id = ANY($1::int[])',
        [productIds]
      );
      productStockResult.rows.forEach(row => {
        productStockMap.set(row.product_id, row.quantity);
      });
    }

    // Validate stock
    for (const item of itemsResult.rows) {
      let stockQuantity = 0;
      if (item.variant_id) {
        stockQuantity = variantStockMap.get(item.variant_id) || 0;
      } else {
        stockQuantity = productStockMap.get(item.product_id) || 0;
      }

      if (stockQuantity < item.quantity && !allowNegativeStock) {
        throw new Error(`Sản phẩm không đủ hàng trong kho (còn ${stockQuantity}, cần ${item.quantity})`);
      }
    }

    // Update inventory
    if (variantItems.length > 0) {
      await client.query(`
        UPDATE product_variants pv
        SET stock_quantity = stock_quantity - u.quantity,
            updated_at = CURRENT_TIMESTAMP
        FROM UNNEST($1::int[], $2::int[]) AS u(id, quantity)
        WHERE pv.id = u.id
      `, [
        variantItems.map(v => v.variant_id),
        variantItems.map(v => v.quantity)
      ]);
    }

    if (regularItems.length > 0) {
      await client.query(`
        UPDATE inventory inv
        SET quantity = inv.quantity - u.quantity,
            last_updated = CURRENT_TIMESTAMP
        FROM UNNEST($1::int[], $2::int[]) AS u(product_id, quantity)
        WHERE inv.product_id = u.product_id
      `, [
        regularItems.map(p => p.product_id),
        regularItems.map(p => p.quantity)
      ]);
    }

    // Update order status
    const paymentStatus = paidAmount >= order.total_amount ? 'paid' : (paidAmount > 0 ? 'partial' : 'pending');
    
    await client.query(`
      UPDATE sales_orders 
      SET status = 'completed', payment_method = $1, paid_amount = $2, 
          payment_status = $3, updated_at = CURRENT_TIMESTAMP
      WHERE id = $4
    `, [paymentMethod, paidAmount, paymentStatus, id]);

    // Create transaction record
    if (paidAmount > 0) {
      const transactionNumber = `TT${Date.now()}`;
      await client.query(`
        INSERT INTO transactions 
          (transaction_number, transaction_type, ref_type, ref_id, amount, payment_method, description, created_by)
        VALUES ($1, 'sale', 'sales_order', $2, $3, $4, $5, $6)
      `, [transactionNumber, id, paidAmount, paymentMethod, `Thanh toán đơn hàng ${order.invoice_number}`, req.user.id]);
    }

    // Update customer debt if applicable
    if (order.customer_id && paidAmount < order.total_amount) {
      await client.query(`
        UPDATE customers 
        SET current_debt = current_debt + $1
        WHERE id = $2
      `, [order.total_amount - paidAmount, order.customer_id]);
    }

    await client.query('COMMIT');

    await auditLog(req.user.id, 'COMPLETE', 'sales_order', id, { status: 'draft' }, { status: 'completed' }, req);

    const itemsResult2 = await db.query(`
      SELECT soi.*, 
             p.name as product_name,
             p.sku, 
             p.unit,
             CASE 
               WHEN soi.variant_id IS NOT NULL THEN p.name || ' - ' || pv.variant_name
               ELSE p.name
             END as display_name
      FROM sales_order_items soi
      JOIN products p ON soi.product_id = p.id
      LEFT JOIN product_variants pv ON soi.variant_id = pv.id
      WHERE soi.sales_order_id = $1
    `, [id]);

    res.json({
      ...orderResult.rows[0],
      status: 'completed',
      payment_method: paymentMethod,
      paid_amount: paidAmount,
      payment_status: paymentStatus,
      items: itemsResult2.rows
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Complete draft order error:', error);
    res.status(500).json({ message: error.message || 'Lỗi hoàn thành đơn hàng' });
  } finally {
    client.release();
  }
};

// Delete draft order
exports.deleteDraftOrder = async (req, res) => {
  try {
    const { id } = req.params;

    // Check if order exists and is draft
    const orderResult = await db.query(
      'SELECT id, status FROM sales_orders WHERE id = $1 AND created_by = $2',
      [id, req.user.id]
    );

    if (orderResult.rows.length === 0) {
      return res.status(404).json({ message: 'Không tìm thấy đơn hàng' });
    }

    if (orderResult.rows[0].status !== 'draft') {
      return res.status(400).json({ message: 'Chỉ có thể xóa đơn hàng ở trạng thái draft' });
    }

    // Delete order (items will be deleted by CASCADE)
    await db.query('DELETE FROM sales_orders WHERE id = $1', [id]);

    await auditLog(req.user.id, 'DELETE', 'sales_order', id, orderResult.rows[0], null, req);

    res.json({ message: 'Đã xóa đơn tạm' });
  } catch (error) {
    console.error('Delete draft order error:', error);
    res.status(500).json({ message: 'Lỗi xóa đơn tạm' });
  }
};
