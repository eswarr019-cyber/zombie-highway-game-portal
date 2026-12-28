import { NextResponse } from 'next/server';
import { Pool } from 'pg';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
});

const KINDS = new Set(['image', 'engine', 'gun', 'shotgun', 'car', 'zombie']);

export async function GET(
  _request: Request,
  context: { params: Promise<{ gameId: string; kind: string }> }
) {
  const { gameId, kind } = await context.params;
  if (!KINDS.has(kind) || !/^[a-z0-9-]+$/.test(gameId)) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  try {
    const result = await pool.query(
      'SELECT mime, data FROM game_assets WHERE game_id = $1 AND kind = $2',
      [gameId, kind]
    );
    const row = result.rows[0] as { mime: string; data: Buffer } | undefined;
    if (!row) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    return new NextResponse(new Uint8Array(row.data), {
      headers: {
        'Content-Type': row.mime,
        'Cache-Control': 'public, max-age=86400',
      },
    });
  } catch (error) {
    console.error('Asset error:', error);
    return NextResponse.json({ error: 'Failed to load asset' }, { status: 500 });
  }
}
