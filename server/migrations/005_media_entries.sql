-- Books, movies and games, Letterboxd style (half-star ratings)
CREATE TABLE IF NOT EXISTS media_entries (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type VARCHAR(10) NOT NULL CHECK (type IN ('book', 'movie', 'game')),
  title VARCHAR(255) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'finished')),
  rating NUMERIC(2,1) CHECK (rating IS NULL OR (rating BETWEEN 0.5 AND 5 AND rating * 2 = FLOOR(rating * 2))),
  notes TEXT,
  completion_date DATE,
  time_spent INTEGER CHECK (time_spent IS NULL OR time_spent >= 0),
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS media_entries_user_idx ON media_entries (user_id, created_at DESC);
