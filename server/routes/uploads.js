const express = require('express');
const router = express.Router();
const upload = require('../middleware/upload');
const { authMiddleware } = require('../middleware/auth');
const path = require('path');
const fs = require('fs');

// Upload image endpoint
router.post('/upload', authMiddleware, upload.single('image'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Vui lòng chọn file ảnh' });
    }

    // Return relative path to store in database
    const imagePath = `/uploads/images/${req.file.filename}`;
    
    res.json({
      message: 'Tải ảnh lên thành công',
      imagePath: imagePath,
      filename: req.file.filename
    });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ message: error.message || 'Lỗi tải ảnh lên' });
  }
});

// Delete image endpoint
router.delete('/delete/:filename', authMiddleware, (req, res) => {
  try {
    const { filename } = req.params;
    
    // Prevent directory traversal
    if (filename.includes('..') || filename.includes('/')) {
      return res.status(400).json({ message: 'Tên file không hợp lệ' });
    }

    const filePath = path.join(__dirname, '../uploads/images', filename);
    
    // Check if file exists
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ message: 'File không tồn tại' });
    }

    // Delete file
    fs.unlinkSync(filePath);
    
    res.json({ message: 'Đã xóa ảnh' });
  } catch (error) {
    console.error('Delete image error:', error);
    res.status(500).json({ message: 'Lỗi xóa ảnh' });
  }
});

module.exports = router;
