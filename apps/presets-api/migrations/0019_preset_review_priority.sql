-- Apply once to existing databases before deploying the queue changes.
-- Existing pending presets retain normal priority and creation order.
ALTER TABLE presets ADD COLUMN review_priority INTEGER NOT NULL DEFAULT 0
  CHECK (review_priority IN (0, 1));
