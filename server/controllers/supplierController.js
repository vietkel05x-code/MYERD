const db = require('../config/database');

// Get all suppliers
exports.getSuppliers = async (req, res) => {
  try {
    const result = await db.query(`
      SELECT * FROM suppliers
      ORDER BY name ASC
    `);
    res.json(result.rows);
  } catch (error) {
    console.error('Get suppliers error:', error);
    res.status(500).json({ message: 'Lỗi lấy danh sách nhà cung cấp' });
  }
};

// Get supplier by ID
exports.getSupplierById = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await db.query('SELECT * FROM suppliers WHERE id = $1', [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Không tìm thấy nhà cung cấp' });
    }
    
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Get supplier error:', error);
    res.status(500).json({ message: 'Lỗi lấy thông tin nhà cung cấp' });
  }
};

// Create supplier
exports.createSupplier = async (req, res) => {
  try {
    const { code, name, phone, email, address, contactPerson, taxCode } = req.body;

    // Check if code already exists
    const existing = await db.query('SELECT id FROM suppliers WHERE code = $1', [code]);
    if (existing.rows.length > 0) {
      return res.status(400).json({ message: 'Mã nhà cung cấp đã tồn tại' });
    }

    const result = await db.query(
      `INSERT INTO suppliers (code, name, phone, email, address, contact_person, tax_code)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [code, name, phone, email, address, contactPerson, taxCode]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Create supplier error:', error);
    res.status(500).json({ message: 'Lỗi tạo nhà cung cấp' });
  }
};

// Update supplier
exports.updateSupplier = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, phone, email, address, contactPerson, taxCode } = req.body;

    const result = await db.query(
      `UPDATE suppliers 
       SET name = $1, phone = $2, email = $3, address = $4, 
           contact_person = $5, tax_code = $6, updated_at = CURRENT_TIMESTAMP
       WHERE id = $7
       RETURNING *`,
      [name, phone, email, address, contactPerson, taxCode, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Không tìm thấy nhà cung cấp' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Update supplier error:', error);
    res.status(500).json({ message: 'Lỗi cập nhật nhà cung cấp' });
  }
};

// Delete supplier
exports.deleteSupplier = async (req, res) => {
  try {
    const { id } = req.params;

    // Check if supplier has purchase orders
    const orders = await db.query('SELECT id FROM purchase_orders WHERE supplier_id = $1 LIMIT 1', [id]);
    if (orders.rows.length > 0) {
      return res.status(400).json({ message: 'Không thể xóa nhà cung cấp đã có phiếu nhập hàng' });
    }

    const result = await db.query('DELETE FROM suppliers WHERE id = $1 RETURNING *', [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Không tìm thấy nhà cung cấp' });
    }

    res.json({ message: 'Đã xóa nhà cung cấp' });
  } catch (error) {
    console.error('Delete supplier error:', error);
    res.status(500).json({ message: 'Lỗi xóa nhà cung cấp' });
  }
};
