# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [5.1.1] - 2026-12-15

### Fixed

- Provide `preset.edit.dyeGap` in all six languages so an editor can point to the next required dye option when a preset skips a slot.

### Changed

- **Three more `/i18n` barrel exports tagged `/** @public */`** (2026-12-07): `LOCALE_CODES`, `LocaleInfo` and `LocalePreferenceStore`. All three have been published since 3.2.0 and no workspace imports them, so they are kept as published API rather than removed. knip releases before 6.51.1 never checked this barrel: a discord-worker test reads one member off an awaited `import('@xivdyetools/bot-logic/i18n')`, and those releases counted that as a use of every export of the module. Comments only — no runtime change.

## [5.1.0] - 2026-12-07

### Added

- `executeSwatch` takes `color`, a typed hex (`#7B7DBD`, `7B7DBD`, `#ABC`), and with no file draws the five nearest dyes for it on the same nearest-dye sheet as `slot:`. Hex only, validated with `isValidHex`; a bare three-digit string such as `101` is refused because it reads as a dye id. `order` and `slot` do not apply. A file given together with a color wins, and the embed ends with a line saying the color was ignored.
- `SwatchResult` gains the `INVALID_COLOR` error code. `errorMessage` echoes the input through `sanitizeEmbedText` capped at 32 characters (ellipsis included), so it is ready to render and needs no further sanitising. Widening the union is semver-minor; a consumer with an exhaustive `never` switch needs the new case.
- New strings `card.swatchFullColor`, `card.swatchInvalidColor`, `card.swatchColorIgnored` and `commands.swatch.options.color.description` in all six locales.
- The typed-color embed links to `https://beta.xivdyetools.app/swatch`, the only place full color mode exists; the file path keeps the production link.
- New string `errors.swatchNeedsInput` ("Attach a .chara file or give a color.") in all six locales, for the Discord bot's beta `/swatch` called with neither a file nor a color.

### Changed

- The `slot:` route and the typed-color path share one private nearest-sheet helper; the `slot:` output is unchanged (pinned by a stored fixture).

## [5.0.1] - 2026-11-22

### Fixed

- Added retry guidance in all six bot languages for a preset that changed during an edit.

## [5.0.0] - 2026-10-29

### Removed

- Conditional Bot Logic 5 source: remove the legacy character projection; successes expose only card/embed presentation data.
- Source preparation only: preserve the earlier release, registry and consumer-acceptance gates.
  Merging waits until October 30 or later, satisfied prerequisites and new explicit authorization; publication, deployment and activation remain held.
- Migrate `.character` consumers to the card/embed result or a separately authorized current
  facade result. `fileText`/`fileBytes`, error unions, `NO_INPUT` and `familySize` remain unchanged.

### Fixed

- Preserve emitted declarations for the existing public harmony, vision, input-options and translator contracts when building with `stripInternal`.

## [4.12.0] - 2026-10-27

### Hardening adoption

- **H-BOT-LOGIC-ADOPT preparation:** pack core 5.16.0 and SVG 4.4.1, carrying logger 2.4.0 transitively. Command APIs are unchanged. Publish only after both adopted upstream releases are available.
- Add JSON import attributes to the six bot UI locale imports so the built /i18n subpath loads in Node 22 without a custom loader. Locale text and translation behavior are unchanged.

### Release preparation

- Retain three exact favorite-list locale reservations until the separately released Discord batch consumer lands; stale consumer-use checks remain enforced. Align existing Discord preview assertions with neutral shared outcomes while preserving private API actor attribution. Keep font scanning/subsetting limited to drawable text, excluding native command-picker options and choices.

### Added

- Export the existing `getLocalizedRace` and `getLocalizedClan` getters for consumer autocomplete
  and validation. Call `initializeLocale` first, as for the other synchronous localized getters.

### Fixed

- Preserve emitted declarations for the existing public harmony, vision, input-options and translator contracts when building with `stripInternal`; all runtime contracts and the deprecated character projection remain unchanged.

- Prepare the six-language image-extraction manual's **5 MB** limit for A-IMAGE.
  This numeric-only companion must be included in the reviewed 4.12.0 publication
  and the corrected manual deployed before image-worker's lower file cap activates.

- Prepare six-language favorite-list availability, overflow and service-error messages, and
  actor-free preview-image decision footers for A-DISCORD. Fold these into this still-unpublished
  MINOR; publish the source including this companion before deploying its consumer.
- Harmony's primary card row reports distance in the selected matching method after hue-first
  selection, consistently with companion rows; selection and winning dyes are unchanged.
- Swatch eye rows merge only when both eligible winning colors are equal. Different live colors
  retain L/R labels even when palette indices match; the single-eye target preference is unchanged.
- Glamour description budgeting bounds advisory notes before allocating body space, preserving
  trusted help/share links and the existing 4,000-unit aggregate limit.

### Security

- Glamour resolver names and acquisition text now strip controls, collapse whitespace to one
  line and defuse mentions. To the escaping 4.11.0 already did (`*`, `_`, `~`, backtick, `|`,
  backslash) they add `[`, `]` and `<`, so masked links and mention, channel, emoji and timestamp
  tokens stay inert. Parentheses, `#` and `>` stay bare: they cannot form markup mid-line, and a
  copied acquisition line reads "Crafted (WVR Lvl. 1)". The ten shipped lines with a bracketed
  `[M]`/`[F]` marker keep their bracket escapes. Each value is capped at 700 code points, above
  the longest acquisition line api-worker ships (659), so no line is cut short.
- The shared sanitizer escapes `<` and removes Arabic letter mark, bidi isolates and astral tag
  controls before mention handling. Public helper signatures and ordinary emoji remain supported.

### Deprecated

- `SwatchResult.character` and `SwatchCharacter`, for removal in bot-logic 5.0.0 after the gates
  in `DEPRECATIONS.md`. The required field, type shape, public exports and runtime mapping remain
  in this MINOR; use the generated card/embed for presentation.

### Changed

- Prepare five order/sort choice labels in all six locales for A-DISCORD. They are metadata
  prerequisites; the Discord schema/localizer does not consume them in this sprint.
- Replace legacy swatch test oracles with literal/card/embed expectations, retain compatibility
  and privacy tests, remove only internal helper export keywords, and exclude test fixtures
  from production builds/coverage and package contents. Coverage thresholds remain 90%.
- Refresh facade/error documentation. Core 5.16.0 and SVG 4.4.1 must be available on npm before
  publishing this package; `workspace:*` dependencies resolve to those local versions when packed.

## [4.11.0] - 2026-10-26

`/swatch` and `/glamour` read `.chara` files through core 5.15.0's `xivcharakit` facade (Task 6 of the
2026-10-22 plan), used by discord-worker 5.9.0. MINOR: one optional input, four keys in all six
languages, and intentional behavior changes (below). The public result shapes do not change.

### Added

- **`SwatchInput.fileBytes?` and `GlamourInput.fileBytes?`** (`Uint8Array`): the capped attachment
  bytes. They win over `fileText`, so invalid UTF-8 is refused by the reader instead of being
  re-encoded after a non-fatal decode; `fileText` stays accepted (and is now optional on both). With
  neither, the command answers `PARSE_FAILED`.
- **Four fixed lines, in all six languages** (no placeholders, never library text):
  `card.swatchActivityUnknown` (a color the file does not say is switched on is not matched),
  `card.swatchUnusable` (a color the file holds could not be used: an invalid value, or no clan or
  gender to look it up), `card.glamourGearSkipped` (a piece with incomplete or invalid model numbers
  is not listed) and `card.glamourDyeInvalid` (an invalid dye value is not shown, and that does not
  mean the piece is undyed).

### Changed

- **Matching uses `matchHex` alone.** A slot with a null `matchHex` (unknown activation, inactive,
  unresolved) contributes no row, no match and no export; the lip is matched and drawn on its live
  blend (`lipComposite?.hex ?? matchHex`). An unknown-activity-only file answers the existing
  `NO_LIVE_SLOTS` result with the activity sentence added.
- **`SwatchCharacter` keeps its exact shape** through a documented mapping from the projection:
  verdict from interpretation, and no `indexHex`, `floatHex`, `gridAddress` or `blendHex` for a slot
  whose `matchHex` is null (an unknown-activation slot reads `inert`, with no `inertReason`). Its
  verdict is not a matching gate.
- **Intentional differences from the old reader** (full register in
  `docs/research/2026-10-22-xivcharakit-integration.md`): `/glamour` accepts a file that holds only
  gear; the lip-color bit is read (every committed Ktisis export shows no lip); a mirror-only face paint
  (128) is no paint; unknown activation is not matched; a lip blend needs live extended data; a
  one-sided eye crossing is corrected; duplicate keys, unsafe numbers, over-deep structures and invalid
  UTF-8 are refused as `PARSE_FAILED`. A malformed color no longer refuses the whole file.
- `/glamour` sends the resolver exactly `{ slot, base, variant, set? }` per model (and the validated
  facewear id); incomplete or invalid models are not sent. The nickname is stripped immediately after
  projection, and no author, description, file name or unknown field reaches any output or log.

