const db = require('../config/database');

// Get all variants for a product
const getProductVariants = async (req, res) => {
  try {
    const { productId } = req.params;
    
    const result = await db.query(
      `SELECT * FROM product_variants 
       WHERE product_id = $1 
       ORDER BY variant_name ASC`,
      [productId]
    );
    
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching product variants:', error);
    res.status(500).json({ message: 'Lỗi lấy danh sách biến thể' });
  }
};

// Create variant for a product
const createVariant = async (req, res) => {
  try {
    const { productId } = req.params;
    const {
      variantName,
      sku,
      barcode,
      priceCost,
      priceSell,
      stockQuantity,
      stockMin,
      isActive
    } = req.body;

    // Check if SKU already exists
    const skuCheck = await db.query(
      'SELECT id FROM product_variants WHERE sku = $1',
      [sku]
    );
    if (skuCheck.rows.length > 0) {
      return res.status(400).json({ message: 'Mã SKU đã tồn tại' });
    }

    // Check if barcode already exists (if provided)
    if (barcode) {
      const barcodeCheck = await db.query(
        'SELECT id FROM product_variants WHERE barcode = $1',
        [barcode]
      );
      if (barcodeCheck.rows.length > 0) {
        return res.status(400).json({ message: 'Mã vạch đã tồn tại' });
      }
    }

    const result = await db.query(
      `INSERT INTO product_variants 
       (product_id, variant_name, sku, barcode, price_cost, price_sell, stock_quantity, stock_min, is_active)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING *`,
      [productId, variantName, sku, barcode || null, priceCost || 0, priceSell, stockQuantity || 0, stockMin || 0, isActive !== false]
    );

    // Update parent product to mark it has variants
    await db.query(
      'UPDATE products SET has_variants = true WHERE id = $1',
      [productId]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Error creating variant:', error);
    res.status(500).json({ message: 'Lỗi tạo biến thể sản phẩm' });
  }
};

// Update variant
const updateVariant = async (req, res) => {
  try {
    const { variantId } = req.params;
    const {
      variantName,
      sku,
      barcode,
      priceCost,
      priceSell,
      stockQuantity,
      stockMin,
      isActive
    } = req.body;

    // Check if SKU already exists (excluding current variant)
    const skuCheck = await db.query(
      'SELECT id FROM product_variants WHERE sku = $1 AND id != $2',
      [sku, variantId]
    );
    if (skuCheck.rows.length > 0) {
      return res.status(400).json({ message: 'Mã SKU đã tồn tại' });
    }

    // Check if barcode already exists (if provided, excluding current variant)
    if (barcode) {
      const barcodeCheck = await db.query(
        'SELECT id FROM product_variants WHERE barcode = $1 AND id != $2',
        [barcode, variantId]
      );
      if (barcodeCheck.rows.length > 0) {
        return res.status(400).json({ message: 'Mã vạch đã tồn tại' });
      }
    }

    const result = await db.query(
      `UPDATE product_variants 
       SET variant_name = $1, sku = $2, barcode = $3, price_cost = $4, 
           price_sell = $5, stock_quantity = $6, stock_min = $7, is_active = $8,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $9
       RETURNING *`,
      [variantName, sku, barcode || null, priceCost || 0, priceSell, stockQuantity || 0, stockMin || 0, isActive !== false, variantId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Không tìm thấy biến thể' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error updating variant:', error);
    res.status(500).json({ message: 'Lỗi cập nhật biến thể' });
  }
};

// Delete variant
const deleteVariant = async (req, res) => {
  try {
    const { variantId } = req.params;

    // Get product_id before deleting
    const variantResult = await db.query(
      'SELECT product_id FROM product_variants WHERE id = $1',
      [variantId]
    );

    if (variantResult.rows.length === 0) {
      return res.status(404).json({ message: 'Không tìm thấy biến thể' });
    }

    const productId = variantResult.rows[0].product_id;

    // Delete variant
    await db.query('DELETE FROM product_variants WHERE id = $1', [variantId]);

    // Check if product still has other variants
    const remainingVariants = await db.query(
      'SELECT COUNT(*) as count FROM product_variants WHERE product_id = $1',
      [productId]
    );

    // If no variants left, update parent product
    if (parseInt(remainingVariants.rows[0].count) === 0) {
      await db.query(
        'UPDATE products SET has_variants = false WHERE id = $1',
        [productId]
      );
    }

    res.json({ message: 'Đã xóa biến thể thành công' });
  } catch (error) {
    console.error('Error deleting variant:', error);
    res.status(500).json({ message: 'Lỗi xóa biến thể' });
  }
};

// Get variant by barcode (for POS scanning)
const getVariantByBarcode = async (req, res) => {
  try {
    const { barcode } = req.params;

    const result = await db.query(
      `SELECT v.*, p.name as product_name, p.image_url
       FROM product_variants v
       JOIN products p ON v.product_id = p.id
       WHERE v.barcode = $1 AND v.is_active = true`,
      [barcode]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Không tìm thấy sản phẩm' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error fetching variant by barcode:', error);
    res.status(500).json({ message: 'Lỗi tìm kiếm sản phẩm' });
  }
};

// Bulk create variants (useful for creating multiple sizes at once)
const bulkCreateVariants = async (req, res) => {
  try {
    const { productId } = req.params;
    const { variants } = req.body; // Array of variant objects

    if (!Array.isArray(variants) || variants.length === 0) {
      return res.status(400).json({ message: 'Dữ liệu biến thể không hợp lệ' });
    }

    const createdVariants = [];
    
    for (const variant of variants) {
      const { variantName, sku, barcode, priceCost, priceSell, stockQuantity, stockMin } = variant;

      // Check SKU uniqueness
      const skuCheck = await db.query(
        'SELECT id FROM product_variants WHERE sku = $1',
        [sku]
      );
      if (skuCheck.rows.length > 0) {
        return res.status(400).json({ message: `Mã SKU ${sku} đã tồn tại` });
      }

      const result = await db.query(
        `INSERT INTO product_variants 
         (product_id, variant_name, sku, barcode, price_cost, price_sell, stock_quantity, stock_min, is_active)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, true)
         RETURNING *`,
        [productId, variantName, sku, barcode || null, priceCost || 0, priceSell, stockQuantity || 0, stockMin || 0]
      );

      createdVariants.push(result.rows[0]);
    }

    // Update parent product to mark it has variants
    await db.query(
      'UPDATE products SET has_variants = true WHERE id = $1',
      [productId]
    );

    res.status(201).json(createdVariants);
  } catch (error) {
    console.error('Error bulk creating variants:', error);
    res.status(500).json({ message: 'Lỗi tạo hàng loạt biến thể' });
  }
};

module.exports = {
  getProductVariants,
  createVariant,
  updateVariant,
  deleteVariant,
  getVariantByBarcode,
  bulkCreateVariants
};
