-- Apply before deployment, followed by 0019 on the same existing database.
-- One global bucket per D1 second. total is cumulative at the end of that
-- second. The oldest active bucket's total - units is the window baseline.
CREATE TABLE IF NOT EXISTS google_moderation_usage (
  reserved_at INTEGER PRIMARY KEY CHECK (reserved_at > 0),
  units INTEGER NOT NULL CHECK (typeof(units) = 'integer' AND units BETWEEN 1 AND 45000),
  total INTEGER NOT NULL CHECK (typeof(total) = 'integer' AND total >= units)
);
