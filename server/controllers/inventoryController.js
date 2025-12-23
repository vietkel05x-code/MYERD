const db = require('../config/database');
const { auditLog } = require('../middleware/auditLog');

// Get inventory with filters
exports.getInventory = async (req, res) => {
  try {
    const { search, lowStock, warehouse } = req.query;

    let query = `
      SELECT i.*, p.sku, p.name, p.unit, p.stock_min, p.price_cost, p.price_sell,
             p.image_url, w.name as warehouse_name
      FROM inventory i
      JOIN products p ON i.product_id = p.id
      JOIN warehouses w ON i.warehouse_id = w.id
      WHERE 1=1
    `;
    const params = [];
    let paramIndex = 1;

    if (search) {
      query += ` AND (p.name ILIKE $${paramIndex} OR p.sku ILIKE $${paramIndex})`;
      params.push(`%${search}%`);
      paramIndex++;
    }

    if (lowStock === 'true') {
      query += ` AND i.quantity <= p.stock_min`;
    }

    if (warehouse) {
      query += ` AND i.warehouse_id = $${paramIndex++}`;
      params.push(warehouse);
    }

    query += ' ORDER BY p.name';

    const result = await db.query(query, params);
    res.json(result.rows);
  } catch (error) {
    console.error('Get inventory error:', error);
    res.status(500).json({ message: 'Lỗi lấy dữ liệu tồn kho' });
  }
};

// Receipt (Nhập kho)
exports.receiptInventory = async (req, res) => {
  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');

    const { productId, warehouseId = 1, quantity, lotNumber, expiryDate, notes } = req.body;

    if (quantity <= 0) {
      throw new Error('Số lượng phải lớn hơn 0');
    }

    // Get current inventory
    const currentInv = await client.query(
      'SELECT * FROM inventory WHERE product_id = $1 AND warehouse_id = $2 AND COALESCE(lot_number, \'\') = $3',
      [productId, warehouseId, lotNumber || '']
    );

    let newQuantity;
    if (currentInv.rows.length > 0) {
      // Update existing
      newQuantity = currentInv.rows[0].quantity + quantity;
      await client.query(
        'UPDATE inventory SET quantity = $1, last_updated = CURRENT_TIMESTAMP WHERE id = $2',
        [newQuantity, currentInv.rows[0].id]
      );
    } else {
      // Insert new
      newQuantity = quantity;
      await client.query(
        'INSERT INTO inventory (product_id, warehouse_id, quantity, lot_number, expiry_date) VALUES ($1, $2, $3, $4, $5)',
        [productId, warehouseId, quantity, lotNumber, expiryDate]
      );
    }

    // Create transaction record
    const transactionNumber = `NH${Date.now()}`;
    await client.query(
      `INSERT INTO transactions (transaction_number, transaction_type, ref_type, ref_id, amount, description, created_by)
       VALUES ($1, 'purchase', 'inventory_receipt', $2, 0, $3, $4)`,
      [transactionNumber, productId, notes || 'Nhập kho', req.user.id]
    );

    await client.query('COMMIT');

    // Audit log
    await auditLog(req.user.id, 'RECEIPT', 'inventory', productId, 
      { quantity: currentInv.rows[0]?.quantity || 0 }, 
      { quantity: newQuantity }, req);

    res.json({ message: 'Nhập kho thành công', quantity: newQuantity });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Receipt inventory error:', error);
    res.status(500).json({ message: error.message || 'Lỗi nhập kho' });
  } finally {
    client.release();
  }
};

