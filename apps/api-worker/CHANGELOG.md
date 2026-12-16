# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.21.5] - 2026-12-15

### Fixed

- Report the metric used to rank Harmony matches on every color wheel, including wheels that always use perceptual distance.
- Preserve the remaining lifetime of cached Universalis data when forwarding responses to clients.
- Accept a World or data center confirmed by either directory. Distinguish an unavailable directory from a confirmed unknown location.

## [0.21.4] - 2026-11-22

### Fixed

- A temporary failure to open the edge cache now lets market and character-resolution requests continue through their usual cache-miss paths. The next cache operation retries initialization.

## [0.21.3] - 2026-11-15

### Changed

- Conditional Core 6 adoption; preserve public v1 Chara response and family-size contracts.
- Source preparation only: preserve the earlier release, registry and consumer-acceptance gates.
  Merging waits until October 30 or later, satisfied prerequisites and new explicit authorization; publication, deployment and activation remain held.

## [0.21.2] - 2026-11-01

### Fixed

- Acquisition generation captures and validates a canonical game/schema pair for every sheet, batch and search cursor. Record schema provenance in candidate metadata; legacy pinned inputs require an explicit schema and byte-identical acquisition/facewear data before enrollment.
- Complete upstream review requests before adopting outputs, so late upstream failures leave existing files intact. Optional exact-request caching and offline replay support reproducibility checks; missing or invalid cached provenance fails without live fallback, and cache envelopes are written atomically (temp file + rename). Requests have a 30-second deadline and 64 MiB body ceiling.
- Document XIVAPI's supplied game-data translations as authoritative. Existing runtime data and translation files are unchanged by this maintenance-only change.

## [0.21.1] - 2026-10-29

### Security

- Bound XIVAPI Item search and Glasses response bodies to 2 MiB and 32 KiB before parsing;
  invalid JSON syntax, oversized bodies and failed reads become uncached upstream-unavailable responses.
- Normalize upstream and regional names with one 128-code-point cleaner, stripping controls
  and bidi formatting before cache/output. A new row shape excludes old unsanitized entries.
- Add isolated Chara upstream-operation budgets: public 30/minute and service 600/minute in
  production, with a 20× service multiplier. Existing row/Glasses waiters and cached data are
  free of this additional budget; a waiter whose owner is denied takes the operation over under
  its own budget, so one client's denial never reaches another; icon misses/revalidations pay
  for each actual fetch. Runtime limiter failures retain the documented public-read fail-open
  policy; these are soft limits.
- Accept an explicit icon game key only when it matches the configured or discovered current
  game version. Unknown query noise still shares storage; successful browser TTLs are unchanged.
- Adopt worker-kit 1.6.0's IPv6 /64 key option across the existing API, telemetry and proxy
  paths and the new Chara budget, preserving IPv4 and service classification.
- Store only bounded numeric version triples in telemetry, discarding valid prerelease text.
- Pin item-name builder inputs to immutable source commits and record exact-byte SHA256
  provenance. Local CSV inputs must match their pinned commit. A controlled 2026-10-29 refresh
  records per-language source provenance for ko/zh/ja, adds 65 Korean equipment names and strips
  two invisible direction marks. Chinese/Japanese table bytes and all bundled fonts stay
  unchanged; legacy shared metadata remains a historical snapshot.

### Changed

- Collect the lazy-table fixture's app import outside the request test budget. Hoisted
  evaluation counters still reject eager loading of each real table; assertions and timeouts
  are unchanged. Remove Discord's stale U+200F exception with the paired item-data cleanup.
- Start each local Discord notification configuration check in a fresh workerd harness,
  avoiding an unrelated multiworker hot-reload race while retaining every authentication,
  capability-isolation and request-limit assertion. No notification runtime behavior changes.
- Correct character resolver/cache/consumer documentation, remove the redundant 503 check
  and drop the unused CharaTwinRules re-export, retaining its local import and field use.

## [0.21.0] - 2026-10-20

### Added

- Optional canonical game-version query on character icon URLs. Versioned URLs retain a
  30-day immutable browser policy; moving unversioned URLs use a five-minute policy.
- Hermetic local workerd checks cover pending lookup and discovery ownership when the
  first client disconnects.

### Fixed

- Equipment and facewear caches now include upstream base, canonical game version,
  canonical schema and row shape. Every request captures that context once and sends
  the same pins to Item and Glasses. Discovery keeps the last complete context after
  failed refresh; a first failure permits uncached enrichment without alias-keyed entries.
- Icon fetches and internal cache keys now share a game version and do not partition
  by the worker request hostname. Previously delivered immutable browser entries keep
  their original lifetime; old internal unversioned entries are ignored.

### Changed

- Retained validated PNGs refresh conditionally after seven days using upstream ETag.
  A 304 reuses existing bytes as a normal 200 PNG; replacement bytes must pass the
  existing streamed one-MiB limit and PNG checks. Failed refreshes do not advance
  freshness or silently serve stale success.
- Concurrent Item/Glasses misses share decoded data within an isolate. Overlapping
  requests batch only their newly owned keys; the 256-key registry falls back to
  ordinary fetches when full. Truncated/error results remain uncached, completed
  results are not retained as a second cache, and joined data lookups report MISS.
  No cross-isolate deduplication or new total latency guarantee is implied.

## [0.20.1] - 2026-10-20

### Fixed

- **Shorter Acquisition lines for older tomestone gear**: when an item has a reachable
  vendor selling it outright for Poetics, omit the redundant base-item-plus-Poetics
  upgrade exchange. Regenerated 671 acquisition entries; for example, Augmented Lunar
  Envoy's Trousers of Fending now lists only Cihanti's 510-Poetics purchase. Upgrade
  exchanges without a reachable direct Poetics purchase remain listed.

## [0.20.0] - 2026-10-11

### Added

- **`POST /v1/chara/resolve` answers `uiCategory` per slot**: the named item's `ItemUICategory`
  row, omitted when unknown. For a main hand it says which class the weapon or tool is, which
  decides whether the GPOSERS list writes an Off Hand line. An off-hand that is the main weapon's
  own model carries the main hand's category.
  - The row cache shape moves from 4 to 5, so every cached row refetches once: a cached row
    without a category must not replay.

## [0.19.0] - 2026-10-11

### Changed

- **`POST /v1/chara/resolve` names a model family by its lowest eligible row that has an
  acquisition line**, else its lowest eligible row, as before (a retired family by the same rule
  over all of its rows). The lowest row often had no known source while an identical twin did:
  old non-Augmented tomestone gear is no longer sold (Crystarium Ring of Fending vs Augmented
  Crystarium Ring of Fending), Housemaid's vs Loyal Housemaid's, Makai vs Common Makai, a relic
  vs its Replica. The invisible bracelet model now answers The Emperor's New Bracelet instead of
  Promise of Innocence.
  - `rules` lists the rule set holding `itemId` first, so "the first set holds `itemId`" stays
    true when a higher row is named.
  - `alternates` always carries the family's lowest row when it is not `itemId`, so
    `min(itemId, alternates)` is a stable family key. `itemId` itself can move when a patch adds
    or removes an acquisition source.
  - No cache shape change: the row cache keeps raw rows, and the rule is applied at resolve time.
  - Over the 1,093-file `.chara` corpus (with 0.18.1's table), a named slot's top-level
    `acquisition` is absent on 27 of 10,875 slots instead of 1,304; none of the 27 has a lined twin. The web Glamour Reader
    and `/glamour` choose their default through core 5.11.0's `defaultCharaTwin`, which gains the
    same preference.

## [0.18.1] - 2026-10-11

Data only: no route, schema or cache-shape change. Regenerated with `--pinned` (Teamcraft
`acc77d40`, XIVAPI `541c0c12e07da325`), so the table diff is exactly the reviewed additions below
plus the PvP wording; no existing line was removed.

### Fixed

- Web research fills 803 more Acquisition blanks, recorded as name-pinned entries with evidence URLs
  in `reviewed-item-sources.json`. A researched line was kept only when it passed one of: an exact
  match in the official Online Store catalog (314 store lines, including pieces sold inside an attire
  coffer), the pinned quest data listing the piece among the quest's rewards (111 quest lines), or an
  independent verification pass, mostly against the Lodestone (363 lines). Fifteen more follow
  maintainer decisions: the 14 FANTASIAN collaboration pieces read `FFXIV Online Store` like their
  set-mate although the sale has ended, and the Mad Bird Ring reads `Jumbo Cactpot`. Covered: current store
  sets, quest rewards behind the Calamity Salvager's repurchase lists, seasonal and collaboration
  events, Feast ranking rewards, Veteran Rewards, Hall of the Novice, edition bonuses, Moogle Treasure
  Trove, Cosmic Fortune prizes, Ceremony of Eternal Bonding attire and five Dawntrail duty families
  (The Underkeep, The Meso Terminal, Mistwake, Windurst: The Third Walk, The Clyteum). The table now
  has 24,922 lines; facewear sources cover 60 of 61 styles (720 of 732 variants).
- Seasonal and collaboration event gear that is not on the Online Store now reads `Event Name (YYYY)`,
  the event's own title and the year the piece was first offered (for example
  `Valentione's Day (2026)`, `Yo-kai Watch: Gather One, Gather All! (2016)`), as the GPOSERS guide
  specifies. The research supplies the event title and year that design decision D12 had no source
  for; the generator itself still drops seasonal-shop sources, so these lines live only in the
  reviewed table.