### Notes

- The gear, dye and malformed-float lines read the projection's issue list, which core caps at 64
  entries: a file with 63 or more unknown top-level keys can hide them. Nothing is misreported as valid.
- A malformed `MouthColor` on a Hrothgar (an inactive fur-pattern slot) and a malformed float beside a
  resolved index stay silent by design: the first slot is not live, the second color was matched.

## [4.10.0] - 2026-10-16

The `.chara` refusals for the 8 KiB cap and the file-name check of the 2026-10-15 import review
(`docs/audits/2026-10-15-web-app-security/`), used by discord-worker 5.8.15. Text only: one key added
and one placeholder renamed, in all six languages.

### Added

- **`card.charaFileReason.notChara`** ("it must be a .chara file"), for an attachment with any other
  extension.

### Changed

- **`card.charaFileReason.tooLarge` takes `{kb}` instead of `{mb}`** and says what to do: "it is
  larger than {kb} KB; if you attached an image in Anamnesis, save the character again without it".
  With the cap at 8 KiB, `{mb}` would have read "0.0078125 MB". A caller still passing `mb` gets the
  placeholder back as written.
- **The `/manual` Character File topic states the limits**: the file must be a `.chara` file of
  8 KB or smaller, and an export with an image attached in Anamnesis must be saved again without it.

## [4.9.0] - 2026-10-11

`/glamour`'s GPOSERS list now leaves out the worn slots the submission guide wants erased. Needs
`@xivdyetools/core` 5.12.0 (`gposersOmittedSlots`).

### Changed

- **The embed's list omits invisible pieces.** A slot whose model family holds a twin named "The
  Emperor's New ..." is left out, so the Promise bracelets and the Heroic Spirit / Divine Beast Shields
  (which share an invisible model) go too. The Emperor's New Gloves are always kept, and The Emperor's
  New Robe is kept unless the character is known to be female.
- **The Off Hand line is written only when the main hand can carry one** (Paladin, one-handed Thaumaturge
  and Conjurer arms, the Primary Tools, Beastmaster's arm), judged by the new optional
  `GlamourResolvedItem.uiCategory` (api-worker 0.20.0). With no category in the answer, nothing is dropped.
- **The `/manual` Character File topic and the `/glamour` description now say what the list leaves out**
  (most invisible pieces, an Off Hand the main hand doesn't use) instead of promising every piece, in all
  six languages.
- The card, each piece's status, and the twin / no-fix / Grand Company notes are unchanged.

## [4.8.3] - 2026-10-06

The `.chara` help catches up with what `/glamour` and `/swatch` do (PR #251, stacked on the
remediation chain's tip). Text only, no key added or removed.

### Fixed

- **Brio is named as a `.chara` producer**, ×6, in `manual.swatch.description`,
  `manual.glamour.description`, `manual5.topics.characterFile.body` and the
  `commands.{swatch,glamour}.options.file.description` option text. The parser reads Brio files and
  the cards label them BRIO, but every help string named only Anamnesis and Ktisis.
- **The character-file topic lists every `/glamour` verdict the card can show.** It read "DYES, NO
  GLAM, LOCKED or a race" and never mentioned OK. Now it says:
  - a piece with nothing to fix shows OK;
  - the race name stands in for LOCKED only when exactly one race can wear the piece;
  - a model with no item behind it shows a dash (—).
- **The topic says the bot picks the twin itself**, preferring one that takes dyes, and that the web
  app's Glamour Reader, linked at the end of the reply, lets you choose another.
- **The topic says the GPOSERS list's labels and Acquisition lines are English in every language**,
  and that a blank Acquisition line means no source is known.

## [4.8.2] - 2026-10-06

Sprint 13 of the 2026-10-04 remediation plan, in the same PR as core 5.10.0.

### Fixed

- **A grey `/gradient` endpoint keeps the other end's hue** (BUG-035's sibling). In hsv (the
  default), oklch and lch, an exactly grey endpoint brought hue 0 (in lch, a noise value near
  158) into the interpolation. Slate Grey → Royal Blue passed through purple, and white → blue
  through pink. A grey endpoint now takes the other end's hue. Chromatic pairs and grey-to-grey
  ramps are byte-identical.

## [4.8.1] - 2026-10-06

Sprints 14 and 28 of the 2026-10-04 remediation plan, in the same PR as svg 4.4.0, which this
version requires (publish svg first).

### Fixed

- **One printed contrast ratio** (BUG-142). The `/contrast` embed and the `/compare` RATIO readout
  print through svg's `formatContrastRatio`, as the contrast card does: floored, never rounded
  across a band cut, with the locale's decimal separator. Both used to round, so the same pair
  could read 3.00 there and 2.99 on the card. About half of all dye pairs now read one hundredth
  lower than before.
- **Every `/compare` readout uses the locale's decimal separator**, as the ΔE headline above it
  already did. de and fr read `27,2 0,260 30,5`; en is unchanged.

## [4.8.0] - 2026-10-06

Sprint 15 of the 2026-10-04 remediation plan (`docs/audits/2026-10-04-i18n/REMEDIATION_PLAN.md`),
with discord-worker 5.8.5 in the same PR. Minor: three result unions widen and two resolvers accept
more input; nothing is removed. If 4.7.0 (Sprint 9) is still unpublished when this merges, publish
4.8.0 directly and 4.7.0 is simply skipped.

### Fixed

- **Six bare digits are a colour** (BUG-034). `resolveColorInput('000000')`, `'333333'` and
  `'123456'` returned null, read as a dye id, and `'013114'` resolved to Pure White (legacy item
  id 13114). Now 1–5 bare digits are an id and six are always a hex colour, in
  `resolveColorInput`, `resolveDyeInput`, `searchDyesByName` and `findDyeByName` alike. All four
  ignore surrounding whitespace, so `' #FF0000 '` resolves too. 3-digit input is unchanged: `101`
  is still a dye id.
- **Filters apply before the nearest-dye search** (BUG-033). `executeGradient` and `executeMixer`
  filtered a capped list of the 10 or 20 nearest dyes, so a step or stop could come back with no
  dye although allowed dyes exist. They now search only the allowed dyes.
- **The GPOSERS list never writes a placeholder as an item** (BUG-124).
  - A worn piece with no item is its bare slot label, its dyes and an empty `Acquisition:` line.
    Its "Model 361·5" label stays on the card and in the "No fix:" note, which now puts the slot
    first ("RIGHT RING Model 50·1").
  - Worn glasses the lookup could not name still get a `Facewear:` line.
  - Two unresolved rings are no longer merged into `Rings:`, as in core's `gposersSameRings`.
- **Every caught failure is logged** (BUG-125) through `input.logger`.
  - Each `execute*` catch logs `[<command>] generation failed: <class>[ <code>]`.
  - swatch and glamour also log a parse failure, and glamour a failed lookup, with its HTTP status.
  - A line names the error's class and string `code` only, never its message: core's messages
    quote the user's hex, and the parser's quote the file.
- **`resolveUserLocale` can log a KV failure** (BUG-126) through a new optional fourth `logger`
  argument. The messages are fixed and never name the user id; the KV's own error is passed
  through as it is.

### Changed

- **`NOT_ENOUGH_DYES`** joins `ComparisonResult`, `ContrastResult` and `AccessibilityResult`.
  - Too few dyes (2, 2 and 1), or a `dyes` that is not an array, is refused before rendering.
  - It used to surface as `GENERATION_FAILED`, or, for `executeComparison` with a non-array, as a
    thrown `TypeError`.
  - A consumer with an exhaustive switch on `result.error` needs the new case.
- **Coverage is enforced** (BUG-127). `vitest.config.ts` turns coverage on, so `test` fails
  below 90% on any metric; branches are at 96.0% (88.4% at the audit). A single-file run needs
  `--coverage.enabled=false`.
- **README:** the real input resolution order, every command's error codes, and the logging rules.

## [4.7.0] - 2026-10-06

Sprint 9 of the 2026-10-04 remediation plan (`docs/audits/2026-10-04-i18n/REMEDIATION_PLAN.md`),
in the same PR as discord-worker 5.8.4. Minor: new keys.

### Added

- **`preset.repeatedDye`** ×6: the bot's own refusal of a preset that names a dye twice, with
  the dye in `{dye}`. discord-worker answers it before presets-api's generic 400 (deep-dive
  BUG-010).
- **`card.swatchSlotName.{skin,hair,highlights,eyes,lip,facepaint,limbal}`** ×6: the
  `/swatch slot:` choices as words for a sentence. The non-English names are the web app's own
  (`swatch.pal*`).

### Fixed

- **`/swatch slot:` names a missing slot in the reader's language.** `executeSwatch`'s
  `SLOT_MISSING` reply carried the option's raw English value ("highlights", "limbal") into
  every language; it now names the slot through `card.swatchSlotName.*`. de and fr quote the
  name, as those files quote their other placeholders, so a plural name does not meet a singular
  verb.

### Changed

- **`commands.preferences.options.set.options.{clan,gender}.description`** ×6 no longer say
  `/swatch` uses the stored value (deep-dive BUG-049). Nothing reads it; `/swatch` takes both
  from the `.chara` file. ja and ko say the character's clan and gender, as those files' existing
  labels do.

## [4.6.0] - 2026-10-05

Sprints 2 and 3 of the 2026-10-04 remediation plan (`docs/audits/2026-10-04-i18n/REMEDIATION_PLAN.md`):
the bot speaks the user's language. Minor: one new function and new keys; no key removed except
`card.glamourLooks`, which is split into plural forms.

### Added

- **`getLocalizedClan(key, locale)`** beside `getLocalizedRace`, backed by core's `getClan`
  (HC-001). Its fallback spells the key out as words, never the raw key.
- **`card.charaFileReason.{tooLarge,notOnDiscord,downloadFailed,unreadable}`** ×6 (HC-002): the
  reason inside the translated file-error message.

### Fixed

- **The `/glamour` and `/swatch` cards print the clan in the user's language** (HC-001). The `/glamour` header now puts clan and gender first, as `/swatch` does, so a long localized clan pushes the producer, not the gender symbol, into the ellipsis:
  `tribeDisplay(tribe, locale)` upper-cases the localized clan with `toLocaleUpperCase(locale)`.
  English output is unchanged.
- **A refused file gives a localized reason** (HC-002): `/glamour` parser failures and api-worker's
  400/413/422 answers, and `/swatch` parser failures, show `card.charaFileReason.unreadable`
  instead of the English error message.
- **The look count takes a plural** (I18N-016): `+2 LOOKS`, `+1 LOOK`, through `card.glamourLooks_one` / `_other` and `tc()`; it read `+2 LOOK`.
- **The character-file manual topic covers `/glamour`** (I18N-019): pieces, twins, wearability
  and the GPOSERS list, in all six languages.
- **Translations:**
  - de `FARBSTOFFE` and fr `TEINTURES` on the dye-problem chip (TERM-012);
  - the facewear tip uses the client's word in zh `面部配饰` (TERM-013), and in ja, de and ko too;
  - the character-creation sheet names follow the dictionary table in `manual.swatch.description`,
    the manual topic and the card slot labels (TERM-004);
  - ko `염색한 장비 {n}개` counts dyed pieces (I18N-017);
  - de `card.glamourFixed*` and `glamourBlockedWear` no longer assume a neuter item (I18N-018);
  - ko file-option descriptions drop literal backticks (I18N-020);
  - the ko `/preferences set clan` tooltip gives the clients' clan names (중원 부족, 아우라 렌).

## [4.5.0] - 2026-09-28

### Added

- **`executeGlamour`** — the Glamour Reader in the bot. It parses a `.chara` file with core's rules,
  asks the injected resolver (the adapter's transport to api-worker's `POST /v1/chara/resolve`)
  for every worn model, and names each piece with core's `defaultCharaTwin`. That's the first
  twin that passes the in-game check, preferring a dyeable one, then one any Grand Company can
  wear, then not Dated. The card (svg `generateGlamourCard`) shows the dyed pieces in slot order,
  five at most, and "+N LOOK" counts the whole family (`familySize`), as the web does. The embed
  carries every piece in the GPOSERS form, built on core's `chara-gposers` model (the one the web
  reader renders): English labels, Dye lines only for dyed channels, an
  `Acquisition:` line (the resolve answer's, or bare for filling in), and two identical rings
  written once as `Rings`. Below the list it says which pieces were named from a twin and why,
  which have no fix, and which need a Grand Company. No character name, on the card or in the
  embed.
- **A busy lookup is `RESOLVE_BUSY`.** When api-worker's service bucket answers 429, the reply
  says the lookup is busy and to try again in a minute, instead of reading as a failure.
- **A file api-worker refuses is `PARSE_FAILED`.** Core's parser takes any positive model lane or
  glasses id; api-worker's resolve stops at 0xFFFF with a 400. A resolver error carrying a
  refused-body status (400, 413, 422) is now answered with the parse-error message and api-worker's reason ("Could not
  read the file — gear[0].base must be an integer between 0 and 65535") instead of
  `RESOLVE_FAILED`'s "try again in a minute", which a hand-edited or damaged file would fail
  every time. A 404, 401 or 403 is our deploy or configuration and stays `RESOLVE_FAILED`. No
  new strings.
- **Race names on the card.** The card names a one-race piece by its race (VIERA) when the race
  is what blocks it; a piece that fails on gender alone reads LOCKED. The names are core's, per
  locale, through a new `getLocalizedRace` in `localization.ts` — internal to the package, not
  exported from its barrel (only `/glamour` reads it).
  The check compares races by our `Race` identifier (a `Record<Race, …>` of wear-mask columns),
  not by the sheet's column spelling: the sheet writes `Miqote` where the parser answers
  `Miqo'te`, so a Miqo'te man in a piece for Miqo'te women was told MIQO'TE instead of LOCKED.
  Tested for all eight races, both genders.
- **Strings ×6**: `card.glamour*` (card labels, counts, reasons, errors), `card.glamourSlot.*`,
  `commands.glamour.*`, `manual.glamour.*`. The slot labels are the game's own words (`Addon`
  rows 738–750, per client; tabled in `docs/reference/ffxiv-terminology.md` § Equipment Slots),
  uppercased where the script has case: MAIN HAND, not WEAPON; FINGER (RECHTS); 주 무기.

