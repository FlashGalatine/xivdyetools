import { readFileSync } from 'node:fs';
import { URL } from 'node:url';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { moderateContent } from '../../src/services/moderation-service';
import type { Env } from '../../src/types';
import { SqliteD1 } from '../sqlite-d1';
import { createMockEnv } from '../test-utils';

const migration = readFileSync(new URL('../../migrations/0018_google_moderation_usage.sql', import.meta.url), 'utf8');
const categories = ['Toxic', 'Insult', 'Derogatory', 'Profanity']
  .map(name => ({ name, confidence: 0.01 }));
const valid = { language: 'en', moderationCategories: categories };

describe('opt-in Google moderation', () => {
  let sqlite: SqliteD1;
  let env: Env;
  const logger = { warn: vi.fn(), error: vi.fn() };
  const check = () => moderateContent('Winter', 'A quiet blue', env, logger);
  const usage = () => sqlite.database.prepare('SELECT SUM(units) AS units FROM google_moderation_usage').get();

  beforeEach(() => {
    sqlite = new SqliteD1(migration);
    env = createMockEnv({
      DB: sqlite as unknown as D1Database,
      GOOGLE_MODERATION_ENABLED: 'true',
      GOOGLE_MODERATION_API_KEY: 'test-google-key',
      PERSPECTIVE_API_KEY: 'test-perspective-key',
    });
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () => Response.json(valid));
  });
  afterEach(() => {
    sqlite.close();
    vi.restoreAllMocks();
    vi.clearAllMocks();
  });

  it('reserves before sending only the metered document and feature with a header credential', async () => {
    let atFetch: unknown;
    vi.mocked(fetch).mockImplementationOnce(async () => {
      atFetch = usage();
      return Response.json(valid);
    });
    expect(await check()).toMatchObject({ passed: false, method: 'google', reviewPriority: 'normal' });
    expect(atFetch).toEqual({ units: 1 });
    expect(fetch).toHaveBeenCalledTimes(1);
    const [url, init] = vi.mocked(fetch).mock.calls[0];
    expect(url).toBe('https://language.googleapis.com/v1/documents:annotateText');
    expect(init).toMatchObject({
      method: 'POST', redirect: 'manual', signal: expect.any(AbortSignal),
      headers: { 'x-goog-api-key': 'test-google-key', 'Content-Type': 'application/json' },
    });
    expect(JSON.parse(String(init?.body))).toEqual({
      document: { type: 'PLAIN_TEXT', content: 'Winter A quiet blue' },
      features: { moderateText: true },
    });
    expect(logger.warn).not.toHaveBeenCalled();
    expect(logger.error).not.toHaveBeenCalled();
  });

  it('keeps Perspective independent when the Google flag is off', async () => {
    env.GOOGLE_MODERATION_ENABLED = 'false';
    vi.mocked(fetch).mockResolvedValueOnce(Response.json({ attributeScores: { TOXICITY: { summaryScore: { value: 0.1 } } } }));
    expect(await check()).toMatchObject({ passed: true, method: 'all' });
    expect(vi.mocked(fetch).mock.calls[0][0]).toBe('https://commentanalyzer.googleapis.com/v1alpha1/comments:analyze');
    expect(usage()).toEqual({ units: null });
  });

  it('does no metering or provider work on a local rejection', async () => {
    expect(await moderateContent('ai垃圾', 'A quiet blue', env)).toMatchObject({
      passed: false, method: 'local', reviewPriority: 'high',
    });
    expect(fetch).not.toHaveBeenCalled();
    expect(usage()).toEqual({ units: null });
  });

  it('keeps enabled metadata checks local before sending anything to Google', async () => {
    env.PRESET_METADATA_MODERATION_ENABLED = 'true';
    const result = await moderateContent('Winter', 'A quiet blue', env, logger, { tags: ['ai垃圾'] });
    expect(result).toMatchObject({ passed: false, method: 'local', reviewPriority: 'high' });
    expect(fetch).not.toHaveBeenCalled();
    expect(usage()).toEqual({ units: null });
  });

  it.each([undefined, '  '])('holds without spending when the Google key is %j', async key => {
    env.GOOGLE_MODERATION_API_KEY = key;
    const result = await check();
    expect(result).toMatchObject({ passed: false, method: 'google_unavailable' });
    expect(result).not.toHaveProperty('reviewPriority');
    expect(fetch).not.toHaveBeenCalled();
    expect(usage()).toEqual({ units: null });
  });

  it.each(['en', 'ja', 'de', 'fr', 'ko', 'zh', 'zh-CN', 'zh-Hans'])('holds complete low scores at normal priority for %s', async language => {
    vi.mocked(fetch).mockResolvedValueOnce(Response.json({
      language, moderationCategories: [...categories, { name: 'Health', confidence: 1 }],
    }));
    expect(await check()).toEqual({
      passed: false, method: 'google', reviewPriority: 'normal',
      scores: { Toxic: 0.01, Insult: 0.01, Derogatory: 0.01, Profanity: 0.01 },
    });
  });

  it.each(categories.map(c => c.name))('assigns high review priority when %s reaches 0.10', async name => {
    vi.mocked(fetch).mockResolvedValueOnce(Response.json({
      language: 'de',
      moderationCategories: categories.map(c => c.name === name ? { name, confidence: 0.10 } : c),
    }));
    expect(await check()).toMatchObject({
      passed: false, method: 'google', reviewPriority: 'high', scores: { [name]: 0.10 },
    });
    expect(logger.warn).not.toHaveBeenCalled();
    expect(logger.error).not.toHaveBeenCalled();
  });

  it('assigns normal review priority when all signals are just below 0.10', async () => {
    vi.mocked(fetch).mockResolvedValueOnce(Response.json({
      language: 'en',
      moderationCategories: categories.map(({ name }) => ({ name, confidence: 0.099 })),
    }));
    expect(await check()).toEqual({
      passed: false, method: 'google', reviewPriority: 'normal',
      scores: { Toxic: 0.099, Insult: 0.099, Derogatory: 0.099, Profanity: 0.099 },
    });
  });

  it.each([
    ['absent language', { moderationCategories: categories }],
    ['unsupported language', { ...valid, language: 'und' }],
    ['missing categories', { language: 'en' }],
    ['missing score', { ...valid, moderationCategories: categories.slice(1) }],
    ['duplicate', { ...valid, moderationCategories: [...categories, categories[0]] }],
    ['malformed category', { ...valid, moderationCategories: [...categories, null] }],
    ...['0', -0.1, 1.1, null].map((confidence): [string, unknown] => ['invalid confidence ' + confidence, {
      ...valid, moderationCategories: [{ name: 'Toxic', confidence }, ...categories.slice(1)],
    }]),
  ])('never treats %s as a pass', async (_name, body) => {
    vi.mocked(fetch).mockResolvedValueOnce(Response.json(body));
    const result = await check();
    expect(result).toMatchObject({ passed: false, method: 'google_unavailable' });
    expect(result).not.toHaveProperty('reviewPriority');
    expect(usage()).toEqual({ units: 1 });
  });

  it.each([
    [302, 'private-redirect'], [429, 'private-error'], [503, 'private-error'], [200, 'private-malformed'],
    [200, JSON.stringify({ ...valid, extra: 'x'.repeat(32 * 1024) })], [204, null],
  ] as const)('holds on HTTP %i or invalid body without retrying or logging content', async (status, body) => {
    vi.mocked(fetch).mockResolvedValueOnce(new Response(body, { status }));
    expect(await check()).toMatchObject({ passed: false, method: 'google_unavailable' });
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(usage()).toEqual({ units: 1 });
    expect(JSON.stringify(logger.error.mock.calls)).not.toMatch(/private-|Winter|test-google-key/);
  });

  it('never starts a late fetch if a stalled reservation commits after the deadline', async () => {
    const controller = new AbortController();
    const timeout = vi.spyOn(AbortSignal, 'timeout').mockReturnValue(controller.signal);
    let resume!: () => void;
    const gate = new Promise<void>(resolve => { resume = resolve; });
    sqlite.setBeforeStatement(() => gate);
    const batch = vi.spyOn(sqlite, 'batch');
    const result = check();
    controller.abort();
    expect(await result).toMatchObject({ passed: false, method: 'google_unavailable' });
    expect(timeout).toHaveBeenCalledWith(5000);
    resume();
    await batch.mock.results[0].value;
    expect(usage()).toEqual({ units: 1 });
    expect(fetch).not.toHaveBeenCalled();
  });

  it('holds a stalled body at the same deadline and keeps the reservation', async () => {
    const controller = new AbortController();
    vi.spyOn(AbortSignal, 'timeout').mockReturnValue(controller.signal);
    let release!: () => void;
    const stream = new ReadableStream<Uint8Array>({
      start(body) { release = () => body.close(); },
    });
    vi.mocked(fetch).mockResolvedValueOnce(new Response(stream));
    const result = check();
    await vi.waitFor(() => expect(stream.locked).toBe(true));
    controller.abort();
    expect(await result).toMatchObject({ passed: false, method: 'google_unavailable' });
    expect(usage()).toEqual({ units: 1 });
    release();
  });

  it('stops on unconfirmed D1 writes, including a lost reply after commit', async () => {
    const run = sqlite.batch.bind(sqlite);
    vi.spyOn(sqlite, 'batch').mockImplementationOnce(async statements => {
      const results = await run(statements);
      results[0].meta.changes = 0;
      return results;
    });
    expect(await check()).toMatchObject({ passed: false, method: 'google_unavailable' });
    expect(usage()).toEqual({ units: 1 });
    expect(fetch).not.toHaveBeenCalled();
  });

  it('fails closed if the database clock moves backwards', async () => {
    sqlite.database.exec('INSERT INTO google_moderation_usage VALUES (unixepoch() + 60, 3, 3)');
    expect(await check()).toMatchObject({ passed: false, method: 'google_unavailable' });
    expect(fetch).not.toHaveBeenCalled();
    expect(usage()).toEqual({ units: 3 });
  });

  it('replaying migration 0018 preserves reservations and matches fresh installs', async () => {
    await check();
    sqlite.database.exec(migration);
    expect(usage()).toEqual({ units: 1 });
    const fresh = new SqliteD1(readFileSync(new URL('../../schema.sql', import.meta.url), 'utf8'));
    const definition = "SELECT sql FROM sqlite_master WHERE name='google_moderation_usage'";
    try {
      expect(sqlite.database.prepare(definition).get()).toEqual(fresh.database.prepare(definition).get());
      expect(sqlite.database.prepare('PRAGMA table_info(google_moderation_usage)').all().map(c => c.name))
        .toEqual(['reserved_at', 'units', 'total']);
    } finally { fresh.close(); }
  });
});
