-- One row per user with the info used to estimate daily calorie and macro targets
CREATE TABLE IF NOT EXISTS nutrition_profiles (
  user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  weight_lbs NUMERIC(5,1) NOT NULL CHECK (weight_lbs BETWEEN 50 AND 1000),
  height_in NUMERIC(4,1) NOT NULL CHECK (height_in BETWEEN 36 AND 96),
  age INTEGER NOT NULL CHECK (age BETWEEN 13 AND 100),
  sex VARCHAR(10) NOT NULL CHECK (sex IN ('male', 'female')),
  activity VARCHAR(20) NOT NULL CHECK (activity IN ('sedentary', 'light', 'moderate', 'active', 'very_active')),
  goal VARCHAR(10) NOT NULL CHECK (goal IN ('cut', 'maintain', 'bulk')),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);
