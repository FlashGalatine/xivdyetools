import { Hono } from 'hono';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { moderationRouter } from '../../src/handlers/moderation';
import { authMiddleware } from '../../src/middleware/auth';
import { moderateContent } from '../../src/services/moderation-service';
import type { AuthContext, Env } from '../../src/types';
import { createD1Runtime } from '../d1-runtime';
import { createMockEnv } from '../test-utils';

describe('Google moderation budget on local D1', () => {
  let runtime: Awaited<ReturnType<typeof createD1Runtime>>;
  let db: D1Database;
  let env: Env;
  const app = new Hono<{ Bindings: Env; Variables: { auth: AuthContext } }>();
  app.use('*', authMiddleware);
  app.route('/moderation', moderationRouter);
  const logger = { error: vi.fn(), warn: vi.fn() };
  const send = vi.fn(async () => Response.json({
    language: 'en',
    moderationCategories: ['Toxic', 'Derogatory', 'Insult', 'Profanity']
      .map(name => ({ name, confidence: 0.01 })),
  }));

  beforeAll(async () => {
    runtime = await createD1Runtime();
    db = runtime.db;
  }, 30000);
  afterAll(async () => { await runtime?.dispose(); });
  beforeEach(async () => {
    await db.prepare('DELETE FROM google_moderation_usage').run();
    env = createMockEnv({
      DB: db, GOOGLE_MODERATION_ENABLED: 'true', GOOGLE_MODERATION_API_KEY: 'test-google',
      PERSPECTIVE_API_KEY: 'test-perspective',
    });
    vi.stubGlobal('fetch', send);
  });
  afterEach(() => { vi.unstubAllGlobals(); vi.clearAllMocks(); });

  const score = (description = 'sea glass') => moderateContent('A', description, env, logger);
  async function seed(units: number, total = units, ageSeconds = 10) {
    await db.prepare('INSERT INTO google_moderation_usage (reserved_at, units, total) VALUES (unixepoch() - ?, ?, ?)')
      .bind(ageSeconds, units, total).run();
  }
  async function stats() {
    const res = await app.request('/moderation/stats', { headers: {
      Authorization: 'Bearer test-bot-secret', 'X-User-Discord-ID': '123456789',
    } }, env);
    expect(res.status).toBe(200);
    return (await res.json() as { google_moderation: Record<string, unknown> }).google_moderation;
  }

  it('does not expose budget information to a non-moderator', async () => {
    await seed(41_000);
    const res = await app.request('/moderation/stats', { headers: {
      Authorization: 'Bearer test-bot-secret', 'X-User-Discord-ID': 'other-user',
    } }, env);
    expect(res.status).toBe(403);
    expect(await res.text()).not.toContain('google_moderation');
  });

  it('admits just one request when twelve contend for the last unit', async () => {
    await seed(44_999);
    const results = await Promise.all(Array.from({ length: 12 }, () => score()));
    expect(send).toHaveBeenCalledTimes(1);
    expect(results.every(r => !r.passed)).toBe(true);
    expect(results.filter(r => r.method === 'google' && r.reviewPriority === 'normal')).toHaveLength(1);
    expect(results.filter(r => r.method === 'google_budget_exhausted' && r.reviewPriority === undefined)).toHaveLength(11);
    expect(await stats()).toMatchObject({ state: 'exhausted', used_units: 45_000, remaining_units: 0 });
  });

  it('rejects a request that would cross the limit without stranding smaller requests', async () => {
    await seed(44_998);
    expect(await score('z'.repeat(199))).toMatchObject({ passed: false, method: 'google_budget_exhausted' });
    expect(send).not.toHaveBeenCalled();
    expect(await stats()).toMatchObject({ used_units: 44_998, remaining_units: 2 });
    expect(await score('z'.repeat(198))).toMatchObject({ passed: false, method: 'google', reviewPriority: 'normal' });
    expect(send).toHaveBeenCalledTimes(1);
    expect(await stats()).toMatchObject({ used_units: 45_000 });
  });

  it('counts Unicode code points, spaces and the separator, rounding each request separately', async () => {
    await score('🌊'.repeat(98)); // 100
    await score('海'.repeat(98) + ' '); // 101
    await score('a'.repeat(198)); // 200
    await score('a'.repeat(199)); // 201
    expect(send).toHaveBeenCalledTimes(4);
    expect(await stats()).toMatchObject({ state: 'ok', used_units: 8, window_days: 32, limit_units: 45_000 });
  });

  it('warns on crossing 40,000 and keeps the warning visible to moderators', async () => {
    await seed(39_999);
    expect(await stats()).toMatchObject({ state: 'ok' });
    await score('a'.repeat(99));
    await score();
    expect(logger.warn).toHaveBeenCalledTimes(1);
    expect(await stats()).toMatchObject({ state: 'warning', used_units: 40_002, remaining_units: 4_998 });
  });

  it('counts an active tail of a cumulative series, even after older rows expire and are pruned', async () => {
    await seed(10_000, 10_000, 32 * 86400 + 60);
    await seed(24_998, 34_998, 32 * 86400 - 120);
    await seed(20_001, 54_999);
    expect(await stats()).toMatchObject({ used_units: 44_999 });
    expect(await score()).toMatchObject({ passed: false, method: 'google', reviewPriority: 'normal' });
    expect(await score()).toMatchObject({ passed: false, method: 'google_budget_exhausted' });
    expect(await stats()).toMatchObject({ used_units: 45_000 });
    expect(await db.prepare('SELECT MIN(total) AS first_total FROM google_moderation_usage').first())
      .toEqual({ first_total: 34_998 });
  });

  it('covers the gap between reserving a unit and dispatching the request', async () => {
    await seed(45_000, 45_000, 32 * 86400 + 1);
    expect(await score()).toMatchObject({ passed: false, method: 'google_budget_exhausted' });
    expect(send).not.toHaveBeenCalled();
  });

  it('reopens capacity when the entire window ages out', async () => {
    await seed(45_000, 45_000, 32 * 86400 + 60);
    expect(await stats()).toMatchObject({ used_units: 0 });
    expect(await score()).toMatchObject({ passed: false, method: 'google', reviewPriority: 'normal' });
    expect(await stats()).toMatchObject({ used_units: 1 });
  });

  it('retains the reservation on a provider failure, with no retry or Perspective fallback', async () => {
    await seed(44_999);
    send.mockRejectedValueOnce(new Error('private provider error'));
    expect(await score()).toMatchObject({ passed: false, method: 'google_unavailable' });
    expect(await score()).toMatchObject({ passed: false, method: 'google_budget_exhausted' });
    expect(send).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(logger.error.mock.calls)).not.toContain('private provider error');
  });

  it('stops before fetch if the ledger is unavailable and never reports zero usage on error', async () => {
    await db.prepare('ALTER TABLE google_moderation_usage RENAME TO offline_usage').run();
    try {
      expect(await score()).toMatchObject({ passed: false, method: 'google_unavailable' });
      expect(send).not.toHaveBeenCalled();
      expect(await stats()).toEqual({ state: 'unavailable' });
    } finally {
      await db.prepare('ALTER TABLE offline_usage RENAME TO google_moderation_usage').run();
    }
  });
});
