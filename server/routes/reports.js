const express = require('express');
const router = express.Router();
const reportController = require('../controllers/reportController');
const { authMiddleware } = require('../middleware/auth');

router.get('/revenue', authMiddleware, reportController.getRevenueReport);
router.get('/inventory', authMiddleware, reportController.getInventoryReport);
router.get('/profit', authMiddleware, reportController.getProfitReport);
router.get('/debt', authMiddleware, reportController.getDebtReport);
router.get('/top-selling', authMiddleware, reportController.getTopSellingProducts);
router.get('/dashboard', authMiddleware, reportController.getDashboardStats);

module.exports = router;
