const db = require('../config/database');
const { auditLog } = require('../middleware/auditLog');

// Get all products with pagination and search
exports.getProducts = async (req, res) => {
  try {
    const { search, category, page = 1, limit = 50, active = 'true' } = req.query;
    const offset = (page - 1) * limit;

    let query = `
      SELECT p.*, c.name as category_name, s.name as supplier_name,
             COALESCE(
               CASE 
                 WHEN p.has_variants = true THEN 
                   COALESCE((SELECT SUM(stock_quantity) FROM product_variants WHERE product_id = p.id AND is_active = true), 0)
                 ELSE 
                   COALESCE(i.quantity, 0)
               END,
               0
             ) as stock_quantity,
             COUNT(*) OVER() as total_count
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      LEFT JOIN suppliers s ON p.supplier_id = s.id
      LEFT JOIN inventory i ON p.id = i.product_id
      WHERE 1=1
    `;
    const params = [];
    let paramIndex = 1;

    if (active !== 'all') {
      query += ` AND p.is_active = $${paramIndex++}`;
      params.push(active === 'true');
    }

    if (search) {
      query += ` AND (p.name ILIKE $${paramIndex} OR p.sku ILIKE $${paramIndex} OR p.barcode ILIKE $${paramIndex})`;
      params.push(`%${search}%`);
      paramIndex++;
    }

    if (category) {
      query += ` AND p.category_id = $${paramIndex++}`;
      params.push(category);
    }

    query += ` ORDER BY p.name LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    params.push(limit, offset);

    const result = await db.query(query, params);

    // Total count is now included in first row
    const total = result.rows.length > 0 ? parseInt(result.rows[0].total_count) : 0;

    res.json({
      products: result.rows.map(row => {
        const { total_count, ...product } = row;
        return product;
      }),
      total: total,
      page: parseInt(page),
      limit: parseInt(limit)
    });
  } catch (error) {
    console.error('Get products error:', error);
    res.status(500).json({ message: 'Lỗi lấy danh sách sản phẩm' });
  }
};

// Get product by ID
exports.getProductById = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await db.query(`
      SELECT p.*, c.name as category_name, s.name as supplier_name,
             COALESCE(i.quantity, 0) as stock_quantity
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      LEFT JOIN suppliers s ON p.supplier_id = s.id
      LEFT JOIN inventory i ON p.id = i.product_id
      WHERE p.id = $1
    `, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Không tìm thấy sản phẩm' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Get product error:', error);
    res.status(500).json({ message: 'Lỗi lấy thông tin sản phẩm' });
  }
};

// Get product by barcode
exports.getProductByBarcode = async (req, res) => {
  try {
    const { barcode } = req.params;

    const result = await db.query(`
      SELECT p.*, c.name as category_name, s.name as supplier_name,
             COALESCE(i.quantity, 0) as stock_quantity
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      LEFT JOIN suppliers s ON p.supplier_id = s.id
      LEFT JOIN inventory i ON p.id = i.product_id
      WHERE p.barcode = $1 AND p.is_active = true
    `, [barcode]);

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Không tìm thấy sản phẩm với mã vạch này' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Get product by barcode error:', error);
    res.status(500).json({ message: 'Lỗi tìm sản phẩm theo mã vạch' });
  }
};

// Search products by SKU or barcode (for POS)
exports.searchProduct = async (req, res) => {
  try {
    const { code } = req.query;

    const result = await db.query(`
      SELECT p.*, COALESCE(i.quantity, 0) as stock_quantity
      FROM products p
      LEFT JOIN inventory i ON p.id = i.product_id
      WHERE (p.sku = $1 OR p.barcode = $1) AND p.is_active = true
    `, [code]);

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Không tìm thấy sản phẩm' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Search product error:', error);
    res.status(500).json({ message: 'Lỗi tìm kiếm sản phẩm' });
  }
};

// Get product by exact SKU (for import/validation)
exports.getProductBySku = async (req, res) => {
  try {
    const { sku } = req.params;

    const result = await db.query(`
      SELECT p.*, c.name as category_name, s.name as supplier_name,
             COALESCE(
               CASE 
                 WHEN p.has_variants = true THEN 
                   COALESCE((SELECT SUM(stock_quantity) FROM product_variants WHERE product_id = p.id AND is_active = true), 0)
                 ELSE 
                   COALESCE(i.quantity, 0)
               END,
               0
             ) as stock_quantity
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      LEFT JOIN suppliers s ON p.supplier_id = s.id
      LEFT JOIN inventory i ON p.id = i.product_id
      WHERE p.sku = $1
    `, [sku]);

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Không tìm thấy sản phẩm' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Get product by SKU error:', error);
    res.status(500).json({ message: 'Lỗi tìm sản phẩm theo SKU' });
  }
};

// Create product
exports.createProduct = async (req, res) => {
  try {
    const {
      sku, barcode, name, description, categoryId, unit, unitLength,
      priceCost, priceSell, vatPercent, stockMin, warrantyMonths,
      imageUrl, supplierId
    } = req.body;

    // Check if SKU exists
    const existing = await db.query('SELECT id FROM products WHERE sku = $1', [sku]);
    if (existing.rows.length > 0) {
      return res.status(400).json({ message: 'Mã SKU đã tồn tại' });
    }

    // Check if barcode exists (if provided)
    if (barcode) {
      const existingBarcode = await db.query('SELECT id FROM products WHERE barcode = $1', [barcode]);
      if (existingBarcode.rows.length > 0) {
        return res.status(400).json({ message: 'Mã vạch đã tồn tại' });
      }
    }

    const result = await db.query(`
      INSERT INTO products (sku, barcode, name, description, category_id, unit, unit_length,
                           price_cost, price_sell, vat_percent, stock_min, 
                           warranty_months, image_url, supplier_id)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
      RETURNING *
    `, [sku, barcode || null, name, description, categoryId || null, unit, unitLength || null,
        priceCost, priceSell, vatPercent || 0, stockMin || 0, warrantyMonths || 0, imageUrl || null, supplierId || null]);

    const newProduct = result.rows[0];

    // Initialize inventory
    try {
      await db.query(`
        INSERT INTO inventory (product_id, warehouse_id, quantity)
        VALUES ($1, 1, 0)
      `, [newProduct.id]);
    } catch (invError) {
      console.error('Inventory init error (non-critical):', invError.message);
    }

    // Audit log (non-blocking)
    try {
      await auditLog(req.user.id, 'CREATE', 'product', newProduct.id, null, newProduct, req);
    } catch (auditError) {
      console.error('Audit log error (non-critical):', auditError.message);
    }

    return res.status(201).json(newProduct);
  } catch (error) {
    console.error('Create product error:', error);
    return res.status(500).json({ message: error.message || 'Lỗi tạo sản phẩm' });
  }
};

// Update product
exports.updateProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      sku, barcode, name, description, categoryId, unit, unitLength,
      priceCost, priceSell, vatPercent, stockMin, warrantyMonths,
      imageUrl, supplierId, isActive
    } = req.body;

    // Get old values
    const oldProduct = await db.query('SELECT * FROM products WHERE id = $1', [id]);
    if (oldProduct.rows.length === 0) {
      return res.status(404).json({ message: 'Không tìm thấy sản phẩm' });
    }

    // Check if barcode exists (if provided and changed)
    if (barcode && barcode !== oldProduct.rows[0].barcode) {
      const existingBarcode = await db.query('SELECT id FROM products WHERE barcode = $1 AND id != $2', [barcode, id]);
      if (existingBarcode.rows.length > 0) {
        return res.status(400).json({ message: 'Mã vạch đã tồn tại' });
      }
    }

    // Build dynamic UPDATE query to only update fields that are provided
    // This prevents overwriting image_url if not provided
    const updateFields = [];
    const updateValues = [];
    let paramIndex = 1;

    updateFields.push(`sku = $${paramIndex++}`);
    updateValues.push(sku);
    
    updateFields.push(`barcode = $${paramIndex++}`);
    updateValues.push(barcode || null);
    
    updateFields.push(`name = $${paramIndex++}`);
    updateValues.push(name);
    
    updateFields.push(`description = $${paramIndex++}`);
    updateValues.push(description);
    
    updateFields.push(`category_id = $${paramIndex++}`);
    updateValues.push(categoryId);
    
    updateFields.push(`unit = $${paramIndex++}`);
    updateValues.push(unit);
    
    if (unitLength !== undefined) {
      updateFields.push(`unit_length = $${paramIndex++}`);
      updateValues.push(unitLength);
    }
    
    updateFields.push(`price_cost = $${paramIndex++}`);
    updateValues.push(priceCost);
    
    updateFields.push(`price_sell = $${paramIndex++}`);
    updateValues.push(priceSell);
    
    updateFields.push(`vat_percent = $${paramIndex++}`);
    updateValues.push(vatPercent);
    
    updateFields.push(`stock_min = $${paramIndex++}`);
    updateValues.push(stockMin);
    
    updateFields.push(`warranty_months = $${paramIndex++}`);
    updateValues.push(warrantyMonths);
    
    // Only update image_url if it's provided (not undefined)
    if (imageUrl !== undefined) {
      updateFields.push(`image_url = $${paramIndex++}`);
      updateValues.push(imageUrl || null);
    }
    
    if (supplierId !== undefined) {
      updateFields.push(`supplier_id = $${paramIndex++}`);
      updateValues.push(supplierId);
    }
    
    updateFields.push(`is_active = $${paramIndex++}`);
    updateValues.push(isActive);
    
    updateFields.push(`updated_at = CURRENT_TIMESTAMP`);
    
    // Add id to WHERE clause
    updateValues.push(id);

    const result = await db.query(`
      UPDATE products 
      SET ${updateFields.join(', ')}
      WHERE id = $${paramIndex}
      RETURNING *
    `, updateValues);

    // Audit log
    await auditLog(req.user.id, 'UPDATE', 'product', id, oldProduct.rows[0], result.rows[0], req);

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Update product error:', error);
    res.status(500).json({ message: 'Lỗi cập nhật sản phẩm' });
  }
};

// Delete product
exports.deleteProduct = async (req, res) => {
  try {
    const { id } = req.params;

    // Check if product is used in sales
    const inUse = await db.query('SELECT id FROM sales_order_items WHERE product_id = $1 LIMIT 1', [id]);
    if (inUse.rows.length > 0) {
      return res.status(400).json({ message: 'Không thể xóa sản phẩm đã có giao dịch. Hãy đánh dấu không hoạt động thay vì xóa.' });
    }

    const oldProduct = await db.query('SELECT * FROM products WHERE id = $1', [id]);
    
    await db.query('DELETE FROM products WHERE id = $1', [id]);

    // Audit log
    await auditLog(req.user.id, 'DELETE', 'product', id, oldProduct.rows[0], null, req);

    res.json({ message: 'Đã xóa sản phẩm' });
  } catch (error) {
    console.error('Delete product error:', error);
    res.status(500).json({ message: 'Lỗi xóa sản phẩm' });
  }
};

// Get low stock products
exports.getLowStockProducts = async (req, res) => {
  try {
    const result = await db.query(`
      SELECT p.*, COALESCE(i.quantity, 0) as stock_quantity
      FROM products p
      LEFT JOIN inventory i ON p.id = i.product_id
      WHERE p.is_active = true AND COALESCE(i.quantity, 0) <= p.stock_min
      ORDER BY COALESCE(i.quantity, 0) ASC
    `);

    res.json(result.rows);
  } catch (error) {
    console.error('Get low stock error:', error);
    res.status(500).json({ message: 'Lỗi lấy danh sách hàng sắp hết' });
  }
};

// Get price history for a product
exports.getPriceHistory = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await db.query(`
      SELECT 
        ph.*,
        u.username as changed_by_name,
        CASE 
          WHEN ph.reference_type = 'purchase_order' THEN po.po_number
          ELSE NULL
        END as reference_number
      FROM product_price_history ph
      LEFT JOIN users u ON ph.changed_by = u.id
      LEFT JOIN purchase_orders po ON ph.reference_type = 'purchase_order' AND ph.reference_id = po.id
      WHERE ph.product_id = $1
      ORDER BY ph.created_at DESC
    `, [id]);

    res.json(result.rows);
  } catch (error) {
    console.error('Get price history error:', error);
    res.status(500).json({ message: 'Lỗi lấy lịch sử giá' });
  }
};
