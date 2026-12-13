-- Ingredients that make up a meal. Nutrition is calculated on the server
-- from USDA FoodData Central (or typed in by hand for custom ingredients)
CREATE TABLE IF NOT EXISTS meal_ingredients (
  id SERIAL PRIMARY KEY,
  meal_id INTEGER NOT NULL REFERENCES meal_logs(id) ON DELETE CASCADE,
  position INTEGER NOT NULL DEFAULT 0,
  fdc_id INTEGER,
  name VARCHAR(255) NOT NULL,
  amount NUMERIC(8,2) NOT NULL CHECK (amount > 0),
  unit VARCHAR(120) NOT NULL,
  grams NUMERIC(8,1),
  calories INTEGER NOT NULL CHECK (calories >= 0),
  protein NUMERIC(6,1),
  carbs NUMERIC(6,1),
  fat NUMERIC(6,1)
);

CREATE INDEX IF NOT EXISTS meal_ingredients_meal_idx ON meal_ingredients (meal_id, position);
