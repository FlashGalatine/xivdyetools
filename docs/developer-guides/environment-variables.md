# Environment Variables

**Single source of truth for all XIV Dye Tools environment configuration**

---

## Overview

Environment variables are configured differently based on the project type:

| Project Type | Configuration Method |
|--------------|---------------------|
| Web App | `.env` files, `import.meta.env` |
| Cloudflare Workers | `wrangler.toml` (vars) + `wrangler secret put` (secrets) |
| stoat-worker (Node.js) | `process.env` / `.env` |
| Shared packages | None (environment-agnostic) |

---

## xivdyetools-web-app

### Build-time Variables (.env)

```bash
# .env.local (create this file, not committed)
VITE_OAUTH_WORKER_URL=http://localhost:8788        # oauth worker (default: https://auth.xivdyetools.app)
VITE_PRESETS_API_URL=http://localhost:8787         # presets-api (default: https://api.xivdyetools.app)
VITE_UNIVERSALIS_PROXY_URL=http://localhost:8790   # optional; production uses https://data.xivdyetools.app/universalis
VITE_API_WORKER_URL=http://localhost:8790          # api-worker origin for /v1/chara/* and POST /v1/telemetry
```

`VITE_API_WORKER_URL` is resolved by `src/services/api-worker-origin.ts`: the env value wins
(trailing slash stripped), otherwise `https://data.xivdyetools.app` in a production build and
`http://localhost:8790` in dev. Those four `VITE_*` names, plus Vite's own `DEV` / `PROD`, are
the **only** `import.meta.env` keys the app reads.

`VITE_APP_ENV=beta` at build time produces the beta build (`beta.xivdyetools.app` branding, `noindex`); `scripts/check-beta-build.js` asserts it.

### Production Values (compiled-in defaults)

```bash
VITE_OAUTH_WORKER_URL=https://auth.xivdyetools.app
VITE_PRESETS_API_URL=https://api.xivdyetools.app
VITE_API_WORKER_URL=https://data.xivdyetools.app
# Universalis: https://data.xivdyetools.app/universalis (api-worker's absorbed proxy routes)
```

---

## xivdyetools-discord-worker

### wrangler.toml Variables

All four are declared **explicitly in both blocks** — `vars` are not inheritable, so a named environment that omits one simply does not have it.

```toml
# top-level = the BETA bot; [env.production.vars] repeats all four
[vars]
ENVIRONMENT = "development"          # "development" (beta) | "production" (live bot)
DISCORD_CLIENT_ID = "..."            # the environment's own Discord application
PRESETS_API_URL = "https://api.xivdyetools.app"
ANNOUNCEMENT_CHANNEL_ID = "..."      # release-announcement channel (differs per environment)
```

`ENVIRONMENT` gates two behaviors. The first is `validateEnv` (`src/utils/env-validation.ts`) — `/stats`'s System Health embed also prints it (`handlers/commands/stats.ts`), but only as a label. When it reads `production` the six `RL_*` rate-limit bindings become **required**, and `src/index.ts` refuses every request with `500 {"error":"Service misconfigured"}` — `/health` included — while any of them is unbound, the same as for a missing `DISCORD_TOKEN` (FINDING-013, `docs/audits/2026-08-29-security`). Losing a tier is otherwise silent: worker-kit routes the orphaned commands to the next larger tier, and Workers Logs are off on this script. On the beta worker (`development`) they stay optional and the limiter falls back to KV. The second gate is the webhook length check in `src/index.ts`: while `ENVIRONMENT` reads `production`, `/webhooks/preset-submission` answers `503 "Webhook misconfigured"` if `INTERNAL_WEBHOOK_SECRET` is shorter than 32 characters. It is deliberately outside `validateEnv`, which records the short secret as a non-fatal error, so only preset notifications wait and every other request is served.

### Registration-time variable (`register-commands`, not a worker variable)