- Every PvP Series reward line reads `PvP Series Rewards`, the guide's fixed string, including the
  three earlier `PvP Series N - Level N` lines (11 items).

## [0.18.0] - 2026-10-09

Stacked on 0.17.0 (remediation Sprint 18): `facewear-unlocks.json` and `facewearAcquisitionFor` sit
beside 0.17.0's lazily loaded acquisition table, which the resolve route loads before it resolves.

### Added

- `retired: true` on a resolved item whose whole model family is retired (Aetherial, Deepmist, or
  Dated at level 50 or below): the slot is named from every row of the family instead of answering
  `null`, because the character is wearing a real item. Absent whenever an eligible row names the
  item; an off-hand pairs with such a main hand through the same rows. No cache shape change: the
  row cache keeps raw rows.

- Optional `glasses.acquisition` on character equipment resolution now describes where to obtain
  the facewear style's "The Faces We Wear" unlock Item, shared by its base and color variants.
  The build follows `Item.AdditionalData` and `GlassesStyle.Glasses` links: 61 styles / 732 variants,
  with known acquisition sources for 54 styles / 648 variants. Unknown sources remain omitted.
  Regeneration stays pinned to the recorded Teamcraft commit and XIVAPI version.

### Fixed

- Web research and pinned client/shop checks fill 379 additional Acquisition blanks: 273 Anemos equipment upgrades, 22 Cosmic v1.1/v1.2 tools, 43 Commendation Crystal exchanges, nine Ose Wyd purchases, five Mica items, 12 current store pieces and 15 facewear unlocks. Reviewed item sources retain evidence URLs and fail regeneration if an Item ID changes name. The same pins now leave 5,000 blank item/unlock rows; expired seasonal and unsupported unreleased sources remain omitted.

- Coffer acquisition follows fixed quest rewards missing from the source index and includes coffer vendor offers. All 212 coffer-only equipment lines across 40 coffers now identify their acquisition source; reviewed Kupo of Fortune and retired PvP rewards have explicit sources. Existing quest/random-source exclusions still apply when another acquisition route exists.
- Corrected Kornago Merchant's placement in Central Shroud near Bentbranch Meadows and the separate North/South Horn expedition antiquarians. These locations fill 50 previously blank equipment and facewear unlock lines, including Tule, Torna and Carwen vendor pieces in North Horn; Lix, Tycoon and Scherwiz remain in South Horn.

- Character equipment resolution filters Aetherial and Deepmist items, and Dated items requiring level 50 or below, from the primary name, alternates and wear checks. It selects the lowest eligible row with the same slot and model; a family with no eligible row is named from all of its rows and flagged `retired` (above). Cached rows now include equipment level under a new cache namespace.
- Acquisition sources now list all 22 Palazzo Diamond weapons under Dancing Mad (Ultimate), all 44 First Light / Sacramental weapons (including Word of the Radiant and Word of the Blest) under Pilgrim's Traverse, the level-44 Templar armor set under Dzemael Darkhold, and both Shin-Zantetsuken weapons under Baldesion Arsenal. The generator retains these mappings on refresh.
- Glamour acquisition lines for all 127 pieces from Mewazunte in Tuliyollal now omit the currency amount. The acquisition generator preserves the vendor-only wording on future refreshes.
- Glamour acquisition lines for all 127 pieces from Varsarudh in Old Sharlayan now omit the currency amount. The acquisition generator preserves the vendor-only wording on future refreshes.
- Glamour acquisition lines for all 55 pieces from fiend costume coffers now list Enie in Ishgard's Firmament and the 3,000 Skybuilders' Scrips cost. The acquisition generator preserves this wording when the table is refreshed.

## [0.17.0] - 2026-10-06

Sprint 18 of the 2026-10-04 remediation plan (`docs/audits/2026-10-04-deep-dive/`, `docs/audits/2026-10-04-dead-code/`): BUG-037,
BUG-038, BUG-039, BUG-040, OPT-002, DEAD-035. Minor rather than patch, as 0.15.0 and 0.16.0 were: clients can now get a
400 for numeric spellings that used to be silently truncated. Merging deploys production.

### Fixed

- **A telemetry beacon is charged once** (BUG-037). `POST /v1/telemetry` was registered on both the exact path and
  `/v1/telemetry/*`; Hono's `/*` also matches the bare path, so every beacon drew two tokens and the effective cap was
  120 per 60 s instead of the intended 240. Only the `/*` registration remains, so `/v1/telemetry/x` stays limited
  (api-worker-05) and is charged once.
- **Malformed numeric query parameters answer `400 VALIDATION_ERROR`** (BUG-038). `parseIntParam` / `parseFloatParam`
  read a numeric prefix (`1e2` became 1, `2abc` 2, `50.9` 50, ` 7` 7). They now accept only `^-?\d+$` for integers
  (which must also be safe integers) and `^-?\d+(\.\d+)?$` for numbers. Rejected: `1e2`, `2abc`, `50.9` for an
  integer, `10px`, ` 7`, `+5`, `0x10`, `1.`, `.5`, `1,5` and integers beyond 2^53. Still accepted: `007`, `-12`,
  `12.50`. Affects `limit` and `maxDistance` on `/v1/match/within-distance`, `page`, `perPage`, `minPrice` and
  `maxPrice` on `/v1/dyes`, `companions` on `/v1/harmony` and `stops` on `/v1/wheels/:id`; documented in
  `docs/guide/errors.md`.
- **A game patch no longer leaves the `.chara` row cache stale for a week** (BUG-040). With `XIVAPI_VERSION = "latest"`
  the literal alias was the cache namespace, so pre-patch rows lived 7 days plus 1 day of stale-while-revalidate.
  `XivapiClient.cacheNamespace()` now resolves `latest` through `GET /api/version` (memoized per isolate for 10 minutes,
  retried after 60 s on failure, 3 s timeout) and keeps the last resolved key while the lookup fails; searches send that
  same key. A pinned key is used as is, with no request. Each patch therefore invalidates every cached row once.

### Changed

- **The chara JSON tables load lazily** (OPT-002). `acquisition.ts` and `regional-names.ts` load their JSON through a
  memoized `import()`; `POST /v1/chara/resolve` starts both loads and awaits them before resolving. Module evaluation,
  measured in Node, dropped from about 1,000 ms to about 87 ms with the bundle size unchanged, so every other route,
  `/health` included, starts cheaper. The first resolve in each isolate pays the table load instead (about 0.9 s in
  Node; not measured in workerd).
- **The Universalis service-binding multiplier is one tested constant** (BUG-039). `SERVICE_BINDING_BUDGET_MULTIPLIER`
  moved to `src/universalis/config/service-budget.ts`, and `tests/wrangler-config.test.ts` imports it, so a drift from
  the `UNIVERSALIS_SERVICE_RATE_LIMITER` limit fails a test. No runtime change.

### Removed

- The unused `createMockKV` re-export from `tests/test-utils.ts` (DEAD-035).

### Tests

- 604 tests. Each fix was written red first and mutation-checked.

## [0.16.1] - 2026-10-04

Sprint 7 of the 2026-10-03 security audit (`docs/audits/2026-10-03-security/`).

### Security

