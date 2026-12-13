-- One mood rating per day, 0.5 to 5 stars in half steps
CREATE TABLE IF NOT EXISTS mood_logs (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  logged_on DATE NOT NULL DEFAULT CURRENT_DATE,
  rating NUMERIC(2,1) NOT NULL CHECK (rating BETWEEN 0.5 AND 5 AND rating * 2 = FLOOR(rating * 2)),
  note TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, logged_on)
);
