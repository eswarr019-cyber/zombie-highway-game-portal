-- Run this in your Railway Postgres database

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

-- Clear old data (optional)
-- TRUNCATE games;

INSERT INTO games (id, title, description, status, image_url, playable, play_path, sort_order) VALUES
('zombie-highway', 'Zombie Highway Survival', 'Drive through zombie-infested highways. Shoot, collect fuel, and upgrade.', 'Play Now', 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800&q=80', true, '/play/zombie-highway', 1),
('galaxy-explorer', 'Galaxy Planet Explorer', 'Explore planets, collect resources, and unlock new galaxies.', 'Coming Soon', 'https://images.unsplash.com/photo-1462331940025-496dfbfc7564?w=800&q=80', false, null, 2),
('dino-island', 'Dinosaur Island Survival', 'Survive, hunt, build shelters, and escape dangerous dinosaurs.', 'Coming Soon', 'https://images.unsplash.com/photo-1559827260-dc66d52bef19?w=800&q=80', false, null, 3),
('deep-sea', 'Deep Sea Treasure Hunter', 'Dive into underwater cities, discover treasure, and avoid sharks.', 'Coming Soon', 'https://images.unsplash.com/photo-1682687220742-aba13b6e50ba?w=800&q=80', false, null, 4),
('offroad', 'Extreme Off-Road Challenge', 'Climb mountains, cross rivers, and conquer impossible tracks.', 'Coming Soon', 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=800&q=80', false, null, 5)
ON CONFLICT (id) DO UPDATE SET
  title = EXCLUDED.title,
  description = EXCLUDED.description,
  status = EXCLUDED.status,
  image_url = EXCLUDED.image_url,
  playable = EXCLUDED.playable,
  play_path = EXCLUDED.play_path,
  sort_order = EXCLUDED.sort_order;
