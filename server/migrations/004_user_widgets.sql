-- Each user's dashboard layout: which widgets are on, and in what order
CREATE TABLE IF NOT EXISTS user_widgets (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  widget_id INTEGER NOT NULL REFERENCES widgets(id) ON DELETE CASCADE,
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  position INTEGER NOT NULL,
  PRIMARY KEY (user_id, widget_id)
);
