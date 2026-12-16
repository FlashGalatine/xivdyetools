# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [2.10.0] - 2026-12-14

### Added

- Select Google Cloud Natural Language in both release configurations for combined name and description checks. Scores at or above 0.10 prioritize human review. Lower scores also require a moderator.
- Cap Google attempts at 45,000 units over 32 days with a warning at 40,000. A missing key, exhausted allowance or failed attempt keeps text pending.
- Check the daily review limit before sending edited text to Google. Edits refused at that limit and edits that remain flagged spend no Google units.
- Apply `0018_google_moderation_usage.sql` and `0019_preset_review_priority.sql` to the shared database before deploying either environment.

## [2.9.0] - 2026-11-22

### Added

- `GET /api/v1/presets/mine/suggestions` returns up to 25 of the caller's presets. The optional `q` parameter filters by name before the limit. Each suggestion contains its ID, name and status.

### Fixed

- `sort=name` now sorts the entire filtered list before selecting a page. All callers use English alphabetical order at base sensitivity, with the preset ID breaking ties. For example, Éclair sorts between beta and Zebra.

## [2.8.3] - 2026-11-21

### Security

- Removing a preview or its preset now records the image key in D1. If R2 deletion or the edge purge fails, the API returns `202` and a production cron retries pending work every ten minutes. Apply migration `0017_preview_image_cleanup.sql` before deploying the worker.

## [2.8.2] - 2026-10-29

### Security

- Select Discord's private `PresetNotifications` entrypoint after its provider is deployed and accepted. Preserve the Fetch/bearer/payload/retry protocol and public/default rollback compatibility. Binding-only activation remains separately held.

## [2.8.1] - 2026-10-27

### Hardening adoption

- **H-PRESETS preparation:** retain structured diagnostic context in its third logger argument for preview-image and moderation failures. Adopt auth 3.0.0 and worker-kit 1.6.0/logger 2.4.0 in the pending release; upstream publication and all existing activation prerequisites remain required.

### Fixed

- Return a generic 503 when preview-image processing is unavailable, including overload,
  binding timeouts and failed response reads. Invalid-image responses remain 400. Both
  failures retain the reserved attempt; existing storage/validation refunds are unchanged,
  and unavailable processing never attaches or stores a preview image.
- Restrict the test loader's `.js` alias to relative source imports so Windows
  dependency paths retain their real filenames. Add a dependency/source-import
  integration check; application behavior and test thresholds are unchanged.

### Security

- Retain the default Discord notification binding for this base release, preserving the Fetch/bearer/payload/retry protocol. The named-provider selection follows as a separate compatible release after Discord provider acceptance.

## [2.8.0] - 2026-10-27

### Added

- Named private `BanContinuity` RPC with canonical hashed requests, transactional active-ban
  snapshots, immutable applied/refused receipts and stable acknowledgement/recovery. DETACH
  preserves only each matched ban's fresh-UUID coverage; ATTACH refuses unconfirmed expansion.
- Per-ban identity memberships and actor-bound confirmation storage in additive migration
  `0016_ban_identity_continuity.sql`, with capacity/null-safe constraints and scheduled bounded
  expiry/acknowledged-terminal cleanup. Apply once before either dependent consumer deployment.

### Security

- Enforce active legacy/member scope in middleware, all five identity-rekey statements and
  approval/Revert conditional SQL while preserving revision/status/snapshot and audit guards.
- Prepare bounded private OAuth session validation after JWT cryptography/revocation and before
  ownership/moderator context. `OAUTH_SESSION_CHECK_ENABLED` remains false in both environments;
  separate activation requires deployed provider, schema and all disclosures. Bot HMAC is unchanged.

### Operations

- Preserve HTTP and cron through the wrapper, add no public continuity route, and keep metadata
  moderation disabled. Consumer verification precedes a later OAuth split/binding activation;
  that activation also requires the documented bounded-RPC/global-cleanup correction.

## [2.7.0] - 2026-10-27

### Added

- A signed bot-only batch lookup returns approved presets in request order, with separate missing
  IDs and request failures. It accepts up to 50 IDs and retains acting-user rate limits.

### Security

- Enforce active-author bans inside approval/revert SQL while preserving revision guards and
  atomic moderation audit rows. Adopt IPv6 /64 grouping without changing service exemptions.
- Reserve submission attempts atomically before moderation, preserving historical row accounting
  and charging spent moderation even when creation fails. Denied admission makes no scorer call.
- Prepare tag and example-link path moderation behind `PRESET_METADATA_MODERATION_ENABLED`.
  The flag remains explicitly `false` until both review consumers are deployed and verified;
  enabling it requires a later activation-only change. URL queries, fragments,
  credentials and hostnames stay outside derived link text; supplied URLs are never fetched.
  When enabled, changed metadata uses the text-edit quota and new snapshots include example links.
  Explicitly recorded snapshot links remain validated and restored even after disabling the flag.
- Retain daily preview slots on decoding/processing failures and timeouts; refund cheap validation
  rejections and proven image-storage/database failures. Unconfirmed database writes retain their
  slot and return a retryable error. Storage/database refunds can permit extra decode work.

### Fixed

- Bound pagination before offset arithmetic, validate effective primary/secondary categories,
  and return the committed auto-vote count after creation.
- Compare image state before attaching/removing previews and clean only objects owned by the
  winning operation. Cleanup remains best-effort across D1/R2 failures.

## [2.6.1] - 2026-10-06

Sprint 26 of the 2026-10-04 remediation plan: deep-dive REFACTOR-001. Internal refactor.

### Changed

- **`expected_status` is checked against `@xivdyetools/types`' `REVIEW_STATUSES`**, the list both
  bots use. The accepted values are unchanged.
- From Sprint 17: tests pin the two 404 bodies moderation-worker tells apart, "Preset not found"
  and a missing route.

## [2.6.0] - 2026-10-06

