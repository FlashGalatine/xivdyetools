# Testing Guide

## Framework
- **Vitest 5** across every workspace — no package is pinned to an older major, and
  `@cloudflare/vitest-pool-workers` is not a dependency anywhere
- **V8 coverage** provider with per-package thresholds (packages 90% on all four metrics, apps 65-90%)
- ~570 test files across the monorepo

## Running Tests
```bash
# From monorepo root
pnpm turbo run test                                    # All packages
pnpm turbo run test --filter=@xivdyetools/core         # Single package
pnpm turbo run test --filter='./packages/*'             # All packages
pnpm turbo run test --filter='./apps/*'                 # All apps

# Single test file
pnpm --filter @xivdyetools/core exec vitest run src/path/to/file.test.ts

# Watch mode
pnpm --filter @xivdyetools/core exec vitest

# Coverage
pnpm --filter @xivdyetools/core exec vitest run --coverage
```

## @xivdyetools/test-utils
Workspace-private package providing the Cloudflare mocking infrastructure. It is a
devDependency of six workspaces: `svg`, `discord-worker`, `moderation-worker`, `oauth`,
`presets-api` and `api-worker`. Everything below is the **complete** public surface
(`packages/test-utils/src/index.ts`) — web-app and core do not consume it and keep their own
setup files.

### Cloudflare Worker Mocks
- `createMockD1Database(config?)` — D1 mock with prepared statement support, query history tracking, `_bindings` inspection
- `createMockKV()` — KV namespace mock (in-memory); `KV_MIN_EXPIRATION_TTL` and `KV_MAX_LIST_PAGE` are exported alongside it
- `createMockR2Bucket()` — R2 bucket mock
- `createMockFetcher(config?)` — Service binding Fetcher mock
- `createMockAnalyticsEngine()` — Analytics Engine mock

### Auth Helpers
- `createTestJWT(payload, secret)` — Generate valid JWT for testing
- `createExpiredJWT()` — Generate expired JWT
- `authHeaders(token)` — Pre-built Authorization header objects

### Factories
- `createMockDye(overrides)` — Dye objects with sensible defaults; `mockDyes` is a ready-made array. The default `stainID` advances a deterministic 1-254 sequence and throws once a suite builds more than 254 default-stainID dyes — call `resetMockDyeSequence()` (e.g. in `beforeEach`) between tests
- `resetMockDyeSequence()` — restarts `createMockDye()`'s default stainID sequence at 1
- `createMockPresetRow(overrides)` — a raw D1 `presets` row
- `createMockSubmission(overrides)` — a `PresetSubmission` request body
- `createMockCategoryRow(overrides)` — a raw D1 `categories` row

### Constants
- `VALID_CODE_VERIFIER` / `VALID_CODE_CHALLENGE` — a matching PKCE pair for oauth tests

### Utilities
- `randomId()` — Parallel-safe random numeric IDs (not sequential!)
- `randomStringId(prefix)` / `nextStringId(prefix)` — string ID generators

There are **no** context factories, DOM mocks or assertion helpers in this package. Web-app's
DOM mocking lives in its own `src/__tests__/setup.ts` (wired via `setupFiles` in
`vitest.config.ts`); response assertions are written inline in the worker suites.

## Testing Patterns

### Singleton Reset
```typescript
beforeEach(() => {
  // @ts-expect-error - accessing private static for testing
  MyService.instance = null;
  service = MyService.getInstance();
});
```

### Mock D1 Query Assertions
```typescript
const mockDb = createMockD1Database();
mockDb._setupMock(() => mockRows);

// After operation
expect(mockDb._queries).toContainEqual(expect.stringMatching(/SELECT.*FROM presets/));
expect(mockDb._bindings).toContainEqual(expect.arrayContaining(['approved']));
```

### Fake Timers
```typescript
beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2024-01-15T12:00:00Z'));
});
afterEach(() => vi.useRealTimers());
```

### Hoisted Module Mocks
```typescript
const mockFn = vi.hoisted(() => vi.fn());
vi.mock('../../services/i18n.js', () => ({
  resolveUserLocale: mockFn,
}));
```

### Hono Route Testing
```typescript
const res = await app.request('/api/v1/presets', {
  method: 'POST',
  headers: authHeaders(jwt),
  body: JSON.stringify({ name: 'Test', ... }),
}, env);
expect(res.status).toBe(201);
```

## E2E Testing (Web App)
CI runs `chromium` and `mobile-chrome` in parallel with one worker per project.
The required **E2E (Playwright, chromium)** check verifies a successful matrix
and a separate pass signal from each project whenever browsers run. Protected pushes always run both. The scheduled audit skips browser jobs.

The **Browser scope** summary records the decision for each PR. The comparison
starts at the merge base of the PR's own target and head, including on stacked PRs.
Both sides of a rename count. Only non-executable Markdown under root `docs/`
and `.agents/skills/`, plus root `AGENTS.md` and `CHANGELOG-laymans.md`, qualify.

- **full** runs both projects. This covers all other paths, empty diffs and uncertain history.
- **observe** runs both projects for an eligible PR during the pilot.
- **skip** is available only when the Actions variable `CI_SKIP_DOCS_E2E` is set to
  `true`. The required check accepts an intentional skip only after successful classification
  of a qualifying PR. A failed classifier, missing decision or unexpected skip fails the check.

Before enabling skips, compare the summaries against the changed files and browser
results for 20 PR updates. Investigate any mismatch. Clear the variable to restore
observation mode. The other three required checks always apply.

CI installs Chromium's headless shell and builds workspace dependencies for Vite dev.
`E2E_SERVER=preview` also builds the app. Playwright gets up to 18 minutes within
the 20-minute test step, reduced after slow setup to leave time for reporting.
Look for `playwright-report-<project>` in the failing job for screenshots and retry
traces. Reports are retained for seven days.

Run the same projects locally from the repository root.

```bash
pnpm --filter xivdyetools-web-app exec playwright test --project=chromium --project=mobile-chrome
pnpm --filter xivdyetools-web-app run test:e2e:headed   # Visible browser
pnpm --filter xivdyetools-web-app run test:e2e:coverage  # With coverage
```

## Best Practices
1. **Use randomId()** — Not sequential IDs. Prevents test pollution in parallel execution.
2. **Reset mocks between tests** — `vi.clearAllMocks()` in afterEach.
3. **Memory management** — Mock D1 enforces `maxQueryHistory` (default 1000). Use `_setMaxQueryHistory()` for long suites.
4. **Hoist mocks** — Use `vi.hoisted()` for mocks in describe blocks.
5. **Error coverage** — Always test `.rejects.toThrow()` paths.

## CI
- Turborepo filters unit tests to affected packages. The Playwright projects cover the full web app.
- Node.js 22
- Coverage thresholds enforced per-package

## Related Documentation
- [Local Setup](./local-setup.md) — Development environment and prerequisites
- [Monorepo Setup](./monorepo-setup.md) — Project structure and dependency management
- [Developer Guides Index](./index.md) — All developer guides
