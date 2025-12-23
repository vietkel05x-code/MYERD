const { pool } = require('../config/database');

async function testConnection() {
  try {
    console.log('Testing database connection...');
    
    const result = await pool.query('SELECT NOW() as current_time, version() as version');
    
    console.log('✅ Database connection successful!');
    console.log('Current time:', result.rows[0].current_time);
    console.log('PostgreSQL version:', result.rows[0].version);
    
    // Test tables
    const tables = await pool.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public'
      ORDER BY table_name
    `);
    
    console.log('\n📋 Tables in database:', tables.rowCount);
    tables.rows.forEach(row => console.log('  -', row.table_name));
    
    // Test default user
    const users = await pool.query('SELECT username, role FROM users');
    console.log('\n👤 Users:', users.rowCount);
    users.rows.forEach(row => console.log(`  - ${row.username} (${row.role})`));
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Database connection failed:', error.message);
    console.error('\nPlease check:');
    console.error('1. PostgreSQL is running');
    console.error('2. Database "cuahang_diennuoc" exists');
    console.error('3. .env file has correct credentials');
    console.error('4. Run "npm run init-db" if tables are missing');
    process.exit(1);
  }
}

testConnection();