| Variable | Description |
|----------|-------------|
| `SWATCH_FULL_COLOR` | `1` publishes the beta-only `/swatch color:` option (and makes `file` optional). Read by `scripts/register-commands.ts` only; the worker never reads it (its handler gates on `ENVIRONMENT !== 'production'`). The beta workflow sets it; production registration must not. **Guild-only:** the script exits with an error, without calling Discord, if it is set with no `DISCORD_GUILD_ID` (it loads `.env` through dotenv). Unset, the published payload is the production schema. `color:` stays beta-only until the feature leaves beta (planned with the Evercold expansion, 2027-02-23). |

### Secrets (set via `wrangler secret put`)

| Secret | Required | Description |
|--------|----------|-------------|
| `DISCORD_TOKEN` | ✅ Yes | Bot token for API calls |
| `DISCORD_PUBLIC_KEY` | ✅ Yes | Ed25519 public key for verification |
| `BOT_API_SECRET` | No | Shared secret for presets API |
| `BOT_SIGNING_SECRET` | No | HMAC-SHA256 key for signing bot→presets-api requests — min. 32 characters |
| `INTERNAL_WEBHOOK_SECRET` | No | Webhook authentication — min. 32 characters in production (the webhook answers 503 below that) |
| `GITHUB_WEBHOOK_SECRET` | No | HMAC-SHA256 key verifying the `/webhooks/github` release-announcement webhook |
| `STATS_AUTHORIZED_USERS` | No | Comma-separated user IDs |
| `MODERATOR_IDS` | No | Comma-separated moderator user IDs |
| `MODERATION_CHANNEL_ID` | No | Channel for pending presets / preview images |
| `SUBMISSION_LOG_CHANNEL_ID` | No | Channel for all submissions |
| `MODERATION_BOT_TOKEN` | No | Moderation bot token — Discord routes button clicks to the posting application |

(`ANNOUNCEMENT_CHANNEL_ID` is a **var**, not a secret — see the `[vars]` block above.)

Bindings: `KV`, `ANALYTICS`, the six `[[ratelimits]]` tiers `RL_5`/`RL_10`/`RL_15`/`RL_20`/`RL_30`/`RL_70` (**required in production** — see `ENVIRONMENT` above), and service bindings `PRESETS_API` → `xivdyetools-presets-api`, `UNIVERSALIS_PROXY` → `xivdyetools-api-worker`, `IMAGE_WORKER` → `xivdyetools-image-worker`. The top-level `wrangler.toml` block is the beta bot (`xivdyetools-discord-worker-dev`); production lives under `[env.production]`.

### Setting Secrets

```bash
cd apps/discord-worker

# `--env production` is load-bearing: a bare `wrangler secret put` writes to the top-level
# block, which here is the beta bot (xivdyetools-discord-worker-dev).

# Required
wrangler secret put DISCORD_TOKEN --env production
wrangler secret put DISCORD_PUBLIC_KEY --env production

# Optional
wrangler secret put BOT_API_SECRET --env production
wrangler secret put MODERATOR_IDS --env production
```

### Local Development (.dev.vars)

```bash
# .dev.vars (not committed)
DISCORD_TOKEN=your-bot-token
DISCORD_PUBLIC_KEY=your-public-key
BOT_API_SECRET=local-secret
UNIVERSALIS_PROXY_URL=http://localhost:8790   # only for local dev — the UNIVERSALIS_PROXY service binding supersedes it
```

---

## xivdyetools-oauth-worker (`apps/oauth`)

### wrangler.toml Variables

```toml
[vars]
ENVIRONMENT = "production"        # "development" | "production"
DISCORD_CLIENT_ID = "your-client-id"
XIVAUTH_CLIENT_ID = "phx-..."     # XIVAuth application id (the second provider)
FRONTEND_URL = "https://xivdyetools.app"
WORKER_URL = "https://auth.xivdyetools.app"
JWT_EXPIRY = "3600"               # Seconds (default: 1 hour)
IDENTITY_SPLIT_ENABLED = "false"   # Both environments; separate verified activation required
```

