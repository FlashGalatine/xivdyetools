/**
 * Tests for cached-fetch - main orchestration for Cache API caching
 */

import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { cachedFetch, buildCacheHeaders, UpstreamError } from './cached-fetch';
import { createMockExecutionContext, resetAllMocks } from '../test-setup';
import type { CacheConfig, CacheSource } from '../types';

// Mock global fetch
const mockFetch = vi.fn();
vi.stubGlobal('fetch', mockFetch);

describe('cachedFetch', () => {
  let mockCtx: ReturnType<typeof createMockExecutionContext>;
  // OPT-004: cache keys use a fixed synthetic origin now, so the request host
  // no longer partitions the cache.
  const cacheOrigin = 'https://cache.internal';
  const upstreamUrl = 'https://universalis.app/api/v2/aggregated/Crystal/12345';

  const testConfig: CacheConfig = {
    cacheTtl: 300,
    swrWindow: 120,
    keyPrefix: 'test',
  };

  beforeEach(() => {
    resetAllMocks();
    mockCtx = createMockExecutionContext();
    mockFetch.mockReset();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('cache miss - upstream fetch', () => {
    it('should fetch from upstream when cache is empty', async () => {
      const upstreamData = { items: [{ id: 1, price: 100 }] };
      mockFetch.mockResolvedValueOnce(
        new Response(JSON.stringify(upstreamData), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      );

      const result = await cachedFetch({
        cacheKey: 'test-key',
        config: testConfig,
        upstreamUrl,
        ctx: mockCtx,
      });

      expect(result.data).toEqual(upstreamData);
      expect(result.source).toBe('upstream');
      expect(result.isStale).toBe(false);
      expect(mockFetch).toHaveBeenCalledWith(upstreamUrl, {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          'User-Agent': expect.stringContaining('XIVDyeTools'),
        },
        // FINDING-025 / API-9: a hung upstream cannot pin the request (and
        // every coalesced waiter) indefinitely, and a redirecting upstream
        // cannot send the worker to a third host whose body then gets cached.
        // `manual`, not `error`: workerd implements only follow/manual and
        // throws a TypeError on `error` — which took the whole proxy down
        // with 502s on 2026-08-28/29.
        redirect: 'manual',
        signal: expect.any(AbortSignal),
      });
    });

    it('serves upstream data and caches it after a transient cache open failure', async () => {
      vi.spyOn(caches, 'open').mockRejectedValueOnce(new Error('Cache unavailable'));
      const upstreamData = { items: [{ id: 1, price: 100 }] };
      mockFetch.mockResolvedValueOnce(Response.json(upstreamData));
      const options = { cacheKey: 'cache-open-recovery', config: testConfig, upstreamUrl, ctx: mockCtx };

      await expect(cachedFetch(options)).resolves.toEqual({
        data: upstreamData,
        source: 'upstream',
        isStale: false,
        remainingFreshSeconds: testConfig.cacheTtl,
        swrWindow: testConfig.swrWindow,
      });
      await vi.runAllTimersAsync();
      await Promise.all(vi.mocked(mockCtx.waitUntil).mock.calls.map(([task]) => task));

      await expect(cachedFetch(options)).resolves.toEqual({
        data: upstreamData,
        source: 'cache-api',
        isStale: false,
        remainingFreshSeconds: testConfig.cacheTtl - 1,
        swrWindow: testConfig.swrWindow,
      });
      expect(mockFetch).toHaveBeenCalledTimes(1);
    });

    it('refuses a redirecting upstream instead of following it (FINDING-025 / API-9)', async () => {
      mockFetch.mockResolvedValueOnce(
        new Response(null, {
          status: 302,
          statusText: 'Found',
          headers: { Location: 'https://evil.example/whatever' },
        })
      );

      await expect(
        cachedFetch({
          cacheKey: 'redirect-key',
          config: testConfig,
          upstreamUrl,
          ctx: mockCtx,
        })
      ).rejects.toThrow(UpstreamError);
      // one fetch only — the Location target is never requested
      expect(mockFetch).toHaveBeenCalledTimes(1);
    });

    it('should throw UpstreamError on non-OK response', async () => {
      mockFetch.mockResolvedValueOnce(
        new Response('Not Found', {
          status: 404,
          statusText: 'Not Found',
        })
      );

      await expect(
        cachedFetch({
          cacheKey: 'missing-key',
          config: testConfig,
          upstreamUrl,
          ctx: mockCtx,
        })
      ).rejects.toThrow(UpstreamError);
    });

    it('should store fetched data in cache', async () => {
      const upstreamData = { items: [{ id: 1, price: 100 }] };
      mockFetch.mockResolvedValueOnce(
        new Response(JSON.stringify(upstreamData), {
          status: 200,
        })
      );

      await cachedFetch({
        cacheKey: 'store-test',
        config: testConfig,
        upstreamUrl,
        ctx: mockCtx,
      });

      // waitUntil should be called to store to cache
      expect(mockCtx.waitUntil).toHaveBeenCalled();
    });
  });

  describe('cache hit - Cache API', () => {
    it('should return fresh data from Cache API', async () => {
      const cachedData = { items: [{ id: 1, price: 100 }] };
      const now = Date.now();

      // Pre-populate Cache API
      const cache = await caches.open('universalis-proxy');
      const cacheUrl = `${cacheOrigin}/__cache/cache-hit-test`;
      const response = new Response(JSON.stringify(cachedData), {
        headers: {
          'Content-Type': 'application/json',
          'X-Cached-At': String(now),
          'X-Cache-TTL': '300',
          'X-SWR-Window': '120',
        },
      });
      await cache.put(new Request(cacheUrl), response);

      const result = await cachedFetch({
        cacheKey: 'cache-hit-test',
        config: testConfig,
        upstreamUrl,
        ctx: mockCtx,
      });

      expect(result.data).toEqual(cachedData);
      expect(result.source).toBe('cache-api');
      expect(result.isStale).toBe(false);
      expect(mockFetch).not.toHaveBeenCalled();
    });

    it('should return stale data and trigger background revalidation', async () => {
      const cachedData = { items: [{ id: 1, price: 100 }] };
      const now = Date.now();
      const cachedAt = now - 350 * 1000; // Beyond TTL but within SWR

      // Pre-populate Cache API with stale data
      const cache = await caches.open('universalis-proxy');
      const cacheUrl = `${cacheOrigin}/__cache/stale-test`;
      const response = new Response(JSON.stringify(cachedData), {
        headers: {
          'Content-Type': 'application/json',
          'X-Cached-At': String(cachedAt),
          'X-Cache-TTL': '300',
          'X-SWR-Window': '120',
        },
      });
      await cache.put(new Request(cacheUrl), response);

      // Mock the background revalidation fetch
      const freshData = { items: [{ id: 1, price: 150 }] };
      mockFetch.mockResolvedValueOnce(
        new Response(JSON.stringify(freshData), { status: 200 })
      );

      const result = await cachedFetch({
        cacheKey: 'stale-test',
        config: testConfig,
        upstreamUrl,
        ctx: mockCtx,
      });

      expect(result.data).toEqual(cachedData);
      expect(result.source).toBe('cache-api');
      expect(result.isStale).toBe(true);
      // Background revalidation should be triggered
      expect(mockCtx.waitUntil).toHaveBeenCalled();
    });
  });
});

describe('UpstreamError', () => {
  it('should create error with correct properties', () => {
    const error = new UpstreamError(404, 'Not Found');

    expect(error).toBeInstanceOf(Error);
    expect(error).toBeInstanceOf(UpstreamError);
    expect(error.name).toBe('UpstreamError');
    expect(error.status).toBe(404);
    expect(error.statusText).toBe('Not Found');
    expect(error.message).toBe('Upstream API error: 404 Not Found');
  });

  it('should handle different status codes', () => {
    const errors = [
      new UpstreamError(400, 'Bad Request'),
      new UpstreamError(429, 'Too Many Requests'),
      new UpstreamError(500, 'Internal Server Error'),
      new UpstreamError(502, 'Bad Gateway'),
      new UpstreamError(503, 'Service Unavailable'),
    ];

    errors.forEach((error) => {
      expect(error.status).toBeGreaterThanOrEqual(400);
      expect(error.statusText).toBeTruthy();
    });
  });
});

describe('buildCacheHeaders', () => {
  const fresh = {
    isStale: false,
    remainingFreshSeconds: 300,
    swrWindow: 120,
  };

  it('should return MISS for upstream source', () => {
    const headers = buildCacheHeaders({ ...fresh, source: 'upstream' });

    expect(headers['X-Cache']).toBe('MISS');
    expect(headers['X-Cache-Source']).toBe('upstream');
    expect(headers['X-Cache-Stale']).toBe('false');
    expect(headers['Cache-Control']).toBe('public, max-age=300, stale-while-revalidate=120');
  });

  it('should return HIT for cache-api source', () => {
    const headers = buildCacheHeaders({ ...fresh, source: 'cache-api' });

    expect(headers['X-Cache']).toBe('HIT');
    expect(headers['X-Cache-Source']).toBe('cache-api');
    expect(headers['X-Cache-Stale']).toBe('false');
  });

  it('should mark stale data correctly', () => {
    const headers = buildCacheHeaders({ ...fresh, source: 'cache-api', isStale: true });

    // BUG-028: stale responses are labeled HIT-STALE and must not export a
    // full max-age downstream
    expect(headers['X-Cache']).toBe('HIT-STALE');
    expect(headers['X-Cache-Stale']).toBe('true');
    expect(headers['Cache-Control']).toBe('public, max-age=0, must-revalidate');
  });

  it('should use the remaining freshness for Cache-Control', () => {
    const headers = buildCacheHeaders({ ...fresh, source: 'cache-api', remainingFreshSeconds: 86400 });
    expect(headers['Cache-Control']).toBe('public, max-age=86400, stale-while-revalidate=120');
  });

  it('should handle all cache sources', () => {
    const sources: CacheSource[] = ['cache-api', 'upstream'];

    sources.forEach((source) => {
      const headers = buildCacheHeaders({ ...fresh, source });
      expect(headers['X-Cache-Source']).toBe(source);
    });
  });
});
