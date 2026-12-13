-- Exercises can be strength (sets, reps, weight) or cardio (minutes, intensity)
ALTER TABLE workout_exercises
  ADD COLUMN IF NOT EXISTS kind VARCHAR(10) NOT NULL DEFAULT 'strength' CHECK (kind IN ('strength', 'cardio')),
  ADD COLUMN IF NOT EXISTS duration_min INTEGER CHECK (duration_min IS NULL OR duration_min > 0),
  ADD COLUMN IF NOT EXISTS intensity VARCHAR(10) CHECK (intensity IS NULL OR intensity IN ('light', 'moderate', 'hard'));
