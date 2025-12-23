const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/database');
const { auditLog } = require('../middleware/auditLog');

// Login
exports.login = async (req, res) => {
  try {
    const { username, password } = req.body;

    // Find user
    const result = await db.query(
      'SELECT * FROM users WHERE username = $1 AND is_active = true',
      [username]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ message: 'Tên đăng nhập hoặc mật khẩu không đúng' });
    }

    const user = result.rows[0];

    // Check password
    const isValidPassword = await bcrypt.compare(password, user.password_hash);
    if (!isValidPassword) {
      return res.status(401).json({ message: 'Tên đăng nhập hoặc mật khẩu không đúng' });
    }

    // Update last login
    await db.query('UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = $1', [user.id]);

    // Create token
    const token = jwt.sign(
      { id: user.id, username: user.username, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRE || '7d' }
    );

    // Audit log
    await auditLog(user.id, 'LOGIN', 'user', user.id, null, null, req);

    res.json({
      token,
      user: {
        id: user.id,
        username: user.username,
        fullName: user.full_name,
        role: user.role,
        email: user.email
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Lỗi đăng nhập' });
  }
};

// Get current user
exports.getMe = async (req, res) => {
  try {
    if (!req.user || !req.user.id) {
      console.error('❌ getMe: req.user không tồn tại hoặc thiếu id');
      return res.status(401).json({ message: 'Unauthorized' });
    }

    const result = await db.query(
      'SELECT id, username, full_name, role, email, phone FROM users WHERE id = $1',
      [req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Không tìm thấy người dùng' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ message: 'Lỗi lấy thông tin người dùng' });
  }
};

// Register new user (admin only)
exports.register = async (req, res) => {
  try {
    const { username, password, fullName, role, email, phone } = req.body;

    // Check if username exists
    const existingUser = await db.query('SELECT id FROM users WHERE username = $1', [username]);
    if (existingUser.rows.length > 0) {
      return res.status(400).json({ message: 'Tên đăng nhập đã tồn tại' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const result = await db.query(
      `INSERT INTO users (username, password_hash, full_name, role, email, phone)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING id, username, full_name, role, email`,
      [username, hashedPassword, fullName, role || 'staff', email, phone]
    );

    // Audit log
    await auditLog(req.user.id, 'CREATE', 'user', result.rows[0].id, null, result.rows[0], req);

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ message: 'Lỗi tạo người dùng' });
  }
};