### Changed

- `/swatch` and `/glamour` share `commands/chara-identity.ts` (the palette-sheet service, the
  producer token, the tribe line). No behavior change.

## [4.4.2] - 2026-09-28

Needs `@xivdyetools/core` 5.7.0.

### Fixed

- **`/swatch`'s lip line named a color the blend was not made from.** `card.swatchLip` printed the
  file's stored float as `raw`. Since core 5.7.0 that float is the game's shader color while the
  blend is composited from the creator's swatch, so an unedited lip read "raw #340A1C, blended
  #AE8F98" with nothing connecting the two. `raw` is now the color that won the verdict — the
  swatch for an index verdict, the file's own color when it is OFF GRID or float-only.

## [4.4.1] - 2026-09-21

Spelling only — American English across the `en` locale, per
`.agents/skills/audit-shared/american-english.md`. No key is added, removed or renamed:
`card.colours` keeps its British key name, because a key is an identifier and removing one
is a MAJOR. Only its value changes.

### Changed

- **`en` locale values now use American spelling** (10 keys): `card.colours`, `card.colours_one`,
  `card.colours_other`, `card.manualLead`, `card.swatchNoSlots`, `manual5.topics.colorVision.name`,
  `manual5.topics.contrast.body`, `manual5.topics.characterFile.body`,
  `commands.harmony.options.wheel.description`, `commands.swatch.description`.
- **`preset.colorCount` harmonized in ja and ko.** Correcting `card.colours` to `{n} colors` made
  it share one English value with `preset.colorCount`, which the *same English → same translation*
  gate then binds together — and the two had diverged (ja `{n} 色` vs `{n}色`, ko `{n}색` vs
  `{n}가지 색`). `preset.colorCount` now takes the `card.*` form in both, the majority reading and
  the plural-aware entry. The British spelling had been hiding the inconsistency from the gate.
  **Both values want a native review** — they were chosen by majority, not by a fluent reader.

## [4.4.0] - 2026-09-20

2026-09-19 i18n audit, Sprint 5 (`docs/audits/2026-09-19-i18n/`). Minor rather than patch:
`tc()` and `searchDyesByName` both change observable output, and 140 locale keys are added. No key
is removed — `card.colours` stays beside its new `_one` / `_other` forms, because removing a
locale key is a MAJOR. Needs `@xivdyetools/core` 5.4.0 (`foldForSearch`).

### Fixed