- **FINDING-011 — the Universalis market proxy's cache-miss limit now counts through native Workers
  Rate Limiting.** `GET /universalis/aggregated/:datacenter/:itemIds` (and the `/api/v2` mount) used
  a module-scope, per-isolate in-memory limiter, which a client routed across isolates simply
  outran and which did not match the privacy guide's description of the counting. It now draws on two
  bindings: `UNIVERSALIS_RATE_LIMITER` per client IP (30 / 60 s in production, 60 in dev) and
  `UNIVERSALIS_SERVICE_RATE_LIMITER` for the service-binding key (600 / 60 s in production, 1200 in
  dev — BUG-048's 20x), with the `RATE_LIMIT` KV namespace as the fallback when a binding is absent
  (`universalis:ip:` / `universalis:svc:` prefixes). The per-isolate limiter and its test hook are
  gone. The limit is therefore now enforced **per colo** rather than per isolate, and the 429's
  `X-RateLimit-*` headers are unchanged (`Remaining` is `0`; successful proxy responses carry no
  rate-limit headers). Unchanged: charge on cache miss only (FINDING-025), the separate service-binding bucket, the
  429 body and `Retry-After`, fail-open. `tests/wrangler-config.test.ts` pins each binding's limit and
  period to that environment's `RATE_LIMIT_REQUESTS` / `RATE_LIMIT_WINDOW_SECONDS`.
- **FINDING-022 — Workers Logs pinned off.** `[observability] enabled = false` at the top level and
  `[env.production.observability] enabled = false` are declared explicitly, asserted by
  `tests/wrangler-config.test.ts` (no `enabled = true`, no inline `observability`, no `logpush`, no
  `tail_consumers`). Turning it on requires both privacy policies to change in all six languages in
  the same change.
- **Retired custom domain.** The maintainer removed `proxy.xivdyetools.projectgalatine.com` in the
  dashboard on 2026-10-05, so its route line is gone from `[env.production]`. A deploy re-attaches
  every custom domain listed there. `proxy.xivdyetools.app` still serves the same compatibility
  mount, and a test pins the three remaining routes.

## [0.16.0] - 2026-09-28

Lands after 0.15.0 (the acquisition lines, PR #207).

### Added

- **`items.<slot>.rules` on `POST /v1/chara/resolve`** — a new response field: the family's distinct
  in-game rule sets, lowest row first (so the first set holds `itemId`), each `{ itemIds,
  dyeCount, glamourable, wearMask, grandCompany }` — dye channels, the glamour flag, the race/gender
  wear mask and the Grand Company lock (`0` = any). `[]` when XIVAPI's answer lacked the fields.
  There is no job list: since patch 7.4 any job can wear any piece for glamour. The one Item search
  now also asks for `DyeCount`, `IsGlamorous`, `EquipRestriction.*` and `GrandCompany.row_id`, and
  the cache's `SHAPE_VERSION` goes 1 → 3 so no week-old row replays without the field. Every
  existing field is unchanged. Documented in the Character Equipment reference.
- **Our own workers get their own `/v1/*` bucket** (`SERVICE_RATE_LIMITER`, 1300 / 60 s, namespace
  ids 1005 prod / 1006 dev). A service-binding request carries no `CF-Connecting-IP`, so every
  discord-worker `/glamour` resolve used to share the one `'unknown'` key at a public IP's 60 a
  minute. The same 20x ceiling BUG-048 gave the Universalis routes; the bot still limits each user.
- **`glamour` in the telemetry tool allowlist** (the web app's tenth tool).

### Changed

- **The capped alternates name every rule set.** They were the next eight rows by row id, so a
  family with many Dated rows could cut the one twin that takes the dye, and the reader then said
  nothing fixes the piece. The lowest row of each rule set now goes in first, then the rest in row
  order, still at most 8 and still sorted by row id.
## [0.15.0] - 2026-09-27

### Added

- **`acquisition` on each resolved item and alternate** (`POST /v1/chara/resolve`): where the item
  comes from, as one English line in the GPOSERS submission format ("Crafted (WVR Lvl. 92) /
  Independent Merchant - Urqopacha - Worlar's Echo (28,483 Gil)"). Omitted when unknown. The table
  (23,585 lines for 29,058 equippable items) is built by hand after each patch by
  `scripts/build-acquisition.ts` from Teamcraft's data files (MIT, one pinned commit) and XIVAPI, and
  ships with the worker (`src/chara/data/acquisition.en.json`, provenance in
  `acquisition.meta.json`); nothing is fetched at request time. Every twin carries its own line, so
  a client that lets the player name a different twin writes that twin's source. Design:
  `docs/superpowers/specs/2026-09-27-glamour-acquisition-design.md`.

### Fixed

Found in the review of PR #207, before 0.15.0 shipped:

- **A vendor's outpost names the settlement, never the stable, shop or forge beside the vendor**
  (`scripts/acquisition/labels.ts`, spec D10). Only map labels the game draws as an aetheryte
  (`MapMarker.DataType` 3) or with the settlement symbol (icon 060448) count, and the segment is left
  out when none is within 3 map units. 624 lines changed: 414 segments now name the settlement
  ("E-Una-Kotor - South Shroud - Quarrymill", was "… - Chocobokeep"; "Revenant's Toll", was "Rowena's
  House of Splendors" or "The Diamond Forge") and 263 lose the segment (facilities such as The
  Workbench and Crystal Tower, and a few places the map draws only as landmarks, such as Memeroon's
  Trading Post). Regenerated from the same pinned inputs with the build script's new `--pinned` flag.
- **Quest, Deep Dungeon, desynthesis and random-container sources count as "the only source" only
  against the item's whole source set** (`scripts/acquisition/select.ts`). A quest beside a random
  container was printed as the only source, because only the sources read before it were counted. No
  current line changes.

## [0.14.6] - 2026-09-21

### Changed

- **The invalid-wheel API error says "Invalid color wheel"** (`src/lib/validation.ts`), American
  spelling per `.agents/skills/audit-shared/american-english.md`. The error is public API surface,
  so consumers matching on the message string see the new text.

## [0.14.5] - 2026-09-20

Docs only — no route, response or worker code change.

### Fixed

- **The reference page overstated 0.14.4.** `docs/reference/dyes.md` and the 0.14.4 note below said
  the accent / `ß` / width fold applies to `q=` in general. It applies to the localized search (any
  non-English `locale`); the default English search still goes through `searchByName` and is
  unchanged, so `q=schneeweiss` alone returns nothing while `q=schneeweiss&locale=de` matches
  `Schneeweißer`. Found in the 2026-09-20 pre-merge review of PR #192.

## [0.14.4] - 2026-09-20

From the 2026-09-19 i18n audit (`docs/audits/2026-09-19-i18n/`, I18N-005 and I18N-009).

### Changed

- **`GET /v1/dyes/search?q=` matches more rows with a non-English `locale`.** No worker code
  changed: for every locale but `en` the route calls `DyeService.searchByLocalizedName`, and
  `@xivdyetools/core` 5.4.0 now folds case, accents, `ß`
  and half-/full-width forms on both sides (`schneeweiss` finds `Schneeweißer`, `creme` finds
  `jaune crème`, a half-width `ｽﾉｳ` finds `スノウホワイト`). A client that relied on an accented
  query *not* matching its unaccented spelling will see extra results. Documented on the
  reference page (`docs/reference/dyes.md`). The default English search (`locale` omitted or `en`)
  still goes through `searchByName` and is unchanged.

### Fixed

- **I18N-009**: `Variables.locale` (`src/types.ts`) spelled the six locale codes as a literal
  union while `validation.ts` imported the type; a seventh locale would have compiled against
  the stale list. It is now `LocaleCode` via `import type`. Type-only — no runtime change.

## [0.14.3] - 2026-09-18

Developer docs site only (`docs/`, served on developers.xivdyetools.app) — no route, response or
worker-code change. From the 2026-09-18 documentation audit
(`docs/audits/2026-09-18-documentation/`, DOC-032 and DOC-037), which found the same gaps on the
public site that it had found in the monorepo hub copies.

### Fixed

- `guide/rate-limits.md` and `guide/responses.md` showed `X-RateLimit-Remaining: 42` — a value
  production can never emit, and one that contradicted the warning box directly beneath it. With
  the native Workers Rate Limiting binding the header is `limit − 1` (`64`) on an allowed request
  and `0` on a refused one (`packages/worker-kit/src/rate-limiter/backends/cloudflare.ts`; the
  same file's fail-open branch answers `limit`, `65`, while the binding itself is unavailable).
  Both examples now show `64`.
- `GET /v1/dyes` `page` is capped at 1000 and `GET /v1/dyes/search` `q` at 100 characters
  (`src/routes/dyes.ts` — a 400 past either). Neither cap was documented: both endpoint cards and
  the Numeric Ranges table in `guide/errors.md` now state them.
- `CLAUDE.md`'s deployment checklist no longer carries a "currently `0.14.1`" version note — it
  was a current-version claim outside the two documents that may hold one, and already stale.

## [0.14.2] - 2026-09-17

Sprint 11 of the 2026-09-16 deep-dive remediation (`docs/audits/2026-09-16-deep-dive/`).

### Fixed

- **BUG-019** — `CacheService.get()` (`src/universalis/services/cache-service.ts`) `waitUntil()`'d
  the SWR-expiry `cache.delete()` with no `.catch`, unlike its `storeAsync` sibling; a Cache API
  storage error there became an unhandled rejection inside `waitUntil()`. Swallowed and
  optionally debug-logged via a minimal injectable logger.

### Changed

- **REFACTOR-004** — `routes/match.ts`'s `/closest` 404 hand-rolled its own JSON instead of
  throwing through `ApiError` / `app.onError`, the envelope of record (`error` / `message` text
  unchanged). `app.onError`'s `meta` now carries `locale` under the same rule success responses
  already use (`lib/response.ts`'s `buildMeta`, now shared instead of duplicated) — present only
  when `localeMiddleware` set a non-`en` value, so only on `/v1/*`. `docs/guide/errors.md` and
  `docs/guide/responses.md` updated to show it.

### Tests

- **BUG-037** — new `tests/routes/dyes-facewear-404.test.ts` covers the legacy-Facewear
  negative-id 404 (`routes/dyes.ts`) at the HTTP level, which previously had only core's own
  unit-level coverage of the underlying helper.
- **BUG-036** — `tests/lib/dye-serializer.test.ts`'s boolean/enum fields (`isMetallic`,
  `isPastel`, `isDark`, `isCosmic`, `isIshgardian`, `consolidationType`) were only ever asserted
  via `.toBeDefined()`, which cannot fail on a wrong value. Replaced with three `toStrictEqual`
  literal-object snapshots against real dyes from `packages/core`.

## [0.14.1] - 2026-09-16

### Removed (2026-09-15 dead-code audit)

- `CacheConfigKey` type alias (`src/universalis/config/cache.ts`) — imported only by `cache.test.ts`; `router.ts` and all other consumers import `CACHE_CONFIGS` directly and never named the type. Replaced its one test usage with a test-local `type CacheConfigKey = keyof typeof CACHE_CONFIGS;` in `src/universalis/config/cache.test.ts`, then removed the export (2 lines) from `cache.ts`. See docs/audits/2026-09-15-dead-code/findings/DEAD-016.md

## [0.14.0] - 2026-09-05

Exposes PR #167's selectable color wheels (core 5.2.0) through the public API and its docs. Four
new `GET` endpoints under `/v1`, all deterministic and cached like the dye routes; nothing existing
changed shape.

### Added

- **`GET /v1/wheels`** — the five wheels (`rgb`, `ryb`, `munsell`, `oklch-hue`, `oklch-lightness`)
  in core's display order, each `{ id, tag, name, isDefault }`; `name` localized via `?locale=`.
- **`GET /v1/wheels/:id`** — one wheel's `ringStops` (`?stops=` 3–360, default 72; in-gamut hex,
  evenly spaced) and `dyes[]`, the position of every dye on that wheel (`wheelHue`, 3 decimals).
- **`GET /v1/harmony/types`** — the ten harmony types with their hue `offsets` and localized names
  (wire ids are the share-URL spelling, `split-complementary`; the locale key is camelCase, mapped
  by `harmonyLocaleKey`).
- **`GET /v1/harmony`** — core's `generateHarmonySlots` over the whole database: base by `dye=`
  (auto-detected id, like `/v1/dyes/:id`) or `hex=` (never both), `type`, `wheel`, `method`,
  `strict` (ΔE vs hue-angle ranking), `companions` (0–5), `preventDuplicates`, `excludeIds` and the
  eight dye filters. Response: `base`, `harmonyType` (+ `harmonyTypeName`), the wheel summary,
  `method`, `strict`, `distanceUnit` (the method when strict, `degrees` otherwise), `baseWheelHue`,
  and `slots[]` = core's `HarmonySlot` with `deviance` renamed `distance` (4 decimals, `null` with a
  `null` dye) and dyes serialized as Dye Objects. The base dye is always excluded from its own slots.
- Error codes `INVALID_COLOR_WHEEL` and `INVALID_HARMONY_TYPE` (400, `details.expected` lists the
  valid ids). An unknown wheel is **refused**, not silently mapped to `rgb` as the bot does — the
  same policy og-worker applies to `?wheel=` and this API applies to `?method=`.
- The API holds no wheel list, offsets table or hue math of its own: ids, tags, defaults,
  parsing (`parseColorWheelId`), `HARMONY_OFFSETS`, `isKnownHarmonyType` and the localized names all
  come from `@xivdyetools/core`.

### Docs

- New **Harmony** reference group (`reference/harmony.md`): the five-wheel table with the research's
  "material, not cosmetic" figures, four console cards, and `wheel` / `wheelPosition` /
  `harmonySlot` field folds pinned to the serializers by `tests/docs-fields-parity.test.ts`. The live
  index paints `/v1/wheels/ryb`'s ring stops and a triadic harmony on the RYB wheel; the home page
  gains an eighth tile with the Harmony glyph; `errors.md` gains the two codes and the `wheel` /
  `type` enums. Counts (15 endpoints, 4 sections) flow from the registry.

### Depends on

- `@xivdyetools/core` ≥ 5.2.0 and `@xivdyetools/types` ≥ 3.2.0 (PR #167) — publish those first.

## [0.13.0] - 2026-09-05

Developer docs restyle (`developers.xivdyetools.app`) on the confirmed **API Docs Directions 1d**
(design register, 2026-09-04). No change to the `/v1` contract or to any route.

### Changed

- **The docs site wears the web-app's clothes.** Same font contract (Space Grotesk / Onest /
  Fragment Mono, self-hosted from `docs/public/fonts/` — the default theme's Inter files no
  longer ship, `vitepress/theme-without-fonts`) and the 5.0 dark palette with the one `#EA4133`
  accent, replacing the stock VitePress look and its gold `#c0a060` brand. Dark is the only theme
  (`appearance: 'force-dark'`); light follows from the same variable table when it is drawn.
- **Console chrome.** 54 px bar with the flat six-stripe mark + wordmark + mono `API` tag, Home /
  Guide / Reference as 38 px chips (active = accent fill), search in the bar (`/` opens it),
  `xivdyetools.app ↗` as an outlined chip; 252 px settings column with mono section labels and
  right-aligned endpoint counts; mono right rail. On phones the hamburger and local nav are
  replaced by a bottom section sheet opened from the bar's active chip.
- **`/reference/` is the live endpoint index.** One row per endpoint, grouped by section, each
  making one real request on load — the hexes in the answer are painted as a swatch strip, an
  answer with no colors prints its count, a failure prints the API's own error text verbatim,
  and the two no-preview rows (`POST /v1/chara/resolve`, the icon proxy) say so and never fetch.
- **Every endpoint is one console card** (`EndpointCard.vue`, replacing `TryIt.vue`): the
  parameter form on the left **is** the parameter table (the Markdown `### Parameters` tables are
  gone — one source of truth per endpoint), the Dye Object's 19 fields fold under it, the response
  pane on the right sends on tap only (URL echo · Send · cURL · `status · ms · X-Request-ID` ·
  two-color JSON). `POST /v1/chara/resolve` gets an editable JSON body; the icon proxy card
  renders the PNG it fetches. Quick Start makes the first request with the same card.
- **Home** is 1b's hero — eyebrow, headline, base-URL field with Copy, the two actions, a labeled
  *sample* envelope (nothing on the home page fetches) — and seven tiles, glyphs from
  `@xivdyetools/svg` only where a tool exists (Matching → extractor, Character Equipment → swatch,
  Languages → globe). The seventh tile is now **Character Equipment**.
- Markdown code fences render on a two-color Shiki theme (keys accent, values text) so they read
  the same as the card's JSON view.
- The endpoint registry (`docs/.vitepress/theme/lib/endpoints.ts`) is the single source for the
  sidebar counts, the live index, the section sheet and the `N ENDPOINTS` tags.
- **The docs site has its own app icon** — "6B · Socketed" (`App Icon.dc.html` Turn 6, confirmed
  2026-09-04): the paint can in machined steel carrying the single red dye family, on a red socket
  board over a warm near-black tile. It separates from production's icon by *ground* (dark board
  vs solid red tile), not by hue. `docs/public/icons/docs-icon.svg` is the source and renders the
  180 px touch icon; per the design's small-size note the tab-size set — `favicon.svg` and the
  16 / 32 px PNGs — is a **board-free** variant (same tile, glow and steel can, no socket board,
  can at ×0.9) that `apps/web-app/scripts/generate-api-docs-icons.mjs` derives from the source
  (the web-app owns `sharp`). The bar keeps the flat six-stripe mark, the rule below 20 px.

### Removed

- **The Universalis market-board proxy is no longer documented on the public site** (decided
  2026-09-04). Universalis serves CORS itself, so a third party routing through us gained only our
  edge cache while spending the shared upstream 429 budget the web-app's Market Board and the bot's
  `/budget` depend on. The routes are unchanged (`/universalis/*` canonical, `/api/v2/*` compat);
  `docs/reference/universalis.md`, its sidebar entry and every guide-page mention are gone, and the
  `marketItemID` / consolidation guidance moved to the Dyes page.
- `TryIt.vue` and the `--try-it-*` CSS variables.

### Fixed

- `guide/errors.md` now lists `INVALID_BODY` (400 / 413) and `UPSTREAM_UNAVAILABLE` (503) — both
  were live on `/v1/chara/*` but missing from the code catalog.
- `guide/responses.md` no longer calls `/health` "the one exception" to the envelope: `/health`
  is outside `/v1`, and `GET /v1/chara/icon/:iconId` returns a PNG. It and `reference/chara.md`
  also say that `X-Cache` (and `Age`) are not CORS-exposed, so browser code cannot read them.
- The Dye Object table's `currency` row listed three values; the API serves four (`Venture
  Coffer` for the 20 coffer dyes). A new test (`tests/docs-fields-parity.test.ts`) now pins the
  documented field list to `serializeDye()`'s keys and order.

### Review remediation (PR #168, 2026-09-05)

Fifteen review findings, all verified in the built site before and after:

- **Search** could not see parameters or fields (they live in card attributes / theme data, which
  the local-search indexer strips). `docs/.vitepress/search-index.ts` expands every card into
  Markdown under its own heading at index time — `isMetallic` now finds the six dye-returning
  cards; the rendered pages are unchanged.
- **Docs are gated in CI.** api-worker gains a `build` script (`vitepress build docs`) so turbo's
  existing `build` task runs it on every PR, and `type-check` now also runs `tsconfig.docs.json`
  (DOM lib) over `docs/.vitepress/**/*.ts`. Previously `build:docs` ran only inside the deploy
  workflow, immediately before `wrangler deploy`.
- **Footer** (the SQUARE ENIX disclaimer + Discord link) is shown on every page; VitePress hides
  it wherever a sidebar exists. The mobile section sheet also carries `xivdyetools.app ↗` and
  `Discord ↗`, so phones have off-site exits again.
- **768–959 px** no longer overflows the bar (VitePress shows the nav chips from 768; they and the
  280 px search field are now icon-only below 960, where the section sheet is the navigation).
- **≥ 1440 px** sidebar items no longer pin to the viewport edge while their counts float at the
  far right of the widened box; the bar's wordmark follows the same centered offset.
- **Local nav kept for its "On this page" dropdown** below 1280 px (it was hidden wholesale,
  leaving no way to jump between a page's endpoints on tablets); only its sidebar opener is
  hidden, and the closed mobile sidebar is now `visibility: hidden` so its eight links leave the
  tab order. The empty "…" flyout VitePress renders once `appearance` is forced and
  `socialLinks` are gone is hidden too.
- **Section sheet**: closes itself if the viewport crosses 960 px while open, locks page scroll,
  moves focus to Close, traps Tab, restores focus to the chip, `aria-modal`.
- **`reference/index.md`'s explanatory paragraph** was silently dropped (the component had no
  slot) — restored.
- **Fields fold** on every dye-returning card (stain / search / batch / both matching cards), not
  just two; the Dyes intro no longer claims otherwise.
- **cURL on the POST card** copied a re-serialized body and swallowed a parse error as "clipboard
  denied"; it now copies the textarea verbatim (what Send posts) and surfaces a clipboard failure.
- The sidebar count span no longer leaks into the prev/next pager; two overrides that lost to the
  default theme's scoped selectors (sidebar hover color, bar title padding) carry the
  specificity they needed; the blob URL from an icon-card Send is revoked on unmount; the unused
  `search` glyph branch is gone.

## [0.12.0] - 2026-09-04

### Changed

- **`?method=oklab` changes both its ranking and its numeric scale**, inherited from
  `@xivdyetools/core` 5.1.0, where `getDeltaE_Oklab` became **ΔEOK2** (CSS Color 4 §20.4 —
  `a` and `b` scaled by 2). No code here changed; the behavior does, so this is a minor
  bump rather than a patch.

  A given pair's `distance` is roughly 1.4–2× its former value. A pure lightness difference
  is unchanged (black-to-white is still exactly `1.0`), a pure chroma difference nearly
  doubles, and the widest pair in sRGB — green to magenta — now reaches `1.244`, so the
  method no longer fits the `0 – 1` range the docs used to quote. `GET /v1/match/closest`
  can return a **different dye**, and `GET /v1/match/within-distance` returns **fewer**
  results for an unchanged `maxDistance`: over the 125-dye set, pairs under `0.05` fall
  112 → 27 and pairs under `0.2` fall 2,587 → 1,345.

  `ciede2000` is still the default and is byte-identical; `cie76`, `redmean`, `rgb` and
  `distinguish` are untouched.

  ⚠️ Match responses are served with `s-maxage=86400`, so for up to 24 hours after deploy
  the edge may mix pre- and post-change `oklab` distances for the same query.

### Fixed

- **`docs/reference/matching.md` no longer documents the retired ΔEOK scale.** The method
  table called `oklab` "ΔEOK, 0 – 1", and the two guidance passages quoted `0.05`
  ("perceptually very close") and `0.2` ("noticeable") — thresholds calibrated against the
  pre-5.1.0 metric. They now name ΔEOK2, give the real `0 – ~1.244` range, and use the
  suite's recalibrated band cuts (`0.03` / `0.17`), with a migration note for anyone whose
  client tuned a `maxDistance` against the old numbers.

## [0.11.1] - 2026-09-03

### Changed

- `VALID_LOCALES` derives from core's `SUPPORTED_LOCALES` instead of re-spelling the six
  codes (I18N-004). No behavior change — every copy agreed — but adding a locale, or
  folding `zh-TW` into `zh` as an earlier audit deferred, meant finding all of them.

## [0.11.0] - 2026-09-02

### Fixed — 2026-09-02 deep-dive audit, Sprint 9

- **The Discord bot fleet no longer 429s itself on `/budget`** (BUG-048). The Universalis per-IP
  miss budget collapsed to one shared bucket for every caller without `CF-Connecting-IP` — which is
  every service-binding request. Production allows 30/min, so once ~30 *distinct* datacenter/item
  combinations missed the cache inside one window in one isolate, the 31st `/budget` in **any**
  guild got a 429. The "charge on miss only" mitigation protects repeats of the *same* key, which
  is not the pattern `/budget` produces: every new dye/world pair is a fresh miss. Service-binding
  traffic now has its own key and a 20× budget — separated rather than removed, since a ceiling a
  bot bug cannot turn into an unbounded fan-out at Universalis is worth keeping.
- **`?sort=` no longer 400s the dye listing** (BUG-047). An empty-but-present value was treated as
  supplied, and the enum parser with no default throws `MISSING_PARAMETER` — a hard 400 on an
  *optional* parameter, with a code saying it was missing. Any client building
  `&sort=${state.sort ?? ''}` got that instead of an unsorted list.
- **A 3xx from Universalis is no longer echoed as the response status** (api-worker-04). It produced
  a redirect with a JSON body and no `Location`, and slipped the `no-store` guard (which fired only
  at `>= 400`), so a 301 was heuristically cacheable. Statuses are clamped to the set this API
  means to speak; `no-store` now covers every non-2xx.
- **`/v1/telemetry/<anything>` is rate-limited** (api-worker-05). The subtree was exempted from the
  API bucket by prefix but the telemetry bucket was registered on the exact path only — Hono's
  `use()` does not append `/*` — so it traversed both limiters untouched.
- **The root's documentation link points at a host that serves it** (api-worker-07).

### Changed

- **⚠️ Dye id routes accept only canonical spellings** (api-worker-06). `parseInt` alone made
  `/v1/dyes/1e3` return the stainID-1 dye with HTTP 200 and a 24-hour shared-cache TTL, and
  `/v1/dyes/5729abc`, `/v1/dyes/+5729` and `/v1/dyes/007` each cached the same payload under a key
  of its own. `/:id`, `/stain/:stainId` and the `batch` id list now require `-?[1-9]\d{0,9}`.
  **A client sending a non-canonical spelling now gets a 400 where it used to get a dye.** The
  bound is deliberately loose: this checks the spelling, and `resolveIdType` still owns the range,
  so a well-formed but unassigned id keeps its useful 404.
- **Universalis cache keys use a fixed synthetic origin** (OPT-004). They embedded the *request's*
  origin, so one answer was stored under three disjoint namespaces (`data.xivdyetools.app`, the
  legacy `proxy.*` domains, and `https://internal` for the service binding) — three upstream
  fetches per TTL window for one payload. Worse, the coalescer key was already origin-free, so a
  cross-origin waiter took the winner's data and never populated its own namespace, repeating the
  miss every window. One cold cache on deploy.
- The two raw `console.log` calls per market request are gone (api-worker-12) — the only logging in
  this worker that bypassed `@xivdyetools/logger`. `X-Cache` already carries the same signal.

### Documentation

- `docs/guide/rate-limits.md`: `X-RateLimit-Remaining` is documented as an "at least one more"
  indicator rather than a countdown — with the native per-colo binding it is constant until it is
  `0` — and the `/v1/*` backend is described as the fixed window it actually is, not a KV sliding
  window (api-worker-13).

## [0.10.2] - 2026-09-02

### Fixed — 2026-09-02 deep-dive audit

- `?method=` validation no longer resolves through `Object.prototype` (BUG-011 /
  BUG-046). `?method=constructor` matched the legacy-alias map, skipped the allowlist
  entirely and answered `200` with a null distance; the allowlist now runs first and
  the alias lookup is an own-property check, so it is a `400` like any other unknown
  value.

## [0.10.1] - 2026-09-02

### Removed

Dead-code sweep (`docs/audits/2026-09-01-dead-code`, DEAD-020/021/022/023). Nothing here had a
caller; the `/v1` contract is untouched.

- `errorResponse` from `lib/response.ts` — an 18-line error envelope with zero call sites. Errors
  have always traveled through `ApiError` and the app-level handler.
- The `LocalizationService` re-export from `lib/services.ts` — every consumer already imported it
  straight from `@xivdyetools/core`.
- `createMockEnv` from `src/universalis/test-setup.ts` — a duplicate of the live helper in
  `tests/test-utils.ts`, which is the one all six test files use.
- `CacheService.deleteEntry` / `.deleteAsync` — the cache-invalidation pair had no production
  caller; entries expire by TTL. Their two tests went with them.
- The direct `spectral.js` dependency (DEAD-024). `ColorService` does reach it (via
  `SpectralMixer`), so the declaration was not obviously redundant — it was checked against the
  real bundler rather than argued: with the dependency gone, `wrangler deploy --dry-run` still
  produces a 3.9 MB bundle that contains spectral, resolved from `packages/core/node_modules`,
  because core declares it. The CLAUDE.md/README claim that "pnpm's strict isolation would
  otherwise fail to resolve it" was wrong and both rows are gone. Matches what web-app did in
  2026-08-16 (DEAD-007).

This app is now the first gated on the monorepo's `knip` dead-code check (`pnpm run lint:dead`,
folded into `lint`; root `knip.jsonc`; `docs/superpowers/specs/2026-09-01-dead-code-guardrails-design.md`).
It immediately caught two leftovers the manual sweep above missed:

- `Env` from `src/universalis/types.ts` — a same-named duplicate of the real `Env` in
  `src/types.ts`. Every consumer, including this subtree's own `universalis/router.ts`, already
  imported the one in `types.ts`; this one had no importer at all.
- `buildRequest` from `tests/test-utils.ts` — an unused request-builder helper with no call sites.

## [0.10.0] - 2026-08-30

Security audit remediation (docs/audits/2026-08-29-security, FINDING-010 + FINDING-014). No change to the public `/v1` contract — telemetry gains sender/GPC/fail-closed gating, and the worker's request logs drop the last `logUserAgent: true` opt-in in the repository.

### Security

- **`POST /v1/telemetry` accepted a batch from anyone, and believed whatever environment it claimed** (`docs/audits/2026-08-29-security` FINDING-014). Any third-party page could `sendBeacon` allowlisted events from its visitors' browsers — or a script could `curl` them — straight into the production dataset, so the four product metrics were poisonable and the production/beta split (one `blob9` value, since beta shares the production worker) was whatever the body asserted. The sink now gates on the sender before it reads a byte of the body: only `Origin: https://xivdyetools.app` and `https://beta.xivdyetools.app` are written — plus `http://localhost[:port]` / `http://127.0.0.1[:port]` when `ENVIRONMENT` is not `production`, for `wrangler dev` — and the accepted origin *is* the `env` dimension, so a beta page can no longer label its traffic `production`. The one exception is that loopback case itself: a local origin carries no env of its own, so on a non-production worker the validated body's `env` field still decides `blob9` there. An unaccepted beacon gets the same bare `204` with no write rather than a 4xx (the client is `sendBeacon` and cannot read the response; a 403 would only inform a scripted sender), and the `Origin` value never reaches a log line. The column layout and the event allowlist are unchanged — only how `blob9` is computed. New `src/telemetry/origin.ts`; matching is exact, so `https://xivdyetools.app.evil.example` and `http://xivdyetools.app` are rejected.
- **`Sec-GPC: 1` beacons are now dropped server-side.** The web app's privacy page promises analytics never run when the browser sends the Global Privacy Control signal, but the promise was kept only client-side — a batch that reached the worker with the header set was still written. Such a request now answers `204` with no datapoint and no log line of its own.
- **The telemetry rate-limit bucket fails closed.** With `failOpen: true` and `onError: 'fail-open'`, a broken limiter backend admitted unlimited batches, each worth up to 25 metered Analytics Engine writes. Both settings are flipped (`failOpen: false` makes the backend rethrow instead of swallowing the error into `allowed: true`; `onError: 'fail-closed'` turns the throw into the existing minimal 429 body — either alone left the gap open). The `/v1/*` `API_RATE_LIMITER` bucket is deliberately unchanged and still fails open: dropping a beacon costs nothing, dropping a dye lookup costs a user.
- **Request logs no longer carry the User-Agent header** (`docs/audits/2026-08-29-security` FINDING-010). The global `loggerMiddleware()` call was opted into `logUserAgent: true` — the last such opt-in in the repository (worker-kit defaults to `false`; presets-api and oauth dropped theirs in Sprints 1–2) — so every request, including every `POST /v1/telemetry` beacon, put the browser's User-Agent into the "Request started" log line. Workers Logs are off for this script today, so the exposure was latent rather than retained, but it contradicted the web app's privacy page, which promises "the server discards everything about the request except the validated events." The 0.9.0 entry below ("no IP, no User-Agent, no request id") described the *datapoint* the whole time — nothing ever reached Analytics Engine — this fix is about the *request log* line, which now matches the same promise.

## [0.9.0] - 2026-08-29

Minor bump: one new (internal) endpoint and two new bindings; no change to the public `/v1` contract.

### Added

- **`POST /v1/telemetry` — the web app's opt-in usage telemetry lands in Analytics Engine** (`ANALYTICS` binding: `xivdyetools_web_analytics` in production, `xivdyetools_web_analytics_dev` on the routeless dev worker). The browser beacons a `text/plain` JSON batch (≤ 25 events / 16 KB, CORS-safelisted so no preflight); `src/telemetry/schema.ts` is an allowlist — every event is mapped onto a fixed column layout (`index1`/`blob1` event, `blob2` tool, `blob3`/`blob4` two coarse dimensions, `blob5`–`blob9` locale · theme · viewport bucket · app version · env, `double1` visible seconds) and anything unknown or malformed is dropped, never written. `204` with no body once the batch parses; `400` / `413` only for non-JSON / oversized bodies. Nothing from the request other than the validated batch reaches a datapoint — no IP, no User-Agent, no request id. Internal and deliberately undocumented on developers.xivdyetools.app. Queries: `docs/operations/ANALYTICS_QUERIES.md`; spec: `docs/superpowers/specs/2026-08-29-web-analytics-design.md`.
- **Telemetry has its own per-IP rate-limit bucket (`TELEMETRY_RATE_LIMITER`, 240 / 60 s; `namespace_id` 1003 prod / 1004 dev; KV fallback under `telemetry:ip:`).** The `/v1/*` limiter keys per client IP, and one opted-in tab beacons every 15 s plus once per hide/pagehide — dozens of tabs behind one NAT or VPN address would have exhausted the shared 65 / 60 s bucket and 429'd the user-facing `/v1/chara/resolve` + icon calls from that address. `/v1/telemetry` is carved out of the API bucket in `index.ts`; `createTelemetryRateLimitMiddleware()` / `selectTelemetryRateLimiter()` are exported for tests.

### Fixed — 2026-08-29

- **Telemetry event names that collide with `Object.prototype` members no longer 500.** The schema table was an object literal, so `{ n: 'constructor' }` resolved `Object` as its mapper and threw inside `parseTelemetryBatch` (an error-level log per request; `n: 'toString'` produced a garbage datapoint). The table is a `Map` now; such events are dropped like any other unknown name.

- **Every upstream fetch failed with 502 — the Market Board on the web app and the bot's `/budget` had no prices, and `POST /v1/chara/resolve` answered 503.** The FINDING-025 / API-9 hardening set `redirect: 'error'` on the Universalis and XIVAPI fetches; the Workers runtime implements only `follow` and `manual` and throws `TypeError: Invalid redirect value` on `error`, so the fetch never left the worker (logged as "Error proxying to Universalis"). Both clients now use `redirect: 'manual'`: the proxy's existing `!response.ok` check refuses a 3xx without following it, and the XIVAPI client throws `UpstreamUnavailableError` on one. The unit tests, which mock `fetch`, had pinned the broken value — they now pin `manual` and cover the refused redirect; a shared ESLint rule rejects `redirect: 'error'` workspace-wide.

## [0.8.0] - 2026-08-21

Security audit remediation (docs/audits/2026-08-21-security, FINDING-003 + FINDING-025 with the API-n items of `evidence/review-api-worker.md`). Minor bump: new binding, no intended API contract change — only malformed inputs that used to be accepted leniently are now rejected (API-4, API-13 below).

### Security

- **`/v1/*` per-IP rate limiting now uses the native Workers Rate Limiting binding `API_RATE_LIMITER`** (`[[ratelimits]]`, `simple = { limit = 65, period = 60 }` = the 60 + 5 burst it always advertised) via `CloudflareRateLimiter` from `@xivdyetools/worker-kit` 1.1.0. The KV-backed limiter could not throttle a fast client — KV allows 1 write/s/key and the increment swallowed the resulting 429s, so a single client sending >1 req/s never reached the threshold, and any KV error failed open. KV `RATE_LIMIT` is kept only as the fallback when the binding is absent. `createApiRateLimitMiddleware()` / `selectApiRateLimiter()` are exported for tests; the 429 body is unchanged. (FINDING-003)
- **FINDING-025 / API-2 — `POST /v1/chara/resolve` enforces its 8 KB cap on the stream** (new `src/lib/bounded-body.ts`): the body used to be buffered whole (`Request.text()`) before the size check, so a chunked / HTTP/2 POST with no `Content-Length` could push ~100 MB into the isolate. The reader is now canceled the moment 8 KB (bytes, not UTF-16 units) is exceeded; `413 INVALID_BODY` as before.
- **API-3 — truncated XIVAPI search pages are not cached**: when the single 500-row search comes back with a `next` cursor or a full page, the request is still answered from the rows that arrived, but its misses are no longer stored as "no item row" for ~8 days (`XivapiClient.searchItems` now returns `truncated`; a warn log notes it).
- **API-4 — `GET /v1/chara/icon/:iconId` accepts the canonical decimal id only** (`/^[1-9]\d{0,5}$/`, otherwise `400 VALIDATION_ERROR`) and keys the edge cache on the canonical path. `041716`, `41716abc`, `41716%20` used to resolve to the same icon under distinct cache keys, each a fresh upstream fetch.
- **API-12 — the icon proxy serves `image/png` or nothing**: the upstream `Content-Type` is never reflected; the body is read with a 1 MB byte budget (`Content-Length` is advisory), must start with the PNG signature (else `503 UPSTREAM_UNAVAILABLE`, not cached), and the response carries `Content-Disposition: inline` + `Content-Security-Policy: sandbox`.
- **API-5 / INF-12 — no stack traces in any HTTP response** (the `stack` field is gone from the 500 envelope in every environment; `development` still returns `err.message`), and the routeless dev worker is off workers.dev: top-level `workers_dev = false` + `preview_urls = false` in `wrangler.toml` (guarded by `tests/wrangler-config.test.ts`). A bare `pnpm deploy` no longer publishes a second, public copy of the Universalis/XIVAPI relay with `ENVIRONMENT=development`; use `pnpm dev` for ad-hoc testing.
- **API-8 — Universalis proxy error bodies are constant**: `message` no longer carries the upstream `statusText` or a raw `Error.message` (`Upstream API error: <status>` + `The upstream API returned an error`; `Failed to fetch from upstream API` + `The upstream request failed; retry later`); both are logged with the request ID instead.
- **API-9 — upstream fetches cannot hang or wander**: `redirect: 'error'` on both the Universalis and the XIVAPI clients, and a 10 s `AbortSignal.timeout` on the Universalis fetch (XIVAPI already had one).
- **API-10 — `developers.xivdyetools.app` responses carry the API's security headers** (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, HSTS in production) — the docs host returned `ASSETS.fetch()` before the middleware chain, so it had none.
- **API-13 — input-bound nits**: `/v1/dyes/search?q=` ≤ 100 characters, `/v1/dyes?page=` ≤ 1000, `maxDistance` must be finite (`Infinity` / `1e400` → `400`), and every 4xx/5xx (the envelope, the proxy's bare `{error}`, the 429s) is `Cache-Control: no-store` — a 404 is heuristically cacheable by RFC 9111.

### Changed

- **API-7 — the Universalis proxy's per-IP limiter is charged on cache misses only** (`cachedFetch` gained an `onMiss` hook): a cached answer is free, so a service-binding caller sharing one `unknown` bucket (discord-worker `/budget`) cannot throttle itself on repeats, and invalid requests no longer consume the budget. The budget and the 429 body are unchanged.
- **API-11 — dead / misleading config removed**: `ALLOWED_ORIGINS` (typed and mocked, never read — the proxy is origin-agnostic by design, api-worker's global `cors({ origin: '*' })` is the policy) is gone from `universalis/types.ts` / `test-setup.ts`; `X-API-Key` is no longer advertised in CORS `allowHeaders` (no API-key feature exists); `wrangler.toml` now says that `RATE_LIMIT_REQUESTS` / `RATE_LIMIT_WINDOW_SECONDS` govern only the proxy's limiter (the `/v1` limit is the binding).
- Docs: `reference/chara.md` (canonical icon id, pinned PNG, streamed 8 KB cap) and `reference/universalis.md` (constant error messages, misses-only budget) updated to match.

### Deploy notes

- `[[ratelimits]]` bindings need no resource creation — they deploy with the worker (`namespace_id` 1001 prod / 1002 dev; see `docs/developer-guides/environment-variables.md`).
- The top-level (dev) worker stops answering on `*.workers.dev` at its next deploy (API-5) — intentional; production is unaffected (custom domains only).

## [0.7.0] - 2026-08-20

### Added

- **`POST /v1/chara/resolve`** — equipment-model resolution for the web app's `.chara` import (Swatch Matcher 11a/11c "Dyes on this glamour", pulled forward from 5.1 into 5.0). Body: `{ gear: [{ slot, set?, base, variant }], glasses? }` — the twelve packed model lanes and nothing else from the file. Answer per requested slot: the lowest-row_id Item on that (slot, `ModelMain`) key, `names` in en/ja/de/fr (from XIVAPI v2, U+00AD stripped) plus ko/zh when the build-time tables know the item, `iconId`, `familySize` and up to 8 `alternates` (same-mesh families — Augmented / Replica / +1 / role variants; prefixes are never stripped), `viaMainHand` on OffHand when the off-hand key is the main weapon's own `ModelSub` (quiver / focus / fist pair) or the main key itself. `null` = no Item row (NPC / prop model) — not an error. Optional `glasses` resolves the Glasses sheet row (facewear). Rules per `docs/research/chara-equipment-resolution` (273/273 gear keys, 41/41 weapons on the corpus).
  - One upstream XIVAPI search per request at most (nested required groups, slot column as the mandatory second key); every (slot, key) is edge-cached ~7 d + 1 d SWR under a cache name of its own (`chara-resolve`), namespaced by the game-version pin — twenty users importing the same glamour is one upstream call. Empty answers are cached too. `X-Cache: HIT` = no upstream call. The POST envelope is `no-store`.
  - `503 UPSTREAM_UNAVAILABLE` (`details.upstreamStatus`) when XIVAPI is down, times out (10 s), or is re-indexing search after a patch — the client falls back to slot-only rows; dyes never depend on this call.
  - Validation is loud about the field: `400 VALIDATION_ERROR` for a bad slot / lane outside 0–65535 / duplicate slot / empty piece / bad `glasses` / >12 entries; `400 INVALID_BODY` for non-JSON; `413` over 8 KB.
- **`GET /v1/chara/icon/:iconId`** — the item icon PNG (`_hr1`, 80 px) proxied from XIVAPI's `/api/asset`, edge-cached under `caches.default` with `Cache-Control: public, max-age=2592000, immutable`; `404 NOT_FOUND` / `503 UPSTREAM_UNAVAILABLE` pass-through; 1 MB ceiling.
- **`scripts/build-item-names.mjs`** + `src/chara/data/item-names.{ko,zh}.json` — build-time Korean/Chinese equipment-name tables (28 986 ko / 28 992 zh of 28 993 equippable rows, ~200 KB gz each) from Teamcraft's `ko-items.json` / `zh-items.json`, filtered to equippable rows via `Item.csv` (`EquipSlotCategory ≠ 0`, local ffxiv-datamining clone or GitHub raw). Run by hand after a patch and commit; the worker never fetches GitHub at request time. `item-names.meta.json` records the build.
- New env vars (both envs): `XIVAPI_BASE` (`https://v2.xivapi.com`), `XIVAPI_VERSION` (`latest` — pin to a `/api/version` key to freeze; also the cache namespace), optional `XIVAPI_SCHEMA` (`exdschema@2:rev:<sha>`). New `ErrorCode`s `INVALID_BODY`, `UPSTREAM_UNAVAILABLE`.
- Docs: `docs/reference/chara.md` + sidebar/index entries.

### Changed

- CORS `allowMethods` gains `POST` (only `/v1/chara/resolve` accepts it; still anonymous, still `origin: *`).
- `CacheService` takes an optional third `cacheName` constructor argument (default `'universalis-proxy'`, unchanged for the proxy) so the chara row cache lives in its own Cache API store.

## [0.6.0] - 2026-08-16

Monorepo 2.0 / 5.0 release train (branch `monorepo-2.0-prep`, 2026-07-30 → 2026-08-16). Nothing below has shipped until the branch merges. Two whole apps absorbed, three new production domains, schema v2 serving and the 5.0 matching vocabulary — a minor bump on the 0.x line (a later 1.0.0 can mark the moment the public API is declared stable). The ⚠️ BREAKING block lists the response-changing items for a `/v1` client.

### ⚠️ BREAKING (public `/v1` API)

- **Schema v2 (core 3.0 → 4.0): Facewear colors are no longer dyes.** `GET /v1/dyes` returns **125** entries (was 136 — the 11 Facewear rows are gone; `limit` on `/v1/match/within-distance` is capped at 125 accordingly). Negative "synthetic" Facewear IDs on `GET /v1/dyes/:id` now return an explanatory `404` (`NOT_FOUND`) whose message names the Facewear color and whose `details` carry the new string slug `facewearId` and `hex` — resolved through the frozen `LEGACY_FACEWEAR_ITEM_IDS` map, so old links degrade with a pointer rather than a bare 404. The `stainID` window in `resolveIdType()` widens from `1–125` to the full Stain-sheet byte range **`1–254`** so future dyes resolve without an API change; the "unassigned range" hint is now `255–5728`.
- **5.0 matching vocabulary on `?method=`** (`VALID_MATCHING_METHODS`): `ciede2000` (new **default**, was `oklab`), `oklab`, `cie76`, `redmean` (new), `rgb`, `distinguish` (new). The retired v4 values `hyab` and `oklch-weighted` are still accepted at the boundary but **normalized to `ciede2000`** via core's `LEGACY_MATCHING_METHOD_MAP` (`euclidean` → `rgb`) instead of erroring, so existing clients keep working — but a request that omits `method`, or sends a retired one, now gets ΔE2000 numbers where it previously got OKLab / HyAB / weighted-OKLCh ones. The `kL` / `kC` / `kH` weight parameters on `/v1/match/closest` and `/v1/match/within-distance` are no longer read (silently ignored). Distances come from the single shared dispatch `ColorService.getDistanceForMethod()` in core.

### Deploy window (operator steps — manual, see `DEPRECATIONS.md`)

Production `wrangler.toml` now claims **four** custom domains: `data.xivdyetools.app`, `proxy.xivdyetools.app`, `proxy.xivdyetools.projectgalatine.com`, `developers.xivdyetools.app`. Deploy fails or steals nothing until the old owners release them, so **before** the first `deploy --env production` from this branch:

1. Remove `proxy.xivdyetools.app` and `proxy.xivdyetools.projectgalatine.com` from the old `xivdyetools-universalis-proxy` worker (or delete the worker).
2. Remove `developers.xivdyetools.app` from the old `xivdyetools-api-docs` Pages project.
3. Deploy api-worker (`pnpm --filter xivdyetools-api-worker run build:docs` first if deploying by hand — CI does it; the production env serves `docs/.vitepress/dist` as static assets).
4. Smoke-test `https://proxy.xivdyetools.app/api/v2/data-centers`, `https://data.xivdyetools.app/universalis/data-centers`, `https://developers.xivdyetools.app/`, `https://data.xivdyetools.app/health`.
5. Then deploy web-app (its production fallback already points at `data.xivdyetools.app/universalis`) and discord-worker (`UNIVERSALIS_PROXY` service binding retargeted to `xivdyetools-api-worker`; verify `/budget`). Expect a one-time cold Universalis cache (cache keys embed the request origin).
6. Delete the old proxy worker and the old Pages project after the cutover window.

Note: the deployed production worker predates this branch, so `data.xivdyetools.app/universalis/*` currently 404s and the beta web app's market-board calls fail until this ships — deploying api-worker is the only fix (do not repoint clients at the legacy proxy: it reflects `Access-Control-Allow-Origin: https://xivdyetools.app` to every caller).

### Added

- **Universalis market-board proxy absorbed from `apps/universalis-proxy`** (Monorepo 2.0 Tier 2; `src/universalis/`, code moved verbatim with its Cache-API caching, stale-while-revalidate, request coalescing and per-isolate memory rate limiter). Mounted twice in `src/index.ts`: **`/universalis/*`** (canonical, on `data.xivdyetools.app`) and **`/api/v2/*`** (compatibility mount preserving the exact path shape used by already-deployed web-app bundles via the `proxy.xivdyetools.app` domain and by discord-worker's `UNIVERSALIS_PROXY` service binding). Routes: `GET <mount>/aggregated/:datacenter/:itemIds` (per-IP rate-limited via `RATE_LIMIT_REQUESTS` / `RATE_LIMIT_WINDOW_SECONDS` — 30/60 s in production, 60/60 s in dev — validated against the datacenter/world lists, cached 300 s + 120 s SWR, coalesced), `GET <mount>/data-centers`, `GET <mount>/worlds`. Responses are deliberately **not** wrapped in the `{success,data,meta}` envelope and the router is mounted outside `/v1/*` (no KV rate limiter, no locale middleware). CORS is the worker's global `cors({ origin: '*' })` — strictly more permissive than the proxy's allowlist, and the reason it can serve the beta host. New vars `UNIVERSALIS_API_BASE`, `RATE_LIMIT_REQUESTS`, `RATE_LIMIT_WINDOW_SECONDS` in both environments.
- **API docs absorbed from `apps/api-docs`** (Tier 2): the VitePress site lives in `apps/api-worker/docs/` (`docs:dev` / `build:docs` / `docs:preview` scripts; `vitepress` + `vue` devDependencies) and ships as **Workers Static Assets** in the production env only (`[env.production.assets]`: `directory = "./docs/.vitepress/dist"`, `binding = "ASSETS"`, `run_worker_first = true`, `not_found_handling = "404-page"`). A host check at the top of the middleware chain routes requests whose hostname is `developers.xivdyetools.app` to `ASSETS` before any API middleware (no rate limiting / locale / API headers), and — because asset matching is path-based, not host-based — keeps docs pages from shadowing API paths on `data.*`. The docs now deploy atomically with the API they document; `docs/reference/dyes.md` and `guide/index.md` are updated for schema v2 (125 dyes, `1–254` stainIDs, negative-ID 404).
- **`.github/workflows/deploy-api-worker.yml`** — api-worker was live on `data.xivdyetools.app` with **no deploy workflow**. The new one triggers on `apps/api-worker/**` and `packages/{core,types,logger,worker-kit}/**` (or `workflow_dispatch`), builds deps, type-checks, tests, builds the docs, deploys with `--env production`, and smoke-tests both `/health` and the docs site. `deploy-universalis-proxy.yml` and `deploy-api-docs.yml` are deleted.

### Changed

- **Error strings tell the truth** — `/v1/dyes/stain/:stainId` validation `expected` now reads `positive integer (1-254)` (was `1-125`, contradicting the accepted window); the 429 body no longer promises "Register for an API key to get 300 requests per minute" (no API keys exist) — it now says `Rate limit exceeded. 60 requests per minute allowed. Retry after the indicated number of seconds.` (docs `guide/errors.md` + `guide/rate-limits.md` updated to match)
- Migrated from `@xivdyetools/worker-middleware` + `@xivdyetools/rate-limiter` to `@xivdyetools/worker-kit` (`/rate-limiter` subpath) — Tier 1 package consolidation, no behavior change.
- Consumes `@xivdyetools/core` schema v2 (stainID-keyed `dyes.json`, `facewearColors` split out, `getFacewearColorByLegacyItemID`) and the 5.0 `DEFAULT_MATCHING_METHOD` / `LEGACY_MATCHING_METHOD_MAP` exports; `calculateDistance()` in `src/lib/services.ts` no longer takes weights.
- Dependencies: `hono` floor raised to `^4.12.34` (2026-08-09 security advisories); `wrangler` `^4.114.0 → ^4.120.0` (miniflare 5 / undici 7.29); `license: MIT` declared. Accepted and recorded (FINDING-004): `vitepress@1.6.4` pins `vite ^5.4` / `esbuild 0.21` with no patched release — revisit when VitePress 2 ships stable.
- Docs: `README.md` and `CLAUDE.md` synced (absorbed apps, schema v2, worker-kit, dev-vs-production deploy).

### Removed (2026-08-18 dead-code audit)

- **Unused direct `@xivdyetools/logger` dependency declaration** dropped from `package.json` — the worker's logging goes through `@xivdyetools/worker-kit`'s logger middleware, which already depends on `@xivdyetools/logger` itself; nothing in this app imports it directly.

### Tests

- Coverage thresholds raised to 90 % lines/functions/statements (branches 80 %); `src/**/*.test.ts` (the moved universalis suites: `router`, `cache-service`, `cached-fetch`, `request-coalescer`, `config/cache`) now included; `src/**/test-setup.ts` excluded from coverage (counting the scaffolding as product code understated function coverage by ~8 points); new `tests/lib/validation.branches.test.ts`; match/validation tests updated for the 5.0 vocabulary and the schema v2 ID window.

## [0.5.0] - 2026-07-19

2026-07-18 audit remediation (Sprint 4).

### Fixed

- Route, middleware, and validation fixes from the Sprint 4 batch (see `docs/audits/2026-07-18/` finding Status sections); consumes `@xivdyetools/core` 2.7.0 with the exact perceptual-search fix so `/v1` match results are correct at radius boundaries.

## [0.4.0] - 2026-04-29

### Removed

- **`?alliedSociety=` query parameter** on `/v1/dyes` and `/v1/match` filter inputs, plus the `alliedSociety?: boolean` field on `DyeQueryFilters`. The Allied Society dye category was collapsed out of `colors_xiv.json` by the Patch 7.5 dye consolidation; the filter was already a no-op against current data. Requests that still send `?alliedSociety=true` simply ignore the parameter going forward (no error, just no-op). Co-removed with `@xivdyetools/types@1.14.0` and `@xivdyetools/core@2.6.0`.

### Added

- **OPT-001** (2026-04-28 audit): New `localeMiddleware` at [`src/middleware/locale.ts`](src/middleware/locale.ts) reads `?locale=` once per request, validates via `parseLocale`, calls `LocalizationService.setLocale(locale)`, and stores the resolved code at `c.var.locale`. Wired into the global chain on `/v1/*`. Eliminates the 7 ad-hoc `await LocalizationService.setLocale(locale)` calls that previously appeared inside route handlers (5 in `routes/dyes.ts`, 2 in `routes/match.ts`) — a single-call-per-request pattern that's cleaner DRY and prevents any new localized route from forgetting to set the locale.

### Changed

- **BUG-001** (2026-04-28 audit): Replaced bare `console.error` in the global error handler with the structured logger from `@xivdyetools/worker-middleware`; added `loggerMiddleware` to the global middleware chain so all unhandled errors carry request ID, service name, and JSON structure.
- **ARCH-001** (2026-04-28 audit): Reduced CORS `maxAge` from `86400` (24 h) to `3600` (1 h) to match the `presets-api` / `oauth` precedent and tighten the cache window for an evolving public API.
- **BUG-004** (2026-04-28 audit): Dropped the module-scope `kvLimiter` singleton in `middleware/rate-limit.ts`; `KVRateLimiter` is now constructed per-request inside the `backend` factory (matches the `presets-api` / `oauth` pattern). Construction is cheap (no I/O), and removing the singleton avoids silently binding to whichever KV namespace was used first if api-worker ever adds a second tier.

---

## [0.3.0] - 2026-04-07

### Added

- **OPT-001**: Pending-promise deduplication on `GET /api/v1/categories` — concurrent CDN cache misses now share a single in-flight D1 query instead of each spawning a separate one (thundering herd prevention)
- Extended test coverage: `calculateDistance` branches, sort variants, locale handling, security headers, error handler paths
- New `tests/lib/services.test.ts` for distance calculation branches
- New `tests/utils/api-response.test.ts` for all response helper functions

### Changed

- Migrated rate-limit, request-ID, and logger middleware to `@xivdyetools/worker-middleware`; deleted local middleware files
- **ARCH-001**: Removed `nodejs_compat` compatibility flag from `wrangler.toml`
- **BUG-001**: Re-enabled strict TypeScript checks; cleaned up unused variables and implicit returns
- **REFACTOR-010**: Extracted category cache TTL values to named constants (`CATEGORY_CDN_TTL`, `CATEGORY_BROWSER_TTL`, `CATEGORY_SWR_TTL`) in `categories.ts`

---

## [0.2.0] - 2026-04-03

### Added

- `DyeQueryFilters` interface and `parseDyeFilters()` for parsing dye filter query parameters
- Dye type filtering on `GET /v1/dyes` endpoint via boolean query parameters
- Filter exclusion support on `/closest` and `/within-distance` match endpoints
- `applyDyeFilters()`, `buildFilterExcludeIds()`, `hasActiveDyeFilters()`, `dyeMatchesFilters()` utility functions
- 11 unit tests for filter functionality

---

## [0.1.0] - 2026-04-01

### Added

- Initial release — public REST API for XIV Dye Tools dye database and color matching
