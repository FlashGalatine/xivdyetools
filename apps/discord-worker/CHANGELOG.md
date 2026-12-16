# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [5.10.1] - 2026-12-15

### Fixed

- Reject skipped positions in preset edits before writing. Localized guidance names the next available slot. Replacements and contiguous additions still work.
- Reuse the language and theme lookup on the ordinary Swatch path. Preserve fallback handling for older preferences and anonymous requests.
- Localize the beta Swatch color option’s display name while retaining the wire name and production registration scope.

### Documentation

- Align translated account recovery and children’s privacy wording with the English policy. Restore the scope of the submission rule in Japanese and Korean and clarify the German liability categories.

## [5.10.0] - 2026-12-07

### Added

- `/swatch color:` on the **beta bot only**: a typed hex (`#7B7DBD`, `7B7DBD`, `#ABC`) with no file shows the five nearest dyes (ΔE2000, all dyes) on the same sheet as `slot:`. It exists only where `env.ENVIRONMENT` is not `production`, and stays beta-only until the feature leaves beta (planned with the Evercold expansion, 2027-02-23). On production the option is not registered, and a `color` value from a stale client is ignored: the reply is the missing-file reply, exactly as before. With neither a file nor a color on beta the reply says to attach a `.chara` file or give a color. A file given with a color wins and the embed says the color was ignored; a color that is not a hex gets one error reply (the input echoed sanitised) and no outcome mark. Needs bot-logic 5.1.0.
- `commandsFor({ swatchFullColor })` builds the command set to publish. `register-commands` publishes `color:` (and makes `file` optional) only when `SWATCH_FULL_COLOR=1`, which the beta workflow sets; unset, the payload is the production schema byte for byte. The script refuses `SWATCH_FULL_COLOR=1` without `DISCORD_GUILD_ID` (the option is guild-only, and the script reads `.env`), before it calls Discord.

### Changed

- `gen-option-description-keys.ts` reads the beta command set, so regenerating the option-description keys keeps `commands.swatch.options.color`.
- The beta workflow's skipped-registration notice says a manual beta registration needs `SWATCH_FULL_COLOR=1`.

## [5.9.13] - 2026-11-22

### Fixed

