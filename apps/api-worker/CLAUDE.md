# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

`xivdyetools-api-worker` is the **public REST API** for the XIV Dye Tools ecosystem — it surfaces the dye database (125 standard dyes, schema v2), color matching, the color wheels and harmony selection, and `.chara` equipment resolution over a Cloudflare Worker on Hono. Deployed to **`data.xivdyetools.app`**. Since Monorepo 2.0 (Tier 2) the same worker also owns the **Universalis market-board proxy** (`/universalis/*`, plus the `/api/v2/*` compatibility mount that backs `proxy.xivdyetools.app` and discord-worker's `UNIVERSALIS_PROXY` service binding — absorbed from the retired `apps/universalis-proxy`) and serves the **VitePress developer docs** on `developers.xivdyetools.app` as Workers Static Assets (absorbed from the retired `apps/api-docs`).

The API is anonymous (no auth, no API key) with permissive CORS so it can be called from browsers, Dalamud plugins, Discord bots, and mobile apps. Rate limiting on `/v1/*` is 60 req/min/IP + 5 burst, enforced by the native `API_RATE_LIMITER` Workers Rate Limiting binding (`simple.limit = 65`), with the `RATE_LIMIT` KV namespace as the fallback when the binding is absent. Locale resolution is handled once per request by middleware (`ensureLocaleLoaded` — never `setLocale`, which would race across concurrent requests) and handlers pass `c.get('locale')` explicitly to every localization call.

## Commands

```bash
pnpm dev                    # wrangler dev on http://localhost:8790
pnpm deploy                 # Retained script would recreate the retired routeless dev worker; local development uses pnpm dev
pnpm deploy:production      # Deploy to env.production (data/proxy/developers domains) — CI does this on merge to main
pnpm docs:dev               # VitePress dev server for docs/
pnpm build                  # = build:docs — runs when Turbo selects the API worker for build
pnpm build:docs             # Build docs/.vitepress/dist (required before a by-hand production deploy)
pnpm test                   # vitest run
pnpm test:watch             # vitest in watch mode
pnpm test:coverage          # vitest run --coverage
pnpm type-check             # tsc --noEmit (src + tests + scripts) && tsc -p tsconfig.docs.json (docs/.vitepress/**/*.ts, DOM lib; .vue script blocks are NOT type-checked — the build compiles them)
pnpm lint                   # eslint src/ + knip (lint:dead)
```

### Pre-commit Checklist

```bash
pnpm lint && pnpm type-check && pnpm test
```

## Architecture

```
Request
  ├─► Docs host check               (hostname === developers.xivdyetools.app → ASSETS binding, skips everything below; prod only)
  ├─► requestIdMiddleware           (every route — adds X-Request-Id)
  ├─► loggerMiddleware              (structured logger via @xivdyetools/worker-kit)
  ├─► Security headers              (X-Content-Type-Options, X-Frame-Options, HSTS in prod)
  ├─► CORS                          (origin: *, GET/POST/OPTIONS; exposes RateLimit + Request-Id headers)
  ├─► rateLimitMiddleware           (only on /v1/*, native binding API_RATE_LIMITER, fail-open;
  │                                    POST /v1/telemetry is carved out onto its own TELEMETRY_RATE_LIMITER
  │                                    bucket, which fails CLOSED — FINDING-014; a request with no client
  │                                    IP is one of our own workers and draws on SERVICE_RATE_LIMITER)
  ├─► localeMiddleware              (only on /v1/*, ensures locale data is loaded + sets c.var.locale)
  ├─► API version header            (X-API-Version)
  └─► Route handler                 ──► successResponse / paginatedResponse / ApiError
                                        (/universalis/* and /api/v2/* bypass rate-limit + locale and are NOT enveloped)
```

### Key Directories

```
src/
├── index.ts              # Hono app: middleware chain + route mounting + error handlers
├── types.ts              # Env + Hono Variables (requestId, locale)
├── routes/
│   ├── dyes.ts           # 7 dye endpoints (search, categories, batch, consolidation, stain, :id, list)
│   ├── match.ts          # 2 color-matching endpoints (closest, within-distance)
│   ├── wheels.ts         # 2 color-wheel endpoints (list, :id with ringStops + every dye's wheelHue) — core 5.2.0's ColorWheel registry
│   └── harmony.ts        # 2 harmony endpoints (/types, / = core's generateHarmonySlots with a `wheel`)
├── middleware/
│   ├── rate-limit.ts     # Backend selection (native API_RATE_LIMITER / TELEMETRY_RATE_LIMITER / SERVICE_RATE_LIMITER, KV fallback) + the shared rateLimitMiddleware factory
│   └── locale.ts         # Reads ?locale=, calls LocalizationService.ensureLocaleLoaded once, sets c.var.locale
├── telemetry/            # POST /v1/telemetry: router (bare 204), allowlist schema, Origin gate
├── lib/
│   ├── api-error.ts      # ApiError class + ErrorCode enum
│   ├── bounded-body.ts   # Size-capped body reads for the two POST routes
│   ├── response.ts       # successResponse / paginatedResponse / buildPagination (errors go through ApiError)
│   ├── services.ts       # Module-scope DyeService singleton + calculateDistance (→ ColorService.getDistanceForMethod)
│   ├── dye-serializer.ts # Dye → API response shape (with optional localizedName / distance)
│   ├── harmony.ts        # Wheel summary / wheel position / harmony slot serializers (deviance → distance)
│   └── validation.ts     # parseHex, parseLocale, parseMatchingMethod, parseColorWheel, parseHarmonyType, parseDyeFilters, resolveIdType, etc.
├── universalis/          # Market-board proxy absorbed from apps/universalis-proxy (router, cache-service, cached-fetch, coalescer, rate-limiter selector)
└── chara/                # .chara equipment resolution: router (POST /resolve, GET /icon/:id), xivapi client (UA, version/schema pin, 503→UpstreamUnavailableError), resolver (pure rules: slot column × ModelMain, family named by the lowest eligible row_id with an acquisition line else the lowest, off-hand via main ModelSub), cache (per-key Cache API, own store), regional-names (+ data/item-names.{ko,zh}.json from scripts/build-item-names.mjs), acquisition (+ data/acquisition.en.json from scripts/build-acquisition.ts); both tables load lazily through `loadRegionalNames()` / `loadAcquisition()` (OPT-002) — see Chara resolver loading below
scripts/build-item-names.mjs  # Regenerates the ko/zh tables after a patch (pinned local ffxiv-datamining Git blobs or immutable GitHub raw + Teamcraft JSON), plus data/item-names.ja.json from global ja Item.csv — BUILD-TIME ONLY: discord-worker's JP font subset and item-name-coverage gate read it, nothing in this worker imports it (ja stays XIVAPI's at request time); named languages rewrite only their tables/meta; verify actual Discord font coverage after the refresh and re-cut only if required coverage changes
scripts/build-acquisition.ts  # Regenerates the GPOSERS acquisition table after a patch (Teamcraft at a pinned commit + XIVAPI); run from the repo root: pnpm exec tsx apps/api-worker/scripts/build-acquisition.ts — review the printed relic and random-container lists, commit the output
docs/                     # VitePress site → developers.xivdyetools.app (built by `pnpm build:docs`, shipped as Workers Static Assets)
├── .vitepress/config.ts      # nav / sidebar (counts from the endpoint registry) / force-dark / two-color Shiki theme / search `_render`
├── .vitepress/search-index.ts # expands each <EndpointCard> into Markdown at INDEX time so local search sees params + fields
├── .vitepress/env.d.ts       # `*.vue` shim for tsconfig.docs.json (excluded from knip's project)
├── .vitepress/theme/         # Layout.vue (bar slots, `/` → search), custom.css (tokens + chrome restyle), components/
│   ├── lib/endpoints.ts      # THE endpoint registry: sidebar counts, live index rows + their preview queries, section sheet
│   ├── lib/shiki-theme.ts    # xdtShikiTheme: the two-color code theme config.ts hands to Shiki, so Markdown fences match the card's JSON view
│   ├── lib/fields.ts         # Dye Object field table as data (folds under the card)
│   ├── lib/live.ts           # fetch/strip/JSON-line helpers shared by the card and the index
│   └── components/           # EndpointCard (the console card — its params form IS the parameter table),
│                             # EndpointIndex (+LiveStrip), DocsHome, BaseUrl, SectionSheet (mobile), JsonView, Glyph (@xivdyetools/svg)
├── public/fonts/             # Space Grotesk / Onest / Fragment Mono woff2, copied from web-app/public/fonts
├── public/icons/             # The docs' own app icon, "6B · Socketed". docs-icon.svg is the SOURCE (→ apple-touch 180);
│                             # favicon.svg + favicon-16/32 are the board-free small variant DERIVED from it by
│                             # apps/web-app/scripts/generate-api-docs-icons.mjs — never hand-edit favicon.svg, re-run the script
└── public/mark.svg           # The flat six-stripe mark the bar's `logo` uses (< 20 px: flat mark, never the can)
```

Acquisition maintenance captures a canonical game/schema pair and checks every response, including search cursors. `--pinned` reads both pins from metadata; legacy metadata requires an explicit `--schema` and byte-identical acquisition/facewear output for its first enrollment. `--cache-dir`, `--offline`, `--out-dir` and `--check-unchanged` support reproducibility checks without altering source tables. All upstream review reads finish before output adoption. See [the maintainer guide](../../docs/maintainer/acquisition-generation.md); this tooling does not change runtime request behavior.

### API Endpoints (16 under `/v1` — 14 `GET`, 2 `POST` — plus health + the Universalis proxy)

All `GET` `/v1` routes except `/v1/chara/icon/:iconId` cache `Cache-Control: public, max-age=3600, s-maxage=86400`.

| Method | Path | Purpose |
|---|---|---|
| GET | `/` | Health/info JSON (name, version, status, docs URL) |
| GET | `/health` | `{ status: 'ok', timestamp }` |
| GET | `/v1/dyes` | List all dyes — filtering (category, metallic/pastel/dark/cosmic/ishgardian, consolidationType, price, vendor/craft/expensive), sorting (name/brightness/saturation/hue/cost), pagination (page/perPage, max 200) |
| GET | `/v1/dyes/search?q=` | Name search (English or localized via `?locale=`) |
| GET | `/v1/dyes/categories` | List categories with dye counts |
| GET | `/v1/dyes/batch?ids=` | Multi-ID lookup, max 50, mixed types via `idType=auto\|item\|stain` |
| GET | `/v1/dyes/consolidation-groups` | Patch 7.5 consolidation metadata (groups A/B/C + unconsolidated) |
| GET | `/v1/dyes/stain/:stainId` | Explicit stainID lookup (positive integer; 404 if unassigned) |
| GET | `/v1/dyes/:id` | Auto-detect ID type by range: `1–254` stainID, `≥5729` itemID, `255–5728` invalid, `<0` legacy Facewear → 404 (see below); consolidated market IDs 52254–52256 → explanatory 404 |
| GET | `/v1/match/closest?hex=` | Single closest dye (methods: `ciede2000` default, `oklab`, `cie76`, `redmean`, `rgb`, `distinguish`; retired `hyab`/`oklch-weighted` accepted → normalized to `ciede2000`, `euclidean` → `rgb`; `kL`/`kC`/`kH` ignored) |
| GET | `/v1/match/within-distance?hex=&maxDistance=` | All dyes within a distance threshold in the method's unit (`maxDistance` ≥ 0.01, `limit` 1–125 default 20, applied after excludes/filters) |
| GET | `/v1/wheels` | The five color wheels (core `COLOR_WHEEL_IDS`, display order) as `{ id, tag, name, isDefault }`; `name` localized |
| GET | `/v1/wheels/:id` | One wheel's `ringStops` (`?stops=` 3–360, default 72) + `dyes[]` with each dye's `wheelHue`; unknown id → 400 `INVALID_COLOR_WHEEL` |
| GET | `/v1/harmony/types` | The ten harmony types (`HARMONY_OFFSETS` rows, kebab-case wire ids) with `offsets` + localized `name` |
| GET | `/v1/harmony?dye=\|hex=&type=&wheel=&method=&strict=&companions=&preventDuplicates=` | core's `generateHarmonySlots` over the filtered database; base dye always excluded; `distanceUnit` = method when strict or on `oklch-lightness`, otherwise `degrees`; slot `dye`/`distance` are `null` when no candidate survives the filters. Unknown `wheel` → 400 `INVALID_COLOR_WHEEL` (refused, never mapped to rgb), unknown `type` → 400 `INVALID_HARMONY_TYPE` |
| POST | `/v1/chara/resolve` | `.chara` equipment-model resolution (web-app Glamour Reader / facewear menus and bot /glamour) — body `{ gear: [{ slot, set?, base, variant }], glasses? }`; per slot: the family's named item (lowest eligible row_id with an acquisition line, else the lowest; the lowest row is always `itemId` or in `alternates`), names ×6 (ko/zh from build-time tables), `iconId`, `familySize` + `alternates`, `viaMainHand` off-hand rule; `null` = no Item row. One XIVAPI search max, per-key Cache API (~7 d, `chara-resolve` store, partitioned by upstream base/game/schema/shape; concurrent misses coalesce within an isolate); `503 UPSTREAM_UNAVAILABLE` while XIVAPI re-indexes after a patch. `src/chara/` |
| GET | `/v1/chara/icon/:iconId` | Item PNG proxy; optional canonical game-version query, version/base-partitioned binary cache. Unversioned browser TTL 300 s; explicit version TTL 30 d immutable |
| POST | `/v1/telemetry` | **Internal, undocumented, may change** — web-app opt-in usage telemetry → Analytics Engine (`ANALYTICS` binding, `xivdyetools_web_analytics` / `_dev`). `text/plain` JSON batch ≤ 25 events / 16 KB; allowlist schema in `src/telemetry/schema.ts` drops anything unknown; `204` always once parsed (bare, no envelope — the client is `sendBeacon`), `400`/`413` (enveloped) only for non-JSON / oversized. **Sender gate (FINDING-014, `src/telemetry/origin.ts`), both checks before the body is read:** only `Origin: https://xivdyetools.app` (→ `env` `production`) and `https://beta.xivdyetools.app` (→ `beta`) are written — plus `http://localhost[:port]` / `http://127.0.0.1[:port]` when `ENVIRONMENT !== 'production'`, the one case where the body's `env` still counts; `blob9` is therefore **derived from the Origin**, not the body. `Sec-GPC: 1` is dropped outright (no write, no telemetry log line). An unaccepted batch answers the same bare `204` with no write — never a 4xx (the beacon cannot read the response) — and the Origin value is never logged. Own per-IP bucket `TELEMETRY_RATE_LIMITER` (240 / 60 s), not the `/v1/*` API bucket, and it **fails closed**: a limiter backend error 429s the beacon. Fixed blob layout documented in `docs/operations/ANALYTICS_QUERIES.md`. Spec: `docs/superpowers/specs/2026-08-29-web-analytics-design.md` |
| GET | `/universalis/aggregated/:dc/:itemIds` | Universalis proxy — cached 300 s + 120 s SWR (hits advertise remaining freshness only), coalesced, per-IP cache-miss limiter on the native `UNIVERSALIS_RATE_LIMITER` binding (`RATE_LIMIT_REQUESTS`/`RATE_LIMIT_WINDOW_SECONDS`: 30/60 prod, 60/60 dev; our own workers get `UNIVERSALIS_SERVICE_RATE_LIMITER` at 20x); raw Universalis body, no envelope |
| GET | `/universalis/data-centers`, `/universalis/worlds` | Universalis proxy — cached 24 h + 6 h SWR |
| GET | `/api/v2/*` | Same router as `/universalis/*` — compatibility mount for `proxy.xivdyetools.app` and the discord-worker service binding |

Route registration in `routes/dyes.ts` is order-sensitive: static paths (`/search`, `/categories`, `/batch`, `/consolidation-groups`, `/stain/:stainId`) MUST be registered before `/:id` to avoid Hono matching conflicts.

### Environment Bindings (wrangler.toml)

| Binding | Type | Purpose |
|---|---|---|
| `RATE_LIMIT` | KV Namespace | Sliding-window rate limit counters, fallback only (used where a rate-limiting binding is absent) — key prefixes `api:ip:`, `api:svc:`, `telemetry:ip:`, `universalis:ip:`, `universalis:svc:`, `chara:ip:`, `chara:svc:` |
| `ASSETS` | Static Assets (`[env.production.assets]` only) | `docs/.vitepress/dist`, `run_worker_first = true`, `not_found_handling = "404-page"` — served when the request host is `developers.xivdyetools.app` |
| `ENVIRONMENT` | Var | `development` or `production` (gates the HSTS header and whether `err.message` is echoed on unknown errors — a stack is never returned, FINDING-025) |
| `API_VERSION` | Var | Currently `v1`; surfaced in response `meta.apiVersion` and `X-API-Version` |
| `UNIVERSALIS_API_BASE` | Var | `https://universalis.app/api/v2` — upstream for the proxy |
| `RATE_LIMIT_REQUESTS` / `RATE_LIMIT_WINDOW_SECONDS` | Var | Proxy's per-IP cache-miss budget = the `UNIVERSALIS_RATE_LIMITER` limit (service-binding key: 20x on `UNIVERSALIS_SERVICE_RATE_LIMITER`) — `30`/`60` in production, `60`/`60` in dev |
| `XIVAPI_BASE` / `XIVAPI_VERSION` / `XIVAPI_SCHEMA` | Var | Upstream base plus game/schema selectors. One canonical context is discovered by a bounded Item/1 metadata request (10 min memo, 60 s failure retry, 3 s timeout, 32 KiB cap). Fully canonical pins skip discovery. Keep the last complete context after failed refresh; bootstrap failure bypasses shared caching. Rows are partitioned by base, canonical game/schema and row shape. |
| `ANALYTICS` | Analytics Engine dataset | `xivdyetools_web_analytics` (prod) / `xivdyetools_web_analytics_dev` (top-level dev); absent → the route accepts and discards |
| `SERVICE_RATE_LIMITER` | Rate Limiting binding | Our own workers on `/v1/*` (discord-worker's `/glamour` resolve over the service binding), 1300 / 60 s on ONE key — a binding request carries no `CF-Connecting-IP`, so they all share it; 20x a public IP's, BUG-048's rule (`namespace_id` 1005 prod / 1006 dev); absent → KV `RATE_LIMIT` under `api:svc:` |
| `UNIVERSALIS_RATE_LIMITER` | Rate Limiting binding | Universalis proxy cache-miss budget per client IP, limit = `RATE_LIMIT_REQUESTS` (30 / 60 s prod, 60 dev; `namespace_id` 1007 prod / 1008 dev); absent → KV `RATE_LIMIT` under `universalis:ip:` |
| `UNIVERSALIS_SERVICE_RATE_LIMITER` | Rate Limiting binding | Universalis proxy service-binding key, 20x (600 / 60 s prod, 1200 dev; `namespace_id` 1009 prod / 1010 dev); absent → KV `RATE_LIMIT` under `universalis:svc:` |
| `CHARA_RATE_LIMITER` | Rate Limiting binding | Dedicated Chara data-operation soft budget: 30 / 60 s production, 60 development; namespace 1061 / 1062. KV fallback prefix `chara:ip:`; cache hits and existing Item/Glasses waiters free |
| `CHARA_SERVICE_RATE_LIMITER` | Rate Limiting binding | Separate service key: 600 / 60 s production, 1200 development (20×); namespace 1063 / 1064. KV prefix `chara:svc:` |
| `TELEMETRY_RATE_LIMITER` | Rate Limiting binding | `POST /v1/telemetry` bucket, 240 / 60 s per IP (`namespace_id` 1003 prod / 1004 dev); absent → KV `RATE_LIMIT` under `telemetry:ip:`. Unlike the API bucket this one fails **closed** (`failOpen: false` + `onError: 'fail-closed'`, FINDING-014) — a backend error answers 429 rather than admitting the batch |

Routes (production env only): `data.xivdyetools.app`, `proxy.xivdyetools.app`, `developers.xivdyetools.app` (all custom domains; the retired `proxy.xivdyetools.projectgalatine.com` was removed in the dashboard on 2026-10-05, and `tests/wrangler-config.test.ts` pins the list so a deploy cannot re-attach it). The top-level config retains the local development name `xivdyetools-api-worker-dev`; that deployed worker was deleted on 2026-10-26, and a bare deploy would recreate it. Dev runs on port `8790`. Compatibility date `2024-12-01`. **No `nodejs_compat`** — the worker uses zero Node.js APIs (per ARCH-001 comment in `wrangler.toml`).

### Required Secrets / Optional Secrets

None. The worker is fully public and stateless — no Discord secrets, no JWT keys, no D1.

## Key Patterns

### Response Envelope

Every success response uses `{ success: true, data, meta }`; paginated responses add `pagination`. Every error uses `{ success: false, error: ErrorCode, message, details?, meta }`. `meta` always carries `requestId` + `apiVersion`, and `locale` when ≠ `en`. See `lib/response.ts`.

Two deliberate exceptions: the Universalis proxy mounts (`/universalis/*`, `/api/v2/*`) return raw upstream shapes, and the internal `POST /v1/telemetry` answers a bare `204` with no body — its caller is `navigator.sendBeacon`, which cannot read a response. Its `400` / `413` errors still use the envelope.

### ApiError Flow

Validation helpers (`parseHex`, `parseEnumParam`, `parseIntParam`, etc.) accept only a plain decimal spelling for numbers — `^-?\d+$` for integers (also a safe integer) and `^-?\d+(\.\d+)?$` for floats; `1e2`, `2abc`, `50.9` for an integer, ` 7`, `+5`, `0x10`, `1.`, `.5` answer `400 VALIDATION_ERROR` instead of being truncated (BUG-038; leading zeros such as `007` are still accepted). Helpers and route handlers `throw new ApiError(code, message, statusCode, details)`. The global `app.onError` in `index.ts` catches it and emits the structured envelope. Unknown errors map to `INTERNAL_ERROR` with `500`; in `development` the error message is included — the stack never is (FINDING-025).

### Dye ID Auto-Detection

`resolveIdType(id)` in `lib/validation.ts` partitions the integer space into disjoint ranges:

- `1 ≤ id ≤ 254` → stainID (the full Stain-sheet byte range, so future dyes resolve without an API change; only 125 are assigned today)
- `id ≥ 5729` → itemID (game item database)
- `255 ≤ id ≤ 5728` → `invalid` (the gap)
- `id < 0` → `facewear` — retained **only to emit a helpful 404**

Use `lookupDyeByResolvedId()` to dispatch to the correct `DyeService` method.

**The negative range is a tombstone, not a lookup.** Schema v2 (2026-07-31) moved Facewear colors out of the dye database entirely, so this API no longer serves them as dyes. `routes/dyes.ts` resolves a negative ID through `getFacewearColorByLegacyItemID()` purely to name what the caller *used* to get: the 404 body carries the color's name, its new slug `id`, and its hex, so an old client gets a migration pointer instead of a bare miss. `/v1/dyes/consolidation-groups` still filters `category !== 'Facewear'` from its `unconsolidated` list as a belt-and-braces guard. Don't "fix" these by reviving negative-ID lookups.

### Locale Middleware (OPT-001)

`localeMiddleware` runs once per request on `/v1/*`, parses `?locale=`, calls `await LocalizationService.ensureLocaleLoaded(locale)` (registers the locale data **without** mutating the singleton's current locale — the old per-request `setLocale` raced across concurrent requests, BUG-006), and stashes the typed code at `c.var.locale`. Handlers read `c.get('locale')`, pass it explicitly to `localizedNameFor()`, and gate on `locale !== 'en'` to skip the `getDyeName()` call entirely when English (the canonical name is already on `Dye.name`).

### Rate Limiting

Composes the shared `rateLimitMiddleware` factory from `@xivdyetools/worker-kit`. `selectApiRateLimiter(env)` picks the backend: the native `API_RATE_LIMITER` binding through `CloudflareRateLimiter` when bound (key prefix `api:ip:`, effective limit 65 = 60 + 5 burst, fail-open), and `KVRateLimiter` over the `RATE_LIMIT` namespace otherwise. There is deliberately no module-scope backend singleton (BUG-004: `KVRateLimiter` construction is cheap and only stores the binding reference); the middleware factory memoizes whatever the selector returns **per isolate** (BUG-061), so a stateful backend survives across requests.

With the native binding, `X-RateLimit-Limit` reads `65` and `X-RateLimit-Remaining` is synthetic — `limit - 1` while allowed, `0` when denied — because the Workers Rate Limiting API exposes no live count. Counters are per-colo, not global.

`POST /v1/telemetry` uses `TELEMETRY_RATE_LIMITER` (240 / 60 s) and, unlike the API bucket, fails **closed** (FINDING-014). It is registered **once**, on `/v1/telemetry/*`: Hono's `/*` pattern also matches the bare path, so a second exact-path registration charged every beacon twice (BUG-037), while the subtree registration keeps `/v1/telemetry/x` limited (api-worker-05). The Universalis service-binding multiplier (`SERVICE_BINDING_BUDGET_MULTIPLIER`, 20) lives in `src/universalis/config/service-budget.ts` and `tests/wrangler-config.test.ts` imports it, so a change to it or to the `UNIVERSALIS_SERVICE_RATE_LIMITER` limit fails a test (BUG-039).

### Chara upstream-operation budget (A-API)

The additional Chara limiter counts one unit for an owned Item search batch, a Glasses fetch, or an icon fetch/revalidation. Cold Item + Glasses work costs two; cached rows/empty/null results and existing row/Glasses waiters cost zero. A waiter whose owner's admission is denied is never given that denial: it claims the work again, joining a live owner or owning the handed-off keys as one new batch under its own admission (one unit). Icons retain independent fetches. Metadata Item/1 discovery is bounded/memoized and outside this budget. Public keys group IPv6 by /64; service requests retain the fixed shared key.

Production thresholds are 30 public / 600 service per 60 seconds (development 60 / 1200). These are approximate per-location soft limits. Runtime backend failures preserve fail-open public-read behavior; malformed configured bindings are configuration errors, and explicit denial stops the operation. A 429 always reflects the denied request's own admission: an owner's denial stays with that owner, and only upstream failures are shared with waiters. Each denied request formats its own 429 metadata and retry/budget headers with no-store. Generic admission still applies on cache hits.

### Service Singleton

`DyeService` is instantiated once per Worker isolate at module scope (`lib/services.ts`). The k-d tree (~1–2ms build for the 125 dyes) is reused across all requests handled by the isolate. `calculateDistance()` delegates to core's single dispatch `ColorService.getDistanceForMethod(hex1, hex2, method)` because `findClosestDye`/`findDyesWithinDistance` return `Dye[]` without distances — match handlers recompute distance for the response.

### Matching Methods

`parseMatchingMethod()` in `lib/validation.ts` accepts the 5.0 vocabulary `VALID_MATCHING_METHODS` = `ciede2000` (default via core's `DEFAULT_MATCHING_METHOD`) | `oklab` | `cie76` | `redmean` | `rgb` | `distinguish`. Retired v4 values are looked up in core's `LEGACY_MATCHING_METHOD_MAP` first (`hyab` → `ciede2000`, `oklch-weighted` → `ciede2000`, `euclidean` → `rgb`) so old clients keep working; anything else is `INVALID_MATCHING_METHOD`. The `kL`/`kC`/`kH` query params are no longer read.

### Chara Resolver Loading and Cache Namespace (`src/chara/`)

- **Lazy tables (OPT-002).** `acquisition.ts` and `regional-names.ts` import their JSON through a memoized `import()` (`loadAcquisition()`, `loadRegionalNames()`), not at module scope, so every other route (`/health` included) skips the roughly 1 s of table evaluation on a cold isolate. The accessors (`acquisitionFor`, `regionalNames`) stay synchronous and **throw if called before the load**; `POST /v1/chara/resolve` starts both loads at the top of the handler (overlapping the cache read and the upstream search) and awaits them right before the resolver, which therefore stays pure. The cost moves to the first resolve in each isolate. A test that calls the accessors directly must await the loader first.
- **Snapshot context.** Each resolve captures one canonical base/game/schema identity through `XivapiClient.resolveContext()` before cache access and passes it explicitly to Item and Glasses requests. A small Item/1 probe replaces game-only discovery (10 min success TTL, 60 s failure retry, 3 s timeout, 32 KiB body cap); a complete canonical pin needs no probe. Discovery is registered with the request's waitUntil. Failed refresh keeps the last complete pair, while a first failure permits uncached requests and never creates alias-keyed entries. Successful data responses must match the captured identity; mismatches are unavailable, never persisted. Row shape 6 excludes old unsanitized Item/Glasses entries. Row staleness behavior is unchanged.

- **Icon transport.** Asset URLs receive the same canonical game key as the icon cache identity. Explicit keys must match the configured canonical game pin or captured current discovered key. A game pin alone needs no schema discovery; otherwise bounded metadata discovery supplies the authoritative game key. The separate `chara-icons` named cache stores validated bounded PNG bytes and internal metadata, independent of request hostname. Browser headers are constructed by the route, which owns its cache writes through waitUntil. Internal PNG freshness is seven days with 30-day retention. Stale retained bodies revalidate synchronously with If-None-Match; a conditional 304 reuses validated bytes, and only successful validated refreshes advance timestamps. Other redirects/unsolicited 304s stay refused. Failed refresh returns the existing error without extending storage freshness. Old unversioned default-cache entries are ignored; previously delivered browser immutable entries expire naturally.

- **Pending lookups.** CharaLookupLoader reserves row-family/Glasses keys synchronously under the complete context and row shape. Owners batch their new keys and retain their own bounded I/O through waitUntil; other invocations receive cloned decoded values. The combined row/Glasses registry holds at most 256 pending keys; overflow fetches normally and exact-entry cleanup prevents an old owner deleting a replacement. Errors/truncated results are not persisted. Joined requests report X-Cache MISS; completed entries are not a second cache, and the asynchronous cache-write gap can still produce a miss. Cache API storage is per data center; coalescing is per isolate. Run `pnpm run test:chara-runtime` after dependency builds for the hermetic request-ownership checks.

### Universalis Proxy (`src/universalis/`)

Moved verbatim from `apps/universalis-proxy`. Mounted twice in `index.ts` — `/universalis` (canonical) and `/api/v2` (compat) — deliberately **outside** `/v1/*` so it gets neither the `/v1` rate limiter nor the locale middleware (it has its own, below), and its responses are **not** enveloped (core `APIService` and discord-worker's budget pipeline parse raw Universalis shapes). Cache keys are built from a **fixed synthetic origin** (`https://cache.internal`), not the request's — OPT-004: they used to embed the request origin, so one Universalis answer was stored three times over (`data.xivdyetools.app`, the legacy `proxy.…` domains, and `https://internal` for the service binding), and the coalescer's origin-free key meant a cross-origin waiter took the winner's data without populating its own namespace. `caches.open(...)` is what namespaces the store.

**Rate limit (FINDING-011, 0.16.1):** only cache **misses** are charged (`cachedFetch`'s `onMiss` hook, FINDING-025), through two native Workers Rate Limiting bindings — `UNIVERSALIS_RATE_LIMITER` per client IP (limit = `RATE_LIMIT_REQUESTS`, period = `RATE_LIMIT_WINDOW_SECONDS`, 30 / 60 s in production) and `UNIVERSALIS_SERVICE_RATE_LIMITER` for the one service-binding key (BUG-048: a request with no `CF-Connecting-IP` is one of our workers; 20x the limit, 600 / 60 s). The backend is chosen **per request** in `src/universalis/services/rate-limiter.ts` (`selectProxyRateLimiter`: binding when bound, else `KVRateLimiter` on `RATE_LIMIT` under `universalis:ip:` / `universalis:svc:`), built at the top of the handler and never inside `onMiss`, so a misnamed binding surfaces as a 500 rather than an unlimited proxy. Fail-open. Counters are per colo; successful responses carry no `X-RateLimit-*` headers, and the 429 reports `X-RateLimit-Remaining: 0`. Do not reuse `API_RATE_LIMITER` / `SERVICE_RATE_LIMITER` here — with a single tier the limiter ignores `maxRequests` and would silently change the budget. `tests/wrangler-config.test.ts` pins both limits to `RATE_LIMIT_REQUESTS` per environment.

## Dependencies

| Package | Purpose |
|---|---|
| `hono` | HTTP framework + CORS middleware |
| `@xivdyetools/core` | DyeService, dyeDatabase, ColorService, LocalizationService, DEFAULT_MATCHING_METHOD, LEGACY_MATCHING_METHOD_MAP, getFacewearColorByLegacyItemID |
| `@xivdyetools/types` | `Dye` interface |
| `@xivdyetools/logger` | Structured logger (wired up by `worker-kit`'s `loggerMiddleware`) — arrives **transitively** through `worker-kit`; not in this app's `package.json` |
| `@xivdyetools/worker-kit/rate-limiter` | `CloudflareRateLimiter`, `KVRateLimiter`, `getClientIp` |
| `@xivdyetools/worker-kit` | Shared `requestIdMiddleware`, `loggerMiddleware`, `rateLimitMiddleware` factory |
| `@xivdyetools/test-utils` (dev) | KV mock (`createMockKV`) and `createMockDye` for vitest |
| `vitepress` + `vue` (dev) | The developer docs site in `docs/` |
| `@xivdyetools/svg` (dev) | The tool / chrome glyphs the docs site renders (`docs/.vitepress/theme/components/Glyph.vue`) — the docs only, never the worker |

## Related Projects

**Dependencies (internal):** `@xivdyetools/core`, `@xivdyetools/types`, `@xivdyetools/worker-kit` (incl. `/rate-limiter`); `@xivdyetools/logger` arrives transitively through `worker-kit`.

**Service Bindings:** `api-worker` calls no other worker. It is the **target** of discord-worker's `UNIVERSALIS_PROXY` service binding (`service = "xivdyetools-api-worker"`, serving `/budget` through `/api/v2/aggregated/...` and `/glamour` through `/v1/chara/resolve`); everyone else reaches it over HTTPS at `data.xivdyetools.app` (web-app's market-board calls use `data.xivdyetools.app/universalis`).

**Documentation:** `docs/` (in this app) is the VitePress site documenting this worker's public API surface — built by `pnpm run build:docs` and served as Workers Static Assets on developers.xivdyetools.app (absorbed from apps/api-docs). Hub copies live at `docs/projects/api-worker/` and `docs/user-guides/public-api.md` in the monorepo — keep them consistent.

The site is on the **API Docs Directions 1d** design (confirmed 2026-09-04; `notes/api-docs-handoff.md` in the design project is the build-side companion). Rules that are not stylistic preferences: every endpoint is one `<EndpointCard>` and **its params form is the parameter table** — do not add a Markdown `### Parameters` table beside it; the Dye Object is `lib/fields.ts` data, not Markdown (`tests/docs-fields-parity.test.ts` pins it to `serializeDye()`'s keys and order — add a serializer field and the test tells you to document it); a new endpoint is a row in `lib/endpoints.ts` (that is where the sidebar counts, the live index and the mobile sheet read from) plus a `## METHOD /path` heading whose slug matches the row's `link`; live strips print the API's error text verbatim, never a stand-in, and a sample on the home page is labeled a sample. **The Universalis proxy is deliberately undocumented on the public site** (decided 2026-09-04 — third parties gained only our edge cache while spending the shared upstream 429 budget); the routes stay for our own clients, so do not re-add a reference page for them. Dark is the only theme drawn (`appearance: 'force-dark'`). Overriding the default theme: its rules are *scoped* (`[data-v-…]`), so an unscoped override of equal shape loses — add `!important` or specificity; `vitepress preview` caches the asset list at startup, so restart it after every rebuild; the mobile section sheet replaces the hamburger, nav screen and the local nav's sidebar opener, but the local nav's "On this page" dropdown stays (it is the only outline below 1280 px).

## Deployment Checklist

1. `pnpm lint && pnpm type-check && pnpm test` — must be green.
2. Bump `version` in `package.json` if behavior changed (the current number lives in `package.json` and `docs/versions.md` — not here).
3. **Merging API Worker changes to `main` triggers production deployment**, including changes to `.github/workflows/deploy-api-worker.yml` itself. The workflow builds workspace dependencies, runs type checks and tests, then runs `build:docs` once to populate `docs/.vitepress/dist`. It deploys with `--env production` and smoke-tests the API and docs hosts. Use `pnpm dev` for local testing. The deployed dev worker was retired.
4. Deploying by hand: `pnpm build:docs && pnpm deploy:production` (the assets directory must exist or the production deploy fails). See `docs/operations/DEPLOY_ENVIRONMENTS.md`.
5. If any new endpoints/parameters were added, update the endpoint's `<EndpointCard>` in `docs/reference/dyes.md` (or `matching.md` / `chara.md` / `harmony.md`) **and** its row in `docs/.vitepress/theme/lib/endpoints.ts` — the docs site is the public contract, and the registry is what the live index, sidebar counts and section sheet render. Internal routes (`/v1/telemetry`) and the Universalis proxy stay off the docs site on purpose; record them in this file's route table instead.
6. Verify `X-RateLimit-*` headers appear on a `/v1/*` response and `X-Request-Id` is unique per call.
