-- Capture a redacted notification record in the same transaction as a preset
-- write. Existing dead letters remain immediately visible to moderators.
ALTER TABLE failed_notifications ADD COLUMN delivery_pending INTEGER NOT NULL DEFAULT 0
  CHECK (delivery_pending IN (0, 1));