- `/preset edit` now uses the owner's identity for autocomplete, lookup and submission. Pending presets can be edited, and rejected presets can be resubmitted. Edit replies are visible only to the caller.
- A duplicate dye combination shows a specific warning. The bot names the conflicting preset only when the API supplies that information. A concurrent edit asks the user to retry.
- Release announcements keep a durable per-version record after a successful send. See the [operator instructions](README.md#reannouncing-a-release) to deliberately reannounce a corrected release.

## [5.9.12] - 2026-11-16

### Fixed

- `/webhooks/github` now reads `CHANGELOG-laymans.md` at the pushed commit (`after`, validated as
  40 lowercase hex, falling back to `head_commit.id`) instead of the `main` branch URL. GitHub
  caches that URL for minutes, so a fetch right after the push could return the pre-push file,
  whose newest entry is already announced; the route would answer `Already announced` and the new
  release would never be posted.
  A payload with no valid SHA answers 400 `Invalid commit SHA`. The repository in the URL is still
  the pinned constant.
- A version older than the newest one already announced is not announced again. A redelivered
  old push now reads that commit's changelog, and once its 90-day `announced:v:<version>` memo
  expires it would have re-posted an old release. The new `announced:latest` KV key (no TTL, a
  best-effort write after a successful send) records the highest announced version, and an
  older version answers 200 `Older than latest announced version`.

## [5.9.11] - 2026-11-15

### Changed

- `/about`: the X/Twitter link now points at `https://x.com/FlashGalatine`. The account was renamed from
  @AsheJunius, and the link comes from core's `SOCIAL_LINKS`. No discord-worker source change.

## [5.9.10] - 2026-11-15

### Changed

- Conditional Core 6/SVG/Bot Logic 5 adoption; preserve original-byte guards and card/embed adapters.
- Source preparation only: preserve the earlier release, registry and consumer-acceptance gates.
  Merging waits until October 30 or later, satisfied prerequisites and new explicit authorization; publication, deployment and activation remain held.

## [5.9.9] - 2026-11-01

### Changed

- Privacy Policy (all six languages): the Author name row said the `XIVAuth User` name applies when
  no verified character is available at sign-in. oauth 3.2.2 makes that false for one case: when XIVAuth
  cannot return the characters, an existing account keeps the name it already has. The row now
  separates the cases, and a new account in that case gets the `XIVAuth User` name. Policy text only,
  with no code change. "Last Updated" stays November 1, 2026.

## [5.9.8] - 2026-11-01

### Changed

- Privacy Policy (all six languages): the Author name row now covers every web-app sign-in, not
  only XIVAuth. It says which name a Bot, Discord web and XIVAuth web submission shows, that each
  web sign-in replaces the author name on all of the presets under the account that signed in with
  the name from that sign-in (not while a ban is active), that Bot-submitted presets belong to the
  Discord account and are included for a Discord sign-in or an XIVAuth account linked to Discord,
  and that an XIVAuth account not linked to Discord has a separate set, updated only by its own
  sign-in. Policy text only, with no code change. `apps/web-app/PRIVACY.md` covers the refresh for
  the account, so the bot's policy is corrected first, in its own release. "Last Updated" is now November 1, 2026.

## [5.9.7] - 2026-10-27

### Hardening adoption

- **H-DISCORD preparation:** record interaction dispatch diagnostics as structured logger context instead of a synthetic error. The pending release adopts auth 3.0.0, bot-logic 4.12.0, SVG 4.4.1, core 5.16.0, worker-kit 1.6.0 and logger 2.4.0 after their upstream publication; existing activation holds remain.

### Fixed

- Retain the existing U+200F coverage exception for the two current Korean item names, with
  stale-exception and glyph-coverage assertions active. The later API equipment-name refresh
  removes those marks and co-owns removing the exception; it requires no new font bytes.
- Stabilize the cross-button throttle regression's clock inside its minute window. The
  existing German plural assertion and all dispatch/tracking/ephemeral checks are retained;
  a valid one-second singular reply no longer causes a CI-only fixture failure.

- Favorite lists use one signed, acting-user batch lookup for up to 50 saved IDs, preserve
  order and distinguish unavailable presets from service failure. Complete escaped lines and
  notices fit Discord's description limit; failed delivery is recorded and gets one short fallback.
- Glamour delivery checks the Discord edit result and records a failed delivery even when a
  short fallback arrives. Character attachments pass their original capped bytes without decoding
  an unused text copy.
- Clan autocomplete and validation use official localized race/clan labels while keeping canonical
  saved values. Command registration localizes Swatch order/slots and preset sort choices.
- Retry an /extractor image once, after 500 ms, when image-worker reports its single processing
  slot busy (503 "Image processing unavailable"), inside the same 10 s request budget; a second
  busy reply keeps the generic localized failure. No other failure is retried.

### Security

- Add a private named notification entrypoint and a separately activated binding-only gate for
  the public webhook. Keep compatibility enabled until the presets binding companion is deployed
  and verified. Button interactions check their per-user tier before analytics and dispatch.
- New preview-image decisions omit the moderator name and ID fallback from posts; database
  attribution remains. Six-language privacy corrections describe public character-card details
  and approved-only edit snapshots. Beta instructions forbid production bot API credentials.

## [5.9.6] - 2026-10-27

### Changed

- Align all six privacy variants with private stored-ID review, particular-ban memberships and
  continuity, ephemeral moderator responses, short-lived confirmations and interrupted-link
  recovery retention. These disclosures precede separately activated consumer behavior.

## [5.9.5] - 2026-10-27

### Changed

- Show complete, safely escaped example-link paths and effective Revert targets in preset reviews.
  Preserve unknown legacy metadata, recognize query-only changes without exposing query text, and
  withhold publishing controls when required content cannot be reviewed within Discord's limits.
- Align all six privacy-policy variants with preset tag/link-path moderation, link snapshots,
  submission-attempt accounting and preview-processing failure/refund boundaries.

## [5.9.4] - 2026-10-27

### Fixed

- Adopt bot-logic 4.12.0: harmony displays the selected distance metric consistently; swatch
  retains distinct active eye colors and accurate L/R labels; glamour bounds oversized notes
  while preserving help/share links. Existing command choices and selection order remain.

### Security

- Adopt hardened shared and glamour text sanitization for angle tokens, masked links, mentions
  and additional invisible/bidi controls. Character-file adapter comments describe the current
  facade's fixed refusals; the public-error sanitizer remains defense in depth.

The six-language order/sort labels are prepared in bot-logic for the later A-DISCORD metadata
adoption; this patch does not register translated choices early.

## [5.9.3] - 2026-10-27

### Security

- Adopt SVG 4.4.1's linear card-text fitting through the shared generators. Card output,
  font measurements and command registration remain unchanged. This follows the separate
  core 5.16.0 / Discord 5.9.2 release in the remediation stack.

## [5.9.2] - 2026-10-27

### Security

- Adopt core 5.16.0's linear GPOSERS value joining for `/glamour`, preserving output and
  ring grouping. Character nicknames remain excluded from Discord output. Command
  registration is unchanged.

## [5.9.1] - 2026-10-29

### Changed

- Prepare the Japanese and Simplified Chinese fonts for the pending shared bot catalog while retaining every existing codepoint, glyph shape and metric. Add the three required characters without changing handlers, bindings or registered commands.
- Its production deploy is not run on its own: the maintainer ruled on 2026-10-31 that Discord 5.9.7 (unit 9) carries these fonts. Production activation remains held.

### Security

- **`/glamour` is limited to 5 requests per minute** (2026-10-26 security FINDING-017). Worker-kit
  1.6.0 gives it an explicit preset with no burst allowance, which Discord's shared lookup maps to
  the existing RL_5 binding; it previously inherited the 15/minute command default. The limit
  reaches production with the first approved Discord run after worker-kit 1.6.0 merges (release
  cut 04, #374, whose run redeploys 5.9.0), so 5.9.1 is the first version to record it. It narrows the
  load one caller can place on api-worker's shared service budget; it does not remove contention
  between users in that budget. Command registration is unchanged.

## [5.9.0] - 2026-10-26

`/swatch` and `/glamour` read the attachment through core 5.15.0's `xivcharakit` facade, with
bot-logic 4.11.0. MINOR: user-visible reader changes, no command shape change (the production
deploy's `register-commands` run re-registers an unchanged roster).

### Changed

- **The handlers pass the attachment's capped bytes to bot-logic** (`fileBytes`, next to the decoded
  `fileText`), so invalid UTF-8 is refused as a parse failure instead of reading as U+FFFD.
  `readBytesCapped` is the existing capped read without the decode (`readTextCapped` now decodes its
  result), and `downloadCharaAttachment(url, t, true)` returns the bytes beside the text. The
  extension, CDN host, redirect, timeout, declared-size and streamed-byte checks are unchanged; the
  declared `Content-Length` boundary (8,192 accepted, 8,193 refused) is now pinned by a test.
- **What a player sees** (see bot-logic 4.11.0): `/glamour` opens a file that holds only gear;
  `/swatch` drops a lip color the file switches off, shows the lip's live blend only when the file's
  extra colors are on, and says when a color is not matched because the file does not say it is
  switched on or holds a value it cannot use; `/glamour` says when a piece or a dye value was left out.
- Bundle: 2,732.6 KiB gzip against the 3,072 KiB cap (88.9 %), 15.4 KiB above the 5.8.9 measurement. No
  default palette provider, `xivapi.com` string or Node built-in import is in the bundle (wrangler
  dry run; workerd itself was not run).

## [5.8.15] - 2026-10-16

FINDING-003 and the 8 KiB cap of the 2026-10-15 `.chara` import review
(`docs/audits/2026-10-15-web-app-security/`), with bot-logic 4.10.0 and core 5.13.0 / 5.14.0. No
command shapes change; the production deploy's `register-commands` run re-registers an unchanged
roster.

### Changed

- **`/swatch` and `/glamour` refuse an attachment not named `.chara`** (any case) before deferring,
  with an ephemeral "Could not read the file — it must be a .chara file". A `.pose` used to be
  downloaded and parsed first. Neither `content_type`, which is optional, nor the CDN URL is
  consulted.
- **The attachment cap is 8 KiB (core's `MAX_CHARA_FILE_BYTES`), down from 1 MiB**, on both the size
  Discord reports (refused ephemerally, before deferring) and the bytes actually streamed (refused in
  the deferred reply, which is public). The message reads "larger than 8 KB" and says to save an
  Anamnesis export again without its attached image; changing the byte constant alone would have
  printed "0.0078125 MB".
- **A malformed file still gets the fixed "not a .chara file the bot can read"**, and core 5.13.0
  (#315, live as soon as it merges; this is the first bot release to note it) bounds the work behind
  it: no error message walks or quotes the whole value any more.

## [5.8.14] - 2026-10-11

No source change here: `/glamour`'s GPOSERS list comes from bot-logic 4.9.0, which applies core
5.12.0's `gposersOmittedSlots`, and api-worker 0.20.0 sends the main hand's `uiCategory`. No command
shapes change; the production deploy's `register-commands` run re-registers an unchanged roster.

### Changed

- **`/glamour`'s list leaves out invisible pieces** (anything that looks like one of The Emperor's
  New items, the Promise bracelets included), except The Emperor's New Gloves, and the Robe unless
  the character is known female. The card still shows every piece.
- **The Off Hand line is written only under a weapon that takes one:** a Paladin, Beastmaster or
  one-handed Thaumaturge or Conjurer weapon, or a crafting or gathering tool. Under any other main
  hand the Off Hand is left out. For the bot that only changes an Off Hand that is not the main
  weapon's own model (a quiver or focus from a different weapon): `/glamour` has always skipped the
  main weapon's own second model (`viaMainHand`), so fist pairs, quivers, foci and a tool's own
  second model were never listed twice here.

## [5.8.13] - 2026-10-11

Sprint 1 of the 2026-10-11 documentation remediation
(`docs/audits/2026-10-11-documentation/REMEDIATION_PLAN.md`). **Documents only** — no
discord-worker source changed and no command schema; the production deploy re-runs
`register-commands` on an unchanged roster. `Last Updated` is October 12, 2026 (the merge date) on all six
variants of both documents. 5.8.12 is #285, open at the time of writing; merge it first.

### Fixed

- **The contact route works again** (DOC-001). `PRIVACY_POLICY.md` and `TERMS_OF_SERVICE.md`, in
  all six languages, sent deletion, appeal and contact requests to the Discord invite
  `rzxDHNr6Wv`, which has expired. They now use `5VUSKTZCe5`, the invite `product-links.ts`
  and `/about` already use.
- **Privacy Policy, "First-run notice flag", all six languages:** the row said the flag records
  that the 5.0 welcome notice was shown. `maybeSendFirstRunNotice` sets it on the user's first
  command, before it checks for stored preferences, and never sends the notice to a user who has
  them, so the row now says exactly that (security-audit hand-off, ruled CORRECT; the behavior is
  deliberate per the code's comments, so the text changed, not the code).
- **Translations link their own language** (DOC-073): the five translated Terms of Service link
  the same language's Privacy Policy and web-app terms. The English-prevails notice still links
  English.

### Changed

- **Translation fixes from the audit's i18n hand-offs**, in the same commit as the date bump: ja
  defined terms (本Bot / 運営者) and spacing; de "Datenschutzrichtlinie des Anbieters" for the
  third-party column, which read as the formal "your"; fr dye-category adjectives as the bot shows
  them, "soumis à la limitation de débit", "Procédure de recours" and a translated copyright line;
  zh stray spaces after full-width punctuation. No translation changes a claim; English governs.

## [5.8.12] - 2026-10-11

No source change in this app: `/glamour`'s pick comes from `@xivdyetools/core` 5.11.0 through
bot-logic, and api-worker 0.19.0 names families the same way. No command shapes change.

### Fixed

- **`/glamour` names a twin you can still get** when the lowest-numbered item with the look has no
  known source, e.g. Augmented Crystarium Ring of Fending instead of the retired one and Loyal
  Housemaid's instead of Housemaid's, so the GPOSERS list's Acquisition line is filled. A dyeable
  twin, one any Grand Company can wear, or one that isn't Dated still wins first.

## [5.8.11] - 2026-10-06

`/manual` catches up with `/glamour`, with `@xivdyetools/bot-logic` 4.8.3 in the same PR (#251,
stacked on the remediation chain's tip, #266). The production deploy re-registers commands, because
the `/swatch` and `/glamour` `file` option descriptions now name Brio in all six languages.

### Fixed

- **The `.chara` help names Brio** (`commands/schemas.ts` and bot-logic's localized option and
  `/manual` text). The bot has always read Brio files.
- **The 👤 Character File topic explains every `/glamour` verdict**: OK, the race name, the dash for a
  model with no item, the automatic twin pick, and the English Acquisition lines (bot-logic 4.8.3).

### Changed

- **Fonts re-cut** for the new text (compared by cmap):
  - `NotoSansSC-Subset.ttf` gains 1 glyph (让);
  - `NotoSansJP-Subset.ttf` gains 3 (先 末 身);
  - `NotoSansKR-Subset.ttf` gains 2 (넣 뜻).
  The others the new text uses were already there, from Sprint 30's item-name tables.

### Tests

- `manual.test.ts`, "the character-file help": three guards over the real locale files.
  - The `/manual topic:` emoji that bot-logic's `glamour.ts` prints lands on a topic that names
    `/glamour`, in every locale. This would have failed on `main`, whose topic described `/swatch`
    alone.
  - Every `.chara` help and option string names each producer that bot-logic's
    `chara-identity.ts` `PRODUCER_TOKENS` lists. The list is read from source, so a new producer
    fails the guard until the help names it.
  - The topic quotes each locale's own OK / TWIN / DYES / NO GLAM / LOCKED labels, each as a word.
    The en "OK" also sits inside "+N LOOKS", and a plain substring check passed without the OK
    sentence. It also quotes the dash as the card shows it (`(—)`, `（—）` or `「—」`) and
    "Acquisition".
  - Mutation-checked: before the translations landed, exactly the ten tests covering the five
    untranslated locales failed.

## [5.8.10] - 2026-10-06

A follow-up to the 2026-10-04 deep-dive: the wasm memory fix its OPT-006 prescribes for
og-worker's renderer, applied at a site the audit had dismissed. Merge after Sprint 30 (PR #263).
No command shape changed, and no card changes.

### Fixed

- **Card renders no longer leak resvg-wasm memory.** `renderSvgToPng` now frees the `Resvg` and
  the `RenderedImage` in a `finally`: on success after `asPng()` has returned the PNG bytes, and
  on a failure whichever of the two was allocated.
  - Before this, nothing reclaimed either allocation in the deployed bot, so both leaked for the
    life of the isolate on every render, however often GC ran:
    - in `@resvg/resvg-wasm` 2.6.2 the `Resvg` constructor never registers with a
      `FinalizationRegistry`;
    - `RenderedImage` registers only where one exists. At this worker's `compatibility_date`
      (2024-12-01, no `enable_weak_ref` flag) workerd has none, since it is on by default only
      from 2025-05-05, so the glue falls back to a no-op stub. Checked with the repo's workerd
      (2026-09-23): `typeof FinalizationRegistry` is `undefined` at 2024-12-01 and 2025-05-04,
      and `function` at 2025-05-05 or with the flag.
  - The audit's evidence file had dismissed this site on the premise that wasm-bindgen
    finalizers cover it. In this worker they cover neither allocation.
  - `asPng()` returns a JS-owned copy, so freeing afterwards is safe.
  - Measured in Node only, where `FinalizationRegistry` does exist, not in workerd. With
    og-worker's fonts at ×3: no free grew wasm memory about 4.8 MB per render; freeing only the
    `RenderedImage` still leaked about 120 KB per render; freeing both stayed flat. With this
    worker's fonts at ×2, 40 renders of a synthetic 400×350 test SVG (not a real bot card, so the
    per-tree figure is indicative): no free grew about 2.1 MB per render with no finalizer
    running, which is the deployed bot's case; freeing only the `RenderedImage` leaked 64 KB per
    render; freeing both stayed flat.
  - `renderer.test.ts` mocks resvg-wasm. On success it checks that both `free()` calls run
    exactly once, after `asPng()`; when `render()` or `asPng()` throws, that whatever was
    allocated is freed exactly once. It also checks that a parse failure still surfaces the parse
    error, which an unguarded `free()` in the `finally` would replace.

## [5.8.9] - 2026-10-06

Sprint 30 of the 2026-10-04 remediation plan (`docs/audits/2026-10-04-i18n/REMEDIATION_PLAN.md`),
the last sprint: i18n FONT-001, Option A, decided 2026-10-05. Japanese was added on 2026-10-06.
Merge after Sprint 26 (PR #262). No command shape changed.

### Fixed

- **`/glamour` cards name items in Korean, Chinese and Japanese** (FONT-001). The CJK subsets held
  no item names, so a card fell back to the English name whenever the fonts could not draw the
  localized one.
  - Korean fell back for 18,326 of 28,986 items; now 2 (both carry a stray U+200F in the source
    table).
  - Chinese fell back for 28,217 of 28,992; now none.
  - Japanese fell back for 2,110 of 29,057; now none.
  - The embed always had the localized name; only the card changes.
- **Japanese cards draw kanji in Japanese letterforms.**
  - resvg fills a glyph the Latin face lacks from the CJK faces in the order they are loaded; the
    `font-family` list does not decide it.
  - The load order was SC, KR, JP for everyone, so a kanji that the SC subset also carries drew
    in its Chinese form, even on a Japanese card.
  - `getFontBuffers` now loads JP first for `ja`. `renderSvgToPng` takes the user's locale, now a
    required, typed option, and all 14 card renders pass it.
  - Measured with real resvg renders:
    - every Japanese item name now renders identically to a Japanese-only render, which changes
      1,951 that drew some kanji from SC;
    - 521 lines of Japanese card text change the same way.
  - Chinese, Korean and English renders are byte-identical to before.

### Changed

- **Fonts re-cut from api-worker's item-name tables**, compared by cmap:
  - `NotoSansKR-Subset.ttf` gains 364 Hangul (595 → 959), from the ko table;
  - `NotoSansSC-Subset.ttf` gains 1,167 (1,244 → 2,411), from the ko and zh tables;
  - `NotoSansJP-Subset.ttf` gains 443 (651 → 1,094), from the new ja table.
- **A Japanese item-name table**, `apps/api-worker/src/chara/data/item-names.ja.json`.
  - It holds 29,057 names from the 7.56h1 datamining export, generated by `build-item-names.mjs ja`.
  - It matches what XIVAPI serves at run time: 319 and 360 sampled ids, plus every row the
    resolver's own query returned, with no mismatch.
  - It is build-time data for the font cut and its gate. api-worker does not import it, and its
    Japanese names still come from XIVAPI.
- **The gzipped Worker grows 343.8 KiB**, to 2,717.2 KiB: 88.5% of the 3,072 KiB cap, with
  354.8 KiB left.
- **Re-cut trigger:** any locale edit or a `build-item-names.mjs` run.
  - `item-name-coverage.test.ts` fails if a ko, zh or ja item name cannot be drawn, or if a
    Japanese name needs a kanji the JP subset lacks.
  - It runs in CI's always-on build-free step, because a table-only change selects only
    api-worker.
  - turbo's `test` inputs name the tables, so a cached run cannot replay a green result.

## [5.8.8] - 2026-10-06

Sprint 26 of the 2026-10-04 remediation plan: deep-dive REFACTOR-001. Internal refactor; the
moderation buttons' ids are byte-identical.

### Changed

- **Moderation embeds build their button ids with `@xivdyetools/types`'
  `buildReviewCustomIdOrLegacy`**, the grammar moderation-worker parses with. The private builder
  and the "keep in step" status list are gone.
- The test parses every id it builds back with the shared parser, replacing a hand-copied regex.

## [5.8.7] - 2026-10-06

Sprint 13 of the 2026-10-04 remediation plan (`docs/audits/2026-10-04-i18n/REMEDIATION_PLAN.md`),
carrying `@xivdyetools/core` 5.10.0 and `@xivdyetools/bot-logic` 4.8.2. Merge after Sprints 14+28
(PR #259). No command shape changed.

### Fixed

- **`/extractor` shows only the colours an image holds** (core BUG-036). A flat icon used to get
  empty 0% rows with invented dye matches.
- **`/gradient` and `/mixer` (HSL):** a grey endpoint keeps the other colour's hue, so grey →
  blue no longer passes through purple or pink (BUG-035 and its `/gradient` sibling).
- **`/swatch` and `/glamour`** refuse a `.chara` colour the parser cannot read instead of drawing
  a wrong one (core BUG-133).

### Changed

- **Fonts re-cut for core 5.10.0's sheet names** (TERM-021). Compared by cmap:
  - `NotoSansJP-Subset.ttf` gains 濃 薄 and drops 膜;
  - `NotoSansSC-Subset.ttf` gains 浓 淡 濃 艳 薄 and drops 纹 绘 膜;
  - the KR subset is unchanged.

## [5.8.6] - 2026-10-06

Sprints 14 and 28 of the 2026-10-04 remediation plan (`docs/audits/2026-10-04-i18n/REMEDIATION_PLAN.md`),
carrying `@xivdyetools/svg` 4.4.0 and `@xivdyetools/bot-logic` 4.8.1. Merge after Sprint 15
(PR #258). No command shape changed and no font re-cut: nothing new is drawn.

### Fixed

- **`/contrast` and `/compare` print one contrast ratio** (BUG-142).
  - The card, the embed and the `/compare` readout show the same figure for the same pair.
  - A failing ratio never rounds up to a passing one.
  - German and French use a decimal comma in every readout.
  - About half of all dye pairs read one hundredth lower than before.
- **`/gradient` prints two-digit step ranges whole** (BUG-146).
- **`/glamour` cards** (I18N-015, BUG-145): the footer keeps counts with their nouns, long German
  fits, and the look label is at the 11 px floor.

### Changed

- **`/budget` packs its ledger with svg's own geometry** (REFACTOR-003). The footer height comes
  from the same key lines the card draws, so the calculator holds no copy of the card's layout.
  No visible change.
- The `/budget` integration suite expects `validateWorld`'s `WorldValidation` answer. BUG-031 had
  changed it, and this suite is not in CI.

## [5.8.5] - 2026-10-06

Sprint 15 of the 2026-10-04 remediation plan (`docs/audits/2026-10-04-i18n/REMEDIATION_PLAN.md`),
carrying `@xivdyetools/bot-logic` 4.8.0. Merge after Sprint 9 (PR #257). No command shape changed
and no font re-cut: no new text is drawn on a card.

### Fixed

- **A colour typed as six digits works** (BUG-034). `/harmony color:000000`, `333333` and the
  like answered "invalid colour".
  - `/budget` follows the same rule: six bare digits are never a dye id. `/budget find
    target_dye:013114` now answers "Could not find dye", where it priced Pure White; 1–5 digits
    still name a dye.
- **Filtered `/gradient` and `/mixer` steps find their dye** (BUG-033). With a filter such as
  hiding vendor dyes, a step could show no match although allowed dyes exist.
- **The `/glamour` GPOSERS list** (BUG-124) writes no "Model 361·5" item names, lists Facewear
  when the glasses are worn but unnamed, and its "No fix:" note names the slot.
- **Failures are logged.**
  - BUG-125: `/dye` hands its logger to bot-logic like every other command.
  - The glamour transport's two plain errors carry codes (`BINDING_MISSING`,
    `MALFORMED_ENVELOPE`), so the log tells a missing binding from a bad answer.
  - BUG-126: every handler, `/about` and `/changelog` included, hands its logger to locale
    resolution, so a KV failure while reading the user's language is logged.
    `tests/translator-logger.test.ts` fails if a call site drops it.
- **`/contrast` and `/accessibility` answer too few dyes with bot-logic's message**, not as a
  render failure. Discord cannot reach this today: the options are required.

## [5.8.4] - 2026-10-06

Sprint 9 of the 2026-10-04 remediation plan (`docs/audits/2026-10-04-i18n/REMEDIATION_PLAN.md`),
with `@xivdyetools/bot-logic` 4.7.0 and presets-api 2.6.0 in the same PR. **Merge after Sprint 8
(presets-api 2.5.0, PR #256).** The production deploy re-registers commands, which it does on
every deploy: free-text options gain `max_length`, and the `/preferences set clan` and `gender`
descriptions change in all six languages. No font re-cut: no new text is drawn on a card.

**Check after deploy, in the moderation channel:** a flagged `/preset submit` and a flagged
`/preset edit` each produce exactly one post, and the edit is titled as an edit with a diff.

**`/stats` success rate drops** after deploy on days when Universalis stalls (BUG-005, below).
That is the old count being corrected, not a regression.

### Fixed

- **One moderation post per preset** (BUG-004). `/preset submit` and `/preset edit` no longer
  post to the moderation channel or the submission log themselves. presets-api's webhook already
  does, so every bot submission was posted twice.
- **An owner's edit is posted as an edit** (BUG-003).
  - The webhook reads presets-api's `is_edit` and posts kind `'edit'`. A payload without it is
    still read as a new submission.
  - The diff is against `edited_from` (presets-api 2.6.0), the text this edit replaced. Without
    it (an older presets-api) the diff falls back to `previous_values`, headed *Changes since
    the Revert snapshot*.
  - Revert is offered only when `is_edit`, a well-formed `previous_values` and
    `edited_from_status === 'approved'` all hold. The embed says which text Revert restores and,
    when that differs from the replaced text, that it is older.
  - Not fixed here: moderation-worker's refresh of a stale or legacy click still offers Revert on
    any pending preset with a snapshot. That is its Sprint 17.
- **A repeated dye is refused by name.** `/preset submit` and `/preset edit` answer
  `preset.repeatedDye` ("**Snow White** is in this preset more than once…") instead of the generic
  "Invalid request" from presets-api 2.5.0 (deep-dive BUG-010). On a cold start, `/preset submit`
  may name the dye in English: it answers before deferring.
- **World lookups no longer race Discord's 3-second ack** (BUG-002). `/budget find`,
  `/budget quick`, `/budget set_world` and `/preferences set world:` defer first and look the
  world up afterwards.
  - A world `/budget find` or `quick` can't use is answered privately. The public deferred
    message is deleted and the refusal is sent as an ephemeral follow-up; if the delete fails,
    the refusal is edited over the message instead.
- **A failed read no longer overwrites saved data.**
  - Favourites (BUG-006): a failed KV read makes `/preset favorite add` and `remove` report an
    error, not overwrite the list. A v2 list that will not parse falls back to the v1 list, and
    the next save rewrites both.
  - Preferences (BUG-048): a failed read aborts `/preferences set` and `reset`, including
    `filters set` and `filters reset`. It used to write a one-key blob or delete the whole blob.
    A stored blob that will not parse is logged and replaced on the next write, so it cannot
    lock the user out. These failures now count as failed commands.
- **Favourite names fill in without being replaced by the preset id** (BUG-047).
  - A lookup that fails is retried on a later keystroke.
  - A preset that answers 404 is marked `gone`.
  - A name an older build saved as the id is looked up once more.
  - The lookups share a 1.5-second deadline, so autocomplete answers inside Discord's 3 seconds.
- **A Universalis timeout counts as an upstream failure** (BUG-005). The client's own 408 was
  recorded as an answered `rejected` row; it is now `upstream_universalis` and unanswered.
- **`/stats overview` drops "Avg Cmds/User"** (BUG-045), which divided a lifetime total by today's
  users.
- **Preview-image moderation keeps the preset ID in the footer**, and names the moderator as text,
  never a mention (BUG-041). The stale-click and refresh edits keep the ID too.
- **`/extractor color` reports a render failure as one** (BUG-042). It is logged and answered
  "generation failed", not "no match found".
- **`/gradient` names its Start and End dyes in your language** (BUG-043).
- **`/swatch slot:` names a slot the file doesn't have in your language** (bot-logic 4.7.0). It
  used to say "limbal" or "highlights" in every language.
- **Echoed colour and dye input is sanitised and capped at 100 characters** (BUG-044, embed half)
  in `/harmony`, `/extractor`, `/gradient`, `/mixer`, `/comparison`, `/contrast`,
  `/accessibility` and `/dye info`.
- **Registered free-text options declare `max_length`** (BUG-044, schema half), so Discord refuses
  an over-long value in the client: 100 for colours, dyes and the other free text, 400 for preset
  tags (ten 30-character tags), with the world, preset name and description caps unchanged.
- **`/preferences` no longer claims commands read what they don't** (BUG-049).
  - The `clan` and `gender` option descriptions no longer say `/swatch` uses them. Nothing reads
    them; `/swatch` takes both from the `.chara` file.
  - Each preference's "affects" list names the commands that really read it.
- **Moderation embeds name the category** ("FFXIV Jobs", not `jobs`), in the moderation channel
  and the submission log.
- **Approved-preset autocomplete logs a presets-api failure** (REFACTOR-002), as the other preset
  autocompletes do.

### Changed

- **`/stats summary` reads two counters** instead of listing every user key for the day (OPT-004).
- **A user with no legacy preferences is remembered per isolate**, so later reads cost one KV get,
  not three (OPT-005, partial: the first read in each isolate still pays).
- The autocomplete router's favourites, clan and world branches are tested (BUG-046).

### Removed

- `CommandRegistryEntry.deprecated`, never set or read (DEAD-024).

## [5.8.3] - 2026-10-05

Sprint 7 of the 2026-10-04 remediation plan (`docs/audits/2026-10-04-i18n/REMEDIATION_PLAN.md`):
the policy documents. **Documents only** — no discord-worker source changed and no command schema,
so no `register-commands`. 5.8.2 is Sprints 2 and 3, on a separate branch; merge that first.

### Changed

- **Privacy Policy, all six languages:** posts made after 2026-10-05 do not show your Discord User
  ID; posts made on or before that date may. The sentence used to say "since this policy's Last
  Updated date", which moves with every edit (I18N-001).
- **Both documents:**
  - fr says préréglage, as the bot does, never *palette prédéfinie* (TERM-010);
  - de says Vorlage, as the bot does (TERM-006).
- **Terms of Service:**
  - ko says 조정자 for moderators, as the Privacy Policy does; 운영자 reads as "operator" (TERM-001);
  - *Last Updated* is 2026-10-09, the merge date, in all six languages of both documents.

## [5.8.2] - 2026-10-05

Sprints 2 and 3 of the 2026-10-04 remediation plan (`docs/audits/2026-10-04-i18n/REMEDIATION_PLAN.md`),
with `@xivdyetools/bot-logic` 4.6.0 in the same PR. The production deploy re-registers commands: three Korean option descriptions changed (the
`/swatch` and `/glamour` file options and the `/preferences set clan` tooltip).

### Fixed

- **A file the bot can't read gets a translated reason** (HC-002). `utils/chara-attachment.ts`
  fills the translated file-error message with `card.charaFileReason.*` (size, not on Discord's CDN,
  download status) instead of an English reason.
- **Cards print the clan in the user's language** (HC-001, bot-logic), and the other drawn-text
  fixes of bot-logic 4.6.0.

### Changed

- **Fonts re-cut** for the new drawn text (compared by cmap):
  - `NotoSansJP-Subset.ttf` gains 6 glyphs (原 因 埋 超 輪 郭);
  - `NotoSansSC-Subset.ttf` gains 7 (埋 妆 就 嵌 廓 輪 郭);
  - `NotoSansKR-Subset.ttf` gains 2 (떤 벨) and drops 1 (벌).

## [5.8.1] - 2026-10-05

CJK font subsets re-cut for `@xivdyetools/core` 5.8.1, whose Korean race names and Korean / Chinese
clan names now match the game clients. No command schema changed.

### Changed

- **Fonts:** `NotoSansKR-Subset.ttf` gains 4 glyphs (떠 런 맴 킴) and drops 4 that only the old
  names used (꾼 민 온 헬); `NotoSansSC-Subset.ttf` gains 3 (密 掠 踪) and drops 2 (瓦 纳). The JP
  subset's cmap is unchanged, so the file is not rewritten.
- The only core name the bot draws is a race, on the `/glamour` card's wear chip, so Korean cards
  now say 휴런 / 로스가르 there. The cards' clan line stays English until the 2026-10-04 i18n
  audit's HC-001 (bot-logic) localizes it from core.

## [5.8.0] - 2026-10-04

Sprint 5 of the 2026-10-03 security audit (`docs/audits/2026-10-03-security`). **Deploy after
moderation-worker 1.8.0 and presets-api 2.4.0.** The moderation buttons below are only
understood by 1.8.0; the 1.7.x parser would read the new id as a malformed preset id. The
production deploy re-registers commands (`/stats preferences` is gone).

### Changed

- **The Privacy Policy is amended in all six languages** (FINDING-005, -007, -008; approved at
  the audit's §8 gate). `Last Updated` is October 5, 2026 on every variant.
  - **Moderation records** (new §2 subsection, §4 row, §5 D1 row, §8 rows). Ban records hold the
    Discord User ID. For an XIVAuth account not linked to Discord they hold the account ID our
    sign-in service assigned (the oauth worker's random `users.id`), which is not the XIVAuth ID.
    They also hold the author name at the time, the moderators, the reason and the dates. The
    moderation log is described as well. Retention:
    - active bans until lifted;
    - a lifted ban's name and reason cleared at once, and the record deleted 90 days later;
    - ban, unban, hide and restore log entries kept 12 months at most, a hide or restore entry
      less if its preset is deleted first;
    - other preset log entries kept as long as the preset exists.
  - **Discord posts** (§5 Discord row, §7, §8). Every kind of post is listed:
    - review posts for presets, edits and preview images, updated with the decision;
    - the ban post and the moderators' list of pending presets;
    - submission-log notes for presets published without review, and for approvals, rejections
      and reverts (the latter two with their reason).
    Posts made since the policy's Last Updated date carry no Discord User ID; older posts may.
    They stay until a moderator deletes them, or until a deletion request removes the posts about
    you and your presets, except the post about a ban that is still active. "All data is stored on
    Cloudflare" is no longer claimed.
  - **Presets and votes** (§2, §8). Presets are kept until you delete them (web app → My
    Submissions) or request deletion, no longer "indefinitely". Submitting a preset counts as your
    vote, or as a vote for the published preset with the same dyes. The version from before an
    edit held by the automatic check is kept until a moderator restores it or the preset is
    deleted. The daily counters list the preset id. The ban reason stays in the moderation-log
    entries for 12 months. Hide and restore entries go when their preset is deleted.
  - **Author name** (§2, §4). The published author is the Discord display name, or the username
    when there is none. A preset submitted on the web app through XIVAuth shows the verified
    character's name, or "XIVAuth User" and the first 8 characters of the XIVAuth ID when no
    verified character is available at sign-in. The preferences record's last-changed time is
    listed.
  - **Translations.** One translator per language, reviewed by an Opus verifier. Corrections were
    applied, three English sentences were clarified after review, and the change was propagated
    to all five translations. Interpretation needed: none flagged.
  - **Corrected before release (2026-10-05),** after review of the open PR. The XIVAuth author name
    and the ban record's XIVAuth identifier (both from the Codex review) are now right. The
    hide/restore retention row read as having no 12-month limit (I18N-004). One Korean phrase read
    as "the hidden user's presets" (I18N-006). All six variants were redone in one pass, with one
    translator and one verifier per language, and `Last Updated` moved to the new date. The
    "posts made since the Last Updated date" sentence depends on that date, so it must not be
    earlier than the day this release deploys.

### Removed

- **`ModerationPresetInfo.author_discord_id`** (2026-10-04 dead-code audit, DEAD-002). Once the
  moderation embed stopped mentioning the author (FINDING-008, below), nothing read the field.
  Callers still pass a whole `CommunityPreset`, which carries the id. The FINDING-008 test now
  includes the id in its fixture and checks that the embed never shows it.

### Security

- **Moderation buttons are bound to the reviewed revision** (FINDING-017, discord-worker part).
  - When presets-api 2.4.0 sends `content_revision` in the submission notification, the
    moderation embed's buttons are `preset_<approve|reject|revert>_<uuid>:<revision>:<status>`.
    That is exactly the grammar of moderation-worker 1.8.0's `utils/review-custom-id.ts`
    (≤ 100 characters), so a click acts only on the text the moderator saw.
  - Without a revision, the legacy ids are emitted. That covers an older API, and the `/preset
    submit` / `edit` paths, which hold only a `CommunityPreset` response with no revision.
    moderation-worker answers a legacy click with a refresh instead of acting.
- **The moderation embed no longer mentions the author's account** (FINDING-008). The sanitized
  author name stays. No moderation control used the mention (bans search by username), and the
  submission-log embeds never had one.
- **`/stats preferences` is removed** (FINDING-013). It sampled stored preference records for a
  purpose the policy did not state. Its handler, schema entry, tests and the
  `commands.stats.options.preferences` bot-logic string (six locales) are gone.
- **The retired `bot.xivdyetools.projectgalatine.com` route is removed.** Its custom domain was
  removed in the dashboard on 2026-10-04, and this production deploy would otherwise re-attach it.
  Discord's interactions endpoint has used `bot.xivdyetools.app` since 2026-08-09. A test now
  requires `bot.xivdyetools.app` to be the only production route.

## [5.7.2] - 2026-10-03

Sprint 1 of the 2026-10-03 security audit (`docs/audits/2026-10-03-security`). No command
schema changed, so `register-commands` publishes the same set. The bot policy needs no edit:
every change below makes its existing text true.

### Security

- **`/budget` logs no command option values** (FINDING-002, HIGH). `PRIVACY_POLICY.md` §5 says
  diagnostic lines never include option values. Two lines did:
  - "Budget: building ledger" logged the `target_dye` dye id; it now logs only whether a home
    world was resolved;
  - "Budget ledger: candidates priced" logged the matching method and the `max_distance`
    threshold; it now logs only the candidate and fetch counts.

  `budget-ledger-model.test.ts` pins the exact key sets.
- **Only the two documented log lines carry a Discord user id** (FINDING-018).
  - The v4-preferences migration line and the three preset-favorite failure lines dropped
    `userId`. The request id still ties them to the "Handling command" line.
  - `src/__tests__/log-user-id-invariant.test.ts` scans the worker's source and fails if any
    logger call other than "Handling command" and "User rate limited" carries a user id.
- **`/preferences reset` no longer lets a reset language or world come back** (FINDING-015).
  - A full reset also deletes the v4 keys `i18n:user:<id>` and `budget:world:v1:<id>`.
  - Resetting `language` or `world` deletes the matching one.
  - The v4 → `prefs:v1` migration deletes both once the unified write succeeds, never before it.
  - Keys of users who never return need a one-off clean-up (`docs/operations/OPEN_ITEMS.md` §2).
- **The preset webhook refuses a short secret in production** (FINDING-027).
  - `POST /webhooks/preset-submission` is public and gated only by `INTERNAL_WEBHOOK_SECRET`.
    Production now answers 503, before any comparison, when that secret is under 32 characters.
  - presets-api retries a 5xx and then dead-letters it, so only preset notifications wait. The
    rest of the bot keeps serving.
  - `validateEnv` reports the condition, deliberately not as a fatal error.
  - **Before deploying, confirm the production secret is at least 32 characters.** Cloudflare
    cannot show it back, so check the stored copy, or reset it on presets-api and discord-worker
    back-to-back.
- **Workers Logs pinned off** (FINDING-022). `[observability] enabled = false` is set in both
  `wrangler.toml` blocks, so a deploy enforces what both privacy policies promise rather than
  leaving it to dashboard state. `tests/wrangler-config.test.ts` also rejects `logpush` or a
  `tail_consumers` sink.

## [5.7.1] - 2026-09-28

Documents only. No source changed, no `register-commands`.

### Changed

- **`PRIVACY_POLICY.md` and `TERMS_OF_SERVICE.md` catch up with `/swatch` and `/glamour`**, in
  all six languages, with `Last Updated` moved to September 28, 2026 on every variant.
  - Privacy Policy §3 gains a *Character Files* subsection: the attachment is downloaded from
    Discord, read in memory and discarded, as `utils/chara-attachment.ts` does it. It says what
    `/glamour` sends to api-worker: the equipment model numbers and the facewear id.
  - `.chara` files join the list of what is not collected, and XIVAPI joins the third-party
    table in §6.
  - Terms §3 lists `/comparison`, `/contrast`, `/mixer`, `/gradient`, `/budget`, `/swatch` and
    `/glamour`. §6 names item names among the game data and XIVAPI among the third parties.

## [5.7.0] - 2026-09-28

### Added

- **`/glamour file:<.chara>`** — the Glamour Reader in the bot (design 2a). It posts a card of the
  dyed pieces in slot order, each named as the twin the file's character can actually wear, with
  the in-game verdict, and an embed holding every piece in the GPOSERS form, ready to copy. The
  item lookup is api-worker's `POST /v1/chara/resolve` through the `UNIVERSALIS_PROXY` service
  binding (`UNIVERSALIS_PROXY_URL` in local development). Every request through the binding
  shares one api-worker rate-limit key (a binding request carries no client IP), so a `/glamour`
  spends exactly one resolve call and draws no item icons. The bucket is api-worker's
  `SERVICE_RATE_LIMITER` (1300 / 60 s); a 429 from it is answered as busy and traced as
  `rate_limited`, not as a failure. A 400, 413 or 422 is api-worker refusing what the file describes
  (a model lane past 0xFFFF from a hand edit or a damaged file): the resolver carries api-worker's
  reason on the error, the reply says the file can't be read and why, and the trace is
  `image_input`, not an outage. Rate tier: the default 15/min.
  Registered in the `color-tools` category, `/about` and `/manual`. **Merging re-registers the
  commands** (`deploy-discord-worker.yml`).

### Changed

- **The `.chara` attachment guards moved to `utils/chara-attachment.ts`** and are shared by
  `/swatch` and `/glamour`: the Discord-CDN host allowlist, the 1 MiB cap, and the 10 s
  no-redirect bounded download (FINDING-033). `/swatch` behaves the same.
- CJK subsets re-cut for the `/glamour` card strings.

## [5.6.5] - 2026-09-28

Needs `@xivdyetools/core` 5.7.0 (reached through `@xivdyetools/bot-logic`). No
`register-commands`. No discord-worker source changed.

### Fixed

- **`/swatch` matched dyes against lip, face-paint and some highlight colors the character
  creator doesn't use**, and against the eye palette for the tattoo / limbal row. Every sheet now
  comes from the game's `human.cmp` creator palette.
- **A customized skin or hair color reads OFF GRID again**; one straight from the creator never
  does.
- **The lip line under the card names the color its blend was made from** (bot-logic 4.4.2). It
  had printed the file's stored shader color beside a blend of the creator's swatch.

## [5.6.4] - 2026-09-28

Needs `@xivdyetools/core` 5.6.0 (reached through `@xivdyetools/bot-logic`). No
`register-commands` — the command schema is unchanged. No discord-worker source changed.

### Fixed

- **`/swatch` swapped a heterochromia character's `EYES·L` and `EYES·R` rows.** Core read
  `REyeColor` as the left eye; 153 of 157 heterochromia files in a 1,142-file corpus pair it with
  `RightEyeColor`. Where a file's colors are live, each eye was also judged against the other's
  color, so both rows read OFF GRID.
- **False OFF GRID on every color row** in files whose colors are live (wrong float decoding,
  the game's limbal factor, and the shading values the game stores for skin, hair and
  light-palette lips). A genuinely custom color still reads OFF GRID.
- **The gear line listed dyes on empty slots** — a hidden weapon, gloves taken off.

## [5.6.3] - 2026-09-21

### Changed

- **Registered command text now uses American spelling** (`src/commands/schemas.ts`): the
  `/swatch` description, the `/harmony` `wheel` option tooltip, the `compound` harmony choice
  label and the `♿ Color Vision` manual-topic choice. These are the English strings Discord shows;
  the five localized variants come from bot-logic and were already correct.
  **Merging re-registers the commands** (`deploy-discord-worker.yml`), because a changed
  description changes the registered payload. All 151 descriptions stay inside Discord's 100-character limit.

## [5.6.2] - 2026-09-20

Needs `@xivdyetools/core` 5.5.0 (reached through `@xivdyetools/bot-logic`). No
`register-commands` — the command schema is unchanged. No discord-worker source changed.

### Fixed

- **`/swatch` rejected every Lalafell `.chara` attachment** with "`.chara` field Race: unrecognised
  value \"Lalafel\"". Anamnesis writes the game enum's `Lalafel` (one trailing `L`) and core's
  parser treated the `Race` key as authoritative, so it threw before reading a color. Broken
  since `/swatch` began taking file attachments, not a regression. Core now derives the race
  from the tribe, which does not drift.
- **A Hrothgar attachment with no `Race` key had its fur-pattern number matched as a lip color**,
  and an **Au Ra's limbal ring was matched against the tattoo sheet** when the `Race` key was
  absent or disagreed with the tribe. Both card rows were wrong; both now follow the tribe.

## [5.6.1] - 2026-09-20

Follow-up to the 2026-09-19 i18n audit's pre-merge review (PR #192). Needs `@xivdyetools/bot-logic`
4.4.0, which carries the string fix. **`register-commands` must run** — the corrected tooltips only
reach the picker once the schema is re-registered (the deploy workflow does it).

### Fixed

- **`/preferences set clan` tooltip examples were English in de / fr / ko** ("Midlander, Raen") while
  ja / zh were localized. bot-logic 4.4.0 now uses the names core's own locale data ships: de
  `Wiesländer, Auri-Raen`, fr `Hyurois, Raen`, ko `미드랜더, 렌`.
- `TERMS_OF_SERVICE.zh.md`: the header blockquote was still hard-wrapped mid-sentence, which renders
  a stray space before each link. Joined.
- 5.6.0's I18N-002 note said "the emoji prefix is kept" for `/manual topic`; only the English names
  keep it — the localized names are text-only. Wording corrected, no behavior change.

## [5.6.0] - 2026-09-20

2026-09-19 i18n audit, Sprints 6–7 (`docs/audits/2026-09-19-i18n/`). Needs
`@xivdyetools/bot-logic` 4.4.0 and `@xivdyetools/core` 5.4.0. **`register-commands` must run** —
the picker localizations only exist once the schema is re-registered (the deploy workflow does it).

### Fixed

- **I18N-001** (P1): 134 of the 151 descriptions Discord shows in the command picker — every
  subcommand and option tooltip — were English in every locale. `localizeOption()` attached choice
  names only, and `localize.test.ts` pinned the gap (`descriptions === commands.length`) instead
  of closing it; this was the never-executed phase 2 of 2026-08-20's F-03. The walker now threads a
  key prefix through the recursion and attaches `description_localizations` from
  `commands.<cmd>.options.<…>.description` to every option, subcommand and group, through the
  same raw-key / 100-character guard as the top level.
- **I18N-002**: `/manual topic` choices were English in the picker. `choiceLocalizations()` gains
  a `manual` / `topic` case reading `manual5.topics.<topic>.name`; `match_image` has no such key
  and uses `matchImageHelp.title`. The English choice names keep their emoji prefix; the localized
  names are text-only.
- **HC-001**: `/about` rendered the hardcoded English sentence "Market prices from Universalis ·
  Paint mixing by spectral.js" under a translated field name. It is `about.builtOnBody` now.
- **I18N-006**: `/extractor image` printed "1 colors" / "1 Farben" when K-means collapsed to a
  single cluster; it now calls `t.tc('card.colours', n)`.
- Through bot-logic 4.4.0: French preset cards say "0 vote", not "0 votes" (I18N-003); typing
  `schneeweiss` or `creme` finds the dye (I18N-005); zh says `市场布告板` and `大区`, ko says `서버`
  and `데이터 센터` (TERM-001 / TERM-003).
- Also through bot-logic 4.4.0: the "NEAREST DYE" label on the harmony, swatch and extractor cards
  has one translation per language (French still said `TROUVÉ`, a retired "FOUND"; Korean and
  Chinese had a modifier with no noun; German's swatch column said `FARBE`, color, for a dye);
  the swatch card's limbal slot is `LIMBUS` / `LIMBE` in de / fr; German `/about` no longer says
  "Powered by". Every new value reuses glyphs already in the subsets — `font-coverage` green
  with nothing missing and nothing surplus, so **no re-cut**; all six labels fit the swatch
  card's 200 px column untruncated.
- **Terms of Service**: §3 said "dyes closest to any hex color or extracted from images" — it is
  the *colors* that are extracted; §11's consumer-rights sentence left open who "does not permit
  you to waive" and whose "local law" it meant, directly after the North Carolina venue sentence.
  Now "…any consumer-protection right that the law of the place where you live grants you and
  that the same law does not permit you to waive." de / fr / ko / zh follow (ja already said
  居住地の法律). No commitment changed; `Last Updated` → 2026-09-20 on all six variants.
- The Chinese Privacy Policy and Terms no longer show stray spaces inside sentences: both files
  were hard-wrapped and a Markdown soft break renders as a space. Unwrapped, whitespace only.

### Changed

- **Fonts re-cut**, compared by cmap: JP +`絵` +`具`, SC +`告` +`絵` +`幻`, KR −`월` (`幻` came
  in a second cut, when the zh help footer moved from `时装` to `幻化`; the JP and KR cmaps were
  identical that time, so those two files were restored byte-for-byte — fontTools rewrites a
  timestamp on every run). 949.1 KiB raw against 947.7 KiB before — the 411 new CJK picker strings
  added nothing, because
  `scripts/subset-cjk-fonts.py` and `font-coverage.test.ts` now both skip the
  `commands.<cmd>.options` subtrees: Discord draws that text, resvg never does, and this Worker
  sits close to its 3 MiB gzip ceiling.

### Added

- **I18N-010**: the bot's Privacy Policy and Terms of Service in all six languages —
  `PRIVACY_POLICY.<lc>.md` and `TERMS_OF_SERVICE.<lc>.md` for ja / de / fr / ko / zh beside the
  English files, which stay governing and now carry an "Also available in" line. The bot emits no
  link to either document in code (checked), and Discord's developer portal takes one URL, so the
  English page is the way in. Mechanical parity PASS; two `opus` reviewers then corrected what
  parity cannot see — ja 当社 ("this company") for an individual maintainer ×22, ja 利用 ("use") for
  "exploit" in the rate-limit rule, filter and preference names that did not match the `/preferences`
  labels, and ko 서버 / zh 服务器 standing for both a Discord server and an FFXIV World two table
  rows apart.
- `scripts/gen-option-description-keys.ts` — generates the en `commands.*.options` subtree from
  `schemas.ts`. `buildOptionDescriptionTree()` is shared with a **drift test**: a schema edit
  without re-running the script fails `localize.test.ts`.
- `commandCharCount()` + a test asserting every localized command stays under Discord's 8,000
  characters. Discord counts each field **once, at its longest localization** — not once per
  locale. The first draft summed every locale, put `/preferences` at 9,909 and looked like a
  blocker; counted the documented way the largest command is `/preferences` at 2,736 (34%).

### Tests

- `localize.test.ts` asserts coverage, not a count: every command, subcommand, group and option is
  localized for all six Discord locale tags, checked against each locale's **own** JSON — the
  built payload alone would pass with zero translations, because `Translator.t()` falls back to
  English. Plus the six `/manual` topics × five locales, the `/about` field, and the one-color path.

## [5.5.8] - 2026-09-18

`/manual` brought up to 5.0 — the 2026-09-18 documentation audit (`docs/audits/2026-09-18-documentation/`, DOC-003 … DOC-011) found it was still the 4.x manual in all six languages. The text lives in `@xivdyetools/bot-logic` 4.3.0 (see its changelog for the string-level list); this worker owns the structure and the guards. No slash-command shape changes: the `match_image` topic keeps its id and its 📸 choice label, so `register-commands` has nothing new to publish.

### Fixed

- `/manual`'s overview said it listed "all available commands" and named 9 of the 17 registered ones. `buildEmbeds()` gains an **Analysis** embed (`/comparison`, `/contrast`, `/accessibility` with `/a11y`, `/budget`) and a **Community Presets** embed (`/preset` in three fields — one syntax line for all nine subcommands would overflow Discord's 256-character field name), and **Bot Information** gains `/changelog` and `/stats`. Seven embeds, 21 fields; the largest reply is well inside the 6,000-character message limit.
- `/manual topic:match_image` documented `/match` and `/match_image`, both deleted in 5.0 — and `/extractor image`'s own reply sends people to that topic. It now describes `/extractor image` with the real numbers (3-10 colors, default 4, of which the card lists matches for the five largest; 125 dyes; ΔE2000; 10 MB; BMP accepted). The retired Perfect/Excellent/Good rating ladder is replaced by a pointer to the Matching Methods topic.
- `/swatch`, `/harmony`, `/gradient`, `/mixer`, `/preferences`, `/dye search`, `/dye info` and the Character File topic are described as they behave now; the autocomplete and Facewear tips no longer claim things that are untrue. Same defect class, found by the pre-commit review: the `/preferences filters set` footer no longer lists the deleted `/match` among the commands filters affect.

### Changed

- The six topic emoji in the `/manual` field and in the Image Matching topic's pointer are interpolated from core's `MANUAL_TOPICS` (`{topics}` / `{topic}`) rather than written into locale strings — `font-coverage.test.ts` scans every bot-logic string for glyphs the card fonts can draw, and the roster of record already owns them.
- The three Noto Sans subsets were regenerated with `scripts/subset-cjk-fonts.py` for the glyphs the new help text uses — by cmap against `0fec18f4`, JP 622 → 629 codepoints (+11 −4), KR 582 → 588 (+7 −1), SC 1,202 → 1,206 (+10 −6). `font-coverage.test.ts` went red on 12 JP and 7 KR codepoints before the rerun.

- `CLAUDE.md`: both webhook routes stream-count received bytes (it still said only the GitHub one did, DOC-016); `ENVIRONMENT` gates only `validateEnv` but is also printed by `/stats health`; `utils/read-text-capped.ts` is listed; "Setting Secrets" says a bare `wrangler secret put` writes to the beta bot and production needs `--env production`.

### Added

- `manual.test.ts` — "the shipped text": four guards that read the real locale files from bot-logic's **source** (the rest of the suite echoes keys and cannot see text). The overview must name every `COMMAND_REGISTRY` entry and nothing unregistered; every reply in every locale must fit Discord's embed limits (6,000 per message, 4,096 description, 256 title / field name, 1,024 field value, 25 fields, 10 embeds) and resolve every key; every syntax line must be byte-identical to English in the other five locales. Mutation-checked: before the translations landed, exactly the ten tests covering the five untranslated locales failed. The "nothing unregistered" guard matches a command at a line start, after whitespace or opening a backtick span — backticks alone would have missed the old un-quoted field name "When to Use /match_image vs /match" (pre-merge review).

## [5.5.7] - 2026-09-16

2026-09-16 deep-dive Sprint 4 (`docs/audits/2026-09-16-deep-dive/`). Picks up `@xivdyetools/bot-logic` 4.3.0 (`/swatch` eye rows labeled `EYES·L` / `EYES·R` / `EYES·LR` so off-grid heterochromia rows are told apart, BUG-006). The `/preset` schema change means `register-commands` must run with the deploy.

### Fixed

- `/manual topic:spectrum_prices` answers with a deferred (ephemeral) response and edits it once the Lodestone region is resolved, instead of awaiting two service-binding lookups inside Discord's 3-second ack — a cold isolate with a slow api-worker produced "The application did not respond" (BUG-008). Users with no stored world keep the instant reply; a failed edit is logged and marked as an outcome.
- `/stats health` reports `env.ENVIRONMENT` (`unknown` when unset) instead of a hard-coded `production` (BUG-012).
- `/webhooks/preset-submission` reads its body through the shared `readTextCapped` (lifted from `/swatch` into `src/utils/read-text-capped.ts`) so the 10 KB cap is enforced on streamed bytes, not only on a client-declared `Content-Length` (BUG-013).
- `notifySubmissionChannel` logs a non-2xx from Discord instead of only a thrown error (REFACTOR-002 follow-up from review).

### Changed

- The three `/preset` notification helpers receive the request logger, so a failed send is logged with the request id (REFACTOR-002).
- `/preset submit` and `/preset edit` options carry `min_length` / `max_length` matching the documented bounds (name 2–50, description 10–200) so Discord rejects them client-side; autocomplete choice names are capped at Discord's 100-character limit at all three builders (REFACTOR-003).

### Added

- `src/handlers/commands/mixer-v4.test.ts` and `gradient.test.ts` — the two adapters had no suites (BUG-034, BUG-033); both are now inside the coverage gate (`vitest.config.ts` exclusions removed). The plan's described ratio option, duplicate-dye rejection and stage cap do not exist in the adapters; the suites document real behavior, including `steps: 0` falling back to 6 via `|| 6`.

## [5.5.6] - 2026-09-16

### Removed (2026-09-15 dead-code audit)

- `getPreference` (`src/services/preferences.ts`) — reached only by `preferences.exhaustive.test.ts`; no command path reads a single preference by key, production code uses `getUserPreferences`. Removed the function plus its JSDoc (30 lines) and the `describe('getPreference', ...)` block plus import specifier in `src/services/preferences.exhaustive.test.ts` (25 lines). See docs/audits/2026-09-15-dead-code/findings/DEAD-008.md

## [5.5.5] - 2026-09-15

### Fixed

- Verify GitHub webhook signatures against the bounded original request bytes before decoding text. UTF-8 normalization can no longer make an altered payload match a signature for different bytes (2026-09-15 security audit, FINDING-003 follow-up).

## [5.5.4] - 2026-09-15

### Fixed

- Legacy preview moderation buttons now refresh the message to the current pending image and require a second review click. Failed refreshes remain retryable, and reviews with no pending image lose their controls (FINDING-002 rollout recovery).

## [5.5.3] - 2026-09-15

### Fixed

- Preview moderation buttons now carry the exact displayed image revision into the signed API request. Stale or already-decided reviews retire their buttons and ask for a fresh review; legacy buttons cannot approve replacement images. Invalid or mismatched image notifications are rejected before posting (2026-09-15 security audit, FINDING-002).

## [5.5.2] - 2026-09-15

### Fixed

- Stop reading GitHub webhook bodies as soon as they exceed 1 MiB, including requests with missing or misleading lengths and multibyte text. Reject oversize input before HMAC verification (2026-09-15 security audit, FINDING-003).
- Bundle `@xivdyetools/auth` 2.0.2 to enforce the Discord interaction byte cap while reading its request stream (FINDING-001).

## [5.5.1] - 2026-09-05

### Tests
- **The root `CHANGELOG-laymans.md` gets the same parse gates as the bot's own file.** The
  suite checked only that the newest product-level entry parsed, so an off-grammar `## ` header
  lower down (silently dropped, or merged into the entry above it), an out-of-order entry, or a
  newest entry too long for the announcement embed all passed. It now asserts every header is
  on the grammar and the count matches, that entries descend by version and date (in a new
  build-free `root-changelog.test.ts` that CI runs on every push, since a root-only push
  selects no workspace), and that `formatAnnouncementEmbed` renders the newest entry uncut — the webhook would otherwise post a
  "Summary shown" excerpt that links out. `announcements.ts` exports its `DESCRIPTION_BUDGET`
  (tagged `@testonly`) for that assertion; no runtime change.

## [5.5.0] - 2026-09-05

### Added

- **`/harmony` gains a `wheel` option** with the five choices `@xivdyetools/core` 5.2.0
  now exposes (RGB, RYB, Munsell, OKLCH hue, OKLCH lightness), derived from core's
  `COLOR_WHEEL_IDS` rather than hand-listed. The card names the wheel under the harmony
  type when it is not the default, and the embed's **title is now a link** to the web app
  on the same wheel — bot-logic had always built that share URL, and this handler had
  always overwritten it with the dye list and dropped it. Leaving the option out changes
  nothing. The option value is read with core's `parseColorWheelId`, so a stale or
  differently-cased registered choice folds to a known id instead of reaching the
  selector as a raw string.
- The CJK subset fonts (JP/SC/KR) were regenerated to cover the five wheels' localized
  names in `ja`/`ko`/`zh` — a name introduced by this release would otherwise render as
  tofu on the card.

### Removed

- The dead `color_space` option parsing in `/harmony` — it read a choice that fed
  `HarmonyOptions.colorSpace`, now deprecated in `@xivdyetools/core`, and had no test or
  card surface exercising it since the harmony convergence. `wheel` replaces its purpose.

## [5.4.0] - 2026-09-04

### Changed

- **The OKLAB matching method now prints `ΔEOK2`, not `ΔEOK`** — in the `/harmony`,
  `/dye`, `/comparison`, `/accessibility`, `/mixer`, `/extractor` and `/preferences`
  method pickers, in `/budget`'s ΔE column header, and on every card that names the
  method. The metric itself became ΔEOK2 in `@xivdyetools/core` 5.1.0 (CSS Color 4
  §20.4 — `a` and `b` scaled by 2), so the old tag named the wrong formula and sat
  beside numbers on a scale roughly 1.4–2× larger than it described.

  ⚠️ Slash-command choice labels changed, so this deploy needs `register-commands`
  to run — the production workflow does that itself after `--env production`.

- **`MATCHING_METHODS` reads its display names from core's `MATCHING_METHOD_TAGS`
  instead of restating them.** The names were a hand-written copy, and core 5.1.0
  caught it out: the copy would have kept printing `ΔEOK` in `/preferences` and
  `/budget` while the rendered cards — which read the map — printed `ΔEOK2` for the
  same number. The DEAD-037 anti-drift test already proved `value` parity with core;
  it now proves tag parity too.

### Tests — 2026-09-03 coverage sweep

- **The coverage thresholds were recording a figure, not enforcing one.** `vitest.config.ts`
  never set `coverage.enabled`, so `turbo run test` (and therefore CI) ran the suite without
  the provider attached and the `thresholds` block could not fail anything. It is `true` now,
  matching web-app's config, so the numbers below are a gate rather than a note.
- **The ratchet had drifted ~4 points below the suite.** Measured 87.91/81.02/89.12/88.84
  (statements/branches/functions/lines) against thresholds of 84/77/88/85, which meant a real
  regression could land without reddening anything. Re-set just under the achieved figures:
  **87/80/88/88**. Branches clears 80 for the first time — `src/index.ts` and
  `handlers/commands/preset.ts` still hold most of what is left. `functions` stays at 88 rather
  than 89 deliberately: at 89.12% measured across 377 functions, an 89 threshold leaves under
  **one** uncovered function of slack, so the next unrelated PR that adds a helper would red CI
  on a threshold it never touched. A whole-point cushion ratchets just as well.

## [5.3.0] - 2026-09-03

### Fixed

- **`/budget quick preset` offered 22 English dye names in every locale** (I18N-006). Core
  has all 125 dye names translated, so the choice list now resolves through it, following
  the same shape as the existing `/dye category` case. It was the last English-only choice
  list of any size, and it had grown from 5 entries when 4.1.1 replaced the metallic/pastel
  picks with the Cosmic dyes. **Takes effect when `register-commands` runs on merge.**
- Harmony and color-vision names in the command picker now come from `@xivdyetools/core`
  like the rest of the product, instead of bot-logic's own copies (TERM-001) — Discord's
  own choice list disagreed with the web app in ja/ko/zh/de.
- The CJK subsets are static instances, so bold and semibold CJK on cards render at the
  weight the card asks for instead of Thin (FONT-001). The gate now reads each face's
  `fvar` table rather than matching filenames, and the emitted-glyph requirement is derived
  from source instead of a hand-maintained literal (FONT-002).

## [5.2.0] - 2026-09-03

### Changed — harmony convergence

- `/harmony` picks dyes through `@xivdyetools/core`'s shared
  `generateHarmonySlots` (via `@xivdyetools/bot-logic` 3.2.0), so it now matches
  the web app's Harmony Explorer. The two disagreed on the returned dyes for
  89–100 % of base dyes on every harmony type.

### Added

- `compound` and `shades` `/harmony type` choices — **needs a `register-commands`
  run on deploy**, the choice list grows from 8 to 10.

  These reached core's `HARMONY_OFFSETS`, bot-logic's roster and all six locale
  files, but the registered choice array in `commands/schemas.ts` was written out
  by hand and still listed eight — so this entry was untrue when first written:
  the two types were unreachable in Discord and their six locale strings were
  dead. The choices are derived from a `Record<HarmonyType, string>` now, which
  is exhaustive in both directions, so a type added to the shared table without a
  label here is a compile error rather than an option nobody can pick.

### Removed

- **`/harmony color_space`.** `generateHarmonySlots` rotates hue in HSV, carrying
  the base's saturation and value, and that is the algorithm all three surfaces
  now share — choosing another space would be choosing a different answer than
  the page gives. bot-logic discarded the value with a `void`, so the option was
  accepted and changed nothing; it is withdrawn rather than left registered and
  inert. (`/gradient color_space` is a different option and is unaffected.)
  `strict_matching` was inert for the same reason and has been **wired back up**
  instead of removed, since core still takes it.

## [5.1.3] - 2026-09-02

### Fixed — 2026-09-02 deep-dive audit, Sprint 12

- **An empty image file reads as the user's image problem, not ours**
  (image-stoat-07). image-worker throws 'Image file is empty' when the Discord CDN
  answers 200 with a zero-byte body, and that message had no marker in
  `IMAGE_INPUT_MARKERS` — so `imageInputReason` returned null, `command-trace`
  recorded the outcome class as `unknown` rather than `image_input`, and the user
  saw the generic `matchImage.processingFailed` instead of a message about their
  file. It is classified as `format` rather than `too_large`: nothing about an empty
  file is large, and "not an image we can read" is what actually happened.

### Tests

- `image-input-errors-contract.test.ts` reads **image-worker's own source** and fails
  when a message it can throw has no marker. The existing suite tested the table
  against the messages it *lists*, which by construction cannot catch one the table
  has never heard of — the same shape as the moderation-stats contract test from
  Sprint 7, which reads presets-api's SQL rather than a mock built from what the
  client expects. On its first run it found two more unmatched messages, both
  correctly unmatched and now recorded with the reason: `'Invalid JSON body'` (a
  malformed request WE sent) and `'No image data provided'` (`POST /thumbnail`,
  which only presets-api calls).

## [5.1.2] - 2026-09-02

### Fixed — 2026-09-02 deep-dive audit, Sprint 6

- **Moderation and submission-log embeds name the preset's dyes again** (BUG-013, HIGH).
  `formatDyesForEmbed` resolved every id with `getDyeById`, which reads the **itemID** map; preset
  dye arrays have carried stainIDs since the 5.0 id rewrite, and the two ranges are disjoint
  (stainIDs 1–254, item IDs from 5729). Every lookup missed, the numeric fallback fired, and a
  moderator deciding whether to approve a preset read `Dyes: 1, 2, 3` instead of the palette in
  words. Stain first, item id second, so a pre-rewrite row stays readable.
- **`/gradient` step and `/harmony` base color chips render** (BUG-032, BUG-033). Both passed an
  itemID to `getDyeEmoji`, which is keyed by stainID 1–125, so no step in the gradient list ever
  showed a swatch while the Start/End lines below it did, and `/harmony`'s base row was the one
  line in its embed without a chip.
- **`/stats` reports the version it is actually running** (BUG-037). `BOT_VERSION` was the literal
  `'4.0.0'` while `package.json` said 5.1.1, so the bot contradicted its own `/about` — and the
  tests pinned the stale literal, so bumping the package could never turn them red.
- **`/stats preferences` counts past 1,000 users and answers inside the ack** (BUG-035, BUG-036).
  It read one `KV.list()` page as the whole namespace (the figure pinned at exactly 1000 for ever,
  reading as a plateau in adoption) and then issued up to 100 **serialized** `KV.get` calls —
  2–5 s — on a path that answers `{type: 4}` and therefore has Discord's 3-second ack as its whole
  budget. Now paginated (bounded, and honest with a `+` when the bound is hit) with the sample
  reads issued together.
- **`/manual topic:spectrum_prices` uses the cached world lists** (BUG-034). It called the
  *uncached* fetchers: two service-binding round trips, 10 s timeout each, no retry, on that same
  non-deferred path. The 1-hour caches already existed and every other caller used them — they were
  simply module-private.
- **A Universalis outage is no longer reported as "world not found"** (BUG-031). `validateWorld`
  caught every error and returned `null`, the same value it returns for an unknown world, so during
  a proxy outage the bot told users their own valid world did not exist *and* logged the request as
  `answered` rather than `upstream_universalis`. It now returns a discriminated result and all
  three call sites distinguish the two.
- **A rejected release announcement is no longer memoised** (BUG-026). `sendAnnouncement` discarded
  Discord's Response, so a 403 or 400 resolved as success, the `announced:v:<version>` memo was
  written anyway, and every later *Redeliver* short-circuited on it — making that release
  permanently unannounceable. A refusal now answers 502 and writes no memo.
- **`/preferences set` writes every option once** (BUG-029). Each option was a full read-modify-write
  of the *same* KV key; KV allows one write per second per key and its reads are eventually
  consistent, so a later iteration could read the pre-update object and write back a version
  missing an earlier key — while the embed reported all of them saved.
- **Favorites autocomplete survives a failed name back-fill** (BUG-028). The one-time migration was
  awaited inside the lookup's `try`, so a rejected KV write returned `[]` and the user got *no*
  options at all.
- **The moderator whose preview-image action failed gets told** (BUG-039). The failure-path
  follow-up discarded a 4xx/5xx and could throw out of the catch block it lived in, rejecting the
  `waitUntil` promise unhandled — leaving live buttons and no error.
- **CJK preset text on `/preset` cards no longer renders as tofu** (BUG-030). The bundled font
  subsets are cut from *locale* data, but preset names, descriptions and author names are written
  by users. The 3 MiB Worker cap rules out shipping full faces, so the card now draws what it can
  and the embed beside it carries the untouched original, which Discord renders with the reader's
  own system fonts. Fails **open** if the fonts cannot be parsed — blanking every card is far worse
  than the tofu.

### Added

- **The 3,072 KiB gzipped Worker cap is gated in CI** (OPT-002). It is load-bearing for this worker
  — ten TTFs, the resvg WASM, the CJK subsets — and was checked only by a human remembering to run
  `wrangler deploy --dry-run`. Merging to `main` deploys automatically, so an over-budget bundle was
  found by Cloudflare refusing the upload *after* the merge. `scripts/check-bundle-size.mjs` runs on
  the PR via a turbo task and again before the deploy. Currently 2,697 KiB, 87.8 % of the cap.
- `services/font-coverage.ts` — the bundled fonts' cmap union and the filter that keeps user text
  inside it, with tests that read the real font files rather than the bundled buffers (an unmocked
  `.ttf` import resolves to a URL string under vitest and yields a zero-length buffer *silently*).

## [5.1.1] - 2026-09-02

### Changed

- This app is now gated on the monorepo's `knip` dead-code check (`pnpm run lint:dead`, folded
  into `lint`; root `knip.jsonc`). It flagged `GitHubPushPayload` (`types/github.ts`) as an unused
  export — a false positive: `index.ts`'s GitHub webhook handler referenced it only via the
  inline `import('./types/github.js').GitHubPushPayload` type syntax, which knip's export-usage
  graph does not follow. Fixed by adding a normal `import type { GitHubPushPayload } from
  './types/github.js'` at the top of the file and using the bare name at both call sites — same
  type, same runtime behavior, now visible to the gate.

### Removed

- `scripts/test-font-rendering.ts` — dead-code sweep (`docs/audits/2026-09-01-dead-code`,
  DEAD-028). Nothing referenced it: no package script, no workflow, no doc. It had also gone
  **wrong**: it still required `SpaceGrotesk-VariableFont_wght.ttf` and
  `Onest-VariableFont_wght.ttf` in `src/fonts/`, which PR #148 replaced with static instances on
  2026-08-29, so running it reported two required fonts missing and exited 1. The live gates are
  `services/font-faces.test.ts` and `services/font-coverage.test.ts`; the CJK fallback ordering it
  documented in prose is now asserted in `@xivdyetools/svg`'s `base.test.ts`.
- The `getDyeById` re-export from `services/budget/index.ts` (barrel), caught by the knip gate
  above. The underlying `budget-calculator.ts` function is unchanged and still consumed directly
  by `budget-calculator.test.ts` and `budget-pipeline.integration.test.ts` — only the barrel's
  unused re-export line is gone; `handlers/commands/budget.ts` imports `resolveTargetDye` from
  the same barrel instead, never `getDyeById`.

## [5.1.0] - 2026-08-30

### Security — 2026-08-30

- **Rate-limit counters left Upstash Redis for Cloudflare's own rate-limiting service** (`docs/audits/2026-08-29-security` FINDING-007). The limiter preferred Upstash whenever `UPSTASH_REDIS_REST_URL`/`_TOKEN` were set — which production was — so a per-user, per-command counter keyed by Discord user id was written to a third party the bot's privacy policy never named as a processor, while the policy said the counters lived in Cloudflare KV. The worker now counts against native `[[ratelimits]]` bindings (`RL_5`, `RL_10`, `RL_15`, `RL_20`, `RL_30`, `RL_70` — one tier per distinct per-minute limit in worker-kit's `DISCORD_COMMAND_LIMITS`, six per environment), which count in-process per colo with no storage write and no third party; KV remains only as the fallback when no tier is bound (tests / local dev), and the Upstash code path, config fields and `Env` entries are gone. A **partial** set of tiers is now warned about too — once per isolate, on the request logger, naming only the missing binding names (`Rate limiter: some RL_* bindings are missing — affected commands use the next larger tier`): that shape never reaches the KV fallback, because worker-kit keeps the Cloudflare backend and routes the orphaned commands to the next *larger* tier, so a dashboard edit that dropped `RL_5` would quietly hand `/extractor image` 10/min instead of 5 with nothing in the logs. The two secrets are retired — delete them from the production worker after the deploy (`docs/operations/SECRET_ROTATION.md`, `POST_MERGE_CHECKLIST.md`).
- **`/about`, `/manual` and `/changelog` are no longer exempt from the limiter** (FINDING-020). The exemption skipped only the rate-limit check, not the three shared hot-key KV counter writes every finished command performs — KV allows one write per second per key, so the exempt commands were the cheapest way to hammer the worker's hottest keys and skew the public `/stats`. All three now take the 30/min tier worker-kit already defined for `/about` and `/manual`; `/changelog` gets it from a local override in `services/rate-limiter.ts` until the preset itself gains the entry. A limited call follows the normal path: an ephemeral "too quickly" reply and an Analytics-Engine-only `rate_limited` row.
- **Production requires all six rate-limit bindings — a missing one is an error, not a shrug** (`docs/audits/2026-08-29-security` FINDING-013). With the counters now living on the `[[ratelimits]]` bindings, a production worker that lost one of them kept serving: the limiter stayed on the Cloudflare backend and simply handed the orphaned commands a larger allowance, and losing all six fell back to a KV limiter that cannot throttle a fast client at all. The once-per-isolate warning above is the only in-process signal, and Workers Logs are off on this script — so the check has to be config-level. `wrangler.toml` now declares `ENVIRONMENT` in **both** blocks (`"development"` top-level / beta, `"production"` under `[env.production]` — `vars` are not inheritable, so it is repeated rather than inherited), and `validateEnv` requires `RL_5`, `RL_10`, `RL_15`, `RL_20`, `RL_30` and `RL_70` when it reads `production`, pushing `Missing required env var in production: RL_N` for each one that is unbound. **A production worker refuses every request while one of those errors stands** — `500 {"error":"Service misconfigured"}`, `/health` included, indistinguishable from a missing `DISCORD_TOKEN`, and re-checked on every request rather than once per isolate (BUG-017). A logged line would not have been a signal: Workers Logs are off on this script, so the bot would have gone on quietly handing out the wrong allowances; an interaction that answers an error is noticed in minutes. The beta worker is untouched — those errors can only be raised under `ENVIRONMENT === "production"`, so `development` keeps the log-only path and its KV fallback. Nothing else in the worker reads `ENVIRONMENT` — `loggerMiddleware` runs with `readEnvironmentFromEnv: false` and keeps its `production` log level in both environments — so the beta bot is unaffected apart from the new var itself. `tests/wrangler-config.test.ts` pins both values, and now checks the TOML's six `simple.limit`s against the exported `BINDING_TIERS` in `services/rate-limiter.ts` instead of a second copy of the same literals.
- **The first-run notice flag was a permanent per-user KV record — it now expires after 180 days** (`docs/audits/2026-08-29-security` FINDING-008). `maybeSendFirstRunNotice()` wrote `firstrun:v5:<userId>` with no `expirationTtl`, so every user who had ever run a command left a KV row forever, and no test asserted on the write. The put now carries `expirationTtl: FIRST_RUN_FLAG_TTL_SECONDS` (180 days = 15,552,000 seconds); a user who returns after the flag has expired with no stored preferences may see the notice once more, which is acceptable. `PRIVACY_POLICY.md` was also out of date since the 5.0 command cull: it listed the removed `Favorite Dyes` and `Collections` records and pointed users at `/favorites`, `/collection` and `/match_image`, none of which exist any more, while never mentioning the two records that actually accumulate per-user data (`Preferences`, preset favorites) or the first-run flag itself, and said rate-limit counters live "70 seconds in KV" (now neither true — see FINDING-007 above). It now lists preset favorites, the first-run flag and the real preference fields, states that per-user counters live in Cloudflare's rate-limiting service with KV only as the fallback, and cites `/preferences show`, `/preset favorite list`, `/preferences reset` and `/preset favorite remove` for access and deletion.
- **The default world is validated when it is set and again when it is read** (`docs/audits/2026-08-29-security` FINDING-019). `/preferences set world:` accepted any non-empty string — the option carried no `max_length`, so Discord allowed up to 6000 characters — and stored it verbatim in `prefs:v1:<userId>`; `/budget find|quick` then returned that stored value unchecked (only an explicit `world:` override was validated, FINDING-033) straight into the Universalis proxy query and the shared price-cache key. All four registered `world` options now publish `max_length: 32`, the synchronous guard behind them accepts a trimmed 1–32 characters with no control characters (a length check, never an ASCII one — `红玉海` and `카벙클` are real worlds), `/preferences set world:` runs the same Universalis lookup `/budget set_world` always did and stores the **canonical** name (`balmung` → `Balmung`), and `resolveWorld()` validates the stored preference too — a world that no longer resolves is answered with the existing "Could not find world or datacenter" reply, naming the stored value, instead of being priced. The lookup is the hour-cached one, so this costs at most one world-list fetch per isolate per hour. **The command schemas must be re-registered for the cap to reach Discord** — `deploy-discord-worker.yml` runs `register-commands` itself after a production deploy, so merging is enough.
- **Log lines carry ids and lengths, not option values or preset names** (FINDING-011, discord-worker part). Three structured log lines wrote user-supplied text into the log sink: the `/budget` ledger line logged the world name, `setPreference()`'s failure path logged the preference *value* (home world, clan, language), and the preset webhook logged the submitted preset's name — free text about a submission that may never be published. They now log `{ targetDyeId, hasWorld }`, `{ key, valueType, valueLength }` and `{ presetId, source }`. A sweep of every `logger.*` call in the app found no other line logging a name, option value or free text; Discord's own error-response body on a failed follow-up edit (`utils/discord-api.ts`, `index.ts`) names the rejected field and its constraint, never the submitted value, and stays.
- **The release-announcement webhook is pinned to this repository, takes `push` events only, and announces each version once** (`docs/audits/2026-08-29-security` FINDING-021). `POST /webhooks/github` verified GitHub's HMAC and then trusted the payload for everything after it: the changelog was fetched from `raw.githubusercontent.com/${payload.repository.full_name}/…` and `payload.repository.html_url` became the masked "full release notes" link and the embed footer, so anyone holding — or sharing — `GITHUB_WEBHOOK_SECRET` could post any repository's notes behind any link in an announcement that looked like ours; no `X-GitHub-Event` was read, so any signed event whose JSON happened to carry `ref`/`commits`/`repository` was processed; and nothing remembered what had already gone out, so a *Redeliver* — which the release flow needs, because the hook fires before the deploy finishes — re-posted the same release (three times on 2026-08-29). The repository and its URL are now the constants `GITHUB_ANNOUNCE_REPO` / `GITHUB_ANNOUNCE_REPO_URL`; a payload naming any other repository is refused **403** `Repository not allowed` (logged as `{ repoAllowed: false }` — never the offending name), a `ping` answers `pong` and any other event `Ignored event` without the body being parsed (2xx, so the hook stays healthy in GitHub's delivery log), and a version that has already been announced is skipped via KV `announced:v:<version>` (90-day TTL, written only after a successful send, so a failed announcement can still be retried). The memo write is itself best-effort: the release has already gone out by the time it runs, so a KV failure is warned and still answered 200 rather than 500 — a failed delivery would invite exactly the *Redeliver* that double-posts. The HMAC check and the 1 MiB body cap are unchanged.
- **The bot stopped sending the legacy v1 request signature** (`docs/audits/2026-08-29-security` FINDING-015). Every signed call to presets-api carried both the old `X-Request-Signature` (a bare `timestamp:userId:userName` HMAC that bound nothing about the request itself — method, path and body could change underneath it without invalidating it) and the newer `X-Request-Signature-V2` (FINDING-014, 2026-08-21 audit); v1 was meant to be temporary rollover cover, but nothing ever removed it. presets-api stopped accepting v1 in 2.2.0 (Sprint 1 of this audit), so the header was dead weight that kept a weaker, unbound signature scheme nominally in circulation for no purpose. `generateRequestSignature()` and the `X-Request-Signature` header are gone from `services/preset-api.ts`; a signed request now carries only the timestamp, nonce and v2 signature it already computed. moderation-worker's own copy of this client still sends v1 (Sprint 4); `@xivdyetools/auth`'s v1 export (`verifyBotSignature`) was removed in Sprint 11.

### Added — 2026-08-29 analytics (Tier A)

- **Command analytics describe the real work, not the deferred ack** (spec `docs/superpowers/specs/2026-08-29-bot-analytics-tier-a-design.md`, queries `docs/operations/ANALYTICS_QUERIES.md`). The dispatcher now owns a `CommandTrace` (`services/command-trace.ts`): every handler gets a traced `ExecutionContext`, and the datapoint is written once the handler's background work settles — bounded by a 20 s drain deadline after which the row is written as `unknown` rather than lost. New Analytics Engine columns, all additive: `blob5` outcome class (`ok`, `rejected`, `rate_limited`, `upstream_universalis`, `upstream_presets`, `image_input`, `render`, `unknown`; never an error message), `blob6` subcommand (groups as `<group>_<sub>`) or copy-button kind, `blob7` Discord client-locale bucket, `blob8` `command` \| `button`, `double2` real latency. Copy-button clicks are AE-only `kind=button` rows. No command option value, hex, search text, world, image name or guild/channel id is recorded — `PRIVACY_POLICY.md` §2 lists exactly what is.
- **Outcome rules — two axes**: `blob4` (and the KV counters behind `/stats`) says whether the user got an answer; `blob5` says what of ours broke. A 4xx other than 429 from presets-api / Universalis is `rejected` (the service's own reply, relayed — answered, but its own class so a systematic 4xx from our payload is a visible spike); a lost card is `render`, and `/dye`'s text fallbacks are `render` *and* answered (`served`); `image_input` covers image-worker's rejections (one marker table, `services/image-input-errors.ts`, which also picks the `/extractor image` user message — its "timed out" marker now matches the worker's real wording) and an unreadable `/swatch` attachment. Rate-limited requests are Analytics-Engine-only: they no longer touch the KV counters behind `/stats`.
- The image-worker and presets-api service-binding calls carry a 10 s `AbortSignal.timeout`; `/stats` now `return await`s its subcommands so a KV outage is answered with the localized "could not fetch" embed instead of the dispatcher's generic failure.

### Fixed — 2026-08-29

- **Every card's `font-weight` was a no-op — titles shipped in Light.** The Worker bundled the *variable* Space Grotesk and Onest files, and resvg's font database cannot move a variable axis: each file exposed only its default instance, so the 600 on every heading and the 700 on dye names rendered at that one weight — and Space Grotesk's default instance is **Light 300**, so every card title has been thin since 5.0. The brand faces now ship as static instances (`SpaceGrotesk-{Regular,SemiBold,Bold}.ttf`, `Onest-{Regular,SemiBold,Bold}.ttf`, generated by the new `scripts/instance-latin-fonts.py` from the variable sources moved to `scripts/font-sources/`), which fontdb matches by `usWeightClass`. Bundle: +185 KiB raw (six 63–85 KiB statics replacing two 120–131 KiB variable files); gzip figure in the PR. New `font-faces.test.ts` renders 400 / 600 / 700 through the real resvg-wasm with exactly the faces `fonts.ts` imports and fails if any two match, or if a variable font reappears. (`apps/og-worker` has the same setup and gets the same fix separately.)
- **`/dye info` card was unreadable on light dyes.** The header band is painted in the dye's own color and its text was always white, so on Pure White, Snow White, Honey Yellow and some 55 other light dyes the name, stain number, category and command pill all but vanished. The band's ink is now picked per dye by measured contrast (`@xivdyetools/svg` `bandInk` / `pillInkOnDye`); dark dyes render exactly as before.
- **Dye autocomplete values are stainIDs, and the typed query may be an id.** The shared dye-name autocomplete (every "hex code or dye name" option: harmony, comparison, contrast, accessibility, mixer, gradient, `/dye info`, `/preset` dyes) sent the English canonical name as the choice value, so Discord echoed `name: Carmine Red` under every locale. The value is now the stainID; a query that is a bare stainID or legacy item id resolves to that one dye (a localized name already matched); and every resolver accepts all three forms (`@xivdyetools/bot-logic` `parseDyeIdInput`).
- **`/preset submit` and `/preset edit` work against presets-api 5.0 again.** They sent `dye.id` (the legacy item id) and allowed 2–5 dyes; the API takes **stainIDs and 3–6 dyes** and rejected every bot submission ("looks like a legacy item ID"). Both now send `dye.stainID`, enforce 3–6, and gained a `dye6` option (`dye3` is required on submit). Tests pin the payload with dyes whose stainID differs from their legacy id. The six locales' dye-count strings say 3 / 3–6.
- **`/budget` is stainID-keyed like the rest of 5.0.** The `target_dye` autocomplete offered legacy item ids as values (the command echo read `target_dye: 13114` for Pure White) and the quick picks were keyed the same way. Choice values and `QUICK_PICKS.targetDyeId` are stainIDs now; a new `resolveTargetDye` accepts either range (1–254 = stainID, ≥ 5729 = legacy item id) so a typed item id keeps working, and `findBudgetLedger` resolves through it. Tests assert every autocomplete value and every quick pick sits in 1–254.
- **`/budget quick` built the ledger for the wrong dye for its two headline presets.** `QUICK_PICKS` carried item id `5763` for Jet Black and `5762` for Pure White — those are Ul Brown's and Bone White's — so the card was titled "Budget Alternatives for Ul Brown" / "Bone White" with the matching share link. Corrected to `13115` / `13114`; the other 20 presets were right. A new test resolves every preset's id through the dye database and asserts the name matches, which is what would have caught this.
- **`/swatch` could not download any attachment.** The FINDING-033 hardening set `redirect: 'error'` on the CDN fetch; the Workers runtime implements only `follow` and `manual` and throws `TypeError: Invalid redirect value` on `error`, so every download failed. Now `redirect: 'manual'` — a redirect comes back as a 3xx response that the existing `!ok` check refuses, so the "never follow" intent is unchanged. A shared ESLint rule now rejects `redirect: 'error'` anywhere in the workspace.
- **Production release announcements went to the beta channel.** `[env.production.vars]`'s `ANNOUNCEMENT_CHANNEL_ID` had been copied from the top-level (beta) block rather than set to production's own channel, so the 5.0 announcement on 2026-08-29 was posted to beta. `vars` are not inheritable, so the value has to be repeated per environment — the two are now deliberately different, with a comment in `wrangler.toml` saying so and naming the incident, because the next person to see two near-identical channel ids is otherwise likely to "fix" the duplication back.
- **`/swatch` never shows the character's name (chara-name privacy).** The card's header line and both embed titles were the Ktisis `Nickname`, else the attachment filename — and players name exports "Firstname Lastname.chara" or use their real name as the nickname. The handler no longer forwards `attachment.filename` to the renderer (the `.chara` extension/size checks are unchanged), and `@xivdyetools/bot-logic` 3.0.0 / `@xivdyetools/svg` 3.0.0 render the neutral, localized "Character swatch" title in every branch, strip `nickname` from the returned character record at the type level, and print only an allowlisted producer token (ANAMNESIS / KTISIS / BRIO) on the card's identifier line — a hand-edited `TypeName` is omitted. `PRIVACY_POLICY.md` §3 now states that character names from `.chara` files are never displayed or stored. Tests pin the absence of the nickname on both routes and that the handler passes no filename.

### Changed — 2026-08-29 merge-day close-out

- `CHANGELOG-laymans.md`'s `[5.0.0]` entry now carries the real ship date (2026-08-28, the `monorepo-2.0-prep` → `main` merge) instead of the 2026-08-16 changelog-sync date; the root product-level file was corrected the same way, which is also the push that fires the first release announcement through the newly wired GitHub webhook (`/webhooks/github`).
- **New CI workflow `sync-dye-emojis.yml`** (`workflow_dispatch`, `production` environment): runs `scripts/upload-emojis.ts` against the main bot application with the repository secret `DISCORD_TOKEN` and publishes the rewritten `src/data/emoji-mapping.json` as an artifact to commit — the bot token no longer needs to touch a local shell for the 5.0 emoji regeneration.
- **The production emoji set was regenerated as the 5.0 `chip-1` artwork** — this supersedes the `[5.0.0]` note that production's slot "still records `artwork: "legacy-icons"`", which was true only until the first `sync-dye-emojis.yml` run (run `33225293642`, 2026-08-29: *125 dyes → uploaded 125 (replaced 125), deleted 0 orphans*). The main bot application's slot in `emoji-mapping.json` moves from `legacy-icons` to `chip-1` — 125 stainID-keyed flat chips rendered from `dyes.json` — so both applications now carry the same artwork. **Every emoji id in the mapping is new**, which is why this had to deploy promptly: until it did, embeds referenced the deleted legacy ids.
- **`scripts/upload-emojis.ts` type-checks again** under `@cloudflare/workers-types 5.20260825.1`. The bump changed the types the script's Discord upload path was written against; nothing about the artwork or the upload behavior changed, but the script would not compile, and it is the only way to run the regeneration above.

### Removed

- `scripts/cleanup-v4-kv.ts` — ran once against production on 2026-08-29 (one orphaned `xivdye:favorites:*` key and one `xivdye:collections:*` key deleted; no `i18n:user:*` keys existed). The `budget:world:v1:*` sweep it deliberately did not cover (DEAD-010) remains a product decision; `preferences.ts` still folds that prefix on read.

### Security — 2026-08-21 security audit (`docs/audits/2026-08-21-security/`, FINDING-003)

- Rate limiter logs a one-time warning per isolate when it falls back from Upstash to KV (`services/rate-limiter.ts`). The KV backend cannot throttle a fast client (KV 1 write/s/key, swallowed put failures, eventually-consistent reads), so it is a dev fallback only — production must configure `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN`, and the warning makes a missing configuration visible in the logs instead of silently running unthrottled.
- Bot → presets-api requests also carry `X-Request-Signature-V2` + `X-Request-Nonce` (FINDING-014): the v2 signature binds method, path, the exact JSON body bytes sent, timestamp, nonce and identity (60 s window) via `@xivdyetools/auth` 1.4.0; the v1 header stays during rollover. The body is serialized once and the same bytes are signed and sent.
- Interaction timestamps are now enforced fresh (FINDING-021): `verifyDiscordRequest` (`@xivdyetools/auth` 1.4.0) rejects `X-Signature-Timestamp` older than 5 minutes or > 60 s in the future before reading the body — a captured interaction can no longer be replayed later.
- **FINDING-019 — user text in bot embeds**: every user-sourced string that reaches a Discord embed goes through `@xivdyetools/bot-logic`'s `sanitizeEmbedText` (control / zero-width / bidi characters stripped, `@everyone` / `@here` / `<@…>` defused, markdown incl. masked links escaped, length capped); `utils/sanitize.ts`'s `sanitizePresetName` / `sanitizePresetDescription` now delegate to it. Covered: `/preset show|list|submit|edit|favorite` (stored name / description / tags / author, the duplicate-preset echoes, typed dye names), the auto-approved submission-log embed and the webhook's author / tags fields (both had skipped the sanitizer the moderation path uses), the `/swatch` parse-error embed (the parser echoes `.chara` field *values*), the `/dye search` query title and the `/budget` echoes. The preset swatch PNG still receives the raw text — the SVG layer XML-escapes and would otherwise print backslashes. Every outbound payload in `utils/discord-api.ts` (follow-up / edit / channel message / multipart `payload_json`) now carries `allowed_mentions: { parse: [] }` unless the caller passes an explicit `allowedMentions`.
- **FINDING-020 — preset ids in URL paths**: `services/preset-api.ts` percent-encodes every preset-id path segment (`getPreset`, `editPreset`, `voteForPreset`, `removeVote`, `hasVoted`, `setPreviewImageStatus`) so `..` / `/` / `?` / `#` cannot steer a bot-authenticated request onto another route, and handlers validate at the boundary (`isValidPresetId`, `types/preset.ts`): a `/preset show|vote|edit|favorite` value that is not a UUID is a typed *name* and is resolved through the search query (never a path segment), and the preview-image moderation buttons refuse a non-UUID `custom_id` before authorization or any API call.
- **FINDING-022 — analytics vs. privacy policy**: Analytics Engine blob3 is now the context `'guild' | 'dm'` — the raw guild id is never written — and `PRIVACY_POLICY.md` discloses exactly what usage telemetry is retained (Analytics Engine command events with a pseudonymous user id and the server/DM flag; 30-day KV usage counters; 30-day `usertrack:{date}:{userId}` daily-activity keys). `/stats` is unchanged.
- **FINDING-023 — dangling domains**: `/stats summary` links come from core's `PRODUCT_LINKS` / `SOCIAL_LINKS` / `XIVDYETOOLS_DOCS_URL` (`https://xivdyetools.app/`, `https://developers.xivdyetools.app/`, `https://discord.gg/5VUSKTZCe5`); the non-resolving `xivdyetools.com`, `docs.xivdyetools.com` and `discord.gg/xivdyetools` are gone from the worker.
- **FINDING-033 — hardening**: `/swatch` downloads only from `cdn.discordapp.com` / `media.discordapp.net` over HTTPS, with a 10 s `AbortSignal.timeout`, `redirect: 'error'`, a Content-Length pre-check and a streamed 1 MiB cap that no longer trusts the Discord-reported `size`; `/stats` left the rate-limit exemption list (default 15/min per user — its public summary runs paginated KV `list()` scans); `/budget find|quick world:` overrides go through `validateWorld()` like `set_world`, so only a known world / data center (canonical name) reaches the Universalis proxy and the price-cache key.

### Fixed — 2026-08-20 i18n audit remediation (`docs/audits/2026-08-20-discord-worker-i18n/`)

- **Seven `t.t()` keys that never existed** (`budget.noWorldSet.*`, `budget.errors.missingWorld|saveFailed|missingPreset`, `common.unknownError`, `preset.errors.notFound`) rendered raw dotted keys on `/budget` (no world set) and `/preset favorite` since 2026-02 — added / repointed, plus a reverse key-existence gate in bot-logic (F-01).
- **Localized dye-name input**: autocomplete and typed dye names match English *or* the user's locale (`searchDyesByName` / `findDyeByName`), choices are labeled with the localized name; every handler passes `t.getLocale()` into `resolveColorInput` (F-02).
- **Discord command localizations** (`src/commands/localize.ts`): `description_localizations` for all 17 commands and `name_localizations` for the preferences-reset, gender/theme, harmony-type, vision-lens and dye-category choice lists, attached by `register-commands.ts` (F-03 phase 1 — option descriptions and the remaining lists are phase 2).
- Rate-limit message, router/button/copy/extractor error replies, `PresetAPIError` messages (now `getSafeMessageKey()`), `/preferences` filter labels / theme / affected-commands / method and blending descriptions / world autocomplete, `/preset` list-submit-edit-vote-favorite replies, `/stats summary` — all through the translator (F-04, F-05a–d). The four `/stats` admin dashboards are documented as deliberately operator-English.
- `/swatch` generation failure no longer English-only (F-06); locale decimal separators for ratios, percents and ΔE tails, `card.perDe` (F-08); `Translator.tc()` plurals (`1 of 1 slots`, `1 Steps`, `second/seconds`) (F-09); consolidated market-item names in the user's locale on `/dye info` and the budget ledger (F-10); localized preset swatch card (F-11); handlers pass their logger into bot-logic so Translator misses are warned (F-13).
- **Fonts**: CJK subsets re-cut (they predated the `previewImage.*` keys); new `src/services/font-coverage.test.ts` asserts the bundled TTFs cover every locale string + code glyph, JP covers ja, KR covers Hangul; `subset-cjk-fonts.py` also reads `consolidated-ids.ts` (F-17).
- `index.test.ts` AUTOCOMPLETE block had been red since OPT-007 (unmocked `checkRateLimit`); fixed.

## [5.0.0] - 2026-08-16

The **5.0 command set** — the Discord half of the XIV Dye Tools 5.0 redesign (`docs/research/monorepo-2.0/`, Phases 0–5 plus the 2026-08-09 pre-release audit sprints and the bot-graphics conformance audit). Every card the bot draws was redrawn on the new `@xivdyetools/svg` frame system, the v4 command set is gone, `/contrast` and `/changelog` are new, and the Worker now sits on `@xivdyetools/core@4.0.0` / `types@2.0.0` / `svg@2.0.0` / `bot-logic@2.0.0` / `worker-kit@1.0.0`. Nothing in this entry has shipped yet — merging to `main` deploys production **and** runs `register-commands` (see Deploy window).

### ⚠️ BREAKING

- **v4 commands deleted**: `/match`, `/match_image`, `/favorites`, `/collection` and `/language` are gone from the schema, the dispatch switch, autocomplete and the handler barrel; `src/services/user-storage.ts` (favorites/collections KV) is deleted. `/preferences set language` owns language (legacy `i18n:user:*` KV keys already fold into `prefs:v1:*` on read); dye matching lives in `/extractor color`; saved palettes live in the web app. `/about` carries a "Removed in v5" field for one release naming where each went. **User-run:** `scripts/cleanup-v4-kv.ts` lists the orphaned `xivdye:favorites:v1:*` / `xivdye:collections:v1:*` / `i18n:user:*` keys and emits reviewed `wrangler kv key delete` commands — it never deletes anything itself.
- **Matching vocabulary**: every `matching` option (`/harmony`, `/extractor color|image`, `/gradient`, `/mixer`, `/budget find`, `/preferences set matching`) now offers core's six 5.0 methods — `ciede2000` (ΔE2000, **new default**, was `oklab`), `oklab` (ΔEOK), `cie76` (ΔE76), `redmean`, `rgb`, `distinguish` — and `hyab` / `oklch-weighted` are retired. Stored v4 preference values normalize on read via `normalizeMatchingMethod()` (no KV rewrite needed); `MatchingMethod` is re-exported from core rather than declared locally.
- **Schema reshaped** (all published by CI on merge): `/swatch` lost its `color` / `grid` subcommands and now takes a required `.chara` `file:` attachment (+ `order: slots|hardest`, `slot:` 7 choices); `/accessibility` went pair-based (`dye`, optional `dye2`, `vision: all|protanopia|deuteranopia|tritanopia|achromatopsia` — the `dye3`–`dye6` contrast inputs moved to `/contrast`, `normal` left the lens list); `/budget find` gained `matching`, `exclude_coffers`, `exclude_wide_spectrum` and re-scoped `max_distance` to the 2–20 ΔE2000 match line while `max_price` / `sort_by` / `max_results` were cut; `/preset` category choices dropped `community` (BUG-001 — Discord itself was vouching for a category the API no longer had) and gained `appearance`, `zones`, `raids-trials`.
- **Emoji mapping is stainID-keyed and per-application**: `getDyeEmoji(stainId, applicationId)` replaced `getDyeEmoji(dyeId)`; `src/data/emoji-mapping.json` is `byApplication[appId].{artwork, byStainId}`. All 15 call sites now pass `dye.stainID` (several were passing `dye.id` against an itemID-keyed map and could never have matched). Production's slot still records `artwork: "legacy-icons"`; the beta application's slot is on `chip-1`.
- **Dropped dependencies**: `@cf-wasm/photon` (moved to `xivdyetools-image-worker`), `@xivdyetools/bot-i18n` → `@xivdyetools/bot-logic/i18n`, `@xivdyetools/color-blending` → `@xivdyetools/core/blending`, `@xivdyetools/rate-limiter` + `@xivdyetools/worker-middleware` → `@xivdyetools/worker-kit` (+ `/rate-limiter`). New required binding: `IMAGE_WORKER` (Service Binding → `xivdyetools-image-worker`); `UNIVERSALIS_PROXY` now points at `xivdyetools-api-worker` (the universalis-proxy app was absorbed).

### Added

- **`/contrast`** (new command, `handlers/commands/contrast.ts`): WCAG 1.4.11 contrast for 2–4 dyes, routed by count — 2 → 13A (one pair, ratio at 30 px, band named by ratio), 3 → 13B ledger (every pair worst-first), 4 → 13C·1 log-axis plot with the 3 / 4.5 / 7 criterion lines. Four dyes is the schema-enforced limit; no AA/AAA letter grades anywhere in the bot any more.
- **`/a11y`**: a second registration with options identical to `/accessibility` (Discord has no alias mechanism); the card chip prints whichever the user typed.
- **`/changelog`** (new, ephemeral): renders the bot's own `apps/discord-worker/CHANGELOG-laymans.md` via `parseAll()` — newest release expanded, five collapsed one-liners, `version:` expands any recorded release (echoed through `sanitizeEmbedText(…, 64)` when unknown). The markdown is bundled into the Worker as a string — wrangler `[[rules]] type = "Text"` for `*.md`, typed by `src/types/markdown.d.ts`, mirrored for both vitest configs by `vitest.markdown-plugin.ts` — so there is no fetch, no KV cache and no "unavailable" path; the beta bot shows the beta's notes. (An earlier pre-release cut fetched the root product-level file from GitHub `main`; its version numbers were really the web app's and ~90 % of its bullets web-app changes, so `version:` could never match a bot release.) Long entries cut on a line boundary via `utils/text.ts#cutOnLineBoundary` with a `…` + link to the full file; `changelog-parser.test.ts` carries a contract test on the bundled file (grammar on every `##` header, versions strictly descending, newest entry never ahead of `package.json`, newest entry renders uncut); the parser is CRLF-tolerant. Skipped by the rate limiter alongside `about` / `manual`. Locale strings `changelog.title` / `commands.changelog.description` say "bot" in all six locales.
- **`/manual` topics**: six topics from core's `MANUAL_TOPICS` (`match_image` 📸, `color_vision` ♿, `contrast` 🔲, `matching_methods` 📐, `spectrum_prices` 🪙, `character_file` 👤) with localized name/body and a learn-more line (`[authority](url) - host`; a missing localized URL degrades to no link, never the English one). Spectrum & Prices resolves the Lodestone by game region from the stored world via Universalis.
- **`/preferences set theme` (`dark` | `light`, default `dark`)** — every card-generating handler passes the stored theme into its generator; `reset` and `show` learned the key. Light cards are opt-in via preferences; no first-run prompt.
- **`/swatch` character-file frame**: downloads the `.chara` attachment (1 MiB cap), `executeSwatch` resolves live slots via core's `parseCharaFile` + `resolveCharaColors`, renders the swatch card (merged eyes one row, heterochromia two; off-grid winners marked OFF GRID; past five live slots the safest match drops so `order:` shows the same five rows), `slot:` routes to the 14J·2 color sheet with the slot color as target. The embed carries what the PNG leaves out (off-grid hex pairs, lip raw-vs-blend, gear-dye stainIDs, dropped slots, `/manual 👤` pointer).
- **Preview-image moderation** (`handlers/buttons/preview-image.ts`, `services/preset-api.ts#setPreviewImageStatus`): `/webhooks/preset-submission` accepts a new `preview_image` payload (discriminated union on `type`) and posts a "picture pending review" embed with the `shots.xivdyetools.app` image and ✅/❌ buttons to `MODERATION_CHANNEL_ID` — with **this** bot's token, because Discord routes clicks to the app that posted the message; `previewimg_approve_` / `previewimg_reject_` call presets-api's `PATCH /api/v1/moderation/:id/preview-image` as the clicking moderator. Reject clears only the image, never the preset's status. Discord rejections return 502 so presets-api's retry/dead-letter path engages.
- **First-run notice**: a one-time ephemeral follow-up describing 5.0, gated by `firstrun:v5:{userId}` (flag set before send, so a failed send never repeats; suppressed silently for users with stored preferences).
- **`/about`**: roster built from `src/commands/registry.ts`, Version + Dyes (count read from the database) fields, "Built on" (Universalis, spectral.js), the full product/social link set from core, and the Square Enix attribution verbatim in every locale.
- **Command registry** (`src/commands/registry.ts`) + **schemas** (`src/commands/schemas.ts`): the 1,340-line schema literal moved out of `scripts/register-commands.ts`, which now refuses to publish on roster drift; `about.test.ts` asserts parity; `PRESET_CATEGORY_CHOICES` is typed against `PresetCategory` so a dropped union member is a compile error, and a structural test proves all three `/preset` category options route through it.
- **`/harmony`**: `inverted-tetradic` type (mirror rectangle — offsets 120/180/300).
- **`utils/brand.ts`**: `BRAND_ACCENT` (#EA4133) + a `STATE` vocabulary (success/warning/error/neutral/confirm) — one home for embed colors; blurple was declared in five files and used as a literal in three more.
- **Beta bot**: the top-level `wrangler.toml` env is now `xivdyetools-discord-worker-dev` (beta application `1536085517270261771`, its own KV namespace and Analytics Engine dataset, `workers_dev = true`, no routes; D1 and the service bindings are shared with production on purpose). `.github/workflows/deploy-discord-worker-beta.yml` deploys it on non-main pushes and registers commands **guild-scoped** when `BETA_DISCORD_TOKEN` / `BETA_DISCORD_GUILD_ID` are set. `emoji-mapping.json` carries the beta application's 125-emoji `chip-1` slot.

### Changed

- **`/mixer` default blending model is `ryb`** (`PREFERENCE_DEFAULTS.blending`), the same default as the web app's Mixer (first row of the 5C model order: "blue + yellow = olive") — it was `rgb`, so the same two dyes mixed differently on the two surfaces for anyone without a stored preference. The `mode` / `/preferences set blending` labels drop the "(recommended)" tag from OKLAB (no design document recommends one model over another)
- **Every card redrawn on the `@xivdyetools/svg` frame system** (400 px canvas, 350 px ceiling, `CARD_DARK` / `CARD_LIGHT`, command chip, app-icon mark, measured five-slot row): `/dye info` → 11B sheet (dye-colored band, numeric grid, SRC/MKT rows incl. the consolidated Spectrum item, nearest-dyes strip); `/dye random` → 11B table (count clamped to 5); `/harmony` → 11A ideal-vs-found card (Turn-13 re-cut: 39 px rows, cap 4, angle lead per slot, method printed wherever a tier appears, weakest-slot verdict; the harmony wheel is deleted); `/extractor image` → 14K ramp (proportional band with all colors, top-five rows) and `/extractor color` → 14J·2 color sheet (ranking flipped from raw RGB to ΔE2000 over the whole non-Facewear pool — the answer changes, not just the picture); `/gradient` → 12H strip over distinct dyes (three-stage row cap, per-step ΔE2000 kept, ≥4 steps collapsing to ≤2 rows renders the shorter verdict frame); `/mixer` → 12F ratio sweep at 25/40/50/65/80 % (the handler now defers and attaches a PNG for the first time; distances raw RGB → ΔE2000); `/accessibility` → 13D (one named lens) / 13E (`vision:all`, worst lens named) / 13H (single dye — a shift is not a risk, no verdict); `/comparison` → 14A duel (seven readouts) / 14C·2 triangle / 14C coded triangle for 2/3/4 dyes (`comparison-grid.ts` deleted, no `+N` tail); `/budget` → 13G ledger (see below).
- **Embeds collapse to one line + share URL** — the PNG is self-contained; no dye list printed twice, no instructions baked in. Emoji quality ladders and the old text builders are deleted.
- **`/budget` 13G model** (`services/budget/budget-calculator.ts#findBudgetLedger` replaces `findCheaperAlternatives`): tier-group pricing (Type-A = min(vendor 216 gil, board 52254) with a vendor-undercuts flag; B/C = the consolidated board figure only, scrip/credit never converted; board-only = own listing or null), gil-per-ΔE pinned to ΔE2000 regardless of the `matching` option, ΔE2000 match line 2–20, path exclusions drop whole groups but never the target, unpriced rows blank (never invented), pixel-budget row cap with omitted rows named in the embed, an already-the-floor target gets a sentence instead of an empty frame; method = option > KV preference > ΔE2000. Stale-if-error pricing (OPT-006) survives.
- **`/preferences` is now entirely ephemeral** — `show`, `set`, `reset`, `filters show|set|reset` were broadcasting settings to the channel while only the error paths were private; all 18 response sites use `ephemeralResponse()`.
- **`/stats`**: the dead "V4 Migration" panel became the "5.0 Adoption" panel (`/contrast` `/a11y` `/changelog` `/swatch` + an `extractor_image` / `extractor_color` split — `index.ts` now tracks the extractor subcommand).
- **`/extractor image` pixel extraction** goes over the `IMAGE_WORKER` service binding (`services/image-client.ts#extractImagePixels`, `POST /extract`); `services/image/{photon,validators,index}.ts` are deleted. This is what brought the deployed bundle from 3,209.3 KiB gzip (over Cloudflare's 3,072 KiB limit) to ~2,632 KiB (14.3 % free) — see `docs/operations/IMAGE_WORKER_SPLIT.md`.
- **Fonts**: `NotoSansJP-Subset.ttf` added (Japanese no longer renders in Chinese letterforms; the JP-first fallback is per-locale so `zh` never picks up JP glyphs), `FragmentMono-Regular.ttf` replaces `Habibi` for hex/numeric columns, and all three CJK subsets were re-cut after the 5.0 string work (128 tofu codepoints → 0 across ja/ko/zh; SC 1,129 / JP 556 / KR 489 codepoints, outline- and render-verified). `scripts/subset-cjk-fonts.py` gained the JP target, downloads sources into the git-ignored `scripts/.font-sources/` (outside wrangler's `**/*.ttf` glob), reads locale inputs from `bot-logic/src/i18n/locales`, and runs `fix_names` on SC too.
- **Emoji sync** (`scripts/upload-emojis.ts`): every chip is generated at run time from `dyes.json` (128 px rounded square of the dye hex, hairline inset ring, rendered with resvg-wasm — no out-of-repo art folder); sync gained update (`ARTWORK_VERSION` change = full regeneration), delete-orphans and a loud name-collision check; the script writes only the slot for the `DISCORD_CLIENT_ID` it uploaded to.
- **`/preset`**: dyes resolve via `dyeService.getByStainId()` (5.0 presets are stainID-keyed); `STATUS_DISPLAY` / `CATEGORY_DISPLAY` and test fixtures carry the widened `CommunityPreset` (`secondary_categories`, `preview_image_status`).
- **Release announcement** (`services/announcements.ts`): a long release now cuts on a line boundary (shared `utils/text.ts#cutOnLineBoundary`, the summary line budgeted inside the 4000-character figure) and says it is a summary linking the root `CHANGELOG-laymans.md` on GitHub — not `/changelog`, which shows the bot's own notes — instead of truncating mid-bullet behind a bare `...`; new `announcements.test.ts`; `changelog-parser.ts` parses the whole history (`parseAll()`, `parseLatestVersion = parseAll()[0]`) against the strict root `CHANGELOG-laymans.md` contract.
- **`wrangler.toml` deploy safety** (`docs/operations/DEPLOY_ENVIRONMENTS.md`): production config (`xivdyetools-discord-worker`, the two `bot.*` custom domains, `ANNOUNCEMENT_CHANNEL_ID` — vars are not inheritable) lives only under `[env.production]`; a bare `wrangler deploy` / `npm run deploy` deploys the beta bot and can no longer touch production.
- CORS `allowMethods` pinned to `['GET','POST','OPTIONS']` (hono 4.13 started advertising `QUERY` by default).
- `package.json` `license` corrected `ISC` → `MIT`.
- Docs: `README.md` rewritten from the audit template (command surface, licensing/attribution, Square Enix notice, Blog link dropped); `CLAUDE.md` rebuilt for the 5.0 command table, image-worker split, worker-kit and the beta/production deploy split.
- Tests: coverage 75.7/65.8/79.8/76.2 → 85.4/77.5/89.5/85.9 (statements/branches/functions/lines) with new suites for `/contrast`, `/changelog`, `/manual`, `/preferences`, the emoji per-application mapping, the safe Discord API wrappers, the registry/schema parity and the 13G ledger model; thresholds raised to 85/77/88/85 (branches is a ratchet — the gap is `src/index.ts` and `handlers/commands/preset.ts`); `src/test-utils.ts` excluded from coverage; three handler suites whose partial `vi.mock` factories made their render assertions vacuous now assert real calls. Thresholds are now **84/77/88/85** — the 2026-08-18 dead-code audit (see Removed) deleted fully-covered code (`component-context.ts`, the `preset-api.ts` moderation client), which dropped the achieved statements figure to 84.88% with nothing actually losing coverage, so `statements` moved down to match.
- **Follow-up 1 (adopts DEAD-012/013's flagged gap)**: `/preferences set count` now has a production reader — `/extractor color` resolves its match count as explicit `count` option → stored `/preferences` value → default, via `resolveCount()` (previously dead code). `PREFERENCE_DEFAULTS.count` changes `5` → `1` so a user who never sets the preference sees the same single-match output `/extractor color` always returned; `commands/schemas.ts`'s `/preferences set count` description now names `/extractor color` explicitly. `register-commands` picks up the description change on merge.

### Fixed

- **`/budget quick` choices resolve again** (2026-08-22 review of the `/changelog` change): the registered `preset` choice list still offered Pure White / Jet Black / Metallic Silver / Metallic Gold / Pastel Pink although 4.1.1 had replaced the three metallic/pastel picks with the 22 Cosmic dyes in `QUICK_PICKS` — so three of five choices hit `getQuickPickById()` → null → "Could not find quick pick preset". `schemas.ts` now generates the choices from `QUICK_PICKS` (22 ≤ Discord's 25) and the new `schemas.test.ts` asserts schema ↔ table parity; `register-commands` runs in CI on merge.
- **`/gradient` and `/harmony` resolve the matching method the same way as every other command** — option → stored preference → ΔE2000. `/gradient` had hard-coded `'oklab'` and ignored the stored preference entirely; `/harmony` passed `undefined` for a user with no stored preference, so bot-logic's own (`oklab`) default graded a first-time user's card on ΔEOK bands (`executeHarmony`/`executeGradient` defaults corrected in bot-logic 2.0.0 too)
- **`/extractor` options now do what the schema promises** — `matching` drives the ranking (`color`), the per-slot dye pick and every displayed distance (`image`), and the 14J·2 / 14K cards render that method's tier bars, column tag and "nearest by …" key line (`@xivdyetools/svg` method-aware rows); resolution is option → stored `/preferences` method → ΔE2000, like `/harmony`. `prevent_duplicates` on `image` is honored (default on; `false` keeps each slot's true nearest dye). Removed from the schema: `vibrancy_boost` (never implemented anywhere) and `prevent_duplicates` on `color` (a nearest-N of distinct dyes cannot repeat) — `register-commands` runs in CI on merge
- **Rate limiting keyed on the 5.0 roster** — `resolveRateLimitScope()` canonicalises `/a11y` onto `/accessibility` so the alias no longer gets its own (default-tier) bucket, and passes `/extractor`'s subcommand so `image` (Photon path) is tiered at 5/min in its own bucket while `color` keeps 15/min (`@xivdyetools/worker-kit` `DISCORD_COMMAND_LIMITS` re-keyed in the same change)
- **BUG-001 (HIGH)**: the registered `/preset list|random|submit` schemas still offered the retired `🌐 Community` category (see BREAKING).
- **FONT-001**: 128 locale codepoints without glyphs rendered as tofu for ja/ko/zh users (see Fonts above).
- **Beta bot rendered bare `:dye_name:` text** — application emoji are owned by the uploading application; the mapping is now per-application and an application with no uploaded set gets no emoji rather than production's markup.
- **`/preferences` privacy** (see Changed) and the missing `ANNOUNCEMENT_CHANNEL_ID` in `[env.production.vars]`, which would have silently dropped the release-announcement channel once beta and production were separated.
- Dye-emoji lookups keyed by `dye.id` against an itemID-keyed map could never have matched (see BREAKING / emoji).
- Harmony card was frozen at the Turn-11 geometry (400×390, over the 350 px ceiling) and always scored ΔE2000 regardless of the chosen method (bot-logic / svg fixes A1–A7 of the graphics-conformance audit; `/comparison` was drawing tier tags at 9.5 px against an 11 px floor, caught by the new `frame-budget` guard in svg).
- The barrel-import test gets an explicit timeout (it flaked at the 5 s default under parallel load).

### Security

- `hono` floor `^4.12.32` → `^4.12.34` (resolves to 4.13.1; clears the four hono advisories incl. the CORS ReDoS reachable here); `wrangler` `^4.114.0` → `^4.120.0` (miniflare 5 / undici 7.29 — Sprint 6 dev-toolchain sweep).
- **Follow-up 3 (supersedes DEAD-019's "kept as-is")**: `services/preset-api.ts`'s `generateRequestSignature` now delegates to `@xivdyetools/auth`'s `hmacSignHex` instead of a hand-rolled `crypto.subtle` implementation — verified byte-for-byte identical against a pinned vector. `utils/env-validation.ts` now enforces `BOT_SIGNING_SECRET.length >= 32` whenever the secret is set (mirroring oauth's `JWT_SECRET` check), closing the gap that previously blocked the adoption. `utils/github-verify.ts` stays hand-rolled on purpose — GitHub imposes no minimum webhook-secret length.

### Removed (2026-08-18 dead-code audit)

- **`fonts-src/NotoSansSC-Regular.ttf`** (DEAD-008): a 10.6 MB static SC face left over from the pre-5.0 era; `subset-cjk-fonts.py` has cut the SC subset from the variable face only since 5.0 and never read this file.
- **`services/svg/index.ts`, `types/image.ts`, `handlers/modals/index.ts`** (DEAD-003): orphaned modules with zero non-test consumers — the SVG barrel (every caller imports `services/svg/renderer.js` directly), the pre-5.0 match-quality emoji ladder (`MatchQuality` / `MATCH_QUALITIES` / `getMatchQuality`, superseded by core's `classifyBandTier`), and the empty modal-handler placeholder (`handleModal` in `src/index.ts` already answers inline).
- **`services/component-context.ts`** (DEAD-001): the KV-backed button-context store (`buildCustomId`/`storeContext`/`getContext`/`updateContext`/`verifyContextUser`/`parseCustomId`) — rewritten in Phase 0.4 "to unblock pagination," but no pagination or stateful button flow ever consumed it; removed 2026-08-18, pagination context never shipped.
- **`services/preset-api.ts` moderation client** (DEAD-002): `getFeaturedPresets`, `deletePreset`, `getCategories`, and the whole moderation block (`getPendingPresets`, `approvePreset`, `rejectPreset`, `flagPreset`, `getModerationStats`, `getModerationHistory`, `revertPreset`) — preset moderation moved to `xivdyetools-moderation-worker`; this worker only ever kept `isModerator` + `setPreviewImageStatus` (preview-image approve/reject) live. `types/preset.ts` dropped its now-unused `ModerationStats` / `ModerationLogEntry` / `CategoryMeta` re-exports.
- **20 dead / test-only exports across services & utils** (DEAD-004, ~300 lines + dedicated tests): `resolvePreference`, `hasPreferences`, `resolveMarket` (`services/preferences.ts`); `UserWorldPreference` (`types/budget.ts`); `createHexButton` (`handlers/buttons/copy.ts` + barrel); `MAX_COLLECTION_NAME_LENGTH` / `MAX_COLLECTION_DESCRIPTION_LENGTH` / `sanitizeCollectionName` / `sanitizeCollectionDescription` (`utils/sanitize.ts` — dead since `/collection` left in v5); `SUPPORTED_LOCALES` / `LocaleInfo` / `getLocaleInfo` / `formatLocaleDisplay` (`services/i18n.ts` — `/preferences language` choices are hard-coded in `commands/schemas.ts`); `FONT_FAMILIES` / `getFontWithCjkFallback` / `hasCjkFont` (`services/fonts.ts` — duplicated `@xivdyetools/svg`'s `FONTS`); `safeSendFollowUp` / `deleteOriginalResponse` (`utils/discord-api.ts`); `renderSvgToDataUrl` (`services/svg/renderer.ts`); `isPresetFavorited` (`services/preset-favorites.ts`); `getConfiguredBackend` (`services/rate-limiter.ts`); the `getHarmonyTypeChoices` re-export (`handlers/commands/harmony.ts` + `commands/index.ts`); `searchDyes` / `getAllDyes` / `getCategories` (`services/budget/budget-calculator.ts` — 1-line `dyeService` wrappers); `getQuickPickChoices` (`services/budget/quick-picks.ts`); the `UPDATE_MESSAGE` / `MODAL` `InteractionResponseType` enum members (`types/env.ts`). `resetRateLimiterInstance` and `registryCommandNames` were kept (legitimate test hooks).
- **4 dead factories in `src/test-utils.ts`** (DEAD-005): `createMockExecutionContext`, `createMockDye`, `createMockDyes`, `createMockPreset` — zero non-test consumers; `createMockKV` / `createMockAnalytics` / `createMockEnv` stay (Task 5 territory). `createMockD1` itself is gone — see DEAD-007 below.
- **DEAD-005 consolidation (Task 5, 2026-08-18)**: `src/test-utils.ts`'s `createMockEnv` now composes `createMockKV` / `createMockAnalyticsEngine` from `@xivdyetools/test-utils/cloudflare` instead of two local 20-line reimplementations. Four of the eight per-file local `createMockKV` copies (`handlers/commands/about.test.ts`, `services/bot-i18n.test.ts`, `services/i18n.test.ts`, `services/preferences.test.ts`) were swapped to the same shared mock — none of them assert on the KV mock as a Vitest spy, so the swap is behavior-preserving. The other four (`handlers/commands/stats.test.ts`, `services/analytics.test.ts`, `services/preset-favorites.test.ts`, `services/rate-limiter.test.ts`) keep their local `vi.fn()`-wrapped `createMockKV` — they assert `toHaveBeenCalledWith`/`mockResolvedValueOnce` etc. directly on `.get`/`.put`/`.list`, which requires real Vitest spies; the shared mock's methods are plain functions, not spies, so swapping would break those assertions. `analytics.test.ts` and `rate-limiter.test.ts` also lean on local-only helpers (`_setWithMetadata`, `_clear`) the shared mock doesn't have.
- **`utils/color.ts` and `utils/verify.ts` re-export shims** (DEAD-006): both were pure pass-throughs left over from the 2026-07-30/31 package migrations. The 11 production call sites now import `resolveColorInput` / `dyeService` directly from `@xivdyetools/bot-logic`, and `index.ts` imports `verifyDiscordRequest` / `unauthorizedResponse` / `badRequestResponse` / `timingSafeEqual` directly from `@xivdyetools/auth`; `index.test.ts`'s ~30 `vi.mock('./utils/verify.js', …)` sites now mock `@xivdyetools/auth`, and `contrast.test.ts`'s `resolveColorInput` mock merged into its existing `@xivdyetools/bot-logic` mock. `utils/verify.test.ts` (220 lines) is deleted — it mocked `verifyDiscordRequest` and then tested the mock; the real coverage is `packages/auth/src/discord.test.ts`. Also trimmed: the unused `services/budget/index.ts` barrel lines (`fetchPrices`, `fetchPricesBatched`, `CACHE_TTL_SECONDS`, `getCachedPrice(s)`, `setCachedPrice(s)`, `fetchWithCache`, `QUICK_PICKS`, `UniversalisWorld`, `UniversalisDataCenter`), `handlers/buttons/index.ts`'s unused `handlePreviewImageButton` / `isPreviewImageButton` re-export line (both are live via direct import + routed at `index.ts`), `services/bot-i18n.ts`'s unused `LocaleCode` re-export, and `types/preset.ts`'s unused `PresetStatus` / `PresetSortOption` re-exports (12 other names in that block are still consumed).
- **`index.ts`'s local `DiscordInteraction` duplicate** (DEAD-009, ~65 lines): replaced with the exported `DiscordInteraction` from `types/env.ts` (which exists specifically to end this duplication). Reconciled the two field differences: added `data.component_type` and `data.options[].focused` to the shared type (both were on the local copy but missing from the exported one); dropped the local copy's unused `data.values` field (nothing reads it). `handlers/buttons/index.ts` and `handlers/buttons/preview-image.ts`'s own local `ButtonInteraction` shapes had `member.user.username` / `user.username` loosened from required to optional to stay structurally assignable from the now-optional-everywhere `DiscordInteraction` — full unification of the three `ButtonInteraction` shapes is still a follow-up.
- **Stale "legacy" comments and one unreachable branch** (DEAD-010): the "Legacy commands (deprecated in v4 …)" comments in `handlers/commands/index.ts` and `index.ts` — the handlers they described (accessibility, contrast, manual, changelog, comparison, preset, stats, budget) are all live 5.0 commands, not legacy; the actually-deprecated match/match-image handlers were deleted in cfb5f85. Also removed `index.ts`'s unreachable `ENVIRONMENT === 'development'` branch in the global error handler — this Worker has no `ENVIRONMENT` var in `wrangler.toml` (see DEAD-007), so `isDev` was always `false`.
- **Fixed a defect surfaced by the DEAD-010 audit**: `/stats health` tested `env.UNIVERSALIS_PROXY_URL` (never set in `wrangler.toml`) instead of the `UNIVERSALIS_PROXY` service binding, so it always reported Universalis "Not configured" in production. `handlers/commands/stats.ts` now calls the same `isUniversalisEnabled()` used by `services/budget/universalis-client.ts`.
- Added a comment (not a deletion — the sweep is a product decision) to `scripts/cleanup-v4-kv.ts` noting it has no cleanup step for the legacy `budget:world:v1:*` world/datacenter preference, which `services/preferences.ts`'s `migrateLegacyPreferences` still reads on first access.
- **DEAD-024 (adopt)**: `types/preferences.ts`'s `CLANS_BY_RACE` now derives its race/clan set from `@xivdyetools/types`' `RACE_SUBRACES` (zero importers at audit time) instead of hand-rolling its own copy of the game-data fact; the `/preferences clan` display order and label strings (`'Au Ra'`, `'Seeker of the Sun'`, etc.) are preserved verbatim through a small local display-name/order adapter. New `types/preferences.test.ts` asserts the derived table stays in lockstep with `RACE_SUBRACES` and that the pre-adoption order/labels are unchanged.
- **Dead D1 `DB` binding in both wrangler envs, dead `Env` fields, stale vitest excludes/mocks, unused `@/*` alias** (DEAD-007): the `[[d1_databases]]` block is deleted from both the top-level (beta) and `[env.production]` `wrangler.toml` environments, along with the comment claiming it was "shared with production on purpose, so /preset renders real data" — nothing has read `env.DB` since presets moved behind the `PRESETS_API` service binding. `Env.DB`, `Env.IMAGES` and `Env.ASSETS` (no R2 binding ever existed) are gone from `types/env.ts`; `utils/env-validation.ts` no longer requires the dead `DB` binding (+ its test case); `src/test-utils.ts` drops `createMockD1` and the `DB` field from `createMockEnv` (all callers updated). `vitest.config.ts` coverage excludes no longer list four paths that don't exist (`src/locales/**`, `services/svg/dye-info-card.ts`, `services/svg/random-dyes-grid.ts`, `services/svg/budget-comparison.ts`); its `include` glob now excludes `*.integration.test.ts` so `test:all` no longer runs `budget-pipeline.integration.test.ts` twice (`vitest.integration.config.ts` still owns it). The unused `@/*` → `./src/*` alias is gone from `tsconfig.json`, `vitest.config.ts` and `vitest.integration.config.ts` (zero imports used it). Three inert `vi.mock` calls targeting modules deleted by earlier 5.0/audit work are gone: `dye.test.ts`'s mocks of `services/svg/dye-info-card.js` and `random-dyes-grid.js`, and `preset.test.ts`'s mock of `services/svg/preset-swatch.js`. **Wave 1 complete.**
- **Wave 3a (Task 7, bot-logic tightening — DEAD-012/013)**: `handlers/commands/gradient.ts`'s inline match-quality ladder (distinct thresholds from core's) is replaced by a call to `classifyMatchDistance` from `@xivdyetools/types`, mapped onto the same live `quality.*` locale keys. `handlers/commands/mixer-v4.ts` no longer resolves or passes a `count` (`@xivdyetools/bot-logic`'s `MixerInput.count` / `MixerResult.matches`/`blendedHex`/`inputDyes` are gone — the extra nearest-dye searches they drove were pure waste per `/mixer` call); `commands/schemas.ts`'s `/mixer` command drops its now-inert `count` option (re-registration required). The general `/preferences set count` preference (`resolveCount`, `PREFERENCE_DEFAULTS.count`) is unchanged and now has no production reader — flagged as a follow-up, not removed here.
- **Wave 3b (Task 8, svg API tightening — DEAD-014 adopt `CATEGORY_DISPLAY`)**: `types/preset.ts`'s local `CATEGORY_DISPLAY` copy (byte-identical to `@xivdyetools/svg`'s) is deleted; `handlers/commands/preset.ts` now imports it from `@xivdyetools/svg` alongside `generatePresetSwatch`. `STATUS_DISPLAY` and `PresetAPIError` are unaffected.
- **Wave 3f (Task 12, DEAD-035 stale-default fix)**: `handlers/commands/extractor.ts`'s palette-deduplication path called `@xivdyetools/core`'s `dyeService.findDyesWithinDistance` without a `matchingMethod`, silently searching the alternative-dye neighborhood in plain RGB distance while the primary palette match used the user's chosen method. Now passes `matchingMethod` explicitly. (This is the same audit wave that removed `@xivdyetools/core`'s legacy positional/array/number call shapes and ~40 uncalled class methods — see that package's CHANGELOG.)
- **Wave 4a (Task 13, DEAD-037)**: new `types/preferences.test.ts` coverage asserts `MATCHING_METHODS`' `value` column equals core's `MATCHING_METHODS` tuple exactly (same values, same order) and carries no extra/missing entries — this app's list additionally carries the `/preferences` display `name`/`description` columns core has no reason to know about, so the two stay separate lists proven not to drift rather than merging into one shared table.

### Deploy window (release day)

1. Merging to `main` runs `.github/workflows/deploy-discord-worker.yml`: `wrangler deploy --env production` **and then `register-commands` globally** — the schema reshape above ships automatically; do not run it by hand first.
2. Deploy `xivdyetools-image-worker` **before** this Worker (the `IMAGE_WORKER` binding must resolve) and confirm `xivdyetools-api-worker` serves the absorbed `/api/v2/*` Universalis routes (`UNIVERSALIS_PROXY`).
3. **User-run:** `npm run upload-emojis` with **production** credentials (`DISCORD_CLIENT_ID=1447108133020369048`) — production's slot is on `legacy-icons`, so this deletes and re-uploads all 125 emoji as the 5.0 chips; deferred by decision until the audit sprints finished (they have). Run it only after the deploy that ships the stainID-keyed mapping.
4. **User-run:** `scripts/cleanup-v4-kv.ts` (list → review → delete) for the orphaned favorites/collections/i18n keys.
5. Beta bot (optional): Discord portal interactions URL, `DISCORD_TOKEN` / `DISCORD_PUBLIC_KEY` secrets on the dev worker, `BETA_DISCORD_TOKEN` / `BETA_DISCORD_GUILD_ID` repo secrets — see the beta runbook.
6. Presets D1 migrations (0007 community drop, stainID rewrite) are presets-api's, but `/preset` shows nothing sensible until they have run.

### Known issues (not fixed in this release — deferred to a 5.1 discord-worker release, decision 2026-08-16)

- **Resolved 2026-08-29 — see Unreleased.** `/preset submit` and `/preset edit` used to send `dye.id` (the legacy itemID) and validate 2–5 dyes, while presets-api 5.0 accepts **stainIDs (1–254) and 3–6 dyes** and rejects legacy IDs loudly ("looks like a legacy item ID"). Bot-side preset submission/editing therefore fails against the migrated API until the handler is moved to `dye.stainID` — tracked as the open "presets stainID P1" item; browsing/voting/favorites are unaffected.

## [4.7.0] - 2026-07-19

2026-07-18 audit remediation (Sprint 5) — bot reliability & bundle headroom.

### Fixed

- **BUG-009 (HIGH)**: moderation approve/reject buttons finally work — Discord routes component clicks to the application that owns the message, so embeds posted with the main bot's token could never reach moderation-worker's handlers. All three moderation-embed paths now go through one shared sanitized builder (`preset-notifications.ts`); when the new `MODERATION_BOT_TOKEN` secret is set, embeds post via the moderation application (buttons work); when unset, buttons are omitted with a `/preset moderate` hint instead of dead UI.
- **BUG-035**: throw-safe, outcome-checked Discord API wrappers (`safeEditOriginalResponse` / `safeSendFollowUp`) at every deferred call site — silent 4xx failures no longer strand users on an eternal "Bot is thinking…" with no log trail.
- **BUG-033**: Universalis aggregated responses use the world → DC → region scope cascade, so world-scoped `/budget` queries no longer report datacenter-minimum prices as the user's world price.
- **BUG-034**: `/preset` exact-name lookup fetches a full page (limit 25) so the exact match is actually reachable.
- **BUG-037**: `/stats` unique-user count follows KV list cursors (no 1,000-user cap).
- **BUG-072/074**: sanitization applied unconditionally in moderation embeds; webhook Discord-send failures return 502 so presets-api's retry/dead-letter engages; changelog fetch has a 10 s timeout; shaped `app.onError`.
- **BUG-073**: MODERATOR_IDS parsed via the shared `@xivdyetools/bot-logic` grammar (whitespace/comma + snowflake validation).
- **BUG-075**: component-context TTL capped at Discord's 15-minute interaction-token lifetime.

### Changed

- **OPT-006**: `/budget` serves stale-if-error prices (≤15 min old, flagged `pricesStale`) instead of failing during Universalis outages.
- **OPT-007**: preset favorites store denormalized `{id, name}` entries (v2 schema, lazy migration) — favorites autocomplete dropped from up to 50 service-binding subrequests per keystroke to zero; new fail-soft 60/min autocomplete rate limit.
- **OPT-008**: analytics no-op verification read deleted (3 fewer KV reads per command).
- **OPT-009**: ~21 MiB of unused full-size CJK source fonts moved out of wrangler's bundling reach (`fonts-src/`).
- **OPT-026**: `/budget` reads user preferences once per interaction via `createUserTranslatorWithPrefs`.
- **BUG-036** documented as a known limitation (single-blob KV read-modify-write race; durable fix needs a data migration).

## [4.6.1] - 2026-06-09

### Removed

Dead-code cleanup (DEAD-113 through DEAD-120) — removed unused exports with zero consumers, trimming roughly 1,300 lines from the module surface:

- **`src/utils/error-response.ts`**: deleted the entire file and its 344-line test suite. This was an unused "Error UX Standard V4" module — `ErrorCategory`, `ErrorCode`, `ErrorResponseOptions`, `createErrorEmbed`, `createErrorResponse`, `validationError`, `notFoundError`, `rateLimitError`, `externalError`, `internalError`, `permissionError`, `invalidHexError`, `invalidDyeError`, `invalidCountError`, `collectionNotFoundError`, `collectionLimitError`, `dyeAlreadyInCollectionError`, `presetNotFoundError`, `universalisError`, `renderError`, `adminOnlyError`, `guildOnlyError` — none had any callers; live handlers build error responses inline via `utils/response.ts`.
- **`src/utils/response.ts`**: removed unused `embedResponse()` and `autocompleteResponse()` builders.
- **`src/utils/verify.ts`**: removed the `VerificationResult` backwards-compatibility alias for `@xivdyetools/auth`'s `DiscordVerificationResult` — no remaining call sites referenced the old name.
- **`src/services/budget/price-cache.ts`** (+ re-export in `src/services/budget/index.ts`): removed `getCachedPriceWithStale()` and `invalidateCachedPrice()`, plus the now-unused `STALE_THRESHOLD_MS` constant — the stale-while-revalidate fallback was never wired into `/budget`'s call sites.
- **`src/services/component-context.ts`**: removed `deleteContext()` and `isAuthorized()` — context entries expire via Cache API TTL, and authorization is checked inline in button/modal handlers.
- **`src/services/emoji.ts`**: removed `getDyeEmojiOrFallback()`, `hasDyeEmoji()`, and `getEmojiCount()` — only `getDyeEmoji()` is used by SVG renderers.
- **`src/types/budget.ts`**: removed `SORT_DISPLAY` and `getDistanceQuality()` — superseded by the SVG budget-comparison card's own labeling.
- **`src/types/image.ts`**: removed `DiscordAttachment` and `ExtractedPaletteEntry` interfaces and the now-unused `Dye`/`RGB` type imports from `@xivdyetools/types` — extraction flows through `@xivdyetools/core`'s shared types instead.
- **`src/types/preferences.ts`**: removed `getRaceForClan()` — clan validation only needs `normalizeClan()`.
- **`src/types/preset.ts`**: removed the re-export of `PresetPreviousValues` from `@xivdyetools/types` — unused outside `presets-api`.
- **`src/test-utils.integration.ts`**: removed `createFullMockEnv()` and `assertDiscordJsonResponse()` — integration tests construct envs and assertions directly.

### Added

- **`src/services/preset-favorites.test.ts`** (22 tests, new file): full coverage for the `/preset favorite` KV-backed service introduced in 4.6.0 — `getPresetFavorites`, `addPresetFavorite`, `removePresetFavorite`, `isPresetFavorited`, including the `alreadyExists` / `limitReached` / `notFound` / `error` result branches and malformed-JSON / KV-failure recovery paths (with and without an injected logger).

### Fixed

- **Coverage threshold enforcement (Vitest 4)**: `vitest.config.ts`'s `coverage.thresholds` used the Vitest 1/2-era `{ global: { statements, branches, functions, lines } }` shape, which Vitest 4 silently ignores — `test:coverage` exited 0 even after statements coverage drifted to 84.89%, just under the documented 85% floor. Flattened to `coverage.thresholds.{statements,branches,functions,lines}` (the shape Vitest 4 actually reads) and closed the gap with the new `preset-favorites.test.ts` above. Coverage is now **86.39% statements / 76.73% branches / 88.69% functions / 86.66% lines**, all above the 85/75/85/85 thresholds.

---

## [4.6.0] - 2026-05-12

### Added — Web-app feature parity (2026-05-08)

This release closes the option-level gap between `/discord-worker` and the `web-app`. Where the web app exposed configurability that the bot didn't, the bot now mirrors it (within Discord's slash-command UX). Web-only UI affordances (live eyedropper, drag-drop, color-wheel widget, theme picker, share URLs) remain out of scope as they don't translate to slash commands.

- **`/harmony` — companion expansion + algorithm controls**: Added `companions` (1–3, default 1), `matching` (6 algorithm choices, including `oklch-weighted`), `strict_matching` (BOOLEAN), and `prevent_duplicates` (BOOLEAN). Companion expansion runs N closest-match lookups per harmony hue; `prevent_duplicates` dedupes globally across all output slots; `strict_matching` tightens the ΔE tolerance via `algorithm: 'deltaE', deltaEFormula: 'cie2000'`.
- **`/extractor color` and `/extractor image` — matching/dedupe/vibrancy**: Both subcommands gain `matching` (6 algorithm choices) and `prevent_duplicates` (BOOLEAN). The `image` subcommand additionally gains `vibrancy_boost` (BOOLEAN) and bumps `colors` from 1–5 to **3–10** (matching the web `ExtractorConfig`).
- **`/gradient` — wider step range + 4 new interpolation modes + 6th matching algorithm**: `steps` extended from 2–10 to **2–12** (web cap is 12). `color_space` now supports the 4 mixer-style modes in addition to the 5 hue-based ones — total 9 choices (`hsv|oklch|lab|lch|rgb|oklab|ryb|hsl|spectral`). `oklab|ryb|hsl|spectral` interpolation evaluates `blendColors()` from `@xivdyetools/color-blending` at N evenly-spaced ratios. `matching` adds `oklch-weighted` for parity with `/preferences set matching`.
- **`/mixer` — matching algorithm**: Added `matching` STRING option (6 choices) — the bot used a hardcoded match before; users can now pin a matcher per call.
- **`/accessibility` — 6 outfit slots + 5 vision modes**: Added `dye5` and `dye6` STRING options to mirror the web's 6-slot outfit comparison. Added `normal` and `achromatopsia` to the `vision` choice list (all 5 web vision modes now exposed). The contrast-matrix renderer in `@xivdyetools/svg` was updated to accept up to 6 dyes (was 4).
- **`/swatch color` and `/swatch grid` — OKLCH-Weighted matcher**: Added `oklch-weighted` choice to both subcommands' `matching` lists.
- **`/budget find` — explicit result count**: Added `max_results` INTEGER (1–20) — previously hardcoded to 5. Mirrors the web `BudgetConfig.maxResults`.
- **`/preset favorite` — preset favoriting (NEW subcommand group)**: Mirrors the web's preset-favorites system. Three subcommands: `add` (preset_name STRING, autocomplete from approved presets), `remove` (autocomplete from user's currently-favorited presets), `list` (renders the user's favorited presets in a compact embed). Storage: KV key `xivdye:preset_favorites:v1:{userId}` → JSON `string[]` of preset IDs. Cap: 50 favorites/user. Distinct from the existing dye-favorites namespace (`xivdye:favorites:v1:`) — no key collision.
- **`/preferences set` — display-option toggles**: Added 6 BOOLEAN options — `show_hex`, `show_rgb`, `show_hsv`, `show_lab`, `show_deltae`, `show_acquisition` — matching the web's `DisplayOptionsConfig`. The `/preferences reset` choice list also grew by 6 corresponding entries (final total: 15 choices, well under Discord's 25-choice limit). All 6 new flags default to `true`. Honored by the `/dye info` SVG card today; other renderers (palette grid, comparison grid, harmony wheel, gradient bar) read the same `DisplayOptions` shape and can be wired in a follow-up.

### Changed

- `@xivdyetools/bot-logic@1.2.0` → bumped to support 4 additional gradient interpolation modes, harmony-companion expansion, accessibility 6-dye support + achromatopsia, and `MixerInput.matchingMethod`.
- `@xivdyetools/svg@1.1.2` → `VisionType` widened to include `achromatopsia` (Brettel matrix already lived in `@xivdyetools/core`); `ContrastMatrixOptions.dyes` cap raised from 4 to 6; `dye-info-card.ts` now accepts an optional `displayOptions` flag set and conditionally emits HEX/RGB/HSV/LAB rows; new exported type `DisplayOptions` and constant `DEFAULT_DISPLAY_OPTIONS`.
- `@xivdyetools/bot-i18n@1.2.0` → 6 new locale keys per language (`preferences.keys.show*` and `preferences.descriptions.show*`) for the display-option labels in en/ja/de/fr/ko/zh.
- `getPresetFavorites` autocomplete walks 3 levels of option nesting (was 2) — required for `SUB_COMMAND_GROUP > SUB_COMMAND > option` introduced by `/preset favorite`.

### Deployment requirement

`pnpm --filter xivdyetools-discord-worker run register-commands` **must** be re-run after deploy so Discord's slash-command schema picks up the new options, choices, and the `/preset favorite` subcommand group. Existing `/preferences set` and `/preferences reset` invocations using the old key set continue to work — the additions are additive.

---

## [4.5.0] - 2026-04-29

### Removed

- **`/preferences set allied_society` slash-command option** + the corresponding `excludeAlliedSocietyDyes` mapping row in `preferences.ts`'s `FILTER_OPTIONS` table. Patch 7.5 dye consolidation collapsed the Allied Society vendor categories out of the dye database; the option was a no-op against current data. **Deployment requirement:** `pnpm --filter xivdyetools-discord-worker run register-commands` must be re-run after deploy so the Discord slash-command schema drops the `allied_society` choice. Existing user preferences referencing the removed key are silently ignored. Co-removed with `@xivdyetools/types@1.14.0` and `@xivdyetools/core@2.6.0`.

### Added

- **ARCH-002 consolidation fan-out integration test** (2026-04-28 audit): New `src/services/budget/consolidation-fanout.test.ts` (3 cases) closes the gap between unit-level coverage of `getMarketItemID` (in `@xivdyetools/core`) and the live budget pipeline:
  - With consolidation **active** (live state), three real Type-A consolidated dyes from `dyeDatabase` deduplicate to a single market query for itemID 52254 (proxy `vi.fn` mock asserts `toHaveBeenCalledTimes(1)`); the returned price fans back out so each original itemID resolves via `getMarketItemID` to the same `DyePriceData`.
  - With consolidation **inactive** (pre-patch state via `CONSOLIDATED_IDS.A/B/C = null` in a beforeEach/restore), the same three dyes produce three distinct market queries and each gets its own price.
  - Pinned regression for the 2026-02-05 Bug 3: the `itemID > 0` filter must strip Facewear synthetic-negative IDs before they reach the upstream proxy regex `^[\d,]+$`.

### Fixed

- **i18n FONT_SUBSET_AUDIT (HIGH)** (2026-04-28 audit): `scripts/subset-cjk-fonts.py` had two stale path resolutions left over from the monorepo restructure — `CORE_LOCALES_DIR` resolved to a non-existent `apps/xivdyetools-core/...` and `BOT_LOCALES_DIR` to `apps/discord-worker/src/locales/`, but bot UI strings now live in `packages/bot-i18n/src/locales/`. Both `if (os.path.exists(path))` silent skips made the script "succeed" while emitting subsets containing only ASCII; on the next re-run after CSV updates this would have produced tofu glyphs for all dye names. Both paths were corrected to the new package layout, and both silent skips were converted into `FileNotFoundError` so future restructures fail loudly.
- Stale doc comments in `src/services/fonts.ts` claiming subset sizes of "~222 KiB / ~155 KiB" replaced with the actual post-rerun sizes (~474 KiB SC / ~801 KiB KR) plus a pointer to `scripts/subset-cjk-fonts.py`.

### Changed

- Refreshed `src/fonts/NotoSansSC-Subset.ttf` (484 KiB, 1,179 glyphs) and `src/fonts/NotoSansKR-Subset.ttf` (820 KiB, 1,400 glyphs) from the corrected subsetter run covering all current core dye-name and bot-i18n locale strings.

---

## [4.4.0] - 2026-04-07

### Security

- **BUG-001**: Re-enabled strict TypeScript checks (`noUnusedLocals`, `noUnusedParameters`, `noImplicitReturns`); cleaned up ~80 unused variables, imports, and implicit return warnings

### Changed

- Migrated request-ID and logger middleware to `@xivdyetools/worker-middleware` shared package; deleted local `src/middleware/request-id.ts` and `src/middleware/logger.ts`
- **ARCH-001**: Removed `nodejs_compat` compatibility flag from `wrangler.toml` — worker uses only Web APIs

---

## [4.3.0] - 2026-04-03

### Added

- `/preferences filters set` subcommand — set dye type filter preferences (9 boolean toggles)
- `/preferences filters show` subcommand — display current filter settings
- `/preferences filters reset` subcommand — reset all filters to defaults
- `dyeFilters` field on `UserPreferences` interface
- All 4 command handlers (match, harmony, gradient, mixer) now pass user filter preferences to bot-logic

---

## [4.2.1] - 2026-03-18

### Fixed

- **ARCH-001**: Deploy workflow now triggers on changes to `bot-i18n`, `bot-logic`, `color-blending`, and `svg` packages (previously only tracked core, types, logger, auth, rate-limiter, crypto)

---

## [4.2.0] - 2026-03-14

### Changed

- Budget calculator uses `getMarketItemID()` from `@xivdyetools/core` for market board price lookups with deduplication (105 → ~20 API calls post-consolidation)
- Updated mock dye objects in test suites for new `consolidationType` and `isIshgardian` fields

---

## [4.1.2] - 2026-03-09

### Changed

- Updated `hono` from 4.12.3 to 4.12.5 (security: SSE injection, cookie injection, middleware bypass fixes)
- Updated `@cloudflare/workers-types` from 4.20260305.0 to 4.20260307.1
- Updated `wrangler` from 4.69.0 to 4.71.0
- Updated `@types/node` from 25.3.3 to 25.3.5

## [4.1.1] - 2026-03-01

### Changed

- **Budget quick picks**: Replace Metallic Silver, Metallic Gold, and Pastel Pink with all 16 Cosmic Exploration dyes and 4 Cosmic Fortunes dyes (22 total quick picks)
- Migrate type imports (`Dye`, `RGB`, `CharacterColorMatch`) across 8 files from `@xivdyetools/core` to `@xivdyetools/types` (DEAD-047 Phase 2)

### Removed

- Remove dead `export * from '@xivdyetools/svg'` re-export from `services/svg/index.ts` — no discord-worker file imports via this path (DEAD-082)
- **Dead code cleanup — Wave 5** (DEAD-020 through DEAD-023 from 2026-02-28 audit)
  - 6 dead service/util files never imported in production: `pagination.ts`, `progress.ts`, `image-cache.ts`, `color-blending.ts`, `user-preferences.ts`, `css-colors.ts` — plus their test files (DEAD-020)
  - 6 orphaned locale JSON files in `src/locales/` — duplicates of `@xivdyetools/bot-i18n` package data (DEAD-021)
  - Legacy `handleMixerCommand` handler replaced by `handleGradientCommand` in v4 — removed `mixer.ts`, `mixer.test.ts`, barrel re-export, and test mocks (DEAD-022)
  - Unused `discord-interactions` devDependency — signature verification uses native Web Crypto API (DEAD-023)
- **Dead code cleanup — Wave 6** (DEAD-024 through DEAD-031 from 2026-02-28 audit)
  - `InteractionContext` class, deadline helpers, and `DeadlineResult` interface — speculative DISCORD-PERF-001 code never integrated into handlers (DEAD-024)
  - 4 unused component builders in `component-context.ts`: `buildBlendingModeSelect`, `buildMatchingMethodSelect`, `buildMarketToggleButton`, `buildRefreshButton` + `SelectMenuOption` interface (DEAD-025)
  - Un-exported `sanitizeDisplayText` (internal-only), removed `sanitizeErrorMessage` and `ERROR_CODE_DESCRIPTIONS` (DEAD-026)
  - Legacy KV preference functions `setUserLanguagePreference` and `clearUserLanguagePreference` from `i18n.ts` — replaced by unified preferences system; `getUserLanguagePreference` kept as internal-only (DEAD-029)
  - 3 unused re-exports (`translate`, `getAvailableLocales`, `isLocaleSupported`) and `LocaleData` type from `bot-i18n.ts` (DEAD-035)
  - Prefixed 4 unused handler `ctx` params with `_` for interface conformance (DEAD-027 partial)
  - DEAD-030 (`test-utils.integration.ts`) skipped — still imported by budget-pipeline integration tests

## [4.1.0] - 2026-02-27

### Added

- **Prevent Duplicate Results**: `/extractor image` now deduplicates dyes across palette slots — when a monochromatic image causes multiple extracted colors to match the same dye, later slots are reassigned to the next-best unique alternative via `findDyesWithinDistance()`. Always on (no toggle needed with max 5 slots and 136 dyes)

### Fixed

- **ESLint v10 compatibility**: Fix lint errors for new `eslint:recommended` rules
  - `prefer-const`: Convert `uniqueUsersToday` to const in `analytics.ts`
  - `preserve-caught-error`: Add `{ cause: error }` to re-thrown errors in `photon.ts`, `validators.ts`, and `renderer.ts` (2 locations)

## [4.0.2] - 2026-02-21

### Fixed

- Fix `targetDye.hex` reference bug in budget handler
- Fix `stats.test.ts` mock to reject with raw string instead of Error object

### Changed

- Fix 85+ lint errors (unused imports, unsafe type assertions, no-floating-promises, require-await, no-case-declarations)

## [4.0.1] - 2026-02-09

### Fixed

- **BUG-001**: Fixed LocalizationService singleton race condition under concurrent requests
  - Replaced global singleton mutation with per-locale instance cache (`Map<LocaleCode, LocalizationService>`)
  - `getLocalizedDyeName()` and `getLocalizedCategory()` now accept explicit `locale` parameter
  - Updated all 16 command handlers to pass locale explicitly, eliminating shared mutable state
- **BUG-002**: Fixed budget "no world set" displaying a broken image embed
  - JSON responses cannot carry file attachments; replaced with text-only ephemeral response
- **BUG-003**: Fixed `renameCollection()` missing input sanitization
  - Added `sanitizeCollectionName()` call to match `createCollection()` behavior
  - Prevents control characters, Zalgo text, and invisible Unicode in renamed collections
- **BUG-004**: Added timeouts to `sendFollowUp()` and `editOriginalResponse()` Discord API calls
  - 5-second timeout (`AbortSignal.timeout`) for JSON webhook requests
  - 10-second timeout for multipart/file upload requests (larger payloads need more time)
  - Deadline-aware wrappers (`sendFollowUpWithDeadline`, `editOriginalResponseWithDeadline`) skip calls when Discord's 3-second interaction deadline is exceeded
- **BUG-005**: Fixed GitHub webhook reading entire body before checking payload size
  - Added `Content-Length` header pre-check before `c.req.text()` to reject oversized payloads without buffering
  - Retains post-read body length check as defense-in-depth (in case header is missing or spoofed)
- **BUG-007**: Fixed unique user tracking race condition and unbounded KV value growth
  - Replaced single comma-separated string (`stats:users:{date}`) with individual KV keys (`usertrack:{date}:{userId}`)
  - Eliminates read-modify-write race condition (concurrent requests could lose user IDs)
  - Each key is a fixed 1-byte value with TTL auto-expiry instead of an ever-growing string
  - Read-first optimization conserves KV write quota (100k reads/day free vs 1k writes/day)

### Changed

- **REFACTOR-001**: Consolidated duplicate `resolveDyeInput()` from `favorites.ts` and `collection.ts` into `utils/color.ts`
  - Fixes subtle Facewear fallback bug: previously returned a Facewear dye when all search results were Facewear, now correctly returns `null`
  - Both deprecated handlers import from the single shared implementation
- **REFACTOR-002**: Consolidated 9 duplicate `DyeService` instantiations into single shared singleton
  - `utils/color.ts` exports the canonical `dyeService` instance; all other files now import it
  - Eliminates 8 redundant `new DyeService(dyeDatabase)` calls across `index.ts`, `dye.ts`, `favorites.ts`, `collection.ts`, `match-image.ts`, `preset.ts`, `swatch.ts`, and `budget-calculator.ts`
- **REFACTOR-004**: Localized all preferences command strings across 6 languages
  - Preference key labels, display values, validation messages, and subcommand responses use `t.t('preferences.*')` i18n keys
  - ~30 locale keys added to en, ja, de, fr, ko, zh locale files

### Performance

- **OPT-001**: Added 1-hour in-memory cache for world/datacenter autocomplete data
  - `getWorldAutocomplete()` and `validateWorld()` now use cached results
  - Eliminates redundant HTTP requests on every Discord autocomplete keystroke
- **OPT-002**: Pre-filter dyes by color distance before fetching market prices in `/budget find`
  - Calculates color distance (CPU-only) for all 136 tradeable dyes, then fetches prices only for candidates within `maxDistance`
  - Reduces Universalis API calls by 70–85% on cold cache (typically 15–40 candidates instead of 136)
- **OPT-004**: Removed unnecessary SVG→PNG generation in budget "no world set" path
  - The rendered image was never attached to the response (wasted ~50-100ms CPU per invocation)

### Dependencies

- Bumped `@cloudflare/workers-types` to 4.20260207.0
- Bumped `hono` to 4.11.9
- Bumped `@types/node` to 25.2.2

---

## [4.0.0] - 2026-02-05

### Added

#### V4 Infrastructure (Phase 1)
- **Unified Preferences System**: Centralized user settings management with KV storage and migration from legacy keys (`i18n:user:*`, `budget:world:v1:*`)
  - 8 configurable preferences: language, blending, matching, count, clan, gender, world, market
- **Image Caching Service**: Cloudflare Cache API wrapper for SVG→PNG render results with TTL strategy (24h standard, 2h with market data)
- **Error UX Standard**: 6 error categories (validation, notFound, rateLimit, external, internal, permission) with consistent styling and error codes
- **Component Context Storage**: KV-backed context storage for Discord message components with short hash keys and TTL
- **Pagination System**: Button-based navigation for large result sets with 5-button (full) and 3-button (compact) layouts
- **Progress Feedback Service**: Status updates for long-running operations via deferred Discord responses

#### New Commands (Phases 2-3)
- `/extractor` - Merges `/match` and `/match_image` into one command
  - `color` subcommand: find closest dye(s) to a hex color or dye name
  - `image` subcommand: extract colors from image and match to dyes
- `/gradient` - Renamed from `/mixer`, generates color gradients between two colors with dye matches
  - Added color space interpolation: HSV (default), OKLCH, LAB, LCH, RGB
  - Added matching algorithm selection: OKLAB, CIEDE2000, CIE76, HyAB, RGB
- `/preferences` - Unified settings management (show/set/reset) for all 8 user preferences
  - Enhanced `set` subcommand to accept multiple options in a single invocation
- `/mixer` (NEW) - Dye blending with 6 color algorithms: RGB, LAB, OKLAB, RYB, HSL, Spectral (Kubelka-Munk)
- `/swatch` - Character color matching for skin, hair, eyes, highlights, lips, tattoos, facepaint across all 16 FFXIV clans
- `/stats` - Expanded from single embed to 5 subcommands: summary (public), overview, commands, preferences, health (admin)

#### Command Enhancements (Phase 5)
- `/comparison`: Added LAB color values (perceptual color space) with increased section height
- `/dye info`: New visual result card showing large color swatch, dye name, category, HEX/RGB/HSV/LAB values, and internal IDs
- `/dye random`: New visual infographic grid with 5-dye card layout, 3-column grid with centered last row
- `/harmony`: Added `color_space` parameter for hue rotation (HSV, OKLCH, LCH, HSL)

#### CJK Font Rendering
- Bundled subsetted Noto Sans SC (Chinese/Japanese, ~222 KiB) and Noto Sans KR (Korean, ~155 KiB) for proper glyph rendering
- Updated 7 SVG templates with CJK font fallback chains
- Added `scripts/subset-cjk-fonts.py` for re-subsetting when locales change

#### Changelog Announcement System (Phase 7)
- GitHub webhook endpoint listening for pushes to main branch
- Detects CHANGELOG-laymans.md changes, parses latest version entry
- Posts rich Discord embed to announcement channel
- New files: `github.ts` types, `github-verify.ts`, `changelog-parser.ts`, `announcements.ts`

#### CI/CD
- GitHub Actions workflow for automated Cloudflare deployment with CJK font support

### Changed

#### Localization (Phase 6)
- Added locale sections for all v4 commands (swatch, preferences, stats, gradient, extractor, mixer blending modes, pagination, components, matching methods) across all 6 languages
- Localized `/about` command categories and descriptions
- Localized `/mixer` and `/swatch` commands with full i18n support
- Migrated `extractor.ts` from `match.*` to `extractor.*` locale keys
- Migrated `gradient.ts` from `mixer.*` to `gradient.*` locale keys
- Added multilingual support for webhook notifications and admin message formatting

#### Command Deprecations (Phase 4)
- `/language` → Soft deprecated, delegates to `/preferences set language` with yellow deprecation notice
- `/favorites` → Soft deprecated, points to `/preset` with deprecation warnings
- `/collection` → Soft deprecated, points to `/preset` with deprecation warnings
- Command registration updated with `[DEPRECATED]` prefixes

#### Command Registration (Phase 8)
- Removed deprecated commands from registration: `/match`, `/match_image`, `/favorites`, `/collection`
- Final command set: 15 commands (about, harmony, dye, extractor, gradient, mixer, accessibility, manual, stats, preferences, swatch, comparison, language, preset, budget)

#### Dependencies
- Bumped `@xivdyetools/core` to ^1.16.0 (color space support, Korean/Chinese dye names)
- Bumped `@xivdyetools/auth` to ^1.0.2 (timing-safe JWT and HMAC verification)
- Bumped `@xivdyetools/logger` to ^1.1.2 (expanded secret redaction, recursive nested redaction)
- Bumped `@xivdyetools/rate-limiter` to ^1.3.0 (IP spoofing mitigation, IPv6 normalization, KV key safety)
- Bumped `@cloudflare/workers-types` to 4.20260131.0
- Bumped `hono` to 4.11.7
- Bumped `wrangler` to 4.61.1

### Security

#### Dependency Security Audit (2026-02-06)
- **FINDING-001** (auth): JWT signature verification now uses `crypto.subtle.verify()` for timing-safe comparison
- **FINDING-002** (auth): HMAC base64url verification upgraded to timing-safe `crypto.subtle.verify()`
- **FINDING-003** (rate-limiter): `getClientIp()` now supports `trustXForwardedFor` option to disable spoofable header fallback
- **FINDING-005** (logger): Added 6 new secret redaction patterns (`client_secret`, `private_key`, `signing_key`, `webhook_secret`, `auth_token`, `credentials`)
- **FINDING-006** (rate-limiter): IP addresses normalized to lowercase, preventing IPv6 case mismatches in rate-limit keys
- **FINDING-007** (rate-limiter): KV key delimiter changed to avoid ambiguity with IPv6 colons
- **FINDING-008** (logger): Context field redaction now recurses into nested objects (up to 3 levels)
- Full audit report: `xivdyetools-docs/audits/2026-02-06/SECURITY_AUDIT_REPORT.md`

### Fixed

- `/extractor image` quality badges (EXCELLENT, GOOD, FAIR) now vertically centered in each palette row instead of aligned to bottom text baseline
- `/swatch` grid command registration now advertises 1-based row/col ranges matching handler validation
- `/budget` command failures resolved:
  - Use `fetchPricesBatched` for >100 dyes on cold cache
  - Rewrite Universalis aggregated API response parsing to match actual array-based format
  - Filter Facewear dyes with synthetic negative itemIDs (`itemID > 0`)
  - Migrate from legacy user-preferences to unified preferences system
  - Added full i18n support with CJK font fallbacks for SVG graphic

### Performance

- Migrated component context storage from KV to Cache API (eliminates ~1 KV write per interactive command)
- Migrated price cache from KV to Cache API (eliminates ~136 KV writes per `/budget` command)
- Migrated rate limiting from KV to Upstash Redis (atomic operations, eliminates race conditions from DISCORD-BUG-001)
  - Upstash preferred when configured, automatic fallback to KV if not
  - Uses Redis `INCR` for truly atomic counter increments
  - 10,000 free commands/day vs KV's 1,000 writes/day
- All migrations combined keep the worker well within free-tier limits

---

## [2.3.9] - 2026-01-26

### Security

- Added pre-commit hooks for security scanning (detect-secrets, trivy)
  - Scans for accidentally committed secrets before push
  - Vulnerability scanning for dependencies and container images

### Changed

- Added Dependabot configuration for automated dependency updates
  - Weekly npm dependency updates
  - Weekly GitHub Actions updates

### Fixed

- Updated test suite for `@xivdyetools/auth` migration (REFACTOR-003 follow-up)
  - Fixed `verify.test.ts` to mock shared auth package instead of deprecated `discord-interactions`
  - Fixed `analytics.test.ts` mock to properly support OPT-002 list() optimization

---

## [2.3.8] - 2026-01-26

### Changed

- **REFACTOR-003**: Migrated authentication utilities to `@xivdyetools/auth` shared package
  - Discord signature verification now uses `verifyDiscordRequest()` from shared package
  - Timing-safe comparison now uses `timingSafeEqual()` from shared package
  - Reduces code duplication across Discord workers

---

## [2.3.7] - 2026-01-25

### Changed

- **REFACTOR-002**: Migrated KV-based rate limiting to `@xivdyetools/rate-limiter` shared package
  - Uses `KVRateLimiter` with `getDiscordCommandLimit()` for command-specific limits
  - Preserves per-user, per-command rate limiting pattern
  - Fail-open behavior maintained via shared package implementation

---

## [2.3.6] - 2026-01-25

### Performance

- **OPT-002**: Optimized analytics `getStats()` using KV list() with metadata
  - Stores counter values in KV metadata during `incrementCounter()`
  - `getStats()` now uses single `kv.list()` call instead of 14+ individual gets
  - Removes hardcoded command list - dynamically discovers all tracked commands
  - Includes backward compatibility fallback for counters without metadata
  - **Reference**: Security audit OPT-002 (2026-01-25)

---

## [2.3.5] - 2026-01-25

### Security

- **FINDING-004**: Updated `hono` to ^4.11.4 to fix JWT algorithm confusion vulnerability (CVSS 8.2)
- **FINDING-005**: Updated `wrangler` to ^4.59.1 to fix OS command injection in `wrangler pages deploy`

---

## [2.3.4] - 2026-01-19

### Fixed

- **DISCORD-BUG-001**: Fixed non-atomic counter increment in analytics. Added optimistic concurrency with retries and version tracking via KV metadata to prevent lost updates under concurrent load
- **DISCORD-BUG-002**: Verified Analytics.writeDataPoint already had try-catch error handling with logger support (no changes needed)

### Refactored

- **DISCORD-REF-001**: Extracted shared color utilities to `src/utils/color.ts`
  - `isValidHex()` - Supports both 6-digit and optional 3-digit shorthand validation
  - `normalizeHex()` - Ensures `#` prefix and expands 3-digit to 6-digit (`#F00` → `#FF0000`)
  - `resolveColorInput()` - Flexible options for different command needs
  - Reduced ~110 lines of duplicated functions across 5 command handlers

---

## [2.3.3] - 2026-01-07

### Added

- **Localization**: Added `matchImageHelp` section translations for all supported languages
  - German (de), French (fr), Japanese (ja), Korean (ko), Chinese (zh)
  - Ensures feature parity with English locale for `/match_image` help command

### Changed

- Updated @xivdyetools/core to 1.5.6 (fixes missing metallic dye IDs)

## [2.3.2] - 2026-01-05

### Added

- **Text Sanitization Utility**: New `src/utils/sanitize.ts` module for secure text handling
  - `sanitizeDisplayText()` - Removes control characters, zalgo text, invisible Unicode
  - `sanitizePresetName()` / `sanitizePresetDescription()` - Preset-specific sanitization
  - `sanitizeCollectionName()` / `sanitizeCollectionDescription()` - Collection-specific sanitization
  - `sanitizeErrorMessage()` - Converts HTTP status codes to safe user messages

### Security

#### Medium Priority Audit Fixes (2026-01-05 Security Audit)

- **M-001**: Sanitized preset names/descriptions before display in Discord embeds
  - Preset webhook embeds now use `sanitizePresetName()` and `sanitizePresetDescription()`
  - Prevents zalgo text, invisible characters, and display issues

- **M-002**: Added character validation for collection names
  - `createCollection()` now sanitizes names/descriptions before storage
  - Removes control characters, normalizes whitespace, enforces length limits

- **M-003**: Sanitized API error messages shown to users
  - Added `getSafeMessage()` method to `PresetAPIError` class
  - Error handlers now use safe messages instead of raw upstream errors
  - Prevents exposing internal API details to end users

---

## [2.3.1] - 2025-12-24

### Changed

- Updated `@xivdyetools/core` to ^1.5.3 for latest bug fixes and performance improvements
- Updated `@xivdyetools/logger` to ^1.0.2 for improved log redaction patterns
- Updated `@xivdyetools/types` to ^1.1.1 for new Dye fields and branded type documentation

---

## [2.3.0] - 2025-12-24

### Changed

#### Low Priority Audit Fixes

- **DISCORD-MED-003**: Added KV schema versioning for future data migrations
  - Added `KV_SCHEMA_VERSION` constant (`v1`) to key prefixes in `user-storage.ts`
  - Keys now follow pattern: `xivdye:favorites:v1:userId`
  - Enables non-breaking schema evolution when data format changes
  - **Note**: Existing user favorites/collections reset (users can rebuild)

### Fixed

#### Security Audit - Critical Issues Resolved

- **DISCORD-CRITICAL-001**: Fixed analytics tracking to use actual command success status
  - Analytics now tracks after command execution, not before
  - Wraps command execution in try-catch to capture failures
  - Provides accurate success/failure metrics for monitoring
- **DISCORD-CRITICAL-002**: Documented race condition in collection autocomplete
  - Added explanatory comment about stale dye counts during concurrent modification
  - Full fix would require schema changes (version/etag on collections)
- **DISCORD-CRITICAL-003**: Fixed timing-safe comparison bypass in webhook auth
  - Separated secret configuration check from auth verification
  - Prevents timing oracle attack to detect configured vs unconfigured secrets

---

## [2.2.0] - 2025-12-15

### Added

#### User Ban System
- `/preset ban_user` - Ban a user from Preset Palettes (moderators only)
  - Autocomplete searches preset authors by username
  - Shows confirmation embed with user details and last 3 presets
  - Modal for entering ban reason
  - Hides all user's presets on ban
- `/preset unban_user` - Unban a user (moderators only)
  - Autocomplete searches currently banned users
  - Restores hidden presets on unban

#### New Files
- `src/types/ban.ts` - Type definitions for ban system
- `src/services/ban-service.ts` - Core ban operations (check, search, ban, unban)
- `src/handlers/commands/preset-ban.ts` - Subcommand handlers
- `src/handlers/buttons/ban-confirmation.ts` - Confirmation button handlers
- `src/handlers/modals/ban-reason.ts` - Ban reason modal handler

### Changed

- Updated `/preset` command registration with ban_user and unban_user subcommands
- Added `hidden` status to STATUS_DISPLAY for banned user presets
- Added autocomplete routing for ban/unban user searches
- Added modal routing for ban reason input

---

## [2.1.1] - 2025-12-15

### Fixed

- **Authentication**: HMAC signatures now sent with Service Binding requests, not just URL fallback
  - Previously, HMAC signing code was inside the `else` block for URL-based requests
  - Service Binding requests were missing signatures, causing "Valid authentication required" errors
  - Voting and other authenticated operations now work correctly via Service Binding
- **Production Config**: Added missing bindings to `[env.production]` in `wrangler.toml`
  - KV namespace, D1 database, Service Binding, and Analytics Engine were not inherited
  - Preset autocomplete and other features now work in production

### Changed

- Updated `wrangler.toml` documentation to clarify `BOT_SIGNING_SECRET` is required

---

## [2.1.0] - 2025-12-14

### Added

- **Structured Logging**: Complete migration to `@xivdyetools/logger/worker` for structured request logging
- **Request Logger Middleware**: New middleware for consistent request/response logging
- **Deadline Tracking**: Added 3-second deadline tracking for Discord interaction timeout handling (DISCORD-PERF-001)

### Changed

- **Dependency Migration**: Migrated from `xivdyetools-core` to `@xivdyetools/core`
- **Types Migration**: Migrated `types/preset.ts` to use `@xivdyetools/types`
- **Logging Refactor**: Replaced all `console` calls with structured logger

### Fixed

- **Security**: Added HMAC signature to preset API fallback requests
- **Security**: Strengthened SSRF protection with redirect validation
- **Security**: Added cross-cutting security improvements
- **Rate Limiter**: Addressed HIGH severity rate limiter audit findings
- **Medium Severity**: Addressed MEDIUM severity audit findings
- **Tests**: Updated test mocks and expectations for logger migration

### Deprecated

#### Type Re-exports
The following re-exports from `src/types/preset.ts` are deprecated and will be removed in the next major version:

- **Preset Types** (PresetStatus, PresetCategory, CommunityPreset, etc.): Import from `@xivdyetools/types` instead
- **Request Types** (PresetFilters, PresetSubmission, etc.): Import from `@xivdyetools/types` instead
- **Response Types** (PresetListResponse, VoteResponse, etc.): Import from `@xivdyetools/types` instead
- **Moderation Types** (ModerationLogEntry, ModerationStats): Import from `@xivdyetools/types` instead

**Note:** Project-specific types (PresetNotificationPayload, PresetAPIError, CATEGORY_DISPLAY, STATUS_DISPLAY) remain unchanged.

**Migration Guide:**
```typescript
// Before (deprecated)
import { PresetStatus, CommunityPreset } from '@/types/preset';

// After (recommended)
import type { PresetStatus, CommunityPreset } from '@xivdyetools/types';
```

---

## [2.0.1] - 2025-12-08

### Changed

#### About Command Enhancement
- `/about` now displays all 17 available commands organized by category
- Version number is dynamically imported from `package.json`
- Commands grouped: Color Tools, Dye Database, Analysis, Your Data, Community, Utility
- Added invite bot link and timestamp
- Added Patreon link to support resources

### Files Added
- `src/handlers/commands/about.ts` - Dedicated about command handler

### Files Modified
- `src/handlers/commands/index.ts` - Export about handler
- `src/index.ts` - Route to about handler instead of inline response

---

## [2.0.0] - 2025-12-08

### Added

#### Stats Command
- `/stats` - Display bot usage statistics (authorized users only)
- KV-based counters for real-time stats (total commands, success rate, top commands)
- Analytics Engine integration for long-term storage
- Access controlled via `STATS_AUTHORIZED_USERS` secret

#### Manual Command Enhancement
- `/manual topic:match_image` - Dedicated help for image matching
- Three comprehensive embeds: How It Works, Examples, Technical Details
- Full localization support in `matchImageHelp` namespace

#### Analytics Service
- New `src/services/analytics.ts` for command tracking
- Automatic tracking of all command executions
- Unique user counting per day
- Command breakdown statistics

### Changed

- **Version bump to 2.0.0** - This release marks full feature parity with the deprecated traditional bot
- Updated `wrangler.toml` with Analytics Engine binding
- Updated `src/types/env.ts` with `ANALYTICS` and `STATS_AUTHORIZED_USERS`
- Enhanced `src/handlers/commands/manual.ts` with topic parameter support

### Deprecated

- The traditional `xivdyetools-discord-bot` (Node.js/Discord.js) is now fully deprecated
- Moved to `_deprecated/` folder in the monorepo
- This worker is now the sole Discord bot for XIV Dye Tools

### Files Added
- `src/services/analytics.ts` - Analytics tracking service
- `src/handlers/commands/stats.ts` - Stats command handler

### Files Modified
- `wrangler.toml` - Added Analytics Engine binding
- `src/types/env.ts` - Added new environment types
- `src/handlers/commands/manual.ts` - Added topic parameter
- `src/handlers/commands/index.ts` - Export stats handler
- `src/index.ts` - Route stats command, add analytics tracking
- `src/locales/en.json` - Added matchImageHelp translations
- `scripts/register-commands.ts` - Added stats command and manual topic option
- `package.json` - Version 2.0.0
- `CLAUDE.md` - Updated documentation

---

## [1.1.0] - 2025-12-07

### Added

#### Preset Editing
- `/preset edit` - Edit your own presets (name, description, dyes, tags)
- Autocomplete for user's own presets
- Duplicate dye combination detection
- Content moderation for edited text

#### Moderation
- **Revert Button**: New moderation button to revert flagged edits
- Modal for revert reason input
- Logs revert actions in moderation log

### Changed

- Updated `/preset` command registration with edit subcommand
- Added `preset_revert_` button handler

### Files Modified
- `src/handlers/commands/preset.ts` - Edit subcommand
- `src/handlers/buttons/preset-moderation.ts` - Revert button handler
- `src/services/preset-api.ts` - Edit and revert API methods
- `scripts/register-commands.ts` - Updated command definitions

---

## [1.0.0] - 2025-12-07

### Added

#### Architecture
- **HTTP Interactions**: Discord bot using HTTP Interactions instead of Gateway WebSocket
- **Cloudflare Workers**: Serverless deployment on Cloudflare edge network
- **Ed25519 Verification**: Request signature verification for Discord interactions

#### Commands
- `/harmony` - Generate color harmony wheels (complementary, triadic, analogous, split-complementary, tetradic, square)
- `/match <color>` - Find closest FFXIV dye to a hex color
- `/match_image` - Extract and match colors from uploaded images (1-5 colors with K-means++ clustering)
- `/dye <name>` - Search the 136-dye database by name
- `/mixer <start> <end>` - Create color gradients between two dyes
- `/accessibility <dye>` - Simulate colorblindness for dye colors
- `/comparison` - Compare multiple dyes side-by-side
- `/manual` - Help and documentation
- `/language` - Change bot UI language (6 languages supported)
- `/favorites` - Manage favorite dyes (add, remove, list)
- `/collection` - Create and manage custom dye collections
- `/preset` - Browse, submit, and vote on community presets
- `/about` - Bot information and credits

#### Features
- **SVG→PNG Rendering**: High-quality image generation via resvg-wasm
- **Rate Limiting**: Per-user, per-command sliding window rate limiter (KV-backed)
- **Favorites System**: Save up to 20 favorite dyes per user
- **Collections System**: Create up to 50 custom collections with up to 20 dyes each
- **Community Presets**: Browse, submit, and vote on user-created color palettes
- **Multi-Language Support**: Full localization for EN, JA, DE, FR, KO, ZH

#### Integrations
- **Service Binding**: Direct connection to xivdyetools-presets-api for preset operations
- **xivdyetools-core**: Shared color algorithms, dye database, and type definitions
- **Universalis API**: Real-time market board pricing (optional)

#### Storage
- **Cloudflare KV**: User preferences, favorites, collections, rate limit counters
- **Cloudflare R2**: Generated images with automatic expiration (optional)