// Adjustment (Điều chỉnh tồn kho)
exports.adjustInventory = async (req, res) => {
  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');

    const { productId, warehouseId = 1, newQuantity, reason, notes } = req.body;

    if (newQuantity < 0) {
      throw new Error('Số lượng không thể âm');
    }

    if (!reason) {
      throw new Error('Phải có lý do điều chỉnh');
    }

    // Get current inventory
    const currentInv = await client.query(
      'SELECT * FROM inventory WHERE product_id = $1 AND warehouse_id = $2',
      [productId, warehouseId]
    );

    let quantityBefore = 0;
    let inventoryId;

    if (currentInv.rows.length === 0) {
      // Create new inventory record if doesn't exist
      const insertResult = await client.query(
        'INSERT INTO inventory (product_id, warehouse_id, quantity) VALUES ($1, $2, $3) RETURNING id',
        [productId, warehouseId, newQuantity]
      );
      inventoryId = insertResult.rows[0].id;
      quantityBefore = 0;
    } else {
      inventoryId = currentInv.rows[0].id;
      quantityBefore = parseFloat(currentInv.rows[0].quantity) || 0;
      // Update inventory
      await client.query(
        'UPDATE inventory SET quantity = $1, last_updated = CURRENT_TIMESTAMP WHERE id = $2',
        [newQuantity, inventoryId]
      );
    }

    const quantityAdjusted = newQuantity - quantityBefore;

    // Create adjustment record
    const adjustmentNumber = `DC${Date.now()}`;
    await client.query(
      `INSERT INTO inventory_adjustments 
       (adjustment_number, product_id, warehouse_id, quantity_before, quantity_adjusted, quantity_after, reason, notes, created_by, approved_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $9)`,
      [adjustmentNumber, productId, warehouseId, quantityBefore, quantityAdjusted, newQuantity, reason, notes, req.user.id]
    );

    await client.query('COMMIT');

    // Audit log
    await auditLog(req.user.id, 'ADJUST', 'inventory', productId,
      { quantity: quantityBefore },
      { quantity: newQuantity, reason }, req);

    res.json({ 
      message: 'Điều chỉnh tồn kho thành công',
      adjustmentNumber,
      quantityBefore,
      quantityAfter: newQuantity
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Adjust inventory error:', error);
    res.status(500).json({ message: error.message || 'Lỗi điều chỉnh tồn kho' });
  } finally {
    client.release();
  }
};

// Get inventory history
exports.getInventoryHistory = async (req, res) => {
  try {
    const { productId, startDate, endDate } = req.query;

    let query = `
      SELECT ia.*, u.full_name as created_by_name, p.name as product_name, p.sku
      FROM inventory_adjustments ia
      JOIN users u ON ia.created_by = u.id
      JOIN products p ON ia.product_id = p.id
      WHERE 1=1
    `;
    const params = [];
    let paramIndex = 1;

    if (productId) {
      query += ` AND ia.product_id = $${paramIndex++}`;
      params.push(productId);
    }

    if (startDate) {
      query += ` AND ia.created_at >= $${paramIndex++}`;
      params.push(startDate);
    }

    if (endDate) {
      query += ` AND ia.created_at <= $${paramIndex++}`;
      params.push(endDate);
    }

    query += ' ORDER BY ia.created_at DESC';

    const result = await db.query(query, params);
    res.json(result.rows);
  } catch (error) {
    console.error('Get inventory history error:', error);
    res.status(500).json({ message: 'Lỗi lấy lịch sử điều chỉnh' });
  }
};

// Check stock availability
exports.checkStock = async (req, res) => {
  try {
    const { productId, quantity, warehouseId = 1 } = req.query;

    const result = await db.query(
      'SELECT quantity FROM inventory WHERE product_id = $1 AND warehouse_id = $2',
      [productId, warehouseId]
    );

    if (result.rows.length === 0) {
      return res.json({ available: false, currentStock: 0 });
    }

    const currentStock = result.rows[0].quantity;
    const available = currentStock >= parseInt(quantity);

    res.json({ available, currentStock, requested: parseInt(quantity) });
  } catch (error) {
    console.error('Check stock error:', error);
    res.status(500).json({ message: 'Lỗi kiểm tra tồn kho' });
  }
};
