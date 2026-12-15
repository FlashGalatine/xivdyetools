# API Contracts

**Inter-service API specifications for the XIV Dye Tools ecosystem**

---

## Authentication Methods

### 1. Bot API Authentication

Used by the Discord worker (and the moderation worker) to call the Presets API over a Service Binding.

**Headers:**
```http
Authorization: Bearer <BOT_API_SECRET>
X-User-Discord-ID: 123456789012345678
X-User-Discord-Name: Username
X-Request-Timestamp: 1702684800
X-Request-Nonce: <uuid>
X-Request-Signature-V2: <hex HMAC-SHA256>
Content-Type: application/json
```

**Verification** (`apps/presets-api/src/middleware/auth.ts`): the bearer is compared to `BOT_API_SECRET`
in constant time, then `verifyBotSignatureV2()` from `@xivdyetools/auth` checks the HMAC over the
method, the path, a SHA-256 hash of the body, `X-Request-Timestamp`, `X-Request-Nonce`,
`X-User-Discord-ID` and `X-User-Discord-Name`, with `BOT_SIGNING_SECRET` (timestamp: ≤ 60 s old, ≤ 60 s
future skew). The nonce must be non-empty, at most 64 characters, `[A-Za-z0-9._-]`, and single-use —
each accepted nonce is recorded in the `TOKEN_BLACKLIST` KV namespace under a `botnonce:` prefix for
120 s, and a repeat is refused. **v1 (`X-Request-Signature`, a bare `timestamp:userId:userName` HMAC
that bound nothing about the request itself) is no longer accepted, as of presets-api 2.2.0**
(FINDING-015, 2026-08-29 security audit) — a request without a valid `X-Request-Signature-V2` is
unauthenticated whatever the legacy header carries. In production a missing/invalid signature leaves
the request **unauthenticated** (the route then answers 401) — only `ENVIRONMENT=development|test`
accepts an unsigned bot call.

```typescript
// Resulting auth context
ctx.set('auth', {
  isAuthenticated: true,
  isModerator: MODERATOR_IDS.includes(userDiscordId),
  userDiscordId,       // from X-User-Discord-ID
  userName,            // from X-User-Discord-Name
  authSource: 'bot',
});
```

### 2. JWT Authentication

Used by the web app after OAuth login.

**Headers:**
```http
Authorization: Bearer <JWT_TOKEN>
Content-Type: application/json
```

**JWT Structure** (issued by `apps/oauth`):
```json
{
  "header": { "alg": "HS256", "typ": "JWT" },
  "payload": {
    "sub": "user-uuid",
    "iat": 1702684800,
    "exp": 1702688400,
    "iss": "https://auth.xivdyetools.app",
    "jti": "token-uuid",
    "username": "username",
    "global_name": "Display Name",
    "avatar": "avatar_hash",
    "auth_provider": "discord",
    "discord_id": "123456789012345678"
  }
}
```

**Verification** (`apps/presets-api/src/middleware/auth.ts`): `verifyJWT(token, JWT_SECRET)` from
`@xivdyetools/auth` (HS256 only, signature + expiry). The Presets API then uses the **`discord_id`**
claim (Discord snowflake — the same identity the bot path sends in `X-User-Discord-ID`) as the acting
user's ID, falling back to **`sub`** (the oauth worker's internal user UUID) only for XIVAuth-only
accounts that have no Discord ID, and `global_name || username` as the display name:

```typescript
const userId = resolveJWTUserId(payload); // discord_id ?? sub
ctx.set('auth', {
  isAuthenticated: true,
  isModerator: MODERATOR_IDS.includes(userId),
  userDiscordId: userId,
  userName: payload.global_name || payload.username,
  authSource: 'web',
});
```

---

## Presets API Endpoints

Base URL: `https://api.xivdyetools.app/api/v1` (`apps/presets-api`). All routes under
`/api/*` sit behind a 100 req/min per-IP limit, a 100 KB JSON body cap (the preview-image upload is
exempt and enforces its own 5 MB), and a `Content-Type: application/json` requirement on
POST/PATCH bodies (415 otherwise). Field-level rules come from
`apps/presets-api/src/services/validation-service.ts`.

### The preset object

Every route that returns a preset returns this shape (`CommunityPreset` in `@xivdyetools/types`,
serialized by `rowToPreset()` and then by `toPublicPreset()` in `services/preset-service.ts`, which
applies the viewer rules for `author_discord_id` / `is_owner` below). The example is what an
**anonymous** caller receives:

```json
{
  "id": "6f1c1c9e-6d0e-4b0e-9d61-3a6a3f4c8e2b",
  "name": "Forest Guardian",
  "description": "Earthy tones for a Warrior glamour",
  "category_id": "jobs",
  "secondary_categories": ["aesthetics"],
  "dyes": [23, 40, 57],
  "tags": ["tank", "earthy"],
  "author_name": "Username",
  "vote_count": 42,
  "status": "approved",
  "is_curated": false,
  "created_at": "2026-08-01T12:00:00.000Z",
  "updated_at": "2026-08-02T09:30:00.000Z",
  "dye_signature": "[23,40,57]",
  "previous_values": null,
  "example_link": "https://www.eorzeacollection.com/glamour/12345",
  "preview_image_url": "https://shots.xivdyetools.app/6f1c1c9e-…/2b7d….webp",
  "preview_image_status": "approved",
  "rejection_reason": null
}
```

