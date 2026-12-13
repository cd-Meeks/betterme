-- A workout session, and the exercises done in it
CREATE TABLE IF NOT EXISTS workouts (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  workout_date DATE NOT NULL DEFAULT CURRENT_DATE,
  notes TEXT,
  length INTEGER CHECK (length IS NULL OR length >= 0),
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS workout_exercises (
  id SERIAL PRIMARY KEY,
  workout_id INTEGER NOT NULL REFERENCES workouts(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  sets INTEGER CHECK (sets IS NULL OR sets >= 0),
  reps INTEGER CHECK (reps IS NULL OR reps >= 0),
  weight NUMERIC(6,1) CHECK (weight IS NULL OR weight >= 0)
);

CREATE INDEX IF NOT EXISTS workouts_user_idx ON workouts (user_id, workout_date DESC);
