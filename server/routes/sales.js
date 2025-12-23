const express = require('express');
const router = express.Router();
const salesController = require('../controllers/salesController');
const { authMiddleware } = require('../middleware/auth');

router.post('/', authMiddleware, salesController.createSaleOrder);
router.get('/', authMiddleware, salesController.getSaleOrders);
router.get('/suspended', authMiddleware, salesController.getSuspendedOrders);
router.get('/drafts', authMiddleware, salesController.getDraftOrders);
router.post('/drafts', authMiddleware, salesController.saveDraftOrder);
router.post('/drafts/:id/complete', authMiddleware, salesController.completeDraftOrder);
router.delete('/drafts/:id', authMiddleware, salesController.deleteDraftOrder);
router.get('/:id', authMiddleware, salesController.getSaleOrder);
router.post('/:id/suspend', authMiddleware, salesController.suspendSaleOrder);
router.post('/:id/cancel', authMiddleware, salesController.cancelSaleOrder);
router.post('/:id/payment', authMiddleware, salesController.makePayment);

module.exports = router;
