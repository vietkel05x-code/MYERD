const db = require('../config/database');
const { auditLog } = require('../middleware/auditLog');

// Get all categories
exports.getCategories = async (req, res) => {
  try {
    const result = await db.query(`
      SELECT c.*, 
             COUNT(p.id) as product_count
      FROM categories c
      LEFT JOIN products p ON c.id = p.category_id
      GROUP BY c.id
      ORDER BY c.name
    `);

    res.json(result.rows);
  } catch (error) {
    console.error('Get categories error:', error);
    res.status(500).json({ message: 'Lỗi lấy danh sách danh mục' });
  }
};

// Get category by ID
exports.getCategoryById = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await db.query(
      'SELECT * FROM categories WHERE id = $1',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Không tìm thấy danh mục' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Get category error:', error);
    res.status(500).json({ message: 'Lỗi lấy thông tin danh mục' });
  }
};

// Create category
exports.createCategory = async (req, res) => {
  try {
    const { name, description } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ message: 'Tên danh mục không được để trống' });
    }

    // Check if category exists
    const existing = await db.query('SELECT id FROM categories WHERE LOWER(name) = LOWER($1)', [name]);
    if (existing.rows.length > 0) {
      return res.status(400).json({ message: 'Danh mục này đã tồn tại' });
    }

    const result = await db.query(`
      INSERT INTO categories (name, description)
      VALUES ($1, $2)
      RETURNING *
    `, [name, description || null]);

    await auditLog(req.user.id, 'CREATE', 'category', result.rows[0].id, null, result.rows[0], req);

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Create category error:', error);
    res.status(500).json({ message: 'Lỗi tạo danh mục' });
  }
};

// Update category
exports.updateCategory = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ message: 'Tên danh mục không được để trống' });
    }

    // Check for duplicate name (excluding current category)
    const duplicate = await db.query('SELECT id FROM categories WHERE LOWER(name) = LOWER($1) AND id != $2', [name, id]);
    if (duplicate.rows.length > 0) {
      return res.status(400).json({ message: 'Tên danh mục đã tồn tại' });
    }

    const oldCategory = await db.query('SELECT * FROM categories WHERE id = $1', [id]);
    if (oldCategory.rows.length === 0) {
      return res.status(404).json({ message: 'Không tìm thấy danh mục' });
    }

    const result = await db.query(`
      UPDATE categories 
      SET name = $1, description = $2
      WHERE id = $3
      RETURNING *
    `, [name, description || null, id]);

    // Audit log - handle case where req.user might not exist
    try {
      if (req.user && req.user.id) {
        await auditLog(req.user.id, 'UPDATE', 'category', id, oldCategory.rows[0], result.rows[0], req);
      }
    } catch (auditError) {
      console.error('Audit log error (non-critical):', auditError);
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Update category error:', error);
    console.error('Error details:', error.message, error.stack);
    res.status(500).json({ message: error.message || 'Lỗi cập nhật danh mục' });
  }
};

// Delete category
exports.deleteCategory = async (req, res) => {
  try {
    const { id } = req.params;

    // Check if category has products
    const hasProducts = await db.query(
      'SELECT id FROM products WHERE category_id = $1 LIMIT 1',
      [id]
    );
    if (hasProducts.rows.length > 0) {
      return res.status(400).json({ message: 'Không thể xóa danh mục đã có sản phẩm' });
    }

    const oldCategory = await db.query('SELECT * FROM categories WHERE id = $1', [id]);
    await db.query('DELETE FROM categories WHERE id = $1', [id]);

    await auditLog(req.user.id, 'DELETE', 'category', id, oldCategory.rows[0], null, req);

    res.json({ message: 'Đã xóa danh mục' });
  } catch (error) {
    console.error('Delete category error:', error);
    res.status(500).json({ message: 'Lỗi xóa danh mục' });
  }
};

// Assign products to category (bulk update)
exports.assignProductsToCategory = async (req, res) => {
  try {
    const { categoryId, productIds } = req.body;

    if (!categoryId || !Array.isArray(productIds) || productIds.length === 0) {
      return res.status(400).json({ message: 'Danh mục ID và danh sách sản phẩm bắt buộc' });
    }

    // Verify category exists
    const category = await db.query('SELECT id FROM categories WHERE id = $1', [categoryId]);
    if (category.rows.length === 0) {
      return res.status(404).json({ message: 'Không tìm thấy danh mục' });
    }

    // Update products
    const result = await db.query(`
      UPDATE products 
      SET category_id = $1, updated_at = CURRENT_TIMESTAMP
      WHERE id = ANY($2::int[])
      RETURNING id, name, category_id
    `, [categoryId, productIds]);

    // Audit log for each product
    for (const product of result.rows) {
      await auditLog(req.user.id, 'UPDATE', 'product', product.id, null, { ...product, category_id: categoryId }, req);
    }

    res.json({
      message: `Đã gán ${result.rows.length} sản phẩm vào danh mục`,
      updatedCount: result.rows.length
    });
  } catch (error) {
    console.error('Assign products to category error:', error);
    res.status(500).json({ message: 'Lỗi gán sản phẩm vào danh mục' });
  }
};
