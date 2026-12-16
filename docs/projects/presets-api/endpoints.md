# Presets API — Endpoint Reference

Full API reference for the Presets API Cloudflare Worker.

> **Since the 5.0 wave:** preset `dyes` are **stainIDs (1–254), 3–6 per preset** — legacy itemIDs
> (≥ 5000) are rejected with "looks like a legacy item ID"; the `community` category is gone
> (migration 0007) and `appearance` / `zones` / `raids-trials` were added; a preset carries one
> primary `category_id` plus up to two `secondary_categories` (0010), an optional `example_link`
> (0008), and a moderated preview image (`preview_image_key` / `preview_image_status`, 0009 — R2
> via image-worker `POST /thumbnail`, served from `shots.xivdyetools.app`); rejections carry a
> `rejection_reason`. Route list below is transcribed from `src/handlers/*.ts`.

---

## Health

### `GET /`

Returns basic service information.

### `GET /health`

Health check endpoint. Returns service status with a timestamp.

---

## Categories

### `GET /api/v1/categories`

List all preset categories with their preset counts. A preset counts toward its primary
`category_id` **and** every slug in its `secondary_categories`.

**Caching:** 60s edge cache, 30s browser cache.

**Response:**

```json
{
  "categories": [...]
}
```

### `GET /api/v1/categories/:id`

One category with the same count, or `404` when the slug is unknown.

**Caching:** 60s edge cache.

**Response** — the category object itself, not wrapped:

```json
{
  "id": "jobs",
  "name": "FFXIV Jobs",
  "description": "Color schemes inspired by job identities",
  "icon": "⚔️",
  "is_curated": true,
  "display_order": 1,
  "preset_count": 12
}
```

---

## Presets (Public)

Every preset leaving this Worker over HTTP passes through `toPublicPreset()`
(`services/preset-service.ts`), which decides who sees the author's Discord id (FINDING-016,
2026-08-29 audit):

| Caller | `author_discord_id` | `is_owner` |
|--------|---------------------|------------|
| Anonymous | absent | absent |
| Web (JWT), someone else's preset | absent | `false` |
| Web (JWT), own preset | present | `true` |
| Web (JWT), moderator | present | `true` / `false` |
| Bot (HMAC) | present | absent (bot responses are unchanged) |

`author_name` is the author identity the gallery shows and is sent to everyone. The moderation
routes and the server-to-bot notification payloads keep the id.

### `POST /api/v1/presets/batch`

Signed v2 bot authentication with a configured signing secret and verified acting user is required,
including in development. JWT and anonymous callers are refused. This is a logical read outside
the mutation-ban middleware, so banned users can read; common body and acting-user limits apply.
JSON body: `{ "ids": ["preset-id"] }`, one to fifty raw nonempty string IDs, at most 128 characters
each, validated before deduplication. Parameterized approved-only lookup returns
`{ "success": true, "presets": [], "missing_ids": [] }`. Results and missing IDs each preserve
first-occurrence request order. Public serialization omits author IDs, revision, raw image keys
and snapshots. Hidden/pending/rejected/nonexistent IDs are missing; auth, validation, rate-limit
and database errors are request failures, never silently missing presets.

### `GET /api/v1/presets`

List approved presets with pagination.

**Query Parameters:**

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `page` | number | `1` | Page number (clamped to 1–10,000 before offset arithmetic) |
| `limit` | number | `20` | Results per page (clamped to 1–50) |
| `category` | string | — | Filter by category |
| `sort` | string | — | `popular`, `recent`, or `name` (English collation at base sensitivity, then ascending ID, before pagination) |
| `search` | string | — | Free-text search |
| `status` | string | `approved` | Moderators only for anything other than `approved`; unknown values → 400 |
| `is_curated` | `true` \| `false` | — | Restrict to curated (or community) presets |

