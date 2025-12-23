const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');

router.post('/login', authController.login);
router.post('/register', authMiddleware, roleMiddleware('admin'), authController.register);
router.get('/me', authMiddleware, authController.getMe);

module.exports = router;
