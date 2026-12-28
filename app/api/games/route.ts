import { NextResponse } from 'next/server';
import { Pool } from 'pg';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
});

export async function GET() {
  try {
    const result = await pool.query(
      `SELECT id, title, description, status, image_url, playable, play_path,
              engine_sound_url, gun_sound_url, shotgun_sound_url
       FROM games ORDER BY sort_order`
    );
    return NextResponse.json(result.rows);
  } catch (error) {
    console.error('Database error:', error);
    return NextResponse.json({ error: 'Failed to load games' }, { status: 500 });
  }
}
