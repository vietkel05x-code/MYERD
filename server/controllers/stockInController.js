const db = require('../config/database');

// Get all stock-in records (goods receipt)
exports.getStockIns = async (req, res) => {
  try {
    const { startDate, endDate, status, supplierId } = req.query;

    let query = `
      SELECT 
        po.id,
        po.po_number,
        po.order_date,
        po.expected_date,
        po.status,
        po.total_amount,
        po.final_amount,
        po.paid_amount,
        po.notes,
        po.created_at,
        s.name as supplier_name,
        s.phone as supplier_phone,
        u.username as created_by_name,
        COUNT(poi.id) as item_count
      FROM purchase_orders po
      LEFT JOIN suppliers s ON po.supplier_id = s.id
      LEFT JOIN users u ON po.created_by = u.id
      LEFT JOIN purchase_order_items poi ON po.id = poi.po_id
      WHERE 1=1
    `;

    const params = [];
    let paramIndex = 1;

    if (startDate) {
      query += ` AND po.order_date >= $${paramIndex}`;
      params.push(startDate);
      paramIndex++;
    }

    if (endDate) {
      query += ` AND po.order_date <= $${paramIndex}`;
      params.push(endDate);
      paramIndex++;
    }

    if (status && status !== 'all') {
      query += ` AND po.status = $${paramIndex}`;
      params.push(status);
      paramIndex++;
    }

    if (supplierId) {
      query += ` AND po.supplier_id = $${paramIndex}`;
      params.push(supplierId);
      paramIndex++;
    }

    query += `
      GROUP BY po.id, s.name, s.phone, u.username
      ORDER BY po.created_at DESC
    `;

    const result = await db.query(query, params);
    res.json(result.rows);
  } catch (error) {
    console.error('Error getting stock-ins:', error);
    res.status(500).json({ message: 'Lỗi khi tải danh sách phiếu nhập kho' });
  }
};

// Get stock-in detail by ID
exports.getStockInById = async (req, res) => {
  try {
    const { id } = req.params;

    // Get purchase order header
    const headerQuery = `
      SELECT 
        po.*,
        s.name as supplier_name,
        s.phone as supplier_phone,
        s.address as supplier_address,
        s.email as supplier_email,
        w.name as warehouse_name,
        u.username as created_by_name
      FROM purchase_orders po
      LEFT JOIN suppliers s ON po.supplier_id = s.id
      LEFT JOIN warehouses w ON po.warehouse_id = w.id
      LEFT JOIN users u ON po.created_by = u.id
      WHERE po.id = $1
    `;

    const header = await db.query(headerQuery, [id]);

    if (header.rows.length === 0) {
      return res.status(404).json({ message: 'Không tìm thấy phiếu nhập kho' });
    }

    // Get purchase order items
    const itemsQuery = `
      SELECT 
        poi.*,
        p.sku,
        p.name as product_name,
        p.unit,
        p.image_url,
        p.price_cost as current_price
      FROM purchase_order_items poi
      JOIN products p ON poi.product_id = p.id
      WHERE poi.po_id = $1
      ORDER BY poi.id
    `;

    const items = await db.query(itemsQuery, [id]);

    // Get price changes for this order
    const priceChangesQuery = `
      SELECT 
        ph.product_id,
        ph.old_price,
        ph.new_price,
        p.name as product_name
      FROM product_price_history ph
      JOIN products p ON ph.product_id = p.id
      WHERE ph.reference_type = 'purchase_order' AND ph.reference_id = $1
    `;

    const priceChanges = await db.query(priceChangesQuery, [id]);

    res.json({
      ...header.rows[0],
      items: items.rows,
      price_changes: priceChanges.rows
    });
  } catch (error) {
    console.error('Error getting stock-in detail:', error);
    res.status(500).json({ message: 'Lỗi khi tải chi tiết phiếu nhập kho' });
  }
};

