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

INSERT INTO games (id, title, description, status, image_url, playable, play_path, sort_order, engine_sound_url, gun_sound_url, shotgun_sound_url) VALUES
('zombie-highway', 'Zombie Highway Survival', 'Drive through zombie-infested highways. Shoot, collect fuel, and upgrade.', 'Play Now', '/api/assets/zombie-highway/image', true, '/play/zombie-highway', 1, '/api/assets/zombie-highway/engine', '/api/assets/zombie-highway/gun', '/api/assets/zombie-highway/shotgun'),
('galaxy-explorer', 'Galaxy Planet Explorer', 'Explore planets, collect resources, and unlock new galaxies.', 'Coming Soon', '/api/assets/galaxy-explorer/image', false, null, 2, null, null, null),
('dino-island', 'Dinosaur Island Survival', 'Survive, hunt, build shelters, and escape dangerous dinosaurs.', 'Coming Soon', '/api/assets/dino-island/image', false, null, 3, null, null, null),
('deep-sea', 'Deep Sea Treasure Hunter', 'Dive into underwater cities, discover treasure, and avoid sharks.', 'Coming Soon', '/api/assets/deep-sea/image', false, null, 4, null, null, null),
('offroad', 'Extreme Off-Road Challenge', 'Climb mountains, cross rivers, and conquer impossible tracks.', 'Coming Soon', '/api/assets/offroad/image', false, null, 5, null, null, null)
ON CONFLICT (id) DO UPDATE SET
  image_url = EXCLUDED.image_url,
  title = EXCLUDED.title,
  description = EXCLUDED.description,
  status = EXCLUDED.status,
  playable = EXCLUDED.playable,
  play_path = EXCLUDED.play_path,
  sort_order = EXCLUDED.sort_order,
  engine_sound_url = EXCLUDED.engine_sound_url,
  gun_sound_url = EXCLUDED.gun_sound_url,
  shotgun_sound_url = EXCLUDED.shotgun_sound_url;
