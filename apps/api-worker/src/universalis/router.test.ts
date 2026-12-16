/**
 * Route tests for the absorbed Universalis proxy.
 *
 * Successor to the retired apps/universalis-proxy `index.test.ts` — the CORS /
 * health / notFound suites there tested worker-level plumbing that api-worker
 * now owns; these tests cover the router itself on both mounts. The
 * cache/coalesce/fetch internals keep their own co-located unit tests under
 * ./services and ./config.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { Hono } from 'hono';
import { universalisRouter } from './router';
import { CACHE_CONFIGS } from './config/cache';
import { SERVICE_BINDING_BUDGET_MULTIPLIER } from './config/service-budget';
import { CacheService } from './services/cache-service';
import { resetAllMocks, createMockExecutionContext } from './test-setup';
import { createMockKV } from '@xivdyetools/test-utils';
import type { Env } from '../types';

const env = {
  ENVIRONMENT: 'production',
  API_VERSION: 'v1',
  UNIVERSALIS_API_BASE: 'https://universalis.example/api/v2',
  RATE_LIMIT_REQUESTS: '60',
  RATE_LIMIT_WINDOW_SECONDS: '60',
  // KV fallback backend for tests that bind no native rate-limit binding.
  RATE_LIMIT: createMockKV(),
} as unknown as Env;

const app = new Hono<{ Bindings: Env }>();
app.route('/universalis', universalisRouter);
app.route('/api/v2', universalisRouter);

const ctxFor = () => createMockExecutionContext() as unknown as ExecutionContext;
const waitAll = (ctx: ExecutionContext) =>
  (ctx as unknown as { _waitForAll: () => Promise<unknown> })._waitForAll();
const request = async (path: string) => {
  const ctx = ctxFor();
  const response = await app.request(path, {}, env, ctx);
  // Drain the coalescer's delayed cleanup so the next test gets its own data.
  await waitAll(ctx);
  return response;
};

const okJson = (body: unknown) =>
  new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });

describe('universalis router', () => {
  beforeEach(() => {
    resetAllMocks();
    vi.restoreAllMocks();
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('proxies aggregated data un-enveloped on the canonical mount', async () => {
    const upstream = { results: [{ itemId: 5729, nq: { minListing: { dc: { price: 100 } } } }] };
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(okJson(upstream)));

    const res = await request('/universalis/aggregated/Crystal/5729');
    expect(res.status).toBe(200);
    // Raw Universalis shape — NOT the api-worker {success,data,meta} envelope
    expect(await res.json()).toEqual(upstream);
    expect(res.headers.get('X-Cache')).toBe('MISS');
  });

  it('serves the same routes on the /api/v2 compatibility mount', async () => {
    const upstream = { results: [{ itemId: 5730 }] };
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(okJson(upstream)));

    const res = await request('/api/v2/aggregated/Crystal/5730');
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual(upstream);
  });

  it('normalizes item IDs into the upstream URL (dedupe + sort)', async () => {
    const fetchMock = vi.fn().mockResolvedValue(okJson({ results: [] }));
    vi.stubGlobal('fetch', fetchMock);

    await request('/universalis/aggregated/Crystal/5731,5729,5731');
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/aggregated/crystal/5729,5731?listings=5&entries=5'),
      expect.anything()
    );
  });

  it('proxies data-centers and worlds lists', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(okJson([{ name: 'Crystal' }])));
    const dc = await request('/universalis/data-centers');
    expect(dc.status).toBe(200);
    expect(await dc.json()).toEqual([{ name: 'Crystal' }]);

    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(okJson([{ id: 91, name: 'Balmung' }])));
    const worlds = await request('/api/v2/worlds');
    expect(worlds.status).toBe(200);
    expect(await worlds.json()).toEqual([{ id: 91, name: 'Balmung' }]);
  });

  it('rejects an unknown datacenter after the live-list fallback misses', async () => {
    const fetchMock = vi.fn(async () => okJson([]));
    vi.stubGlobal('fetch', fetchMock);
    const res = await request('/universalis/aggregated/NotARealPlace/5729');
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'Invalid datacenter or world name' });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it.each(['data-centers', 'worlds'])(
    'accepts a match from /%s when the other directory fails',
    async (directory) => {
      const fetchMock = vi.fn(async (url: string) => {
        if (url.endsWith('/' + directory)) return okJson([{ name: 'NewRealm' }]);
        if (url.includes('/aggregated/newrealm/')) return okJson({ results: [] });
        throw new Error('Directory unavailable');
      });
      vi.stubGlobal('fetch', fetchMock);

      const res = await request('/universalis/aggregated/NEWREALM/5729');

      expect(res.status).toBe(200);
      expect(await res.json()).toEqual({ results: [] });
      expect(fetchMock).toHaveBeenCalledTimes(3);
    }
  );

  it('serves prices while the unneeded directory is still pending', async () => {
    let releaseDirectory!: () => void;
    const heldDirectory = new Promise<void>((resolve) => { releaseDirectory = resolve; });
    const fetchMock = vi.fn(async (url: string) => {
      if (url.endsWith('/data-centers')) {
        await heldDirectory;
        throw new Error('Directory unavailable');
      }
      if (url.endsWith('/worlds')) return okJson([{ name: 'NewRealm' }]);
      return okJson({ results: [] });
    });
    vi.stubGlobal('fetch', fetchMock);

    const ctx = ctxFor();
    const responded = vi.fn((res: Response) => res);
    const response = Promise.resolve(app.request('/universalis/aggregated/NewRealm/5729', {}, env, ctx))
      .then(responded);
    try {
      await vi.waitFor(() => expect(responded).toHaveBeenCalledOnce());
      expect((await response).status).toBe(200);
      expect(fetchMock).toHaveBeenCalledWith(`${env.UNIVERSALIS_API_BASE}/data-centers`, expect.anything());
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('/aggregated/newrealm/5729'),
        expect.anything()
      );
    } finally {
      releaseDirectory();
      await response;
      await waitAll(ctx);
    }
  });

  it.each([
    ['OldRealm', 200],
    ['NewRealm', 502],
  ])('checks %s against a stale world directory and a fresh data-center miss', async (name, status) => {
    const now = 1_800_000_000_000;
    const clock = vi.spyOn(Date, 'now').mockReturnValue(now);
    vi.stubGlobal('fetch', vi.fn(async () => okJson([{ name: 'OldRealm' }])));
    expect((await request('/universalis/worlds')).status).toBe(200);

    clock.mockReturnValue(now + 86_400_000);
    vi.stubGlobal('fetch', vi.fn(async (url: string) => {
      if (url.endsWith('/worlds')) return new Response(null, { status: 503 });
      if (url.endsWith('/data-centers')) return okJson([]);
      return okJson({ results: [] });
    }));

    const res = await request(`/universalis/aggregated/${name}/5729`);

    expect(res.status).toBe(status);
    expect(await res.json()).toEqual(status === 200
      ? { results: [] }
      : { error: 'Failed to validate datacenter or world name' });
  });

  it.each(['data-centers', 'worlds', 'both'])(
    'answers an upstream error for an unknown name when /%s fails',
    async (failedDirectory) => {
      const fetchMock = vi.fn(async (url: string) => {
        if (failedDirectory === 'both' || url.endsWith('/' + failedDirectory)) {
          return new Response(null, { status: 503 });
        }
        return okJson([]);
      });
      vi.stubGlobal('fetch', fetchMock);

      const res = await request('/universalis/aggregated/NotARealPlace/5729');

      expect(res.status).toBe(502);
      expect(await res.json()).toEqual({ error: 'Failed to validate datacenter or world name' });
      expect(fetchMock).toHaveBeenCalledTimes(2);
    }
  );

  it('retries a directory immediately after a malformed cold response', async () => {
    const worlds = vi.fn<() => unknown>().mockReturnValueOnce({}).mockReturnValue([{ name: 'NewRealm' }]);
    vi.stubGlobal('fetch', vi.fn(async (url: string) => {
      if (url.endsWith('/worlds')) return okJson(worlds());
      return okJson(url.endsWith('/data-centers') ? [] : { results: [] });
    }));

    const path = '/universalis/aggregated/NewRealm/5729';
    expect((await request(path)).status).toBe(502);

    const recovered = await request(path);
    expect(recovered.status).toBe(200);
    expect(await recovered.json()).toEqual({ results: [] });
    expect(worlds).toHaveBeenCalledTimes(2);

    const cached = await request('/api/v2/worlds');
    expect(cached.headers.get('X-Cache')).toBe('HIT');
    expect(await cached.json()).toEqual([{ name: 'NewRealm' }]);
  });

  it('can use a known name from a partial live directory without keeping the malformed list', async () => {
    const fetchMock = vi.fn(async (url: string) => {
      if (url.endsWith('/data-centers')) return okJson([{ id: 1 }, { name: 'NewRealm' }]);
      return okJson(url.endsWith('/worlds') ? [] : { results: [] });
    });
    vi.stubGlobal('fetch', fetchMock);

    expect((await request('/universalis/aggregated/NewRealm/5729')).status).toBe(200);
    const directory = await request('/api/v2/data-centers');
    expect(directory.status).toBe(502);
    expect(directory.headers.has('X-Cache')).toBe(false);
    expect(fetchMock.mock.calls.filter(([url]) => url.endsWith('/data-centers'))).toHaveLength(2);
  });

  it('replaces a malformed entry already in the cache before its TTL expires', async () => {
    await new CacheService(ctxFor()).store('worlds:all', { error: 'Unavailable' }, CACHE_CONFIGS.worlds);
    const fetchMock = vi.fn(async () => okJson([{ id: 91, name: 'Balmung' }]));
    vi.stubGlobal('fetch', fetchMock);

    const recovered = await request('/universalis/worlds');
    expect(recovered.headers.get('X-Cache')).toBe('MISS');
    expect(await recovered.json()).toEqual([{ id: 91, name: 'Balmung' }]);
    expect(fetchMock).toHaveBeenCalledOnce();

    const cached = await request('/api/v2/worlds');
    expect(cached.headers.get('X-Cache')).toBe('HIT');
    expect(await cached.json()).toEqual([{ id: 91, name: 'Balmung' }]);
  });

  it.each([
    ['/universalis/data-centers', {}],
    ['/api/v2/worlds', [{ name: 'NewRealm' }, null]],
  ])('preserves the stale directory at %s through a malformed refresh', async (path, malformed) => {
    const now = 1_800_000_000_000;
    const clock = vi.spyOn(Date, 'now').mockReturnValue(now);
    const oldDirectory = [{ name: 'OldRealm' }];
    const newDirectory = [{ name: 'NewRealm' }];
    const fetchMock = vi.fn()
      .mockImplementationOnce(async () => okJson(oldDirectory))
      .mockImplementationOnce(async () => okJson(malformed))
      .mockImplementation(async () => okJson(newDirectory));
    vi.stubGlobal('fetch', fetchMock);

    expect((await request(path)).headers.get('X-Cache')).toBe('MISS');

    clock.mockReturnValue(now + 86_400_000);
    const stale = await request(path);
    expect(stale.headers.get('X-Cache')).toBe('HIT-STALE');
    expect(await stale.json()).toEqual(oldDirectory);
    expect(fetchMock).toHaveBeenCalledTimes(2);

    const retained = await request(path);
    expect(retained.headers.get('X-Cache')).toBe('HIT-STALE');
    expect(await retained.json()).toEqual(oldDirectory);
    expect(fetchMock).toHaveBeenCalledTimes(3);

    const refreshed = await request(path);
    expect(refreshed.headers.get('X-Cache')).toBe('HIT');
    expect(await refreshed.json()).toEqual(newDirectory);
  });

  it('rejects malformed itemIds', async () => {
    const res = await request('/universalis/aggregated/Crystal/abc');
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'Invalid itemIds parameter' });
  });

  it('rejects more than 100 item IDs', async () => {
    const ids = Array.from({ length: 101 }, (_, i) => 10000 + i).join(',');
    const res = await request(`/universalis/aggregated/Crystal/${ids}`);
    expect(res.status).toBe(400);
    const body = (await res.json()) as { error: string };
    expect(body.error).toBe('Item count must be between 1 and 100');
  });

  it('rejects out-of-range item IDs', async () => {
    const res = await request('/universalis/aggregated/Crystal/2000000');
    expect(res.status).toBe(400);
    const body = (await res.json()) as { invalidIds: number[] };
    expect(body.invalidIds).toEqual([2000000]);
  });

  it('maps upstream 429 to 429 with Retry-After', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response('rate limited', { status: 429 }))
    );
    const res = await request('/universalis/aggregated/Crystal/48163');
    expect(res.status).toBe(429);
    expect(res.headers.get('Retry-After')).toBe('60');
  });

  // FINDING-025 / API-8: upstream statusText and raw Error.message are
  // implementation detail — log them, answer with a constant.
  it('does not echo upstream statusText or internal error messages (API-8)', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response('x', { status: 404, statusText: 'Secret Upstream Detail' }))
    );
    const notFound = await request('/universalis/aggregated/Crystal/48164');
    expect(notFound.status).toBe(404);
    const notFoundBody = (await notFound.json()) as { error: string; message?: string };
    expect(notFoundBody.error).toBe('Upstream API error: 404');
    expect(JSON.stringify(notFoundBody)).not.toContain('Secret Upstream Detail');

    vi.stubGlobal(
      'fetch',
      vi.fn().mockRejectedValue(new Error('ECONNRESET at node:internal/undici/index.js:42'))
    );
    const failed = await request('/universalis/aggregated/Crystal/48165');
    expect(failed.status).toBe(502);
    const failedBody = (await failed.json()) as { error: string };
    expect(failedBody.error).toBe('Failed to fetch from upstream API');
    expect(JSON.stringify(failedBody)).not.toContain('ECONNRESET');
  });

  /**
   * FINDING-011: the proxy counts through native Workers Rate Limiting
   * bindings. A fake binding with a per-key counter stands in for the
   * runtime's: `limit({ key })` succeeds for the first `allowed` calls per key.
   */
  function fakeBinding(allowed: number) {
    const counts: Record<string, number> = {};
    return {
      counts,
      limit: vi.fn(async ({ key }: { key: string }) => {
        counts[key] = (counts[key] ?? 0) + 1;
        return { success: counts[key] <= allowed };
      }),
    };
  }

  const IP = { 'CF-Connecting-IP': '203.0.113.9' };
  const stubUpstream = () =>
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(okJson({ results: [] }))));

  it.each([
    ['/universalis/aggregated/Crystal/5729', 300, 120],
    ['/universalis/data-centers', 86_400, 21_600],
    ['/api/v2/worlds', 86_400, 21_600],
  ])('preserves downstream cache age at %s', async (path, ttl, swr) => {
    const now = 1_800_000_000_000;
    const clock = vi.spyOn(Date, 'now').mockReturnValue(now);
    const ctx = ctxFor();
    const read = () => app.request(path, {}, env, ctx);
    const payload = path.includes('/aggregated/') ? { results: [] } : [{ name: 'Crystal' }];
    const fetchMock = vi.fn(async () => okJson(payload));
    vi.stubGlobal('fetch', fetchMock);

    const cold = await read();
    expect(cold.headers.get('X-Cache')).toBe('MISS');
    expect(cold.headers.get('Cache-Control')).toBe(
      `public, max-age=${ttl}, stale-while-revalidate=${swr}`
    );
    await waitAll(ctx);

    clock.mockReturnValue(now + (ttl - 1) * 1000);
    const nearExpiry = await read();
    expect(nearExpiry.headers.get('X-Cache')).toBe('HIT');
    expect(nearExpiry.headers.get('Cache-Control')).toBe(`public, max-age=1, stale-while-revalidate=${swr}`);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    clock.mockReturnValue(now + ttl * 1000 - 1);
    const lastMillisecond = await read();
    expect(lastMillisecond.headers.get('Cache-Control')).toBe(
      `public, max-age=0, stale-while-revalidate=${swr}`
    );

    clock.mockReturnValue(now + ttl * 1000);
    const stale = await read();
    expect(stale.headers.get('X-Cache')).toBe('HIT-STALE');
    expect(stale.headers.get('Cache-Control')).toBe('public, max-age=0, must-revalidate');
    await waitAll(ctx);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  // FINDING-025 / API-7: the per-IP limiter is charged on cache misses only —
  // a fully cached answer is free, so a service-binding caller sharing one
  // bucket cannot throttle itself on repeats.
  it('charges the per-IP limiter only on cache misses (API-7)', async () => {
    const ipBinding = fakeBinding(1);
    const tightEnv = { ...env, UNIVERSALIS_RATE_LIMITER: ipBinding } as unknown as Env;
    const ctx = ctxFor();
    // BUG-048: send an IP. Without one this drives the SERVICE-BINDING bucket,
    // which has its own (much larger) budget — this test is about "charge on
    // miss only", and the per-IP path is the one it means.
    const tight = (path: string) => app.request(path, { headers: IP }, tightEnv, ctx);
    stubUpstream();

    const miss = await tight('/universalis/aggregated/Crystal/7001');
    expect(miss.status).toBe(200);
    expect(miss.headers.get('X-Cache')).toBe('MISS');
    await waitAll(ctx);
    expect(ipBinding.limit).toHaveBeenCalledTimes(1);

    const hit = await tight('/universalis/aggregated/Crystal/7001');
    expect(hit.status).toBe(200);
    expect(hit.headers.get('X-Cache')).toBe('HIT');
    // A cache hit never charges the limiter.
    expect(ipBinding.limit).toHaveBeenCalledTimes(1);

    const secondMiss = await tight('/universalis/aggregated/Crystal/7002');
    expect(secondMiss.status).toBe(429);
    expect(ipBinding.limit).toHaveBeenCalledTimes(2);
  });

  it('answers 429 with the unchanged body, Retry-After and X-RateLimit headers', async () => {
    const ipBinding = fakeBinding(0);
    const tightEnv = {
      ...env,
      RATE_LIMIT_REQUESTS: '30',
      UNIVERSALIS_RATE_LIMITER: ipBinding,
    } as unknown as Env;
    stubUpstream();

    const res = await app.request(
      '/universalis/aggregated/Crystal/7101',
      { headers: IP },
      tightEnv,
      ctxFor()
    );
    expect(res.status).toBe(429);
    const body = (await res.json()) as { error: string; retryAfter: number };
    expect(body.error).toBe('Rate limit exceeded');
    expect(body.retryAfter).toBeGreaterThanOrEqual(1);
    expect(body.retryAfter).toBeLessThanOrEqual(60);
    expect(res.headers.get('Retry-After')).toBe(String(body.retryAfter));
    expect(res.headers.get('X-RateLimit-Limit')).toBe('30');
    // The binding reports no count: denied is always 0.
    expect(res.headers.get('X-RateLimit-Remaining')).toBe('0');
    expect(res.headers.get('X-RateLimit-Reset')).toBeTruthy();
  });

  it('counts per-IP traffic on UNIVERSALIS_RATE_LIMITER under the universalis:ip: prefix', async () => {
    const ipBinding = fakeBinding(5);
    const svcBinding = fakeBinding(5);
    const e = {
      ...env,
      UNIVERSALIS_RATE_LIMITER: ipBinding,
      UNIVERSALIS_SERVICE_RATE_LIMITER: svcBinding,
    } as unknown as Env;
    stubUpstream();

    const res = await app.request('/universalis/aggregated/Crystal/7201', { headers: IP }, e, ctxFor());
    expect(res.status).toBe(200);
    expect(ipBinding.limit).toHaveBeenCalledTimes(1);
    expect(svcBinding.limit).not.toHaveBeenCalled();
    const key = ipBinding.limit.mock.calls[0]![0].key;
    expect(key.startsWith('universalis:ip:203.0.113.9')).toBe(true);
  });

  it.each(['native', 'KV'])('groups /64 cache misses through the %s backend', async (backend) => {
    const clock = vi.spyOn(Date, 'now').mockReturnValue(1_800_000_000_000);
    const binding = fakeBinding(1);
    const kv = createMockKV();
    const e = {
      ...env, RATE_LIMIT_REQUESTS: '1', RATE_LIMIT: kv,
      ...(backend === 'native' ? { UNIVERSALIS_RATE_LIMITER: binding } : {}),
    } as unknown as Env;
    const ctx = ctxFor();
    stubUpstream();
    try {
      const statuses = [];
      const addresses = ['2001:db8:abcd:1234::1', '2001:0DB8:ABCD:1234:ffff::2', '2001:db8:abcd:1235::1'];
      for (const [i, ip] of addresses.entries()) {
        const res = await app.request(`/universalis/aggregated/Crystal/${7601 + i}`, {
          headers: { 'CF-Connecting-IP': ip, 'X-Forwarded-For': `198.51.100.${i}` },
        }, e, ctx);
        statuses.push(res.status);
      }
      expect(statuses).toEqual([200, 429, 200]);
      expect(fetch).toHaveBeenCalledTimes(2);
      if (backend === 'native') {
        expect(Object.keys(binding.counts)).toEqual([
          'universalis:ip:2001:db8:abcd:1234:::t1_60',
          'universalis:ip:2001:db8:abcd:1235:::t1_60',
        ]);
      } else {
        const keys = (await kv.list()).keys.map((entry) => entry.name);
        expect(keys).toHaveLength(2);
        expect(keys.some((key) => key.startsWith('universalis:ip:2001:db8:abcd:1234::'))).toBe(true);
        expect(keys.some((key) => key.startsWith('universalis:ip:2001:db8:abcd:1235::'))).toBe(true);
      }
      await waitAll(ctx);
    } finally {
      clock.mockRestore();
    }
  });

  it.each(['native', 'KV'])('preserves IPv4 and service identity through the %s backend', async (backend) => {
    const clock = vi.spyOn(Date, 'now').mockReturnValue(1_800_000_000_000);
    const binding = fakeBinding(1);
    const service = fakeBinding(1);
    const kv = createMockKV();
    const e = {
      ...env, RATE_LIMIT_REQUESTS: '1', RATE_LIMIT: kv,
      ...(backend === 'native' ? { UNIVERSALIS_RATE_LIMITER: binding, UNIVERSALIS_SERVICE_RATE_LIMITER: service } : {}),
    } as unknown as Env;
    const ctx = ctxFor();
    stubUpstream();
    try {
      const statuses = [];
      for (const [i, ip] of ['203.0.113.9', '::ffff:203.0.113.9', '::ffff:cb00:7109', '203.0.113.10'].entries()) {
        statuses.push((await app.request(`/universalis/aggregated/Crystal/${7701 + i}`, {
          headers: { 'CF-Connecting-IP': ip, 'X-Forwarded-For': `198.51.100.${i}` },
        }, e, ctx)).status);
      }
      expect(statuses).toEqual([200, 429, 429, 200]);
      // Neither absent headers nor XFF-only callers become public clients.
      expect((await app.request('/universalis/aggregated/Crystal/7710', {}, e, ctx)).status).toBe(200);
      expect((await app.request('/universalis/aggregated/Crystal/7711', {
        headers: { 'X-Forwarded-For': '2001:db8::1' },
      }, e, ctx)).status).toBe(backend === 'native' ? 429 : 200);
      if (backend === 'native') {
        expect(Object.keys(binding.counts)).toEqual([
          'universalis:ip:203.0.113.9:t1_60', 'universalis:ip:203.0.113.10:t1_60',
        ]);
        expect(service.counts).toEqual({ 'universalis:svc:svc:universalis:t20_60': 2 });
      } else {
        const keys = (await kv.list()).keys.map((entry) => entry.name);
        expect(keys).toHaveLength(3);
        expect(keys.filter((key) => key.startsWith('universalis:svc:svc:universalis'))).toHaveLength(1);
        expect(keys.some((key) => key.includes('203.0.113.9'))).toBe(true);
        expect(keys.some((key) => key.includes('203.0.113.10'))).toBe(true);
      }
      await waitAll(ctx);
    } finally {
      clock.mockRestore();
    }
  });

  /**
   * BUG-048: every IP-less caller shared one public-sized bucket. discord-worker
   * builds its sub-request with no `CF-Connecting-IP`, so `getClientIp`
   * returned the literal `'unknown'` and the ENTIRE bot fleet competed for the
   * same 30/minute allowance — once ~30 *distinct* datacenter/item pairs missed
   * the cache in one window, the 31st `/budget` in ANY guild got a 429. The
   * "charge on miss only" mitigation above protects repeats of the SAME key,
   * which is not the pattern `/budget` produces: every new dye/world pair is a
   * fresh miss. Service-binding traffic now draws on its own binding, key and
   * 20x budget.
   */
  it('routes service-binding traffic to its own binding and key, not the per-IP one', async () => {
    const ipBinding = fakeBinding(0); // would 429 everything if it were consulted
    const svcBinding = fakeBinding(20);
    const e = {
      ...env,
      RATE_LIMIT_REQUESTS: '1',
      UNIVERSALIS_RATE_LIMITER: ipBinding,
      UNIVERSALIS_SERVICE_RATE_LIMITER: svcBinding,
    } as unknown as Env;
    const ctx = ctxFor();
    // No CF-Connecting-IP: exactly the shape discord-worker produces.
    stubUpstream();

    const first = await app.request('/universalis/aggregated/Crystal/8001', {}, e, ctx);
    const second = await app.request('/universalis/aggregated/Crystal/8002', {}, e, ctx);

    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
    expect(second.headers.get('X-Cache')).toBe('MISS');
    expect(ipBinding.limit).not.toHaveBeenCalled();
    expect(svcBinding.limit).toHaveBeenCalledTimes(2);
    const key = svcBinding.limit.mock.calls[0]![0].key;
    expect(key.startsWith('universalis:svc:svc:universalis')).toBe(true);
  });

  it('still bounds service-binding traffic at 20x — the bucket is separate, not absent', async () => {
    // 20x RATE_LIMIT_REQUESTS = 20 misses before the ceiling.
    const svcBinding = fakeBinding(20);
    const e = {
      ...env,
      RATE_LIMIT_REQUESTS: '1',
      UNIVERSALIS_SERVICE_RATE_LIMITER: svcBinding,
    } as unknown as Env;
    const ctx = ctxFor();
    stubUpstream();

    const statuses: number[] = [];
    for (let i = 0; i < 22; i++) {
      const res = await app.request(`/universalis/aggregated/Crystal/${9000 + i}`, {}, e, ctx);
      statuses.push(res.status);
    }

    expect(statuses.slice(0, 20).every((st) => st === 200)).toBe(true);
    expect(statuses[20]).toBe(429);
    expect(statuses[21]).toBe(429);
  });

  // BUG-039: on the binding path the multiplier only feeds the reported
  // limit (and the KV fallback budget), so nothing else failed when it drifted.
  it('reports the service-scope limit as RATE_LIMIT_REQUESTS x the shared multiplier on a 429', async () => {
    const svcBinding = fakeBinding(0);
    const e = {
      ...env,
      RATE_LIMIT_REQUESTS: '30',
      UNIVERSALIS_SERVICE_RATE_LIMITER: svcBinding,
    } as unknown as Env;
    stubUpstream();

    const res = await app.request('/universalis/aggregated/Crystal/9901', {}, e, ctxFor());
    expect(res.status).toBe(429);
    expect(res.headers.get('X-RateLimit-Limit')).toBe(String(30 * SERVICE_BINDING_BUDGET_MULTIPLIER));
  });

  it('falls back to KV (universalis:ip: prefix) when no binding is bound', async () => {
    const kv = createMockKV();
    const e = { ...env, RATE_LIMIT_REQUESTS: '1', RATE_LIMIT: kv } as unknown as Env;
    const ctx = ctxFor();
    stubUpstream();

    const first = await app.request('/universalis/aggregated/Crystal/7301', { headers: IP }, e, ctx);
    const second = await app.request('/universalis/aggregated/Crystal/7302', { headers: IP }, e, ctx);

    expect(first.status).toBe(200);
    expect(second.status).toBe(429);
    const keys = (await kv.list({ prefix: 'universalis:' })).keys.map((k) => k.name);
    expect(keys.length).toBeGreaterThan(0);
    expect(keys.every((k) => k.startsWith('universalis:ip:'))).toBe(true);
  });

  it('falls back to KV under universalis:svc: for service-binding traffic', async () => {
    const kv = createMockKV();
    const e = { ...env, RATE_LIMIT: kv } as unknown as Env;
    stubUpstream();

    const res = await app.request('/universalis/aggregated/Crystal/7401', {}, e, ctxFor());

    expect(res.status).toBe(200);
    const keys = (await kv.list({ prefix: 'universalis:' })).keys.map((k) => k.name);
    expect(keys.length).toBeGreaterThan(0);
    expect(keys.every((k) => k.startsWith('universalis:svc:'))).toBe(true);
  });

  it('fails open when the rate-limit binding throws', async () => {
    const broken = {
      limit: vi.fn(async () => {
        throw new Error('binding unavailable');
      }),
    };
    const e = { ...env, UNIVERSALIS_RATE_LIMITER: broken } as unknown as Env;
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    stubUpstream();

    const res = await app.request('/universalis/aggregated/Crystal/7501', { headers: IP }, e, ctxFor());

    expect(res.status).toBe(200);
    expect(broken.limit).toHaveBeenCalled();
  });

  it('does not log the client IP when failing open', async () => {
    const broken = {
      limit: vi.fn(async () => {
        throw new Error('binding unavailable');
      }),
    };
    const e = { ...env, UNIVERSALIS_RATE_LIMITER: broken } as unknown as Env;
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    stubUpstream();

    await app.request('/universalis/aggregated/Crystal/7502', { headers: IP }, e, ctxFor());

    expect(warn).toHaveBeenCalled();
    expect(JSON.stringify(warn.mock.calls)).not.toContain('203.0.113.9');
  });

  it('surfaces a misnamed binding as a failure instead of a silent unlimited proxy', async () => {
    // A bound value with no callable limit() — a wrangler name typo / wrong kind.
    const e = { ...env, UNIVERSALIS_RATE_LIMITER: {} } as unknown as Env;
    const fetchMock = vi.fn(() => Promise.resolve(okJson({ results: [] })));
    vi.stubGlobal('fetch', fetchMock);

    const res = await app.request('/universalis/aggregated/Crystal/7601', { headers: IP }, e, ctxFor());

    expect(res.status).toBe(500);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
