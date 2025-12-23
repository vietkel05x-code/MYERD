const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files (images, etc.)
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/products', require('./routes/products'));
app.use('/api/categories', require('./routes/categories'));
app.use('/api/inventory', require('./routes/inventory'));
app.use('/api/sales', require('./routes/sales'));
app.use('/api/customers', require('./routes/customers'));
app.use('/api/suppliers', require('./routes/suppliers'));
app.use('/api/reports', require('./routes/reports'));
app.use('/api/uploads', require('./routes/uploads'));
app.use('/api/stock-in', require('./routes/stockIn'));
app.use('/api', require('./routes/variants'));

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(err.status || 500).json({
    message: err.message || 'Internal server error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

app.listen(PORT, '0.0.0.0', () => {
  const os = require('os');
  const networkInterfaces = os.networkInterfaces();
  let localIP = 'localhost';
  
  // Tìm địa chỉ IP local
  Object.keys(networkInterfaces).forEach((interfaceName) => {
    networkInterfaces[interfaceName].forEach((iface) => {
      if (iface.family === 'IPv4' && !iface.internal) {
        localIP = iface.address;
      }
    });
  });

  console.log(`
╔═══════════════════════════════════════════════════════════╗
║   HỆ THỐNG QUẢN LÝ CỬA HÀNG ĐIỆN NƯỚC                     ║
╠═══════════════════════════════════════════════════════════╣
║   Server đang chạy tại:                                   ║
║   - Local:   http://localhost:${PORT}                     ║
║   - Network: http://${localIP}:${PORT}                    ║
║   Environment: ${process.env.NODE_ENV || 'development'}   ║
║   Database: ${process.env.DB_NAME || 'Not configured'}    ║
╠═══════════════════════════════════════════════════════════╣
║   Truy cập từ điện thoại:                                 ║
║   Mở trình duyệt và vào: http://${localIP}:3000           ║
╚═══════════════════════════════════════════════════════════╝
  `);
});

module.exports = app;
