-- Catalog of every widget a user can put on their dashboard
CREATE TABLE IF NOT EXISTS widgets (
  id SERIAL PRIMARY KEY,
  key VARCHAR(50) UNIQUE NOT NULL,
  name VARCHAR(100) NOT NULL,
  description TEXT NOT NULL,
  default_position INTEGER NOT NULL
);

INSERT INTO widgets (key, name, description, default_position) VALUES
  ('media', 'Media', 'Recent books, movies and games', 1),
  ('fitness', 'Fitness', 'Workouts this week', 2),
  ('nutrition', 'Nutrition', 'Calories today and weight trend', 3),
  ('sleep', 'Sleep', 'Hours and quality over the last week', 4),
  ('mood', 'Mood', 'Today''s rating and the last week', 5),
  ('activity', 'Activity Feed', 'Everything you''ve logged lately', 6),
  ('balance', 'Balance', 'Insights across all your trackers', 7),
  ('weekly', 'Weekly Snapshot', 'This week compared to last week', 8)
ON CONFLICT (key) DO NOTHING;
