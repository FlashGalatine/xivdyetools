import { createMockFetcher } from '@xivdyetools/test-utils';
import { Hono } from 'hono';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { presetsRouter, resetCategoryCache } from '../../src/handlers/presets';
import { moderationRouter } from '../../src/handlers/moderation';
import { authMiddleware } from '../../src/middleware/auth';
import { DAILY_FLAGGED_EDIT_LIMIT, getEffectiveSubmissionCountToday, getEventCountToday } from '../../src/services/rate-limit-service';
import type { AuthContext, Env } from '../../src/types';
import { createD1Runtime } from '../d1-runtime';
import { createMockEnv } from '../test-utils';

describe('submission admission on real local D1', () => {
  let runtime: Awaited<ReturnType<typeof createD1Runtime>>;
  let db: D1Database;
  let env: Env;
  let app: Hono<{ Bindings: Env; Variables: { auth: AuthContext } }>;
  let payloads: { comment: { text: string }; doNotStore: boolean }[];
  let discord: ReturnType<typeof createMockFetcher>;
  let pending: Promise<unknown>[];
  let scorer: () => Promise<void>;
  const owner = 'owner-admission';
  const today = () => new Date().toISOString().slice(0, 10) + 'T12:00:00.000Z';
  beforeAll(async () => { runtime = await createD1Runtime(); db = runtime.db; }, 30000);
  afterAll(async () => { await runtime?.dispose(); });
  beforeEach(async () => {
    await db.batch(['votes', 'moderation_log', 'presets', 'submission_events', 'banned_users', 'failed_notifications', 'google_moderation_usage'].map(t => db.prepare(`DELETE FROM ${t}`)));
    resetCategoryCache();
    payloads = []; pending = [];
    discord = createMockFetcher();
    scorer = async () => {};
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (_url, init) => {
      payloads.push(JSON.parse(String(init?.body)) as typeof payloads[number]);
      await scorer();
      return Response.json({ attributeScores: { TOXICITY: { summaryScore: { value: 0.01 } } } });
    });
    env = createMockEnv({ DB: db, PRESET_METADATA_MODERATION_ENABLED: 'true', PERSPECTIVE_API_KEY: 'key', INTERNAL_WEBHOOK_SECRET: 'secret',
      DISCORD_WORKER: discord as unknown as Fetcher });
    app = new Hono(); app.use('*', authMiddleware); app.route('/presets', presetsRouter);
    app.route('/moderation', moderationRouter);
  });
  afterEach(async () => { await Promise.all(pending); vi.restoreAllMocks(); vi.useRealTimers(); });
  function writePreset(path: string, method: 'POST' | 'PATCH', body: Record<string, unknown>) {
    return app.request(path, { method, headers: { Authorization: 'Bearer test-bot-secret', 'X-User-Discord-ID': owner, 'Content-Type': 'application/json' },
      body: JSON.stringify(body) }, env,
    { waitUntil: (p: Promise<unknown>) => pending.push(p), passThroughOnException() {} } as unknown as ExecutionContext);
  }
  function request(dyes = [1, 2, 3], extra: Record<string, unknown> = {}) {
    return writePreset('/presets', 'POST', { name: 'Ocean palette', description: 'A calm ocean palette.', category_id: 'jobs', tags: ['tagmarker'], dyes, ...extra });
  }
  async function exhaustGoogleBudget() {
    env.GOOGLE_MODERATION_ENABLED = 'true';
    env.GOOGLE_MODERATION_API_KEY = 'test-key';
    await db.prepare('INSERT INTO google_moderation_usage (reserved_at, units, total) VALUES (unixepoch(), 45000, 45000)').run();
  }
  async function expectQueuedNotification(presetId: string, isEdit: boolean, verdict = 'flagged') {
    await Promise.all(pending);
    expect(discord._calls).toHaveLength(1);
    expect(JSON.parse(discord._calls[0].body!)).toMatchObject({
      type: 'submission',
      is_edit: isEdit,
      preset: { id: presetId, status: 'pending', moderation_status: verdict },
      ...(isEdit ? { edited_from_status: 'approved' } : {}),
    });
  }
  async function events(n: number, kind: 'submission' | 'flagged_edit' = 'submission') {
    for (let i = 0; i < n; i++) await db.prepare('INSERT INTO submission_events (user_discord_id,kind,preset_id,created_at) VALUES (?,?,?,?)').bind(owner, kind, `deleted-${i}`, today()).run();
  }
  async function legacy(id: string, time = today()) {
    await db.prepare("INSERT INTO presets (id,name,description,category_id,dyes,tags,author_discord_id,created_at) VALUES (?,'Legacy','Legacy description','jobs','[90,91,92]','[]',?,?)").bind(id, owner, time).run();
  }
  async function counts() {
    const count = async (table: string) => (await db.prepare(`SELECT COUNT(*) n FROM ${table}`).first<{ n: number }>())!.n;
    return { presets: await count('presets'), events: await count('submission_events'), votes: await count('votes') };
  }
  async function reporting() {
    const res = await app.request('/presets/rate-limit', { headers: { Authorization: 'Bearer test-bot-secret', 'X-User-Discord-ID': owner } }, env);
    return await res.json() as { remaining: number; reset_at: string };
  }
  it.each([2, 12])('admits exactly one distinct submission at cap minus one from %i contenders', async n => {
    await events(9);
    const responses = await Promise.all(Array.from({ length: n }, (_, i) => request([1, 2, 10 + i])));
    expect(responses.filter(r => r.status === 201)).toHaveLength(1);
    expect(responses.filter(r => r.status === 429)).toHaveLength(n - 1);
    expect(payloads).toHaveLength(1);
    await Promise.all(pending);
    expect(discord._calls).toHaveLength(1);
    expect(await counts()).toEqual({ presets: 1, events: 10, votes: 1 });
    expect((await reporting()).remaining).toBe(0);
    const winner = responses.find(r => r.status === 201)!;
    const body = await winner.json() as { preset: { id: string; vote_count: number }; remaining_submissions: number };
    expect(body.preset.vote_count).toBe(1);
    expect(body.remaining_submissions).toBe(0);
    const event = await db.prepare('SELECT preset_id FROM submission_events ORDER BY id DESC LIMIT 1').first<{ preset_id: string }>();
    expect(event!.preset_id).toBe(body.preset.id);
  });
  it('same-dye last-slot contenders cannot spend multiple moderation calls', async () => {
    await events(9);
    // Hold actual duplicate-query results until every contender has read.
    // All four then reach real conditional admission with the same cheap view.
    const prepare = db.prepare.bind(db);
    let readers = 0;
    let release!: () => void;
    const gate = new Promise<void>(r => { release = r; });
    env.DB = { prepare(sql: string) {
      const statement = prepare(sql);
      if (!sql.includes("WHERE dye_signature = ? AND status IN")) return statement;
      const bind = statement.bind.bind(statement);
      statement.bind = (...values: unknown[]) => {
        const bound = bind(...values); const first = bound.first.bind(bound);
        bound.first = async <T>() => { const result = await first<T>(); if (++readers === 4) release(); await gate; return result; };
        return bound;
      };
      return statement;
    }, batch: db.batch.bind(db) } as D1Database;
    const responses = await Promise.all([request(), request(), request(), request()]);
    expect(responses.map(r => r.status).sort()).toEqual([201, 429, 429, 429]);
    expect(payloads).toHaveLength(1);
    expect(await counts()).toEqual({ presets: 1, events: 10, votes: 1 });
  });
  it('quota denial performs no moderation, create, vote or notification', async () => {
    await events(10);
    const res = await request();
    expect(res.status).toBe(429);
    expect(await counts()).toEqual({ presets: 0, events: 10, votes: 0 });
    expect(payloads).toHaveLength(0); expect(discord._calls).toHaveLength(0); expect(pending).toHaveLength(0);
  });
  it('a known duplicate votes without reserving or moderating at exhausted submission quota', async () => {
    await legacy('known'); await events(10);
    await db.prepare("UPDATE presets SET status='approved',dye_signature='[90,91,92]' WHERE id='known'").run();
    const res = await request([90, 91, 92]);
    expect(res.status).toBe(200);
    expect(await counts()).toEqual({ presets: 1, events: 10, votes: 1 });
    expect(payloads).toHaveLength(0);
  });
  it('counts today events plus unrelated legacy rows, with all reporting paths agreeing', async () => {
    await events(1); await legacy('legacy');
    expect(await getEffectiveSubmissionCountToday(db, owner)).toBe(2);
    expect((await reporting()).remaining).toBe(8);
    const res = await request();
    expect(res.status).toBe(201);
    expect((await res.json() as { remaining_submissions: number }).remaining_submissions).toBe(7);
    expect(await getEffectiveSubmissionCountToday(db, owner)).toBe(3);
    expect((await reporting()).remaining).toBe(7);
  });
  it.each(['other-user', 'other-kind'])('a matching ID in %s does not represent the legacy row', async variant => {
    await legacy('legacy');
    await db.prepare('INSERT INTO submission_events (user_discord_id,kind,preset_id,created_at) VALUES (?,?,?,?)').bind(variant === 'other-user' ? 'someone-else' : owner, variant === 'other-kind' ? 'text_edit' : 'submission', 'legacy', today()).run();
    expect(await getEffectiveSubmissionCountToday(db, owner)).toBe(1);
    await events(8);
    expect((await reporting()).remaining).toBe(1);
    const res = await request(); expect(res.status).toBe(201);
    expect((await reporting()).remaining).toBe(0);
  });
  it('yesterday admission completing today is charged only yesterday, and reports a coherent current window', async () => {
    vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-10-26T23:59:59.000Z'));
    scorer = async () => { vi.setSystemTime(new Date('2026-10-27T00:00:01.000Z')); };
    const res = await request(); expect(res.status).toBe(201);
    const body = await res.json() as { remaining_submissions: number; preset: { id: string } };
    expect(body.remaining_submissions).toBe(10);
    const event = await db.prepare('SELECT preset_id,created_at FROM submission_events').first();
    expect(event).toEqual({ preset_id: body.preset.id, created_at: '2026-10-26T23:59:59.000Z' });
    expect(await getEffectiveSubmissionCountToday(db, owner)).toBe(0);
    expect(await reporting()).toMatchObject({ remaining: 10, reset_at: '2026-10-28T00:00:00.000Z' });
  });
  it('admission database outage fails closed with 503 before any paid work', async () => {
    const prepare = db.prepare.bind(db);
    env.DB = { prepare(sql: string) { if (/INSERT INTO submission_events/.test(sql)) throw new Error('admission unavailable'); return prepare(sql); }, batch: db.batch.bind(db) } as D1Database;
    const res = await request(); expect(res.status).toBe(503);
    expect(await res.json()).toMatchObject({ success: false, error: 'SERVICE_UNAVAILABLE', message: 'Daily submission limits are temporarily unavailable. Please try again later.' });
    expect(await counts()).toEqual({ presets: 0, events: 0, votes: 0 });
    expect(payloads).toHaveLength(0); expect(discord._calls).toHaveLength(0); expect(pending).toHaveLength(0);
  });
  it('a database create failure retains the already spent moderation attempt', async () => {
    const prepare = db.prepare.bind(db);
    env.DB = { prepare(sql: string) { if (/INSERT INTO presets/.test(sql)) throw new Error('create unavailable'); return prepare(sql); }, batch: db.batch.bind(db) } as D1Database;
    expect((await request()).status).toBe(500);
    expect(payloads).toHaveLength(1);
    expect(await counts()).toEqual({ presets: 0, events: 1, votes: 0 });
    expect((await reporting()).remaining).toBe(9);
    expect(discord._calls).toHaveLength(0);
  });
  it('same-dye collision after moderation retains both attempts and converts the loser to a vote', async () => {
    let waiting = 0; let release!: () => void;
    const gate = new Promise<void>(r => { release = r; });
    scorer = async () => { if (++waiting === 2) release(); await gate; };
    const responses = await Promise.all([request(), request()]);
    expect(responses.map(r => r.status).sort()).toEqual([200, 201]);
    expect(payloads).toHaveLength(2);
    expect(await counts()).toEqual({ presets: 1, events: 2, votes: 1 });
    expect((await reporting()).remaining).toBe(8);
  });
  it('sends tags and decoded path only to the actual scorer and stores the complete normalized link', async () => {
    const link = 'https://usermarker:credentialmarker@ffxiv.eorzeacollection.com/glamour/%70athmarker?querymarker=secret#fragmentmarker';
    const res = await request([1, 2, 3], { example_link: link }); expect(res.status).toBe(201);
    expect(payloads).toHaveLength(1);
    expect(payloads[0].doNotStore).toBe(true);
    expect(payloads[0].comment.text).toContain('tagmarker'); expect(payloads[0].comment.text).toContain('pathmarker');
    expect(payloads[0].comment.text).not.toMatch(/usermarker|credentialmarker|querymarker|fragmentmarker|eorzeacollection|https:/);
    expect((await db.prepare('SELECT example_link FROM presets').first())!.example_link).toBe(link);
  });
  function googleScores(...scores: number[]) {
    env.GOOGLE_MODERATION_ENABLED = 'true';
    env.GOOGLE_MODERATION_API_KEY = 'test-google';
    for (const score of scores) {
      vi.mocked(fetch).mockResolvedValueOnce(Response.json({
        language: 'en',
        moderationCategories: ['Toxic', 'Derogatory', 'Insult', 'Profanity']
          .map(name => ({ name, confidence: name === 'Insult' ? score : 0.01 })),
      }));
    }
  }
  async function queue() {
    const res = await app.request('/moderation/pending', { headers: {
      Authorization: 'Bearer test-bot-secret', 'X-User-Discord-ID': '123456789',
    } }, env);
    expect(res.status).toBe(200);
    const result = await res.json() as { total: number; presets: { id: string }[] };
    expect(JSON.stringify(result)).not.toMatch(/review_priority|reviewPriority|moderationCategories|scores/);
    expect(result.total).toBe(result.presets.length);
    return result.presets.map(p => p.id);
  }
  it('queues a low score for a human and sends only the combined name and description', async () => {
    googleScores(0.099);
    const res = await request([1, 2, 3], { example_link: 'https://ffxiv.eorzeacollection.com/glamour/hidden?query=private' });
    expect(res.status).toBe(201);
    const body = await res.json() as { preset: { id: string } };
    expect(body).toMatchObject({ moderation_status: 'pending', preset: { status: 'pending' } });
    expect(JSON.stringify(body)).not.toMatch(/review_priority|reviewPriority|moderationCategories|scores/);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(JSON.parse(String(vi.mocked(fetch).mock.calls[0][1]?.body))).toEqual({
      document: { type: 'PLAIN_TEXT', content: 'Ocean palette A calm ocean palette.' },
      features: { moderateText: true },
    });
    expect(await queue()).toEqual([body.preset.id]);
    await expectQueuedNotification(body.preset.id, false, 'clean');
  });
  it('puts high text first, keeps image-only entries and replaces priority on a pending edit', async () => {
    googleScores(0.1, 0.02);
    await legacy('old', '2026-01-02T00:00:00Z');
    await legacy('image', '2026-01-01T00:00:00Z');
    await db.prepare("UPDATE presets SET status='approved', preview_image_status='pending', review_priority=1 WHERE id='image'").run();
    const res = await request();
    expect(res.status).toBe(201);
    const { preset } = await res.json() as { preset: { id: string } };
    await expectQueuedNotification(preset.id, false);
    expect(await queue()).toEqual([preset.id, 'image', 'old']);
    const edit = await writePreset('/presets/' + preset.id, 'PATCH', { description: 'A lighter shade of blue.' });
    expect(edit.status).toBe(200);
    expect(await queue()).toEqual(['image', 'old', preset.id]);
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(JSON.parse(String(vi.mocked(fetch).mock.calls[1][1]?.body)).document.content)
      .toBe('Ocean palette A lighter shade of blue.');
  });
  it.each(['approved', 'pending', 'rejected'])('denies a Google-mode edit of a %s preset before scoring when the review quota is full', async status => {
    googleScores(0.01);
    await legacy('target');
    await db.prepare("UPDATE presets SET status=? WHERE id='target'").bind(status).run();
    await events(DAILY_FLAGGED_EDIT_LIMIT, 'flagged_edit');

    const response = await writePreset('/presets/target', 'PATCH', { name: 'New palette' });

    expect(response.status).toBe(429);
    expect(await response.json()).toMatchObject({ error: 'RATE_LIMITED', remaining: 0 });
    expect(fetch).not.toHaveBeenCalled();
    expect(await db.prepare('SELECT COUNT(*) AS count FROM google_moderation_usage').first('count')).toBe(0);
    expect(await db.prepare("SELECT name,status,previous_values FROM presets WHERE id='target'").first())
      .toEqual({ name: 'Legacy', status, previous_values: null });
    expect(await getEventCountToday(db, owner, 'flagged_edit')).toBe(DAILY_FLAGGED_EDIT_LIMIT);
    expect(await getEventCountToday(db, owner, 'text_edit')).toBe(1);
    expect(pending).toHaveLength(0);
  });
  it('admits a low-scored edit at the last review slot and preserves the approved revert target', async () => {
    googleScores(0.01);
    await legacy('approved');
    await db.prepare("UPDATE presets SET status='approved' WHERE id='approved'").run();
    await events(DAILY_FLAGGED_EDIT_LIMIT - 1, 'flagged_edit');
    const res = await writePreset('/presets/approved', 'PATCH', { name: 'New palette' });
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ moderation_status: 'pending', preset: { status: 'pending' } });
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(await getEventCountToday(db, owner, 'flagged_edit')).toBe(DAILY_FLAGGED_EDIT_LIMIT);
    expect(await getEventCountToday(db, owner, 'text_edit')).toBe(1);
    expect(await queue()).toEqual(['approved']);
    const previous = await db.prepare("SELECT previous_values FROM presets WHERE id='approved'").first<string>('previous_values');
    expect(JSON.parse(previous!)).toMatchObject({ name: 'Legacy', description: 'Legacy description' });
    await expectQueuedNotification('approved', true, 'clean');
  });
  it('keeps a flagged edit out of the Google scorer and review queue', async () => {
    googleScores(0.99);
    await legacy('target');
    await db.prepare("UPDATE presets SET status='flagged' WHERE id='target'").run();

    const response = await writePreset('/presets/target', 'PATCH', { name: 'New palette' });

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ preset: { name: 'New palette', status: 'flagged' } });
    expect(fetch).not.toHaveBeenCalled();
    expect(await getEventCountToday(db, owner, 'flagged_edit')).toBe(0);
    expect(await getEventCountToday(db, owner, 'text_edit')).toBe(1);
    expect(await queue()).toEqual([]);
    expect(pending).toHaveLength(0);
  });
  it('keeps the human queue available without a Google credential or a Perspective fallback', async () => {
    env.GOOGLE_MODERATION_ENABLED = 'true';
    const response = await request();
    const body = await response.json() as { preset: { id: string } };
    expect(response.status).toBe(201);
    expect(body).toMatchObject({ moderation_status: 'pending', preset: { status: 'pending' } });
    expect(await queue()).toEqual([body.preset.id]);
    expect(fetch).not.toHaveBeenCalled();
    await expectQueuedNotification(body.preset.id, false, 'unscored');
  });
  it('queues a clean submission when the Google moderation budget is exhausted', async () => {
    await exhaustGoogleBudget();

    const response = await request();

    expect(globalThis.fetch).not.toHaveBeenCalled();
    expect(response.status).toBe(201);
    const body = await response.json() as { preset: { id: string } };
    expect(body).toMatchObject({
      moderation_status: 'pending',
      remaining_submissions: 9,
      preset: { status: 'pending', vote_count: 1 },
    });
    expect(await db.prepare('SELECT status FROM presets WHERE id=?').bind(body.preset.id).first()).toEqual({ status: 'pending' });
    expect(await counts()).toEqual({ presets: 1, events: 1, votes: 1 });
    await expectQueuedNotification(body.preset.id, false, 'unscored');
  });
  it('queues an approved preset text edit with a revert snapshot when the Google budget is exhausted', async () => {
    await exhaustGoogleBudget();
    await legacy('approved');
    await db.prepare("UPDATE presets SET status='approved' WHERE id='approved'").run();
    const snapshot = { name: 'Legacy', description: 'Legacy description', tags: [], dyes: [90, 91, 92], example_link: null };

    const response = await writePreset('/presets/approved', 'PATCH', { name: 'Ocean palette' });

    expect(globalThis.fetch).not.toHaveBeenCalled();
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ moderation_status: 'pending', preset: { status: 'pending' } });
    const row = await db.prepare("SELECT name,status,previous_values FROM presets WHERE id='approved'").first<{ previous_values: string }>();
    expect(row).toMatchObject({ name: 'Ocean palette', status: 'pending' });
    expect(JSON.parse(row!.previous_values)).toEqual(snapshot);
    const { results } = await db.prepare('SELECT kind,preset_id FROM submission_events ORDER BY kind').all();
    expect(results).toEqual([
      { kind: 'flagged_edit', preset_id: 'approved' },
      { kind: 'text_edit', preset_id: 'approved' },
    ]);
    await expectQueuedNotification('approved', true, 'unscored');
  });
  it('deleted successful presets keep their admission charge', async () => {
    const response = await request(); expect(response.status).toBe(201);
    await db.batch([db.prepare('DELETE FROM votes'), db.prepare('DELETE FROM presets')]);
    expect(await counts()).toEqual({ presets: 0, events: 1, votes: 0 });
    expect((await reporting()).remaining).toBe(9);
  });
  it('the historical live-row backstop participates in admission, not just reporting', async () => {
    await events(9); await legacy('legacy');
    expect((await request()).status).toBe(429);
    expect(payloads).toHaveLength(0); expect(await counts()).toEqual({ presets: 1, events: 9, votes: 0 });
    expect((await reporting()).remaining).toBe(0);
  });
  it('a failed auto-vote never invents a successful response vote', async () => {
    env.DB = { prepare: db.prepare.bind(db), batch: async () => { throw new Error('vote batch unavailable'); } } as unknown as D1Database;
    const response = await request(); expect(response.status).toBe(201);
    expect((await response.json() as { preset: { vote_count: number } }).preset.vote_count).toBe(0);
    expect((await db.prepare('SELECT vote_count FROM presets').first())!.vote_count).toBe(0);
    expect(await counts()).toEqual({ presets: 1, events: 1, votes: 0 });
  });
  it('a denied admission keeps its captured reset even if D1 completes after midnight', async () => {
    vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-10-26T23:59:59.000Z'));
    await events(10);
    const prepare = db.prepare.bind(db);
    env.DB = { prepare(sql: string) {
      const statement = prepare(sql);
      if (!/INSERT INTO submission_events/.test(sql)) return statement;
      const bind = statement.bind.bind(statement);
      statement.bind = (...values: unknown[]) => {
        const bound = bind(...values); const first = bound.first.bind(bound);
        bound.first = async <T>() => { const result = await first<T>(); vi.setSystemTime(new Date('2026-10-27T00:00:01.000Z')); return result; };
        return bound;
      };
      return statement;
    }, batch: db.batch.bind(db) } as D1Database;
    const res = await request(); expect(res.status).toBe(429);
    expect(await res.json()).toMatchObject({ reset_at: '2026-10-27T00:00:00.000Z' });
    expect(payloads).toHaveLength(0);
  });
  it('GET reporting captures count and reset together when D1 crosses midnight', async () => {
    vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-10-26T23:59:59.000Z'));
    await events(2);
    const prepare = db.prepare.bind(db);
    env.DB = { prepare(sql: string) {
      const statement = prepare(sql);
      if (!/AS count/.test(sql)) return statement;
      const bind = statement.bind.bind(statement);
      statement.bind = (...values: unknown[]) => {
        const bound = bind(...values); const first = bound.first.bind(bound);
        bound.first = async <T>() => { const result = await first<T>(); vi.setSystemTime(new Date('2026-10-27T00:00:01.000Z')); return result; };
        return bound;
      };
      return statement;
    }, batch: db.batch.bind(db) } as D1Database;
    expect(await reporting()).toMatchObject({ remaining: 8, reset_at: '2026-10-27T00:00:00.000Z' });
  });
});
