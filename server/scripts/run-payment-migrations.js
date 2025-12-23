const { Pool } = require('pg');
require('dotenv').config();
const fs = require('fs');
const path = require('path');

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'cuahang_diennuoc',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || '123456789',
});

async function runMigration() {
  try {
    console.log('🔄 Đang chạy migration...');
    console.log('📊 Kết nối tới:', {
      host: pool.options.host,
      port: pool.options.port,
      database: pool.options.database,
      user: pool.options.user
    });
    
    // Test connection first
    const testResult = await pool.query('SELECT NOW()');
    console.log('✅ Kết nối database thành công!');
    
    const sql = fs.readFileSync(
      path.join(__dirname, '../../database/create_purchase_order_payments.sql'),
      'utf8'
    );
    
    await pool.query(sql);
    console.log('✅ Purchase order payments migration thành công!');
    
    // Also run sale_payments migration
    const saleSql = fs.readFileSync(
      path.join(__dirname, '../../database/create_sale_payments.sql'),
      'utf8'
    );
    
    await pool.query(saleSql);
    console.log('✅ Sale payments migration thành công!');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Migration error:', error.message);
    console.error('Stack:', error.stack);
    process.exit(1);
  }
}

runMigration();
