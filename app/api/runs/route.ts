import { NextResponse } from 'next/server';
import { Pool } from 'pg';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
});

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const gameId = searchParams.get('game') || 'night-shift';
  const email = searchParams.get('email') || '';
  if (!/^[a-z0-9-]+$/.test(gameId)) return NextResponse.json({ error: 'Bad game' }, { status: 400 });
  try {
    const top = await pool.query(
      `SELECT player_email, score, kills, seconds
       FROM runs WHERE game_id = $1
       ORDER BY score DESC LIMIT 8`,
      [gameId]
    );
    const mine = email
      ? await pool.query(
          `SELECT COALESCE(MAX(score), 0)::int AS best FROM runs WHERE game_id = $1 AND player_email = $2`,
          [gameId, email.slice(0, 120)]
        )
      : { rows: [{ best: 0 }] };
    return NextResponse.json({ top: top.rows, best: mine.rows[0]?.best ?? 0 });
  } catch (error) {
    console.error('Runs read error:', error);
    return NextResponse.json({ top: [], best: 0 });
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { gameId?: string; email?: string; score?: number; kills?: number; seconds?: number };
    const gameId = body.gameId || 'night-shift';
    const email = String(body.email || '').slice(0, 120);
    const score = Math.max(0, Math.min(1_000_000, Math.floor(Number(body.score) || 0)));
    const kills = Math.max(0, Math.min(100_000, Math.floor(Number(body.kills) || 0)));
    const seconds = Math.max(0, Math.min(100_000, Math.floor(Number(body.seconds) || 0)));
    if (!email || !/^[a-z0-9-]+$/.test(gameId)) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }
    await pool.query(
      `INSERT INTO runs (game_id, player_email, score, kills, seconds) VALUES ($1, $2, $3, $4, $5)`,
      [gameId, email, score, kills, seconds]
    );
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Runs write error:', error);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