// Create new stock-in (purchase order)
exports.createStockIn = async (req, res) => {
  const client = await db.pool.connect();

  try {
    await client.query('BEGIN');

    const {
      supplierId,
      warehouseId,
      expectedDate,
      items,
      notes,
      shippingCost = 0,
      discountAmount = 0
    } = req.body;

    const userId = req.user.id;
    const targetWarehouseId = warehouseId || 1; // Default warehouse ID

    // Generate PO number
    const poNumberResult = await client.query(
      `SELECT COALESCE(MAX(CAST(SUBSTRING(po_number FROM 4) AS INTEGER)), 0) + 1 as next_num
       FROM purchase_orders 
       WHERE po_number LIKE 'PO%'`
    );
    const poNumber = `PO${String(poNumberResult.rows[0].next_num).padStart(6, '0')}`;

    // Calculate totals
    let totalAmount = 0;
    let totalVat = 0;

    items.forEach(item => {
      const subtotal = item.quantity * item.price;
      const discount = subtotal * (item.discountPercent || 0) / 100;
      const afterDiscount = subtotal - discount;
      const vat = afterDiscount * (item.vatPercent || 0) / 100;
      
      totalAmount += subtotal;
      totalVat += vat;
    });

    const finalAmount = totalAmount - discountAmount + totalVat + shippingCost;

    // Insert purchase order
    const poQuery = `
      INSERT INTO purchase_orders (
        po_number, supplier_id, warehouse_id, status, order_date,
        expected_date, total_amount, discount_amount, vat_amount,
        shipping_cost, final_amount, notes, created_by
      ) VALUES ($1, $2, $3, $4, CURRENT_DATE, $5, $6, $7, $8, $9, $10, $11, $12)
      RETURNING id
    `;

    const poResult = await client.query(poQuery, [
      poNumber,
      supplierId,
      targetWarehouseId,
      'draft',
      expectedDate,
      totalAmount,
      discountAmount,
      totalVat,
      shippingCost,
      finalAmount,
      notes,
      userId
    ]);

    const poId = poResult.rows[0].id;

    // Insert purchase order items and update product prices
    for (const item of items) {
      const subtotal = item.quantity * item.price;
      const discount = subtotal * (item.discountPercent || 0) / 100;
      const afterDiscount = subtotal - discount;
      const vat = afterDiscount * (item.vatPercent || 0) / 100;
      const amount = afterDiscount + vat;

      await client.query(
        `INSERT INTO purchase_order_items (
          po_id, product_id, quantity, price, discount_percent,
          vat_percent, amount, received_quantity
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [poId, item.productId, item.quantity, item.price, 
         item.discountPercent || 0, item.vatPercent || 0, amount, item.quantity]
      );

      // Check if price changed and update price history
      const productResult = await client.query(
        'SELECT price_cost FROM products WHERE id = $1',
        [item.productId]
      );

      if (productResult.rows.length > 0) {
        const oldPrice = productResult.rows[0].price_cost;
        const newPrice = item.price;

        // Only log if price changed
        if (oldPrice !== newPrice) {
          // Insert price history
          await client.query(
            `INSERT INTO product_price_history 
             (product_id, price_type, old_price, new_price, changed_by, change_reason, reference_type, reference_id)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
            [item.productId, 'cost', oldPrice, newPrice, userId, 'Nhap hang', 'purchase_order', poId]
          );

          // Update product price_cost
          await client.query(
            'UPDATE products SET price_cost = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
            [newPrice, item.productId]
          );
        }
      }

      // Auto-update inventory when creating purchase order
      const inventoryCheck = await client.query(
        'SELECT id, quantity FROM inventory WHERE product_id = $1 AND warehouse_id = $2',
        [item.productId, targetWarehouseId]
      );

      if (inventoryCheck.rows.length > 0) {
        // Update existing inventory
        await client.query(
          'UPDATE inventory SET quantity = quantity + $1, last_updated = CURRENT_TIMESTAMP WHERE id = $2',
          [item.quantity, inventoryCheck.rows[0].id]
        );
      } else {
        // Create new inventory record
        await client.query(
          'INSERT INTO inventory (product_id, warehouse_id, quantity) VALUES ($1, $2, $3)',
          [item.productId, targetWarehouseId, item.quantity]
        );
      }
    }

    // Update PO status to 'received' since we auto-receive
    await client.query(
      'UPDATE purchase_orders SET status = $1 WHERE id = $2',
      ['received', poId]
    );

    await client.query('COMMIT');

    res.status(201).json({
      message: 'Tạo phiếu nhập kho thành công',
      id: poId,
      poNumber
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error creating stock-in:', error);
    console.error('Error details:', error.message);
    console.error('Error stack:', error.stack);
    res.status(500).json({ 
      message: error.message || 'Lỗi khi tạo phiếu nhập kho',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  } finally {
    client.release();
  }
};

// Receive stock (update inventory)
exports.receiveStock = async (req, res) => {
  const client = await db.pool.connect();

  try {
    await client.query('BEGIN');

    const { id } = req.params;
    const { items, receivedDate = new Date() } = req.body;
    const userId = req.user.id;

    // Get PO info
    const poResult = await client.query(
      'SELECT warehouse_id, status FROM purchase_orders WHERE id = $1',
      [id]
    );

    if (poResult.rows.length === 0) {
      throw new Error('Không tìm thấy phiếu nhập kho');
    }

    const po = poResult.rows[0];
    const warehouseId = po.warehouse_id || 1;

    // Update each item's received quantity and inventory
    for (const item of items) {
      const { itemId, productId, receivedQuantity } = item;

      // Update received quantity in purchase order items
      await client.query(
        `UPDATE purchase_order_items 
         SET received_quantity = received_quantity + $1,
             received_date = $2
         WHERE id = $3`,
        [receivedQuantity, receivedDate, itemId]
      );

      // Update inventory
      const inventoryCheck = await client.query(
        'SELECT id, quantity FROM inventory WHERE product_id = $1 AND warehouse_id = $2',
        [productId, warehouseId]
      );

      if (inventoryCheck.rows.length > 0) {
        // Update existing inventory
        await client.query(
          'UPDATE inventory SET quantity = quantity + $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
          [receivedQuantity, inventoryCheck.rows[0].id]
        );
      } else {
        // Insert new inventory record
        await client.query(
          'INSERT INTO inventory (product_id, warehouse_id, quantity) VALUES ($1, $2, $3)',
          [productId, warehouseId, receivedQuantity]
        );
      }

      // Log inventory adjustment
      await client.query(
        `INSERT INTO inventory_adjustments 
         (product_id, warehouse_id, quantity, type, reference_type, reference_id, notes, created_by)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [productId, warehouseId, receivedQuantity, 'in', 'purchase_order', id, 
         `Nhập kho từ PO`, userId]
      );
    }

    // Check if all items are fully received
    const checkComplete = await client.query(
      `SELECT COUNT(*) as total,
              SUM(CASE WHEN received_quantity >= quantity THEN 1 ELSE 0 END) as received
       FROM purchase_order_items
       WHERE po_id = $1`,
      [id]
    );

    const { total, received } = checkComplete.rows[0];
    let newStatus = 'partial';
    
    if (parseInt(received) === parseInt(total)) {
      newStatus = 'received';
    }

    // Update PO status
    await client.query(
      'UPDATE purchase_orders SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
      [newStatus, id]
    );

    await client.query('COMMIT');

    res.json({
      message: 'Nhập kho thành công',
      status: newStatus
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error receiving stock:', error);
    res.status(500).json({ message: error.message || 'Lỗi khi nhập kho' });
  } finally {
    client.release();
  }
};

// Cancel purchase order
exports.cancelStockIn = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    await db.query(
      `UPDATE purchase_orders 
       SET status = 'cancelled', notes = COALESCE(notes || E'\n', '') || $1, updated_at = CURRENT_TIMESTAMP 
       WHERE id = $2`,
      [`Lý do hủy: ${reason}`, id]
    );

    res.json({ message: 'Đã hủy phiếu nhập kho' });
  } catch (error) {
    console.error('Error cancelling stock-in:', error);
    res.status(500).json({ message: 'Lỗi khi hủy phiếu nhập kho' });
  }
};

// Get suppliers list
exports.getSuppliers = async (req, res) => {
  try {
    const result = await db.query(
      'SELECT id, name, phone, address, email FROM suppliers WHERE is_active = true ORDER BY name'
    );
    res.json(result.rows);
  } catch (error) {
    console.error('Error getting suppliers:', error);
    res.status(500).json({ message: 'Lỗi khi tải danh sách nhà cung cấp' });
  }
};

// Get warehouses list
exports.getWarehouses = async (req, res) => {
  try {
    const result = await db.query(
      'SELECT id, name, address FROM warehouses WHERE is_active = true ORDER BY name'
    );
    res.json(result.rows);
  } catch (error) {
    console.error('Error getting warehouses:', error);
    res.status(500).json({ message: 'Lỗi khi tải danh sách kho' });
  }
};

// Make payment for purchase order
exports.makePayment = async (req, res) => {
  const client = await db.getClient();
  try {
    await client.query('BEGIN');
    const stockInId = req.params.id;
    const { amount, paymentMethod, notes } = req.body;

    console.log('Payment request:', { stockInId, amount, paymentMethod, notes, body: req.body });

    if (!amount || amount <= 0) {
      console.log('Invalid amount:', amount);
      return res.status(400).json({ message: 'Số tiền thanh toán không hợp lệ' });
    }

    // Get current stock in order
    const stockInResult = await client.query(
      'SELECT * FROM purchase_orders WHERE id = $1',
      [stockInId]
    );

    if (stockInResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Không tìm thấy phiếu nhập hàng' });
    }

    const stockIn = stockInResult.rows[0];
    const currentPaid = parseFloat(stockIn.paid_amount || 0);
    const totalAmount = parseFloat(stockIn.total_amount);
    const remaining = totalAmount - currentPaid;

    console.log('Payment calculation:', { currentPaid, totalAmount, remaining, paymentAmount: amount });

    if (amount > remaining) {
      await client.query('ROLLBACK');
      console.log('Payment exceeds remaining debt');
      return res.status(400).json({ message: 'Số tiền thanh toán vượt quá số nợ' });
    }

    const newPaidAmount = currentPaid + parseFloat(amount);

    // Update purchase order
    await client.query(
      `UPDATE purchase_orders 
       SET paid_amount = $1, updated_at = NOW()
       WHERE id = $2`,
      [newPaidAmount, stockInId]
    );

    // Insert payment record
    await client.query(
      `INSERT INTO purchase_order_payments 
       (purchase_order_id, amount, payment_method, notes, created_by, created_at)
       VALUES ($1, $2, $3, $4, $5, NOW())`,
      [stockInId, amount, paymentMethod || 'cash', notes || '', req.user.id]
    );

    // Update supplier debt if supplier exists
    if (stockIn.supplier_id) {
      // Decrease supplier debt (we paid them)
      await client.query(
        `UPDATE suppliers 
         SET current_debt = COALESCE(current_debt, 0) - $1,
             updated_at = NOW()
         WHERE id = $2`,
        [amount, stockIn.supplier_id]
      );
    }

    await client.query('COMMIT');
    res.json({ 
      message: 'Đã ghi nhận thanh toán',
      paidAmount: newPaidAmount
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Make payment error:', error);
    res.status(500).json({ message: 'Lỗi thanh toán' });
  } finally {
    client.release();
  }
};
