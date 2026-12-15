/**
 * One allowance for every caller of this D1 database. This covers only the
 * Presets API, not other credentials, projects or standalone Google pilots.
 */
const LIMIT = 45_000;
const WARNING = 40_000;
const WINDOW_DAYS = 32;
export const GOOGLE_MODERATION_TIMEOUT_MS = 5_000;

type Usage = { state: 'unavailable' } | {
  state: 'ok' | 'warning' | 'exhausted';
  used_units: number;
  remaining_units: number;
  limit_units: number;
  warning_units: number;
  window_days: number;
};

// Each row closes one second with a cumulative total. Two primary-key seeks
// give the sum without scanning up to 45,000 reservations on every request.
// Include the boundary second and the full reservation-to-fetch deadline.
// A call sent just before timeout must stay covered for the next 32 days.
const cutoff = `unixepoch('now', '-${WINDOW_DAYS} days', '-${GOOGLE_MODERATION_TIMEOUT_MS / 1000} seconds')`;
const latest = '(SELECT total FROM google_moderation_usage ORDER BY reserved_at DESC LIMIT 1)';
const used = `COALESCE(${latest} - (
  SELECT total - units FROM google_moderation_usage
  WHERE reserved_at >= ${cutoff} ORDER BY reserved_at LIMIT 1
), 0)`;

function checkedUsage(value: unknown): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0 || value > LIMIT) {
    throw new Error('Invalid Google moderation usage');
  }
  return value;
}

/** Moderator-only reporting. An unreadable ledger must never look like unused capacity. */
export async function googleModerationUsage(db: D1Database): Promise<Usage> {
  try {
    const units = checkedUsage(await db.prepare(`SELECT ${used} AS used`).first('used'));
    return {
      state: units === LIMIT ? 'exhausted' : units >= WARNING ? 'warning' : 'ok',
      used_units: units,
      remaining_units: LIMIT - units,
      limit_units: LIMIT,
      warning_units: WARNING,
      window_days: WINDOW_DAYS,
    };
  } catch {
    return { state: 'unavailable' };
  }
}

/**
 * Authorize exactly one attempt against the final document. Never release
 * reservations, even if the provider times out or a subsequent write fails.
 * D1 serializes the conditional upsert and its readback in a single batch.
 * A backwards clock or an ambiguous result must prevent the outbound call.
 */
export async function reserveGoogleModeration(
  db: D1Database,
  text: string
): Promise<'reserved' | 'warning' | 'exhausted'> {
  const cost = Math.ceil(Array.from(text).length / 100);
  const [write, readback, prune] = await db.batch<{ used?: number; reserved_at?: number }>([
    db.prepare(`
      INSERT INTO google_moderation_usage (reserved_at, units, total)
      SELECT unixepoch(), ?1, COALESCE(${latest}, 0) + ?1
      WHERE ${used} BETWEEN 0 AND ?2 - ?1
        AND NOT EXISTS (SELECT 1 FROM google_moderation_usage WHERE reserved_at > unixepoch())
      ON CONFLICT(reserved_at) DO UPDATE SET
        units = units + excluded.units, total = excluded.total
      RETURNING reserved_at
    `).bind(cost, LIMIT),
    db.prepare(`SELECT ${used} AS used`),
    // Limit cleanup work even when usage resumes after a long pause.
    db.prepare(`DELETE FROM google_moderation_usage WHERE reserved_at IN (
      SELECT reserved_at FROM google_moderation_usage WHERE reserved_at < ${cutoff} LIMIT 64
    )`),
  ]);
  if (!write.success || !readback.success || !prune.success) {
    throw new Error('Google moderation reservation failed');
  }
  const units = checkedUsage(readback.results[0]?.used);
  if (write.results.length === 0 && units + cost > LIMIT) return 'exhausted';
  if (write.results.length !== 1 || !Number.isSafeInteger(write.results[0].reserved_at) ||
      write.meta.changes !== 1 || units < cost) {
    throw new Error('Unconfirmed Google moderation reservation');
  }
  return units >= WARNING && units - cost < WARNING ? 'warning' : 'reserved';
}