The redirect / CORS allowlist also carries `https://beta.xivdyetools.app`. Note `oauth`'s
top-level block **is** production (bare `wrangler deploy` = production); `[env.development]`
is the only non-production env — `[env.preview]` was deleted by FINDING-029 (2026-08-21
security audit), and `ENVIRONMENT` must read `development` or `production`, with anything
other than `development` getting the production gates.

Bindings: `DB` (D1 `xivdyetools-users`), `TOKEN_BLACKLIST` (KV — the revoked-jti list, shared
with presets-api), and the `RL_AUTH_10` / `RL_AUTH_20` / `RL_AUTH_30` rate-limit bindings.

The initial private identity-provider release declares no outbound `BAN_CONTINUITY` binding.
Add that named service binding only after the presets target and all enforcement consumers
are deployed and verified. Development explicitly uses `routes = []` and `workers_dev = false`.
See [identity rollout and migration order](../architecture/identity-moderation.md).

### Secrets

| Secret | Required | Description |
|--------|----------|-------------|
| `DISCORD_CLIENT_SECRET` | ✅ Yes | Discord OAuth client secret |
| `JWT_SECRET` | ✅ Yes | HMAC key for JWT signing (min 32 bytes) |
| `XIVAUTH_CLIENT_SECRET` | No | XIVAuth confidential-client secret (PKCE-only flows can omit it) |

### Setting Secrets

```bash
cd apps/oauth

# No `--env` flag here, on purpose: oauth has no [env.production] — its top-level block IS
# production (`--env development` targets xivdyetools-oauth-dev).
wrangler secret put DISCORD_CLIENT_SECRET
wrangler secret put JWT_SECRET
wrangler secret put XIVAUTH_CLIENT_SECRET    # Optional: only for confidential client mode
```

### Generating JWT Secret

```bash
# Generate secure random key
openssl rand -hex 32
```

### Local Development (.dev.vars)

```bash
DISCORD_CLIENT_SECRET=your-client-secret
JWT_SECRET=development-jwt-secret-min-32-chars
```

---

## xivdyetools-presets-api

### wrangler.toml Variables

```toml
[env.production]
vars = { ENVIRONMENT = "production", API_VERSION = "v1", CORS_ORIGIN = "https://xivdyetools.app", ADDITIONAL_CORS_ORIGINS = "https://xiv-colorexplorer.pages.dev,https://beta.xivdyetools.app", JWT_ISSUER = "https://auth.xivdyetools.app" }
```

