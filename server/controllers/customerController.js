const db = require('../config/database');
const { auditLog } = require('../middleware/auditLog');

// Get all customers
exports.getCustomers = async (req, res) => {
  try {
    const { search, page = 1, limit = 50 } = req.query;
    const offset = (page - 1) * limit;

    let query = 'SELECT * FROM customers WHERE 1=1';
    const params = [];
    let paramIndex = 1;

    if (search) {
      query += ` AND (name ILIKE $${paramIndex} OR phone ILIKE $${paramIndex} OR code ILIKE $${paramIndex})`;
      params.push(`%${search}%`);
      paramIndex++;
    }

    query += ` ORDER BY name LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    params.push(limit, offset);

    const result = await db.query(query, params);
    res.json(result.rows);
  } catch (error) {
    console.error('Get customers error:', error);
    res.status(500).json({ message: 'Lỗi lấy danh sách khách hàng' });
  }
};

// Get customer by ID
exports.getCustomerById = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await db.query('SELECT * FROM customers WHERE id = $1', [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Không tìm thấy khách hàng' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Get customer error:', error);
    res.status(500).json({ message: 'Lỗi lấy thông tin khách hàng' });
  }
};

// Create customer
exports.createCustomer = async (req, res) => {
  try {
    const { code, name, phone, email, address, taxCode, companyName, notes, debtLimit } = req.body;

    // Ensure we always have a customer code to satisfy DB constraints
    let customerCode = (code || '').trim();
    if (!customerCode) {
      customerCode = phone ? `KH-${phone}` : `KH-${Date.now()}`;
    }

    // Check if code exists
    const existing = await db.query('SELECT id FROM customers WHERE code = $1', [customerCode]);
    if (existing.rows.length > 0) {
      return res.status(400).json({ message: 'Mã khách hàng đã tồn tại' });
    }

    const result = await db.query(`
      INSERT INTO customers (code, name, phone, email, address, tax_code, company_name, notes, debt_limit)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING *
    `, [customerCode, name, phone, email, address, taxCode, companyName, notes, debtLimit || 0]);

    await auditLog(req.user.id, 'CREATE', 'customer', result.rows[0].id, null, result.rows[0], req);

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Create customer error:', error);
    res.status(500).json({ message: 'Lỗi tạo khách hàng' });
  }
};

// Update customer
exports.updateCustomer = async (req, res) => {
  try {
    const { id } = req.params;
    const { code, name, phone, email, address, taxCode, companyName, notes, debtLimit, isActive } = req.body;

    const oldCustomer = await db.query('SELECT * FROM customers WHERE id = $1', [id]);
    if (oldCustomer.rows.length === 0) {
      return res.status(404).json({ message: 'Không tìm thấy khách hàng' });
    }

    const result = await db.query(`
      UPDATE customers 
      SET code = $1, name = $2, phone = $3, email = $4, address = $5,
          tax_code = $6, company_name = $7, notes = $8, debt_limit = $9, 
          is_active = $10, updated_at = CURRENT_TIMESTAMP
      WHERE id = $11
      RETURNING *
    `, [code, name, phone, email, address, taxCode, companyName, notes, debtLimit, isActive, id]);

    await auditLog(req.user.id, 'UPDATE', 'customer', id, oldCustomer.rows[0], result.rows[0], req);

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Update customer error:', error);
    res.status(500).json({ message: 'Lỗi cập nhật khách hàng' });
  }
};

// Get customer purchase history
exports.getCustomerHistory = async (req, res) => {
  try {
    const { id } = req.params;
    const { startDate, endDate } = req.query;

    let query = `
      SELECT so.*, u.full_name as created_by_name
      FROM sales_orders so
      LEFT JOIN users u ON so.created_by = u.id
      WHERE so.customer_id = $1
    `;
    const params = [id];
    let paramIndex = 2;

    if (startDate) {
      query += ` AND so.sale_date >= $${paramIndex++}`;
      params.push(startDate);
    }

    if (endDate) {
      query += ` AND so.sale_date <= $${paramIndex++}`;
      params.push(endDate);
    }

    query += ' ORDER BY so.sale_date DESC';

    const result = await db.query(query, params);
    res.json(result.rows);
  } catch (error) {
    console.error('Get customer history error:', error);
    res.status(500).json({ message: 'Lỗi lấy lịch sử mua hàng' });
  }
};

// Delete customer
exports.deleteCustomer = async (req, res) => {
  try {
    const { id } = req.params;

    // Check if customer has orders
    const hasOrders = await db.query('SELECT id FROM sales_orders WHERE customer_id = $1 LIMIT 1', [id]);
    if (hasOrders.rows.length > 0) {
      return res.status(400).json({ message: 'Không thể xóa khách hàng đã có đơn hàng' });
    }

    const oldCustomer = await db.query('SELECT * FROM customers WHERE id = $1', [id]);
    await db.query('DELETE FROM customers WHERE id = $1', [id]);

    await auditLog(req.user.id, 'DELETE', 'customer', id, oldCustomer.rows[0], null, req);

    res.json({ message: 'Đã xóa khách hàng' });
  } catch (error) {
    console.error('Delete customer error:', error);
    res.status(500).json({ message: 'Lỗi xóa khách hàng' });
  }
};
