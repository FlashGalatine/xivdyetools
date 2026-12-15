# xivdyetools-presets-api

> Community presets REST API for XIV Dye Tools — a Cloudflare Worker on Hono backed by D1, serving preset submission, browsing, voting, and moderation.

Deployed at [api.xivdyetools.app](https://api.xivdyetools.app).

## Endpoints

All routes are mounted under `/api/v1`.

### Presets — `/api/v1/presets`

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/` | List approved presets — filtering, sorting, pages 1–10,000 |
| `POST` | `/batch` | Signed bot-only approved lookup, 1–50 IDs; unique request order and separate missing IDs |
| `GET` | `/featured` | Curated featured presets |
| `GET` | `/mine` | The authenticated user's own presets (any status) |
| `GET` | `/mine/suggestions` | Up to 25 of the caller’s presets across all statuses. Use `q` for a literal substring of the name. Each result contains `id`, `name` and `status`. |
| `GET` | `/rate-limit` | Remaining submissions today for the caller |
| `PATCH` | `/refresh-author` | Re-sync the caller's denormalized author name |
| `GET` | `/:id` | Single preset by ID |
| `POST` | `/` | Submit a new preset — `dyes` are **stainIDs, 3–6 per preset**; optional `secondary_categories` (≤ 2) and `example_link` (allowlisted page URL) |
| `PATCH` | `/:id` | Edit a preset you own (may change the primary category too) |
| `DELETE` | `/:id` | Delete a preset you own |
| `POST` | `/:id/preview-image` | Upload a preview picture (raw bytes → image-worker WebP → R2; shown only once a moderator approves) |
| `DELETE` | `/:id/preview-image` | Remove your preview picture |

For `sort=name`, all clients share English alphabetical order at base sensitivity. Case and accent variants such as `Eclair` and `éclair` tie. Preset IDs break ties in ascending order before pagination.

### Votes — `/api/v1/votes`

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/:presetId` | Cast or toggle a vote |
| `DELETE` | `/:presetId` | Remove your vote |
| `GET` | `/:presetId/check` | Whether the caller has voted |

### Categories — `/api/v1/categories`

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/` | List preset categories with counts (8: jobs, grand-companies, seasons, events, aesthetics, appearance, zones, raids-trials — `community` was retired; a preset counts toward its primary and secondary categories) |
| `GET` | `/:id` | One category with its count |

### Moderation — `/api/v1/moderation`

Moderator-gated. Backs the `moderation-worker` bot and the web app's moderation view.

| Method | Path | Description |
|--------|------|-------------|
| `PATCH` | `/:presetId/status` | Approve / reject / flag / unflag a preset |
| `PATCH` | `/:presetId/revert` | Revert a problematic edit to `previous_values` |
| `PATCH` | `/:presetId/preview-image` | Approve or strip a submitted preview image |
| `GET` | `/:presetId/history` | Moderation audit trail for a preset |
| `GET` | `/stats` | Moderation queue statistics |
| `GET` | `/pending` | Pending queue |
| `GET` | `/failed-notifications` | Notification deliveries that failed |
| `PATCH` | `/failed-notifications/:id/resolve` | Mark a failed notification resolved |

### Utility

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/` | Service info JSON |
| `GET` | `/health` | Health probe |

## Authentication

Two callers, two mechanisms:

- **Users** present a JWT issued by [`apps/oauth`](../../apps/oauth/), verified with `@xivdyetools/auth`'s HS256-only `verifyJWT`.
- **Bots** (`discord-worker`, `moderation-worker`) reach this Worker over a **Service Binding** and authenticate with an HMAC-SHA256 request signature that binds the request itself — method, path, body, timestamp, nonce and user — verified by `verifyBotSignatureV2` and sent as `X-Request-Signature-V2`. This is the **only** accepted signature since 2.2.0 (FINDING-015): the v1 scheme, which signed just `timestamp:userId:userName` and therefore bound nothing about the request, is no longer accepted here, no longer sent by either bot, and its verifier was removed from `@xivdyetools/auth` in 2.0.0.

## Prepared private identity services

The named `BanContinuity` entrypoint supports immutable particular-ban handoffs; it is not an
HTTP endpoint. Ban middleware, rekey, approval and Revert enforce both legacy IDs and that
ban's memberships. These memberships never grant account ownership.

`OAUTH_SESSION_CHECK_ENABLED` remains false in both environments. After a separately verified
activation, web JWT requests also need a current OAuth revision/provider check before authority.
Apply additive migration `0016_ban_identity_continuity.sql` before the dependent deployment,
then verify provider, disclosures and consumers before later OAuth splitting. See
[the staged contract](../../docs/architecture/identity-moderation.md).

## Notifications

When a preset is submitted, this Worker calls back into `discord-worker` over the `DISCORD_WORKER` Service Binding to post an embed in the moderation channel. Delivery failures are recorded and surfaced through `/api/v1/moderation/failed-notifications` rather than silently dropped.

Both bindings select the private `PresetNotifications` entrypoint, using the existing Fetch
request and bearer protocol. Deploy the Discord provider with public compatibility retained
before deploying this configuration; verify submission, edit and preview notifications before
separately enabling its binding-only gate. The default and production bindings retain their
existing production service target. Before rolling this consumer back to the default binding,
restore and verify public compatibility; retain the named provider export until no consumer uses it.

## Quotas and metadata rollout

Submission attempts reserve one of ten daily slots atomically before moderation. Attempts remain
counted once moderation starts, even when creation fails. Known duplicate-to-vote conversions stay
free. Preview decode/processing failures remain counted; cheap validation and proven storage or
database failures refund, while unconfirmed database outcomes retain the slot and return 503.
The other daily reservation kinds retain their existing fail-open backend policy.

`PRESET_METADATA_MODERATION_ENABLED` remains explicitly `false` in both environments. Only exact
`true` extends local filtering, changed-field quota accounting and new snapshots to tags/example links.
Derived link text is the decoded path only; hostnames, credentials, queries and fragments are
excluded and supplied links are never fetched. Keep the flag off until Discord and moderation
consumer production deployments are verified; use a later activation-only PR. Recorded link
targets remain validated/restored after disabling the flag. Missing legacy targets preserve the
current link while disabled and clear it when enabled, with truthful privileged review views.

## Google moderation budget

The development and production release configurations both select Google with
`GOOGLE_MODERATION_ENABLED="true"`. The currently deployed settings are separate.
Coordinate the production release with the [activation checklist](#activation-checklist).
Without a Google key, this mode queues submissions for a moderator without contacting
either service. Both Worker environments point at the same remote database. Use local D1
and synthetic presets for development tests.

**Human review is required at every score.** Apply the daily review limit before
scoring a notifying edit. Edits that remain flagged skip scoring because they
stay outside the text queue. The local filter runs first. A local match
gets high priority and makes no external request. Otherwise the API sends the effective
name, one space and the effective description together. Tags and link paths can still be
checked locally under the separate metadata flag. Google receives neither field.
If any Toxic, Derogatory, Insult or Profanity confidence reaches **0.10**, the pending
preset receives high priority. A lower score means normal priority. The threshold comes
from the [six-language comparison](../../docs/research/2026-12-14-perspective-replacement/GOOGLE_REVIEW.md).

The pending queue lists high-priority text first, then the remaining text and image
reviews. Each group is oldest first, with preset ID breaking ties. Only an internal bit
is stored. A changed text verdict replaces that bit in the same write. A moderator's
decision or revert clears it. An approved preset with a held edit leaves the gallery
and keeps its revert snapshot. The existing moderator-only channel receives a pending
notification even when the score was below 0.10.

The API reserves one unit per started 100 Unicode code points in the final document,
including spaces, before sending a single [moderation-only request](https://docs.cloud.google.com/natural-language/docs/reference/rest/v1/documents/annotateText).
It uses the [Google pricing rules](https://cloud.google.com/products/natural-language/pricing).
The [D1 transaction](https://developers.cloudflare.com/d1/worker-api/d1-database/#batch)
counts concurrent callers together. Timeouts, errors and failed preset writes keep
their reservations. There are no retries or redirects.

| Reserved units | Behavior |
| --- | --- |
| Below 40,000 | Admit a request if its full cost fits. |
| 40,000–44,999 | Report a warning. Continue to admit requests that fit. |
| 45,000 | Hold affected submissions and edits for manual review until capacity returns. |

Moderators can inspect `google_moderation` on `GET /api/v1/moderation/stats` when enabled.
The warning appears there and in the request logger on crossing 40,000. There is no
automatic email or Discord budget alert. A missing ledger, uncertain write, missing key,
unsupported language or unusable verdict leaves the text in the normal review queue.
These cases never fall back to Perspective.

The shared D1 table holds second-level timestamps and counters only. Capacity returns
gradually after 32 days plus the five-second dispatch deadline and boundary second.
Each reservation attempt prunes up to 64 expired rows. Preserve the ledger across
deployments and key changes. After a database restore, pause Google scoring until
usage is reconciled or the full window has passed.

### Activation checklist

1. **Before deploying either Worker environment**, apply [migration 0018](migrations/0018_google_moderation_usage.sql)
   and then [migration 0019](migrations/0019_preset_review_priority.sql) once to the shared
   presets database. The queue uses `review_priority` even with Google disabled. Verify
   existing rows default to zero. New installations use [schema.sql](schema.sql) alone.
2. Verify the [billing account's remaining allowance](https://cloud.google.com/skus?currency=USD&filter=4A52-08FD-AF8B).
   The guard covers only requests through this database. Standalone pilots, other projects,
   separate databases and unauthorized key use are outside its control.
3. Verify the moderator queue, review capacity and failed notification recovery with
   synthetic inputs. Complete privacy review and coordinate all six languages of the
   notices before sending real submissions to Google.
4. Use a separate [API-restricted key](https://docs.cloud.google.com/docs/authentication/api-keys-best-practices)
   limited to Cloud Natural Language as the `GOOGLE_MODERATION_API_KEY` Worker secret.
   Enable the flag only for the intended environment. Verify the moderator statistics
   and queue behavior. To pause Google calls while retaining full manual review,
   leave the flag on and remove the Google key. Turning the flag off with a Perspective
   key still configured restores the legacy automatic approval path.

**Release checks.** Staging a secret with [Wrangler versions secret put](https://developers.cloudflare.com/workers/configuration/secrets/)
creates an undeployed version based on the last upload. That version can still contain
the old code. Do not deploy it as the replacement. Verify the approved release version
contains the Google implementation, the enabled flag and the secret binding by name.
Retire the Perspective secret in the same release window as the notices. Check both
the deployed version and traffic allocation before closing the release.

Use a synthetic name and description that do not trigger the local filter. Verify
`pending`, a matching unit increase in `GET /api/v1/moderation/stats`, a private
moderator notification and no automatic publication. Inspect the full
`GET /api/v1/moderation/pending` queue when Discord's first ten results are insufficient.
Check failed notifications separately. Resolving a failure marks it handled without
resending the original post. Never test through a remote development instance as if
its database and notifications were isolated.

## Development

```bash
# From the monorepo root
pnpm install
pnpm --filter xivdyetools-presets-api run dev            # wrangler dev
pnpm --filter xivdyetools-presets-api run test
pnpm --filter xivdyetools-presets-api run type-check
pnpm --filter xivdyetools-presets-api run lint
```

### Database

```bash
pnpm --filter xivdyetools-presets-api run db:migrate:local    # Apply schema.sql to the local D1
pnpm --filter xivdyetools-presets-api run db:migrate          # Apply schema.sql to the REMOTE D1
pnpm --filter xivdyetools-presets-api run db:migrate:indexes  # Apply index migrations
pnpm --filter xivdyetools-presets-api run db:seed             # PRINTS the curated-preset seed SQL to stdout
```

> ⚠️ `db:seed` **applies nothing** — `scripts/migrate-presets.ts` reads the curated library from `@xivdyetools/core` and emits SQL. Redirect it to a file and apply that file with `wrangler d1 execute` if you want the rows.

> ⚠️ `db:migrate` runs against the **remote production** database (`--remote`) and is `CREATE TABLE IF NOT EXISTS` only — it cannot alter a live schema. Files under `migrations/` (`0002` … `0013`: previous_values, banned_users, dye_signature, failed_notifications, partial dye-signature index + drop `rate_limits`, drop `community` category, `example_link`, preview images, `secondary_categories`, `submission_events`, the `text_edit` kind, and `moderation_log`'s nullable `preset_id` + `target_discord_id`) plus the separately-named `002_add_composite_indexes.sql` are applied by hand with `wrangler d1 execute xivdyetools-presets --remote --file=./migrations/<name>.sql`; The one-off 5.0 stainid rewrite ran 2026-08-28 and its generator (`scripts/migrate-dyes-to-stainids.ts`) has since been removed — recover it from git history if a comparable one-off is ever needed. Use `db:migrate:local` for development.

## Deployment

```bash
pnpm --filter xivdyetools-presets-api run deploy              # DEV worker (xivdyetools-presets-api-dev)
pnpm --filter xivdyetools-presets-api run deploy:production   # Production (api.xivdyetools.app)
```

> ⚠️ A bare `wrangler deploy` targets the **dev** worker here. Production always needs `--env production`. See [`docs/operations/DEPLOY_ENVIRONMENTS.md`](../../docs/operations/DEPLOY_ENVIRONMENTS.md).

Note that the dev worker binds the **same** `xivdyetools-presets` D1 database as production. A dev deploy is not a data sandbox — treat writes accordingly.

## Environment Bindings

| Binding | Type | Purpose |
|---------|------|---------|
| `DB` | D1 (`xivdyetools-presets`) | Presets, votes, categories, moderation log |
| `DISCORD_WORKER` | Service Binding → `xivdyetools-discord-worker` | Submission notifications |
| `IMAGE_WORKER` | Service Binding → `xivdyetools-image-worker` | `POST /thumbnail` — crops/encodes uploaded preview images to WebP |
| `THUMBNAILS` | R2 (`xivdyetools-presets-preview-thumbnails`) | Moderated preset preview images |
| `TOKEN_BLACKLIST` | KV (the oauth worker's namespace) | Revoked JWT `jti`s, plus the 120 s `botnonce:` replay cache |
| `RL_PUBLIC` | Workers Rate Limiting (`[[ratelimits]]`, 100 / 60 s) | Backs both the per-IP and the per-user limiter |
| `ENVIRONMENT` | Var | `development` or `production` |
| `API_VERSION` | Var | Currently `v1` |
| `CORS_ORIGIN` / `ADDITIONAL_CORS_ORIGINS` | Var | Allowlisted browser origins |
| `JWT_ISSUER` | Var | Pinned `iss` claim; must be `https://…` in production |
| `CACHE_PURGE_ZONE_ID` | Var (production) | Zone behind `shots.xivdyetools.app`; pairs with `CACHE_PURGE_API_TOKEN` |

`TOKEN_BLACKLIST` and `RL_PUBLIC` are **production-required** — `validateEnv` refuses to serve
without them, because each degrades silently rather than loudly when absent (FINDING-013).

### Required Secrets

```bash
wrangler secret put BOT_API_SECRET           # Bearer token accepted from bot callers (all environments)
wrangler secret put MODERATOR_IDS            # CSV of Discord IDs with moderator rights (all environments)
wrangler secret put BOT_SIGNING_SECRET       # HMAC key for bot request signatures (production)
wrangler secret put JWT_SECRET               # Must match the oauth worker's signing secret (production)
wrangler secret put INTERNAL_WEBHOOK_SECRET  # Bearer for discord-worker's /webhooks/preset-submission (production)
```

`INTERNAL_WEBHOOK_SECRET` is required in production alongside the `DISCORD_WORKER` binding: without
either, `notifyDiscordBot` logs and returns, so every flagged submission, resubmission and preview
upload stops reaching the moderation channel with no error and no dead-letter row (FINDING-013).

`JWT_SECRET` is shared with [`apps/oauth`](../../apps/oauth/) — rotating it in one place without the other logs every user out. See [`docs/operations/SECRET_ROTATION.md`](../../docs/operations/SECRET_ROTATION.md).

### Optional Secrets

```bash
wrangler secret put CACHE_PURGE_API_TOKEN --env production  # API token scoped to Zone → Cache Purge on xivdyetools.app
```

`CACHE_PURGE_ZONE_ID` (the `xivdyetools.app` zone that serves `shots.xivdyetools.app`) is **not** a secret — it ships as a var in `wrangler.toml`'s `[env.production]` block. When the token is set alongside it, every preview-image takedown (moderator reject, author delete, preset delete, replace) also purges the image URL from the Cloudflare edge cache (FINDING-018; set on production 2026-08-21). If either setting is missing, the worker keeps the key pending. The routeless development worker shares the remote D1 and R2 bindings. Local development without purge credentials therefore also reports pending cleanup.

### Preview cleanup rollout

Before merging the worker change, apply the additive migration to the existing production D1 database from `apps/presets-api/`:

```bash
pnpm exec wrangler d1 execute xivdyetools-presets --env production --remote --file=./migrations/0017_preview_image_cleanup.sql
```

Once the updated worker is running, it records each key it detaches. Earlier deletions and direct SQL operations require separate reconciliation. Removing a preview or deleting its preset hides the image immediately. HTTP `202` with `cleanup: "pending"` means storage or cache cleanup is still outstanding. The production worker retries every ten minutes. Once the origin deletion and configured purge succeed, the queue entry can be removed. Browser copies retain their original cache lifetime.

To check a rollout, remove a disposable approved preview. Verify that the gallery no longer returns its URL, the R2 object is absent, and the exact edge URL stops serving the image. Check the preview cron's invocation status and the remaining queue count with `SELECT COUNT(*) FROM preview_image_cleanup`.

## Dependencies

| Package | Purpose |
|---------|---------|
| `hono` | HTTP framework |
| `@xivdyetools/auth` | JWT verification, HMAC bot signature verification |
| `@xivdyetools/types` | Preset, vote, category, and moderation type definitions |
| `@xivdyetools/worker-kit` | Request ID, logger, and rate-limit middleware; `/rate-limiter` backends |
| `@xivdyetools/logger` | Structured logging with secret redaction — **transitive** via `worker-kit`, not a direct dependency |

## Related Projects

- [`apps/oauth`](../../apps/oauth/) — issues the JWTs this API verifies.
- [`apps/discord-worker`](../../apps/discord-worker/) — Service Binding consumer; also the notification target.
- [`apps/moderation-worker`](../../apps/moderation-worker/) — Service Binding consumer for approve/reject/ban.
- [`apps/web-app`](../../apps/web-app/) — browses and submits presets over HTTPS.

## Connect With Me

**Flash Galatine** | Midgardsormr (Aether)

🎮 **FFXIV**: [Lodestone Character](https://na.finalfantasyxiv.com/lodestone/character/7677106/)
💻 **GitHub**: [@FlashGalatine](https://github.com/FlashGalatine)
🐦 **X/Twitter**: [@AsheJunius](https://x.com/AsheJunius)
📺 **Twitch**: [flashgalatine](https://www.twitch.tv/flashgalatine)
🌐 **BlueSky**: [projectgalatine.com](https://bsky.app/profile/projectgalatine.com)
❤️ **Patreon**: [ProjectGalatine](https://patreon.com/ProjectGalatine)
☕ **Ko-Fi**: [flashgalatine](https://ko-fi.com/flashgalatine)
💬 **Discord**: [Join Server](https://discord.gg/5VUSKTZCe5)

## License

MIT © 2025-2026 Flash Galatine — see [LICENSE](./LICENSE).

## Legal Notice

**FINAL FANTASY is a registered trademark of Square Enix Holdings Co., Ltd.**
**FINAL FANTASY XIV © SQUARE ENIX CO., LTD.**

XIV Dye Tools is an unofficial fan project and is **not affiliated with, endorsed by, or sponsored by Square Enix Co., Ltd.**
