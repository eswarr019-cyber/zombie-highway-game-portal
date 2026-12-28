const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');

const ASSETS = [
  ['night-shift', 'image', 'image/jpeg', 'night-shift.jpg'],
  ['ridge-climb', 'image', 'image/jpeg', 'ridge-climb.jpg'],
  ['beat-lane', 'image', 'image/jpeg', 'beat-lane.jpg'],
  ['yard-line', 'image', 'image/jpeg', 'yard-line.jpg'],
  ['cold-deck', 'image', 'image/jpeg', 'cold-deck.jpg'],
];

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

    const mediaDir = path.join(__dirname, '../seed/media');
    for (const [gameId, kind, mime, file] of ASSETS) {
      const filePath = path.join(mediaDir, file);
      const data = fs.readFileSync(filePath);
      await pool.query(
        `INSERT INTO game_assets (game_id, kind, mime, data)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (game_id, kind) DO UPDATE SET mime = EXCLUDED.mime, data = EXCLUDED.data`,
        [gameId, kind, mime, data]
      );
      console.log('Stored asset', gameId, kind, data.length, 'bytes');
    }
    console.log('Database setup complete: games and media stored.');
  } catch (err) {
    console.error('Database setup error:', err.message);
  } finally {
    await pool.end();
  }
}

setup();