There is no `tags` filter — tags are stored on the preset and returned in the response, but the
list endpoint does not filter by them. Non-moderators only ever see `approved` presets and the
audit fields are stripped from their responses.

**Response:**

```json
{
  "presets": [...],
  "total": 42,
  "page": 1,
  "limit": 20,
  "has_more": true
}
```

`has_more` is `offset + rows_read < total` — measured on the rows the query returned, not on the
presets that survived parsing, so a single unparseable row cannot make a client loop on an empty
last page (presets-api-08).

### `GET /api/v1/presets/featured`

Get featured presets.

### `GET /api/v1/presets/:id`

Get a single preset by ID.

---

## Presets (Authenticated)

Every endpoint in this section requires an authenticated caller — either a web JWT or the bot API
key plus a valid v2 HMAC signature (both described under [Authentication](#authentication)). "JWT"
below is shorthand for "authenticated"; the bots reach all of these over their Service Binding.

### `POST /api/v1/presets`

Submit a new preset.

**Rate Limit:** 10 admitted moderation attempts per day per user (UTC reset); creation failures after moderation remain counted.

**Request Body:**

| Field | Type | Constraints |
|-------|------|-------------|
| `name` | string | 2-50 characters — the minimum counts the text after trimming surrounding whitespace, the maximum the value as sent (BUG-068) |
| `description` | string | 10-200 characters — minimum after trimming, maximum as sent |
| `dyes` | number[] | 3-6 stainIDs (1-254), each at most once (`Each dye may appear only once`, BUG-010); legacy itemIDs rejected |
| `tags` | string[] | Max 10 tags, each max 30 characters |
| `category_id` | string | One of `jobs`, `grand-companies`, `seasons`, `events`, `aesthetics`, `appearance`, `zones`, `raids-trials` |
| `secondary_categories` | string[] | Optional, max 2, must not repeat `category_id` |
| `example_link` | string | Optional URL to a page about the glamour (validated + normalized) |

**Moderation** runs the local filter first. [Google mode](moderation.md) uses the combined name and description for review priority. Legacy Perspective can still grant a publication pass.

**Duplicate Detection:** Computes a dye signature from the sorted JSON of the dye array. A
collision never creates a preset; what comes back depends on the existing preset's status
(FINDING-016, `respondToDuplicate`):

| Existing preset | Response |
|-----------------|----------|
| `approved` | `200` with the duplicate and `vote_added: true` — the submission becomes a vote for it (audit fields stripped unless the caller owns it or is a moderator) |
| `pending`, caller is its author or a moderator | `200` with the duplicate and **`vote_added: false`** — votes are for approved presets only |
| `pending`, anyone else | `409 DUPLICATE_RESOURCE`, "This dye combination already exists" — the response names no preset |

The same three answers cover the race where the partial UNIQUE index rejects the INSERT after the
pre-check passed.

### `GET /api/v1/presets/mine`

Get the authenticated user's own presets. Returns presets in all statuses, including `hidden`.

### `GET /api/v1/presets/mine/suggestions`

Returns up to 25 of the authenticated user's presets in any status, newest first. Supply `q` to match a literal substring of the name before the limit. Simple case pairs match, so `été` finds `Été`. Accents remain significant. Equal creation dates sort by ascending ID. The response has a `presets` array with `id`, `name` and `status` on each entry.

### `PATCH /api/v1/presets/:id`

Edit an owned preset. Validates that the authenticated user owns the preset.

- If `dyes` are changed, runs duplicate detection.
- If `name` or `description` **differs from the stored value**, the edit is charged to a per-user
  daily cap of 30 (`DAILY_TEXT_EDIT_LIMIT`, `submission_events` kind `text_edit`) **before** content
  moderation is called, for every preset status; over the cap the edit is refused with
  `429 RATE_LIMITED` ("You've reached your daily limit of text edits (30 per day).
  Try again tomorrow.", plus `remaining: 0` and `reset_at`) and nothing is moderated or written.
  Text re-sent unchanged is neither charged nor moderated again (BUG-065).
- Google mode queues changes to `name` or `description` for review. An edit to a
  `flagged` preset leaves that status intact and skips Google. Eligible edits use
  the name and description as they will read after the edit.
- Only exact `PRESET_METADATA_MODERATION_ENABLED=true` extends these checks, text-edit charging
  and status handling to changed tags/example links. The local filter and legacy Perspective
  can check tags and decoded link paths. Google receives neither. Links are never fetched. The flag
  remains explicitly false until both review consumers are verified in production and a later
  activation-only PR is prepared. Identical values remain free, including unchanged tags/links.
- If the edit needs review **and the preset is `approved`**, the approved text is
  stored in `previous_values` (write-once — an existing snapshot is kept). A pending, rejected or
  flagged preset's edit never creates or overwrites a snapshot, because a revert approves it
  (BUG-003 follow-up).
- A `pending` preset stays pending. An `approved` one drops to `pending` on any moderated
  text change in Google mode. A **`rejected`** one returns to `pending` when its text is
  edited — that edit *is* the resubmission the web app's "Resubmit" button performs; a `flagged` one
  never moves and never notifies; `hidden` is 403. Dye/category edits and text re-sent unchanged
  change no status and notify nobody; tag/link-only edits follow this behavior while extended
  checks are disabled. Every notifying edit is charged to a second daily
  cap of 10 (`DAILY_FLAGGED_EDIT_LIMIT`, kind `flagged_edit`, its own `429 RATE_LIMITED`).
  Google mode checks this cap before sending any text to Google.

The update is conditional on the `content_revision` read at the start of the request (optimistic
concurrency, migration 0014); if another write landed first, the response is:

```
409  { "success": false, "error": "CONFLICT",
       "message": "Preset changed concurrently — reload and retry" }
```

### `DELETE /api/v1/presets/:id`

Delete a preset. The caller must be the author **or** a moderator; anyone else gets `403`, and a
preset the caller could not `GET` answers `404` rather than admitting it exists (FINDING-016).

### `GET /api/v1/presets/rate-limit`

Remaining submissions for the authenticated user today.

### `PATCH /api/v1/presets/refresh-author`

Refresh the stored author display name from the caller's current identity.

### `POST /api/v1/presets/:id/preview-image` / `DELETE /api/v1/presets/:id/preview-image`

Upload (or remove) a preview image for an owned preset. The upload is thumbnailed by
`xivdyetools-image-worker` (`POST /thumbnail`, WebP) into the `THUMBNAILS` R2 bucket and enters
`preview_image_status = 'pending'` until a moderator approves it (a "picture pending review" embed
with ✅/❌ buttons is posted to the moderation channel via the `DISCORD_WORKER` service binding).

---

## Votes (Authenticated)

Authenticated callers only — web JWT or bot key + v2 HMAC signature.

### `POST /api/v1/votes/:presetId`

Vote on a preset. One vote per user per preset. Increments the preset's `vote_count` atomically.

### `DELETE /api/v1/votes/:presetId`

Remove a vote from a preset.

### `GET /api/v1/votes/:presetId/check`

Check whether the authenticated user has voted on a preset.

**Response:**

```json
{
  "has_voted": true
}
```

---

## Moderation (Moderator-only)

Every endpoint in this section is gated by `requireModerator` — an authenticated caller (web JWT or
bot key + v2 HMAC) whose acting Discord ID is listed in `MODERATOR_IDS`. Unauthenticated is `401`;
authenticated but not a moderator is `403`.

### `GET /api/v1/moderation/pending`

Get presets that are pending moderator review.

### `PATCH /api/v1/moderation/:presetId/status`

Update a preset's moderation status. There is **no transition state machine and no self-approval
check** — the only gate is `requireModerator`, and any of the four statuses may be set from any
other. What the server does validate is that `status` is a member of that set; anything else is a
`400`.

The status update and its `moderation_log` insert run as one D1 `batch()`, and the `UPDATE` is
conditional on both the status and the `content_revision` this moderator observed (optimistic
concurrency, BUG-020 + migration 0014). The observed pair comes **from the caller** and the route
fails closed (FINDING-017): a request without a valid `expected_revision` / `expected_status` is
rejected rather than bound to whatever row the server read a moment ago. A request without a valid
binding is rejected with `REVISION_REQUIRED` before any write; if the preset changed after the
review, the update matches zero rows, the log row is skipped (`WHERE changes() > 0`), and the
response is `STALE_REVIEW`. Both `409`s share a shape:

```
409  { "success": false, "error": "CONFLICT", "code": "REVISION_REQUIRED",
       "message": "expected_revision and expected_status are required — re-review the preset and retry",
       "current": { "status": "pending", "content_revision": 3 } }

409  { "success": false, "error": "CONFLICT", "code": "STALE_REVIEW",
       "message": "The preset changed after it was reviewed — re-review the latest version",
       "current": { "status": "approved", "content_revision": 4 } }
```

`current` is a fresh read; the client's recovery is the same for both — re-read (see
`GET /api/v1/moderation/:presetId` below) and review again. A preset deleted in the meantime is a
`404`.

A transition **into** the partial UNIQUE dye-signature index (`flagged`/`rejected` →
`approved`/`pending`) can also collide with a preset that took the same signature meanwhile; that
is a `409` naming the preset in the way (BUG-041).

**Request Body:**

| Field | Type | Constraints |
|-------|------|-------------|
| `status` | string | Required. One of `approved`, `rejected`, `flagged`, `pending` |
| `expected_revision` | integer | **Required** (≥ 0) — the `content_revision` the moderator reviewed |
| `expected_status` | string | **Required** — the status the moderator reviewed (any of `pending`, `approved`, `rejected`, `flagged`, `hidden`) |
| `reason` | string | **Optional and unvalidated here** — stored verbatim (or `NULL`) on the `moderation_log` row, and surfaced to the owner as `rejection_reason` on `GET /presets/mine` |

The action recorded is derived from the transition: `unflag` for `flagged → approved`, otherwise
`approve` / `reject` / `flag` by target status, and `requeue` for a move back to `pending`.

### `GET /api/v1/moderation/:presetId`

The preset as a moderator reviews it, at **any** status, plus the revision a status change must be
bound to. `404` if it does not exist.

```json
{ "success": true,
  "preset": { "…public preset fields…": "…", "moderation_status": "unknown" },
  "content_revision": 3 }
```

`moderation_status` is derived from the status alone, because the filter verdict is not stored:
`flagged` when the preset's status is `flagged`, otherwise `unknown` — never `clean`. Do not render
it as a filter verdict. The category is returned as `category_id`, as on every other route. Feed `content_revision` and the preset's `status` back as `expected_revision` /
`expected_status` on `PATCH …/status`.

### `PATCH /api/v1/moderation/:presetId/preview-image`

Approve or reject a pending preview image. Reject clears only the image, never the preset's status.
Called by discord-worker's `previewimg_*` buttons as the clicking moderator. The decision is audited
(FINDING-020): an `image_approve` / `image_reject` `moderation_log` row is written in the same batch
as the conditional `UPDATE`, so a stale review (the `409` below) writes neither.

**Request Body:**

| Field | Type | Constraints |
|-------|------|-------------|
| `action` | string | Required. One of `approve`, `reject` |
| `preview_image_key` | string | Required, ≤ 128 characters, formatted `<presetId>/<uuid>.webp` — must identify the exact image the moderator reviewed |

`400` if `action` is neither value (`action must be 'approve' or 'reject'`) or `preview_image_key`
doesn't match that shape (`preview_image_key must identify the reviewed image`).

```
409  { "success": false, "error": "CONFLICT",
       "message": "This preview image changed or was already moderated. Review the latest image notification." }
```

### `GET /api/v1/moderation/:presetId/history`

Get the full moderation history for a preset. Rows with the `ban` / `unban` / `hide` / `restore`
actions are removed after 12 months (see [moderation.md](moderation.md) "Retention").

### `PATCH /api/v1/moderation/:presetId/revert`

Revert a flagged edit by restoring the preset's `previous_values`, clearing that column and setting
the status back to `approved`.

**Request Body:**

| Field | Type | Constraints |
|-------|------|-------------|
| `reason` | string | **Required, 10–200 characters** (`validateModerationReason`) — this is the route that enforces the length, not `/status` |
| `expected_revision` | integer | **Required** (≥ 0) — the `content_revision` the moderator reviewed (FINDING-017) |
| `expected_status` | string | **Required** — the status the moderator reviewed (any of `pending`, `approved`, `rejected`, `flagged`, `hidden`) |

`400` if the preset has no `previous_values` to revert to. Also `400 VALIDATION_ERROR` ("The previous
values cannot be restored: …") when the snapshot's dyes fail the rule a new palette meets — 3–6
stainIDs, each at most once — e.g. a snapshot written before repeated dyes were refused; nothing is
written and no log row is added (BUG-010 follow-up). Approve or reject through `PATCH …/status`
instead.

Like `PATCH …/status`, a revert fails closed. The update is conditional on the **caller's**
`expected_revision`, `expected_status` and the exact `previous_values` snapshot (optimistic
concurrency, migration 0014), and its `revert` log row is written in the same batch only when the
update applied. Otherwise:

```
409  { "success": false, "error": "CONFLICT",
       "code": "REVISION_REQUIRED" | "STALE_REVIEW", "message": "…",
       "current": { "status": "…", "content_revision": 4 } }
```

`REVISION_REQUIRED` — `expected_revision` / `expected_status` missing or invalid; `STALE_REVIEW` —
the preset changed after the review (or concurrently with this request). `current` is a fresh read;
re-read and review again.

Reverting can also collide with the partial UNIQUE dye-signature index if another preset took the
same combination meanwhile; that is a `409 DUPLICATE_RESOURCE` naming the preset in the way, the
same recovery the status route above documents (BUG-041).

### `GET /api/v1/moderation/stats`

Moderation queue statistics.

### `GET /api/v1/moderation/failed-notifications` / `PATCH /api/v1/moderation/failed-notifications/:id/resolve`

Dead-letter queue for Discord notifications that could not be delivered (migration 0005).

### Bans

There are no ban routes on this API. User bans live in the shared D1 `banned_users` table
(migration 0003) and are written by `xivdyetools-moderation-worker` (`/preset ban_user` /
`unban_user`); this API only *checks* the table (the `requireNotBanned` middleware) on writes.

---

## Authentication

The API supports two authentication methods:

### 1. JWT Bearer

Used by the web app. Pass a JWT (issued by `apps/oauth`) in the `Authorization` header:

```
Authorization: Bearer <jwt>
```

The acting user's identity is taken from the **`discord_id`** claim (the Discord snowflake), with
the `sub` claim (the oauth worker's internal user UUID) used only as a fallback for XIVAuth-only
accounts that have no Discord ID. This keeps web and bot requests in the same identity space —
`author_discord_id`, votes, bans, moderation-log actors and `MODERATOR_IDS` are all keyed by the
snowflake. `global_name || username` becomes the display name.

### 2. Bot API Key + HMAC Signature

Used by the Discord bot and the moderation worker (via Service Binding). Requires the bot API
secret plus HMAC signature headers (`BOT_SIGNING_SECRET` is mandatory outside
`ENVIRONMENT=development|test` — without it bot auth is rejected):

```
Authorization: Bearer <BOT_API_SECRET>
```

**Required Headers:**

| Header | Description |
|--------|-------------|
| `X-Request-Timestamp` | Unix timestamp (seconds); a v2 signature is accepted for 60 seconds (60 s future skew) |
| `X-Request-Signature-V2` | Hex HMAC-SHA256 with `BOT_SIGNING_SECRET` over the length-prefixed canonical string — one field per line, each prefixed with its length: `v2`, `METHOD`, path (no origin, no query), `sha256(body)`, timestamp, nonce, Discord ID, username |
| `X-Request-Nonce` | Random single-use nonce (`[A-Za-z0-9._-]{1,64}`; the bots send a UUID) bound into the signature; accepted nonces are remembered for 120 s in the shared `TOKEN_BLACKLIST` KV (`botnonce:` prefix) and a repeat is refused |
| `X-User-Discord-ID` | Discord user ID (snowflake) of the acting user |
| `X-User-Discord-Name` | Discord username of the acting user (optional; part of the signed message) |

The legacy v1 `X-Request-Signature` header (`${timestamp}:${discordId}:${userName}`, 5-minute
window) is no longer accepted since presets-api 2.2.0 (2026-08-29 audit, FINDING-015) and is no
longer sent by discord-worker 5.1.0 or moderation-worker 1.6.0.
Verification is `verifyBotSignatureV2()` from `@xivdyetools/auth` (header names
`BOT_SIGNATURE_V2_HEADER` / `BOT_SIGNATURE_NONCE_HEADER` live there); the nonce replay cache is in
`apps/presets-api/src/middleware/auth.ts`.

---

## Rate Limiting

Full detail in [rate-limiting.md](rate-limiting.md); the shape callers need is:

### Per-IP

- **Limit:** 100 requests per minute per client IP (native `RL_PUBLIC` binding)
- **Scope:** `/api/*` only — `GET /` and `GET /health` are not rate limited
- Skipped entirely for Service-binding callers, which carry no `CF-Connecting-IP`

### Per-user

- **Limit:** 100 requests per minute per acting Discord user
- **Scope:** `/api/*`, after authentication; unauthenticated requests pass through

### Daily quotas (per user, UTC reset)

| Kind | Cap | Scope |
|------|-----|-------|
| `submission` | 10 / day | Atomic admission before moderation, including spent failed attempts |
| `flagged_edit` | 10 / day | A `PATCH /api/v1/presets/:id` that notifies a moderator |
| `preview_upload` | 20 / day | `POST /api/v1/presets/:id/preview-image` |
| `text_edit` | 30 / day | Changed name/description, plus changed tags/example links only when extended checks are enabled; identical values are free |

### Response Headers

The two middleware layers emit these on allowed and denied responses alike:

| Header | Description |
|--------|-------------|
| `X-RateLimit-Limit` | Maximum requests allowed in the window |
| `X-RateLimit-Remaining` | Requests remaining in the current window |
| `X-RateLimit-Reset` | Timestamp (seconds) when the window resets |
| `Retry-After` | Seconds to wait before retrying (on 429 only) |

### 429 Too Many Requests

The two shapes are different. A **middleware** 429 (per-IP / per-user) carries no `success` field:

```json
{
  "error": "Too Many Requests",
  "message": "Rate limit exceeded. Please try again later.",
  "retryAfter": 42
}
```

A **daily quota** 429 is a handler response:

```json
{
  "success": false,
  "error": "RATE_LIMITED",
  "message": "You've reached your daily submission limit (10 per day). Try again tomorrow.",
  "remaining": 0,
  "reset_at": "2026-09-06T00:00:00.000Z"
}
```

---

## Error Response Format

All error responses follow this structure:

```json
{
  "success": false,
  "error": "Error Type",
  "message": "Human-readable description"
}
```

---

## Related Documentation

- [Overview](overview.md) — Architecture and design overview
- [Database](database.md) — D1 schema and migrations
- [Moderation](moderation.md) — Content moderation pipeline details
- [Rate Limiting](rate-limiting.md) — Rate limiting implementation
