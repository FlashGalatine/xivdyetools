# Content Moderation Pipeline

Content moderation runs on preset submission (`POST`) and edit (`PATCH`) when the name or
description changes. Only exact `PRESET_METADATA_MODERATION_ENABLED=true` extends it to changed
tags/example links and adds tags plus decoded URL path text to local and legacy Perspective checks. The flag remains
explicitly false in both environments until both review consumers are deployed and verified,
followed by a separate activation-only PR. Hostnames, credentials, query strings and fragments
are excluded from derived link text; supplied URLs are never fetched.

The pipeline uses a local profanity filter followed by an optional external toxicity check.
Submission admission and the applicable `PATCH` text-edit cap are spent **before** either tier
runs — see [Daily cap in front of the pipeline](#daily-cap-in-front-of-the-pipeline).

---

## Two-Tier Filtering

### Tier 1: Local Profanity Filter

- Six-language word lists located in `src/data/profanity/` (`en.ts`, `ja.ts`, `de.ts`, `fr.ts`, `ko.ts`, `zh.ts`).
- Combined via the `profanityLists` export from `src/data/profanity/index.ts`.
- Fast, synchronous check against submitted text.
- A match short-circuits the pipeline (Tier 2 is not called) and returns `passed: false`. That does
  **not** block the submission: the preset is still created, with `status = 'pending'`, and goes to
  a moderator. Nothing in this API refuses a write because of a word-list hit.

### Tier 2 — Google Cloud Natural Language

With `GOOGLE_MODERATION_ENABLED="true"`, every submission and moderated text edit requires
human approval. A local match goes straight to high priority. Otherwise Google receives one
document containing the name, a space and the description. A score of **0.10 or greater**
for Toxic, Insult, Profanity or Derogatory moves the text ahead of normal reviews. A lower
score, missing key, exhausted allowance or unusable response leaves it at normal priority.
There is no automatic retry or second provider.

The API stores only a priority bit alongside the preset. The queue preserves oldest-first
order within each tier. The [budget and rollout guide](../../../apps/presets-api/README.md#google-moderation-budget)
describes the 45,000-unit limit, required migrations and manual fallback. The
[six-language evaluation](../../research/2026-12-14-perspective-replacement/GOOGLE_REVIEW.md)
explains why a low score still requires review.

### Legacy Perspective when the Google flag is off

- External API call with a **5-second timeout** (`PRESETS-HIGH-001`).
- Requests five attributes: `TOXICITY`, `SEVERE_TOXICITY`, `IDENTITY_ATTACK`, `INSULT`, `PROFANITY`.
  Any summary score at or above **0.7** is a flag. (There is no `THREAT` attribute in the request.)
- Sends `doNotStore: true` and passes the key in the `x-goog-api-key` header, never the query string
  (FINDING-006).
- **Fail-closed** (FINDING-005). With a key configured, a timeout, a non-2xx response or a
  malformed body resolves to `moderationUnavailable()` — `passed: false`,
  `method: 'perspective_unavailable'` — which callers treat exactly as they treat flagged content:
  the preset lands in the moderator queue rather than publishing unjudged. An **absent**
  `PERSPECTIVE_API_KEY` is not a pass either (FINDING-019): text the local word list does not match
  is reported as `method: 'unscored'` with `passed: false` and queued for a moderator, so deleting
  the key sends every submission to manual review rather than turning moderation off. Retire the key with the updated notices before the 2026-12-31 shutdown
  (see `DEPRECATIONS.md`).

---

## Daily cap in front of the pipeline

`PATCH /api/v1/presets/:id` charges a `text_edit` slot (`DAILY_TEXT_EDIT_LIMIT` = 30 per UTC day,
recorded in `submission_events`) **before** calling `moderateContent`, whenever `name` or
`description` differs from the stored value (also changed tags/example links when extended checks
are enabled) — for every preset status. Text re-sent unchanged is
neither moderated again nor charged (BUG-065): it was judged when it was stored, and re-judging it
pulled moderator-approved text back into the queue. Over the cap the edit is refused
with `429 RATE_LIMITED` and nothing is moderated or written. The separate `flagged_edit`
cap allows 10 notifying edits per day. Google mode reserves this slot before scoring.
A denial spends the text-edit slot but sends nothing to Google. An edit to a
`flagged` preset stays outside the text review queue and skips Google. Legacy mode
scores first because that verdict determines whether a notification is needed.
See [rate-limiting.md](rate-limiting.md).

---

## Moderation States

Presets progress through the following states:

| Status | Description |
|------------|---------------------------------------------------|
| `pending` | Awaiting moderator review of a submission or edit |
| `approved` | Visible to the public |
| `rejected` | Declined by a moderator |
| `flagged` | Content flagged during an edit, needs re-review |
| `hidden` | Hidden from the public (soft delete) |

---

## Moderation Workflow

### New Submission

1. User submits a preset; a known duplicate may become a vote without consuming a submission slot.
2. Atomic admission reserves one of ten daily attempts before content moderation (Tier 1 + Tier 2).
   Denied requests run neither tier. Once moderation starts, creation failure does not refund it.
3. Google mode always queues new presets. Only a successful, below-threshold Perspective
   result in legacy mode can auto-approve a preset.
4. Pending submissions go to the Discord moderation channel via `waitUntil`.
5. A moderator reviews the preset in the moderation channel or via the moderation-worker bot.
6. The moderator approves or rejects.

### Edit of an Approved Preset

1. User changes a moderated field (name/description; tags/example links only when extended checks are enabled).
2. Content moderation re-runs — only when the text actually changed (BUG-065).
3. When human review is required, the API preserves the first approved snapshot in
   `previous_values` and changes the status to `pending`.
4. Only a legacy publication pass leaves the edited text `approved`.
5. `PRESETS-CRITICAL-004`: `previous_values` are **not** cleared on a successful moderation pass. This preserves the audit trail.

**Only an approved preset is ever snapshotted** (BUG-003 follow-up). A revert restores the snapshot
*and approves it*, so a flagged edit of a `pending`, `rejected` or `flagged` preset neither creates
nor overwrites `previous_values`: snapshotting a rejected preset's resubmission armed a Revert to the
rejected text, and since a moderator's approve never clears a snapshot, that Revert survived the
approval. Going forward a snapshot only ever holds text that was live as `approved`. Rows written
before this rule may still hold one taken from a pending or rejected state; nothing in the row says
which, so at deploy the rows with a non-null `previous_values` are the ones to review — afterwards
they can be told apart only by date.

### Revert

- Moderators can revert flagged edits via `PATCH /api/v1/moderation/:id/revert`.
- Restores validated fields from `previous_values`, including any explicitly recorded example link
  even after extended checks are disabled. An explicitly malformed link refuses the revert.
- Missing legacy snapshot links preserve the current link while extended checks are disabled;
  when enabled they clear it. Privileged review views show that effective target without rewriting
  the raw snapshot used by SQL CAS. This does not retroactively score historic snapshots.
- Approval and Revert check active author bans inside the same conditional SQL write, including
  both stored identity columns. Stale/banned decisions create no moderation audit row.
- Clears the `previous_values` column.
- Sets status back to `approved`.
- Refuses with `400 VALIDATION_ERROR` a snapshot whose dyes fail `validatePresetDyes` (a repeated
  dye, a legacy itemID, a count outside 3–6), writing nothing (BUG-010 follow-up).

---

## Discord Notifications

- Sent to the configured moderation channel.
- **Service binding only** — `notifyDiscordBot` calls
  `env.DISCORD_WORKER.fetch('https://internal/webhooks/preset-submission')` with
  `Authorization: Bearer <INTERNAL_WEBHOOK_SECRET>`. There is no outbound Discord webhook path; if
  either the binding or the secret is missing the call logs and returns, which is why both are
  production-required in `validateEnv` (a silent fan-out failure is exactly what that check exists
  to stop).
- Retry with exponential backoff: 3 retries, 1--10 s delays (`PRESETS-CRITICAL-003`).
- Fire-and-forget: notification errors never fail the user's request (`PRESETS-REF-002`); a delivery
  that exhausts its retries lands in `failed_notifications` (BUG-015).

---

### Link review compatibility

Discord submission notices and moderation refresh/typed-ID reviews display complete decoded path
text with dangerous controls visibly escaped, plus the effective Revert path when offered.
Missing metadata is unavailable, never assumed null. Query-only changes are identified without
showing omitted URL parts. Unsafe or oversized required details withhold the relevant action;
Reject remains available. Action handlers compare freshly fetched revision/status and displayed
link details; stale or pre-upgrade messages must refresh before approval/Revert.

## Ban System

**This API has no ban routes** — [`endpoints.md`](endpoints.md) ("Bans") is the authority. Bans are
written by `xivdyetools-moderation-worker` (`/preset ban_user`, `/preset unban_user`) directly on the
shared `xivdyetools-presets` D1, in one atomic `db.batch()`:

- a `banned_users` row (closed with `unbanned_at` on unban, which also blanks its `username` and `reason`; deleted 90 days later by the retention prune below);
- the author's `approved` presets flipped to `hidden`, and back to `approved` on unban;
- since moderation-worker 1.6.0 (2026-08-29 audit, FINDING-018) the matching `moderation_log` rows —
  one `ban` / `unban` per user action, plus one `hide` / `restore` per preset actually flipped.

This API only *checks* the table: banned users receive `403` on submissions, edits and votes
(`requireNotBanned` / `middleware/ban-check.ts`).

### Retention (FINDING-005)

Ban and moderation-log records hold Discord ids, a username copy and moderator reasons, so they age
out. `services/moderation-retention-service.ts` runs once a day from the Cron Trigger
(`src/retention-job.ts`, production only, together with the `submission_events` and `failed_notifications`
prunes) and, best-effort, on the moderation write paths (status, revert, preview-image). It never fails a request. **These are the periods the
FINDING-005 privacy-policy amendment (Sprint 5) published; the code constants are the commitment, so
change them only together with those policies.**

| Records | Deleted |
|---------|---------|
| Lifted bans (`banned_users.unbanned_at` set) | 90 days after `unbanned_at`; an active ban is never pruned |
| `moderation_log` rows with action `ban`, `unban`, `hide` or `restore` | 12 months after `created_at` |
| Every other `moderation_log` row | With its preset (FK cascade, plus an explicit delete in `DELETE /presets/:id`) |
| `submission_events` rows | 30 days after `created_at` (`SUBMISSION_EVENT_RETENTION_DAYS`) |
| `failed_notifications` rows | Resolved: 30 days after `resolved_at`; unresolved: 90 days after `created_at`; either way with its preset (`DELETE /presets/:id`) |

The 12-month rule keys on the action value: `hide` / `restore` rows carry a `preset_id` but still age
out on their own clock, and, like every row carrying a `preset_id`, are also removed when the preset is deleted. `image_approve` / `image_reject` rows (preview-image moderation) follow their preset.

---

## Moderation Log

Every moderation action creates an entry in the `moderation_log` table (full schema in
[database.md](database.md)):

| Column | Purpose |
|------------------------|--------------------------------------------------------------|
| `id` | UUID v4 |
| `preset_id` | The preset acted upon — NULL for the user-level `ban` / `unban` |
| `moderator_discord_id` | Discord ID of the moderator |
| `action` | `approve` \| `reject` \| `flag` \| `unflag` \| `requeue` \| `revert` \| `image_approve` \| `image_reject` (this API; the two image actions come from the preview-image moderation route) · `ban` \| `unban` \| `hide` \| `restore` (moderation-worker). `requeue` records a move back to `pending` |
| `reason` | Optional reason text |
| `target_discord_id` | The moderated user — set for `ban` \| `unban` \| `hide` \| `restore` |
| `created_at` | Timestamp |

The log is queryable via `GET /api/v1/moderation/:id/history`, which filters on `preset_id` — so a
preset hidden by its author's ban now shows the `hide` row that explains it. `GET
/api/v1/moderation/stats` counts every row from the last 7 days, ban-related ones included.

---

## Input Validation

Nothing is sanitized — `src/services/validation-service.ts` **validates** and a violation is a
`400`, never a silent rewrite. There is no Zalgo (combining-mark stacking) rule.

| Field | Rules |
|---------------|---------------------------------------------------------------|
| Name | 2–50 characters — the minimum counts the text after trimming surrounding whitespace (so `"  "` fails), the maximum the value as sent (BUG-068). No C0 / DEL / C1 control characters, no zero-width, bidi-mark, bidi-override, bidi-isolate, BOM or line/paragraph-separator characters (FINDING-028) |
| Description | 10–200 characters, minimum after trimming like the name. Same character rule, except TAB / LF / CR stay legal — a description is multi-line |
| Tags | Max 10 tags, each max 30 characters, each matching `TAG_PATTERN`: starts and ends with a letter or digit, with letters / marks / digits / spaces / hyphens / underscores / apostrophes between (Unicode-aware, so CJK tags work). Markdown, brackets, URLs and other punctuation are out. Tags join content moderation only when extended checks are enabled; the preparation flag remains false. Validation still applies in both modes. |
| Dyes | 3–6 stainIDs, integers 1–254, each at most once — a repeat is a `400` (`Each dye may appear only once`, BUG-010), not de-duplicated |

The one nuance in the invisible-character rule is U+200D (zero-width joiner): it is the glue inside
emoji sequences, so it is allowed **only** between two emoji code points and rejected between
ordinary letters, where it is the hidden-padding trick the rule exists to stop.

---

## Related Documentation

- [Endpoints](endpoints.md)
- [Database](database.md)
- [Rate Limiting](rate-limiting.md)
- [Overview](overview.md)
