const express = require('express');
const router = express.Router();
const stockInController = require('../controllers/stockInController');
const { authMiddleware } = require('../middleware/auth');

// Get all stock-in records
router.get('/', authMiddleware, stockInController.getStockIns);

// Get stock-in detail
router.get('/:id', authMiddleware, stockInController.getStockInById);

// Create new stock-in
router.post('/', authMiddleware, stockInController.createStockIn);

// Receive stock (update inventory)
router.post('/:id/receive', authMiddleware, stockInController.receiveStock);

// Cancel stock-in
router.post('/:id/cancel', authMiddleware, stockInController.cancelStockIn);

// Make payment
router.post('/:id/payment', authMiddleware, stockInController.makePayment);

// Get suppliers
router.get('/meta/suppliers', authMiddleware, stockInController.getSuppliers);

// Get warehouses
router.get('/meta/warehouses', authMiddleware, stockInController.getWarehouses);

module.exports = router;