| Field | Notes |
|-------|-------|
| `dyes` | **stainIDs** (1–254), 3–6 of them. Not itemIDs — legacy itemIDs are rejected on write. |
| `category_id` | Primary category slug: `jobs`, `grand-companies`, `seasons`, `events`, `aesthetics`, `appearance`, `zones`, `raids-trials`. There is no `community` category (migration 0007). |
| `secondary_categories` | 0–2 further slugs, never containing `category_id`. Category filters match either slot. |
| `status` | `pending` \| `approved` \| `rejected` \| `flagged` \| `hidden` (hidden = author banned; restored on unban). |
| `author_name` | The author's display name at submission time — the only author identity an anonymous caller receives. |
| `author_discord_id` | The author's Discord snowflake. **Never sent to an anonymous caller** (FINDING-016, 2026-08-29 audit): the key is absent unless the viewer is the preset's own author, a moderator, or a bot (HMAC) caller. `null` for curated presets. |
| `is_owner` | Added for a signed-in **web (JWT)** caller: `true` when the preset is theirs. Absent from anonymous responses (they are told nothing about ownership) and from bot responses (unchanged for the bots). |
| `vote_count` | Single toggleable upvote count. There are no downvotes. |
| `dye_signature` | Sorted `dyes` as JSON (`"[23,40,57]"`); UNIQUE in D1 and the basis of duplicate detection. Omitted when null. |
| `previous_values` | `{ name, description, tags, dyes }` snapshot taken the first time an edit of an **approved** preset is flagged (revert target; write-once, cleared only by a revert). An edit of a pending, rejected or flagged preset never creates or overwrites one, so new snapshots only ever hold text that was live as `approved` — rows written before that rule may hold one taken from a pending or rejected state. **Stripped from every public response** — present only for the owner (`GET /presets/:id`, `/mine`) and moderators. |
| `example_link` | `https` page URL on an allowlisted host, or `null`. Stored, never fetched. |
| `preview_image_url` | Public R2 URL — present **only** while `preview_image_status` is `approved`; `null` otherwise. That condition is the moderation gate. |
| `preview_image_status` | `none` \| `pending` \| `approved`. Safe to show everywhere. |
| `rejection_reason` | Latest moderator `reject` reason. Populated **only** on `GET /presets/mine`; `null` elsewhere. |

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

### GET /presets

List presets with filtering and pagination. Public.

**Query Parameters:**
| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `category` | string | — | Category slug; matches primary **or** secondary |
| `search` | string | — | Substring match on name / description / tags |
| `status` | string | `approved` | `pending`, `approved`, `rejected`, `flagged`. Anything else → 400; anything but `approved` → 403 unless the caller is a moderator. `hidden` is never listable. |
| `sort` | string | `popular` | `popular` (votes desc, then newest), `recent`, `name` (English collation at base sensitivity, then ascending ID, before pagination) |
| `page` | number | `1` | Clamped to 1–10,000 before offset arithmetic |
| `limit` | number | `20` | Clamped to 1–50 |
| `is_curated` | `true` \| `false` | — | Filter curated presets |

**Response:**
```json
{
  "presets": [ { …preset… } ],
  "total": 150,
  "page": 1,
  "limit": 20,
  "has_more": true
}
```

### GET /presets/featured

Top 10 approved presets by `vote_count`. Public.

```json
{ "presets": [ { …preset… } ] }
```

### GET /presets/:id

One preset — the bare object, no wrapper. Non-approved presets answer **404** unless the caller is the
owner or a moderator (so hidden/rejected IDs cannot be probed). There is no vote flag on this response;
use `GET /votes/:presetId/check`.

### GET /presets/mine

The caller's own presets in every status (including `hidden`), newest first, each carrying
`rejection_reason`. Requires auth + user context.

```json
{ "presets": [ { …preset…, "rejection_reason": "Description is not about the palette" } ], "total": 3 }
```

### GET /presets/mine/suggestions

Requires authentication and user context. The optional `q` filters the caller's preset names by literal substring. It matches simple upper/lowercase pairs (`É` and `é`, for example) and keeps accents significant. Wildcards are literal, and composed and decomposed spellings are matched as entered. A query longer than the 50 UTF-16 units allowed for a preset name, or one containing NUL, returns an empty list. An empty query returns the newest 25 or fewer across all statuses. Matching precedes the limit. The newest creation date comes first and equal dates sort by ascending ID. Responses use `Cache-Control: private, no-store`.

```json
{ "presets": [{ "id": "03f1551c-f3f5-4bd0-a43e-18605574fb94", "name": "Éclair", "status": "pending" }] }
```

### GET /presets/rate-limit

Requires auth. Remaining submissions in the current UTC day.

```json
{ "remaining": 7, "limit": 10, "reset_at": "2026-08-17T00:00:00.000Z" }
```

### PATCH /presets/refresh-author

Requires auth; empty body. Rewrites `author_name` on all of the caller's presets to their current
display name (the web app calls this on login).

```json
{ "success": true, "updated": 3 }
```

### POST /presets

Submit a new preset. Requires auth + user context; banned users get 403 `USER_BANNED`.

**Request Body:**
```json
{
  "name": "Forest Guardian",
  "description": "Earthy tones for a Warrior glamour",
  "category_id": "jobs",
  "secondary_categories": ["aesthetics"],
  "dyes": [23, 40, 57],
  "tags": ["tank", "earthy"],
  "example_link": "eorzeacollection.com/glamour/12345"
}
```