- **`commands.preferences.options.set.options.clan.description` was English in de / fr / ko**
  ("Midlander, Raen") while ja / zh localized the example. Now the names core's own locale data
  ships: de `Wiesländer, Auri-Raen`, fr `Hyurois, Raen`, ko `미드랜더, 렌`. Folded into 4.4.0 before
  its npm publication (2026-09-20 pre-merge review of PR #192).
- **I18N-003**: `Translator.tc()` chose the plural form with `count === 1 ? 'one' : 'other'` for
  every locale — the English rule. French treats 0 as singular, and `preset.cardVotes` is called
  with a real `vote_count` of 0 on every new preset, so French cards read "0 votes". The category
  now comes from `new Intl.PluralRules(locale).select(count)` (one instance cached per
  Translator), falling back to `_other` and then the bare key. The suite only ever tested English;
  it now pins fr 0 / 1 / 2, de 0, en 0 and a no-plural locale — which is also what makes a
  stripped-ICU runtime fail loudly instead of quietly returning `other`.
- **I18N-005**: `searchDyesByName` (every Discord dye option and autocomplete, via
  `resolveColorInput`) matched localized names with `toLowerCase().includes()` only, so
  `schneeweiss` and `creme` found nothing. Both sides are folded with core's `foldForSearch`.
- **TERM-001 / TERM-003**: the Market Board is `市场布告板` in zh (was the player shorthand
  `市场板`); a World is `서버` in ko (was `월드`) and a Data Center is `데이터 센터` / `大区` (were
  `데이터센터` / `数据中心`) — the terms the Korean and Chinese game clients use, sourced in
  `docs/reference/ffxiv-terminology.md`. Korean particles re-agreed after each swap.
- **"glamour" in the help footer** (`matchImageHelp.footer`, "…for FFXIV glamour enthusiasts")
  follows `docs/reference/ffxiv-terminology.md` → *Glamour Terms*: ja `グラマー` was a **false
  friend** (everyday Japanese for a curvy figure) → `ミラプリ愛好家`; de `Glamour-Enthusiasten` →
  `FFXIV-Projektionsenthusiasten`; fr `glamour` → `mirages`; zh `时装` (not an FFXIV term) →
  `幻化爱好者`. ko `패션 애호가` already used the official genre word and is unchanged.
- ja `Web アプリ` / fr `Application Web` aligned with the other key for the same label; zh
  `webhook.fields.category` uses `分类` like `common.category`.
- **`card.found` still translated a retired English "FOUND".** It and `card.swatchNearest` both
  read "NEAREST DYE", but fr said `TROUVÉ`, ko / zh a bare modifier with no noun, and de's other
  key `NÄCHSTE FARBE` (*color*, for a dye). One value per locale now, the one already shipping in
  the tighter slot: ja `近いカララント`, de `NÄCHSTER FARBSTOFF`, fr `TEINTURE PROCHE`, ko
  `가까운 염료`, zh `最近的染剂`. Every glyph was already drawn — no font re-cut.
- **Three values were simply untranslated**: de `about.poweredBy` ("Powered by Cloudflare
  Workers"), de `matchImageHelp.poweredBy` (half-English), and `card.slotLimbal` de `LIMBUS` / fr
  `LIMBE` — core's own sheet name in those languages.

### Added

- **I18N-001**: `commands.<cmd>.options.<…>.description` — 137 subcommand / option descriptions ×
  6 locales, shaped exactly like the slash-command schema (`commands.dye.options.search.options
  .query.description`), every value ≤ 95 characters (Discord drops anything over 100). The en
  subtree is *generated* from discord-worker's `schemas.ts`
  (`apps/discord-worker/scripts/gen-option-description-keys.ts`) and a test there fails on drift.
- **HC-001**: `about.builtOnBody` ×6 — the sentence `/about` used to hardcode in English.
- **I18N-006**: `card.colours_one` / `card.colours_other` ×6 for `t.tc('card.colours', n)`.

### Tests

- **`i18n/__tests__/locale-quality.test.ts`** — what key parity cannot see: values identical to
  English (54, reviewed by no gate until now; command syntax exempt by rule, brands / units /
  cognates allow-listed with one of five reasons), **same English → same translation** (`RATIO`
  and `TARGET` allow-listed: one label, two jobs), and `{placeholder}` parity. Exceptions live in
  `locale-quality-allowlist.json`; a stale one fails. Mutation-proved three ways. Recommendation 3
  had been carried since the 2026-09-03 audit.
- `locale-orphans.test.ts` enumerates the option-description paths for every registered command,
  so the 137 new keys are reachable by rule rather than by namespace; `translator.test.ts` plural
  cases per locale; `input-resolution.test.ts` de / fr folding cases.

## [4.3.0] - 2026-09-16

Remediation from the 2026-09-16 deep-dive (`docs/audits/2026-09-16-deep-dive/`).

Minor rather than patch: the swatch card's eye marker is an observable change to rendered output (house rule, as with core 5.3.0).

### Fixed

- **`/swatch` dropped the L/R eye marker on off-grid heterochromia rows**
  (BUG-006). A heterochromia `.chara` file whose eyes are both OFF GRID
  rendered two rows both labeled EYES with no way to tell which swatch was
  which eye. The `·L`/`·R`/`·LR` marker now sits on the row's slot LABEL
  (e.g. `EYES·L`) instead of the address line, so it survives on off-grid
  rows too — the address line's OFF-GRID token was already at its card-width
  limit and would have ellipsised a suffix away in most locales. The same
  `label` also flows into the `/swatch slot:` nearest sheet's title and into
  the off-grid / dropped-slot embed lines, so the marker now shows up
  consistently everywhere the slot name is printed, not just on the card row.
- **The `/manual` text was still the 4.x manual, in all six locales**
  (2026-09-18 documentation audit, `docs/audits/2026-09-18-documentation/`
  DOC-003 … DOC-011; folded into 4.3.0 because 4.3.0 had not been published).
  `manual.swatch` documented the deleted `/swatch color|grid` subcommands
  instead of the `.chara` attachment; every `matchImageHelp.*` string described
  `/match` and `/match_image`, deleted in 5.0, and said "136 FFXIV dyes",
  "Euclidean distance in RGB", "`colors` option (1-5)" and "8MB" (125, ΔE2000,
  3-10, 10 MB); `manual.harmony` listed 7 of the 10 types and no color wheels;
  `manual.gradient` had the option names and step range wrong (`start_color` /
  `end_color`, 2-12); `manual.mixer` described one blend rather than the
  five-ratio sweep; `manual.preferences` showed a `set <key> <value>` shape
  that never existed; `manual5.topics.characterFile.body` named 5 of 7 slots;
  and "All commands support autocomplete" was false. `manual.dyeSearch` said
  the results show categories (they show name and hex), and
  `preferences.filters.affectsHint` — the footer of `/preferences filters set`
  — still listed the deleted `/match`. The placeholders inside syntax lines
  are identifiers and are no longer translated. Harmony-type, color-wheel
  and dye-category names in the manual are now core's own in every locale
  (TERM-001: core owns that vocabulary, and Discord's picker and the cards
  print it) — Korean harmony names, Japanese / Korean / French wheel names and
  Japanese / French / Korean / Chinese category names had all differed from
  what the picker shows. From the pre-merge review (2026-09-19): the 📸 topic
  says the `/extractor image` card lists matches for the five largest colors
  only (its bar carries them all); the French Character File topic names the
  card's real off-grid badge (`HORS G.`, not "HORS GRILLE"); six German lead
  sentences use the file's imperative ("Ordne", "Miss", "Zeige") like their
  neighbors; and the Korean preset range reads `3~6` like the file's others.

### Added

- `manual.*` entries for the seven commands `/manual` never named —
  `comparison`, `contrast`, `accessibility` (which also names `/a11y`),
  `budget`, `presetBrowse` / `presetShare` / `presetFavorite`, `changelog`,
  `stats` — plus the `manual.analysis` and `manual.community` section titles.

### Removed

- The `manual.autocompleteNote` locale string ("All commands support
  autocomplete for dye names" — false for 6 of the 17 commands, and a
  duplicate of `manual.tips.autocomplete`). Its only reader was
  discord-worker's `/manual`; locale strings are data, not typed exports.
  The overview descriptions were also tightened: with seven embeds the French
  reply passed Discord's 6,000-character message cap.

### Changed

- `dye-info.ts`'s `marketValue()` now derives the MKT row's item ID through
  core's `getMarketItemID(dye)` instead of re-implementing the Patch 7.5
  consolidation gate in this package (REFACTOR-005). Internal only — the
  rendered value is unchanged for all 125 dyes.

## [4.2.0] - 2026-09-05

### Added

- `HarmonyInput.wheel` — an optional `ColorWheelId` (`@xivdyetools/types`) that
  `executeHarmony` passes through to core's `generateHarmonySlots`, plus
  `getLocalizedColorWheelName` for rendering the choice on the card and in embeds.
  The `/harmony` share URL now carries `&wheel=` when a non-default wheel was used.
  The value is normalized at the boundary with core's `normalizeColorWheelId`: an
  unrecognised id falls back to `rgb` **and warns** through `input.logger` instead of
  reaching `generateHarmonySlots`, whose `RangeError` the surrounding `catch` used to
  report to the user as `GENERATION_FAILED` — a typo'd wheel looked like a render bug.

### Deprecated

- `HarmonyInput.harmonyOptions` is **deprecated** in favor of `wheel` — its `colorSpace`
  field has been **ignored since PR #159**, and `executeHarmony` no longer even reads it
  (the `void harmonyOptions;` placeholder is gone); every surface shares core's
  `generateHarmonySlots`. The field remains on the input type only so an existing caller
  that still sets it is not a type error; use `wheel` instead.

## [4.1.0] - 2026-09-04

### Changed

- **`/comparison`'s duel readout prints `ΔEOK2`, not `ΔEOK`**, and the `/manual`
  matching-methods topic names it that way in all six locales. The metric became
  ΔEOK2 in `@xivdyetools/core` 5.1.0 (CSS Color 4 §20.4 — `a` and `b` scaled by 2),
  so the old tag named a formula the suite no longer runs, beside a number on a
  different scale. The abbreviated column vocabulary is otherwise unchanged — the
  duel still prints `RGB` and `DIST%` rather than core's wider `RGB DIST` and
  `DISTINGUISH %`, because those are width-constrained card columns.

## [4.0.0] - 2026-09-03

### BREAKING

- Requires `@xivdyetools/svg` **4.x**: `generatePresetSwatch` now takes required
  `authorLine` / `emptyLabel` and a `votesLabel` instead of `authorName` / `voteCount`.
- **15 locale keys removed** from all six files — `harmony.{complementary, analogous,
  triadic, splitComplementary, tetradic, square, monochromatic, invertedTetradic, compound,
  shades}` and `accessibility.{normalVision, protanopia, deuteranopia, tritanopia,
  achromatopsia}`. Anything reading them directly should call the new getters below.
  `harmony.title`, `harmony.baseColor` and `accessibility.allLenses` stay — they have no
  core counterpart.

### Fixed

- **The bot named harmonies and color-vision types differently from the rest of the
  product** (TERM-001). It resolved them through its own locale keys while web-app
  (`harmony-generator.ts`) and og-worker (`translator.ts`) both used `@xivdyetools/core`,
  so Split-Complementary was 分裂補色 in the app and スプリット補色 in the bot, Tetradic
  四色配色 vs テトラード, Protanopia 제1색맹 vs 적색맹, Normal Vision "Normales Sehen" vs
  "Normale Sicht". Eleven concepts disagreed across ja/ko/zh/de. PR #159 had already made
  core the single harmony *algorithm*; this makes it the single *vocabulary*, including in
  Discord's own command-choice picker.
- Japanese and Chinese mixed full-width `：` and half-width `:` for the same "label: value"
  shape — `有効なオプション` appeared both ways — so two adjacent bot messages punctuated
  the same sentence differently (I18N-012). Normalized to full width in 25 strings.
  Code samples inside backticks (`` `/preferences set language:ja` ``) keep their ASCII
  colons: the rewrite is backtick-aware.
- French `preferences.methods` / `.blendingModes` capitalized only `ciede2000` while every
  sibling was lowercase; en and de capitalize all. Aligned 10 entries (I18N-012).

### Added

- `getLocalizedHarmonyType()` and `getLocalizedVisionType()` — the core-backed getters the
  fix above routes through, alongside the existing `getLocalizedCategory` /
  `getLocalizedAcquisition`.
- `preset.cardVotes` (plural-aware via `tc()`) — the preset card's votes line, which used
  to be `${voteCount}★` and drew as tofu because no bundled font has U+2605 (FONT-002).

## [3.2.0] - 2026-09-03

### Fixed

- **`/harmony` no longer answers your own dye.** `preventDuplicates` defaulted to `false`
  here while the Harmony Explorer defaults it `true`, and core's `excludeItemIDs` was only
  consulted on the de-duplication branch — so the base dye was never actually excluded on
  the bot. `/harmony monochromatic` (one `[0]` offset, whose ideal is the base color)
  returned the base dye at ΔE 0 as its entire harmony. Fixed in core (4.2.0), and both
  `preventDuplicates` and `strictMatching` now default to what `DEFAULT_CONFIGS.harmony`
  defaults them to in the web app, which is the point of converging these surfaces at all.
- **`strict_matching` does something again.** The value was destructured and then discarded
  with `void`, so the registered Discord option was accepted and changed nothing; it is
  passed through as `usePerceptualMatching` now. `harmonyOptions` (`color_space`) stays
  discarded — `generateHarmonySlots` rotates hue in HSV and that IS the shared algorithm,
  so the option has been withdrawn from the command rather than left registered and inert.

### Changed — harmony convergence

- `/harmony` now selects dyes through `@xivdyetools/core`'s
  `generateHarmonySlots`, the web app's algorithm. It previously called a named
  `DyeService.find*Dyes()` per type; measured over all 125 dyes the two surfaces
  returned different dyes for 89–100 % of bases on every harmony type. The bot
  and the Harmony Explorer now answer the same question the same way.
- Dye filters apply to the **candidate pool** rather than to the finished list,
  so a slot answers "the nearest allowed dye to the ideal" instead of "the
  nearest allowed dye to one that was thrown away".
- An unrecognised harmony type is now refused with `NO_MATCHES` instead of
  silently falling through to a triadic card labeled with the unknown name.

### Added

- `compound` and `shades` harmony types, with localized names in all six
  locales. They exist because selection reads `HARMONY_OFFSETS` — a type is a row
  in that table, and no per-type finder method has to be written for a new one.

  **Deploying this needs a `register-commands` run**: the `/harmony type` choice
  list grows from 8 to 10.

## [3.1.0] - 2026-09-02

Deep-dive remediation, Sprint 19 (docs/audits/2026-09-02-deep-dive, REFACTOR-001,
first half). Minor bump: new exports, no behavior change to anything already
here.

### Added

**The locale layer both Discord bots were carrying privately.**
`apps/discord-worker/src/services/i18n.ts` and
`apps/moderation-worker/src/services/i18n.ts` each implemented `isValidLocale`,
`discordLocaleToLocaleCode`, the legacy `i18n:user:` reader and
`resolveUserLocale` — and moderation-worker declared its own `LocaleCode` union
and its own `SUPPORTED_LOCALES` on top. The copies drifted, and BUG-001 was the
result: only discord-worker's learned about the unified `prefs:v1:` preferences
blob, so a user who set their language through `/preferences` got every
moderation-bot string back in their Discord client locale — and could not
correct it, because that worker ships no language command. Both bots bind the
SAME production KV namespace, so there was never a reason for two readers of it.

`i18n/locale-resolution.ts` now owns it, exported from `@xivdyetools/bot-logic/i18n`:
`SUPPORTED_LOCALES`, `LocaleInfo`, `isValidLocale`, `discordLocaleToLocaleCode`,
`getLegacyLanguagePreference`, `resolveUserLocale`, plus the structural
`LocalePreferenceStore` and `LocaleResolutionLogger` (declared structurally so
this package still needs no `@cloudflare/workers-types` dependency — a real
`KVNamespace` satisfies the former).

`LOCALE_CODES` is also exported, and **`LocaleCode` is now derived from it**.
That closes the specific trap the audit named: moderation-worker declared the
union and the runtime array separately, and structural typing hid the gap, so
adding a seventh locale to the shared type would have compiled clean there and
been silently rejected at runtime. One list now feeds both.

### Fixed

**`discordLocaleToLocaleCode` returned a Function for an inherited key.** Both
forks looked the mapping up with `mapping[discordLocale] ?? null`, so
`'toString'` or `'constructor'` yielded `Object.prototype.toString` — from a
call declared `LocaleCode | null`, and `?? null` cannot catch it because the
inherited value is not nullish. Found by writing the first test this layer has
ever had; guarded with `Object.hasOwn`, the same fix FINDING-027 applied to help
topics.

Where the two copies disagreed, the louder behavior won:
`getLegacyLanguagePreference` takes an optional logger and reports a KV failure
(moderation-worker's copy did; discord-worker's swallowed it silently). It still
resolves rather than throwing — locale resolution runs on every interaction and
must degrade the language, never the interaction.

### Tests

37 new cases covering the whole priority order and every failure mode: the
unified blob, the legacy key, the Discord locale, the English default, an
unsupported language in either store, a malformed blob, and a KV that throws on
every read. Removing the unified-blob step — BUG-001 exactly — reddens them.
Between them the two forked copies had one suite, and BUG-001 lived in the gap.

## [3.0.1] - 2026-09-02

### Fixed — 2026-09-02 deep-dive audit, Sprint 5

- **`/dye info`'s "+n more" line means something now** (pkg-svg-bot-logic-09). The count was
  `pool.length - drawn` over a four-entry pool and three drawn columns — the constant **1**, on
  every card ever rendered, with the `: ''` arm beside it unreachable. A player reads "+1 more" as
  "one further dye is near this one" when 121 others were ranked and the fourth simply was not
  drawn. It now counts further dyes still inside the **CLOSE** band (ΔE2000 ≤ 10, the match ramp's
  second cut), which is the question someone reading that line is actually asking.

  The threshold is measured, not guessed: against the real 125-dye set the EXACT cut (5) admits
  nothing at all — the tightest fourth-nearest neighbor anywhere is Ink Blue / Jet Black at 5.41 —
  so it would only have swapped one constant for another. At 10, forty dyes carry the line with n
  between 1 and 6 and eighty-five omit it; at the LOOSE cut (20) it fires for 122 of 125 with n as
  high as 33, which is noise rather than information.

- **`getLocalizedHarmonyType`'s English fallback table removed** (pkg-svg-bot-logic-08). It could
  never run: the key map covers all eight `HarmonyType`s so the lookup always returned first, and
  even on a missing key `Translator.t()` yields the raw key rather than `undefined`. The
  near-identical table in `getHarmonyTypeChoices` **stays** — that one is live, and deliberately
  English, because it feeds Discord's autocomplete choices.

- **`capGradientRows` runs once per `/gradient`, not twice** (pkg-svg-bot-logic-11). The second
  call recomputed the whole merge → filter → sort to read a `merged` count the first had already
  returned.

### Fixed — 2026-09-02 deep-dive audit

- `resolveCssColorName` returns `null` for inherited object keys (BUG-011). A color
  named `constructor` or `__proto__` used to resolve to a function, so
  `/contrast dye1:constructor` threw inside the handler instead of answering with the
  localized "invalid color" message.

## [3.0.0] - 2026-08-29

### ⚠️ BREAKING — chara-name privacy

`/swatch` no longer displays a character's name anywhere. `executeSwatch` no longer reads `character.nickname` (Ktisis nickname) or an attachment filename fallback — both the PNG card's title and the embed `title` in every branch now render the neutral, localized `card.swatchTitle` ("Character swatch" / DE/FR/JA/KO/ZH equivalents) instead. `SwatchResult.character` also no longer carries `nickname` (typed as `Omit<ResolvedCharaCharacter, 'nickname'>`). Players routinely name `.chara` exports "Firstname Lastname.chara" and use their real name as a Ktisis nickname; neither ever reaches a message or the returned character record now. Requires `@xivdyetools/svg` ≥ 3.0.0.

| Removed | Replacement |
|---|---|
| `SwatchInput.fileName?: string` | dropped — no replacement; the renderer never took a name |
| `SwatchResult.character: ResolvedCharaCharacter` | `character: Omit<ResolvedCharaCharacter, 'nickname'>` |

**Migration:** stop passing `fileName` into `SwatchInput`; if a caller read `result.character.nickname`, it must stop — the field is no longer present on the type or the runtime object.

### Fixed — 2026-08-29

- **`/dye` cards link somewhere real.** The share line was `https://xivdyetools.app/dye?stain=<stainID>`, but the web app has no `/dye` page and its share grammar reads `dye` / `dyes`, never `stain` — the link opened the app with nothing selected. It now points at the Comparison tool, the app's single-dye view: `https://xivdyetools.app/comparison?dyes=<stainID>`.
- The bot UI strings for `/preset` dye counts say "at least 3" / "3–6" in all six locales (presets-api 5.0 bounds; the bot enforced 2–5 before).

### Added — 2026-08-29

- **Every dye input accepts an id as well as a name.** `parseDyeIdInput` reads a bare number as a stainID (1–254) or a legacy item id (≥ 5729 — the ranges are disjoint), and `searchDyesByName`, `findDyeByName`, `resolveColorInput` and `resolveDyeInput` all route through it, so a dye option can carry a stainID (what the Discord autocomplete now sends), a legacy item id (what 4.x habits type), or a name in any of the six locales. `resolveColorInput` checks the id before hex, so `'101'` is Pure White while `'#101'` stays the color — a bare 3-digit hex shorthand without `#` was the one ambiguity and it resolves in the id's favor.

## [2.1.0] - 2026-08-21

### Changed — 2026-08-22 (`/changelog` is bot-scoped)

- Locale strings `changelog.title` and `commands.changelog.description` (all six locales) now say the notes are the Discord bot's own — discord-worker's `/changelog` renders `apps/discord-worker/CHANGELOG-laymans.md` instead of the product-level root file. The zh description stays inside the SC font subset (`font-coverage.test.ts`).

### Added — 2026-08-21 security audit (FINDING-019)

- `escapeDiscordMarkdown()`, `sanitizeEmbedText(text, maxLength?)` and `ALLOWED_MENTIONS_NONE` (`src/discord-markdown.ts`): one sanitizer for every user-sourced string that lands in a bot-authored Discord message/embed — strips control / zero-width / bidi characters, collapses whitespace, defuses `@everyone` / `@here` / `<@…>` mentions, escapes inline markdown and masked links, caps length with an ellipsis. Both bots adopt it in their 2026-08-21 releases instead of re-implementing it.

### Added — 2026-08-20 i18n audit remediation

- `Translator.tc(key, count, vars?)` — count-aware lookup of `<key>_one` / `<key>_other` (falls back to the bare key). All six locale files carry both forms for `card.swatchFootKey`, `gradient.steps`, `card.gradVerdict`, `card.gradKeyCut`, `dye.search.foundCount` (replaces `foundCountPlural`) and `errors.rateLimited` (F-09).
- `searchDyesByName(query, locale)` / `findDyeByName(name, locale)` — English-or-localized dye lookup; `resolveColorInput` gains `options.locale`, `resolveDyeInput(input, locale)` (F-02).
- Every `execute*` input accepts `logger?: TranslatorLogger`, passed to `createTranslator` (F-13).
- ~160 new UI keys ×6 locales (`errors.*`, `copy.*`, `preset.*`, `preferences.*`, `stats.*`, `commands.<name>.description`, `budget.*`, `card.perDe`, `accessibility.allLenses`); the orphan gate enumerates the new template-key namespaces and a **reverse gate** now fails when a `t()`/`tc()` call site names a key en.json lacks (F-01).

### Fixed

- Twelve `execute*` failure paths returned hardcoded English `errorMessage` strings (F-06); `/dye info` MKT row uses `CONSOLIDATED_DYES[].names[locale]` (F-10).

## [2.0.0] - 2026-08-16

> **1.4.0 and 1.5.0 were never published to npm** (the registry has 1.3.0). This release ships everything from those two entries — the `/i18n` subpath and the `inverted-tetradic` harmony type — together with the 5.0 command rewrite below. Consumers upgrading from 1.3.0 should read all three entries.

The 5.0 bot release: every `execute*` now renders a card from `@xivdyetools/svg` 2.0.0's frame system, embeds collapse to one line (the PNG is self-contained; nothing is printed twice and no instruction is ever burned into an image), distances are ΔE2000 throughout, and two new commands (`/contrast`, `/swatch`) join the roster while `/match` leaves it. Consumers on the branch: `apps/discord-worker` 5.0.0, `apps/stoat-worker`.

### ⚠️ BREAKING

- **`executeMatch` removed** with `MatchInput`, `MatchResult`, `MatchEntry` (`commands/match.ts` deleted). The v4 `/match` command is gone; color → dye matching now lives in the `/extractor color` sheet, which discord-worker drives directly against `@xivdyetools/svg`'s `generateNearestSheet`.
- **`executeAccessibility` is pair-based and routes on `vision`.** `AccessibilityInput.visionTypes?: VisionType[]` is replaced by `vision?: VisionType | 'all'` (a named lens → 13D, `'all'`/absent → 13E, a single dye → 13H regardless); `dyes` takes one or two entries (the 3–6 dye contrast matrix moved to `executeContrast`); new `theme` and `commandLabel` (`'/ACCESSIBILITY'` or `'/A11Y'` — the chip prints what the user typed). `AccessibilityResult.mode` is now `'lens' | 'all' | 'solo'` (was `'simulation' | 'contrast'`). `VISION_TYPES` gains `'achromatopsia'` as a full member.
- **`RandomResult.dyeInfos` removed** (its `RandomDyeInfo` type left `@xivdyetools/svg`); `dyes` and `title` remain. `RandomInput.count` is clamped to `ROW_CAP` (5).
- **`GradientStepResult` no longer extends svg's deleted `GradientStep`** — it is now `{ hex, dyeName?, dyeId?, dye?, distance }` with `distance` a ΔE2000 (was raw RGB). `GradientResult` gains `omittedRows`.
- **`MixerResult` reshaped**: gains `svgString` (the 12F sweep card — the mixer's first image) and `sweep: MixerSweepStop[]`; `matches[].distance` is ΔE2000 (was raw RGB). `blendedHex` / `matches` still describe the 50 % blend for adapters that surface a single color.
- **`HarmonyResult` / `DyeInfoResult` / `ComparisonResult` embeds are one line** — `embed.description` is now a share URL (`/dye?stain=…`, `/harmony?dye=…&harmony=…`) or the closest-pair line; the per-dye lists, `footer` strings and the `dye.info.detailedInfo` copy are gone. Adapters that parsed the description must stop.
- **Every card-producing input gains `theme?: 'dark' | 'light'`** (`HarmonyInput`, `DyeInfoInput`, `RandomInput`, `GradientInput`, `MixerInput`, `ComparisonInput`, `AccessibilityInput`, `ContrastInput`, `SwatchInput`) — pass the user's stored preference; the default is dark.
- **Locale namespaces removed** (×6): `match`, `favorites`, `collection`, `language` — the v4 commands they served were deleted. `matchImage` / `matchImageHelp` stay for the live `/extractor image` and `/manual` topic.
- **Dependencies**: `@xivdyetools/bot-i18n` and `@xivdyetools/color-blending` are no longer dependencies (absorbed into `@xivdyetools/bot-logic/i18n` and `@xivdyetools/core/blending`); the package now depends only on `@xivdyetools/core`, `@xivdyetools/svg` and `@xivdyetools/types`. Requires `@xivdyetools/svg` ≥ 2.0.0 and `@xivdyetools/core` ≥ 4.0.0.

**Migration:** import the translator from `@xivdyetools/bot-logic/i18n`; drop `executeMatch` call sites; pass `theme` from preferences into every `execute*`; render `result.svgString` for the mixer as well; read `AccessibilityResult.mode` against the new union; and re-run `register-commands` (the Discord schema for `/accessibility`, `/budget`, `/swatch`, `/preferences` and the new `/contrast`, `/a11y`, `/changelog` changed — see the discord-worker changelog).

### Added

- **`executeContrast`** (`commands/contrast.ts`) — the new `/contrast` command (WCAG 1.4.11): 2–4 dyes → every pair once, worst first, `contrastRatio` from svg/core; the pair count routes the frame (13A one pair / 13B ledger / 13C·1 log-axis plot). Bands are named by their ratio — AA/AAA letter grades left the bot. Types `ContrastInput`, `ContrastDyeInput`, `ContrastResult`.
- **`executeSwatch`** (`commands/swatch.ts`) — the new `/swatch` command over a `.chara` character file: core's `parseCharaFile` + `resolveCharaColors` (lazy `CharacterColorService`), live slots only, merged eyes as one row (`+LR`) or heterochromia as two (`+L` / `+R`), OFF GRID detection (index color vs live float), the lip's composited blend, full-scan ΔE2000 matching, `order: 'slots' | 'hardest'` (past five live slots the SAFEST match drops so both orders show the same rows), and `slot:` routing to the 14J·2 nearest sheet with that slot's color as target. The embed carries what the PNG leaves out (off-grid hex pairs, lip raw-vs-blend, gear-dye stainIDs, dropped slots). Types `SwatchInput`, `SwatchSlotOption`, `SwatchResult`. Tests run on core's vendored `.chara` fixture corpus (`commands/__fixtures__/chara-fixtures.ts`).
- **Gradient**: `capGradientRows(steps)` (exported) — the R1 cap in three stages shared by both 12H frames: merge adjacent same-dye steps (range lead, worst ΔE), drop rows at ΔE 0.0 by value never by position (a bare-hex endpoint stays), then keep the five widest gaps in step order with the omitted count in the embed. Stage 0 (12H·4): ≥ 4 steps resolving to ≤ 2 rows collapses the card to the verdict frame (`card.gradVerdict`).
- **Mixer**: `MIXER_SWEEP_RATIOS = [25, 40, 50, 65, 80]` and `MixerSweepStop` — the sweep replaces the hard-coded midpoint; the best landing is flagged `best: true` and named in the embed.
- **Harmony**: ideal hues per type derived via `ColorService.rotateHue` (an internal per-type offset table), each found dye paired with its nearest ideal, the slot's angle label (`-30` reads as `330°`), each slot scored in the **chosen** matching method (not always ΔE2000), and the weakest-slot verdict composed as `angle · name · value` (a label overran the row in German). Base dye stainID share URL in the embed.
- **Dye info**: nearest-4 by ΔE2000 over the non-Facewear pool (three drawn, "+1 more"), localized SRC value (acquisition · price · currency via the new helpers), MKT value naming the consolidated Spectrum item + itemID (`CONSOLIDATED_DYES`), stainID on the card and in the share URL.
- **Comparison**: seven readouts for the two-dye duel (ΔE2000 / ΔEOK / ΔE76 / REDMEAN / RGB / DIST% / RATIO), `abbreviateDyeName` from core for the four-dye axes, `stainID` in the meta line; the embed names the closest pair.
- **Localization**: `getLocalizedAcquisition(acquisition, locale)` and `getLocalizedCurrency(currency, locale)` (core `TranslationProvider` wrappers, same per-locale instance cache as `getLocalizedDyeName`). `ResolvedColor` carries `stainID` (dye emojis are stainID-keyed end to end).
- **i18n** (`/i18n` locales, ×6, authored per language): the `card.*` namespace (93 keys — chip labels STAIN/SRC/MKT/NEAREST, tier words, ideal/found/band keys, gradient verdict/legend, mixer ratio key, a11y lens/shift/separation labels + `a11yVerdict` / `worstNote`, contrast RATIO/bands/floor/plot keys, comparison tags/keys, budget ledger `lTarget` / `lBoardOnly` …, swatch slot shorts / OFF GRID / `footKey`, `derivedNote`); `accessibility.achromatopsia`; `harmony.invertedTetradic`; `preferences.keys.theme` + `preferences.errors.invalidTheme`; `firstRun.*`; `changelog.*` (the new `/changelog` command); `manual5.*` (five new `/manual` topics with learn-more leads); `about.dyes` / `builtOn` / `attribution` / `removedTitle` / `removedBody`; `previewImage.*` + `webhook.previewImagePending` (moderator review of preset preview images).
- **Tests**: new suites for `/contrast`, `/swatch`, gradient/harmony branch coverage, fallback branches and uninitialised-locale paths; coverage 94.6 % → 96.9 % statements with thresholds at the 90 % baseline.

### Changed

- **Dead-code gate wired into `lint`** (2026-08-18 audit follow-up 6). `pnpm run lint` now ends in `lint:dead` (`knip --directory ../.. --workspace packages/bot-logic`) against the repo-root `knip.jsonc`, with `includeEntryExports` on: a barrel export (`src/index.ts`, `src/i18n/index.ts`) that no workspace imports fails the lint unless its specifier carries a `/** @public */` JSDoc tag. 31 specifiers were tagged — the `*Input`/`*Result` contract types plus `HARMONY_TYPES`, `getHarmonyTypeChoices`, `VISION_TYPES`, `isValidDiscordSnowflake`, `isValidHex`/`normalizeHex`, `getLocalizedCurrency`, `LocaleData`, `TranslatorLogger`. Comments only — no runtime change.
- **`executeHarmony` / `executeGradient` default `matchingMethod` is `DEFAULT_MATCHING_METHOD` (ΔE2000)**, not `'oklab'` — the two places bot-logic still carried the retired v4 default. A caller that passes nothing now gets the suite default (the discord-worker handlers pass an explicit method anyway); `MixerInput.matchingMethod` doc corrected to match its real ΔE2000 default
- All `execute*` distances are ΔE2000 via `ColorService.getDistanceForMethod` (`getColorDistance` / `getMatchQualityInfo` in `color-math.ts` remain exported but no command uses them any more).
- `executeHarmony`, `executeDyeInfo`, `executeRandom`, `executeGradient`, `executeMixer`, `executeComparison`, `executeAccessibility` call the 5.0 generators (`generateHarmonyCard`, `generateDyeInfoCard` 11B, `generateRandomDyesGrid` 11B, `generateGradientCard`, `generateMixerCard`, `generateComparisonCard`, `generateA11yCard`) with translated `labels` and the user's `theme`.
- Accessibility simulation stays the Brettel path; separation is ΔE2000 between the **simulated** colors; the verdict sentence rides the embed (where it does not cost a lens row).
- `MODERATOR_IDS` grammar (`parseModeratorIds` / `isModeratorId` / `isValidDiscordSnowflake`) is unchanged and remains the single parser for both bot workers.
- Docs: `CLAUDE.md` / `README.md` synced to the 5.0 command list (`contrast.ts`, `swatch.ts`; `match.ts` gone) and the Tier 1 dependency set.

### Removed

- `commands/match.ts` (+ tests) and its barrel exports; the emoji match-quality labels in mixer/gradient embeds; the multi-line embed builders in every command; the `match` / `favorites` / `collection` / `language` locale namespaces.

### Removed (2026-08-18 dead-code audit)

- **245 unread keys pruned from all six `/i18n` locale files** (621 → 376 leaf keys each immediately after this task's prune; 374 once Task 7's later `meta.flag`/`meta.nativeName` trim is folded in; key-set parity preserved) — 209 orphans (never referenced outside a test file, across `packages/bot-logic/src`, `packages/svg/src`, `apps/discord-worker/src`, `apps/stoat-worker/src`) plus 36 test-only keys (referenced only from a test's mock translation table). Whole namespaces removed: `swatch.*` (37 — the 4.x `/swatch color|grid` shape, superseded by the `.chara`-driven 5.0 `/swatch`), `stats.*` (31 — controller ruling: `/stats` stays hard-coded English, not localized), `paletteGrid.*` (9), `preferences.descriptions.*` (14); `budget.*`, `mixer.*`, `preset.*`, `common.*`, `comparison.*`, `extractor.*` trimmed to their live subset. See `docs/audits/2026-08-18-discord-worker-dead-code/findings/DEAD-011.md`.
- Matching dead entries removed from test mock tables: `about.test.ts`'s `about.cmd.*` (17 keys, incl. the already-deleted v4 `/match`, `/favorites`, `/collection`, `/language`, `/stats`) and `about.categories.userData`; 14 `accessibility.*` mocks + `comparison.fails`/`comparison.title` in `accessibility.test.ts`/`comparison.test.ts`; `dye.random.descriptionUnique` in `dye.test.ts`; `preset.moderation.accessDenied` in `preset.test.ts`.
- `meta.locale` / `meta.name` / `meta.flag` / `meta.nativeName` were **kept at the time** (unlike the rest of the test-only/orphan set) — the whole `meta` block was required by `LocaleData` and asserted by `locales.test.ts`'s "valid meta block" check; `meta.flag` / `meta.nativeName` became genuinely dead once `Translator.getMeta()` itself was removed — see Task 7 below.
- New gate: `src/i18n/__tests__/locale-orphans.test.ts` — fails if any `en.json` key is unreachable (literal scan over the same four consumer trees, plus an explicit enumeration of the dynamic keys those trees build at runtime rather than a prefix allowlist: `accessibility.${lens}` for each of bot-logic's own `VISION_TYPES`, `preferences.keys.${key}` for discord-worker's `PREFERENCE_ORDER` plus the separate `filters` key, `manual5.topics.${topic}.{name,body}` for discord-worker's `TOPIC_KEYS`, and the exact `meta.locale`/`meta.name`) and asserts key-set parity across all six locales, so this class of drift cannot regrow silently.

### Removed (2026-08-18 dead-code audit, Task 7 — Wave 3a)

- **`color-math.ts` deleted** (DEAD-012, +its test, +3 barrel lines): `getColorDistance` / `getMatchQualityInfo` / `MatchQualityInfo` were a dead delegate to core's `ColorService.getColorDistance` / `classifyMatchDistance` — zero non-test callers (the docblock's "used by match, mixer, and gradient" claim was false; `/match` left the bot in 5.0 and neither mixer nor gradient imported it). `apps/discord-worker/src/handlers/commands/gradient.ts`'s inline quality ladder (distinct, off-by-one thresholds — `<10`/`<25`/`<50` vs. core's inclusive `<=10`/`<=25`/`<=50`) now calls `classifyMatchDistance` from `@xivdyetools/types` directly through a small `quality.*` locale-key map, so the bot and web app agree on match-quality boundaries; the `quality.*` keys stay live via that map.
- **`MixerResult` reshaped** (DEAD-013): `matches` (the "legacy shape" 50%-blend nearest-dye list), `blendedHex`, `inputDyes`, `MixerMatch`, and `MixerInput.count` are gone — `apps/discord-worker/src/handlers/commands/mixer-v4.ts` only ever read `svgString`/`embed`, and the `count`-sized extra nearest-dye search loop was pure wasted work per `/mixer` call. `sweep: MixerSweepStop[]` is kept (it feeds the 12F card's rows). discord-worker's own `count` resolution (`resolveCount`/`explicitCount`) and the `/mixer` command's `count` schema option are removed with it (the option existed solely to feed the deleted loop); the general `/preferences set count` preference (`resolveCount`, `PREFERENCE_DEFAULTS.count`, `UserPreferences.count`, `PreferenceKey`) is untouched — it is a separate, generically-documented preference outside this finding's scope, now simply without a production reader.
- **`Translator.getMeta()` deleted** (0 callers) along with `meta.flag` / `meta.nativeName` from `LocaleData` and all six `/i18n` locale files (`meta.locale` / `meta.name` are kept — `locales.test.ts`'s "valid meta block" check and the orphan gate's `META_KEYS` allowlist were narrowed to match, key-set parity preserved across all six locales).
- **3 redundant core-type re-exports removed from `src/index.ts`**: `HarmonyColorSpace`, `BlendingMode`, `MatchingMethod` — every consumer already imports them from `@xivdyetools/core` / `@xivdyetools/core/blending` directly. The matching pure pass-throughs in `commands/harmony.ts` (`export type { HarmonyColorSpace }`) and `commands/gradient.ts` (`export type { MatchingMethod }`) are deleted too (`commands/mixer.ts`'s `export type { BlendingMode, ResolvedColor }` is kept — `mixer.test.ts` imports `BlendingMode` from it directly).
- The `@xivdyetools/test-utils` devDependency removal (also listed in DEAD-013) shipped in Task 6.

### Removed (2026-08-18 dead-code audit, Task 13 — Wave 4a)

- **DEAD-037**: `commands/accessibility.ts`'s local `VISION_TYPES` (the 4 simulated colorblind lenses, typed against `@xivdyetools/svg`'s `VisionType`) gains a compile-time bidirectional check against `@xivdyetools/types`' 5-member `VisionType` union minus its `'normal'` baseline, so the two cannot silently drift apart. No data moved — the register's two `VISION_TYPES` copies (here and web-app's `accessibility-tool.ts`) have different element shapes and one excludes the baseline lens, so they were never a byte-identical duplicate to consolidate into a shared table.

## [1.5.0] - 2026-08-01

### Added

- `inverted-tetradic` harmony type on the `/harmony` command (mirror rectangle of tetradic, via core's new `findInvertedTetradicDyes`) with localized labels in all six bot locales. Requires re-running the slash-command registration to publish the new choice.

## [1.4.0] - 2026-07-30

Monorepo 2.0 Tier 1 package consolidation.

### Added

- Absorbed `@xivdyetools/bot-i18n` v1.2.1: the `Translator` engine, `LocaleCode` types, and the six bot-UI locale files now live at `@xivdyetools/bot-logic/i18n`. The standalone `@xivdyetools/bot-i18n` package is retired — the API is identical, only the import specifier changes.

## [1.3.0] - 2026-07-19

2026-07-18 audit remediation (Sprints 4 & 5).

### Added

- **`moderators` module** (BUG-073 / REFACTOR-010 partial): `parseModeratorIds` (whitespace/comma separators + Discord snowflake validation), `isModeratorId`, `isValidDiscordSnowflake` — one shared MODERATOR_IDS grammar consumed by both discord-worker and moderation-worker, ending the parser drift that could silently lock all moderators out.

### Changed

- **REFACTOR-004**: `getMatchQualityInfo` delegates to the shared `classifyMatchDistance` from `@xivdyetools/types`; emoji display metadata stays local.
- Match results are sorted by the displayed metric (Sprint 4) so the ordering shown in embeds matches the deltas printed on them.

## [1.2.0] - 2026-04-03

### Added

- `dyeFilters?: DyeTypeFilters` optional parameter on `MatchInput`, `HarmonyInput`, `GradientInput`, and `MixerInput` interfaces
- Dye filtering applied in all 4 execute functions when filters are provided
- 8 unit tests for filter integration

---

## [1.1.2] - 2026-03-01

### Added

- `@xivdyetools/types` as explicit dependency — previously relied on transitive resolution through `@xivdyetools/core`

### Changed

- Migrate `Dye` type imports across 8 files from `@xivdyetools/core` to `@xivdyetools/types`; `HarmonyOptions` and `HarmonyColorSpace` remain on core (DEAD-047 Phase 2)
- Remove `baseName` from `generateHarmonyWheel()` call — option removed from `@xivdyetools/svg` (DEAD-081)

## [1.1.1] - 2026-03-01

### Changed

- Removed `resolveCssColorName` from barrel export — internal helper, not part of public API (DEAD-036)
- Marked `HARMONY_TYPES` and `VISION_TYPES` constants as `@internal` (DEAD-037)
- Marked `EmbedData`, `EmbedField`, and `ResolveColorOptions` types as `@internal` (DEAD-038–040)
- Cleaned up stale REFACTOR-001/002 comment markers from `color-math.ts` and `index.ts` (DEAD-041)

## [1.1.0] - 2026-02-21

### Added

- Comprehensive test suite — 193 tests across 10 files covering input resolution, CSS colors, localization, and all 8 commands
- **REFACTOR-001**: New `color-math.ts` shared utility module with `getColorDistance()` delegating to `ColorService.getColorDistance()` from core
- **REFACTOR-002**: New `getMatchQualityInfo()` with consistent tiers and i18n key lookup, plus 9-test suite

### Changed

- **REFACTOR-001**: Consolidate duplicated `getColorDistance()` across match, mixer, and gradient commands into shared `color-math.ts`
- **REFACTOR-002**: Consolidate duplicated match quality thresholds across match, mixer, and gradient commands into shared `getMatchQualityInfo()`

## [1.0.0] - 2026-02-18

### Added

- Extracted platform-agnostic command logic from the Discord worker into a shared package
- `executeDyeInfo` — dye info card generation (SVG + embed data)
- `executeRandom` — random dyes grid generation
- `executeHarmony` — color harmony wheel with 7 harmony types
- `executeGradient` — gradient bar between two colors with configurable interpolation
- `executeMixer` — color blending with 6 modes (RGB, LAB, OKLAB, RYB, HSL, Spectral)
- `executeMatch` — find closest dyes to a target color
- `executeComparison` — side-by-side dye comparison grid
- `executeAccessibility` — colorblind simulation + WCAG contrast matrix
- Input resolution: `resolveColorInput`, `resolveDyeInput`, `isValidHex`, `normalizeHex`
- CSS color name resolution (148 standard CSS colors)
- Localization helpers: `initializeLocale`, `getLocalizedDyeName`, `getLocalizedCategory`
- Shared `EmbedData` / `EmbedField` types for platform-agnostic embed construction
- All commands return discriminated unions (`{ ok: true; ... } | { ok: false; error; errorMessage }`)

