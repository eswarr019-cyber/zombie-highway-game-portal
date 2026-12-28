const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');

const ASSETS = [
  ['zombie-highway', 'image', 'image/jpeg', 'zombie-highway.jpg'],
  ['galaxy-explorer', 'image', 'image/jpeg', 'galaxy-explorer.jpg'],
  ['dino-island', 'image', 'image/jpeg', 'dino-island.jpg'],
  ['deep-sea', 'image', 'image/jpeg', 'deep-sea.jpg'],
  ['offroad', 'image', 'image/jpeg', 'offroad.jpg'],
  ['zombie-highway', 'engine', 'audio/wav', 'engine.wav'],
  ['zombie-highway', 'gun', 'audio/wav', 'gun.wav'],
  ['zombie-highway', 'shotgun', 'audio/wav', 'shotgun.wav'],
  ['zombie-highway', 'car', 'image/jpeg', 'car.jpg'],
  ['zombie-highway', 'zombie', 'image/jpeg', 'zombie-bright.jpg'],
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