| Field | Rule (error message on failure) |
|-------|--------------------------------|
| `name` | required, 2–50 chars — `Name must be 2-50 characters`. The minimum is measured after trimming surrounding whitespace (so `"  "` fails), the maximum on the value as sent (BUG-068) |
| `description` | required, 10–200 chars — `Description must be 10-200 characters`. Minimum after trimming, maximum as sent, like `name` |
| `category_id` | required, one of the eight slugs (checked against D1) — `Invalid category` |
| `secondary_categories` | optional, ≤ 2 valid slugs, no duplicates, must not repeat the primary — `at most 2 secondary categories allowed` / `A secondary category cannot repeat the primary category` |
| `dyes` | 3–6 positive integers ≤ 254, each dye may appear only once — `Must include 3-6 dyes`; a value ≥ 5000 → `Dye 5729 looks like a legacy item ID; expected a stainID (1-254)`; 255–4999 → `Dye IDs must be stainIDs (1-254)`; a repeated dye (`[7, 7, 7]`, `[1, 2, 3, 3]`) → `Each dye may appear only once` (BUG-010 — rejected, not de-duplicated) |
| `tags` | required array (may be `[]`), ≤ 10 strings of ≤ 30 chars — `Maximum 10 tags allowed` |
| `example_link` | optional; `https`, ≤ 300 chars, host on the allowlist (`eorzeacollection.com`, `mirapri.com`, `reddit.com`, `redd.it`, `x.com`, `twitter.com`, `bsky.app`, `instagram.com`, `pixiv.net`, `finalfantasyxiv.com`, `misskey.io`, plus subdomains). Surrounding whitespace is trimmed before the URL is judged, and a whitespace-only value clears the link like `""` (BUG-069). A bare host is normalized to `https://…` before storage. `Example link host must be one of: …` |

Flow: rate limit (10/UTC day) → validate → duplicate check on `dye_signature` → local filter and selected external
moderation → insert → auto-vote → Discord notification (`type: "submission"`, see below).

**Response (201 Created)** — `moderation_status` is `approved` only after a publication pass.
Google mode always returns `pending` on creation. The combined score controls review order
only. An unavailable scorer or exhausted allowance also leaves the preset pending.
```json
{
  "success": true,
  "preset": { …preset… },
  "moderation_status": "approved",
  "remaining_submissions": 6
}
```

**Response (200 OK, duplicate)** — the same dye combination already exists; the caller's vote is
added to it instead and nothing is created:
```json
{ "success": true, "duplicate": { …preset… }, "vote_added": true }
```

**Error Responses:**
| Status | Body |
|--------|------|
| 400 | `{ "success": false, "error": "VALIDATION_ERROR", "message": "<rule message above>" }` or `"error": "INVALID_JSON"` |
| 401 | `{ "error": "Unauthorized", "message": "Valid authentication required" }` |
| 403 | `{ "success": false, "error": "USER_BANNED", "message": "You have been banned from using Preset Palettes." }` |
| 415 | `{ "error": "Unsupported Media Type", "message": "Content-Type must be application/json" }` |
| 429 | `{ "success": false, "error": "RATE_LIMITED", "message": "You've reached your daily submission limit (10 per day). Try again tomorrow.", "remaining": 0, "reset_at": "…" }` |

### PATCH /presets/:id

