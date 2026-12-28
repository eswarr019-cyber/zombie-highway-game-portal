CREATE TABLE IF NOT EXISTS games (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  status TEXT NOT NULL,
  image_url TEXT NOT NULL,
  playable BOOLEAN DEFAULT false,
  play_path TEXT,
  sort_order INT DEFAULT 0
);

ALTER TABLE games ADD COLUMN IF NOT EXISTS engine_sound_url TEXT;
ALTER TABLE games ADD COLUMN IF NOT EXISTS gun_sound_url TEXT;
ALTER TABLE games ADD COLUMN IF NOT EXISTS shotgun_sound_url TEXT;

CREATE TABLE IF NOT EXISTS game_assets (
  game_id TEXT NOT NULL,
  kind TEXT NOT NULL,
  mime TEXT NOT NULL,
  data BYTEA NOT NULL,
  PRIMARY KEY (game_id, kind)
);

CREATE TABLE IF NOT EXISTS runs (
  id BIGSERIAL PRIMARY KEY,
  game_id TEXT NOT NULL,
  player_email TEXT NOT NULL,
  score INT NOT NULL,
  kills INT NOT NULL,
  seconds INT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

DELETE FROM game_assets WHERE game_id IN ('zombie-highway', 'galaxy-explorer', 'dino-island', 'deep-sea', 'offroad');
DELETE FROM games WHERE id IN ('zombie-highway', 'galaxy-explorer', 'dino-island', 'deep-sea', 'offroad');

INSERT INTO games (id, title, description, status, image_url, playable, play_path, sort_order) VALUES
('night-shift', 'Night Shift', 'Hold the lantern. It fires on its own. Drag to slip the dark.', 'Play now', '/covers/night-shift.jpg', true, '/play/night-shift', 1),
('ridge-climb', 'Ridge Climb', 'Hold gas. Climb the ridge. Flip for coins, then spend them in the garage.', 'Play now', '/covers/ridge-climb.jpg', true, '/play/ridge-climb', 2),
('beat-lane', 'Beat Lane', 'One tap, on the beat. Miss it and the lane ends.', 'Next', '/covers/beat-lane.jpg', false, null, 3),
('yard-line', 'Yard Line', 'Keep the path. Place lamps before the next wave crosses the yard.', 'Next', '/covers/yard-line.jpg', false, null, 4),
('cold-deck', 'Cold Deck', 'A short card run. Build a hand, then spend it before the table turns.', 'Next', '/covers/cold-deck.jpg', false, null, 5)
ON CONFLICT (id) DO UPDATE SET
  image_url = EXCLUDED.image_url,
  title = EXCLUDED.title,
  description = EXCLUDED.description,
  status = EXCLUDED.status,
  playable = EXCLUDED.playable,
  play_path = EXCLUDED.play_path,
  sort_order = EXCLUDED.sort_order;
