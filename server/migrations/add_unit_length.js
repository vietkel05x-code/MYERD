const { Pool } = require('pg');

const pool = new Pool({
  host: 'localhost',
  port: 5432,
  database: 'cuahang_diennuoc',
  user: 'postgres',
  password: '123456789',
});

async function addUnitLength() {
  try {
    console.log('🔄 Adding unit_length column to products table...');
    
    await pool.query(`
      ALTER TABLE products 
      ADD COLUMN IF NOT EXISTS unit_length DECIMAL(10, 2)
    `);
    
    console.log('✅ Column unit_length added successfully');
    await pool.end();
    process.exit(0);
  } catch (error) {
    console.error('❌ Error adding column:', error.message);
    await pool.end();
    process.exit(1);
  }
}

addUnitLength();