Sprint 9 of the 2026-10-04 remediation plan (`docs/audits/2026-10-04-i18n/REMEDIATION_PLAN.md`),
in the same PR as discord-worker 5.8.4. MINOR: one additive webhook field. No schema change and no
D1 migration. Merge after 2.5.0 (Sprint 8, PR #256). The order against discord-worker does not
matter: the field is optional, and discord-worker falls back to `previous_values` without it.

### Added

- **`edited_from` on every PATCH notification**: the name, description, tags and dyes that this
  edit replaced, taken from the row the handler read before writing. POST notifications do not
  carry it.
  - It is the diff base. A moderator now sees what this edit changed, including on a pending
    preset's edit and a rejected preset's resubmission, which have no `previous_values`.
  - `preset.previous_values` keeps its meaning: what Revert restores. It can be older than the
    text this edit replaced (approved A, flagged edit B, B approved, flagged edit C: Revert
    restores A), so a consumer labels Revert by what it restores, not as "undo this edit".
  - The dead-letter record still drops the preset text, the new field included (FINDING-017).
  - Only those four fields are carried. A notifying edit that also changes the category,
    secondary categories or example link does not show them in the diff.

## [2.5.0] - 2026-10-05

Sprint 8 of the 2026-10-04 remediation plan (`docs/audits/2026-10-04-i18n/REMEDIATION_PLAN.md`).
MINOR, because clients can see the new 400s. No schema change and no D1 migration.

**Deploy with discord-worker Sprint 9.** The bot can send a repeated dye: `/preset submit`, and
`/preset edit` rebuilding the dye list. Until Sprint 9 checks for that itself, users would see
the generic "Invalid request". **Before deploy, the maintainer runs a read-only query on prod D1**
for presets that already repeat a dye:
`SELECT id, dyes FROM presets WHERE (SELECT COUNT(*) FROM json_each(presets.dyes)) <> (SELECT COUNT(DISTINCT value) FROM json_each(presets.dyes));`
Hand-fix any it finds through `wrangler d1 execute --file`. Until they are fixed, an edit that
keeps the repeat is refused, and a revert to such a snapshot is refused (below).

### Fixed

- **A preset may not repeat a dye** (BUG-010). `[7,7,7]` used to pass the 3-dye floor and dodge
  the duplicate-palette check. POST and PATCH now answer 400 "Each dye may appear only once".
- **A revert checks the snapshot it restores.** If its dyes fail validation — a repeat, the wrong
  count, or a legacy ID — the revert answers 400 `VALIDATION_ERROR` and writes nothing.
  moderation-worker and discord-worker should expect that 400.
- **A `null`, array or scalar JSON body is a 400 `INVALID_JSON`** on POST/PATCH `/presets` and on
  the moderation status and revert routes. It used to be an opaque 500 (BUG-064).
- **Resending a preset's text unchanged does not re-moderate it** (BUG-065). It used to charge
  a text edit and could re-queue an approved preset, or resubmit a rejected one.
- **A failed retention sweep is visible** (BUG-066).
  - `runRetentionJob` names the prunes that failed, and logs at error level.
  - The scheduled invocation now rejects, so the cron run is no longer recorded as a success. Check
    in Cloudflare's Cron Events after deploy that it actually appears as a failure.
- **Re-keying an identity onto itself is a no-op** (BUG-067). It used to delete that user's votes.
- **Name and description minimums count non-space characters** (BUG-068), and **an example link
  with surrounding spaces is accepted**, as normalisation already allowed (BUG-069).

### Added

- **The moderation webhook says whether a notification is an edit**:
  - `is_edit` is true on every PATCH notification and false on POST.
  - `edited_from_status` gives the status the preset had before the edit. It is absent on POST.
  - `preset.previous_values` was already on the wire and is now typed.
  - Additive: current consumers are unaffected.
  - discord-worker Sprint 9 uses these for BUG-003. A consumer may offer Revert only when
    `is_edit` is true, `previous_values` is not null, and `edited_from_status` is `'approved'`.

### Changed

- **A revert snapshot only ever holds approved text.** An owner's edit snapshots `previous_values`
  only when the stored status is `approved`; it stays write-once, and a revert clears it.
  - Before, a flagged edit of a pending or rejected preset snapshotted that unapproved text. Once
    the preset was approved, a Revert could restore it.
  - **Deploy consideration:** every row that holds a snapshot at deploy time predates this rule,
    and the row does not say which state it was taken from. `apps/presets-api/CLAUDE.md` has the
    query that lists them.
  - moderation-worker's review refresh offers Revert on any pending preset with a snapshot. That
    becomes safe once those older rows are gone. It is noted for its Sprint 17.

### Removed

- Test-only `successResponse` / `ApiSuccessResponse` (DEAD-031), the unread
  `ErrorCode.DATABASE_ERROR` (DEAD-032; `BAD_REQUEST` is now read by the body guard), the
  test-only `PresetCategory` / `AuthSource` re-exports (DEAD-033), and a never-taken branch in
  `scripts/migrate-presets.ts` (DEAD-034).

## [2.4.0] - 2026-10-04

Sprint 3 of the 2026-10-03 security audit (`docs/audits/2026-10-03-security`). **Deploy only
together with moderation-worker Sprint 4, in one held-workflow window.** The status and revert
endpoints now fail closed, so the current moderation-worker gets a 409 on every approve, reject
and revert until its Sprint 4 build is live. No schema change; one hand-run data migration
(`0015`) is **required** in the same window. See *Rollout*. Production also gains a daily Cron
Trigger (`23 4 * * *`, 04:23 UTC) that runs the retention sweep; the routeless dev worker runs none.

### Security

- **Moderation acts on the revision the moderator reviewed** (FINDING-017).
  - **Request fields.** `PATCH /moderation/:presetId/status` and `PATCH /moderation/:presetId/revert`
    now take `expected_revision` (the `content_revision` the moderator saw) and `expected_status`.
    The conditional UPDATE binds those caller values instead of the row the handler had just
    read.
  - **Fail closed.** A request without them gets 409 `REVISION_REQUIRED`. A preset that changed
    after the review, or that a concurrent moderator acted on, gets 409 `STALE_REVIEW`. Both
    409s carry a fresh `current { status, content_revision }` (shared `parseReviewBinding` /
    `reviewConflictResponse`), and neither writes a log row.
  - **New `GET /moderation/:presetId`.** It returns the moderator view plus `content_revision`, so
    a stale button can be refreshed. `moderation_status` is derived from status and is
    `flagged` or `unknown`, never a fabricated `clean`.
  - **Notification payload.** The submission notification carries `content_revision`. Text,
    status and revision now all come from a single post-write read, and the notification is
    skipped when that read no longer matches. The dead-letter record keeps the revision.
- **Bans match every identity a session proves** (FINDING-014).
  - `isUserBanned` checks the acting id, the JWT `sub` and its `discord_id` claim against
    `banned_users.discord_id` and `xivauth_id`. A UUID-keyed ban no longer lapses when the
    XIVAuth account links Discord.
  - `PATCH /presets/refresh-author` (called on web sign-in) re-keys a linked account's presets,
    votes and daily counters from the UUID to the Discord id (`identity-rekey-service.ts`):
    - in one batch, idempotent;
    - duplicate votes are collapsed, and `vote_count` is corrected;
    - every statement is guarded against an active ban, so a banned identity is never re-keyed
      and an unban still restores its presets.
- **No scorer, no auto-approve** (FINDING-019). Without `PERSPECTIVE_API_KEY`, new presets and
  text edits are queued for review (method `unscored`) instead of being approved on the local word
  list alone. Production has the key, so it is unaffected. This is the presets-api half of
  DEPRECATIONS.md's blocking step before the key is deleted.
- **Example links and author names** (FINDING-016).
  - `example_link` is rejected when it carries control, bidi or invisible characters, and is
    stored as its normalized `href`.
  - `author_name`, which comes from the token, has those characters stripped (a ZWJ between
    emoji survives) on create, on `refresh-author` and in notifications.
- **Image moderation is audited** (FINDING-020). Preview-image approve and reject write an
  `image_approve` / `image_reject` `moderation_log` row in the same batch as the conditional
  UPDATE, gated on `changes() > 0`, so a stale review writes neither.
- **Retention** (FINDING-005).
  - `pruneModerationRecords` runs on the moderation write paths, best-effort, and in the daily
    retention job (see Added):
    - lifted bans are deleted 90 days after `unbanned_at`;
    - `ban`, `unban`, `hide` and `restore` log entries are deleted after 12 months;
    - every other log entry lives as long as its preset.
  - `DELETE /presets/:id` deletes the preset's log rows in its batch.
  - These are the periods the Sprint 5 policy amendment will publish (`LIFTED_BAN_RETENTION_DAYS`,
    `USER_ACTION_LOG_RETENTION_MONTHS`).
- **Webhook secret floor** (FINDING-027). A production `INTERNAL_WEBHOOK_SECRET` under 32
  characters is reported as an env-validation warning, never as a fatal error. This mirrors
  discord-worker 5.7.2.
- **Retired origin** (FINDING-006). `https://xivdyetools.projectgalatine.com` is out of
  `ADDITIONAL_CORS_ORIGINS`, and a test pins the exact list.
- **Retired custom domain.** The maintainer removed `api.xivdyetools.projectgalatine.com` in the
  dashboard on 2026-10-05, so its route line is gone from `[env.production]`. A deploy re-attaches
  every custom domain listed there. A test pins `api.xivdyetools.app` as the only route.
- **Workers Logs pinned off** (FINDING-022). `[observability] enabled = false` is set in both
  `wrangler.toml` blocks, and asserted with no `logpush` or `tail_consumers`.

### Added

- **Daily retention job** (FINDING-005 / FINDING-017). A production-only Cron Trigger
  (`[env.production.triggers]`, `23 4 * * *`, UTC) runs a new `scheduled` handler
  (`src/retention-job.ts`) once a day. It runs all three prunes - `submission_events` (30 days),
  `failed_notifications` (30 days after resolution, 90 days unresolved) and the moderation
  records (lifted bans 90 days after the unban, `ban` / `unban` / `hide` / `restore` log rows
  12 months) - each isolated with `Promise.allSettled`, so one failing does not stop the others.
  It logs counts and error names only.
  - **Why.** The prunes ran only lazily on write paths, so with no traffic a period was never
    enforced, and moderation-worker's direct-D1 ban / unban and auto-approvals never reached
    `pruneModerationRecords` at all. Every period the privacy documents promise now holds within a
    day. The lazy write-path prunes are unchanged.
  - The default export is still the Hono app, now with `scheduled` assigned onto it
    (`Object.assign(app, { scheduled })`), so `app.request` / `app.fetch` are unchanged.
  - `pruneSubmissionEvents` is exported for the job.

### Rollout

Run after the deploy, in the same window, from `apps/presets-api`. One hand-run statement, in
`migrations/0015_rewrite_legacy_dead_letters.sql`. **Required:** the bot privacy policy already describes
these rows as holding only the preset id, the error and timestamps, and unresolved legacy rows would
otherwise keep the author id, name and preset text until they age out (90 days).

Rows written before 2026-08-30 (commit `780cf992`, FINDING-017 of the 2026-08-29 audit) still hold the
whole notification (author id, author name, preset text) in `failed_notifications.payload`. This
rewrites them in place to the reduced `{ type, preset_id, moderation_status? }` shape and skips
anything already reduced or unparsable. It is idempotent
(`tests/services/failed-notifications-legacy-rewrite.test.ts` runs the file against SQLite):

```bash
wrangler d1 execute xivdyetools-presets --env production --remote --file=migrations/0015_rewrite_legacy_dead_letters.sql
```

(`json_patch` drops a null `moderation_status`, which is what a legacy preview-image row has.) Verify
with `SELECT COUNT(*) FROM failed_notifications WHERE CASE WHEN json_valid(payload) THEN json_extract(payload, '$.preset.id') IS NOT NULL ELSE 0 END`:
it should return 0.

### Tests

- The retention job (all three prunes run, one throwing does not stop the others, `ctx.waitUntil`),
  the wrangler cron invariant, and the one-off dead-letter rewrite (real SQLite).
- Revision binding for status and revert, re-keying, retention, image audit, and text safety all
  run against the real-SQLite harness. They include injected races between read and write, and an
  injected ban between the ban check and the re-key batch.
- `migration-trigger-parity.test.ts` pins migration 0014's trigger to `schema.sql` (FINDING-031).
- 936 tests in total.

## [2.3.6] - 2026-09-17

### Fixed

- **`reserveDailyEvent`'s overshoot check had no deterministic tie-break** (BUG-015 fix round 2, 2026-09-16 PR review). It counted ALL of today's rows for the user + kind, not just the ones at or before its own reservation — with one slot free and two or more concurrent requests, every single one observed `limit - 1 + N > limit` and every one refused; nobody got the slot. `getEventCountToday` gained an optional trailing `upToId` parameter (`AND id <= ?`, bound after the date range) that `reserveDailyEvent` now passes its own row id through, so the count becomes "this reservation's position in insertion order": exactly one concurrent caller lands at or below the cap and wins, the rest lose, the same as if they had arrived one at a time. The pre-existing 4-arg call site is unaffected — `upToId` is opt-in.

### Changed

- `src/middleware/body-validation.ts`'s two guards (SEC-003 JSON depth, SEC-004 body size) are now `@xivdyetools/worker-kit`'s `bodyGuards()` factory (REFACTOR-009) — this module supplies only the 100 KB cap, the `PAYLOAD_TOO_LARGE` 413 / `BAD_REQUEST` 400 envelopes, and the preview-image upload's exemption (its own 5 MB cap, `VALIDATION_ERROR` 400, and skipping the JSON depth check). `isPreviewImageUpload` and `PREVIEW_IMAGE_CONTENT_TYPES` stay local. No response byte changed; both existing middleware test files pass unchanged (`docs/audits/2026-09-16-deep-dive/`).
- `sniffImageType` (`src/services/preview-image-service.ts`) now calls `@xivdyetools/worker-kit/image-sniff`'s shared sniffer instead of carrying its own magic-byte table (REFACTOR-008), keeping this route's pre-filter to exactly `png`/`jpeg`/`webp` — a GIF or BMP still returns `null`, as it always has. No response byte changed (`docs/audits/2026-09-16-deep-dive/`).

### Documentation

- `docs/projects/presets-api/rate-limiting.md`: split the "Daily quotas" row of the Failure Behavior table — `submission` (`checkSubmissionRateLimit`) still fails closed, but `text_edit` / `flagged_edit` / `preview_upload` (`reserveDailyEvent`) fail *open* on a D1 error, logging a `[BUG-015]` warning rather than 500ing a mutation over a hand-run migration missing in a given environment; softened the paragraph beneath it (the "never fail a mutation that already landed" claim only holds for `submission`'s post-mutation `recordSubmissionEvent` write — the three reserve kinds insert *before* the mutation they gate); and documented the new row-id tie-break in the reserve-then-act trade-offs paragraph. `docs/projects/presets-api/database.md`: `banned_users.discord_id` is the resolved acting-user id — a Discord snowflake, or the oauth `sub` UUID (lowercase) for an XIVAuth-only account — not always a snowflake (BUG-001 path (a)).

## [2.3.5] - 2026-09-17

### Fixed

- `PATCH /presets/refresh-author` no longer binds an unset display name straight to D1. `userName` is optional on `AuthContext` (no `X-User-Discord-Name` header on the bot path, or a JWT with neither a `username` nor a `global_name` claim), and an `undefined` bind threw an opaque 500. A refresh with no name now returns 400 instead (BUG-014, `docs/audits/2026-09-16-deep-dive/`).
- The `text_edit` / `flagged_edit` / `preview_upload` daily caps were check-then-insert: a separate count followed later by an append-only insert let concurrent requests at cap-1 all pass the check before any of them recorded, overshooting the cap. A new `reserveDailyEvent` (`services/rate-limit-service.ts`) inserts the event row first, counts today's rows for that user + kind including the new one, and self-deletes on overshoot — closing the race the same way the `submission` cap's own overshoot guard already did for its shape. The three call sites in `handlers/presets.ts` now reserve before acting and release the reservation if the UPDATE / R2 write it gated goes on to fail. Either D1 step failing (the INSERT, or the COUNT after a successful INSERT) now fails OPEN — logs a warning and lets the request proceed unmetered — matching the pre-existing best-effort contract on the append-only quota log, rather than 500ing the user's edit if a hand-run migration is missing in a given environment (BUG-015, `docs/audits/2026-09-16-deep-dive/`).

### Changed

- `tests/middleware/ban-check.test.ts` no longer drives its "banned" cases through the shared D1 mock's identity-blind `_setBanStatus`, which answered "banned" for any bound value and so could never have caught a wrong-identity bind. The banned cases now use a scripted row keyed on the exact bound value, with a new case for a JWT `sub` UUID (an XIVAuth-only account) and its inverse (BUG-043, `docs/audits/2026-09-16-deep-dive/`).
- `middleware/ban-check.ts`'s `isUserBanned` JSDoc now documents what `banned_users.discord_id` actually holds: the resolved acting-user id (the `discord_id` claim, or the XIVAuth JWT `sub` UUID when an account has none), not always a Discord snowflake. No query change — moderation-worker's ban writer (Sprint 6) stores that same resolved value, so both sides already agree (BUG-001 path (a), coordinator ruling, `docs/audits/2026-09-16-deep-dive/`). The same JSDoc now also names a residual this shape leaves open: linking a Discord account to a previously XIVAuth-only one re-keys `resolveJWTUserId`'s return value, so a UUID-keyed `banned_users` row stops matching and the ban is shed — comment-only, not fixed here.

## [2.3.4] - 2026-09-16

### Removed (2026-09-15 dead-code audit)

- `truncateUnicodeSafe` (`src/services/moderation-service.ts`) — surrogate-pair-safe truncation helper with no production caller; nothing in the moderation pipeline truncates a string before logging/storing it. Only its dedicated unit tests exercised it. Removed 9 source lines (function + JSDoc) and 38 test lines (`tests/services/moderation-service.test.ts`, describe block + import specifier). See docs/audits/2026-09-15-dead-code/findings/DEAD-013.md.
- `duplicateResponse` (`src/utils/api-response.ts`) — 409/DUPLICATE_RESOURCE response helper with no production caller; every live duplicate-preset 409 is built inline at its call sites in `handlers/presets.ts` and `handlers/moderation.ts` instead of through this helper. Removed 3 source lines (function + JSDoc) and 9 test lines (`tests/utils/api-response.test.ts`, test case + import specifier). See docs/audits/2026-09-15-dead-code/findings/DEAD-014.md.
- `VoteRow` (`src/types.ts`) — orphan type with no D1 query or runtime source import; only its own test constructed and asserted against it. Removed 5 source lines (interface) and 9 test lines (`tests/types.test.ts`, test case + import specifier). See docs/audits/2026-09-15-dead-code/findings/DEAD-015.md.

## [2.3.3] - 2026-09-15

### Fixed

- Moderator status changes and reverts now compare the captured content revision at the final write; reverts also compare the exact saved snapshot. Stale actions return 409 and cannot overwrite a newer hide, flag, rejection or edit, or insert an audit entry for an action that never happened. Successful changes and their audit log remain atomic (FINDING-005). Requires migration 0014 from 2.3.2 before deployment.

## [2.3.2] - 2026-09-15

### Fixed

- Owner edits now check both ownership and the content revision at the final database write. Concurrent moderation or another owner edit returns 409 without replacing the newer decision, including same-millisecond changes and status changes that return to their original value (2026-09-15 security audit, FINDING-004).
- Migration `0014_add_content_revision.sql` adds a database-owned revision and trigger covering content, ownership, moderation and revert snapshots from every writer. Votes and preview-image operations do not invalidate content edits. Apply the migration before deploying this version.

## [2.3.1] - 2026-09-15

### Fixed

- Preview-image moderation now requires the reviewed `preview_image_key` and applies only while that exact image is pending. Replaced or already-decided images return 409; unversioned requests fail closed. Rejecting a stale action cannot delete the newer R2 object (2026-09-15 security audit, FINDING-002). Deploy before the Discord producer update; old buttons will require a fresh review notification.

## [2.3.0] - 2026-09-02

### Fixed — 2026-09-02 deep-dive audit, Sprint 8

- **A moderator status change can no longer 500 and lose its own audit row** (BUG-041). A transition
  *into* the partial unique index (`flagged`/`rejected` → `approved`/`pending`) can collide with a
  preset that took the same `dye_signature` while this one sat outside it. Neither moderation batch
  had any recovery, so the moderator got an opaque 500 **and** the batched `moderation_log` row
  rolled back with it — the action left no trace at all. Both routes now answer the 409 the submit
  and edit paths have answered since BUG-003, naming the preset in the way.
- **A text-only resubmission explains itself** (BUG-041). The existing recovery could only identify
  the colliding preset when the *request* carried a dye list, so `PATCH` of a name/description on a
  rejected preset (which flips it to `pending`, back into the index) returned a bare
  "This dye combination already exists" — naming a field the author never touched, with no way to
  see what was in the way and no way to resubmit. The signature is on the row; it is used now.
- **The bots no longer throttle each other** (BUG-044). Every request over a Service Binding shared
  one 100/min bucket: neither bot sends `CF-Connecting-IP`, so `getClientIp` returned the literal
  `unknown`, and the limiter sits ahead of `authMiddleware` so there was no authenticated bypass.
  At ~1.7 requests/second aggregate, `/preset` commands began 429-ing each other across guilds.
  Rate limiting is now two layers: an IP-keyed gate on `/api/*` before auth, and a per-acting-user
  gate after it. Service Binding traffic — which has no client IP, and whose `unknown` bucket *was*
  this bug — skips the first and is limited per Discord user by the second.
- **A caller can no longer choose its own rate-limit bucket** (pre-merge review of BUG-044). The
  first fix for the above keyed the public limiter on `X-User-Discord-ID` whenever it was
  snowflake-shaped. That header is caller-supplied and the limiter is mounted eleven lines ahead of
  `authMiddleware`, so nothing had verified it at key-computation time: an anonymous client could
  mint a fresh 100/min bucket per request by incrementing a header, removing the per-IP ceiling
  entirely. The bucketing key is the IP again, and never anything else; per-user fairness now comes
  from the post-auth layer, which reads the identity the v2 HMAC signature established rather than
  the raw header.
- **The daily submission quota agrees with itself** (BUG-042). `POST /presets` reported
  `remaining_submissions` from the deletable row count while the limiter gating the next request
  uses `max(rows, append-only events)`. Submit 3, delete 3, submit a 4th: the 201 said 9 remaining,
  `GET /presets/rate-limit` said 6, and the user was refused at 6. The same variable is the
  concurrency-rollback guard, so that under-triggered for exactly the deleting user
  `submission_events` exists to catch.
- **A stalled image decode fails instead of hanging** (BUG-045) — the image-worker call was the only
  outbound fetch here without an `AbortSignal`.
- **`has_more` no longer promises a page that is not there** (presets-api-08). It was measured on
  the post-filter preset count, and unparsable rows are dropped — so one corrupt row on the last
  page made the client fetch the next page, receive `[]` with the same `total`, and loop for ever.
- **A database incident no longer reads as "the queue is clear"** (presets-api-07).
  `listFailedNotifications` swallowed every D1 error into an empty array and answered HTTP 200. The
  pre-migration-0005 case it was written for is kept; everything else is a 500, which is what the
  sibling `resolveFailedNotification` already did.
- **Re-queueing a preset is logged as `requeue`, not `approve`** (presets-api-02) — `pending` was
  the only status that could reach the fallback, so the audit trail recorded an approval for an
  action that pulled a preset *out* of public view. No migration: `moderation_log.action` is a bare
  `TEXT` column.
- **The daily cap is interpolated, not hardcoded** (presets-api-15) — `DAILY_SUBMISSION_LIMIT` was
  imported and then written as a literal `10` in three user-facing places.

### Changed

- **⚠️ Production now refuses to start without `INTERNAL_WEBHOOK_SECRET`, `DISCORD_WORKER`,
  `IMAGE_WORKER` and `THUMBNAILS`** (BUG-043). Missing any of them made every moderator
  notification resolve as *success* — no throw, so the caller's `.catch(storeFailedNotification)`
  never ran and nothing reached the dead-letter queue either. Flagged submissions silently stopped
  arriving in the moderation channel while `GET /moderation/failed-notifications` stayed empty.
  `validateEnv`'s production block was written for exactly this degrade-silently class and did not
  cover the notification or image paths. **Check these are set before deploying.**
- **⚠️ One error envelope for the whole worker** (REFACTOR-003). The `requireAuth` /
  `requireModerator` / `requireUserContext` guards returned `{error: 'Unauthorized', message}` — no
  `success` field, and a human-readable string where every other route returns an `ErrorCode`.
  Those are the worker's most common rejections, so a client could not switch on `error` reliably.
  They now use the canonical helpers: `{success: false, error: 'UNAUTHORIZED' | 'FORBIDDEN' |
  'VALIDATION_ERROR', message}`. **A client matching on the old strings needs updating.**
- The public rate-limit key prefix is `public:` rather than `public:ip:`, since not every key is an
  IP any more. Deploying resets the in-flight 60-second counters once.

### Added

- `tests/middleware/rate-limit-binding.test.ts` covers two distinct bot users getting two buckets,
  the IP fallback, and a junk `X-User-Discord-ID` being ignored. The old suite drove a single
  synthetic key, so the sharing was invisible.

## [2.2.1] - 2026-09-02

### Fixed

- The revived "still returns 201 when the notification call fails" test now asserts the
  dead-letter write it is really about. Deleting the whole `.catch` that calls
  `storeFailedNotification` left both this file and the full app suite green, so the test
  could not fail and BUG-015's persistence path had no coverage at all. It now asserts the
  `INSERT INTO failed_notifications`, verified by mutation.

### Fixed

- The four permanently-skipped tests in `tests/handlers/presets.test.ts` (DEAD-012). All were
  marked "requires Cloudflare Workers" because the submit route hands its notification to
  `c.executionCtx.waitUntil` — solvable in-process by passing a mock `ExecutionContext` as
  `app.request`'s fourth argument, which a sibling test in the same file already did.
  - Two were duplicates and are gone: the skipped "create preset with valid data" was superseded
    by the `mock executionCtx` test immediately below it, and "attempt notification when
    DISCORD_WORKER is configured" by "notify Discord worker when configured and content is
    flagged", which actually asserts the fetch.
  - Two now run and assert something: the unconfigured case binds a spy worker with no
    `INTERNAL_WEBHOOK_SECRET` and asserts it is **never** called (the real guard at
    `notification-service.ts:173`), and the failure case asserts the fetch happened and the
    response is still 201. That one mocks a **4xx**, not 5xx — `notifyDiscordBot` retries server
    errors three times with real backoff sleeps, which blows the 5 s test timeout.

### Removed

- Three generic validators — `validateStringLength`, `validateArray`, `validateEnum`
  (`services/validation-service.ts`) — and two unused type aliases, `ModerationStatus`
  (same file) and `ErrorCodeType` (`utils/api-response.ts`). Dead-code sweep
  (`docs/audits/2026-09-01-dead-code`, DEAD-010): 108 lines with no call sites and no tests
  either. The per-field validators further down the same file are what the handlers use.
- `scripts/migrate-dyes-to-stainids.ts` (DEAD-013) — the one-shot stainID migration it existed for
  ran 2026-08-28 and was re-verified 2026-09-01 (0 legacy IDs across all 16 production rows). It is
  removed together with the client-side fallback it unblocked (web-app DEAD-007), so neither half
  of a retired ID space outlives the other. `scripts/migrate-presets.ts` (`db:seed`) is unaffected.
- `notifyModerators` and its `ModerationAlert` type (`services/moderation-service.ts`, DEAD-009 /
  PAPI-16) — 88 lines of webhook + owner-DM notification with **no caller**, plus the four `Env`
  fields only it read: `MODERATION_WEBHOOK_URL`, `OWNER_DISCORD_ID`, `DISCORD_BOT_TOKEN` and
  `DISCORD_BOT_WEBHOOK_URL` (that last one was read nowhere at all). Its ~197-line test block went
  too. Flagged-content notification runs through moderation-worker and the announcement webhook.
  `PERSPECTIVE_API_KEY` in the same file is live and untouched.
  **Deploy step:** delete the three orphaned production secrets once a day of clean tail confirms
  nothing reads them — `wrangler secret delete <NAME> --env production` from `apps/presets-api`
  (`docs/operations/POST_MERGE_CHECKLIST.md` §3).
- `checkBanStatus` and `requireNotBannedCheck` (`middleware/ban-check.ts`, DEAD-011) — the two
  unused alternatives to the mounted `requireNotBanned` middleware, 61 lines. Ban enforcement is
  unchanged: `requireNotBanned` is still registered per router for every mutating method on
  `handlers/presets.ts` and `handlers/votes.ts`, which is the arrangement FINDING-017 put in place
  so no write route can forget it. The shared `isUserBanned` / `bannedResponse` /
  `banLookupFailure` helpers and their fail-closed behavior are untouched.
- The `PresetSubmitResponse` and `PresetEditResponse` re-exports from `src/types.ts` (DEAD-019) —
  the only two names in that `@deprecated` block with no importer. Fifteen re-exports remain; the
  block's "removed in the next major version" promise is still outstanding for those.

This app is now gated on the monorepo's `knip` dead-code check (`pnpm run lint:dead`, folded into
`lint`; root `knip.jsonc`). It immediately caught one more: `createMockRequest`
(`tests/test-utils.ts`), a request-builder test helper with no importer across the suite.

### Changed

- **Schema: `moderation_log.preset_id` is nullable and the table carries `target_discord_id`** (docs/audits/2026-08-29-security, FINDING-018 — migration `0013_moderation_log_user_actions.sql`, **hand-run**, see its header). A ban is a user-level action with no preset, so `preset_id NOT NULL` made it impossible to log one: `xivdyetools-moderation-worker` wrote `banned_users` and flipped the author's `approved` presets to `hidden` without leaving a single row here, and a moderator looking at `GET /api/v1/moderation/:presetId/history` had no way to see why a preset had disappeared from the gallery. The rows are written by moderation-worker 1.6.0 itself, in the same atomic batch as the ban — one `ban` / `unban` per user action plus one `hide` / `restore` per preset it actually flips — so **no presets-api code changed and no presets-api deploy is required**; run the migration before deploying moderation-worker 1.6.0. Reading side effects: `/moderation/:presetId/history` (filters on `preset_id`) now also returns the `hide` / `restore` rows that explain a hidden preset, and `/moderation/stats`'s `actions_last_week` counts the ban-related rows like any other. Existing rows are unchanged — the rebuild copies every one of them, `target_discord_id` is NULL on all of them, and the three indexes are re-created. `@xivdyetools/types`' `ModerationLogEntry` still types `preset_id` as `string` and `action` as the five old values; widening it is tracked separately.

## [2.2.0] - 2026-08-30

Security audit remediation (docs/audits/2026-08-29-security, Sprint 1: FINDING-004 / 005 / 006 / 010 / 011 / 013 / 015 / 016 / 017 / 023). Minor bump: anonymous responses lose `author_discord_id` and gain nothing; authenticated (web) responses gain `is_owner`; the v1 bot signature (`X-Request-Signature`) is no longer accepted — only `X-Request-Signature-V2`; a new `text_edit` daily cap applies before every name/description edit is moderated; content moderation now fails closed when Perspective cannot answer. **Apply migration `0012_submission_events_text_edit.sql` before deploying; at worst right after — the text-edit cap is inert until it is applied, and nothing else depends on it.** See Deploy notes.

### Fixed

- `scripts/migrate-dyes-to-stainids.ts` no longer wraps its output in `BEGIN TRANSACTION` / `COMMIT`. D1 rejects explicit transaction statements outright ("use the state.storage.transaction() APIs instead of the SQL BEGIN TRANSACTION or SAVEPOINT statements"), so the generated file failed before touching a row on the 2026-08-28 production run; a `wrangler d1 execute --file` batch is atomic on its own. The production rewrite (16 presets) was applied with the two statements stripped and verified (no legacy itemIDs left, every `dye_signature` consistent).

### Security

- **An owner edit no longer re-queues a preset or notifies moderators without a cap** (docs/audits/2026-08-29-security, FINDING-004 — the gap FINDING-008's flagged-edit cap left open). `PATCH /api/v1/presets/:id` wrote **every** edit of a non-approved preset back as `pending` and, because the notification was gated on that value, fired one moderation-channel embed per request claiming `moderation_status: "flagged"`. Only an edit that itself tripped moderation was capped, so `PATCH {"tags":["a"]}` on the caller's own pending preset was an uncapped moderation-channel ping (bounded only by the 100/min per-IP limiter) that cost no quota, ran no Perspective call and recorded no `submission_events` row — and a moderator-**rejected** preset was flipped back to `pending` on any edit at all, re-entering the queue with its rejected text unchanged, while a `flagged` one silently lost its flag.

  Now one function — `ownerEditOutcome()` in `handlers/presets.ts` — carries the whole four-status rule, and the only status an owner edit can write is `pending`: both permitted transitions move a preset *into* the review queue, never out of one. An **approved** preset whose new name/description trips moderation drops to `pending`. A **rejected** preset whose name or description is edited returns to `pending` and is put in front of a moderator — that edit *is* the resubmission, since the web app's "Resubmit" button just reopens the edit form (`my-submissions-modal.ts`, documented in `docs/user-guides/web-app/community-presets.md`); leaving it `rejected` would have applied the edit, toasted "changes saved" and shown no moderator anything. `pending` and `flagged` are never written — a flag is the moderator's alone — and `hidden` still 403s. Moderators are notified exactly when that rule queues something for them: text this edit flagged, or new text on a `pending` or `rejected` preset. Tag / dye / category / example-link edits and text re-sent unchanged notify nobody and change nothing in any status, and no edit of a `flagged` preset ever does. **Every** notification — resubmissions included — now passes `checkDailyEventLimit(…, 'flagged_edit')` (`DAILY_FLAGGED_EDIT_LIMIT` = 10/UTC day, existing 429 envelope, nothing persisted on refusal) and records a `flagged_edit` row, so a rejected preset can be resubmitted at most 10 times a day; same event kind, so no migration. A clean text edit that is merely still queued is sent as `moderation_status: "clean"` instead of `"flagged"`. The response's `moderation_status` now reports the status the preset is actually in and is **present only when that is `"approved"` or `"pending"`** — a resubmitted preset reports `"pending"`, and an edit that leaves a preset `rejected` or `flagged` omits the optional field entirely (`preset.status` carries it) rather than claiming `"pending"` as it always did before. The published `PresetEditSuccessResponse.moderation_status?: "approved" | "pending"` contract is therefore unchanged, and clients that branch on `=== "pending"` are unaffected. `previous_values` write-once snapshot semantics (BUG-052 / PRESETS-CRITICAL-004) are unchanged.

- **Content moderation fails closed, and the Perspective call is capped per user before it is made** (docs/audits/2026-08-29-security, FINDING-005). A Perspective call that produced no usable verdict — non-OK status **including 429**, the 5 s timeout, a thrown fetch, an unparsable body — returned `null`, and `moderateContent` read `null` as "clean, checked locally": `{ passed: true, method: "local" }`. Perspective's default quota is about **1 QPS** and the local fallback word list has a **single** entry, so a burst of submissions or name/description edits auto-approved everything behind the first 429 with effectively no filter at all. Worse, the call ran before any per-user cap: `DAILY_FLAGGED_EDIT_LIMIT` is charged *after* moderation and only to an edit that reaches a moderator, so edits that moderation cleared — and every edit of an already-judged (`rejected` / `flagged`) preset, which that cap never charged — cost nothing and were bounded only by the 100/min per-IP limiter. One account could hold Perspective at its quota all day.

  Now, when `PERSPECTIVE_API_KEY` is configured, a call that cannot answer resolves to a third outcome — `{ passed: false, method: "perspective_unavailable" }` — and **every caller treats it exactly as flagged content**: a submission is persisted `pending` and sent to the moderation channel (`moderation_status: "flagged"`), and an edit takes the write-once `previous_values` snapshot, moves an **approved** (or **rejected**) preset to `pending`, and notifies moderators subject to the existing flagged-edit cap. A `flagged` preset still keeps its status and still notifies nobody (FINDING-004). With **no** key configured — dev, tests — nothing changes: the local list alone decides. And `PATCH /api/v1/presets/:id` now checks a new per-user daily cap **before** calling `moderateContent`, for every preset status: `DAILY_TEXT_EDIT_LIMIT` = 30 name/description edits per UTC day, recorded as a new `submission_events` kind `text_edit` (**needs migration `0012`**, see Deploy notes), refused with the existing 429 envelope (`error: RATE_LIMITED`, `remaining`, `reset_at`) before any Perspective call or write. The slot is charged where the call is spent rather than after a successful UPDATE — otherwise a user already sitting on the flagged-edit 429 could loop text edits and never be counted. A tag / dye / category / example-link edit is never moderated and so costs no slot. Decision recorded in `docs/architecture/security-trade-offs.md` → "Content moderation fails closed".

- **The Perspective API key travels in a header, and the text is not retained** (docs/audits/2026-08-29-security, FINDING-006, code half). The key was interpolated into the request URL (`?key=…`), which puts a live credential into every proxy, CDN and access log between this Worker and Google; it is now sent as `x-goog-api-key` and the URL carries no query string. The request body also had no `doNotStore`, so the user-typed preset name and description Perspective was asked to score could be retained by Google for research — the body now sets `"doNotStore": true`. The 5 s `AbortSignal.timeout` is unchanged. (The other half of FINDING-006 — naming Google/Perspective as a recipient in the web app's privacy guide, which claims to be the complete list — is a `web-app` change and is not in this release.)

- **⚠️ Response-shape change: `author_discord_id` is no longer published to anonymous callers** (docs/audits/2026-08-29-security, FINDING-016). `rowToPreset()` put the author's Discord snowflake on every serialized preset, and the gallery's listing, `?search=` / `?category=` filtering, `/featured` and `GET /presets/:id` are all anonymous routes — so any visitor (or scraper) of `api.xivdyetools.app` collected the Discord id of every author who had ever submitted a preset, ready for cross-referencing and unsolicited DMs. Only privileged consumers ever needed it: the web app's edit form uses it for its owner check on an authenticated page, and the bots use it behind HMAC. The privacy guide promises the display name, not the id.

  One serializer now stands between a preset and an HTTP client — `toPublicPreset(preset, viewer)` in `services/preset-service.ts`, applied by every route in `handlers/presets.ts` that returns a preset (list, `/featured`, `/mine`, `GET /:id`, the `POST` 201 and its duplicate answers, the `PATCH` 200). An **anonymous** response carries no `author_discord_id` key at all and no `is_owner` (`author_name` is unchanged and remains the author identity the gallery shows). A **web (JWT)** response gains `is_owner: boolean` and carries `author_discord_id` only when the preset is the caller's own or the caller is a moderator (`MODERATOR_IDS`). **Bot (HMAC)** responses and the moderator-only routes under `/api/v1/moderation/*` are untouched — discord-worker and moderation-worker run their own owner checks on the id — as are the server-to-bot `notifyDiscordBot` payloads. No client change is required: the owner still receives their own id, so `preset.author_discord_id !== user.id` in the web app's edit form keeps resolving correctly (a non-owner now compares `undefined`, which is still "not the owner"); `is_owner` is the field new client code should read.

- **⚠️ Response-shape change: dead-letter rows keep the preset id, not the notification; both retention tables are pruned by age and cascade on delete** (docs/audits/2026-08-29-security, FINDING-017). `storeFailedNotification()` stored `JSON.stringify(payload)` — the author's Discord snowflake, their display name and the whole preset (name, description, dyes, tags) — every time a moderation embed exhausted its retries. No `DELETE` against `failed_notifications` or `submission_events` existed anywhere in the worker, so those rows outlived the preset, the author's deletion request and the moderator who resolved them, and the bot's privacy policy had no retention line for either table.

  The dead-letter row now holds only `{ type, preset_id, moderation_status? }` — produced by the single writer `toDeadLetterRecord()`, so a future call site cannot re-introduce the content — while `error`, `attempts`, `created_at` and `resolved_at` (everything triage actually uses) are unchanged. Both tables are pruned by age, since this worker has no cron trigger. Dead letters: resolved rows older than `FAILED_NOTIFICATION_RESOLVED_RETENTION_DAYS` = 30, unresolved rows older than `FAILED_NOTIFICATION_UNRESOLVED_RETENTION_DAYS` = 90 — swept from four places, because the dead-letter *write* is by design rare (a notification has to exhaust every retry) and the window above is a promise the policy now makes: `storeFailedNotification()`, both moderator paths (`GET /moderation/failed-notifications` and the resolve `PATCH`), and every `POST /api/v1/presets` via `waitUntil`, off the response path. `submission_events`: rows older than `SUBMISSION_EVENT_RETENTION_DAYS` = 30, on `recordSubmissionEvent()`. The prunes are age-based only — never narrowed by user or kind, and 30 days outside the UTC day every daily cap counts — so FINDING-008's rule that no user action deletes a quota row still holds. A prune runs **before**, and never inside, the `db.batch` that writes the row it is making space for: a D1 batch is atomic, and housekeeping must not be able to discard the dead letter (or the append-only quota row) it was tidying up for. Failures are swallowed and logged at `warn` with a count and nothing else. `DELETE /api/v1/presets/:id` deletes the preset's dead letters in the same batch as the votes and the preset itself. **`GET /api/v1/moderation/failed-notifications` changes shape**: each row is now `{ id, type, preset_id, moderation_status?, error, attempts, created_at, resolved_at }` instead of the raw row with its `payload` string, which also stops rows written before this release from re-publishing their author id and preset text while they age out. No consumer outside this worker reads that endpoint (the moderation-worker and discord-worker never call it). No migration: the `payload` column stays, it simply holds less.

- **Bot requests must now carry the v2 signature, and a nonce is single-use** (docs/audits/2026-08-29-security, FINDING-015, presets-api half). `authMiddleware` verified `X-Request-Signature-V2` when the header was present but fell back to v1 (`timestamp:userId:userName`, 5-minute window) when it was **absent** — and v1 binds nothing about the request: not the method, not the path, not the body. Anyone holding a single captured v1 tuple could therefore strip the v2 header and replay it against any route, with any method and any body, as that user for five minutes. The v2 nonce (`X-Request-Nonce`) was bound into the signature but never checked for reuse anywhere, so a captured v2 request could likewise be replayed verbatim for its 60 s window.

  v1 acceptance is gone: a bot request without a valid `X-Request-Signature-V2` is unauthenticated whatever `X-Request-Signature` carries, and gets the same 401 (unchanged envelope) an invalid signature has always produced. **No client change is required** — both bots have sent v2 alongside v1 since 2026-08-21 and were deployed on it on 2026-08-28; discord-worker and moderation-worker keep sending the now-ignored v1 header until a later sprint removes it along with the `verifyBotSignature` export in `@xivdyetools/auth`. Once a signature verifies, the nonce must be non-empty, at most 64 characters and `[A-Za-z0-9._-]` (the bots send a UUID) or the request is refused, and it is then recorded in the already-bound `TOKEN_BLACKLIST` KV namespace under a `botnonce:` prefix with a 120 s TTL (2× the signature window; KV's minimum is 60 s) — a second sighting of the same nonce is refused. No new namespace and no `wrangler.toml` change; nothing is written before a signature verifies, so an unauthenticated caller cannot fill the namespace. The replay cache is **best-effort**: KV is eventually consistent, so cross-colo detection is not guaranteed and the 60 s signature window remains the primary bound; a KV error — or the binding being absent, as in dev and tests — skips the *replay* check (logged, without the nonce) and never the signature check or the nonce format check. The JWT (web) path is untouched.

- **The request logger no longer collects the User-Agent header** (docs/audits/2026-08-29-security, FINDING-010). `loggerMiddleware({ ..., logUserAgent: true })` put every caller's User-Agent into the "Request started" log context on every request; worker-kit's own default is `false`, and nothing here ever consumed the value. The web privacy guide promises the server "discards everything about the request" — this field was the one exception. `logUserAgent` is no longer set, so the worker-kit default applies. The same finding's other half lived in `@xivdyetools/worker-kit` itself: the public rate limiter's fail-open log line carried the raw client IP. `@xivdyetools/worker-kit` 1.2.0 replaces it with a non-identifying bucket-class `keyScope` (`public:ip` here); this worker picks it up via `workspace:*` with no code change of its own.

- **`console.*` is gone from this worker's source — every log line now goes through the structured request logger, and none of them carry a name** (docs/audits/2026-08-29-security, FINDING-011). Roughly 30 `console.error` / `console.warn` / `console.info` / `console.log` call sites bypassed the redacting worker-kit logger entirely; two of them (`handlers/presets.ts`'s Discord-notification-failure paths) logged the submitter's own preset name (`name="${preset.name}"`) alongside the id. Every conversion follows the pattern already used in `services/preset-service.ts` — an optional `logger?` parameter (`(logger ?? console).method(...)`) in services that are also called without a request in scope, `c.get('logger')` / `getLogger(c)` directly in middleware and route handlers — so behavior outside the transport is unchanged, and existing tests (none of which wire up the real request logger) keep exercising the same `console` fallback they always did. Both notification-failure log lines now carry `presetId` only. `middleware/auth.ts`'s failed-signature warning renamed its `hasSignature` context field to `hasSignatureV2` — its meaning changed with the v2-only cutover above. `services/moderation-service.ts`'s Perspective-error log now carries the HTTP status only, never the upstream response body; a `throw` that existed purely so its `catch` block could log the same failure is now a direct log-and-return. `eslint.config.js` gained a scoped `no-console: 'error'` for `apps/presets-api/src/**` so a future edit can't reintroduce a bare call.

- **Production startup validation now requires the bindings the 2026-08-21 fixes depend on, and fails every request — not just logs — when one is missing** (docs/audits/2026-08-29-security, FINDING-013). `validateEnv()` never checked for `JWT_SECRET`, `JWT_ISSUER`, `TOKEN_BLACKLIST` or `RL_PUBLIC` in production, so a config edit or a dashboard change that silently dropped one of them degraded to "no JWT verification" / "no issuer pinning" / "no revocation check" / no nonce-replay cache (the FINDING-015 cache above rides the `TOKEN_BLACKLIST` binding) / a fallback in-memory rate limiter — with no error and no log anywhere. Production now additionally requires `JWT_SECRET` (non-empty, at least 32 characters), `JWT_ISSUER` (must start with `https://`), and the `TOKEN_BLACKLIST` and `RL_PUBLIC` bindings to be present, using the same `Missing required env var in production: X` shape `BOT_SIGNING_SECRET` already used. The env-validation middleware already failed every request in production when validation failed — not just the first one in the isolate (the BUG-017 pattern) — confirmed, not changed, by this release.

- **A wrangler-config invariant test now pins the shapes a deploy-time config drift could quietly break** (docs/audits/2026-08-29-security, FINDING-023). `tests/wrangler-config.test.ts` (new, modeled on `apps/api-worker/tests/wrangler-config.test.ts`) asserts the top-level worker stays a routeless `-dev` deploy (`workers_dev = false`, no top-level `routes`), production is `xivdyetools-presets-api` on `api.xivdyetools.app` with `JWT_ISSUER` / `ENVIRONMENT` pinned, the dev and production `TOKEN_BLACKLIST` KV ids actually match oauth's (not just each other), production binds an `RL_PUBLIC` ratelimit, and no `[env.preview]` block exists. None of this was guarded before; a binding silently pointed at the wrong namespace is exactly the drift FINDING-013's fail-closed `validateEnv` cannot catch on its own, since a wrong-but-present binding still passes a truthy check.

### Deploy notes

- **Apply migration `0012_submission_events_text_edit.sql` before deploying; at worst right after — the text-edit cap is inert until it is applied, and nothing else depends on it.** (`wrangler d1 execute xivdyetools-presets --remote --file=migrations/0012_submission_events_text_edit.sql`.) `submission_events.kind` carries a CHECK constraint listing only the three kinds migration `0011` knew about, and SQLite cannot alter a CHECK constraint — the migration rebuilds the table (copy, drop, rename, re-create the index) with `text_edit` added, and adds `idx_submission_events_created` for FINDING-017's age-based prune, which matches on `created_at` alone. The pre-`0012` CHECK still admits every kind 2.1.0 writes, so the deploy order is genuinely free: applied late, the `text_edit` INSERT is best-effort and its CHECK violation is caught and logged, so edits still succeed — but no row lands, the count stays 0 and the FINDING-005 cap does not engage until the migration runs. Verify the rebuild copied every row with `wrangler d1 execute xivdyetools-presets --remote --command "SELECT COUNT(*) FROM submission_events"` before and after. No `BEGIN TRANSACTION` / `COMMIT` (D1 rejects them; a `wrangler d1 execute --file` batch is atomic on its own), and `npm run db:migrate` will not apply it.

## [2.1.0] - 2026-08-21

Security audit remediation (docs/audits/2026-08-21-security, FINDING-002 / FINDING-015). Minor bump: two new bindings, stricter JWT acceptance, no contract break for valid tokens.

### Security

- **Revoked JWTs are now rejected by `authMiddleware`.** The oauth worker's `TOKEN_BLACKLIST` KV namespace is bound into this worker (`wrangler.toml`, dev + production) and a token whose `jti` is blacklisted (logout via `/auth/revoke`, refresh rotation) is treated as unauthenticated. Previously revocation only affected the oauth worker's own `/auth/me` + `/auth/refresh`, so a logged-out token kept full API access until `exp`. Fail-open on KV errors, consistent with the oauth README.
- **Issuer pinning.** New `JWT_ISSUER` var (`https://auth.xivdyetools.app` in production, `http://localhost:8788` in dev) is passed to `verifyJWT({ issuer })`; tokens minted by any other issuer that shares `JWT_SECRET` (e.g. the dormant oauth preview env) are refused. Claim typing from `@xivdyetools/auth` 1.4.0 applies as well (`exp` must be numeric, `sub` a string).

- **Public per-IP rate limiting prefers the native Workers Rate Limiting binding `RL_PUBLIC`** (100 / 60 s) via `CloudflareRateLimiter` (`@xivdyetools/worker-kit` 1.1.0, FINDING-003); the per-isolate memory limiter remains the fallback for dev/tests. `createPublicRateLimitMiddleware()` / `selectPublicRateLimiter()` exported for tests; headers and 429 shape unchanged.

- **Preview-image upload is capped while streaming** (FINDING-004 / PAPI-3): `bodySizeLimit` now applies a 5 MB `bodyLimit` to `POST /api/v1/presets/:id/preview-image` (Content-Length first, then the actual stream) instead of exempting the route and letting the handler buffer the whole body before its own 5 MB check. Same 400 / "Image must be at most 5 MB" response, so the client contract is unchanged; the handler's check stays as a backstop.

- **Append-only daily quotas** (FINDING-008 / PAPI-1). The daily submission cap counted surviving rows in `presets`, so deleting your own presets refilled it; flagged edits and preview-image uploads had no per-user cap at all although each fans out a moderation embed, a Perspective call and dead-letter rows. New `submission_events` table (migration `0011_submission_events.sql`, never deleted by user action) records every submission / flagged edit / preview upload; `checkSubmissionRateLimit` now counts max(live rows, events), and new per-user daily caps apply to edits that trip moderation (`DAILY_FLAGGED_EDIT_LIMIT` = 10 → 429 before anything is persisted) and preview uploads (`DAILY_PREVIEW_UPLOAD_LIMIT` = 20 → 429 before the body is read). Same 429 envelope as the submission cap (`error: RATE_LIMITED`, `remaining`, `reset_at`).

- **Bot signature v2 verified when present** (FINDING-014): `authMiddleware` checks `X-Request-Signature-V2` (method + path + body hash + timestamp + `X-Request-Nonce` + identity, 60 s window via `@xivdyetools/auth` 1.4.0's `verifyBotSignatureV2`) and never falls back to v1 when the header is present; v1-only requests keep working until both bots are deployed with v2, after which v1 acceptance will be removed.

- **Visibility and vote gating closed** (FINDING-016 / PAPI-2, PAPI-5, PAPI-11). `POST /api/v1/votes/:presetId` and `DELETE /api/v1/votes/:presetId` now require `status = 'approved'` and answer 404 otherwise, so pending / rejected / flagged / hidden presets can no longer gain (or shed) votes from anyone who kept the URL, and the vote routes no longer confirm that a non-public UUID exists. A dye-signature collision on `POST /api/v1/presets` (pre-check and the UNIQUE-race branch alike) used to return the **entire** matching row — `previous_values`, `author_discord_id`, text held for moderation — whatever its status, and vote on it; now an *approved* duplicate is returned with the audit snapshot stripped (owner/moderator still get it, as on `GET /:id`) and voted on as before, the *owner or a moderator* gets a pending duplicate back with `vote_added: false` and no vote recorded, and anyone else gets a bare `409 DUPLICATE_RESOURCE` that names nothing. The `PATCH` 409 carries its `{ id, name, author_name }` summary only when the colliding preset is one the caller could GET. `DELETE /presets/:id`, `PATCH /presets/:id` and `POST`/`DELETE /presets/:id/preview-image` answer **404, not 403**, to a caller who is neither owner nor moderator when the preset is not approved — the same answer `GET` gives — through one shared `canSeePreset()` rule in `handlers/presets.ts`. An approved preset is public, so the ordinary 403 stays there.
- **Ban check fails closed and covers every write** (FINDING-017 / PAPI-9). A failed `banned_users` lookup used to `console.error` and let the request through (a D1 incident silently admitted banned users); it now returns `503 SERVICE_UNAVAILABLE` ("Unable to verify account status right now") everywhere except `ENVIRONMENT = development`, where it still fails open — with a loud warning — so a fresh local D1 without the table keeps working. `requireNotBanned` is now registered **once per router** for every mutating method (`presetsRouter.on(['POST','PATCH','DELETE'], '*', …)`, `votesRouter.on(['POST','DELETE'], '*', …)`) instead of per handler, so `DELETE /presets/:id`, `PATCH /presets/refresh-author`, `DELETE /presets/:id/preview-image` and `DELETE /votes/:presetId` — previously unchecked — now return `403 USER_BANNED` for a banned user, and no future route can forget the check. Not addressed here: bans are still keyed by Discord snowflake only (`banned_users.xivauth_id` is never written by moderation-worker), so cross-identity banning remains an oauth / moderation-worker change.
- **Preview-image takedown evicts the edge cache** (FINDING-018 / PAPI-4). Objects are now stored with `Cache-Control: public, max-age=31536000, immutable, s-maxage=86400` (`PREVIEW_IMAGE_CACHE_CONTROL`): browsers keep the long immutable TTL (keys are single-use UUIDs, so a URL never changes meaning) but the **edge TTL is one day** instead of a year. `deletePreviewImage()` deletes the object and then calls the Cloudflare single-file cache purge (`POST /zones/{CACHE_PURGE_ZONE_ID}/purge_cache`, bearer `CACHE_PURGE_API_TOKEN`, 5 s timeout) for `https://shots.xivdyetools.app/<key>` — on moderator reject, author delete, preset delete and replace. The purge is best-effort (`purgePreviewImageCache()` never throws; delete first, then purge, so a failed delete is never followed by a purge that would just let the edge re-cache the object); when the two optional secrets are absent it is skipped and the one-day `s-maxage` bounds exposure. Objects uploaded before this release keep their year-long header until re-uploaded; the purge still covers them once configured.
- **Character rules for name / description / tags** (FINDING-019 / PAPI-6, FINDING-028). `validatePresetName` / `validatePresetDescription` reject C0 controls (the description keeps TAB / LF / CR — it is multi-line), DEL, C1 controls, zero-width spaces / non-joiners, bidi marks, embeddings, overrides and isolates (U+200B–U+200F, U+202A–U+202E, U+2066–U+2069), U+FEFF and U+2028 / U+2029; a zero-width joiner is accepted only between two emoji, so 🏳️‍🌈 / 👨‍👩‍👧 names keep working while `Ad\u200dmin` does not. Tags must match `^[\p{L}\p{N}](?:[\p{L}\p{M}\p{N} _'’-]*[\p{L}\p{M}\p{N}])?$` — letters / digits / combining marks, spaces, hyphens, underscores, apostrophes, starting and ending alphanumeric; no markdown, brackets, URLs, `#`, empty or space-padded tags — still at most 10 tags of 30 chars. New 400 messages (same `VALIDATION_ERROR` envelope): `Name|Description contains unsupported characters (control, zero-width or text-direction characters are not allowed)` and `Tags may only contain letters, numbers, spaces, hyphens, underscores and apostrophes, and must start and end with a letter or number`; the existing length messages are unchanged. Previously a name such as `Hello\u0007` was accepted and broke the bot's SVG card render, and tags carried arbitrary markdown into Discord embeds.

### Deploy notes

- **Optional — cache purge for preview-image takedown** (FINDING-018): `CACHE_PURGE_ZONE_ID` ships as a `[env.production]` **var** in `wrangler.toml` (`ec1fb94c…`, the `xivdyetools.app` zone that serves `shots.xivdyetools.app` — a zone id is config, not a secret); `wrangler secret put CACHE_PURGE_API_TOKEN --env production` (an API token scoped to *Zone → Cache Purge* on that zone only) completes it — **done on production 2026-08-21**. Without the token nothing breaks: the purge is skipped and a rejected / deleted image can still be served from the edge for up to a day (was: a year). A successful purge now logs `[preview-image] cache purged <url>` so a production tail can prove the path is live. No new migration in this release beyond `0011`.
- **Apply migration `0011_submission_events.sql` before deploying** (`wrangler d1 execute xivdyetools-presets --remote --file=migrations/0011_submission_events.sql`); without the table every quota check 500s. **Applied to production 2026-08-21.**
- `RL_PUBLIC` (`[[ratelimits]]`, `namespace_id` 1011 prod / 1012 dev) needs no resource creation.
- `TOKEN_BLACKLIST` binds an existing namespace (`0d6f3be3…` prod / `891bbbe8…` dev) — no `wrangler kv namespace create` needed. `JWT_ISSUER` is a plain var, already in `wrangler.toml`.

## [2.0.0] - 2026-08-16

Monorepo 2.0 / Web-App 5.0 release train (branch `monorepo-2.0-prep`, 2026-07-30 → 2026-08-16). Nothing below has shipped until the branch merges. **Major bump**: the wire contract for `dyes` changes from legacy itemIDs to stainIDs, the dye-count rule moves from 2–5 to 3–6, and the `community` category is deleted, so any pre-5.0 client is rejected loudly on submit/edit (see ⚠️ BREAKING).

### ⚠️ BREAKING

- **Preset dyes are stainIDs, not itemIDs.** `POST /api/v1/presets` and `PATCH /api/v1/presets/:id` now require every entry of `dyes` to be a stainID (`1–254`); anything `>= 5000` is rejected with `Dye <n> looks like a legacy item ID; expected a stainID (1-254)` and any other out-of-range value with `Dye IDs must be stainIDs (1-254)`. A half-migrated caller now fails loudly instead of silently rendering empty palettes. Stored rows are rewritten by the deploy-window data migration below; `dye_signature` and `previous_values` are recomputed at the same time (duplicate detection and moderation revert would otherwise break across eras).
- **Dye count is 3–6 per preset** (was 2–5) — `PRESET_VALIDATION_RULES.dyes` in `src/services/validation-service.ts`.
- **The `community` category no longer exists.** Community-ness is a source, not a category: migration `0007` deletes the `categories` row (any preset filed under it lands in `aesthetics`; production matched zero rows), the D1 seed in `schema.sql` no longer creates it, and `getValidCategories()` (DB-backed) therefore rejects it on submit/edit. Co-removed from `@xivdyetools/types` `PresetCategory`.
- **CORS `allowHeaders` shrinks to `Content-Type, Authorization`** (FINDING-005). `X-User-Discord-ID` / `X-User-Discord-Name` are server-to-server bot identity headers honored only behind a valid HMAC signature; both bot callers reach this Worker over Service Bindings and never preflight, so no browser client is affected — but a browser that was sending them will now fail preflight.

### Deploy window (operator steps, in this order — all user-run)

D1 migrations are **never** applied automatically: `npm run db:migrate` replays `schema.sql`, which is all `CREATE TABLE IF NOT EXISTS`, so against the live database it exits 0 having changed nothing. Every file under `migrations/` is applied by hand with `wrangler d1 execute xivdyetools-presets --remote --file=…`, and each one must land **before** the worker that reads its columns is deployed (the first `INSERT` naming a missing column fails as an opaque 500).

1. `migrations/0007_drop_community_category.sql` — drop the `community` category. **Already applied to production** (matched zero rows); still required for fresh installs, local dev D1 and restores.
2. Generate and apply the data-dependent stainID rewrite: dump `SELECT id, dyes, previous_values FROM presets` with `--json`, run `npx tsx scripts/migrate-dyes-to-stainids.ts <dump.json> > migrations/generated-stainid-updates.sql`, review, apply. Idempotent (already-migrated rows emit no `UPDATE`); must run in the **same** window as the 5.0 worker deploys.
3. `migrations/0008_add_example_link.sql` — `presets.example_link TEXT`.
4. `migrations/0009_add_preview_image.sql` — `presets.preview_image_key TEXT`, `presets.preview_image_status TEXT NOT NULL DEFAULT 'none'`. The R2 bucket `xivdyetools-presets-preview-thumbnails` and its public custom domain `shots.xivdyetools.app` already exist (created 2026-08-10, round-trip verified).
5. `migrations/0010_add_secondary_categories.sql` — `presets.secondary_categories TEXT NOT NULL DEFAULT '[]'` + `INSERT OR IGNORE` of the three new categories `appearance` / `zones` / `raids-trials`.
6. Deploy `xivdyetools-image-worker` first (the new `IMAGE_WORKER` service binding must resolve), then this worker with `npm run deploy:production` — a bare `npm run deploy` now targets the routeless dev worker (see Changed).
7. Verify column presence with a single-row aggregate over `pragma_table_info('presets')`, not a column list.
8. **Identity backfill (decide before deploy):** rows written by web users since the XIVAuth integration hold the oauth UUID in `presets.author_discord_id`, `votes.user_discord_id` and `moderation_log.moderator_discord_id`; after this deploy those authors resolve to their snowflake and can no longer see/edit them. One-time backfill: `SELECT id, discord_id FROM users WHERE discord_id IS NOT NULL` on **oauth's** D1 → `UPDATE … SET <col> = <snowflake> WHERE <col> = <uuid>` on the presets D1 for the three columns (votes may collide if someone voted from both clients — keep the earlier row). XIVAuth-only users who later link Discord flip from UUID to snowflake the same way

### Added

- **Preview images (author-uploaded card pictures) via image-worker + R2** (`src/services/preview-image-service.ts`, spec `docs/superpowers/specs/2026-08-10-preset-glamour-thumbnails-design.md`):
  - `POST /api/v1/presets/:id/preview-image` — author-only; raw image bytes (PNG/JPEG/WebP, ≤ 5 MB `MAX_PREVIEW_IMAGE_BYTES`, identified by magic-byte sniff, never by the declared `Content-Type`) are cropped/encoded to WebP by `IMAGE_WORKER` (`POST /thumbnail`) and stored in the `THUMBNAILS` R2 bucket as `{presetId}/{uuid}.webp` (immutable cache headers). The row flips to `preview_image_status = 'pending'`; a replaced image's old object is deleted after the DB write.
  - `DELETE /api/v1/presets/:id/preview-image` — author-only removal; idempotent 200 when there is no image; the preset's own `status` is untouched and content moderation is not re-run.
  - `PATCH /api/v1/moderation/:presetId/preview-image` with `{ "action": "approve" | "reject" }` — approve sets `preview_image_status = 'approved'`; reject clears the key/status and deletes the R2 object. Rejecting the image never changes the preset's status (a bad picture is not a bad palette).
  - `DELETE /api/v1/presets/:id` now also removes the preset's R2 object.
  - **The moderation gate**: `CommunityPreset.preview_image_url` (`https://shots.xivdyetools.app/<key>`) is built in `rowToPreset()` only when the status is `approved`; `preview_image_status` (`'none' | 'pending' | 'approved'`) is exposed everywhere as a label. `preview_image_key` is never exposed on the API shape.
  - Moderator queue: `GET /api/v1/moderation/pending` returns rows where `status = 'pending'` **or** `preview_image_status = 'pending'`, each carrying `pending_preview_image_url` so moderators can see what they are judging.
  - A new `preview_image` notification variant (`PresetNotificationPayload` is now a discriminated union on `type`) is sent to discord-worker through the same retry / back-off / `failed_notifications` dead-letter path as submissions.
  - Everywhere on this feature the DB write happens **before** the R2 delete and the delete is `try/catch`ed: a failed R2 call may orphan an object (invisible, cheap to clean up) but never leaves a row pointing at a deleted key or 500s a request whose state is already correct.
- **Secondary categories** — a preset now has one primary `category_id` plus up to two `secondary_categories` (`SECONDARY_CATEGORY_MAX = 2`, `validateSecondaryCategories`: cap, unknown value, duplicate, and primary-collision rules). Accepted on `POST /api/v1/presets` and `PATCH /api/v1/presets/:id` (`category_id` and `secondary_categories` are now editable; `[]` clears the list and counts as a real update; category-only edits do not re-queue for moderation). Persisted as a JSON array (`'[]'` default, corrupt values fall back to `[]` per BUG-012) and returned as `CommunityPreset.secondary_categories`. `?category=` filtering and the `preset_count` in `GET /api/v1/categories` / `GET /api/v1/categories/:id` match primary **or** secondary — counts therefore sum to more than the preset total by design.
- **Three new curated categories**: `appearance` (👤 "Palettes built around a character's own colors"), `zones` (🏔️ "Palettes drawn from the places of Eorzea"), `raids-trials` (🗡️ "Palettes from raid and trial encounters") — seeded by migration `0010` and `schema.sql`.
- **`example_link`** (8A Gallery) — an optional https page URL about the glamour, stored as a link and never fetched or copied. `validateExampleLink` / `normalizeExampleLink` in `validation-service.ts`: https only, ≤ 300 chars, bare hosts get the scheme added, host must be on `EXAMPLE_LINK_HOSTS` (exact host or subdomain, suffix look-alikes rejected): `eorzeacollection.com`, `mirapri.com`, `reddit.com`, `redd.it`, `x.com`, `twitter.com`, `bsky.app`, `instagram.com`, `pixiv.net`, `finalfantasyxiv.com` (Lodestone), `misskey.io`. Image hosts (Imgur/Flickr) were deliberately dropped from the initial list — the field is for pages that carry credit and gear info, not raw images. Accepted on submit and edit (`''`/`null` clears it), returned as `CommunityPreset.example_link`; the web app mirrors the list in `apps/web-app/src/shared/example-link.ts`.
- **`rejection_reason` on `GET /api/v1/presets/mine`** — `getPresetsByUser()` joins the latest `moderation_log` reject reason, so a rejected submission shows *why* instead of just failing to appear (previously the reason lived only in the moderation worker).
- `scripts/migrate-dyes-to-stainids.ts` — generates the data-dependent stainID `UPDATE`s from a D1 JSON dump using the canonical `legacyItemID → stainID` map in `packages/core/src/data/dyes.json` (see Deploy window).
- `wrangler.toml`: `THUMBNAILS` R2 binding and `IMAGE_WORKER` service binding in both environments; `Env` gains `IMAGE_WORKER: Fetcher` and `THUMBNAILS: R2Bucket`.

### Changed

- **Bare `wrangler deploy` is now safe** (`docs/operations/DEPLOY_ENVIRONMENTS.md`): the top-level `wrangler.toml` block is the routeless `xivdyetools-presets-api-dev` worker (`workers_dev = false`, localhost CORS); `routes` for `api.xivdyetools.app` / `api.xivdyetools.projectgalatine.com` **moved** into `[env.production]` (they are inheritable keys — leaving them at the top level would have attached the production domains to the dev worker). Production ships only via `npm run deploy:production` (CI already passes `--env production`). Note the dev worker still binds the production D1.
- CORS: `https://beta.xivdyetools.app` added to production `ADDITIONAL_CORS_ORIGINS` (beta uses the production presets backend on purpose; the stale `xiv-colorexplorer.pages.dev` entry is left alone). Until this ships, every community-preset call from beta is CORS-blocked.
- Body guards: `bodySizeLimit` (100 KB) and the JSON-only mutation gate now exempt exactly one request shape — `POST /api/v1/presets/:id/preview-image` (`isPreviewImageUpload()` in `src/middleware/body-validation.ts`), which accepts `image/png`, `image/jpeg`, `image/webp` or no `Content-Type` and enforces its own 5 MB limit; every other endpoint keeps the 100 KB cap and the JSON-only rule (including `PATCH` on the same path).
- `validateEditRequest()` is now async and DB-backed like `validateSubmission()`, taking the preset's current `category_id` so a secondary that repeats the unchanged primary is caught; the "No updates provided" guard recognizes `example_link`, `category_id` and `secondary_categories`.
- Migrated from `@xivdyetools/worker-middleware` + `@xivdyetools/rate-limiter` to `@xivdyetools/worker-kit` (`/rate-limiter` subpath) — Tier 1 package consolidation; dropped the unused `@xivdyetools/crypto` dependency. The deploy workflow's path filter now watches `packages/worker-kit/**` (worker-middleware appeared in no deploy filter before).
- `schema.sql` repaired (removing the `community` seed row had left a trailing comma that made the file a syntax error and unable to create a database) and brought in line with migrations 0008–0010 for fresh local databases; the table doc no longer claims six seeded categories.
- Dependencies: `hono` floor raised to `^4.12.34` (2026-08-09 security advisories); `wrangler` `^4.114.0 → ^4.120.0` (miniflare 5 / undici 7.29 — clears the undici advisories); `license: MIT` declared.
- Docs: `README.md` written (accuracy/licensing/attribution audit), `CLAUDE.md` synced to schema v2 / preview images / worker-kit / the dev-vs-production deploy split.

### Fixed

- **JWT identity uses the Discord snowflake, not oauth's `sub`** — the auth middleware took `sub` as the Discord user ID, but oauth issues `sub` = internal user UUID with the snowflake in `discord_id`; web-submitted presets/votes/moderation-log rows therefore carried the UUID while bot rows carried the snowflake (same person = two authors; `/presets/mine`, edit/delete ownership, `banned_users` and `MODERATOR_IDS` never matched web users). `resolveJWTUserId()` now prefers `discord_id`, `sub` only as a fallback for XIVAuth-only accounts (`src/middleware/auth.ts`; 3 previously-skipped JWT tests un-skipped + 6 added)
- **Preview-image upload was unreachable in production** — the two global `/api/*` guards 413'd any body over 100 KB and 415'd anything that was not `application/json`, so every realistic upload died before the route ran while the route's own tests (mounted without the middleware) stayed green. Now exempted as described under Changed, with tests that drive the real app export.
- **Pending preview images never reached the moderator queue** — `getPendingPresets()` filtered on `status = 'pending'` only, so an approved preset with a newly uploaded image was invisible to moderators; the query now also matches `preview_image_status = 'pending'` (with a regression guard for a key-only row).
- Preview-image moderator notification bypassed the retry path (a hand-rolled fetch with no retry, no back-off and no dead-letter row); it now goes through `notifyDiscordBot` on `waitUntil` like submissions.
- `DELETE /api/v1/presets/:id` deleted the R2 object before the D1 batch (the opposite of the documented ordering rule); collapsed a redundant second `SELECT` while there.
- Migration `0007` lands retired `community` presets in `aesthetics` rather than `events` (a preset filed under a source rather than a theme is a general-purpose palette).
- Preview-image upload writes the DB row before deleting the previous R2 object (a failed write must orphan an object, never point at a deleted one), and the 5 MB limit is now tested for real.
- Stale seed-script path in `scripts/migrate-presets.ts`.

### Removed (2026-08-18 dead-code audit)

- **`types.ts`'s dead `ModerationResponse` / `CategoryListResponse` re-exports** (DEAD-025): this worker's handlers never typed their responses with either — only reached this shim as dead re-exports. `@xivdyetools/types`' `ModerationResponse` (and its `ModerationSuccessResponse`/`ModerationErrorResponse` constituents) and `CategoryListResponse` are gone too; nothing else referenced them.

### Security

- **FINDING-002 (2026-08-09 pre-release audit)**: the four loopback CORS origins (`localhost`/`127.0.0.1` on 5173 and 8787) are now reflected only when `ENVIRONMENT === 'development'` — production previously reflected them alongside `credentials: true`. Mirrors OAUTH-SEC-001 in the oauth worker.
- FINDING-005: `X-User-Discord-ID` / `X-User-Discord-Name` removed from CORS `allowHeaders` (see ⚠️ BREAKING).

### Tests

- Coverage raised (branches threshold 75 → 80; workspace gate is 80% for apps): new `tests/handlers/moderation.test.ts`, `tests/services/example-link.test.ts`, `tests/services/preview-image-service.test.ts`, `tests/services/preset-service.test.ts`; `createMockEnv` gains `THUMBNAILS` (mock R2) and a happy-path `IMAGE_WORKER`; D1 fixtures retired the `community` category; app-level tests for the upload exemptions and the pending-image gate.

## [1.6.0] - 2026-07-18

2026-07-18 audit remediation (Sprint 1) — deployed to production 2026-07-18.

### Fixed

- **CRITICAL — moderation self-approval**: closed the state-machine gap that allowed a submitter to approve their own preset; moderation transitions are now validated server-side.
- Moderation state-machine hardening across approve/reject/revert transitions, with D1 `batch()` used as a single transaction and `changes()`-gated updates so concurrent moderation actions cannot double-apply.
- **Migration 0006**: unique index on preset signatures (applied to production after verifying zero duplicate signatures; also surfaced and corrected the fact that migration 0004's index had never been applied as UNIQUE in production).

## [1.5.0] - 2026-04-07

### Security

- **SEC-003**: Added `jsonDepthLimit` middleware (maxDepth 10, 100 KB body; prototype pollution keys rejected) to prevent deeply nested payloads and prototype injection
- **SEC-004**: Added Hono `bodyLimit` middleware (100 KB) on all `/api/*` routes

### Added

- Migrated to `rateLimitMiddleware()` from `@xivdyetools/worker-middleware` — standardized `X-RateLimit-*` headers and `Retry-After` on 429 responses
- 12 new tests for JSON depth limiting; 11 additional tests for body size limits

### Changed

- Migrated request-ID and logger middleware to `@xivdyetools/worker-middleware`; deleted local middleware files
- **ARCH-001**: Removed `nodejs_compat` compatibility flag from `wrangler.toml`
- **BUG-001**: Re-enabled strict TypeScript checks; cleaned up unused variables and implicit returns
- **BUG-002**: Replaced `console.error` with structured logger in `preset-service.ts`; added optional `logger` parameter to service functions
- **CORS**: Reduced preflight `maxAge` from 86400 s to 3600 s — allows CORS policy changes to propagate within one hour
- Extended test coverage for rate limiting (KV error branch), preset notifications (Discord mock with `executionCtx`), category cache, dead-letter storage, moderation edge cases

---

## [1.4.16] - 2026-03-18

### Fixed

- **BUG-012**: Wrapped `JSON.parse()` calls in `rowToPreset()` in try-catch to prevent a single corrupted D1 row from crashing preset listing endpoints; list endpoints now skip corrupted rows with a console error, while single-row lookups propagate the error for a proper 500 response
- **BUG-016**: Rate limit middleware now logs a warning when the rate limiter backend encounters an error (fail-open behavior) for operational visibility
- **BUG-015**: Failed Discord notifications are now persisted to a `failed_notifications` dead-letter table after all retries are exhausted; moderators can view unresolved failures via `GET /moderation/failed-notifications` and mark them resolved via `PATCH /moderation/failed-notifications/:id/resolve`

### Performance

- **OPT-001**: Category cache now uses promise deduplication to prevent thundering herd — concurrent cache misses share a single in-flight D1 query instead of each spawning their own

---

## [1.4.15] - 2026-03-09

### Changed

- Updated `hono` from 4.12.3 to 4.12.5 (security: SSE injection, cookie injection, middleware bypass fixes)
- Updated `@cloudflare/workers-types` from 4.20260305.0 to 4.20260307.1
- Updated `@cloudflare/vitest-pool-workers` from 0.12.18 to 0.12.20 (fix: resource leak on pool shutdown)
- Updated `wrangler` from 4.69.0 to 4.71.0
- Updated `@types/node` from 25.3.3 to 25.3.5

## [1.4.14] - 2026-02-21

### Changed

- Resolve lint errors across the package

## [1.4.13] - 2026-02-19

### Security

- **FINDING-001**: Added production enforcement of `BOT_SIGNING_SECRET` in environment validation
  - Startup validation now fails fast in production if `BOT_SIGNING_SECRET` is not configured
  - Prevents accidental deployment without HMAC signing key for bot request verification

---

## [1.4.12] - 2026-01-26

### Security

- Added pre-commit hooks for security scanning (detect-secrets, trivy)
  - Scans for accidentally committed secrets before push
  - Vulnerability scanning for dependencies and container images

### Changed

- Added Dependabot configuration for automated dependency updates
  - Weekly npm dependency updates
  - Weekly GitHub Actions updates

---

## [1.4.11] - 2026-01-26

### Changed

- **REFACTOR-003**: Migrated authentication utilities to `@xivdyetools/auth` shared package
  - JWT verification now uses `verifyJWT()` from shared package
  - Bot signature verification now uses `verifyBotSignature()` from shared package
  - Reduces ~80 lines of duplicated cryptographic code

---

## [1.4.10] - 2026-01-25

### Changed

- **REFACTOR-002**: Migrated IP-based rate limiting to `@xivdyetools/rate-limiter` shared package
  - Uses `MemoryRateLimiter` for public endpoint protection
  - Uses `PUBLIC_API_LIMITS` preset from shared package
  - Preserves PRESETS-BUG-001 fix (LRU eviction at 10k entries) via shared implementation
  - D1-based submission limiting remains unchanged

---

## [1.4.9] - 2026-01-25

### Changed

- **REFACTOR-001**: Migrated to `@xivdyetools/crypto` for Base64URL utilities
  - JWT verification now uses shared `base64UrlDecode` and `base64UrlDecodeBytes`
  - Reduces ~15 lines of duplicated code in auth middleware
  - Ensures consistency with oauth worker implementation

---

## [1.4.8] - 2026-01-25

### Security

- **FINDING-004**: Updated `hono` to ^4.11.4 to fix JWT algorithm confusion vulnerability (CVSS 8.2)
- **FINDING-005**: Updated `wrangler` to ^4.59.1 to fix OS command injection in `wrangler pages deploy`
- **FINDING-006**: Updated `devalue` transitive dependency to fix DoS vulnerability (CVSS 7.5)

---

## [1.4.7] - 2026-01-19

### Fixed

- **PRESETS-BUG-001**: Fixed memory leak in IP rate limiter. Added `maxTrackedIps` limit (10,000) with LRU-style eviction to prevent unbounded memory growth under DDoS attacks

### Changed

#### Refactoring (Deep-Dive Audit)

- **PRESETS-REF-001**: Created centralized validation service
  - New `src/services/validation-service.ts` with shared validators
  - `PRESET_VALIDATION_RULES` and `MODERATION_VALIDATION_RULES` constants for consistent limits
  - Generic helpers: `validateStringLength()`, `validateArray()`, `validateEnum()`
  - Preset validators: `validatePresetName()`, `validatePresetDescription()`, `validatePresetDyes()`, `validatePresetTags()`
  - Moderation validators: `validateModerationStatus()`, `validateModerationReason()`
  - `ModerationStatus` type excludes 'hidden' from allowed moderation transitions
  - Removed ~44 lines of duplicated validation logic from handlers

---

## [1.4.6] - 2026-01-05

### Security

#### Low Priority Audit Fixes (2026-01-05 Security Audit)

- **L1**: Added X-Request-ID format validation
  - Request IDs are now validated against UUID v4 pattern
  - Prevents log injection attacks via malformed request IDs
  - Invalid request IDs are replaced with newly generated UUIDs

---

## [1.4.5] - 2025-12-24

### Changed

- Updated `@xivdyetools/types` to ^1.1.1 for ecosystem consistency
- Updated `@xivdyetools/logger` to ^1.0.2 for ecosystem consistency

### Fixed

- Fixed TypeScript type assertion in test file for Env type casting

---

## [1.4.4] - 2025-12-24

### Added

- **PRESETS-MED-002**: Standardized API response utilities
  - Created `src/utils/api-response.ts` with consistent error response format
  - `ErrorCode` constants using `SCREAMING_SNAKE_CASE` for machine-readability
  - Helper functions: `notFoundResponse()`, `forbiddenResponse()`, `validationErrorResponse()`, `invalidJsonResponse()`, `internalErrorResponse()`
  - All error responses now follow format: `{ success: false, error: "CODE", message: "..." }`

### Fixed

- **PRESETS-MED-001**: Added cascade delete integration tests
  - 3 new tests verifying vote deletion when preset is deleted
  - Tests verify correct SQL execution order (votes before presets)
  - Tests verify correct preset ID binding to both DELETE queries

---

## [1.4.3] - 2025-12-24

### Fixed

- **PRESETS-HIGH-003**: UTF-8 safe truncation for Discord embeds
  - Added `truncateUnicodeSafe()` function that preserves Unicode code points
  - Prevents mid-codepoint truncation that causes garbled text for emoji/CJK characters
  - Applied to preset description in moderation Discord alerts (200 char limit)

---

## [1.4.2] - 2025-12-24

### Fixed

- **Test Suite**: Fixed category validation test failures
  - Added `resetCategoryCache()` export for proper test isolation
  - Updated test mocks to return valid categories before testing other validations
  - Fixed "missing category" test to expect correct error message ("Category is required")
  - Ensures tests properly reset module-level state between runs

---

## [1.4.1] - 2025-12-24

### Fixed

#### Security Audit - High Priority Issues Resolved

- **PRESETS-HIGH-001**: Added timeout to Perspective API moderation calls
  - 5 second timeout on content moderation requests
  - If Perspective API is slow or unavailable, submission proceeds (local filter still applies)
  - Prevents submission hang if external API is unresponsive

---

## [1.4.0] - 2025-12-24

### Fixed

#### Security Audit - Critical Issues Resolved

- **PRESETS-CRITICAL-001**: Fixed race condition in duplicate preset detection
  - Wrapped createPreset in try-catch to handle UNIQUE constraint violations
  - On race condition, finds and votes on existing preset instead of failing
  - Graceful handling when two users submit identical dye combinations simultaneously
- **PRESETS-CRITICAL-002**: Dynamic category validation from database
  - Categories now queried from database with 1-minute cache
  - Replaces hardcoded VALID_CATEGORIES array
  - New categories can be added without code deployment
- **PRESETS-CRITICAL-003**: Added retry mechanism for Discord notifications
  - Exponential backoff with jitter (1s, 2s, 4s delays)
  - Up to 3 retries on transient failures (5xx errors, network issues)
  - No retry on client errors (4xx) to avoid wasting attempts
- **PRESETS-CRITICAL-004**: Preserved audit trail on moderation pass
  - No longer clears previous_values when moderation passes
  - Maintains history of previously-flagged content for compliance
  - Helps detect patterns in user behavior over time

---

## [1.3.0] - 2025-12-15

### Added

#### User Ban Enforcement
- **Ban Check Middleware**: `requireNotBannedCheck()` blocks banned users from:
  - Submitting new presets (`POST /api/v1/presets`)
  - Editing presets (`PATCH /api/v1/presets/:id`)
  - Voting on presets (`POST /api/v1/votes/:presetId`)
- Returns 403 with `USER_BANNED` error code for banned users

#### Hidden Preset Status
- Added `hidden` status for presets by banned users
- Hidden presets filtered from all public listings and searches
- Presets restored to `approved` when user is unbanned

### Changed

- Updated preset service to exclude `status = 'hidden'` from queries
- Added safeguard against querying hidden status directly

#### New Files
- `src/middleware/ban-check.ts` - Ban enforcement middleware

---

## [1.2.0] - 2025-12-14

### Added

- **Structured Logging**: Added structured request logger middleware using `@xivdyetools/logger/worker`
- **Shared Package Integration**: Migrated to `@xivdyetools/types` and `@xivdyetools/logger` for ecosystem consistency
- **Test Utils Integration**: Migrated tests to use `@xivdyetools/test-utils` shared package

### Fixed

- **Security**: Tightened HMAC signature timestamp window
- **Security**: Added Content-Type validation and fixed profanity filter ReDoS vulnerability
- **Security**: Added cross-cutting security improvements
- **Security**: Required BOT_SIGNING_SECRET for bot authentication (PRESETS-SEC-001)
- **High Severity**: Addressed HIGH severity preset audit findings
- **Medium Severity**: Addressed MEDIUM severity audit findings
- **Auth**: Improved moderator ID parsing for flexible formats
- **Error Logging**: Improved error logging and added batch documentation
- **Tests**: Resolved 172 pre-existing type errors in test files

### Deprecated

#### Type Re-exports
The following re-exports from `src/types.ts` are deprecated and will be removed in the next major version:

- **Preset Types**: Import from `@xivdyetools/types` instead
- **Auth Types** (AuthSource, AuthContext): Import from `@xivdyetools/types` instead
- **API Types** (ModerationResult, ModerationLogEntry, etc.): Import from `@xivdyetools/types` instead

**Note:** Project-specific types (Env, PresetRow, CategoryRow, VoteRow) remain unchanged.

**Migration Guide:**
```typescript
// Before (deprecated)
import { PresetStatus, CommunityPreset, AuthContext } from './types';

// After (recommended)
import type { PresetStatus, CommunityPreset, AuthContext } from '@xivdyetools/types';
```

---

## [1.1.0] - 2025-12-07

### Added

#### Preset Editing
- `PATCH /api/v1/presets/:id` - Edit existing preset (owner only)
  - Update name, description, dyes, tags
  - Duplicate dye combination detection (409 response with existing preset)
  - Content moderation on edited text
  - Stores previous_values for potential revert

#### Moderation Revert
- `PATCH /api/v1/moderation/:id/revert` - Revert flagged edit
  - Restores preset from previous_values
  - Logs reason in moderation_log
  - Clears previous_values after revert

### Changed

#### Database Schema
- Added `previous_values` column to presets table (stores pre-edit JSON)

#### Service Functions
- `updatePreset()` - Edit preset with validation and moderation
- `findDuplicatePresetExcluding()` - Check dye signature excluding specific preset
- `revertPreset()` - Restore from previous_values

### Files Modified
- `schema.sql` - Added previous_values column
- `src/types.ts` - PresetEditRequest, EditResponse, PreviousValues types
- `src/services/preset-service.ts` - Edit/revert functions
- `src/handlers/presets.ts` - PATCH endpoint
- `src/handlers/moderation.ts` - Revert endpoint

---

## [1.0.0] - 2025-12-07

### Added

#### API Endpoints

**Public:**
- `GET /api/v1/presets` - List presets with filtering and pagination
- `GET /api/v1/presets/featured` - Top 10 presets by vote count
- `GET /api/v1/presets/:id` - Get single preset details
- `GET /api/v1/categories` - List categories with preset counts

**Authenticated (Bot/Web):**
- `POST /api/v1/presets` - Submit new preset
- `POST /api/v1/votes/:id` - Vote for a preset
- `DELETE /api/v1/votes/:id` - Remove vote

**Moderator:**
- `GET /api/v1/moderation/pending` - List pending presets for review
- `PATCH /api/v1/moderation/:id/status` - Approve/reject preset
- `GET /api/v1/moderation/:id/history` - View moderation audit log

#### Features
- **Voting System**: User voting with deduplication (one vote per user per preset)
- **Preset Categories**: Organized browsing by theme/category
- **Search**: Full-text search across name, description, and tags
- **Pagination**: Configurable page size (max 100) with cursor-based pagination
- **Sorting**: By popularity, recency, or alphabetical

#### Content Moderation
- **Local Profanity Filter**: Multi-language bad word detection
- **Perspective API**: Optional ML-based toxicity detection (Google API)
- **Moderation Workflow**: Pending → Approved/Rejected/Flagged status flow
- **Audit Logging**: Full history of moderation actions with reasons

#### Authentication
- **Dual Auth Support**:
  - Bot API: Bearer token (BOT_API_SECRET) + X-User-Discord-ID header
  - Web App: JWT bearer token from OAuth worker
- **Moderator Verification**: MODERATOR_IDS environment variable for admin access

#### Infrastructure
- **Cloudflare D1**: SQLite-compatible database for preset storage
- **Hono Framework**: Fast, lightweight routing
- **Service Binding Ready**: Direct worker-to-worker communication support