Edit a preset. **Owner only** (moderators cannot edit others' presets); banned users get 403.
Every field is optional; at least one must be present (`No updates provided`).

```json
{
  "name": "…", "description": "…", "dyes": [23, 40, 57], "tags": ["…"],
  "category_id": "zones", "secondary_categories": [], "example_link": null
}
```

- `secondary_categories: []` clears the list; `example_link: null` clears the link.
- Changing `dyes` re-runs duplicate detection (excluding this preset).
- A `name` or `description` that **differs from the stored value** is charged to
  `DAILY_TEXT_EDIT_LIMIT` (30 / UTC day) **before** content moderation runs, for every preset
  status — see the first 429 below — and then re-runs content moderation on the name and
  description as they will read after the edit. Text re-sent unchanged is neither moderated nor
  charged (BUG-065): it was judged when it was stored. If moderation fails, or cannot answer at all
  (FINDING-005), **and the stored status is `approved`**, a write-once `previous_values` snapshot of
  the approved text is taken: the moderator revert target. A pending, rejected or flagged preset's
  edit takes no snapshot and leaves any it already holds untouched, because a revert approves the
  snapshot (BUG-003 follow-up).
- **What the edit does to the status** (FINDING-004). "New text" below means a moderated field
  differs from storage: name/description, plus tags/example links only when extended checks are
  enabled by exact `PRESET_METADATA_MODERATION_ENABLED=true`. Enabled changed metadata follows
  the same scoring, quota, snapshot, status and notification rules as changed name/description.
  With the preparation default of false, tag/link-only edits change no status and notify nobody.
  Dye/category edits and identical moderated values change no status or notification in either mode.

  | Stored status | New text | Any other edit |
  |---------------|----------|----------------|
  | `pending` | stays `pending`; moderators re-notified | applied; nothing else |
  | `approved` | moves to `pending` and notifies when review is required, including every Google verdict | applied; nothing else |
  | `rejected` | → `pending` + notify: **editing the text is the resubmission** | applied; stays `rejected` |
  | `flagged` | applied; stays `flagged`; nobody notified — the flag is the moderator's | applied; nothing else |
  | `hidden` | 403 `This preset cannot be edited` | 403 |

  So an owner edit can only move a preset *into* the review queue, never out of one. The web app's
  **Resubmit** button on a rejected preset is exactly this PATCH (it reopens the edit form).
- Every notification counts against `DAILY_FLAGGED_EDIT_LIMIT` (10 / UTC day — see the second 429
  below) and carries a filter outcome. In Google mode this is `"flagged"` for local or
  high-priority hits, `"clean"` below 0.10 and `"unscored"` for unavailable results.
  Notifications include `is_edit: true`, `edited_from_status` — the status the preset had before this
  edit (BUG-003) — and `edited_from`, the `{ name, description, tags, dyes, example_link }` this edit replaced
  (the moderator's diff base; see [POST /webhooks/preset-submission](#post-webhookspreset-submission)).
- Vote counts are preserved across edits.

**Response** — `moderation_status` is the status the preset is in after the edit, and is
**present only when that is `approved` or `pending`** (so a resubmitted `rejected` preset reports
`"pending"`). A preset left in a status only a moderator can set (`rejected`, `flagged`) omits the
field entirely — `preset.status` carries it instead:
```json
{ "success": true, "preset": { …preset… }, "moderation_status": "approved" }
```

**429 (daily limit on changed moderated fields)** — checked before content moderation and before any
write, whatever the preset's status; nothing is written:
```json
{
  "success": false,
  "error": "RATE_LIMITED",
  "message": "You've reached your daily limit of text edits (30 per day). Try again tomorrow.",
  "remaining": 0,
  "reset_at": "…"
}
```

**429 (daily limit on edits that reach a moderator)** — nothing is written:
```json
{
  "success": false,
  "error": "RATE_LIMITED",
  "message": "You've reached your daily limit of edits that need moderator review (10 per day). Try again tomorrow.",
  "remaining": 0,
  "reset_at": "…"
}
```

**409 (duplicate dye combination):**
```json
{
  "success": false,
  "error": "DUPLICATE_RESOURCE",
  "message": "This dye combination already exists",
  "duplicate": { "id": "…", "name": "…", "author_name": "…" }
}
```

### DELETE /presets/:id

Owner **or moderator**. Deletes votes + preset atomically, then the preview image in R2.

```json
{ "success": true, "message": "Preset deleted" }
```

### POST /presets/:id/preview-image

Author only. The **raw image bytes** are the body (`Content-Type: image/png`, `image/jpeg` or
`image/webp` — or no header at all; the magic bytes decide). Max 5 MB. The image is thumbnailed to
WebP by `image-worker` (`POST /thumbnail`) into the `THUMBNAILS` R2 bucket, replaces any previous
image, and enters `preview_image_status = 'pending'` — invisible in the API until a moderator
approves it. A `type: "preview_image"` notification is sent to the Discord worker.

```json
{ "success": true, "status": "pending" }
```

| Status | Message |
|--------|---------|
| 400 `VALIDATION_ERROR` | `No image data provided` / `Image must be at most 5 MB` / `Image must be a PNG, JPEG or WebP` / `Image could not be processed` |
| 403 `FORBIDDEN` | `Only the author can set a preview image` |
| 415 | `Content-Type must be one of: image/png, image/jpeg, image/webp` |
| 429 `RATE_LIMITED` | `You've reached your daily preview-image upload limit (20 per day). Try again tomorrow.` — the cap is 20 uploads per UTC day; the body also carries `remaining: 0` and `reset_at` |

### DELETE /presets/:id/preview-image

Author only; idempotent (nothing to remove is still a success). Clears the image and its R2 object;
the preset's own `status` is untouched and content moderation is **not** re-run.

```json
{ "success": true, "preview_image_status": "none" }
```

---

## Votes API

One upvote per user per preset, toggled on/off. No downvotes.

### POST /votes/:presetId

Requires auth + user context; banned users get 403.

**Response (200):**
```json
{ "success": true, "new_vote_count": 43 }
```

**Already voted (409):**
```json
{ "success": true, "already_voted": true, "new_vote_count": 42 }
```

### DELETE /votes/:presetId

Always 200 when the preset exists. `already_voted: false` means there was no vote to remove.

```json
{ "success": true, "new_vote_count": 42 }
```

### GET /votes/:presetId/check

```json
{ "has_voted": true }
```

---

## Categories API

### GET /categories

Public; cached (`Cache-Control: public, s-maxage=60, max-age=30, stale-while-revalidate=120`).
`preset_count` counts approved presets in the category as primary **or** secondary, so counts sum to
more than the preset total by design.

```json
{
  "categories": [
    { "id": "jobs", "name": "Jobs", "description": "…", "icon": "…", "is_curated": true, "display_order": 1, "preset_count": 45 },
    { "id": "appearance", "name": "Appearance", "description": "Palettes built around a character's own colours", "icon": "👤", "is_curated": true, "display_order": 6, "preset_count": 12 },
    { "id": "raids-trials", "name": "Raids & Trials", "description": "Palettes from raid and trial encounters", "icon": "🗡️", "is_curated": true, "display_order": 8, "preset_count": 7 }
  ]
}
```

### GET /categories/:id

The bare `CategoryMeta` object above; 404 `{ "success": false, "error": "NOT_FOUND", "message": "Category not found" }`.

---

## Moderation API

Requires a moderator (`MODERATOR_IDS`): 401 `{ "error": "Unauthorized", … }` when unauthenticated,
403 `{ "error": "Forbidden", "message": "Moderator privileges required" }` otherwise. There are no ban
routes here — bans are written to the shared `banned_users` table by `moderation-worker`; this API
only checks it on writes.

### GET /moderation/pending

The queue includes every preset whose `status` or `preview_image_status` is `pending`.
High-priority text reviews come first, followed by ordinary text and image reviews.
Both groups sort by ascending creation time and then ID. Neither scores nor priority
appear in the response. Each entry is a preset plus `pending_preview_image_url` (the unapproved image, which
public responses withhold).

```json
{
  "presets": [ { …preset…, "previous_values": { … }, "pending_preview_image_url": "https://shots.xivdyetools.app/…/….webp" } ],
  "total": 2
}
```

### PATCH /moderation/:presetId/status

```json
{ "status": "approved", "reason": "optional note", "expected_revision": 3, "expected_status": "pending" }
```

`status` ∈ `approved` | `rejected` | `flagged` | `pending` (`hidden` cannot be set here).
`expected_revision` (integer ≥ 0) and `expected_status` are **required** — the revision and status the
moderator reviewed (FINDING-017); read them from `GET /moderation/:presetId`. The update
and its `moderation_log` row (`approve` / `reject` / `flag` / `unflag` / `requeue`) land in one batch,
conditional on the status **and** the `content_revision` the moderator saw. `revert` is the sixth action this API writes, and the preview-image route adds `image_approve` / `image_reject`; `xivdyetools-moderation-worker`
writes four more of its own straight to the shared D1 — `ban` and `unban` (user-level, `preset_id` NULL)
plus one `hide` / `restore` per preset a ban hides or an unban restores, so those appear in a preset's
`GET /moderation/:presetId/history` too (migration 0013).

**Response:** `{ "success": true, "preset": { …preset… } }`

**409 (review not bound / stale):** `{ "success": false, "error": "CONFLICT", "code": "REVISION_REQUIRED" | "STALE_REVIEW", "message": "…", "current": { "status": "…", "content_revision": 4 } }` — `REVISION_REQUIRED` when `expected_revision` / `expected_status` is missing or invalid, `STALE_REVIEW` when the preset changed after the review. `current` is a fresh read; re-read and review again. A preset deleted meanwhile is a 404.

### GET /moderation/:presetId

The preset as a moderator reviews it, at any status (404 if missing):
`{ "success": true, "preset": { …preset…, "moderation_status": "unknown" | "flagged" }, "content_revision": 3 }`.
`moderation_status` is derived from the status alone (`flagged` when the status is `flagged`, otherwise `unknown`; never `clean`, since the filter verdict is not stored, so do not render it as one). The category is `category_id`. The status and `content_revision` returned
are what `PATCH …/status` and `PATCH …/revert` expect back as `expected_status` / `expected_revision`.

### PATCH /moderation/:presetId/revert

```json
{ "reason": "Reverting flagged edit (10-200 chars)", "expected_revision": 3, "expected_status": "flagged" }
```

Restores `previous_values` and sets the preset `approved`; 400 `This preset has no previous values
to revert to` when there is no snapshot. The snapshot's dyes must pass the same rule a new palette
meets (3–6 stainIDs, each at most once): a snapshot written before that rule — a repeated dye, say —
is refused with 400 `VALIDATION_ERROR` `The previous values cannot be restored: <rule message>`,
writing neither the preset nor a log row (BUG-010 follow-up); approve or reject through `/status`
instead. `expected_revision` / `expected_status` are **required** and bound exactly as on `/status`
(FINDING-017): missing or invalid → 409 `REVISION_REQUIRED`, stale or concurrent → 409 `STALE_REVIEW`,
both with `current: { status, content_revision }`. Response: `{ "success": true, "preset": { … }, "message": "Preset reverted to previous values" }`.

### PATCH /moderation/:presetId/preview-image

```json
{ "action": "approve", "preview_image_key": "6f1c1c9e-…/2b7d….webp" }
```

`preview_image_key` must identify the exact image the moderator reviewed (`<presetId>/<uuid>.webp`,
≤ 128 characters); it is how the route refuses to act on an image that changed since the
notification was sent. `approve` → `{ "success": true, "preview_image_status": "approved" }` (the
URL now appears in public responses). `reject` → clears the image and its R2 object →
`{ "success": true, "preview_image_status": "none" }`. The preset's own `status` is untouched: a bad
picture is not a bad palette.

400 `action must be 'approve' or 'reject'`, or `preview_image_key must identify the reviewed image`
when it is missing or malformed. **409** `{ "success": false, "error": "CONFLICT", "message": "This
preview image changed or was already moderated. Review the latest image notification." }` when the
image was replaced or already moderated.

### GET /moderation/:presetId/history

```json
{ "history": [ { "id": "…", "preset_id": "…", "moderator_discord_id": "…", "action": "reject", "reason": "…", "created_at": "…" } ] }
```

### GET /moderation/stats

```json
{ "stats": { "pending": 2, "approved": 150, "rejected": 4, "flagged": 1, "actions_last_week": 9 } }
```

When Google moderation is enabled, this moderator-only response also includes a top-level
`google_moderation` object. It reports `state` (`ok`, `warning` or `exhausted`), `used_units`,
`remaining_units`, `warning_units`, `limit_units` and `window_days`. A failed usage read returns
only `{ "state": "unavailable" }` in that field. See the [budget and activation checklist](../../apps/presets-api/README.md#google-moderation-budget).

### GET /moderation/failed-notifications · PATCH /moderation/failed-notifications/:id/resolve

Dead-letter queue for Discord notifications whose retries were exhausted.
`GET …?include_resolved=true` → `{ "notifications": [ … ], "total": n }`; `PATCH …/resolve` →
`{ "success": true }` (404 when unknown).

---

## OAuth API Endpoints

Base URL: `https://auth.xivdyetools.app`

### GET /auth/discord

Initiate Discord OAuth flow.

**Query Parameters:**
| Parameter | Required | Description |
|-----------|----------|-------------|
| `code_challenge` | Yes | SHA256 hash of code_verifier (base64url) |
| `code_challenge_method` | No | Validated only when supplied, and then only `S256` is accepted |
| `redirect_uri` | No | Frontend callback URL (must be on the origin allowlist; defaults to `${FRONTEND_URL}/auth/callback`) |
| `state` | No | CSRF protection token |

**Response:** Redirects to Discord OAuth consent page.

### GET /auth/callback

Handle the provider's OAuth callback. **This route never returns a token.**

**Query Parameters:**
| Parameter | Description |
|-----------|-------------|
| `code` | Authorization code from Discord |
| `state` | The signed state this worker issued at authorize time |

**Response:** `302` to the allowlisted `redirect_uri`, carrying `code`, `csrf` and the signed
`state` (plus `provider` and `return_path` when they apply). The SPA finishes the exchange with
`POST /auth/callback` below; a redirect that fails the allowlist check bounces to `FRONTEND_URL`
with an error instead.

### POST /auth/callback

SPA-friendly token exchange.

**Request Body:**
```json
{
  "code": "AUTH_CODE",
  "code_verifier": "PKCE_VERIFIER",
  "state": "SIGNED_STATE_FROM_THE_REDIRECT"
}
```

`state` is **required** — the worker binds `code_verifier` to the `code_challenge` it signed at
authorize time before calling the provider, so a request without it is rejected with `400`
before Discord is contacted. `redirect_uri` is accepted for backwards compatibility but
ignored: the exchange always uses `${WORKER_URL}/auth/callback`.

The body must be a JSON object sent as `application/json` (case-insensitive, parameters ignored).
A non-empty body with any other media type gets `415`, and a JSON body that is not an object
(`null`, `true`, a number, a string) gets `400 { "success": false, "error": "Invalid request body" }`
(oauth 3.1.3). `POST /auth/xivauth/callback` follows the same two rules; there, a character roster
with no verified character whose name is non-blank falls back to the `XIVAuth User <id8>` login. A
roster fetch that fails instead keeps an existing user's stored `username` (oauth 3.2.2), with
`global_name: null`.

**Response:**
```json
{
  "success": true,
  "token": "JWT_TOKEN",
  "user": {
    "id": "123...",
    "username": "User#1234",
    "global_name": "Display Name",
    "avatar": "avatar_hash",
    "avatar_url": "https://cdn.discordapp.com/avatars/…",
    "auth_provider": "discord"
  },
  "expires_at": 1702688400
}
```

### GET /auth/xivauth

Initiate the XIVAuth OAuth flow. Takes the same query parameters as `GET /auth/discord` and
redirects to the XIVAuth authorization page.

### GET /auth/xivauth/callback

Handle the XIVAuth callback. Same behavior as `GET /auth/callback`: it never returns a token and
bounces `code`, `csrf` and the signed `state` (plus `provider=xivauth`) to the allowlisted
`redirect_uri`.

### POST /auth/xivauth/callback

XIVAuth token exchange. Same request body and response shape as `POST /auth/callback`, with
`auth_provider: "xivauth"` and `avatar` / `avatar_url` always `null`.

### ~~POST /auth/refresh~~ — removed in oauth 3.0.0

Removed by FINDING-003 (`docs/audits/2026-08-29-security`); the route now 404s. No client
ever called it — the web app re-runs the sign-in flow — while it accepted a token on signature
alone past `exp` and re-minted from the old token's claims, letting a copied token be kept alive
for up to 30 days past the victim's logout. **A session ends at `exp`; clients sign in again.**

### GET /auth/me

Get current user info from JWT.

**Headers:**
```http
Authorization: Bearer <JWT>
```

**Response:**
```json
{
  "success": true,
  "user": {
    "id": "123...",
    "username": "User#1234",
    "global_name": "Display Name",
    "avatar": "avatar_hash",
    "avatar_url": "https://cdn.discordapp.com/avatars/…"
  }
}
```

`id` is the **internal** user UUID (the JWT's `sub`), not a Discord snowflake. `avatar_url` is
`null` for accounts with no linked Discord identity.

### POST /auth/revoke

Invalidate a token (logout).

**Headers:**
```http
Authorization: Bearer <JWT>
```

**Response (revoked):**
```json
{
  "success": true,
  "message": "Token revoked successfully",
  "revoked": true
}
```

| Status | Condition |
|--------|-----------|
| 200 | `revoked: true` — the token's `jti` is now blacklisted |
| 200 | `revoked: false` plus a `note` — no `TOKEN_BLACKLIST` is bound, or the token carries no `jti`, so there was nothing to write |
| 401 | Missing or invalid `Authorization` header, or an invalid token |
| 503 | `revoked: false` — the blacklist write failed; the session may stay live until `exp` |
| 500 | Unexpected error |

---

## Discord Worker Webhook Endpoints

Base URL: `https://bot.xivdyetools.app`. presets-api never uses the URL — it calls this route over the
`DISCORD_WORKER` Service Binding (`services/notification-service.ts`); when the binding or
`INTERNAL_WEBHOOK_SECRET` is absent it skips the notification.

### POST /webhooks/preset-submission

Receives preset notifications from presets-api (`services/notification-service.ts`; consumer types in
`apps/discord-worker/src/types/preset.ts`). Body ≤ 10 KB. This payload is server-to-bot and keeps
`author_discord_id` — the moderation embed needs it; the FINDING-016 rule above governs HTTP
responses to clients, not this webhook.

**Headers:**
```http
Authorization: Bearer <INTERNAL_WEBHOOK_SECRET>
Content-Type: application/json
```

**Request Body** — a discriminated union on `type`.

`submission` — a new preset (`POST /presets`, `is_edit: false`), or an owner edit
(`PATCH /presets/:id`, `is_edit: true`) that brings a moderator new text to judge. This includes
an approved preset whose new text requires review, a text edit of a preset still `pending`,
and a `rejected` preset's resubmission. An edit (here, the first flagged edit of an approved preset, so
`edited_from` and `previous_values` hold the same text — after that they diverge, see the table):
```json
{
  "type": "submission",
  "is_edit": true,
  "edited_from_status": "approved",
  "edited_from": {
    "name": "Forest Warden",
    "description": "Earthy tones for a Paladin glamour",
    "tags": ["tank"],
    "dyes": [23, 40, 57]
  },
  "preset": {
    "id": "6f1c1c9e-…",
    "name": "Forest Guardian",
    "description": "Earthy tones for a Warrior glamour",
    "category_id": "jobs",
    "dyes": [23, 40, 57],
    "tags": ["tank", "earthy"],
    "author_name": "Username",
    "author_discord_id": "123456789012345678",
    "status": "pending",
    "moderation_status": "flagged",
    "previous_values": {
      "name": "Forest Warden",
      "description": "Earthy tones for a Paladin glamour",
      "tags": ["tank"],
      "dyes": [23, 40, 57]
    },
    "content_revision": 2,
    "source": "web",
    "created_at": "2026-08-01T12:00:00.000Z"
  }
}
```

`preview_image` (an author uploaded a card picture; only what the embed needs is sent):
```json
{
  "type": "preview_image",
  "preview_image_key": "6f1c1c9e-…/2b7d….webp",
  "preset": { "id": "6f1c1c9e-…", "name": "Forest Guardian", "author_name": "Username" }
}
```

| Field | Values |
|-------|--------|
| `is_edit` | `true` when an owner edit (`PATCH /presets/:id`) sent the notification, `false` for a new preset (BUG-003). Optional: treat absent as `false` |
| `edited_from_status` | The preset's status **before** this edit — same vocabulary as `preset.status`; in practice `approved`, `pending` or `rejected` (an edit of a `flagged` preset notifies nobody, a `hidden` one cannot be edited). Present on every edit, **absent** on a new preset. Needed because `preset.status` is `pending` on every edit notification |
| `edited_from` | `{ name, description, tags, dyes, example_link }` (the link may be absent in legacy notifications) exactly as the row held them immediately **before this edit's write** — **the diff base**: show the edit's changes as `edited_from` → `preset`. Present on every edit (including a pending edit and a rejected resubmission, which never create a snapshot and so usually have none), **absent** on a new preset; treat absent as "no diff available". Never stored and never restored by any endpoint — it is not the revert target. It coincides with `preset.previous_values` on the first flagged edit of an approved preset that had no snapshot yet, and diverges after that |
| `preset.previous_values` | `{ name, description, tags, dyes }` with optional `example_link` — the write-once revert snapshot that `PATCH /moderation/:id/revert` restores (and approves), or `null`. Written by the first owner edit of an `approved` preset that trips moderation and cleared only by a revert, so it can be older than this edit; `null` after a rejected resubmission or a pending edit of a preset that was never snapshotted. **Not a diff base** — use `edited_from` |
| `preset.status` | `pending` → moderation-channel embed; `approved` → submission-log embed ("new preset published"); other statuses post nothing |
| `preset.moderation_status` | `clean` \| `flagged` \| `unscored` \| `auto_approved`. Only `preset.status` determines the delivery channel. |
| `preset.content_revision` | The preset's revision counter when the notification was sent (FINDING-017); the embed's buttons bind the moderator's decision to it as `expected_revision` |
| `preset.source` | `bot` \| `web` \| `none` (the presets-api `authSource`) |
| `preview_image_key` | R2 key; the embed's image URL is `https://shots.xivdyetools.app/<key>` |

**When a consumer may offer Revert:** only when `is_edit === true` **and** `preset.previous_values` is
non-null **and** `edited_from_status === "approved"`. A revert restores the snapshot *and approves it*,
so it is safe only when the snapshot is text that was live. presets-api snapshots only an
`approved` preset's text (an edit of a pending, rejected or flagged preset neither creates nor
overwrites a snapshot), and the snapshot is write-once, so going forward it only ever holds text that
was live as `approved` — moderator-approved, or auto-approved on submission. Rows written before that
rule may still hold a snapshot taken from a pending or rejected state; the `edited_from_status` check
keeps those from being offered on a rejected resubmission or a pending edit, but once such a preset
has since been approved, nothing in the payload can tell (the row does not record which state its
snapshot came from — a deploy consideration, see `apps/presets-api/CLAUDE.md`). An absent
`edited_from_status` (an older presets-api) counts as "not approved".

**What the embed shows:** the edit's changes as `edited_from` → `preset`, never against
`previous_values`, which a pending edit or a rejected resubmission never creates (so there is
usually none) and which can be older than the text being replaced. When Revert is offered, label it as restoring `previous_values`
(and show that text), not as undoing this edit: approved A → a flagged edit B snapshots A → a
moderator approves B → a flagged edit C reverts to **A**, discarding the approved B.

**Link metadata and activation:** the API's extended checks remain explicitly disabled until
Discord and moderation-worker production deployments are verified, followed by an activation-only
PR. New enabled snapshots capture `example_link`; explicit recorded values are validated/restored
even after disabling the flag. A genuinely missing legacy link preserves current state while
disabled and clears it while enabled. Enabled privileged views expose that effective null target;
raw stored JSON remains the CAS token. A malformed present value remains untrusted.

Both consumers render the complete decoded current path (`Links`) and effective target
(`Revert link`), safely escaped and never as an author-provided clickable URL. Hostnames,
credentials, queries and fragments are not displayed. Query-only changes still count as changes.
Missing fields are unavailable, never inferred from the current link. Required unsafe/oversized
content withholds its corresponding action; Reject remains available. Before approval/Revert,
the moderation consumer compares fresh revision/status and these displayed fields, refreshing
old or stale messages first. No custom-ID or slash-command schema change is required.

**Behavior:** the `submission` moderation embed is posted with `MODERATION_BOT_TOKEN` when set (so its
approve/reject buttons route to moderation-worker); `preview_image` embeds are posted with this bot's
own token, and their `previewimg_approve_<id>` / `previewimg_reject_<id>` buttons are handled here.
`type: "preview_image"` with no `MODERATION_CHANNEL_ID` configured is a silent no-op.

**Responses:** `{ "success": true }`; 401 `{ "error": "Unauthorized" }`; 400 `{ "error": "Invalid JSON body" }`
/ `{ "error": "Invalid payload" }` (unknown `type` or missing `preset`); 413 `{ "error": "Payload too large" }`;
**502** `{ "error": "Failed to deliver moderation notification" }` / `"Failed to deliver preview-image notification"`
when Discord rejects the post — presets-api retries with backoff (3×, 1–10 s) and then writes a
`failed_notifications` dead-letter row for `GET /moderation/failed-notifications`.

### POST /webhooks/github

Qualifying GitHub pushes come from `FlashGalatine/xivdyetools`. The webhook reads the changelog at the validated pushed commit (`after` or `head_commit.id`). An invalid SHA returns 400. A durable `announced:v:<version>` record suppresses repeated deliveries with `Already announced`. The `announced:latest` high-water mark suppresses older releases with `Older than latest announced version`. See the [operator procedure](../../apps/discord-worker/README.md#reannouncing-a-release) for corrected releases and legacy keys. The live surface is `GET /health`, `POST /`, `POST /webhooks/preset-submission` and `POST /webhooks/github`.

---

## Error Response Format

Presets API errors (`apps/presets-api/src/utils/api-response.ts`) are flat — no nested `error`
object:

```json
{
  "success": false,
  "error": "RATE_LIMITED",
  "message": "You've reached your daily submission limit (10 per day). Try again tomorrow.",
  "remaining": 0,
  "reset_at": "2026-08-17T00:00:00.000Z"
}
```

Route-specific extras ride alongside (`remaining`/`reset_at` on 429, `duplicate` on 409,
`requestId` on 500). Two legacy shapes remain: the auth guards answer
`{ "error": "Unauthorized" | "Forbidden" | "Bad Request", "message": "…" }` without `success`, and the
per-IP limiter answers `{ "error": "Too Many Requests", "message": "…", "retryAfter": 60 }` with a
`Retry-After` header.

**Error Codes (`ErrorCode`):**
| Code | HTTP Status | Description |
|------|-------------|-------------|
| `BAD_REQUEST` | 400 | Malformed request |
| `VALIDATION_ERROR` | 400 | A field failed a validation rule (message names the rule) |
| `INVALID_JSON` | 400 | Body is not valid JSON — or, on `POST /presets`, `PATCH /presets/:id`, `PATCH /moderation/:id/status` and `PATCH /moderation/:id/revert`, valid JSON that is not an object: `null`, an array, a string, a number or a boolean (BUG-064 — these used to surface as a 500) |
| `UNAUTHORIZED` | 401 | Missing or invalid authentication |
| `FORBIDDEN` | 403 | Not the owner / not a moderator / status filter not allowed |
| `USER_BANNED` | 403 | Caller is in `banned_users` |
| `NOT_FOUND` | 404 | Resource not found (also non-approved presets to non-privileged callers) |
| `CONFLICT` | 409 | Optimistic-concurrency conflict: a stale `content_revision` on preset edit, moderation status change or revert, or a preview-image moderation action on an image already moderated/replaced |
| `DUPLICATE_RESOURCE` | 409 | Same dye combination exists on submit/edit, or a moderator's status change/revert collided with another preset's dye signature (BUG-041) |
| `RATE_LIMITED` | 429 | Daily submission limit reached |
| `INTERNAL_ERROR` | 500 | Unhandled error (carries `requestId`) |
| `SERVICE_UNAVAILABLE` | 500 | Worker misconfigured (env validation failed in production) |

---

## Related Documentation

- [Presets API endpoint reference](../projects/presets-api/endpoints.md) - Per-route reference for the same worker
- [Service Bindings](service-bindings.md) - How services call each other
- [Data Flow](data-flow.md) - Sequence diagrams for flows
- [Overview](overview.md) - High-level architecture
