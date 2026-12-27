const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');

async function setup() {
  if (!process.env.DATABASE_URL) {
    console.log('No DATABASE_URL found, skipping database setup.');
    return;
  }

  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
  });

  try {
    console.log('Connecting to database...');
    const sql = fs.readFileSync(path.join(__dirname, '../sql/setup-games.sql'), 'utf8');
    await pool.query(sql);
    console.log('Database setup complete: games table ready and seeded.');
  } catch (err) {
    console.error('Database setup error:', err.message);
  } finally {
    await pool.end();
  }
}

setup();
