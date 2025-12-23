const express = require('express');
const router = express.Router();
const inventoryController = require('../controllers/inventoryController');
const { authMiddleware } = require('../middleware/auth');

router.get('/', authMiddleware, inventoryController.getInventory);
router.post('/receipt', authMiddleware, inventoryController.receiptInventory);
router.post('/adjustment', authMiddleware, inventoryController.adjustInventory);
router.get('/history', authMiddleware, inventoryController.getInventoryHistory);
router.get('/check-stock', authMiddleware, inventoryController.checkStock);

module.exports = router;