Bindings: `DB` (D1), `DISCORD_WORKER` (service → `xivdyetools-discord-worker`, notifications), `IMAGE_WORKER` (service → `xivdyetools-image-worker`, `POST /thumbnail`), `THUMBNAILS` (R2 bucket `xivdyetools-presets-preview-thumbnails`, served at `shots.xivdyetools.app`), `TOKEN_BLACKLIST` (KV — the oauth worker's jti blacklist, shared so revoked tokens are rejected here too; FINDING-002). `JWT_ISSUER` pins the accepted `iss` claim (FINDING-015). `CACHE_PURGE_ZONE_ID` (production var, `ec1fb94c…` — the `xivdyetools.app` zone id behind `shots.xivdyetools.app`) is the purge target for FINDING-018; it is config, not a secret, and pairs with the `CACHE_PURGE_API_TOKEN` secret below. Top-level block = `xivdyetools-presets-api-dev`; production under `[env.production]`.

### Secrets

| Secret | Required | Description |
|--------|----------|-------------|
| `BOT_API_SECRET` | ✅ Yes | Shared with Discord worker |
| `JWT_SECRET` | ✅ Yes (production) | Shared with OAuth worker (min 32 characters). Without it the web/JWT auth path is skipped entirely — every JWT-authenticated request is 401 |
| `MODERATOR_IDS` | ✅ Yes | Comma-separated user IDs |
| `BOT_SIGNING_SECRET` | ✅ Yes (production) | HMAC signing key for bot request verification |
| `GOOGLE_MODERATION_ENABLED` | No | Both release configurations select Google for human review priority with exact `"true"`. Apply [migrations 0018 and 0019](../../apps/presets-api/README.md#activation-checklist) before deploying either environment |
| `GOOGLE_MODERATION_API_KEY` | No | Separate API-restricted key for Cloud Natural Language. Google mode holds every submission and moderated text edit for a human, including when the key is missing. Combined scores at or above 0.10 receive priority |
| `PERSPECTIVE_API_KEY` | No | Google Perspective API for ML moderation when the Google flag is off. **⚠️ Service shuts down 2026-12-31** — delete the secret before then; with it set and the API gone, every preset submission fails closed into the moderator queue (FINDING-005). See `DEPRECATIONS.md` |
| `CACHE_PURGE_API_TOKEN` | No | API token scoped to *Zone → Cache Purge* on the `xivdyetools.app` zone — enables single-file edge purge of deleted/replaced preview images (FINDING-018); pairs with the `CACHE_PURGE_ZONE_ID` **var** (see above). Without it the 1-day `s-maxage` is the bound. Set on production 2026-08-21 |
| `INTERNAL_WEBHOOK_SECRET` | ✅ Yes (production) | Shared secret for the `DISCORD_WORKER` service-binding notification call — min. 32 characters in production (a shorter one only logs a warning here; discord-worker answers 503 on the webhook) |

While `ENVIRONMENT` reads `production`, `validateEnv` refuses every request — `/health` included — with `500 "Service misconfigured"` for as long as any "✅ Yes (production)" secret above is missing (`src/utils/env-validation.ts`, `src/index.ts`).

### Setting Secrets

```bash
cd apps/presets-api

# `--env production` is load-bearing: a bare `wrangler secret put` writes to the top-level
# block, which here is xivdyetools-presets-api-dev — production never sees the value.
wrangler secret put BOT_API_SECRET --env production
wrangler secret put BOT_SIGNING_SECRET --env production       # Required in production
wrangler secret put JWT_SECRET --env production               # Required in production
wrangler secret put MODERATOR_IDS --env production
wrangler versions secret put GOOGLE_MODERATION_API_KEY --env production  # Stage only, see activation checklist
wrangler secret put INTERNAL_WEBHOOK_SECRET --env production  # Required in production
wrangler secret put CACHE_PURGE_API_TOKEN --env production  # Optional — preview-image edge purge (FINDING-018); CACHE_PURGE_ZONE_ID is a wrangler.toml var, not a secret
```

### Local Development (.dev.vars)

```bash
BOT_API_SECRET=local-api-secret
JWT_SECRET=development-jwt-secret-min-32-chars
MODERATOR_IDS=123456789,987654321
```

---

## xivdyetools-api-worker

> The standalone `xivdyetools-universalis-proxy` worker was **merged into `api-worker` on
> 2026-07-31**; its behavior lives on behind the `/universalis` and `/api/v2` compatibility
> routes, and the `api-docs` VitePress site became this worker's static assets. Anywhere older
> notes say `cd xivdyetools-universalis-proxy` or `cd xivdyetools-api-docs`, use
> `apps/api-worker`.

### wrangler.toml Variables

```toml
# PRODUCTION values — in wrangler.toml they are the inline `vars = { … }` table under [env.production].
# The top-level [vars] block is the routeless dev worker and differs where noted.
ENVIRONMENT = "production"                              # "development" in the top-level block
API_VERSION = "v1"
UNIVERSALIS_API_BASE = "https://universalis.app/api/v2" # upstream for the proxy routes
RATE_LIMIT_REQUESTS = "30"                              # per-IP cache-miss limit, /universalis aggregated ("60" in the dev block); = UNIVERSALIS_RATE_LIMITER limit
RATE_LIMIT_WINDOW_SECONDS = "60"
XIVAPI_BASE = "https://v2.xivapi.com"
XIVAPI_VERSION = "latest"
```

**Cache TTLs are code constants, not vars.** The proxy's per-endpoint TTL and
stale-while-revalidate windows live in `apps/api-worker/src/universalis/config/cache.ts`
(`aggregated` 300 s / 120 s SWR; `data-centers` and `worlds` 86 400 s / 21 600 s SWR). There is
no `PRICE_TTL`, `STATIC_TTL`, `MAX_ITEMS` or `MAX_RESPONSE_SIZE` variable.

### `/v1/chara/*` variables

The `.chara` equipment-resolution routes serve Glamour Reader, facewear links and bot
`/glamour` enrichment through server-side XIVAPI v2 calls — no secrets, plain vars in both
`wrangler.toml` environments:

```toml
XIVAPI_BASE = "https://v2.xivapi.com"   # upstream origin
XIVAPI_VERSION = "latest"               # game-version selector; resolved together with schema.
# Canonical pair discovered from a bounded Item/1 metadata request, memoized
# for 10 min (retry after 60 s on failure), with a 3 s timeout and 32 KiB cap.
# Last complete context survives failed refresh; bootstrap failure bypasses
# shared data caching. Fully canonical game/schema pins skip discovery.
# XIVAPI_SCHEMA = "exdschema@2:rev:<sha>"  # optional schema pin (field renames land unannounced)
```

The per-key row cache uses the Cache API store `chara-resolve`. The dedicated
`CHARA_RATE_LIMITER` / `CHARA_SERVICE_RATE_LIMITER` bindings budget upstream data operations,
with KV counter fallback when absent. They are separate from generic admission. Korean/
Chinese names are build-time JSON, normalized on runtime lookup; the builder records
pinned-commit/exact-byte provenance. The controlled 2026-10-29 refresh records per-language
source provenance, adds 65 Korean names and strips two direction marks while preserving
Chinese/Japanese table bytes; legacy shared metadata remains historical. An explicit icon game key must match the configured canonical pin or captured
current discovered key; an asset pin alone does not need schema discovery.

### Bindings

`api-worker` binds **one** KV namespace, `RATE_LIMIT`, for fallback API, telemetry,
Universalis and Chara rate counters (see the table below). The absorbed Universalis proxy caches
in the **Cache API** — the second, KV-backed cache layer it once had was removed to stay clear
of the free tier's KV write limits — so there is nothing to create with
`wrangler kv namespace create` beyond `RATE_LIMIT`, which already exists in both environments.

| Binding | Kind | Notes |
|---------|------|-------|
| `RATE_LIMIT` | KV | Fallback counters for API, telemetry, Universalis and Chara scopes, each with isolated prefixes |
| `API_RATE_LIMITER` | Rate limit | 65 / 60 s per IP on `/v1/*` |
| `TELEMETRY_RATE_LIMITER` | Rate limit | 240 / 60 s per IP on `POST /v1/telemetry` |
| `SERVICE_RATE_LIMITER` | Rate limit | 1300 / 60 s on one key for our own workers on `/v1/*` (service binding, no client IP) |
| `UNIVERSALIS_RATE_LIMITER` | Rate limit | 30 / 60 s production (60 development), cache misses on the absorbed market proxy |
| `UNIVERSALIS_SERVICE_RATE_LIMITER` | Rate limit | 600 / 60 s production (1200 development), separate shared proxy service key |
| `CHARA_RATE_LIMITER` | Rate limit | 30 / 60 s production (60 development) per public client for actual Chara upstream operations; cached data and existing row/Glasses waiters consume no additional unit; a waiter whose owner is denied joins a live owner, which costs nothing, or owns the handed-off keys under its own admission (one unit) |
| `CHARA_SERVICE_RATE_LIMITER` | Rate limit | Separate 20× service budget: 600 / 60 s production, 1200 development |
| `ANALYTICS` | Analytics Engine | `xivdyetools_web_analytics` (`_dev` on the dev worker); absent → telemetry is accepted and discarded |
| `ASSETS` | Static assets | **Production only** — the VitePress developer docs on `developers.xivdyetools.app`; run `pnpm build:docs` before deploying |

`api-worker` has no secrets.

---

## xivdyetools-og-worker

### wrangler.toml Variables

```toml
[vars]
APP_BASE_URL = "https://xivdyetools.app"          # beta worker: https://beta.xivdyetools.app
OG_IMAGE_BASE_URL = "https://og.xivdyetools.app/og"  # beta: https://og-beta.xivdyetools.app/og
```

Both are required (`Env` in `apps/og-worker/src/types.ts` declares them non-optional). The only
binding is `ANALYTICS` (Analytics Engine, `xivdyetools_og_analytics` / `…_beta`). **No secrets.**

Note the top-level block is the *routed* beta worker on `beta.xivdyetools.app`, so a bare
`wrangler deploy` is live — see [DEPLOY_ENVIRONMENTS](../operations/DEPLOY_ENVIRONMENTS.md).

---

## xivdyetools-moderation-worker

### wrangler.toml Variables

```toml
[vars]
ENVIRONMENT = "development"                       # "development" (dev worker) | "production"
DISCORD_CLIENT_ID = "1453806659708129374"         # its own Discord application, not the main bot's
PRESETS_API_URL = "https://api.xivdyetools.app"
```

All three are declared in **both** blocks — `vars` are not inheritable. As on discord-worker,
`validateEnv` requires the rate-limit bindings only when `ENVIRONMENT` reads `production`.

### Secrets (set via `wrangler secret put`)

| Secret | Required | Description |
|--------|----------|-------------|
| `DISCORD_TOKEN` | ✅ Yes | Moderation bot token |
| `DISCORD_PUBLIC_KEY` | ✅ Yes | Ed25519 public key for interaction verification |
| `MODERATOR_IDS` | ✅ Yes | Comma-separated moderator Discord user IDs (validated as snowflakes) |
| `MODERATION_CHANNEL_ID` | ✅ Yes | Channel the `/preset` moderation commands are restricted to |
| `BOT_API_SECRET` | No | Shared secret for presets-api |
| `BOT_SIGNING_SECRET` | No | HMAC signing key for v2 bot request verification — min. 32 characters |
| `SUBMISSION_LOG_CHANNEL_ID` | No | Channel for all submissions |

`validateEnv` (`src/utils/env-validation.ts`) treats the four ✅ rows plus `DISCORD_CLIENT_ID`
and `PRESETS_API_URL` as hard requirements, and also fails when the `KV`, `DB` or `PRESETS_API`
bindings are missing.

Bindings: `PRESETS_API` (service → `xivdyetools-presets-api`), `DB` (D1 — the *same*
`xivdyetools-presets` database presets-api owns), `KV`, and the `RL_COMMAND` / `RL_AUTOCOMPLETE`
rate-limit bindings.

---

## xivdyetools-image-worker

**No variables, no secrets** — `Env` is `Record<string, never>` (an explicit empty binding
contract: no `wrangler.toml` block sets a `[vars]` in either environment, so there is nothing for
the type to carry) — and no bindings at all. The worker is reachable only through its callers' `IMAGE_WORKER`
service bindings, so there is nothing to configure. See
[IMAGE_WORKER_SPLIT](../operations/IMAGE_WORKER_SPLIT.md).

---

## xivdyetools-stoat-worker

Node.js, not a Worker — configuration comes from `process.env` (`apps/stoat-worker/src/config.ts`).

| Variable | Required | Description |
|----------|----------|-------------|
| `BOT_TOKEN` | ✅ Yes | Revolt bot token — `loadConfig()` throws without it |
| `STATS_AUTHORIZED_USERS` | No | Comma-separated Stoat ULIDs allowed to view stats (validated at startup) |
| `UPSTASH_REDIS_REST_URL` | No | Upstash rate-limit backend; falls back to memory when unset |
| `UPSTASH_REDIS_REST_TOKEN` | No | Paired with the URL above |

The bot is **parked** and has no deploy workflow.

---

## Rate-limit bindings (FINDING-003, 2026-08-21 audit)

Per-client abuse limiting uses the native **Workers Rate Limiting binding** (`[[ratelimits]]`, GA 2025-09) via `CloudflareRateLimiter` from `@xivdyetools/worker-kit/rate-limiter`. Bindings need no resource creation — they deploy with the worker. Each binding carries ONE fixed `{ limit, period }`, so workers with several limits bind one tier per distinct limit. `namespace_id` must be unique per account; the allocation is:

| Worker | Binding | limit / period | namespace_id (prod / dev) | Fallback when absent |
|--------|---------|----------------|---------------------------|----------------------|
| api-worker | `API_RATE_LIMITER` | 65 / 60 s (60 + 5 burst per IP on `/v1/*`, except `/v1/telemetry`) | 1001 / 1002 | KV `RATE_LIMIT` |
| api-worker | `TELEMETRY_RATE_LIMITER` | 240 / 60 s per IP on `POST /v1/telemetry` — its own bucket, so web-app beacons behind a shared NAT address never 429 `/v1/chara/*` | 1003 / 1004 | KV `RATE_LIMIT` (`telemetry:ip:` prefix) |
| api-worker | `SERVICE_RATE_LIMITER` | 1300 / 60 s on ONE key: our own workers on `/v1/*` (discord-worker's `/glamour` resolve) carry no client IP, so they share it — 20x a public IP's, BUG-048's rule | 1005 / 1006 | KV `RATE_LIMIT` (`api:svc:` prefix) |
| api-worker | `UNIVERSALIS_RATE_LIMITER` | 30 / 60 s per IP (dev 60) = `RATE_LIMIT_REQUESTS` / `RATE_LIMIT_WINDOW_SECONDS`, charged on cache misses only, on `/universalis/aggregated` and `/api/v2/aggregated` (FINDING-011) | 1007 / 1008 | KV `RATE_LIMIT` (`universalis:ip:` prefix) |
| api-worker | `UNIVERSALIS_SERVICE_RATE_LIMITER` | 600 / 60 s (dev 1200) = 20x `RATE_LIMIT_REQUESTS` on ONE key: discord-worker's `/budget` over the service binding carries no client IP (BUG-048) | 1009 / 1010 | KV `RATE_LIMIT` (`universalis:svc:` prefix) |
| api-worker | `CHARA_RATE_LIMITER` | 30 / 60 s production (dev 60), actual owned search/Glasses/icon operations; IPv6 /64 keys | 1061 / 1062 | KV `RATE_LIMIT` (`chara:ip:` prefix) |
| api-worker | `CHARA_SERVICE_RATE_LIMITER` | 600 / 60 s production (dev 1200), separate fixed service key, 20× public allowance | 1063 / 1064 | KV `RATE_LIMIT` (`chara:svc:` prefix) |
| presets-api | `RL_PUBLIC` | 100 / 60 s per IP on `/api/*` | 1011 / 1012 | per-isolate memory |
| oauth | `RL_AUTH_10` / `RL_AUTH_20` / `RL_AUTH_30` | 10 / 20 / 30 per 60 s per IP+path (`OAUTH_LIMITS`) | 1021-1023 (top-level = prod), 1024-1026 (development) — the preview tier (1027-1029) went with the deleted `[env.preview]` block (FINDING-029) | KV `TOKEN_BLACKLIST` (`rl:` prefix), then memory |
| moderation-worker | `RL_COMMAND` / `RL_AUTOCOMPLETE` | 25 / 70 per 60 s per Discord user | 1031-1032 / 1033-1034 | KV `KV` |
| discord-worker | `RL_5` / `RL_10` / `RL_15` / `RL_20` / `RL_30` / `RL_70` | 5 / 10 / 15 / 20 / 30 / 70 per 60 s per Discord user + command — one tier per distinct effective limit in `DISCORD_COMMAND_LIMITS` (FINDING-007) | 1041-1046 (production), 1051-1056 (top-level beta) | KV `KV` — logs a one-time warning when no tier is bound |

Why: KV allows one write per second per key and the read-modify-write counter swallows the resulting 429s, so a single fast client never reaches a 60 s threshold (FINDING-003). KV/memory remain only as fallbacks for environments without the binding.

A-API opts the API, telemetry, Universalis and Chara client extractors into worker-kit
1.6.0's IPv6 /64 normalization; dotted/mapped IPv4 and the no-client-IP service classification
are preserved. Chara thresholds are approximate per Cloudflare location. Runtime backend
failures retain the public-read fail-open policy; malformed configured bindings fail
configuration validation, and explicit denial returns a request-local 429 with retry/budget
headers and `no-store`. Metadata discovery remains bounded/memoized outside the data budget.
The 1061–1064 allocation was checked against all 14 deployed workers on 2026-10-27 using
GET-only inventory/settings calls; source configuration does not deploy or reserve live state.

## Shared Secrets

These secrets must match across services:

| Secret | Services | Purpose |
|--------|----------|---------|
| `JWT_SECRET` | oauth, presets-api | JWT signing (oauth) and verification (presets-api) |
| `BOT_API_SECRET` | discord-worker, moderation-worker, presets-api | Bot-to-API auth |
| `BOT_SIGNING_SECRET` | discord-worker, moderation-worker, presets-api | HMAC key for the v2 bot request signature |
| `MODERATOR_IDS` | discord-worker, moderation-worker, presets-api | Moderator access |
| `INTERNAL_WEBHOOK_SECRET` | presets-api, discord-worker | Authenticates the `DISCORD_WORKER` service-binding notification call |

**Important:** Use the same value for these secrets in all services!

---

## Environment-Specific Configuration

### Development

```bash
# Typical local development setup
ENVIRONMENT=development
FRONTEND_URL=http://localhost:5173
WORKER_URL=http://localhost:8788
CORS_ORIGIN=http://localhost:5173
```

### Production

```bash
ENVIRONMENT=production
FRONTEND_URL=https://xivdyetools.app
WORKER_URL=https://auth.xivdyetools.app
CORS_ORIGIN=https://xivdyetools.app
```

---

## Cloudflare Bindings

In addition to environment variables, Workers use Cloudflare bindings:

### KV Namespaces

```toml
[[kv_namespaces]]
binding = "KV"
id = "your-kv-namespace-id"
```

### D1 Databases

```toml
[[d1_databases]]
binding = "DB"
database_name = "xivdyetools-presets"
database_id = "your-database-id"
```

### Service Bindings

```toml
[[services]]
binding = "PRESETS_API"
service = "xivdyetools-presets-api"
```

(No `[[services]]` block in this repo sets `environment` — each named env declares its own
bindings.)

### Analytics Engine

```toml
[[analytics_engine_datasets]]
binding = "ANALYTICS"
dataset = "xivdyetools_bot_analytics"   # og-worker: xivdyetools_og_analytics,
                                        # api-worker: xivdyetools_web_analytics
```

---

## Security Best Practices

1. **Never commit secrets** - Use `.dev.vars` (gitignored) for local dev
2. **Rotate secrets periodically** - Especially JWT_SECRET
3. **Use different secrets per environment** - Don't share dev/prod secrets
4. **Minimum JWT_SECRET length** - At least 32 characters (256 bits)
5. **Limit MODERATOR_IDS** - Only trusted users

---

## Related Documentation

- [Local Setup](local-setup.md) - Development environment
- [Deployment](deployment.md) - Deployment procedures
- [Troubleshooting](troubleshooting.md) - Common issues

## Prepared identity-consumer flags

| Unit | Variable | Prepared value and behavior |
|---|---|---|
| presets-api | `OAUTH_SESSION_CHECK_ENABLED` | `false` in both environments; exact `true` requires valid `OAUTH_IDENTITY.validateSession` and checks web sessions before authority |
| moderation-worker | `LINKED_BAN_CONFIRMATION_ENABLED` | `true` in production since 1.9.2, `false` on the dev worker; while `false`, all ban/unban/selection/button/modal paths refuse privately |

Unset stays inactive; malformed values are configuration errors. `OAUTH_IDENTITY` is a private
named service binding, not a secret or public endpoint. Enable consumers only after additive
presets migration, deployed OAuth provider and all privacy disclosures are verified. Verify
active consumers before a separate OAuth split activation, including its mandatory bounded
RPC/cleanup correction before any outbound continuity binding is added. See
[the staged identity contract](../architecture/identity-moderation.md).
