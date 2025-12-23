const express = require('express');
const router = express.Router();
const variantController = require('../controllers/variantController');
const { authMiddleware } = require('../middleware/auth');

// All routes require authentication
router.use(authMiddleware);

// Get all variants for a product
router.get('/products/:productId/variants', variantController.getProductVariants);

// Create variant for a product
router.post('/products/:productId/variants', variantController.createVariant);

// Bulk create variants
router.post('/products/:productId/variants/bulk', variantController.bulkCreateVariants);

// Get variant by barcode (for POS)
router.get('/variants/barcode/:barcode', variantController.getVariantByBarcode);

// Update variant
router.put('/variants/:variantId', variantController.updateVariant);

// Delete variant
router.delete('/variants/:variantId', variantController.deleteVariant);

module.exports = router;
