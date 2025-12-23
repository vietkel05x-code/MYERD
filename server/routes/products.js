const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');
const { authMiddleware } = require('../middleware/auth');

router.get('/', authMiddleware, productController.getProducts);
router.get('/low-stock', authMiddleware, productController.getLowStockProducts);
router.get('/search', authMiddleware, productController.searchProduct);
router.get('/barcode/:barcode', authMiddleware, productController.getProductByBarcode);
router.get('/sku/:sku', authMiddleware, productController.getProductBySku);
router.get('/:id/price-history', authMiddleware, productController.getPriceHistory);
router.get('/:id', authMiddleware, productController.getProductById);
router.post('/', authMiddleware, productController.createProduct);
router.put('/:id', authMiddleware, productController.updateProduct);
router.delete('/:id', authMiddleware, productController.deleteProduct);

module.exports = router;
