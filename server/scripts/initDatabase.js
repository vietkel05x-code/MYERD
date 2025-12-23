const { createTables } = require('../models/schema');
const db = require('../config/database');

async function initDatabase() {
  try {
    console.log('Starting database initialization...');
    await createTables();
    console.log('Database initialization completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Database initialization failed:', error);
    process.exit(1);
  }
}

initDatabase();
