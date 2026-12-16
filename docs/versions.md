# Version Matrix

**Isolated release preparation:** these versions describe this candidate source. Package publication, app deployment and production activation remain held.

**Single source of truth for all XIV Dye Tools project versions**

*Last Updated: November 15, 2026*

> **Versions below match each project's `package.json` in this checkout** and are checked
> against it by `pnpm docs:check-versions` (`scripts/check-doc-versions.ts`, run in CI), so
> this table cannot silently drift again. The 5.0 wave merged to `main` on 2026-08-28
> (PR #123). Registry checks on 2026-10-31 returned, for all seven published packages, the
> versions `main` held that day: types 3.3.0, logger 2.3.0, auth 2.0.2, worker-kit 1.5.0,
> core 5.15.0, SVG 4.4.0 and bot-logic 4.11.0. The newer package versions below are prepared in this
> candidate source and stay unpublished until each is released after the change that bumped it
> merges;
> Actions → **"Publish Packages to npm"** publishes whatever differs from the registry, so check
> there rather than trusting this sentence to stay current. Merging to
> `main` is the release — see [Release Process](developer-guides/release-process.md) and the
> per-workspace `CHANGELOG.md` files for what each version contains.
>
> Workspace apps bundle local package source, so merging a package change deploys every app
> whose production path filter lists that package, whether or not the package is on npm yet.
> Pushes to other branches can also update the shared web, Discord and OpenGraph betas; the
> flat `codex/release-cut-*` refs are excluded.

---

## Current Versions

### Core Applications

| Project | Version | Package Name | Platform | Status |
|---------|---------|--------------|----------|--------|
| **Web Application** | v5.23.2 | `xivdyetools-web-app` | Cloudflare Pages | Active |
| **Discord Bot** | v5.10.1 | `xivdyetools-discord-worker` | Cloudflare Workers | Active |
| **Image Worker** | v1.3.5 | `xivdyetools-image-worker` | Cloudflare Workers | Active |
| **Moderation Bot** | v1.9.2 | `xivdyetools-moderation-worker` | Cloudflare Workers | Active |
| **OAuth Worker** | v3.2.2 | `xivdyetools-oauth-worker` | Cloudflare Workers + D1 | Active |
| **Presets API** | v2.9.0 | `xivdyetools-presets-api` | Cloudflare Workers + D1 + R2 | Active |
| **Public REST API** | v0.21.5 | `xivdyetools-api-worker` | Cloudflare Workers + KV | Active |
| **OpenGraph Worker** | v2.12.5 | `xivdyetools-og-worker` | Cloudflare Workers | Active |
| **Stoat Bot** | v0.3.5 | `xivdyetools-stoat-worker` | Node.js | Parked — no active investment |
| **Universalis Proxy** | — | merged into `xivdyetools-api-worker` (`/universalis` + `/api/v2` compat) | Cloudflare Workers | Merged 2026-07-31 |
| **API Documentation** | — | merged into `xivdyetools-api-worker` (`docs/`, Workers Static Assets) | Cloudflare Workers | Merged 2026-07-31 |

### Shared Packages

| Package | Version | Package Name | Platform | Status |
|---------|---------|--------------|----------|--------|
| **Core** (incl. `/blending` + schema-v2 data) | v6.0.2 | `@xivdyetools/core` | npm | Active |
| **Types** | v3.3.0 | `@xivdyetools/types` | npm | Active |
| **Auth** (incl. `/encoding`) | v3.0.0 | `@xivdyetools/auth` | npm | Active |
| **Logger** | v2.4.0 | `@xivdyetools/logger` | npm | Active |
| **Worker Kit** (middleware + `/rate-limiter`) | v1.6.1 | `@xivdyetools/worker-kit` | npm | Active |
| **SVG** | v4.4.2 | `@xivdyetools/svg` | npm | Active |
| **Bot Logic** (incl. `/i18n`) | v5.1.1 | `@xivdyetools/bot-logic` | npm | Active |
| **Test Utils** | v3.0.0 | `@xivdyetools/test-utils` | workspace-private | Active (never published) |

### Deprecated

| Project | Last Version | Replacement |
|---------|--------------|-------------|
| xivdyetools-discord-bot | Archived | xivdyetools-discord-worker |
| @xivdyetools/crypto | v1.1.2 | `@xivdyetools/auth/encoding` (2026-07-30) |
| @xivdyetools/bot-i18n | v1.2.1 | `@xivdyetools/bot-logic/i18n` (2026-07-30) |
| @xivdyetools/color-blending | v1.1.0 | `@xivdyetools/core/blending` (2026-07-31) |
| @xivdyetools/rate-limiter | v1.5.0 | `@xivdyetools/worker-kit/rate-limiter` (2026-07-31) |
| @xivdyetools/worker-middleware | v1.2.0 | `@xivdyetools/worker-kit` (2026-07-31) |
| xivdyetools-maintainer | v1.0.3 | Manual workflow — `docs/maintainer/adding-dyes.md` (2026-07-31) |
| xivdyetools-universalis-proxy | v1.5.0 | `xivdyetools-api-worker` `/universalis` routes (2026-07-31) |

---

## Version History

### @xivdyetools/core

| Version | Date | Highlights |
|---------|------|------------|
| v6.0.2 | Nov 2026 | Coalesce single-price lookups through slow cache writes and refresh prices when eviction fails |
| v6.0.1 | Nov 2026 | Faster k-means assignment in `PaletteService` (per-cluster sums, squared-distance ranking on byte input) with identical `extractPalette` results, pinned by a seeded parity test against the previous implementation; no API or output change |
| v6.0.0 | Oct 2026 | Conditional Core 6 source: retire the six deprecated legacy character APIs and executable host parity half while preserving live contracts and all 261 library cases; registry/publication/consumer acceptance held |
| v5.16.0 | Oct 2026 | A-CORE remediation: legacy character APIs deprecated for core 6 after release/acceptance gates; shared limit and nine live types relocated with unchanged exports; imported labels preserve surrogate pairs within 256 UTF-16 units; GPOSERS newline joining made linear with unchanged output; facade docs and xivcharakit attribution refreshed; German and French dye names from XIVAPI's `Stain.Name` (e-02, from #390: 118 German wording and 125 French capitalization changes) |
| v5.15.0 | Oct 2026 | `.chara` import on `xivcharakit@0.1.0-beta.4` (exact pin): `inspectCharaForTools` / `resolveCharaForTools` / `resolveCharaWithProvider` / `createCharaPaletteProvider` and the `ImportedCharaCharacter` projection (with `indexGap`; `resolveCharaWithProvider` takes a palette provider and never reaches the palette tables), additive beside the legacy parser and resolver. Adopted by web 5.16.0 and Discord 5.9.0 |
| v5.14.0 | Oct 2026 | `MAX_CHARA_FILE_BYTES` (8,192): the largest `.chara` file the web app and the bot accept, enforced by them on the original bytes (2026-10-15 import review). Exports without an attached image measured 1,837–2,777 bytes; the corpus's one larger file carried an image attached in Anamnesis (3,128,021 bytes) |
| v5.13.0 | Oct 2026 | `.chara` error messages are bounded (2026-10-15 import audit, FINDING-002): a value is quoted only up to 64 characters, otherwise described by kind and size, and nothing walks it, so a nested palette index that fits in 8 KiB no longer overflows the stack and a 1 MiB Tribe value no longer becomes a 1 MiB message. A float color string over 128 characters is refused before it is split |
| v5.12.0 | Oct 2026 | `gposersOmittedSlots` + `CHARA_OFF_HAND_MAIN_CATEGORIES`: the GPOSERS list leaves out invisible pieces (an Emperor's New twin in the family; the Gloves and, unless the character is known female, the Robe are kept) and an Off Hand under a main hand outside ItemUICategory 2/6/8/12–32 even/113; unknown keeps the slot. Corpus, with the callers' `viaMainHand` skip: 2,765 invisible slots and 357 more off-hands (354 by this rule, 3 a crafting tool's own model) leave the list across 913 of 1,093 files |
| v5.11.0 | Oct 2026 | `defaultCharaTwin` prefers a twin with a known acquisition line: passes → dyeable → any Grand Company → not Dated → has a line → more dye channels → lowest row; when nothing passes, the lowest judged twin with a line, else the lowest row. Over the 1,093-file `.chara` corpus (api-worker 0.18.1's table) the default names an unsourced piece on 103 of 10,875 slots, down from 469 |
| v5.10.0 | Oct 2026 | 2026-10-04 remediation, Sprint 13 — a gray input keeps the other color's hue in an HSL mix (BUG-035); palette extraction returns only colors the image holds (BUG-036); the locale build checks dyes and facewear against their CSVs before writing (BUG-128, BUG-130); character-creation sheet names follow the game clients (TERM-021); `DyeDatabase.initialize` throws on an empty or colliding payload (BUG-136); text color by real contrast (BUG-134); parser, search, cache and harmony-pin fixes (BUG-129, BUG-131 to BUG-133, BUG-135, BUG-137) |
| v5.9.0 | Oct 2026 | `APIService.getPricesForDataCenterWithOutcome` (`ok` / `partial` / `error`) so consumers can tell an outage from "no listings" (BUG-090); `CHARA_DYEABLE_SLOTS` exported (REFACTOR-004); Chinese and Korean data centers and worlds no longer sanitize to an empty path |
| v5.8.2 | Oct 2026 | The Brass facewear color's fr / ko / zh names match the clients (Bronze, 구리색, 铜色); no font re-cut |
| v5.8.1 | Oct 2026 | Korean race names and Korean / Chinese clan names match the game clients (2 + 13 + 4 corrections in `build-locales.ts`); CJK subsets re-cut in discord-worker and og-worker |
| **v5.8.0** | **Sep 2026** | **Glamour Reader: `chara-twins` (`charaTwinsOf`, `defaultCharaTwin`, `charaPieceTone`, `charaTwinFacts`) — which of a model's identical items a list names (passes the in-game check → dyeable → any Grand Company → not Dated → more dye channels → lowest row), shared by the web reader and the bot; `chara-gposers`, the GPOSERS form as data both render. The in-game rules drop jobs (any job wears any piece for glamour since 7.4) and carry the Grand Company lock as a flag** |
| v5.7.0 | Sep 2026 | Character color sheets regenerated from the game's `human.cmp` (`build:character-colors`) — the creator's interface palette for every sheet (lips / face paint had been the shader palette, the tattoo sheet a copy of the eyes), and the shader palette in `shader/` for judging `.chara` floats, exactly; skin and hair are judged again and the 5.6.0 limbal scale / entry-7 rule are gone |
| v5.6.0 | Sep 2026 | `.chara` parser re-measured on 1,142 real files — minor, not patch, because `parseCharaFile` returns different slots for the same file. Eye keys pair by name (the 10A "`REyeColor` is the left eye" rule was backwards for 153 of 157 heterochromia files; a proven crossing is un-crossed), floats decode as the color squared rather than sRGB-linear, the limbal float's 0.643 is divided out, skin and hair floats are no longer judged (the game stores a shading value — confirmed in the creator), light lips are judged against their dark entry, an all-zero block is absent, and a dye on an empty gear slot is dropped |
| v5.5.0 | Sep 2026 | `.chara` import reads the race off the **tribe** (spec 10a "Tribe, not Race") instead of the file's `Race` key — minor, not patch, because `parseCharaFile` now returns where it threw. Fixes three bugs at once: every Lalafell file was refused (Anamnesis writes the game enum's `Lalafel`, one L), a Hrothgar file with no `Race` key had its fur pattern painted into the lip swatch, and an Au Ra's limbal ring was matched as a tattoo. An unrecognized `Race` is no longer fatal; an unrecognized **tribe** still is |
| v5.4.0 | Sep 2026 | 2026-09-19 i18n audit Sprint 1 — minor: new public `foldForSearch()` and `searchByLocalizedName` now folds case, accents, `ß` and width on both sides, so `schneeweiss` finds Schneeweißer and `creme` finds jaune crème (I18N-005; a blanket mark-strip would have erased Japanese dakuten, so the strip is Latin-only); `build-locales.ts` exits 1 on an empty CSV cell instead of emitting English silently, `--allow-missing` to opt out (I18N-007); `getColorWheelName` falls back through `formatKey`; the `extractLocaleCode` JSDoc no longer claims `zh-CN` is unsupported (I18N-009) |
| v5.3.0 | Sep 2026 | 2026-09-16 deep-dive Sprint 8 — minor, not patch, because frozen records are an observable change (the house rule logger 2.2.0 set): `hexToHsv` validates before its LRU lookup (the only hex-keyed cache besides `hexToRgb`, which already did), so a bare `RRGGBB` throws cold and warm alike (BUG-009); dye records and their `rgb`/`hsv`/`lab` are frozen at the end of `initialize()` — a consumer mutation now throws `TypeError` instead of corrupting the shared indices (BUG-010); locale objects documented as shared; `CharacterMatchOptions.matchingMethod` JSDoc default corrected to `ciede2000` (BUG-011); the WCAG small-vs-large threshold test can fail (BUG-032) |
| **v5.2.0** | **Sep 2026** | **Five selectable harmony color wheels (PR #167) — `COLOR_WHEEL_IDS` (`rgb` / `ryb` / `munsell` / `oklch-hue` / `oklch-lightness`), `getColorWheel`, `parseColorWheelId`, `normalizeColorWheelId`, `HarmonySelectionConfig.wheel`, `HarmonySlot.wheelHue`; with `wheel` unset the output is byte-identical to 5.1.0** |
| **v5.1.0** | **Sep 2026** | **`getDeltaE_Oklab` is now ΔEOK2 (CSS Color 4 §20.4, `a`/`b` scaled ×2) — changes both the ranking and the numeric scale (~1.4–2×) of the `oklab` matching method; `BAND_VOCABULARY` oklab cuts recalibrated, `HARMONY_MAX_DISTANCE.oklab` 0.13 → 0.21** |
| **v5.0.0** | **Sep 2026** | **BREAKING — `RybColorMixer` (the Gossett-Chen paint cube) removed; one RYB mixing implementation shared by the web app and the bot (ALGO-002 — the cube failed the identity law on 53% of dye pairs)** |
| **v4.4.0** | **Sep 2026** | **`spectral` blend mode returned near-black for almost every input (per-channel Kubelka-Munk on gamma-encoded sRGB, ALGO-001) — `blendSpectral()` now delegates to `spectral.js`, the engine `ColorService.mixColorsSpectral()` already used** |
| v4.3.0 | Sep 2026 | Facewear tint names localized in all six locales (`facewear-names.csv`, `LocalizationService.getFacewearColorName`, I18N-008); German Pearl White was the fragment `Perlmutt-` (I18N-007) |
| **v4.2.0** | **Sep 2026** | **`generateHarmonySlots()` — the one implementation of harmony dye selection, lifted from the web app (PR #159); `excludeItemIDs` honored whether or not `preventDuplicates` is set (the bot's `/harmony monochromatic` had answered the base dye at ΔE 0)** |
| v4.1.0 | Sep 2026 | 2026-09-02 deep-dive — `HARMONY_OFFSETS` is one table (the web-app and og-worker copies diverged in 3 of 10 rows, BUG-022); RYB blending no longer loses green (BUG-006) |
| v4.0.2 | Sep 2026 | `@public` tags on barrel exports with no in-repo consumer so the knip dead-code gate can tell published API from dead code; no runtime change |
| **v4.0.1** | **Aug 2026** | **2026-08-21 security audit (FINDING-027) — `.chara` `mapNamed` and `TranslationProvider.getLabel` use `Object.hasOwn` (prototype keys such as `constructor` / `__proto__` no longer resolve)** |
| **v4.0.0** | **Aug 2026** | **5.0 wave — one matching vocabulary (`ciede2000` default / `oklab` / `cie76` / `redmean` / `rgb` / `distinguish`; `hyab` + `oklch-weighted` retired, `normalizeMatchingMethod`), per-method band tiers (`classifyBandTier`), LCh rotation, Machado CVD matrices, `.chara` character-file parser + slot resolver, `dye-vocabulary.ts` (ex-maintainer), `presets.json` 2.0.0 (stainID, 15 curated rows), `SubRace 'Helions'`, `MANUAL_TOPICS`; 2.8.0 / 3.0.0 were never published** |
| **v3.0.0** | **Jul 2026** | **BREAKING — dye data schema v2. `colors_xiv.json` (136 × 16 fields) → `dyes.json` (125 × 7 fields, stainID-keyed); `rgb`/`hsv`/`lab`, `cost`/`currency`, and the five `is*` flags derived at `initialize()` so the runtime `Dye` shape is unchanged. The 11 Facewear colors left the dye table for `facewearColors` (`LEGACY_FACEWEAR_ITEM_IDS` retains the old synthetic IDs). `isMetallic` = the Stain sheet's 16-dye gloss set (was 14 by name prefix); `isCosmic ≡ consolidationType 'C'` (11, was 20 — Firmament dyes were mislabeled). Adds inverted-tetradic harmony and CMYK conversions** |
| **v2.8.0** | **Jul 2026** | **Monorepo 2.0 Tier 1 — absorbed `@xivdyetools/color-blending` as the `/blending` subpath export; `build-locales.ts` made idempotent so rebuilds no longer dirty all six locale JSONs** |
| **v2.7.0** | **Jul 2026** | **2026-07-18 audit (Sprint 4) — REFACTOR-003 exact linear scan for perceptual dye search (the k-d-radius approach could miss the true nearest), BUG-005 LRU caches return defensive copies, `APIService` batches Universalis requests above the 100-item limit** |
| **v2.6.0** | **Apr 2026** | **REFACTOR-001 og-worker localization (`tools` / `visions` / `sheets`), BUG-002 consolidated dye name fallback (52254/52255/52256), BUG-003 acquisition contract test, ARCH-002 Facewear invariants test, removed `ALLIED_SOCIETY_ACQUISITIONS`** |
| **v2.5.0** | **Apr 2026** | **Patch 7.5 dye consolidation activated — `CONSOLIDATED_IDS` populated with real itemIDs (A=52254, B=52255, C=52256); `CONSOLIDATED_DYES` config + `getConsolidatedDyeName()` helper; new `DyeService.getByStainId()` family** |
| v2.4.0 | Apr 2026 | Dye type filter functions (`isDyeExcluded`, `filterDyes`, `hasActiveFilters`) + acquisition constants (`VENDOR_ACQUISITIONS`, `CRAFT_ACQUISITIONS`, `ALLIED_SOCIETY_ACQUISITIONS`, `EXPENSIVE_DYE_IDS`) |
| v2.3.0 | Apr 2026 | Pre-Patch 7.5 release polish |
| **v2.2.0** | **Mar 2026** | **BUG-003/006/007/011 fixes, REFACTOR-005 readonly `getDyesInternal()` return, REFACTOR-006 stability warnings on internal exports, OPT-003 fire-and-forget cache eviction, Firmament locale translations** |
| **v2.1.0** | **Mar 2026** | **Patch 7.5 dye consolidation framework — `consolidated-ids.ts`, `getMarketItemID()`, `isConsolidationActive()`, data field additions** |
| v2.0.1 | Mar 2026 | Dependency updates (hono 4.12.5, workers-types) |
| **v2.0.0** | **Mar 2026** | **BREAKING: Removed ~35 deprecated type re-exports — import `Dye`, `RGB`, etc. from `@xivdyetools/types` directly. 28 symbols marked `@internal`. `ResolvedPreset` migrated to core's PresetService** |
| v1.17.2 | Feb 2026 | LRU cache for rgbToOklab(), spectral-js.d.ts type declarations |
| v1.17.1 | Feb 2026 | Lint fixes |
| v1.15.1 | Jan 2026 | Previous stable |
| v1.5.4 | Dec 2025 | Previous stable |
| v1.5.3 | Dec 2025 | Pre-computed lowercase names, simplified findClosestNonFacewearDye |
| v1.5.2 | Dec 2025 | Input validation, batch API URL validation, 100-item limit |
| v1.5.0 | Dec 2025 | Generic LRU cache consolidation |
| v1.4.0 | Dec 2025 | Facewear dye support (synthetic IDs ≤ -1000) |
| v1.3.7 | Dec 2025 | Bug fixes, performance improvements |
| v1.3.0 | Nov 2025 | K-means++ palette extraction |
| v1.2.0 | Nov 2025 | Preset service, localization |
| v1.0.0 | Nov 2025 | Initial release |

### xivdyetools-web-app

| Version | Date | Highlights |
|---------|------|------------|
| v5.23.2 | Dec 2026 | Swatch language and shared settings, image selection races, Mixer panel cleanup and translated privacy and Terms corrections |
| v5.23.1 | Dec 2026 | Mobile duplicate preset navigation and Playwright CI coverage (#422) |
| v5.23.0 | Dec 2026 | Phone palette bottom sheet, landscape controls and swipe dismissal (#422) |
| v5.22.0 | Dec 2026 | Mobile tool switcher and More actions menu (#422) |
| v5.21.0 | Dec 2026 | Compact mobile palette and five recent dye picks (#422) |
| v5.20.1 | Dec 2026 | Phone drawer dismissal, rotation, tool menu and screen bounds |
| v5.20.0 | Dec 2026 | The theme picker can follow the device's light or dark appearance, including changes while the app is open |
| v5.19.0 | Dec 2026 | Swatch Matcher full color mode on beta only (HSB picker on Skin, Eye, Hair and Highlights, skin range note, picked-color share links on beta.xivdyetools.app); production builds are checked to carry none of it |
| v5.18.6 | Dec 2026 | Swatch Matcher's Evercold notice now says the palettes stay beside a full color mode, and also shows on the Highlights sheet |
| v5.18.5 | Nov 2026 | Corrected the Evercold release date in Swatch Matcher |
| v5.18.4 | Nov 2026 | Removed the unused Community Presets category client and added a regression for overlapping preset detail requests |
| v5.18.3 | Nov 2026 | Removed unused preset, storage, and modal methods from the web app |
| v5.18.2 | Nov 2026 | Localized preset search and sorting, saved preset availability, duplicate navigation, palette keyboard focus and random dye feedback. Clears temporary sign-in data and updates all six privacy guides |
| v5.18.1 | Nov 2026 | Build only: production builds collapse the indentation inside Lit `html`, `svg` and `css` templates (`vite-plugin-minify-templates.ts`). JS payload 2,251.71 KB to 2,186.67 KB, layout shell 226.23 KB to 188.34 KB; the payload limit returns to 2,250 KB and the layout shell row drops from 228 KB to 200 KB. No change to what the app does |
| v5.18.0 | Nov 2026 | Slot-aware dye picking (issue 422, first slice): tapping a slot or an empty-state card in a tool opens the Color Palette for that slot, a pick fills or replaces it, and on a phone the palette closes again after a pick a slot tap started. The palette marks every dye the tool holds, and multi-dye tools get a strip of slot chips, a header line naming the target slot and, with no slot targeted, tap-again-to-remove (with a slot targeted, a marked dye moves into it). Dye Comparison and Accessibility Checker gain an "Add Dye" tile; Dye Mixer no longer holds the same dye twice |
| v5.17.2 | Nov 2026 | The X/Twitter account was renamed from @AsheJunius to @FlashGalatine: the About modal's X link (core's `SOCIAL_LINKS`) and the `twitter:site` / `twitter:creator` share-card tags now name the new handle. No other source changed |
| v5.17.1 | Nov 2026 | Conditional Core 6/SVG adoption; preserve inspection-worker protocol, matching and bundle budget; restore development Hair/Skin loading while retaining native Node JSON attributes; registry/publication/consumer acceptance held |
| v5.17.0 | Nov 2026 | The Glamour Reader's Glamour list sheet gains an Abridged toggle (off by default, remembered on the device) for the shorter social-media form: no header, the whole `Slot: Name` line bold, one `Dyes:` line if the piece wears a dye and an `Obtained:` line cut to the best source — every dungeon, trial or raid at the lowest difficulty (a map dungeon loses to any other source), else the craft, else a Gil vendor with its price, else another vendor without its currency, else the line as written. Preview, fields, Copy list and Save .md follow it (`glamour-equipment-abridged.md`); a line typed in Abridged is kept apart, and a full-list edit carries over until typed over. Each row also gets its own include switch (both forms): a piece switched off is dimmed and left out of the preview, counts, Copy list and Save .md until the page reloads (never stored); Reset all turns the outfit's pieces back on, and with all off Copy list and Save .md disable. The full list, the API and the `/glamour` bot are unchanged. CI's always-run step runs `glamour-abridged.test.ts` |
| v5.16.15 | Nov 2026 | The Dye Mixer's result slot glows in the theme's accent instead of the gold of the retired themes, and the 33 `var(--theme-primary, #d4af37)` fallbacks that could never paint are gone, so no non-test source names that gold any more. The theme-token contract test now checks every source, not only hover rules. The one-locale payload shrinks by 362 bytes and stays at 99.3% of its budget |
| v5.16.14 | Nov 2026 | A hovered toggle that is on and the palette drawer's Apply and Random buttons stop turning gold: `--theme-primary-hover` is declared at last, from each palette's own hover accent (`#B01C1C` on Light, `#FF6257` on Dark), the palette's Apply button and active filter chips get a readable label (`--theme-text-on-primary`, white on Light), and a new contract test fails any `--theme-*` token the app reads but nothing declares |
| v5.16.13 | Nov 2026 | The Dye Mixer and Gradient Builder fit a narrow pane: the Mixer's field stops needing 348 px (its cells narrow, then its row names move above their cells, all 30 from a 769 px window), both tools' side padding gives way and their results headers wrap, and the Gradient's endpoint cards stack. That ends 217 px of sideways scrolling at 769 px and the same bug's 24 px on a 390 px phone. The tools' geometry is unchanged at 1,042 px and wider, apart from one invisible box in each results header |
| v5.16.12 | Nov 2026 | More narrow-pane fixes: a result card's menu narrows and its submenus overlap it so that all of them stay inside the pane (also on phones), Harmony's pucks follow a small wheel down to 24 px and keep 42 px on phones from 320 px, Comparison's "What actually differs" rows wrap, and the Swatch Matcher's side padding gives way (8 columns from an 884 px window, down from 972 px), a keyboard pick keeps the focused cell on screen, and closing a panel keeps revealed results in view. |
| v5.16.11 | Nov 2026 | Harmony, Comparison and Accessibility fit a narrow pane: the wheel, result cards, pair chips, empty-state slots and vision tabs shrink instead of hanging off the pane's left, and Accessibility's share row and the header rows wrap, which also ends a phone's 139 px of sideways scrolling. Geometry is unchanged at 1440 px and wider |
| v5.16.10 | Nov 2026 | The Swatch Matcher fits a narrow pane: the grid panel stays inside the pane and scrolls sideways inside itself if even the grid does not fit, and the matches wrap under it below 190 px of room, following the pane rather than the window. A phone can reach the grid's first column, and a grid pick, or a palette pick in a desktop window, brings its results into view where they sit under the grid. In English, geometry is unchanged at 1536 px and wider, and at 1440 px on the palettes without a Dark/Light toggle; longer languages stack sooner, up to about 1,680 px |
| v5.16.9 | Nov 2026 | The Color Palette has no sideways scrollbar: a hidden dye tooltip centered on a last-column swatch counted as scrollable overflow. Tooltips in the outer columns now grow inward from their swatch's edge, so they are no longer cut off at the sides on hover either, and near the panel's top edge a tooltip opens below its swatch |
| v5.16.8 | Nov 2026 | Documents and the sign-in note only — the Privacy Guide, Terms and `preset.privacyNote` in all six languages now say that when XIVAuth cannot return the characters, the name already on the account stays and a new account gets the `XIVAuth User` name, matching oauth 3.2.2 |
| v5.16.7 | Nov 2026 | The tutorial spotlight cancels its pending delays (a step's tooltip render, the skip past a missing target, the fade-in and fade-out) when the step changes, the tour ends or it is destroyed; the render that ran after jsdom teardown failed the web-app test task with every test green |
| v5.16.6 | Nov 2026 | Tailwind's class scan is rooted at `src/`: about 2.5 KB of dead utilities seeded by the changelog no longer ship (index CSS 55.6 → 53.1 KB), and a local `build:check` under `.turbo/` measures the same CSS as CI |
| v5.16.5 | Nov 2026 | Main content scrolls at the pane edge, or the window edge when the palette is closed; tool wrappers grow naturally so long content remains reachable on desktop, mobile and in print (#368) |
| v5.16.4 | Oct 2026 | Generic character-save names, named CSP connection hosts, validated previews/character replies and six-language privacy/Terms corrections |
| v5.16.3 | Oct 2026 | Six-language identity-review, particular-ban continuity and recovery-retention privacy disclosures |
| v5.16.2 | Oct 2026 | Six-language privacy alignment for preset metadata moderation, safe link snapshots and attempt/refund accounting |
| v5.16.1 | Oct 2026 | Core 5.16.0: imported character nickname/producer labels keep surrogate pairs intact when capped; GPOSERS export newline joining is linear with the same output |
| v5.16.0 | Oct 2026 | The Swatch Matcher and Glamour Reader read `.chara` files through core 5.15.0's `xivcharakit` adapter in a cancellable Web Worker (the web app's first), with a palette bridge so no reference data ships twice: files that hold only gear load, the lip-color bit and a mirror-only face paint are read, an unconfirmed highlight, face-paint or lip color is shown but never matched or saved, failures are fixed localized messages, and incomplete gear is flagged. Intentional differences are recorded in `docs/research/2026-10-22-xivcharakit-integration.md` |
| v5.15.6 | Oct 2026 | Imported labels and raw errors stay out of logs (development and production): the saves, the `.chara` loader, the toast log and every collection-service path that named a record log fixed messages only; a collection import with a malformed description no longer throws and no longer stops the records after it (FINDING-001 and FINDING-004, 2026-10-22 xivcharakit integration review) |
| v5.15.5 | Oct 2026 | Core 5.13.0 + 5.14.0 (2026-10-15 import review): the Glamour Reader and Swatch Matcher read only files named `.chara`, refuse one over 8 KB (was 20 MB) before reading it, and say to re-save an Anamnesis export without its attached image; a malformed file's error no longer quotes the whole value. The Palette Extractor keeps 20 MB |
| v5.15.4 | Oct 2026 | Core 5.12.0 + api-worker 0.20.0: the GPOSERS list and its export sheet leave out invisible pieces and an Off Hand the main hand doesn't take; the reader's rows are unchanged |
| v5.15.3 | Oct 2026 | Documents only (2026-10-11 documentation remediation, Sprint 1): `PRIVACY.md` and `TERMS_OF_SERVICE.md` in all six languages send deletion, appeal and contact requests to the live Discord invite (the old one had expired); the Privacy Guide no longer names the unreachable Manage Collections → Delete Collection route and says which saved records only the browser can clear; translations link their own language's sibling documents; American spelling in the English text |
| v5.15.2 | Oct 2026 | Core 5.11.0 + api-worker 0.19.0: the Glamour Reader names a look-alike you can still get when the lowest-numbered twin has no known source (Augmented Crystarium over Crystarium, Loyal Housemaid's over Housemaid's); saved Acquisition edits key on the family's lowest row, so they keep applying |
| v5.15.1 | Oct 2026 | What's New note only: the Glamour Reader picks up 803 more Acquisition lines from api-worker 0.18.1 (store sets, quest rewards, seasonal events with their first year, Dawntrail duty sets, Feast and other reward programs; facewear 60 of 61 styles). No web-app source changed |
| v5.15.0 | Oct 2026 | Glamour Reader facewear Acquisition lines show where to obtain the style unlock item, shared by the base and all color variants. A piece whose whole family is retired keeps its name, with a "no longer obtainable" note |
| v5.14.12 | Oct 2026 | Review follow-ups: a custom color's result-card menu offers only Transform → Gradient (every other hand-off and the market links could not carry it, and Budget did nothing at all); the Swatch Matcher's active palette chip or range button no longer drops a THIS CHARACTER slot pick; a slot pick on a hair or skin sheet still loading no longer ranks or draws the previous sheet's colors |
| v5.14.11 | Oct 2026 | The Glamour Reader's drop zone describes the reader: every piece the character wears, with its dyes (`glamour.dropBody` in six languages, through the file card's new `dropBody` option). It no longer shows the Swatch Matcher's hair-and-skin line or "or pick a swatch from the grid below"; the Swatch Matcher's drop zone is unchanged |
| v5.14.10 | Oct 2026 | Core 5.10.0 (2026-10-04 remediation, Sprint 13): the Gradient Builder keeps a gray endpoint's partner hue in HSV, OKLCH and LCH; Harmony keeps a swapped-in dye out of earlier slots; HSL mixes of a gray keep the other hue; unreadable `.chara` colors are refused; the ja/ko/zh tattoo label is spaced |
| v5.14.9 | Oct 2026 | One workspace per tool (2026-10-04 remediation, Sprint 29, REFACTOR-005): the Gradient Builder and Swatch Matcher lose the left panel and mobile drawer the v4 shell never showed (gradient-tool 2,782 → 1,922 lines, swatch-tool 3,314 → 2,689); browser Find (Ctrl+F) is no longer swallowed on Gradient; MarketBoard members, `tool-panel-builders` and seven locale keys that lost their readers removed |
| v5.14.8 | Oct 2026 | Market failures show (core 5.9.0, 2026-10-04 remediation, Sprint 27): the Extractor's error badge, Harmony's strip and Budget's offline block appear on an outage (BUG-090); Chinese and Korean servers get prices; the Glamour Reader takes its dyeable slots from core (REFACTOR-004) |
| v5.14.7 | Oct 2026 | Dead code (2026-10-04 remediation, Sprint 23): unused styles, test-only service methods, six test-only empty-state presets with their icons and keys, the six legacy context actions and their handlers, Mixer's unreachable third slot, 21 orphaned locale keys, and two test files that tested core and types instead of the web app. No behavior change |
| v5.14.6 | Oct 2026 | Remaining LOW fixes (2026-10-04 remediation, Sprint 22): 41 of 42 — theme switches redraw Budget, Mixer and THIS CHARACTER without losing focus (BUG-080, BUG-083), every tool's price row follows the market switch (BUG-086), one market change is one Harmony regeneration (OPT-007), overlays own the keyboard and Escape (BUG-091, BUG-105), AZERTY tool shortcuts (BUG-120), print without chrome (BUG-112), SEND TO keeps the loaded `.chara` (BUG-104), sign-out no longer waits on the revoke (BUG-115), local-date exports (BUG-123), and `validate-i18n.js` reads wrapped calls and aliases (BUG-074). BUG-090 waits for a core change |
| v5.14.5 | Oct 2026 | Documents only (2026-10-04 remediation, Sprint 7) — the Privacy Guide and Terms of Service in all six languages: the Discord-ID cutoff is the fixed date 2026-10-05, not *Last updated* (I18N-001); every variant of the Terms lists all ten tools, the Glamour Reader included (I18N-002); the tools carry their UI titles (TERM-019); the About path quotes the current labels (I18N-013); French says préréglage (TERM-010) and German Vorlage; Korean says 조정자 for moderators (TERM-001); Japanese セルフホスト (TERM-020). No web-app source changed |
| v5.14.4 | Oct 2026 | Translations and terminology (2026-10-04 remediation, Sprint 6): the facewear color tag uses the client's word in five languages (TERM-007), character-creation sheet names follow the dictionary (TERM-003), Glamour Reader counts take singular forms (I18N-007), its facewear tooltip names the color in the reader's language (HC-003), "Save .md" and "Glamour list" everywhere (TERM-018), "clan" for the clan (TERM-009), German Vorlage for preset (TERM-006), with core 5.8.2's Brass names |
| v5.14.3 | Oct 2026 | Tool correctness (2026-10-04 remediation, Sprint 5): a language switch keeps the results in four tools (BUG-021), a stale `?dye=` no longer overrides a choice (BUG-013), Budget runs are superseded safely (BUG-015), Comparison's tier matches its verdict (BUG-018), the palette drawer is keyboard-operable (BUG-028), boot no longer awaits a dev-only network probe (OPT-001); the shell's dead Accessibility CSS removed (DEAD-004) |
| v5.14.2 | Oct 2026 | Community presets and collections (2026-10-04 remediation, Sprint 4): saved presets are no longer marked "Removed by its author" by a failed or partial feed (BUG-029), failed votes and deletes say so, the gallery updates at once after a change, tab counts match the cards, Manage Collections refreshes after a create, non-Latin collection names survive export, and Save character colors numbers a taken name. Dead preset-service code removed |
| v5.14.1 | Oct 2026 | Tool settings have one owner (2026-10-04 remediation, Sprint 1): the Swatch palette no longer flips to Hair / Seeker of the Sun / Female on any settings change (BUG-001, HIGH); saved dye filters and display options apply when Gradient, Swatch, Mixer and Budget open; share-link settings stick; Budget's match line holds and Budget no longer switches market prices on for every tool; the Options sidebar follows every setting. The tools' own settings keys are retired (swatch and the Budget match line migrate once) |
| v5.14.0 | Oct 2026 | Privacy Guide amended in all six languages (2026-10-03 security audit, Sprint 8): new "Community presets: what we keep" (daily-limit counts, Discord moderation posts, failed-notification records, ban records and moderation log, each with its retention) and "Deleting your data" (self-serve deletes, private requests within 30 days) sections (FINDING-005/-008/-009/-029) |
| v5.13.4 | Oct 2026 | Privacy Guide and Terms corrected in all six languages (2026-10-03 security audit, Sprint 2): the optional preset preview image upload is disclosed, the sign-in record names the verified XIVAuth character and a linked Discord ID ("No character data" removed from the sign-in note), "Reset Settings" is described as it behaves, preset example links are listed; the Glamour Reader's file card says it sends gear model numbers; example links render normalized |
| v5.13.3 | Oct 2026 | Security — beta.xivdyetools.app has its security headers back (CSP, X-Frame-Options, HSTS, Permissions-Policy; missing since 2026-08-09 — 2026-10-03 security audit, FINDING-001): the beta build adds its robots header inside the existing `/*` rule instead of a second `/*` rule, which Cloudflare Pages treats as a replacement. The beta build check and the post-deploy smoke test now assert the security headers. Production output is unchanged |
| v5.13.2 | Sep 2026 | Documents only — the Privacy Guide and Terms of Service catch up with the Glamour Reader in all six languages: it is named among the on-device tools, the gear lookup says it sends the facewear id and is answered from XIVAPI, rewritten Acquisition lines are listed as stored on the device, and the "Open in…" menu is the Glamour Reader's. No web-app source changed |
| v5.13.1 | Sep 2026 | Tests only — `e2e/swatch-chara-session.spec.ts` covers both TRIBE & GENDER selectors, a file that names no tribe or gender, and a lock left in storage by a build before 5.12.7; its reload test waits for the app to boot (it raced the boot and failed when that took over five seconds). The deployed bundle differs only in its version string |
| **v5.13.0** | **Sep 2026** | **The Glamour Reader, tenth tool (`/glamour`, key 0): DYES ON THIS GLAMOUR moves out of the Swatch Matcher behind an IN THE GAME verdict, each piece names the twin it can be worn as (twin picker), and Copy list / Export .md open an export sheet with each piece's GPOSERS Acquisition line — editable, kept on the device by gear hash. Two identical rings write once as Rings** |
| v5.12.7 | Sep 2026 | Swatch Matcher keeps a loaded `.chara` file when you leave the tool or switch language (it lives in a session-only `CharaSessionService` now, never in browser storage), and TRIBE & GENDER no longer stay locked after the file is gone — that lock was a persisted flag that outlived the file. While a file is loaded, `ConfigController` pins the Swatch tribe/gender to it through a reset, an import or another tab's save. `chara-import.ts` split into file card, THIS CHARACTER sheet and DYES ON THIS GLAMOUR; the glamour block is its own on-demand chunk, taking the swatch chunk from 97.7% to 72.8% of its budget |
| v5.12.6 | Sep 2026 | Swatch Matcher (core 5.7.0) — lip, face-paint, highlight and tattoo swatches are the creator's colors (the tattoo sheet had been the eye palette); a custom skin or hair color is OFF GRID again. No web-app source changed |
| v5.12.5 | Sep 2026 | Swatch Matcher (core 5.6.0) — heterochromia eyes on the correct sides, no false OFF GRID on any color row, no dyes from empty slots in DYES ON THIS GLAMOUR or the GPOSERS export. No web-app source changed |
| v5.12.2 | Sep 2026 | Swatch Matcher accepts Lalafell `.chara` files (core 5.5.0) — they were refused outright since `.chara` import shipped; a Hrothgar file with no `Race` key no longer shows a fur-pattern number as a lip color, and an Au Ra's limbal ring is no longer matched as a tattoo. No web-app source changed |
| v5.12.1 | Sep 2026 | Follow-up to the 2026-09-19 i18n audit's pre-merge review — Korean Terms of Service disclaimer restructured so it can only read as a disclaimer; Korean Privacy Policy "never stored" sentence no longer ends on a positive verb; Japanese Terms header unwrapped. Policy documents only (read from GitHub), so the deployed bundle differs only in its version string |
| v5.12.0 | Sep 2026 | 2026-09-19 i18n audit Sprints 2–3 — Privacy Policy and Terms of Service in all six languages, linked by app locale, English governing (I18N-010); Market Board is one official term per locale — fr `tableau des ventes`, ko `장터`, zh `市场布告板` (TERM-001); the result card's send-to-tool menu renders each tool's own title (TERM-002, seven `resultCard.tools.*` keys deleted); ko/zh say server for a World (TERM-003); config sidebar and tool panels share one label per concept (TERM-004); Korean `안팡` → `안팎` in two keys (I18N-004); name and category sorts use the app locale (I18N-008) |
| v5.11.0 | Sep 2026 | 2026-09-16 deep-dive Sprints 1–2 + 7 (20 findings) — Palette Extractor **Share** restored (BUG-002: `colors` + `algo` in the link, up to five bar colors, no image; a shared link renders equal-share bands and the matched dyes; og-worker's `/og/extractor` card is reachable again); Back from a preset keeps `<v4-preset-tool>` mounted and resolves from the URL (BUG-005); preset detail renders the prices it fetches (BUG-004); "Submit to Community" chunk-load failure toasts (BUG-003); dead `navigate-to-tool` context actions deleted with a vocabulary guard (REFACTOR-001); new suites for preset-detail, preset-tool, collection-manager-modal, add-to-collection-menu |
| **v5.10.0** | **Sep 2026** | **Swatch Manager's equipment list gains Copy list and Export .md — the GPOSERS submission template (bold slot labels, worn slots in the template's order, a `Dye` line per dyed channel, `Acquisition:` left blank); Copy puts HTML + plain text on the clipboard so Word / Google Docs keep the bold, Export saves Markdown; the clipboard and file-download mechanics move to `shared/clipboard` and `shared/download-file`** |
| v5.9.1 | Sep 2026 | 2026-09-15 dead-code audit (DEAD-001–007) — eight unused service/component methods removed (`getWithContext`, `isSaved`, `getBaseUrl`, `getRequiredColor`, `setStyle`, `setOptions`, `onStatusChange`, `updateMessage`); no user-visible change, coverage ratchet held |
| **v5.9.0** | **Sep 2026** | **Swatch Manager equipment rows open a piece in five community databases — Mirapri, GarlandTools, Teamcraft, GamerEscape and the Lodestone in five regions; facewear links by name only, resolving its untinted base row first. Eorzea Collection is deliberately excluded: it keys items by its own auto-increment id, so the game's item id silently opens a different item there** |
| **v5.8.0** | **Sep 2026** | **Palette Extractor rebuilt on the confirmed 4A frame — a persistent loupe over a dominance bar butted under the image (proportional extracted segments, a 3 px break, fixed-width numbered picks, the `+` tile) over the card sheet; bulk extraction stops being a mode; the dead 3C left panel and three extractor-only modules removed** |
| v5.7.0 | Sep 2026 | Color wheel selector in Harmony's options (RGB / RYB / Munsell / OKLCH hue / OKLCH lightness, PR #167) — the ring and harmony dots are drawn from the selected wheel, share URLs always carry `?wheel=`, hand-pinned slots clear when the wheel changes |
| v5.6.1 | Sep 2026 | "What's New" had shown the 5.0.0 notes to everyone since 5.0.1 — the build-time parser dropped every release without a `### ` sub-heading; three unwritten releases backfilled |
| v5.6.0 | Sep 2026 | Mobile: the header gear opened Advanced Options and the tool's Options panel on top of each other; every modal painted underneath the app chrome; toasts behind the corner buttons — the tool Options panel gets its own bottom-left button |
| v5.5.0 | Sep 2026 | The Matching Algorithm picker now says the choice changes *which dye* is returned (24–44% of queries differ from `ciede2000`); triadic / tetradic / square descriptions describe geometry only |
| v5.4.0 | Sep 2026 | Mixer RYB mode genuinely produces green (core 5.0.0); shared Mixer links unfurl in the sharer's mode (og-worker 2.8.0) |
| v5.3.1 | Sep 2026 | The "Show ΔE" display option was never read by result cards — Accessibility / Budget / Comparison cards now hide it as intended |
| v5.3.0 | Sep 2026 | 75 style blocks across 22 components chained through `--font-cjk` so CJK text renders in the right script (FONT-003); a banned user's submit error is accurate and localized (I18N-005) |
| v5.2.1 | Sep 2026 | One `@shared/tool-handoff` grammar for every "send this dye to that tool" action (three surfaces had three different bugs); a `.chara` carrying only facewear gets its glamour block |
| **v5.2.0** | **Sep 2026** | **"Show all pieces" in the Swatch Matcher's glamour block (PR #160) — every worn slot listed with icon, item name and slot tag; facewear listed too, its chip inferred from the item's English name** |
| **v5.1.0** | **Sep 2026** | **Harmony convergence (PR #159) — dye selection moved into core's `generateHarmonySlots` (parity-tested, page output unchanged); filters apply to the candidate pool; `?harmony=` guard reads `HARMONY_OFFSETS`** |
| v5.0.2 | Sep 2026 | 2026-09-02 deep-dive — `HARMONY_OFFSETS` from core; "Inspect Dye in → Harmony" and Budget's SEND TO hand-offs sent item IDs / dye names nothing reads (BUG-012, BUG-018) |
| v5.0.1 | Sep 2026 | Coverage restored for behavior the 2026-09-01 dead-code cleanup left in place; saved presets from before the stainID rewrite render again |
| **v5.0.0** | **Aug 2026** | **5.0 redesign — every tool re-ported, themes reduced to Light + Dark (`standard-light` / `standard-dark`, legacy names migrated on load), console bar + tool rail, Advanced Options panel, result cards, `CollectionService` 5.0 (stainID-keyed saved things, exact-range migration), `.chara` import, share URLs on stainID + `?hex=` grammar, self-hosted fonts, root OG cards, beta build (`VITE_APP_ENV=beta`)** |
| **v4.12.0** | **Jul 2026** | **REFACTOR-002 step 1 — `BaseComponent` owns a `SubscriptionManager` with automatic cleanup in `destroy()` (7 tools converted); "What's New" full-history changelog modal in the v4 header; layman's changelog backfilled v4.0.0–v4.10.0** |
| v4.11.0 | May 2026 | Consolidation Spectrum filter chips in the dye palette drawer (Budget defaults to Unconsolidated); Budget matching-algorithm control; alternatives computed from the full in-distance pool; collection-manager E2E re-enabled (DEAD-110) |
| **v4.10.0** | **Apr 2026** | **Result Card v4 "Spectrum" row (Standard / Wide #1 / Wide #2), `common.spectrum` i18n, SEC-001 `auth-button.ts` XSS hardening, "Exclude Allied Society Dyes" filter removed, BUG-003 test fixture drift fix, sugarRiot localization fix (DE/KO)** |
| **v4.9.0** | **Apr 2026** | **Patch 7.5 dye consolidation active end-to-end — Market Board fans 3 consolidated prices to 105 dyes; tradeability-gated price fetch; refresh button relocated; deleted Price Categories panel + 6 dead i18n keys** |
| v4.8.0 | Apr 2026 | Palette Extractor "Extracted Colors" history with localStorage persistence; "Sampled Color" info card with HEX/RGB/HSV/LAB |
| v4.7.0 | Apr 2026 | SEC-002 modal `innerHTML` XSS vector eliminated — `ModalConfig.content` now requires `HTMLElement` only; all callers migrated to DOM construction |
| v4.6.0 | Apr 2026 | Dye Filters v4 web component (9 toggles, 2 collapsible sections); `dye-filter-utils.ts` with `isDyeExcluded`/`filterDyes`/`hasActiveFilters`; integrated across all 6 tools |
| **v4.5.0** | **Mar 2026** | **Swatch Matcher reverse matching (Color Palette drawer + custom hex), cross-tool context menu navigation, empty grid fix for saved race-specific categories** |
| v4.4.0 | Mar 2026 | Correct currency display on dye cards, Firmament localization, Patch 7.5 dye consolidation readiness |
| v4.3.1 | Mar 2026 | Dependency updates |
| **v4.3.0** | **Mar 2026** | **Shift+Click pixel sampling (1×1 to 16×16 area), Ctrl/Cmd+Drag canvas panning, pan offset persistence, dead code cleanup (7 v3 components, 30+ unused constants)** |
| **v4.2.0** | **Feb 2026** | **Prevent Duplicate Results toggle for Harmony Explorer and Palette Extractor, Paste from Clipboard in Extractor tool, type imports migrated from core → @xivdyetools/types** |
| v4.1.8 | Feb 2026 | CSRF state validation fix, lint/format sweep |
| v4.1.7 | Feb 2026 | Session security fixes, cross-tab sync |
| v4.1.1 | Jan 2026 | Previous stable, bug fixes and polish |
| v4.0.0 | Jan 2026 | **Major release**: Tool renaming (Color Matcher → Palette Extractor, Dye Mixer → Gradient Builder, Preset Browser → Community Presets), new Dye Mixer (RGB blending), new Swatch Matcher, 9 tools total, Glassmorphism UI, 12 themes, Lit.js web components |
| v3.2.8 | Dec 2025 | Previous stable release |
| v3.2.7 | Dec 2025 | Theme factory pattern (createThemePalette) |
| v3.2.6 | Dec 2025 | SVG icons consolidated to ui-icons.ts (~10KB savings), SubscriptionManager utility |
| v3.2.5 | Dec 2025 | Dye Mixer context menu (action dropdown for intermediate matches) |
| v3.2.4 | Dec 2025 | See Color Harmonies fix in Color Matcher |
| v3.2.2 | Dec 2025 | Slot selection modal, duplicate detection toasts |
| v3.2.0 | Dec 2025 | Budget Suggestions tool (7th tool) |
| v3.1.0 | Dec 2025 | SVG icon redesign |
| v3.0.0 | Dec 2025 | UI/UX rehaul, new theme system |
| v2.6.0 | Dec 2025 | Community presets browser |
| v2.0.0 | Nov 2025 | Major release with 6 tools |
| v1.6.x | Legacy | Original HTML-based tools |

### xivdyetools-discord-worker

| Version | Date | Highlights |
|---------|------|------------|
| v5.10.1 | Dec 2026 | Preset edits reject gaps, Swatch loads preferences once on the common path, and beta color option names follow the command language |
| v5.10.0 | Dec 2026 | `/swatch color:` on the beta bot only (a typed hex, five nearest dyes); registered only with `SWATCH_FULL_COLOR=1` in a guild, production schema unchanged; needs bot-logic 5.1.0 |
| v5.9.13 | Nov 2026 | Private owner-scoped preset edits, duplicate and revision feedback, and durable release announcement records |
| v5.9.12 | Nov 2026 | `/webhooks/github` reads `CHANGELOG-laymans.md` at the pushed commit SHA instead of the cached `main` branch URL (a fetch right after the push could return the pre-push file and skip the new release), and never announces a version older than the newest already announced (`announced:latest` KV key) |
| v5.9.11 | Nov 2026 | The X/Twitter account was renamed from @AsheJunius to @FlashGalatine: `/about` prints the new X link from core's `SOCIAL_LINKS`. No discord-worker source changed; the production deploy's `register-commands` step re-registers an unchanged roster |
| v5.9.10 | Nov 2026 | Conditional Core 6/SVG/Bot Logic 5 adoption; preserve original-byte guards and card/embed adapters; registry/publication/consumer acceptance held |
| v5.9.9 | Nov 2026 | Documents only — the Privacy Policy's Author name row in all six languages now says that when XIVAuth cannot return the characters, the name already on the account stays and a new account gets the `XIVAuth User` name, matching oauth 3.2.2. No discord-worker source changed; the production deploy's `register-commands` step re-registers an unchanged roster |
| v5.9.8 | Nov 2026 | Documents only — the Privacy Policy in all six languages now covers every web sign-in, not only XIVAuth: each sign-in replaces the author name on the presets under that account with the name from that sign-in (not while a ban is active), bot-submitted ones included for a Discord or linked XIVAuth sign-in. No discord-worker source changed |
| v5.9.7 | Oct 2026 | A-DISCORD: one-request favorite lists, bounded/checkable delivery, localized choices/clan labels, byte-only attachments, preview attribution removal and native request guards; bot-logic 4.12.0 locale companion must publish first |
| v5.9.6 | Oct 2026 | Six-language identity-review, particular-ban continuity and recovery-retention privacy disclosures |
| v5.9.5 | Oct 2026 | Complete path-only preset reviews and Revert targets; six-language privacy alignment for optional metadata moderation and attempt/refund accounting |
| v5.9.4 | Oct 2026 | Bot-logic 4.12.0: harmony distances use the selected metric, eyes merge only for equal eligible colors, bounded and sanitized glamour descriptions; command-choice localization remains in A-DISCORD |
| v5.9.3 | Oct 2026 | SVG 4.4.1: shared card text fitting is linear while preserving existing card content, widths and truncation; security-only patch after the separate core deployment |
| v5.9.2 | Oct 2026 | Core 5.16.0: `/glamour` GPOSERS text joins newlines in linear time while retaining prior output; command schema unchanged; imported nicknames remain excluded from bot output |
| v5.9.1 | Oct 2026 | Prepared font readiness: preserve all existing Japanese/Simplified Chinese glyphs and add characters needed by the pending shared bot catalog; runtime handlers and bindings unchanged. Also records `/glamour`'s 5/minute limit, worker-kit 1.6.0's preset on the existing RL_5 binding, which reaches production with the first approved Discord run after worker-kit 1.6.0 merges (cut 04) |
| v5.9.0 | Oct 2026 | Core 5.15.0 + bot-logic 4.11.0: `/swatch` and `/glamour` pass the attachment's capped bytes to the `xivcharakit`-backed reader (invalid UTF-8 refused), `/glamour` opens gear-only files, unmatched or unreadable colors, gear and dyes get a fixed line; attachment guards unchanged; no command shape change; bundle 2,732.6 KiB gzip (88.9 % of the cap) |
| v5.8.15 | Oct 2026 | Core 5.13.0 + 5.14.0, bot-logic 4.10.0 (2026-10-15 import review): `/swatch` and `/glamour` refuse an attachment not named `.chara` before deferring, and the cap is 8 KiB (was 1 MiB) on the reported size and the streamed download, with an 8 KB message; no command shape changes |
| v5.8.14 | Oct 2026 | bot-logic 4.9.0 (no source change here): `/glamour`'s list leaves out invisible pieces and an Off Hand the main hand doesn't take; the card is unchanged; no command shape changes |
| v5.8.13 | Oct 2026 | Documents only (2026-10-11 documentation remediation, Sprint 1): `PRIVACY_POLICY.md` and `TERMS_OF_SERVICE.md` in all six languages send deletion, appeal and contact requests to the live Discord invite (the old one had expired); the first-run notice flag is described as what it is, a marker set on your first command whether or not the notice is sent; translations link their own language's sibling documents |
| v5.8.12 | Oct 2026 | Core 5.11.0 (no source change here): `/glamour` names a look-alike with a known source when the lowest-numbered twin has none, so more GPOSERS Acquisition lines are filled. No command shape changes |
| v5.8.11 | Oct 2026 | `/manual` catches up with `/glamour` (with bot-logic 4.8.3; PR #251, stacked on the remediation chain's tip): the `.chara` help and the `file` option text name Brio, and the 👤 Character File topic explains every verdict the card can show, the automatic twin pick and the English Acquisition lines; three guards in `manual.test.ts`; CJK subsets re-cut (SC +1, JP +3, KR +2). The deploy re-registers commands |
| v5.8.10 | Oct 2026 | `renderSvgToPng` frees both resvg-wasm allocations of every render, the `Resvg` tree and the `RenderedImage` pixmap, in a `finally` — the fix the 2026-10-04 deep-dive's OPT-006 prescribes for og-worker. Both used to leak for the life of the isolate: resvg-wasm 2.6.2 never registers the `Resvg` with a finalizer, and at this worker's compatibility_date (2024-12-01) workerd has no `FinalizationRegistry` for the pixmap either. No visible change, no `register-commands` |
| v5.8.9 | Oct 2026 | `/glamour` cards name items in Korean, Chinese and Japanese (2026-10-04 remediation, Sprint 30, FONT-001): CJK subsets widened with the ko / zh / ja item-name tables (KR +364, SC +1,167, JP +443); English fallback 63.2 % → 2 items (ko), 97.3 % → 0 (zh), 7.3 % → 0 (ja); Japanese cards load JP first, so kanji draw in Japanese letterforms (zh / ko / en unchanged); bundle 2,717.2 KiB (88.5 % of the cap) |
| v5.8.8 | Oct 2026 | Moderation button ids built by `@xivdyetools/types` (2026-10-04 remediation, Sprint 26, REFACTOR-001); byte-identical. No visible change |
| v5.8.7 | Oct 2026 | Core 5.10.0 and bot-logic 4.8.2 (2026-10-04 remediation, Sprint 13): `/extractor` shows only real colors (BUG-036); gray `/gradient` and HSL `/mixer` endpoints keep the other hue (BUG-035); unreadable `.chara` colors refused (BUG-133); CJK subsets re-cut for the new sheet names (JP +2/−1, SC +5/−3) |
| v5.8.6 | Oct 2026 | svg 4.4.0 and bot-logic 4.8.1 (2026-10-04 remediation, Sprints 14+28): `/contrast` card, embed and `/compare` print one floored ratio (BUG-142); de/fr decimal comma in every readout; whole `/gradient` step ranges (BUG-146); glamour footer and look label (I18N-015, BUG-145); `/budget` packs its ledger with svg's geometry (REFACTOR-003) |
| v5.8.5 | Oct 2026 | bot-logic 4.8.0 (2026-10-04 remediation, Sprint 15): six typed digits are a color (BUG-034, `/budget` included); filtered `/gradient` and `/mixer` steps find their dye (BUG-033); the GPOSERS list writes no placeholder items (BUG-124); every failure is logged by class, never message (BUG-125); locale-read failures logged from every handler (BUG-126) |
| v5.8.4 | Oct 2026 | One moderation path (2026-10-04 remediation, Sprint 9, with presets-api 2.6.0 and bot-logic 4.7.0): bot submissions post once (BUG-004); edits post as edits, diffed against the replaced text, with Revert only under the three-part rule (BUG-003); repeated dyes refused by name; world lookups after the defer (BUG-002); failed reads never overwrite favorites or preferences (BUG-006, BUG-048); `max_length` on free-text options (BUG-044); a Universalis timeout counts as upstream (BUG-005) |
| v5.8.3 | Oct 2026 | Documents only (2026-10-04 remediation, Sprint 7) — the Privacy Policy and Terms of Service in all six languages: the Discord-ID cutoff is the fixed date 2026-10-05, not *Last Updated* (I18N-001); French says préréglage (TERM-010) and German Vorlage; Korean says 조정자 for moderators (TERM-001). 5.8.2 is Sprints 2 and 3, on a separate branch. No discord-worker source changed, no `register-commands` |
| v5.8.2 | Oct 2026 | The bot speaks the user's language (2026-10-04 remediation, Sprints 2+3, with bot-logic 4.6.0): cards print the clan in the user's language (HC-001), file errors give a translated reason (HC-002), the look count takes a plural (`+2 LOOKS`), the character-file manual topic covers `/glamour`, translation and terminology fixes; CJK subsets re-cut (JP +6, SC +7, KR +2/−1) |
| v5.8.1 | Oct 2026 | CJK font subsets re-cut for core 5.8.1 (Korean / Chinese race and clan names from the game clients) |
| v5.7.2 | Oct 2026 | Security (2026-10-03 audit, Sprint 1) — `/budget` and preset-favorite log lines no longer carry command option values or the Discord user id, so the bot policy's "two log lines" promise holds (FINDING-002, FINDING-018); `/preferences reset` and the v4 migration delete the legacy `i18n:user:` / `budget:world:v1:` keys (FINDING-015); production refuses a webhook secret under 32 characters on the preset webhook only (FINDING-027); Workers Logs pinned off in both wrangler blocks (FINDING-022) |
| v5.7.1 | Sep 2026 | Documents only — the Privacy Policy and Terms of Service catch up with `/swatch` and `/glamour` in all six languages: how an uploaded `.chara` file is handled, what `/glamour` sends to api-worker, XIVAPI as a third-party service, and the commands the Terms had not listed. No discord-worker source changed, no `register-commands` |
| **v5.7.0** | **Sep 2026** | **`/glamour`, the Glamour Reader in the bot: a `.chara` attachment in, card 2a out (the dyed pieces in slot order, each named as the twin the character can wear, with the in-game verdict) and every piece in the GPOSERS form in the embed. Resolves through api-worker's `POST /v1/chara/resolve` over the `UNIVERSALIS_PROXY` binding; the `.chara` attachment guards are shared with `/swatch` (`utils/chara-attachment.ts`)** |
| v5.6.5 | Sep 2026 | `/swatch` (core 5.7.0, via bot-logic) — lip, face-paint, highlight and tattoo rows use the creator's colors; a custom skin or hair color reads OFF GRID again. No discord-worker source changed, no `register-commands` |
| v5.6.4 | Sep 2026 | `/swatch` (core 5.6.0, via bot-logic) — `EYES·L` / `EYES·R` no longer swapped for heterochromia, no false OFF GRID rows, no dyes from empty slots on the gear line. No discord-worker source changed, no `register-commands` |
| v5.6.2 | Sep 2026 | `/swatch` accepts Lalafell `.chara` attachments (core 5.5.0, via bot-logic) — refused outright since `/swatch` began taking files; the Hrothgar fur-pattern and Au Ra limbal-ring rows are read off the tribe now. No discord-worker source changed, no `register-commands` |
| v5.6.1 | Sep 2026 | Follow-up to the 2026-09-19 i18n audit's pre-merge review — `/preferences set clan` tooltip examples localized in de / fr / ko through bot-logic 4.4.0 (`Wiesländer, Auri-Raen` / `Hyurois, Raen` / `미드랜더, 렌`); Chinese Terms of Service header unwrapped; the 5.6.0 I18N-002 note corrected (localized `/manual topic` names are text-only). **`register-commands` runs on deploy** |
| v5.6.0 | Sep 2026 | 2026-09-19 i18n audit Sprints 6–7 — every subcommand and option tooltip in the command picker is localized (I18N-001, 134 of 151 descriptions were English in every locale; the test now asserts coverage and Discord's 8,000-character cap, counted at the longest localization per field); `/manual topic` choices localized (I18N-002); `/about` sentence keyed (HC-001); `/extractor` singular form (I18N-006); CJK subsets re-cut by cmap (JP +絵具, SC +告絵, KR −월) with picker text excluded from the subset. **`register-commands` runs on deploy** |
| v5.5.8 | Sep 2026 | 2026-09-18 documentation audit — `/manual` brought up to 5.0 in all six languages: names all 17 commands (was 9), the `match_image` topic describes `/extractor image` instead of the deleted `/match_image`, `/swatch` is the `.chara` command; four guards in `manual.test.ts` read the real locale files (roster coverage, Discord embed limits per locale, syntax lines identical to English); text ships in bot-logic 4.3.0 |
| v5.5.7 | Sep 2026 | 2026-09-16 deep-dive Sprint 4 — `/manual` Spectrum & Prices topic defers so a cold world lookup cannot miss Discord's 3 s ack (BUG-008); `/webhooks/preset-submission` body bounded by streamed bytes (BUG-013); `/stats health` reports `env.ENVIRONMENT` (BUG-012); `/preset` schema carries the 2–50 / 10–200 length bounds and autocomplete names are capped at 100 chars (REFACTOR-003, needs `register-commands`); notify helpers log through the request logger (REFACTOR-002); `/mixer` and `/gradient` adapters gain suites and enter the coverage gate (BUG-033/034); picks up bot-logic 4.3.0 (`/swatch` eye markers) |
| v5.5.6 | Sep 2026 | 2026-09-15 dead-code audit (DEAD-008) — the test-only `getPreference` single-key reader removed; `getUserPreferences` is the one production path |
| v5.5.5 | Sep 2026 | GitHub webhook HMAC checks the received bytes before text decoding; completes the Sprint 0 raw-byte requirement |
| v5.5.4 | Sep 2026 | Legacy preview controls refresh the current image and require a second click |
| v5.5.3 | Sep 2026 | Preview buttons and signed requests bind the exact reviewed image key; stale decisions conflict |
| v5.5.2 | Sep 2026 | Bound GitHub webhook streams before authentication; bundle auth 2.0.2 for Discord interactions |
| v5.5.1 | Sep 2026 | Test-only — the root `CHANGELOG-laymans.md` gets the bot file's parse gates (grammar, ordering, uncut announcement); `announcements.ts` exports `DESCRIPTION_BUDGET` under `@testonly` |
| **v5.5.0** | **Sep 2026** | **`/harmony` gains a `wheel` option with the five color wheels (PR #167); the card names a non-default wheel and the embed title links to the web app on the same wheel; CJK subsets regenerated for the localized wheel names** |
| v5.4.0 | Sep 2026 | The OKLAB method prints `ΔEOK2` everywhere (core 5.1.0); `MATCHING_METHODS` reads display names from core's `MATCHING_METHOD_TAGS` — needs `register-commands` |
| v5.3.0 | Sep 2026 | `/budget quick preset` choices localized (I18N-006, was 22 English names in every locale); harmony and color-vision names from core (TERM-001); CJK subsets are static instances so bold renders bold (FONT-001) |
| **v5.2.0** | **Sep 2026** | **Harmony convergence — `/harmony` picks dyes through core's `generateHarmonySlots` (via bot-logic 3.2.0) and now matches the web app (the two disagreed on 89–100% of base dyes); `compound` and `shades` choices — needs `register-commands`** |
| v5.1.3 | Sep 2026 | An empty image file is classified as an image-input error rather than `unknown`; a contract test reads image-worker's own error strings |
| v5.1.2 | Sep 2026 | 2026-09-02 deep-dive — moderation / submission-log embeds name the preset's dyes again (stainID lookup, BUG-013); `/gradient` and `/harmony` chips render (BUG-032/033); `/stats` reports the real version (BUG-037) |
| v5.1.1 | Sep 2026 | knip dead-code gate; dead `scripts/test-font-rendering.ts` removed (DEAD-028) |
| **v5.1.0** | **Aug 2026** | **2026-08-29 security audit (Sprint 3) — rate-limit counters move from Upstash Redis to native `[[ratelimits]]` bindings, `/about`/`/manual`/`/changelog` take the normal per-command rate limit, the first-run notice flag expires after 180 days, `/preferences set world:` validates against Universalis and stores the canonical spelling (also checked on read), log lines carry ids/lengths instead of values, the release-announcement webhook is repo-pinned and de-duplicated per version, the bot stops sending the legacy v1 request signature to presets-api, and production `validateEnv` now requires all six `RL_*` bindings via a new `ENVIRONMENT` var (FINDING-007/008/011/013/015/019/020/021); PRIVACY_POLICY.md refreshed to match** |
| **v5.0.1** | **Aug 2026** | **Chara-name privacy (2026-08-29) — `/swatch` never shows the character's name or the attachment filename (neutral "Character swatch" title on card + embed, filename no longer forwarded to the renderer), PRIVACY_POLICY §3 amended; bot-logic 3.0.0 / svg 3.0.0** |
| **v5.0.0** | **Aug 2026** | **5.0 command set — v4 commands (`/match`, `/match_image`, `/favorites`, `/collection`, `/language`) deleted; `COMMAND_REGISTRY` becomes the roster of record; `/contrast` split out of `/accessibility` for WCAG 1.4.11 pairs; `/changelog` added; `/a11y` registered as an alias; `/swatch` takes a `.chara` file; every card redrawn on the svg 2.0.0 frame system; matching vocabulary + `/preferences set theme`; Photon decoding moved to `image-worker` behind a service binding (2,632 KiB gzip); beta bot on the routeless `-dev` env** |
| **v4.7.0** | **Jul 2026** | **2026-07-18 audit (Sprint 5) — BUG-009 moderation approve/reject buttons finally routable (embeds post via `MODERATION_BOT_TOKEN` so clicks reach moderation-worker), BUG-035 throw-safe outcome-checked Discord API wrappers, BUG-033 world → DC → region price-scope cascade in `/budget`** |
| v4.6.1 | Jun 2026 | Dead-code cleanup (DEAD-113–120) — unused "Error UX Standard V4" module and ~1,300 lines of orphaned exports removed |
| v4.6.0 | May 2026 | Web-parity option expansion — `/harmony` companions + matching algorithms, `/extractor` vibrancy boost + 3–10 colors, `/gradient` 2–12 steps with 9 interpolation modes, `/mixer` matching option |
| **v4.5.0** | **Apr 2026** | **Patch 7.5 cleanup — `/preferences set allied_society` slash-command option removed (requires `register-commands` re-run), ARCH-002 consolidation fan-out integration test, FONT_SUBSET_AUDIT fix in `subset-cjk-fonts.py`, CJK font subsets regenerated (484 KiB SC / 820 KiB KR)** |
| **v4.4.0** | **Apr 2026** | **REFACTOR-001/002 — migrated request-ID + logger middleware to `@xivdyetools/worker-middleware`; ARCH-001 removed `nodejs_compat` flag; BUG-001 strict TypeScript checks re-enabled** |
| **v4.3.0** | **Apr 2026** | **`/preferences filters` subcommand group (set/show/reset) with 9 boolean filter options; all 4 command handlers apply user filter preferences from bot-logic** |
| v4.2.1 | Mar 2026 | ARCH-001 deploy trigger fix for bot-i18n, bot-logic, color-blending, svg |
| v4.2.0 | Mar 2026 | Patch 7.5 dye consolidation in budget calculator |
| v4.1.2 | Mar 2026 | Dependency and security updates (hono 4.12.5) |
| **v4.1.1** | **Mar 2026** | **Budget quick picks updated with 20 Cosmic dyes, type imports migrated from core → @xivdyetools/types, dead code waves 5-6** |
| **v4.1.0** | **Feb 2026** | **Prevent Duplicate Results for `/extractor image`, ESLint v10 compatibility** |
| **v4.0.1** | **Feb 2026** | **7 bug fixes (BUG-001–007): LocalizationService singleton race condition, budget "no world set" broken embed, collection rename sanitization, Discord API timeout handling** |
| v4.0.2 | Feb 2026 | Lint sweep (85+ errors), targetDye.hex bug fix |
| v2.3.4 | Jan 2026 | Previous stable |
| v2.3.1 | Dec 2025 | Previous stable |
| v2.3.0 | Dec 2025 | KV schema versioning, analytics tracking fix, webhook auth security fix |
| v2.2.0 | Dec 2025 | User ban system (`/preset ban_user`, `/preset unban_user`) |
| v2.1.0 | Dec 2025 | Moderation infrastructure |
| v2.0.1 | Dec 2025 | Bug fixes |
| v2.0.0 | Dec 2025 | HTTP Interactions migration |
| v1.0.0 | Nov 2025 | Initial Cloudflare Worker release |

### xivdyetools-oauth

| Version | Date | Highlights |
|---------|------|------------|
| v3.2.2 | Nov 2026 | A failed XIVAuth roster fetch (non-OK status, thrown error or timeout, or a body that is not a JSON array) no longer overwrites an existing user's stored name with `XIVAuth User <id8>`, so the web app's author refresh no longer rewrites their presets to it; `global_name` stays `null`, the token's `username` carries the stored name, a delivered roster with no usable verified character still gives the fallback, and so does a brand-new user with a failed fetch |
| v3.2.1 | Nov 2026 | XIVAuth sign-in reads a character's verification from `verified_at`, the field the `character` scope actually sends, instead of the `verified` boolean that XIVAuth emits only for `character:manage` — a verified character's name now becomes `username` / `global_name` as documented, instead of every sign-in falling back to `XIVAuth User <id8>`; a contradictory, blank or unparseable entry still fails closed |
| v3.2.0 | Oct 2026 | Private stored-identity/session provider and inactive identity-transition preparation; migration required before deployment; state HMAC input separation with finite legacy compatibility, routeless development and IPv6 /64 keying; consumer verification before separate activation |
| v3.1.3 | Oct 2026 | 2026-10-04 remediation Sprint 10 — `/auth/*` rate limiting keys and tiers on the decoded path, so a percent-encoded route spelling shares the real bucket (BUG-007); a non-object JSON body gets 400 on both callbacks (BUG-056); a malformed XIVAuth roster falls back to `XIVAuth User <id8>` instead of a 500 or an empty name (BUG-057); a non-empty callback body must be `application/json` (415), closing the `text/plain` bypass of the body guard (BUG-149, oauth half); dead `decodeJWT` wrapper and coverage excludes removed (DEAD-036, DEAD-037) |
| v3.1.2 | Oct 2026 | 2026-10-03 security audit Sprint 6 — retired `xivdyetools.projectgalatine.com` origin removed from the redirect + CORS allowlist and the retired `auth.` custom-domain route dropped, both pinned by tests (FINDING-006); `[observability] enabled = false` pinned and asserted (FINDING-022) |
| v3.1.1 | Sep 2026 | 2026-09-16 deep-dive Sprint 14 — the security-headers middleware is registered before env validation, so the misconfiguration 500 carries nosniff / no-store / HSTS (BUG-017); body-size and JSON-depth middleware come from `@xivdyetools/worker-kit/body-guards`, error bodies unchanged (REFACTOR-009) |
| v3.1.0 | Sep 2026 | 2026-09-02 deep-dive — a canceled login returns to the allowlisted origin it started on instead of production (BUG-049); a non-array character roster no longer turns sign-in into a 500 (BUG-051) |
| v3.0.1 | Sep 2026 | First dead-code sweep (DEAD-019/025/026) — unused constants, `isStateSigned`, three `findUserBy*` wrappers removed; no route, token or D1 change |
| **v3.0.0** | **Aug 2026** | **BREAKING — 2026-08-29 security audit Sprint 2 (FINDING-001/002/003/010/012/013/022/023) — `/auth/refresh` removed; `orig_iat`/`xivauth_id`/`primary_character` no longer minted; `users.avatar_url` and the `xivauth_characters` roster table dropped by a hand-run migration (no known client used any of them); `Cache-Control: no-store` + `Pragma: no-cache` worker-wide; request logger drops the User-Agent; rate-limit binding fail-open events now logged; production `validateEnv` requires `RL_AUTH_10`/`RL_AUTH_20`/`RL_AUTH_30`/`TOKEN_BLACKLIST`; new wrangler-config invariant test; fixed `GET /auth/me`'s `avatar_url` (was built from the internal UUID, not the Discord snowflake)** |
| **v2.7.0** | **Aug 2026** | **2026-08-21 security audit (FINDING-001) — `/auth/refresh` grace window 24 h → shared `REFRESH_GRACE_SECONDS` (15 min); revocation blacklist entries now outlive `exp` by that window, so a revoked/leaked token can no longer be re-minted after it expires** |
| **v2.6.0** | **Aug 2026** | **Beta origin (`https://beta.xivdyetools.app`) on the redirect + CORS allowlist (unified — beta login hang fixed); migrated to `@xivdyetools/worker-kit` and `@xivdyetools/auth/encoding`** |
| **v2.5.0** | **Jul 2026** | **2026-07-18 audit (Sprint 2) — refresh rotation with `jti`-based revocation + `orig_iat` absolute session anchor (refresh chains can no longer extend a session indefinitely), state-signing hardening, single JWT verifier via `@xivdyetools/auth` 1.2.0** |
| v2.4.1 | May 2026 | FINDING-003/006 documentation — `verifyJWT()` revocation caveat (use `verifyJWTWithRevocationCheck()`), dev-env D1 placeholder note in `wrangler.toml` |
| **v2.4.0** | **Apr 2026** | **SEC-003 `jsonDepthLimit` middleware (maxDepth 10, 10 KB body, prototype pollution rejection); SEC-004 Hono `bodyLimit` (10 KB) on all `/auth/*`; REFACTOR-004 `isValidSnowflake` validation for `DISCORD_CLIENT_ID`; CORS `maxAge` 24h → 1h; migrated middleware to `@xivdyetools/worker-middleware`** |
| v2.3.10 | Mar 2026 | Lowered branch coverage threshold 90% → 88% — uncovered branches are defensive paths (Durable Objects rate limiting, error handler logger fallback, legacy unsigned state) |
| **v2.3.9** | **Mar 2026** | **BUG-013 removed STATE_TRANSITION_PERIOD — production requires HMAC-signed OAuth states** |
| v2.3.8 | Mar 2026 | Dependency updates |
| v2.3.7 | Feb 2026 | Type-check fixes, lint sweep |
| v2.3.6 | Feb 2026 | Block STATE_TRANSITION_PERIOD in production |
| v2.2.2 | Dec 2025 | Previous stable |
| v2.2.1 | Dec 2025 | Timeout protection (10s token exchange, 5s user info fetch) |
| v2.2.0 | Dec 2025 | Open redirect fix, improved state handling |
| v2.1.0 | Dec 2025 | State handling improvements |
| v1.1.0 | Dec 2025 | Refresh token improvements |
| v1.0.0 | Nov 2025 | Initial release with PKCE |

### xivdyetools-presets-api

| Version | Date | Highlights |
|---------|------|------------|
| v2.9.0 | Nov 2026 | Alphabetical preset pagination and up to 25 name suggestions for an authenticated owner |
| v2.8.3 | Nov 2026 | Retry detached preview deletion and edge purge through a durable D1 cleanup queue |
| v2.8.2 | Oct 2026 | Prepared named Discord notification binding companion after provider acceptance; protocol and separate activation holds retained |
| v2.8.1 | Oct 2026 | Prepared base hardening and continuity release with default Discord notification binding retained; named-provider selection is a separate companion |
| v2.8.0 | Oct 2026 | Private continuity receipts and membership enforcement; inactive OAuth session checks and additive migration |
| v2.7.0 | Oct 2026 | Approved-only signed bot batch lookup; database ban guards, atomic pre-moderation quota, default-off tag/link-path moderation, safe snapshots and preview concurrency/refund fixes; IPv6 /64 and bounded pagination |
| v2.6.1 | Oct 2026 | `expected_status` checked against `@xivdyetools/types`' `REVIEW_STATUSES` (2026-10-04 remediation, Sprint 26, REFACTOR-001); the two 404 bodies moderation-worker reads are pinned. No behavior change |
| v2.6.0 | Oct 2026 | 2026-10-04 remediation, Sprint 9 — every PATCH notification carries `edited_from`, the text the edit replaced, so the moderation embed can diff an edit; `previous_values` stays the Revert target only |
| v2.5.0 | Oct 2026 | 2026-10-04 remediation, Sprint 8 — a preset may not repeat a dye (BUG-010); a `null` / non-object JSON body is a 400 (BUG-064); resending unchanged text no longer re-moderates (BUG-065); a failed retention sweep fails its cron invocation (BUG-066); a self-rekey is a no-op (BUG-067); trimmed name/description minimums and example links (BUG-068, BUG-069); the moderation webhook says whether it is an edit and from which status (for BUG-003's Revert in discord-worker) |
| v2.4.0 | Oct 2026 | 2026-10-03 security audit, Sprint 3 — moderator status changes and reverts are bound to the revision the moderator reviewed (`expected_revision` / `expected_status`, fail closed with 409 `REVISION_REQUIRED` / `STALE_REVIEW`) and `GET /moderation/:presetId` added; bans match every id a session proves and a linked XIVAuth account's presets / votes / quota are re-keyed on sign-in (never while banned); no scorer → new and edited presets queue for review; example links validated and stored normalized; image moderation audited; lifted bans kept 90 days and user-level log entries 12 months, enforced by a daily production Cron Trigger that runs every retention prune; Workers Logs pinned off |
| v2.3.6 | Sep 2026 | 2026-09-16 deep-dive Sprint 16 (terminal) — body-size and JSON-depth middleware come from `@xivdyetools/worker-kit/body-guards` with the preview-image exemption (5 MB / 400, JSON check skipped) and every error body byte-identical (REFACTOR-009); `sniffImageType` calls the shared sniffer accepting png/jpeg/webp only (REFACTOR-008) |
| v2.3.5 | Sep 2026 | 2026-09-16 deep-dive Sprint 5 — `text_edit` / `flagged_edit` / `preview_upload` daily caps are reserve-then-act (insert the event, count including it, refuse and release when over; BUG-015), still best-effort on a D1 write error; `PATCH /presets/refresh-author` answers 400 instead of binding an unset display name (BUG-014); ban-check tests bind the identity, incl. an XIVAuth UUID `sub` (BUG-043); `banned_users.discord_id` documented as the resolved user id, snowflake or UUID (BUG-001 path (a)) |
| v2.3.4 | Sep 2026 | 2026-09-15 dead-code audit (DEAD-013/014/015) — the unused `truncateUnicodeSafe`, `duplicateResponse` and the orphan `VoteRow` type removed; the moderation doc no longer describes a helper nothing calls |
| v2.3.3 | Sep 2026 | Revision-bound moderator status and revert writes with atomic audit logs |
| v2.3.2 | Sep 2026 | Revision-bound owner edits; migration 0014 adds the database revision trigger |
| v2.3.1 | Sep 2026 | Preview decisions require the exact pending image key |
| **v2.3.0** | **Sep 2026** | **2026-09-02 deep-dive (Sprint 8) — a moderator status change can no longer 500 and lose its audit row (409 instead, BUG-041); the bots no longer throttle each other over service bindings and a caller cannot pick its own bucket (BUG-044); daily quota agrees with itself (BUG-042); stalled image decode fails instead of hanging (BUG-045); production refuses to start without `INTERNAL_WEBHOOK_SECRET` / `DISCORD_WORKER`; one error envelope worker-wide (REFACTOR-003)** |
| v2.2.1 | Sep 2026 | Four permanently-skipped handler tests un-skipped (DEAD-012); the "201 when the notification fails" test now asserts the dead-letter write |
| **v2.2.0** | **Aug 2026** | **2026-08-29 security audit Sprint 1 (FINDING-004/005/006/010/011/013/015/016/017/023) — `author_discord_id` dropped from anonymous responses (`is_owner` added for web callers), v1 bot signature no longer accepted, moderation fails closed and gains a per-user `text_edit` daily cap (migration 0012), owner edits capped and status-transition-safe, dead-letter rows hold only the preset id, `console.*` eliminated in favor of the structured logger (no personal fields), production `validateEnv` requires `JWT_SECRET`/`JWT_ISSUER`/`TOKEN_BLACKLIST`/`RL_PUBLIC`, new wrangler-config invariant test** |
| **v2.1.0** | **Aug 2026** | **2026-08-21 security audit (FINDING-002/015) — oauth `TOKEN_BLACKLIST` KV bound: revoked JWTs rejected by `authMiddleware`; `JWT_ISSUER` var pins `iss`; claim typing via `@xivdyetools/auth` 1.4.0** |
| **v2.0.0** | **Aug 2026** | **BREAKING — preset dyes are stainIDs (3–6 per preset; legacy itemIDs rejected loudly), `community` category dropped (migration 0007) and `appearance` / `zones` / `raids-trials` added with 1 primary + ≤2 secondary categories (0010), `example_link` (0008), moderated preview images via image-worker `POST /thumbnail` + R2 (0009), `rejection_reason`, beta CORS origin, `worker-kit`; dev/prod `wrangler.toml` split** |
| **v1.6.0** | **Jul 2026** | **2026-07-18 audit (Sprint 1) — CRITICAL: moderation self-approval gap closed (submitters could approve their own presets); state-machine transitions validated server-side with D1 `batch()` transactions and `changes()`-gated updates; migration 0006 unique preset-signature index applied to production** |
| **v1.5.0** | **Apr 2026** | **SEC-003 `jsonDepthLimit` middleware (maxDepth 10, 100 KB body, prototype pollution rejection); SEC-004 Hono `bodyLimit` (100 KB) on `/api/*`; migrated to `rateLimitMiddleware()` from `@xivdyetools/worker-middleware` (standardized `X-RateLimit-*` + `Retry-After`); CORS `maxAge` 24h → 1h; BUG-002 structured logger in `preset-service.ts`** |
| **v1.4.16** | **Mar 2026** | **BUG-012 corrupted D1 row resilience, BUG-015 dead-letter table for failed Discord notifications, BUG-016 rate limiter fail-open logging, OPT-001 category cache promise deduplication** |
| v1.4.15 | Mar 2026 | Dependency updates |
| v1.4.14 | Feb 2026 | Lint sweep |
| v1.4.13 | Feb 2026 | Enforce BOT_SIGNING_SECRET in production |
| v1.4.7 | Jan 2026 | Previous stable |
| v1.4.5 | Dec 2025 | Previous stable |
| v1.4.4 | Dec 2025 | Standardized API responses, cascade delete integration tests |
| v1.4.3 | Dec 2025 | UTF-8 safe truncation for Discord embeds |
| v1.4.1 | Dec 2025 | Perspective API 5s timeout protection |
| v1.4.0 | Dec 2025 | Race condition handling, dynamic category validation, Discord notification retries |
| v1.2.0 | Dec 2025 | Moderation pipeline enhancements |
| v1.1.0 | Dec 2025 | Initial moderation pipeline |
| v1.0.0 | Nov 2025 | Initial release |

### xivdyetools-universalis-proxy (merged into api-worker 2026-07-31)

| Version | Date | Highlights |
|---------|------|------------|
| **v1.5.0** | **Jul 2026** | **2026-07-18 audit (Sprint 7) — BUG-027 `Vary: Origin` on all responses (shared caches can't replay the wrong CORS origin), BUG-028 honest SWR cache headers (`HIT-STALE` no longer advertised as fresh), BUG-065 streamed 5 MB byte budget closes the chunked-response bypass, BUG-066 shared `getClientIp()`** |
| **v1.4.5** | **Apr 2026** | **REFACTOR-002 — wired `@xivdyetools/worker-middleware` (`requestIdMiddleware` + `loggerMiddleware`); 4 `console.error` call sites replaced with structured `getLogger(c)?.error(...)` carrying operation tags** |
| **v1.4.4** | **Mar 2026** | **OPT-002 bound upstream response size with `listings=5&entries=5` query parameters** |
| v1.4.3 | Mar 2026 | Dependency updates |
| v1.4.2 | Feb 2026 | Lint sweep |
| v1.4.1 | Feb 2026 | Structured cache logging |
| v1.3.0 | Jan 2026 | Previous stable |
| v1.2.2 | Dec 2025 | Previous stable, 5MB response size limit |
| v1.2.0 | Dec 2025 | Memory leak fix (60s entry cleanup), input validation (100 items max, ID range 1-1M) |
| v1.1.0 | Dec 2025 | Dual-layer caching (Cache API + KV), request coalescing, stale-while-revalidate |
| v1.0.0 | Dec 2025 | Initial release with CORS proxy |

### @xivdyetools/types

| Version | Date | Highlights |
|---------|------|------------|
| v3.3.0 | Oct 2026 | 2026-10-04 remediation, Sprint 26 (REFACTOR-001) — the moderation review custom_id grammar and `REVIEW_STATUSES`, shared by discord-worker, moderation-worker and presets-api; byte-identical to their former copies |
| v3.2.0 | Sep 2026 | `ColorWheelId` — the five Harmony color wheels as one literal union; `LocaleData.colorWheels?` (PR #167) |
| v3.1.0 | Sep 2026 | `LocaleData.facewearColors?` (I18N-008); `ToolKey` deprecated (covers six pre-5.0 tools, nothing reads it) |
| **v3.0.0** | **Sep 2026** | **BREAKING — `ModerationStats` field names corrected to `pending` / `approved` / `rejected` / `flagged` + `actions_last_week` (BUG-010); the old `*_count` keys never existed in the response and hid moderation-worker's "undefined" stats panel** |
| v2.0.1 | Sep 2026 | knip dead-code gate — 43 barrel exports with no in-repo consumer tagged `@public` |
| **v2.0.0** | **Aug 2026** | **5.0 wave — `FacewearColor`, `CMYK`, `invertedTetradic`, `SubRace 'Helions'` (was `'Helion'`), `CommunityPreset` multi-category / preview-image / `example_link` / `rejection_reason` fields, `MatchingMethod` 5.0 vocabulary (1.16.0 folded in, never published)** |
| **v1.16.0** | **Jul 2026** | **Schema v2 support — `FacewearColor` interface (string slug `id`, `name`, `hex`) for the split-out Facewear collection, and the `CMYK` interface for core's new conversions** |
| **v1.15.0** | **Jul 2026** | **REFACTOR-004 shared match-quality tiers — `MATCH_QUALITY_TIERS`, `classifyMatchDistance()`, `MatchQualityKey`: single source of truth for thresholds previously duplicated 4× across bot-logic/svg with inconsistent boundary operators; standardized on inclusive `<=`** |
| **v1.14.0** | **Apr 2026** | **Removed `DyeTypeFilters.excludeAlliedSocietyDyes` (post-Patch 7.5 consolidation); REFACTOR-001 added `ToolKey` / `SheetKey` types + optional `tools` / `visions` / `sheets` fields on `LocaleData` for og-worker localization** |
| v1.13.0 | Apr 2026 | REFACTOR-003 promoted `DiscordSnowflake` type and `createSnowflake` function from `@internal` to public API; REFACTOR-006 enabled `stripInternal: true` in `tsconfig.build.json` |
| v1.12.0 | Apr 2026 | `DyeTypeFilters` interface with 9 optional boolean fields for dye type and acquisition source filtering |
| v1.11.0 | Mar 2026 | `currency` field on `Dye` interface, `consolidationType` and `isIshgardian` fields for Patch 7.5 |
| v1.10.0 | Mar 2026 | Dead code cleanup wave 10b: additional internal symbol refinements |
| **v1.9.0** | **Mar 2026** | **Dead code cleanup wave 10: removed utility module, generic API response types, orphaned preset types. 31 symbols marked `@internal` and removed from main barrel** |
| v1.8.0 | Feb 2026 | DiscordSnowflake branded type with validation utilities |
| v1.7.0 | Jan 2026 | Previous stable |
| v1.1.1 | Dec 2025 | Previous stable, branded types runtime validation guidance |
| v1.1.0 | Dec 2025 | Facewear ID support (synthetic IDs ≤ -1000) |
| v1.0.0 | Nov 2025 | Initial release |

### @xivdyetools/logger

| Version | Date | Highlights |
|---------|------|------------|
| v2.4.0 | Oct 2026 | H-LOGGER source prepared: non-Error object/array error arguments use guarded field/value redaction; Discord webhook/interaction URL tokens redact across log entry points. MINOR follows the observable-output precedent; publication and consumer adoption remain separate |
| v2.3.0 | Oct 2026 | 2026-10-04 remediation Sprint 12 — minor, because log output changes (the rule 2.2.0 set): a context string gets the free-text redaction pass, so a secret inside a longer string is redacted (BUG-140; `sanitizeErrors: false` keeps the old output); a `Date`, `URL` or other `toJSON` value logs as its serialized, redacted form instead of `{}`, bounded and never throwing (BUG-141); URL user-info passwords redacted; the redact set is built once per logger (OPT-010) |
| v2.2.1 | Sep 2026 | 2026-09-16 deep-dive Sprint 9 — the browser preset's error-tracker wrapper serializes a non-`Error` value with `safeStringify`, so a circular or BigInt-bearing value no longer throws inside `logger.error()` (BUG-020; latent — no app configures a tracker) |
| **v2.2.0** | **Sep 2026** | **2026-09-02 deep-dive (Sprint 13) — a secret reachable only through a cycle is redacted (the cycle guards returned the raw original node, BUG-004); `sanitizeErrorMessage` output changes shape for non-`Bearer` auth schemes** |
| v2.1.2 | Sep 2026 | knip dead-code gate — 30 barrel exports tagged `@public` (adjudicated KEEP from DEAD-021) |
| **v2.1.1** | **Aug 2026** | **2026-08-29 security audit (FINDING-025) — value-shape scan now reaches string array items (incl. arrays nested in arrays) and bare JWT/Discord-token substrings inside `message` / `error.message` / non-Error throws; a ≥64-hex run is deliberately NOT scanned in free text (false-positive risk: content hashes, cache keys); fixed a shape bug where an array item that was itself an array logged as `{'0':…,'1':…}` instead of staying an array; S10-R8 — the cycle guard was a *global* seen-set, so a value aliased from two keys was redacted only at its first reference, now an ancestor (recursion-path) set so every reference is redacted; S10-R12 — that fix's own node-visit budget (added to bound the ancestor set's exponential cost on a heavily-aliased structure) turned out to fail OPEN, emitting anything past a ~5000-node cutoff completely unscanned — replaced with memoization (every node processed exactly once, aliases resolve to the same redacted object, no cutoff to fail open past); S10-R14 — memoization surfaced a matching bug one layer down in `safeStringify` (global "seen" set on every `JsonAdapter.write` line started reading aliased-not-circular references as cycles, dropping repeated data) — fixed with the same path-scoped technique; S10-R18 — path-scoping then serializes a shared subtree once per PATH to it, exponential on a maximally-aliased structure (the fix round's own 40-level test case: unbounded, never finished) — `safeStringify` now carries its own fail-CLOSED bound (50,000 values/call, `"[Truncated]"` past it — loses diagnostics, not secrets, since everything reaching it is already redacted, unlike the fail-open redaction budget S10-R12 removed)** |
| **v2.1.0** | **Aug 2026** | **2026-08-21 security audit (FINDING-026) — `safeStringify` (cycles / BigInt never throw in `write()`), `message` + non-Error throws sanitized, redact list extended, value-shape redaction (Bearer / JWT / Discord-token / long hex), browser `errorTracker` stack sanitized** |
| **v2.0.0** | **Aug 2026** | **BREAKING — 2026-08-18 dead-code audit (DEAD-021): `perf` (`./browser`), `getRequestId(request)` (`./worker`) and `createSimpleLogger` removed; the false DEAD-070 claim that `getRequestId` was still used internally corrected** |
| **v1.3.0** | **Jul 2026** | **2026-07-18 audit (Sprint 6) — BUG-024 case-insensitive redaction with sensitive-suffix heuristic + WeakSet cycle guard (depth cap removed), BUG-025 JSON-shaped error-message sanitization, BUG-026 `errorTracker` path redacts before forwarding, OPT-020 child loggers time with their own context** |
| v1.2.2 | Mar 2026 | Dependency updates |
| v1.2.1 | Feb 2026 | Dead code cleanup wave 11: removed `getRequestId` from barrel, 10 symbols marked `@internal` |
| v1.2.0 | Feb 2026 | Array recursion for redaction, merge custom redactFields with defaults |
| v1.1.3 | Feb 2026 | Lint fixes |
| v1.1.0 | Jan 2026 | Previous stable |
| v1.0.2 | Dec 2025 | Previous stable, Authorization pattern fix |
| v1.0.1 | Dec 2025 | Secret redaction pattern fixes |
| v1.0.0 | Nov 2025 | Initial release |

### xivdyetools-moderation-worker

| Version | Date | Highlights |
|---------|------|------------|
| v1.9.2 | Nov 2026 | Activation: linked-ID ban confirmation is on in production (`LINKED_BAN_CONFIRMATION_ENABLED`); the development worker stays off |
| v1.9.1 | Oct 2026 | Conditional Bot Logic 5 adoption; preserve sanitization, private replies and inactive confirmation behavior; registry/publication/consumer acceptance held |
| v1.9.0 | Oct 2026 | Inactive private linked-ID confirmation, explicit partial-ban expansion, recorded-scope unban and neutral decision posts |
| v1.8.4 | Oct 2026 | Complete path-only link reviews, revision-bound action guards and stale-message refresh; companion for later metadata-moderation activation |
| v1.8.3 | Oct 2026 | Bot-logic 4.12.0: shared embed sanitizer escapes Discord angle tokens and strips additional invisible controls; review routing and decisions unchanged |
| v1.8.2 | Oct 2026 | Review custom_id grammar from `@xivdyetools/types` (2026-10-04 remediation, Sprint 26, REFACTOR-001); a parity test pins the routing prefixes. No visible change |
| v1.8.1 | Oct 2026 | 2026-10-04 remediation, Sprint 17 — a losing concurrent click no longer overwrites the winner (BUG-052); a stale-deploy 404 keeps the buttons (BUG-054); success embeds drop stale Error / Review fields (BUG-050); trimmed ban reasons (BUG-051); a refreshed review says what Revert restores; dead middleware, helpers, parameter, ban suffix and strings removed (DEAD-025 to DEAD-030) |
| v1.8.0 | Oct 2026 | 2026-10-03 security audit, Sprint 4 — approve / reject / revert are bound to the revision the moderator reviewed (new `preset_<action>_<uuid>:<rev>:<status>` buttons; a legacy button or a stale one refreshes the embed and asks for a second click; `/preset moderate approve|reject` answers with a revision-bound confirm button); bans written and matched by `xivauth_id` too; a lifted ban's username and reason are blanked; unban restore skips presets whose dyes collide; revert refuses a banned author; Workers Logs pinned off. Deploy with presets-api 2.4.0 in one window |
| v1.7.3 | Sep 2026 | 2026-09-16 deep-dive Sprint 6 — `/preset ban_user` / `unban_user`, the confirm button and the reason modal accept an XIVAuth UUID as well as a Discord snowflake, so XIVAuth-only authors can be banned (BUG-001 path (a): the UUID is stored in `banned_users.discord_id`); presets-api requests carry a 10 s `AbortSignal` (BUG-016); the rate-limit KV-error test pins fail-open (BUG-035) |
| v1.7.2 | Sep 2026 | 2026-09-15 dead-code audit (DEAD-009/010/011/012) — unbatched `hideUserPresets`/`restoreUserPresets` wrappers, the unused fetch-logging wrappers, their now-orphaned `sanitizeHeaders` helper and `Translator.getMeta` removed; ban/unban still batch the statement builders with their audit rows |
| v1.7.1 | Sep 2026 | Bundle auth 2.0.2 to bound interaction streams while reading |
| v1.7.0 | Sep 2026 | English-only by design, and now says so once — the six-locale `Record` that always resolved to English collapsed to one table (I18N-009) |
| **v1.6.2** | **Sep 2026** | **2026-09-02 deep-dive (Sprint 7) — `/preset moderate action:stats` shows real numbers instead of "undefined" ×4 (BUG-010, needs types 3.0.0); moderation strings honor the language set through the main bot's `/preferences` (BUG-001); a stalled follow-up no longer leaves "thinking…" forever (BUG-040)** |
| v1.6.1 | Sep 2026 | Base64URL from `@xivdyetools/auth/encoding`; first dead-code sweep (DEAD-014–019) |
| **v1.6.0** | **Aug 2026** | **2026-08-29 security audit — ban/unban/hide/restore written to `moderation_log` via presets-api migration 0013 (FINDING-018); ban log line ids-only (FINDING-011); rate-limiter fail-open surfaced (FINDING-012); production refuses every request while an RL binding is missing (FINDING-013); v1 bot signature no longer sent (FINDING-015); `wrangler.toml` invariant test (FINDING-023)** |
| **v1.5.0** | **Aug 2026** | **2026-08-21 security audit — native `RL_COMMAND` / `RL_AUTOCOMPLETE` rate-limit bindings (FINDING-003); autocomplete moderator-gated (FINDING-006); ban-flow `custom_id`s carry only the snowflake, username resolved from D1 (FINDING-007); command registration guild-scoped** |
| **v1.4.0** | **Aug 2026** | **Image-only queue entries marked instead of mis-approved; new preset category rows; `worker-kit`; dev/prod `wrangler.toml` split (bare deploy = routeless `-dev` worker)** |
| **v1.3.0** | **Jul 2026** | **2026-07-18 audit (Sprint 5) — BUG-035 throw-safe outcome-checked Discord API wrappers (failures logged, not silently dropped), BUG-073 `MODERATOR_IDS` parsed via the shared `@xivdyetools/bot-logic` grammar** |
| **v1.2.0** | **Apr 2026** | **SEC-001 global `onError` handler prevents stack-trace leakage; SEC-005 placeholder `DISCORD_CLIENT_ID` detection at startup; migrated request-ID/logger/rate-limit middleware to `@xivdyetools/worker-middleware`; ARCH-001 removed `nodejs_compat`; BUG-001 strict TypeScript checks** |
| v1.1.9 | Mar 2026 | ARCH-001 deploy trigger fix for crypto transitive dependency |
| v1.1.8 | Mar 2026 | Dependency updates |
| v1.1.7 | Feb 2026 | Lint fixes |
| v1.1.6 | Feb 2026 | Fix safeParseJSON prototype pollution, fix rate limit HTTP 429 response |
| v1.1.5 | Feb 2026 | Startup env validation |
| v1.0.1 | Jan 2026 | Previous stable |
| v1.0.0 | Dec 2025 | Initial release, separate moderation bot for community presets |

### xivdyetools-og-worker

| Version | Date | Highlights |
|---------|------|------------|
| v2.12.5 | Nov 2026 | Preview images render through edge-cache read failures and remain available when cache writes fail |
| v2.12.4 | Nov 2026 | Conditional F-OG source: locale-aware regional glyph selection, real route/font regression tests and new cache identity; release and deployed acceptance held |
| v2.12.3 | Nov 2026 | Conditional Core 6/SVG adoption; preserve card rendering and advance the app-version cache identity; registry/publication/consumer acceptance held |
| v2.12.2 | Oct 2026 | A-OG-COPY: default Harmony subtitles say ten types in all six languages; new Worker cache version retires prior beta cards |
| v2.12.1 | Oct 2026 | SVG 4.4.1: default-card text fitting is linear with unchanged content, font measurements, layout and routes |
| v2.12.0 | Oct 2026 | 2026-10-04 remediation, Sprint 11: gradient previews follow the shared `interpolation` (new query key) and draw the page's own steps (6,682 / 6,682 share links match the page end to end); the extractor card follows `?algo=`; legacy `?algo=` spellings fixed on harmony; custom-color shares unfurl named; cache key splits only where a route reads the key; a repeated query key gets a 400; fr presets name and de Glamour Reader description fixed; resvg allocations freed |
| v2.11.3 | Oct 2026 | Core 5.10.0 (2026-10-04 remediation, Sprint 13): CJK subsets re-cut for the new sheet names; de/fr swatch link descriptions reworded so no gendered word precedes the sheet name; the version retires cached HSL mixer cards with a gray input (BUG-035) |
| v2.11.2 | Oct 2026 | CJK font subsets re-cut for core 5.8.1 (Korean / Chinese race and clan names from the game clients); cached cards retire with the version |
| **v2.11.0** | **Sep 2026** | **The Glamour Reader's card (design turn 4): `/glamour` routed in both environments, `glamour/default.png` on the 2a shape with glyph 1a and no method tag (the reader measures no color distance), strings ×6, CJK subsets re-cut. The default card's one-liner now wraps (up to three lines, the deck grows) instead of running off the card's edge, which is what the live EN Mixer and DE Gradient cards did** |
| v2.10.4 | Sep 2026 | Swatch Matcher cards draw the creator's lip, face-paint, highlight and tattoo colors (core 5.7.0); the bump retires cached cards |
| v2.10.3 | Sep 2026 | 2026-09-19 i18n audit follow-up (maintainer naming decisions 2026-09-20) — card names quote the official tool titles in every language: the Swatch Matcher card said "Character Matcher" in de / ja / ko / zh while English already said Swatch Matcher, and the Harmony card now reads Harmony Explorer ×6 (its "Color Harmony" shortening was cut from the retired three-word title); the fr and ko Budget lines name the Market Board (`tableau des ventes`, `장터`) instead of a generic "market price"; crawler descriptions: de `Glamour` → `Projektion`, ko `환영 장비` → `코디`, ko `시장 게시판` → `장터`. No font re-cut needed — every new string is drawable from the existing subsets (font-coverage green). The version bump is what retires the cached cards |
| v2.10.2 | Sep 2026 | 2026-09-16 deep-dive Sprint 10 — `wheel` is keyed into the cache only for the harmony dye card, not `/og/harmony/default` (BUG-018); the two SPA pass-through fetches carry a 5 s `AbortSignal` and fall back to the app redirect on timeout (OPT-001) |
| v2.10.1 | Sep 2026 | Crawler metadata logs retain only tool, locale and crawler category |
| **v2.10.0** | **Sep 2026** | **`/og/harmony/*` reads `?wheel=` (PR #167) — allowlisted against core's `COLOR_WHEEL_IDS`, cache-keyed beside `lang`/`frame`/`algo`, elided when `rgb`; the footer carries a short wheel tag so the X frame says which wheel chose the dyes** |
| v2.9.0 | Sep 2026 | The mixer card ranked its headline dye by a hardcoded `ciede2000` while tagging it with the requested `?algo=` (BUG-023, third and last instance) |
| v2.8.0 | Sep 2026 | The mixer card honors `?mode=` (ALGO-003 — every shared mix had unfurled as CIELAB); `mode` joins the query-key allowlist and the edge cache key |
| v2.7.0 | Sep 2026 | Share links carry `?lang=` on to the app (I18N-002); CJK subsets are static instances so bold renders bold (FONT-001); locales from core's `SUPPORTED_LOCALES` |
| v2.6.1 | Sep 2026 | `?algo=` chooses the harmony card's dyes, not just its printed numbers; `distinguish` no longer breaks ties by array order |
| **v2.6.0** | **Sep 2026** | **Harmony convergence — the card selects through core's `generateHarmonySlots` (it had rotated hue in LCh where the page rotates in HSV, a third algorithm)** |
| **v2.5.0** | **Sep 2026** | **2026-09-02 deep-dive (Sprint 11) — every Swatch share unfurled as the generic default card (BUG-021: the worker read the retired `?hex=`/`?sheet=` pair, not `?slot=&i=`); the version number now rides every `/og/*` edge-cache key (BUG-025), so bumping it is what retires rendered cards** |
| **v2.4.0** | **Aug 2026** | **2026-08-29 security audit (FINDING-024, OG-4) — `/og/*` allows only `lang`/`frame`/`algo` query keys and every path parameter must be canonical (no leading zeros, wrong case, `%2F` spellings, silently-dropped dye-list entries, or the `default` preset slug, which now renders the reserved default card after it was found to collide with a real not-found render under one cache key), `.png` stays optional but only as a true trailing suffix, `HEAD` is cacheable like `GET`, and the edge cache key is the canonical decoded path × resolved lang × resolved frame × raw algo instead of the full URL — closing the cache-defeat amplification for every *malformed or non-canonical* spelling of a card (two narrower residuals remain, both bounded by the WAF rule, not the cache key: distinct-id enumeration, and a card's own dye-list/count tail past what it actually draws — the crawler's own emitted links no longer produce the latter); plus the card font-weight fix (Space Grotesk/Onest ship as static instances, fixing every band name rendering at Light instead of its intended weight)** |
| **v2.3.0** | **Aug 2026** | **2026-08-21 security audit (FINDING-005) — /og/* segment-length guard (400), linear-time `fit`/`wrapName` (a 16 KB not-found label took 177 s), not-found echo capped at 32 chars, `caches.default` edge cache for rendered PNGs** |
| **v2.2.0** | **Aug 2026** | **2026-08-20 i18n audit (14 findings) — `OG_EMBED` ×6: every `og:title` / `og:description` sentence authored in all six locales (they had been English templates with localized nouns spliced in); `OG_ROLE` band words ×6; no web-app share link had ever carried `?lang=`, so the localized path was unreachable until the companion web-app fix** |
| **v2.1.0** | **Aug 2026** | **Dead-code audit cleanup: extractor / presets / budget embeds reach their cards (were unreachable — root default only), `/presets/:id` crawler route, comparison honors `?frame=x`, `?algo=` rides harmony/gradient/mixer image URLs, ~500 lines of 15E-rewrite sediment removed (color-sheet lookup, `base.ts`), CJK subsets −45 KB, base tsconfig flags restored** |
| **v2.0.0** | **Aug 2026** | **15E band cards for all nine tools (Discord 1200×1050 + X 1200×630), per-tool default cards, `?lang=` localization, stainID paths, `@xivdyetools/svg` 2.0.0 frame system, routed beta env (`deploy-og-worker-beta.yml`)** |
| **v1.4.0** | **Jul 2026** | **2026-07-18 audit (Sprint 7) — BUG-031 validated `?algo=` and 3-dye `ratio` parameters are finally honored (the "Algorithm:" footer no longer advertises math that didn't run), BUG-068 explicit `{ browser, edge }` cache TTLs, BUG-069 self-fetch guard on pass-throughs, REFACTOR-009 local SVG fork replaced by `@xivdyetools/svg` re-exports (~230 lines)** |
| v1.3.0 | May 2026 | CJK font subsets bundled (Noto Sans SC + KR, 466 KiB total) — ja/ko/zh dye names render on OG cards instead of falling back to English; new `scripts/subset-cjk-fonts.py` |
| **v1.2.0** | **Apr 2026** | **REFACTOR-001 OG embed metadata localized via `?lang=` query param — all 6 locales preloaded at module init; `harmonyToKey()` kebab-to-camel converter; REFACTOR-002 wired `@xivdyetools/worker-middleware`; global `app.onError` handler with structured logging; 6 new vitest cases (total: 344)** |
| **v1.1.0** | **Apr 2026** | **TEST-003 added 50 route-level integration tests (parameter validation, boundary values, crawler routing, health check, fallback routes); migrated middleware to `@xivdyetools/worker-middleware`; ARCH-001 removed `nodejs_compat`; BUG-001 strict TypeScript checks** |
| v1.0.7 | Mar 2026 | ARCH-001 deploy trigger fix for logger transitive dependency |
| v1.0.6 | Mar 2026 | Dependency updates |
| v1.0.5 | Feb 2026 | Lint fixes |
| v1.0.4 | Feb 2026 | NaN validation for dyeId parameters, escapeHtml for themeColor |
| v1.0.3 | Feb 2026 | Parameter bounds validation |
| v1.0.0 | Jan 2026 | Initial release, dynamic OpenGraph metadata for social media previews |

### xivdyetools-image-worker

| Version | Date | Highlights |
|---------|------|------------|
| v1.3.5 | Oct 2026 | A-IMAGE: reject 16-bit PNGs before Photon, bound input/output memory, avoid redundant decode and release thumbnail intermediates early; corrected bot manual must precede the 5 MiB cap |
| v1.3.4 | Oct 2026 | 2026-10-04 remediation Sprint 21 — the unused `@` path alias removed from `vitest.config.ts` and `tsconfig.json` (DEAD-038); bundle unchanged |
| v1.3.3 | Oct 2026 | 2026-10-03 security audit (FINDING-022, Sprint 10) — Workers Logs pinned off in both `wrangler.toml` blocks, asserted by `src/wrangler-config.test.ts`; no behavior change |
| v1.3.2 | Sep 2026 | 2026-09-16 deep-dive Sprint 15 — the magic-byte table and `detectImageFormat` come from `@xivdyetools/worker-kit/image-sniff` (REFACTOR-008); the local byte-table test exercises the import unchanged |
| v1.3.1 | Sep 2026 | 2026-09-15 dead-code audit (DEAD-017) — `Env` is now an explicit empty binding contract (`Record<string, never>`) instead of carrying an `ENVIRONMENT` member nothing sets or reads |
| **v1.3.0** | **Sep 2026** | **2026-09-02 deep-dive (Sprint 12) — the dimension cap admitted the 4096² input it existed to reject (BUG-052: `>` not `>=`), and two 64 MiB RGBA buffers exceed the 128 MiB isolate; pixel cap 16 MP → 9.4 MP, everything up to 4K still passes** |
| v1.2.1 | Sep 2026 | `getImageDimensions` removed (DEAD-027); knip dead-code gate — clean on first run |
| **v1.2.0** | **Aug 2026** | **2026-08-29 security audit (FINDING-023) — `src/wrangler-config.test.ts` pins no routes, `workers_dev = false` + new `preview_urls = false` in both environments, exactly one named environment, and the production `name` both discord-worker's and presets-api's `IMAGE_WORKER` bindings depend on; in-code guard refuses any `*.workers.dev` hostname with a `404` before fetch/decode (defense in depth); closes the four-worker config-drift test set (presets-api, oauth, moderation-worker, image-worker); also fixes a `redirect: 'error'` `TypeError` on a Discord CDN redirect hop** |
| **v1.1.0** | **Aug 2026** | **2026-08-21 security audit (FINDING-004) — header-only dimension gate before photon decodes (PNG/JPEG/GIF/WebP/BMP; 4096 px / 16 MP), `maxDimension` validated, byte caps enforced while streaming on /extract fetches and /thumbnail bodies** |
| **v1.0.0** | **Aug 2026** | **Initial release — split out of `discord-worker` (`docs/operations/IMAGE_WORKER_SPLIT.md`) to carry `@cf-wasm/photon`, bringing `discord-worker` back under Cloudflare's 3 MiB gzip limit (3,209.3 → 2,589.70 KiB). `POST /extract` decodes an image URL and returns raw RGBA pixels; `POST /thumbnail` returns a WebP preview for presets-api's preview images; reachable only via the `IMAGE_WORKER` service bindings (discord-worker, presets-api), no public surface** |

### @xivdyetools/test-utils

| Version | Date | Highlights |
|---------|------|------------|
| v3.0.0 | Oct 2026 | Major (bookkeeping; private, never published) — 2026-10-04 remediation Sprint 19: the D1 mock's `first()` resolves `null` on a miss (BUG-147); KV and R2 mock `list()` sort keys and resume after a deleted cursor key (BUG-148); `createMockD1()`, `randomStainId()` and the `./auth` subpath removed (DEAD-042, DEAD-043, DEAD-044); the self-referential `integration/` suite deleted (DEAD-041) |
| v2.0.1 | Sep 2026 | 2026-09-16 deep-dive Sprint 0 (BUG-007, BUG-021) — `createMockDye()` default stainIDs are a deterministic 1..254 counter (`resetMockDyeSequence()` exported) instead of a random draw that collided ~1/254 per pair; `{ stainID: null }` honored |
| **v2.0.0** | **Sep 2026** | **Major (bookkeeping — private, never published) — mocks tightened to match the services they stand in for: the KV mock's `list()` paginates like real KV (BUG-098, which had hidden BUG-035), R2 `httpMetadata` readable (BUG-100), D1 `bind()` validates and returns a new statement, KV `put()` rejects `expirationTtl` < 60 s, `createMockDye()` can represent a real dye; `_setBatchFailure` / `_query` / `_boundValues` added on the D1 mock** |
| v1.3.1 | Sep 2026 | knip dead-code gate — unused `integration/setup.ts` helpers deleted (the one package that deletes rather than tags, having no npm consumers) |
| **v1.3.0** | **Aug 2026** | **2026-08-29 security audit (FINDING-015, Sprint 11 fix round) — `auth/signature.ts`'s v1 bot-signature helpers (`createBotSignature`/`createTimestampedSignature`/`verifyBotSignature`) removed once their only remaining consumer, `bot-authentication.test.ts`'s v1-signature test blocks, was deleted (presets-api accepts only v2); that integration suite narrows from 15 tests to 5, keeping the still-live dev/test bypass and Authorization-rejection coverage** |
| v1.2.0 | Jul 2026 | Monorepo 2.0 Tier 1 — package made workspace-private and unpublished from npm; factories updated for schema v2 |
| v1.1.8 | Jul 2026 | 2026-07-18 audit (Sprints 1 & 6) — BUG-062 MockD1 `exec()` keeps `_queries`/`_bindings` index-aligned; `batch()` routes through `run()` semantics (honors RETURNING + mutation meta) |
| v1.1.7 | Mar 2026 | Mock dye factories updated with `currency`, `consolidationType`, `isIshgardian` fields |
| v1.1.6 | Mar 2026 | Dependency updates |
| v1.1.5 | Mar 2026 | Dependency updates |
| v1.1.4 | Mar 2026 | Dead code cleanup wave 14: removed legacy counter infrastructure, factories now use `randomId()` for parallel safety |
| v1.1.3 | Feb 2026 | Fix D1 mock bind timing and batch results |
| v1.1.2 | Feb 2026 | Lint fixes |
| v1.1.0 | Jan 2026 | Previous stable |
| v1.0.3 | Dec 2025 | Previous stable |
| v1.0.0 | Nov 2025 | Initial release |

### @xivdyetools/auth

| Version | Date | Highlights |
|---------|------|------------|
| v3.0.0 | Oct 2026 | H-AUTH source prepared: canonical unpadded Base64URL and lowercase 64-hex signatures; MAJOR because the exported hex verifier no longer accepts uppercase/mixed-case digests. Generic hex decoding and v2 signing bytes remain unchanged; publication/adoption pending |
| v2.0.2 | Sep 2026 | Enforce Discord byte caps during streaming, cancel early, verify original bytes |
| v2.0.1 | Sep 2026 | knip dead-code gate — 17 barrel exports tagged `@public` (the four encoding helpers are live via `@xivdyetools/auth/encoding`, only the root re-export is unreferenced) |
| **v2.0.0** | **Aug 2026** | **BREAKING — 2026-08-29 security audit (FINDING-015): `verifyBotSignature` (v1 bot request signature, `timestamp:userId:userName`, no request binding) removed from `hmac.ts` and the barrel; `createBotSignatureV2`/`verifyBotSignatureV2` (1.4.0) are now the only signature scheme. No in-repo caller remained — `presets-api` 2.2.0, `discord-worker` 5.1.0 and `moderation-worker` 1.6.0 had already stopped accepting/sending v1** |
| **v1.4.0** | **Aug 2026** | **2026-08-21 security audit — `revokeToken` TTL = exp + `REFRESH_GRACE_SECONDS` (FINDING-001); `verifyJWT` claim typing, `nbf`, `issuer`/`audience` options (FINDING-015)** |
| **v1.3.0** | **Jul 2026** | **Monorepo 2.0 Tier 1 — absorbed `@xivdyetools/crypto` v1.1.2: Base64URL and hex utilities now live at `@xivdyetools/auth/encoding`. API identical; only the import specifier changes** |
| **v1.2.0** | **Jul 2026** | **2026-07-18 audit (Sprints 2 & 6) — `jti`-based revocation + `orig_iat` absolute session anchoring primitives (consumed by oauth's refresh rotation); BUG-059 `verifyDiscordRequest` body-size check measures UTF-8 bytes, not UTF-16 code units** |
| **v1.1.2** | **Mar 2026** | **BUG-005 LRU cache true ordering fix, BUG-010 require `sub` claim in JWT verification (security hardening)** |
| v1.1.1 | Mar 2026 | Dependency updates |
| v1.1.0 | Feb 2026 | Require exp claim, 32-byte min key, deduplicate JWT verification, CryptoKey caching |
| v1.0.3 | Feb 2026 | Lint fixes |
| v1.0.2 | Jan 2026 | Previous stable |
| v1.0.0 | Nov 2025 | Initial release |

### @xivdyetools/crypto (retired — merged into `@xivdyetools/auth/encoding` 2026-07-30)

| Version | Date | Highlights |
|---------|------|------------|
| v1.1.2 | Jul 2026 | Release-infrastructure validation — first publish via npm trusted publishing (OIDC); contents identical to 1.1.1 |
| v1.1.1 | Jul 2026 | OPT-019 chunked `String.fromCharCode.apply` in `base64UrlEncodeBytes` — identical output, ~10-50× faster for KB+ payloads |
| v1.1.0 | Feb 2026 | Validate hex input in hexToBytes |
| v1.0.0 | Nov 2025 | Initial release |

### @xivdyetools/worker-kit

| Version | Date | Highlights |
|---------|------|------------|
| v1.6.1 | Nov 2026 | Packaging patch, no source change — the optional `hono` peer range is `^4.13.18` (was `^4.13.7`), so `./body-guards` can no longer be paired with a hono whose `bodyLimit()` keeps one object per transfer chunk (GHSA-39q9-qp46-w8xg); `@upstash/redis` is `^1.41.0`, matching `main`, where the range had moved since the 1.6.0 publish without a bump |
| v1.6.0 | Oct 2026 | Opt-in `getClientIp` IPv6 /64 network keys with mapped-IPv4 and malformed-input compatibility; existing callers stay opted out; explicit `/glamour` 5/minute preset without burst selects Discord's existing RL_5 binding |
| v1.5.0 | Oct 2026 | 2026-10-04 remediation Sprint 16 — minor, for behavior changes (as 1.2.0 and 1.3.0): `jsonDepthLimit` recognizes JSON case-insensitively and `+json` while still guarding anything the old substring test did (BUG-149); a `formatError` response gets the computed `X-RateLimit-*` / `Retry-After` headers it lacks (BUG-150); `KVRateLimiter.reset()` / `resetAll()` page the KV cursor and delete the whole prefix (BUG-151); pins logger 2.3.0 |
| v1.4.1 | Sep 2026 | Packaging patch — the optional `@cloudflare/workers-types` peer range admits 5.x as well as 4.x (was `^4.0.0`, so `npm install` next to the 5.x line every Worker here uses failed with `ERESOLVE`); the optional `hono` peer stays at 1.4.0's `^4.13.7`; no code change — the published files differ from 1.4.0 only in `package.json` and the README line quoting the peer ranges |
| v1.4.0 | Sep 2026 | 2026-09-16 deep-dive Sprint 13 — two new subpaths: `/body-guards` (`bodyGuards({ maxSize, maxDepth, onTooLarge, onInvalidJson, exempt })` → `bodySizeLimit` + `jsonDepthLimit`, the oauth and presets-api copies folded in, REFACTOR-009) and `/image-sniff` (`detectImageFormat`, `sniffImageType(bytes, accept)`, `IMAGE_MAGIC_BYTES` — image-worker's table is the source of truth, REFACTOR-008); `body-guards` is subpath-only (it imports `hono/body-limit` at runtime and `hono` is an optional peer) |
| **v1.3.0** | **Sep 2026** | **2026-09-02 deep-dive (Sprint 15) — `MemoryRateLimiter.check()` truncated history a wider window still needed (BUG-097; retention now bounded by the key's largest window); `X-RateLimit-*` headers no longer dropped for handlers returning a raw `Response`; the native binding key format changed, so every counter resets once on deploy** |
| v1.2.1 | Sep 2026 | knip dead-code gate — 20 barrel exports tagged `@public` (incl. the published `/rate-limiter/presets` subpath) |
| **v1.2.0** | **Aug 2026** | **2026-08-29 security audit (FINDING-010 + FINDING-012) — rate-limit fail-open / backend-error log lines carry a `keyScope`, never the raw client IP or Discord id, at all six sites across the middleware and the three fallible backends; `console.warn` fallback when no logger is configured (previously silent); `CloudflareRateLimiter`'s constructor validates every tier's `binding.limit` is callable and throws rather than fail-opening per-request** |
| **v1.1.0** | **Aug 2026** | **2026-08-21 security audit (FINDING-003) — `CloudflareRateLimiter`, a backend over the native Workers Rate Limiting binding (atomic per-colo counting, no storage writes); now the preferred per-client limiter over KV, which cannot throttle a fast client. This is the version actually first published to npm, 2026-08-28 (hand-published, see `POST_MERGE_CHECKLIST.md`) — 1.0.0 below never reached the registry** |
| **v1.0.0** | **Aug 2026** | **New package — never published to npm; superseded by 1.1.0 before the first publish. Monorepo 2.0 Tier 1 merger of `@xivdyetools/worker-middleware` v1.2.0 and `@xivdyetools/rate-limiter` v1.5.0 (both source trees moved verbatim, neither API changed); optional `hono`/`@cloudflare/workers-types` peers; `hono` floor raised to `^4.12.34` (2026-08-09 audit FINDING-001, CORS ReDoS)** |

### @xivdyetools/rate-limiter (retired — merged into `@xivdyetools/worker-kit/rate-limiter` 2026-07-31)

| Version | Date | Highlights |
|---------|------|------------|
| **v1.5.0** | **Jul 2026** | **2026-07-18 audit (Sprints 5 & 6) — BUG-022 fake optimistic concurrency removed from `KVRateLimiter` (honest best-effort fixed window, 3 → 2 KV reads per admitted request), BUG-023 per-key window cleanup, BUG-055 real Upstash TTL in `Retry-After`, BUG-064 consistent window key across `checkOnly`/`increment`** |
| **v1.4.4** | **Mar 2026** | **OPT-005 in-place `splice()` for `cleanupOldEntries()`, direct array access for `pruneOldestEntries()` (performance)** |
| v1.4.3 | Mar 2026 | Dependency updates |
| v1.4.2 | Mar 2026 | Dead code cleanup wave 12: deleted orphaned barrel file, removed duplicate interface |
| v1.4.1 | Feb 2026 | Lint fixes |
| v1.4.0 | Feb 2026 | Atomic Upstash pipeline, default trustXForwardedFor to false, KV off-by-one fixes |
| v1.3.1 | Feb 2026 | Lint fixes |
| v1.3.0 | Jan 2026 | Previous stable |
| v1.0.0 | Nov 2025 | Initial release |

### @xivdyetools/svg

| Version | Date | Highlights |
|---------|------|------------|
| v4.4.2 | Oct 2026 | Conditional SVG compatibility patch for Core 6; retained APIs and rendered output unchanged; registry/publication/consumer acceptance held |
| v4.4.1 | Oct 2026 | A-SVG security companion: `fitText` scans code-point prefixes in linear time with identical legacy output, numeric behavior, widths and public API; core 5.16.0 publication precedes this publish |
| v4.4.0 | Oct 2026 | 2026-10-04 remediation, Sprints 14+28 — `formatContrastRatio`, one floored printer for card, embed and `/compare` (BUG-142); whole gradient step ranges (BUG-146); glamour footer wraps at clauses with an 11 px look label (I18N-015, BUG-145); the frame-budget gate covers every card (BUG-144); `scanEmittedGlyphs` fails closed (BUG-143); `LEDGER_GROUP_H` / `LEDGER_ROW_H` back in the barrel (REFACTOR-003) |
| v4.3.0 | Sep 2026 | `generateGlamourCard` — the /glamour card (2a): pieces in slot order, a second row kind beside measuredRow |
| v4.2.0 | Sep 2026 | The Glamour Reader glyph (1a: a tunic with the dye on a chest chip), compact + detail |
| v4.1.0 | Sep 2026 | `HarmonyCardOptions.wheelLabel` — printed under the harmony type for a non-default color wheel, fitted to the header row it shares with the `/HARMONY` pill (PR #167) |
| **v4.0.0** | **Sep 2026** | **⚠️ BREAKING — `PresetSwatchOptions.authorLine` / `emptyLabel` required and `authorName` / `voteCount` removed: the caller passes finished localized text (I18N-011); the `★` vote glyph rendered as tofu in every bundled face (FONT-002)** |
| v3.1.0 | Sep 2026 | `bandInk` exported so og-worker's diverging fork (white `onDim` 0.78 vs 0.72) could be deleted (REFACTOR-002); `/gradient` verdict and legend measured with `textWidth` before wrapping — CJK sentences no longer overrun the card (BUG-054) |
| v3.0.1 | Sep 2026 | CJK fallback order JP → SC → KR asserted by test (F-17); no API change |
| **v3.0.0** | **Aug 2026** | **⚠️ BREAKING — chara-name privacy (2026-08-29): `SwatchCardOptions.charName` → `title`, a neutral card label that is never the character's name or the attachment filename** |
| **v2.0.1** | **Aug 2026** | **2026-08-21 security audit (FINDING-028) — `escapeXml` strips XML-illegal controls / U+FFFE / U+FFFF / lone surrogates; `fill` attributes escaped in contrast-card, gradient, dye-info-card, swatch-card** |
| **v2.0.0** | **Aug 2026** | **5.0 card frame system (`frame.ts`: 400 px canvas, 350 px ceiling, `CARD_DARK` / `CARD_LIGHT`), nine new generators (`generateContrastCard`, `generateA11yCard`, `generateBudgetLedger`, `generateNearestSheet`, `generateSwatchCard`, …), icon home (`icons/tool-icons.ts`), Fragment Mono + JP/SC/KR font stacks, `frame-budget` guard; five 4.x `build*Svg` modules deleted** |
| v1.2.1 | Jul 2026 | Release-infrastructure validation — publish via npm trusted publishing (OIDC), confirming `workspace:*` rewriting under npm 11; contents identical to 1.2.0 |
| **v1.2.0** | **Jul 2026** | **2026-07-18 audit (Sprint 6) — BUG-056 emoji removed from SVG text (bundled fonts have no emoji glyphs), BUG-060 code-point-safe truncation (no bisected surrogate pairs), BUG-063 single-step gradient NaN guard, REFACTOR-019 `escapeXml` on every string attribute** |
| v1.1.2 | Mar 2026 | Dependency updates, type imports migrated from core → @xivdyetools/types |
| v1.1.1 | Mar 2026 | Dead code cleanup wave 13: extracted rgbToHsv(), standardized truncation, cleaned unused params |
| v1.1.0 | Feb 2026 | Shared truncateText/estimateTextWidth, fix double XML escaping, fix CJK badge width |
| v1.0.1 | Feb 2026 | Lint fixes |
| v1.0.0 | Feb 2026 | Initial release |

### @xivdyetools/bot-logic

| Version | Date | Highlights |
|---------|------|------------|
| v5.1.1 | Dec 2026 | Localized guidance for skipped dye slots in preset edits |
| v5.1.0 | Dec 2026 | `executeSwatch` takes `color` (a typed hex) and returns `INVALID_COLOR`; strings in all six locales |
| v5.0.1 | Nov 2026 | Localized retry guidance for conflicting preset edits |
| v5.0.0 | Oct 2026 | Conditional Bot Logic 5 source: remove the legacy character projection; successes expose only card/embed presentation data; registry/publication/consumer acceptance held |
| v4.12.0 | Oct 2026 | A-BOT-LOGIC: metric-correct harmony distances, effective-color eye pairing, bounded glamour descriptions and shared sanitizer hardening; deprecated but retained legacy swatch result, legacy-oracle/fixture cleanup and five preparatory choice keys in six locales. Includes A-DISCORD favorite-list/neutral-preview locale companion; publish that source after core 5.16.0 and SVG 4.4.1, before the Discord consumer |
| v4.11.0 | Oct 2026 | `/swatch` and `/glamour` read through core 5.15.0's `xivcharakit` facade: optional `fileBytes` input (wins over `fileText`), matching on `matchHex` alone with the lip on its live blend, `SwatchCharacter` keeps its shape and carries no color for a slot `matchHex` excludes, four fixed lines in six languages (`card.swatchActivityUnknown`, `card.swatchUnusable`, `card.glamourGearSkipped`, `card.glamourDyeInvalid`); intentional differences in `docs/research/2026-10-22-xivcharakit-integration.md` |
| v4.10.0 | Oct 2026 | `card.charaFileReason.tooLarge` takes `{kb}` (was `{mb}`) and says to re-save an Anamnesis export without its attached image; new `card.charaFileReason.notChara`; the `/manual` Character File topic states the `.chara` name and 8 KB limits, all six languages |
| v4.9.0 | Oct 2026 | `/glamour`'s GPOSERS list applies core 5.12.0's `gposersOmittedSlots` (invisible pieces, unsupported Off Hand); `GlamourResolvedItem.uiCategory`; the card is unchanged |
| v4.8.3 | Oct 2026 | Text only: Brio named as a `.chara` producer ×6 (`manual.swatch` / `manual.glamour` descriptions, the character-file topic, the `file` option text); the character-file topic lists every `/glamour` verdict (OK, the race name, the dash for a model with no item), says the bot picks the twin, and says the GPOSERS labels and Acquisition lines are English |
| v4.8.2 | Oct 2026 | 2026-10-04 remediation, Sprint 13 — a gray `/gradient` endpoint keeps the other end's hue in hsv, oklch and lch |
| v4.8.1 | Oct 2026 | 2026-10-04 remediation, Sprints 14+28 — the `/contrast` embed and `/compare` print svg's floored ratio; every `/compare` readout localized (requires svg 4.4.0) |
| v4.8.0 | Oct 2026 | 2026-10-04 remediation, Sprint 15 — six bare digits are a color (BUG-034); filters before the nearest-dye search (BUG-033); GPOSERS placeholders (BUG-124); failure logging by class and code (BUG-125); `resolveUserLocale` logger (BUG-126); `NOT_ENOUGH_DYES`; coverage enforced (BUG-127) |
| v4.7.0 | Oct 2026 | 2026-10-04 remediation, Sprint 9 — `preset.repeatedDye` ×6; the `/preferences set clan` / `gender` descriptions no longer name `/swatch` (BUG-049); `card.swatchSlotName.*` ×6, so `/swatch slot:` names a missing slot in the reader's language |
| v4.6.0 | Oct 2026 | 2026-10-04 remediation, Sprints 2+3 — minor: `getLocalizedClan` (HC-001); `card.charaFileReason.*` ×6 (HC-002); `card.glamourLooks` split into `_one`/`_other` (I18N-016); the character-file manual topic covers `/glamour` (I18N-019); terminology and translation fixes (TERM-004, TERM-012, TERM-013, I18N-017, I18N-018, I18N-020). Needs core 5.8.1 |
| **v4.5.0** | **Sep 2026** | **`executeGlamour` (the resolver is injected — no I/O here) and the `/glamour` strings ×6; `/swatch` and `/glamour` share `commands/chara-identity.ts`** |
| v4.4.0 | Sep 2026 | 2026-09-19 i18n audit Sprint 5 — minor: `tc()` picks the plural form with `Intl.PluralRules` per locale, so French `0` is singular (I18N-003, was the English rule for every locale); `searchDyesByName` folds accents, `ß` and width through core's `foldForSearch` (I18N-005); 137 subcommand/option descriptions × 6 under `commands.*.options`, generated from discord-worker's schema (I18N-001), plus `about.builtOnBody` and `card.colours_one/_other` (no key removed); zh `市场布告板` / `大区`, ko `서버` / `데이터 센터` (TERM-001, TERM-003). Needs core 5.4.0 |
| v4.3.0 | Sep 2026 | 2026-09-16 deep-dive Sprint 3 (minor, not patch — the marker is an observable change to rendered output) — `/swatch` eye rows carry the `·L`/`·R`/`·LR` marker on the row label so off-grid heterochromia rows are told apart (BUG-006); dye-info MKT row derives its item ID through core's `getMarketItemID` (REFACTOR-005) |
| **v4.2.0** | **Sep 2026** | **`HarmonyInput.wheel` (`ColorWheelId`) passed through to core's `generateHarmonySlots`, `getLocalizedColorWheelName`, `/harmony` share URL carries `&wheel=` (PR #167); `HarmonyInput.harmonyOptions` deprecated — its `colorSpace` has been ignored since PR #159** |
| v4.1.0 | Sep 2026 | `/comparison`'s duel readout prints `ΔEOK2`; the `/manual` matching-methods topic names it that way in all six locales |
| **v4.0.0** | **Sep 2026** | **⚠️ BREAKING — requires `@xivdyetools/svg` 4.x (`generatePresetSwatch` signature); 15 locale keys removed (`harmony.*` and `accessibility.*` names now come from core, TERM-001 — the bot had named harmonies and color-vision types differently from the rest of the product)** |
| **v3.2.0** | **Sep 2026** | **`/harmony` no longer answers your own dye — `preventDuplicates` / `strictMatching` default to the web app's `DEFAULT_CONFIGS.harmony` values; `strict_matching` does something again; `color_space` withdrawn** |
| v3.1.0 | Sep 2026 | The locale layer both Discord bots carried privately (`isValidLocale`, `discordLocaleToLocaleCode`, `resolveUserLocale`, the `prefs:v1:` reader) is shared here (REFACTOR-001 / BUG-001) |
| v3.0.1 | Sep 2026 | `/dye info`'s "+n more" counts further dyes inside the CLOSE band instead of the constant 1; `getLocalizedHarmonyType`'s English fallback table removed |
| **v3.0.0** | **Aug 2026** | **⚠️ BREAKING — chara-name privacy (2026-08-29): `SwatchInput.fileName` removed, `SwatchResult.character` is `SwatchCharacter` (no `nickname`), card + embed titles are the neutral localized `card.swatchTitle`, the card's producer line is allowlisted; requires `@xivdyetools/svg` 3.0.0** |
| **v2.1.0** | **Aug 2026** | **2026-08-21 security audit (FINDING-019) — `escapeDiscordMarkdown`, `sanitizeEmbedText`, `ALLOWED_MENTIONS_NONE` shared by both bots (and stoat)** |
| **v2.0.0** | **Aug 2026** | **5.0 wave — one-line embeds, `executeContrast` / `executeSwatch`, gradient row capping, mixer ratio sweep, lens-based accessibility, `card.*` strings ×6 locales; `executeMatch` removed (1.4.0 / 1.5.0 never published)** |
| v1.5.0 | Aug 2026 | `inverted-tetradic` harmony type on `/harmony` (via core's `findInvertedTetradicDyes`), localized in all six bot locales — requires re-running slash-command registration |
| **v1.4.0** | **Jul 2026** | **Monorepo 2.0 Tier 1 — absorbed `@xivdyetools/bot-i18n` v1.2.1: the `Translator` engine, `LocaleCode` types, and the six bot-UI locale files now live at `@xivdyetools/bot-logic/i18n`. API identical; only the import specifier changes** |
| **v1.3.0** | **Jul 2026** | **2026-07-18 audit (Sprints 4 & 5) — shared `moderators` module (`parseModeratorIds` + snowflake validation) ends the discord-worker/moderation-worker parser drift; REFACTOR-004 match quality delegates to types' `classifyMatchDistance`; match results sorted by the displayed metric** |
| **v1.2.0** | **Apr 2026** | **`dyeFilters?: DyeTypeFilters` parameter on all 4 execute functions (match, harmony, gradient, mixer) — filters applied during candidate selection for cross-bot DyeTypeFilters integration** |
| v1.1.2 | Mar 2026 | Dependency updates, type imports migrated from core → @xivdyetools/types |
| v1.1.1 | Mar 2026 | Marked internal helpers `@internal` (DEAD-037–041) |
| v1.1.0 | Feb 2026 | Shared color-math.ts module, 193-test comprehensive suite |
| v1.0.0 | Feb 2026 | Initial release |

### @xivdyetools/bot-i18n (retired — merged into `@xivdyetools/bot-logic/i18n` 2026-07-30)

| Version | Date | Highlights |
|---------|------|------------|
| v1.2.1 | Jun 2026 | DEAD-126 README correction — removed docs for `translate()` / `getAvailableLocales()` / `isLocaleSupported()`, deleted from the package in 1.1.0 but still documented on npm for two releases |
| **v1.2.0** | **Apr 2026** | **Filter-related translation keys added to all 6 locales (en, ja, de, fr, ko, zh) for the `DyeTypeFilters` integration** |
| v1.1.0 | Mar 2026 | Marked `LocaleData` and `TranslatorLogger` as `@internal`, removed 3 unused function exports and 5 unused locale key sections |
| v1.0.1 | Feb 2026 | Lint fixes |
| v1.0.0 | Feb 2026 | Initial release |

### @xivdyetools/color-blending (retired — merged into `@xivdyetools/core/blending` 2026-07-31)

| Version | Date | Highlights |
|---------|------|------------|
| **v1.1.0** | **Jul 2026** | **REFACTOR-005 — `@xivdyetools/core` dependency removed (local strict `hexToRgb` in `conversions.ts`); zero internal dependencies, so blending-only consumers no longer pull in the dye database / k-d tree / i18n** |
| v1.0.1 | Feb 2026 | Lint fixes |
| v1.0.0 | Feb 2026 | Initial release |

### xivdyetools-stoat-worker

| Version | Date | Highlights |
|---------|------|------------|
| v0.3.5 | Oct 2026 | Conditional Bot Logic 5 adoption for the private parked adapter; no activation or deployment; registry/publication/consumer acceptance held |
| v0.3.4 | Oct 2026 | Bot-logic 4.12.0: mirrored invisible-control stripping and shared sanitizer hardening; parked, no deployment |
| v0.3.3 | Oct 2026 | 2026-10-04 remediation Sprint 24 (parked, no deploy) — `!xd about` no longer advertises `!xd random`, a ❓ reaction or capabilities the bot lacks (BUG-070); `!xd info` resolves a broad name (`white`, `Blue`) to each matching dye or a capped list instead of one arbitrary dye (BUG-073); the resolver honors `locale` and help no longer promises localized names (BUG-072); resolver tests rewritten against the real database (BUG-071) |
| v0.3.2 | Oct 2026 | 2026-10-03 security audit Sprint 12 (parked, no deploy) — echoed text no longer carries Stoat's `@online` mass mention (`<%…>` tokens now rewritten explicitly) (FINDING-026) |
| v0.3.1 | Sep 2026 | 2026-09-16 deep-dive Sprint 12 (parked, no deploy) — `!xd ping` measures the round-trip after the send and edits it in (BUG-031); the dye-info test asserts embed title/color/description (BUG-042) |
| v0.3.0 | Sep 2026 | 2026-09-02 deep-dive (Sprint 17, P3 by policy) — an unhandled `'error'` event no longer crashes the process ahead of its own reconnect (BUG-101); the help text describes the command set the router actually serves (BUG-103); still parked |
| **v0.2.3** | **Aug 2026** | **2026-08-29 security audit (FINDING-031, Sprint 13 — closes the audit) — `message-handler.ts` no longer logs the author id, channel id, or raw command text (the per-command debug line drops all three; the throttle-drop line logs `{ command, subcommand }` instead of the user id, matching Sprint 9's non-identifying rate-limiter scope); `index.ts`'s logger now defaults to `info` instead of the library preset's `debug`; the boot-time admin-roster log prints the authorized-admin count instead of every id (ruling S13-R2, not in the original finding); still parked** |
| v0.2.2 | Aug 2026 | 2026-08-21 security audit — bot authors ignored + per-user throttle (`message-handler.ts`), `Object.hasOwn` command tables, sanitized echoes, `.app` links; still parked |
| v0.2.1 | Aug 2026 | Dependency retargets only (`bot-logic/i18n`, `core/blending`); parked |
| **v0.2.0** | **Jul 2026** | **2026-07-18 audit (Sprint 5) — BUG-038 message context keyed by the bot reply's message ID (reaction handlers can actually find it; multi-match responses no longer overwrite each other); dead reaction affordances removed** |
| v0.1.4 | Mar 2026 | REFACTOR-007 removed Phase 2 TODO comments from command routing |
| v0.1.3 | Mar 2026 | Dependency updates |
| v0.1.2 | Mar 2026 | Type imports migrated from core → @xivdyetools/types |
| v0.1.1 | Feb 2026 | Lint fixes |
| v0.1.0 | Feb 2026 | Initial release — revolt.js bot with 4 commands |

### xivdyetools-api-worker

| Version | Date | Highlights |
|---------|------|------------|
| v0.21.5 | Dec 2026 | Harmony reports the actual distance unit, cached market data keeps its original expiry, and a single directory failure no longer hides a valid World |
| v0.21.4 | Nov 2026 | Market and character-resolution requests can continue when the edge cache fails to open and resume caching on a later operation |
| v0.21.3 | Nov 2026 | Conditional Core 6 adoption; preserve public v1 Chara response and family-size contracts; registry/publication/consumer acceptance held |
| v0.21.2 | Nov 2026 | Maintenance acquisition generation validates fixed game/schema pins, supports exact-request offline replay and completes review requests before output adoption; runtime tables unchanged |
| v0.21.1 | Oct 2026 | A-API: bounded and sanitized upstream character data, dedicated cache-miss soft budgets, current-version-only icon overrides, IPv6 /64 adoption and numeric-only telemetry versions; pinned/checksummed item-name inputs and controlled ko/zh/ja refresh with 65 additional Korean names, using unchanged fonts |
| v0.21.0 | Oct 2026 | Snapshot/schema-aware equipment caching, optional versioned icon URLs and conditional PNG refresh, isolate-local Item/Glasses miss coalescing |
| v0.20.1 | Oct 2026 | Acquisition lines for 671 older tomestone items omit the redundant base-item upgrade exchange when a reachable vendor sells the item outright for Poetics |
| v0.20.0 | Oct 2026 | `uiCategory` (the named item's ItemUICategory row) on each resolved item, so the GPOSERS list can tell which main hands take an Off Hand; row cache shape 5 (every cached row refetches once) |
| v0.19.0 | Oct 2026 | `/v1/chara/resolve` names a family by its lowest eligible row with an acquisition line, else its lowest eligible row; the rule set holding `itemId` comes first in `rules`, and `alternates` always carries the family's lowest row (`min(itemId, alternates)` is the stable key). No cache shape change. Corpus (0.18.1's table): a named slot without a top-level line drops from 1,304 to 27 of 10,875, none with a lined twin |
| v0.18.1 | Oct 2026 | Data only: 803 more glamour acquisition lines from web research, each kept only after it matched the official Online Store catalog, the pinned quest data, an independent verification pass, or a maintainer decision (store sets, quest rewards, seasonal events written `Event Name (YYYY)` with the first year offered, Feast ranking rewards, Veteran Rewards, Hall of the Novice, Dawntrail duty sets, Ceremony attire). Every PvP Series reward now reads `PvP Series Rewards`. 24,922 lines; facewear 60 of 61 styles / 720 of 732 variants |
| v0.18.0 | Oct 2026 | Facewear unlock sources on `glasses.acquisition`, mapped by client-sheet links for all 61 styles / 732 variants (54 styles / 648 variants have known acquisition lines). Glamour acquisition lines for all 55 fiend costume pieces list Enie in the Firmament and the 3,000 Skybuilders' Scrips cost; 127 Varsarudh and 127 Mewazunte equipment lines omit the currency amount; the acquisition generator preserves these corrections. A family with only retired rows (Aetherial, Deepmist, Dated ≤ 50) is named from all of them with `retired: true` instead of `null` |
| v0.17.0 | Oct 2026 | 2026-10-04 remediation Sprint 18 — a telemetry beacon is charged once, so 240 / 60 s applies instead of 120 (BUG-037); malformed numeric query parameters answer 400 instead of being truncated (BUG-038); the service-binding multiplier is one constant a test pins to `wrangler.toml` (BUG-039); `latest` resolves through `/api/version`, so a patch cools the `.chara` row cache within about 10 minutes (BUG-040); the chara tables load lazily (OPT-002); dead `createMockKV` re-export removed (DEAD-035) |
| v0.16.1 | Oct 2026 | 2026-10-03 security audit Sprint 7 — the Universalis proxy's cache-miss limit counts through two native Workers Rate Limiting bindings (per IP 30 / 60 s, service-binding ceiling 600 / 60 s in production) with a KV fallback, replacing the per-isolate in-memory limiter, so it is enforced per colo (FINDING-011); Workers Logs pinned off in both wrangler blocks (FINDING-022) |
| v0.16.0 | Sep 2026 | `/v1/chara/resolve` rules carry the Grand Company lock instead of the job list (any job wears any piece for glamour since 7.4); cache shape 3; `glamour` joins the telemetry tool allowlist. Lands after 0.15.0 (acquisition lines) |
| **v0.15.0** | **Sep 2026** | **`acquisition` on `POST /v1/chara/resolve` items and their alternates — one English GPOSERS line per item from a build-time table (`scripts/build-acquisition.ts`: Teamcraft data at a pinned commit + XIVAPI), 23,585 lines** |
| v0.14.5 | Sep 2026 | Docs only — the reference page and the 0.14.4 note now say the accent / `ß` / width fold applies to the localized search (any non-English `locale`); the default English search is unchanged |
| v0.14.4 | Sep 2026 | 2026-09-19 i18n audit Sprint 4 — `GET /v1/dyes/search?q=` matches more rows because core 5.4.0 folds case, accents, `ß` and width (no worker code change; documented on the reference page); `Variables.locale` is core's `LocaleCode`, not a hand-spelled union (I18N-009) |
| v0.14.3 | Sep 2026 | 2026-09-18 documentation audit — developer docs site only, no route or response change: `page` (1–1000) and `q` (≤ 100 characters) caps documented on the `/v1/dyes` cards and in the Numeric Ranges table; the `X-RateLimit-Remaining` examples show `64`, a value production can emit, instead of `42` (the header is `limit − 1` while allowed and `0` when refused) |
| v0.14.2 | Sep 2026 | 2026-09-16 deep-dive Sprint 11 — the SWR-expiry `cache.delete` is caught (BUG-019); `/v1/match` misses go through `ApiError` and every `/v1/*` error `meta` (incl. the route 404) carries `locale` (REFACTOR-004, docs/guide/errors.md updated); HTTP test for the legacy-Facewear negative-id 404 (BUG-037); `serializeDye` literal snapshots (BUG-036) |
| v0.14.1 | Sep 2026 | 2026-09-15 dead-code audit (DEAD-016) — the `CacheConfigKey` alias moves into the one test that used it; no route or response change |
| **v0.14.0** | **Sep 2026** | **Color wheels on the public API (PR #169) — `GET /v1/wheels`, `GET /v1/wheels/:id` (`ringStops` + every dye's `wheelHue`), `GET /v1/harmony/types`, `GET /v1/harmony` (core's `generateHarmonySlots` over the whole database), plus a Harmony docs group** |
| v0.13.0 | Sep 2026 | Developer docs restyle on the web-app's design register (API Docs Directions 1d, PR #168) — self-hosted Space Grotesk / Onest / Fragment Mono, the 5.0 dark palette, console chrome; no route change |
| **v0.12.0** | **Sep 2026** | **`?method=oklab` is ΔEOK2 (core 5.1.0) — different ranking and a ~1.4–2× scale; `/v1/match/within-distance` returns fewer results for an unchanged `maxDistance`; `ciede2000` byte-identical** |
| v0.11.1 | Sep 2026 | `VALID_LOCALES` derives from core's `SUPPORTED_LOCALES` (I18N-004) |
| **v0.11.0** | **Sep 2026** | **2026-09-02 deep-dive (Sprint 9) — the Discord bot fleet no longer 429s itself on `/budget` (service-binding traffic gets its own Universalis miss budget, BUG-048); an empty `?sort=` no longer 400s the dye listing (BUG-047)** |
| v0.10.2 | Sep 2026 | `?method=constructor` no longer resolves through `Object.prototype` to a `200` with a null distance (BUG-011 / BUG-046) |
| v0.10.1 | Sep 2026 | Dead-code sweep (DEAD-020–024) — `errorResponse`, `CacheService.deleteEntry`/`deleteAsync`, a duplicate `createMockEnv` and the direct `spectral.js` dependency removed; `/v1` contract untouched |
| **v0.10.0** | **Aug 2026** | **2026-08-29 security audit (FINDING-010 + FINDING-014) — `POST /v1/telemetry` gates on `Origin` + honors `Sec-GPC: 1` before reading the body, derives `env` from the accepted origin (loopback keeps the body's `env`, non-production only), and fails closed on limiter errors; request logs drop the last `logUserAgent: true` opt-in in the repo** |
| **v0.9.0** | **Aug 2026** | **`POST /v1/telemetry` — the web app's opt-in usage telemetry → Analytics Engine (`ANALYTICS` dataset binding, allowlist schema, fixed blob layout, 204-only, internal); own per-IP bucket `TELEMETRY_RATE_LIMITER` (240 / 60 s) so beacons never consume the `/v1/*` API bucket** |
| **v0.8.0** | **Aug 2026** | **2026-08-21 security audit (FINDING-003) — `/v1/*` per-IP limiter now uses the native Workers Rate Limiting binding `API_RATE_LIMITER` (65 / 60 s); KV (which cannot throttle a fast client) is only the fallback** |
| **v0.7.0** | **Aug 2026** | **`POST /v1/chara/resolve` — equipment-model resolution for the web app's `.chara` import (one XIVAPI search per request, edge-cached ~7 d, `503 UPSTREAM_UNAVAILABLE` when XIVAPI is down); `GET /v1/chara/icon/:iconId`; build-time ko/zh equipment-name tables; `XIVAPI_BASE` / `XIVAPI_VERSION` vars** |
| **v0.6.0** | **Aug 2026** | **Absorbed universalis-proxy (`/universalis/*` canonical, `/api/v2/*` compat) and the api-docs VitePress site (Workers Static Assets on `developers.xivdyetools.app`); serves schema v2 (125 dyes, `facewearColors`, negative legacy IDs → 404 with slug); accepts the 5.0 matching vocabulary (`hyab` / `oklch-weighted` normalized to `ciede2000`, `kL/kC/kH` ignored); `worker-kit`; dev/prod split** |
| **v0.5.0** | **Jul 2026** | **2026-07-18 audit (Sprint 4) — route/middleware/validation fixes; consumes `@xivdyetools/core` 2.7.0's exact perceptual-search fix so `/v1` match results are correct at radius boundaries** |
| **v0.4.0** | **Apr 2026** | **Removed `?alliedSociety=` filter (post-Patch 7.5); OPT-001 `localeMiddleware` validates `?locale=` once per request; BUG-001 structured logger; ARCH-001 CORS `maxAge` 24h → 1h; BUG-004 per-request `KVRateLimiter` construction (eliminates singleton footgun)** |
| v0.3.0 | Apr 2026 | OPT-001 promise deduplication on `GET /api/v1/categories` (thundering-herd prevention); REFACTOR-010 named TTL constants; migrated rate-limit/request-ID/logger middleware to `@xivdyetools/worker-middleware`; ARCH-001 removed `nodejs_compat`; BUG-001 strict TypeScript checks |
| v0.2.0 | Apr 2026 | `DyeQueryFilters` interface and `parseDyeFilters()` for query-string filter parsing; dye type filtering on `GET /v1/dyes`; filter exclusion on `/closest` and `/within-distance`; 11 unit tests |
| v0.1.0 | Apr 2026 | Initial release — public REST API for XIV Dye Tools dye database and color matching at `data.xivdyetools.app` |

### xivdyetools-api-docs (merged into api-worker 2026-07-31)

| Version | Date | Highlights |
|---------|------|------------|
| v0.1.0 | Apr 2026 | Initial VitePress docs site at `developers.xivdyetools.app` — covers all 9 Phase 1 API endpoints; inline "Try It" panels firing live requests; one-click "Copy as cURL" |

### @xivdyetools/worker-middleware (retired — merged into `@xivdyetools/worker-kit` 2026-07-31)

| Version | Date | Highlights |
|---------|------|------------|
| **v1.2.0** | **Jul 2026** | **BUG-061 (2026-07-18 audit) — rate-limit `backend` factory result memoized per isolate (a `(c) => new MemoryRateLimiter()` factory can no longer construct a fresh empty limiter per request and silently disable rate limiting); backend errors logged with the real message** |
| **v1.1.2** | **Apr 2026** | **LINT-FIX — made `getLogger` / `getRequestId` generic over `Context<E, P, I>` so callers (e.g. `presets-api` with `& { auth: AuthContext }`) preserve narrow typing; resolves CI `no-unsafe-argument` lint cascade from 1.1.1** |
| **v1.1.1** | **Apr 2026** | **REFACTOR-003 — replaced `Context<any, any, any>` in helpers with Hono's standard `Context` (relies on the existing `ContextVariableMap` augmentation); SEC-002 — strengthened `keyExtractor` JSDoc warning against deriving keys from `X-Forwarded-For`** |
| v1.1.0 | Apr 2026 | `rateLimitMiddleware()` factory with standardized `X-RateLimit-*` headers, `Retry-After` on 429, fail-open error handling; adopted by `presets-api` and `api-worker`; BUG-003 eliminated all `any` types via `ContextVariableMap` augmentation |
| v1.0.0 | Apr 2026 | Initial release — `requestIdMiddleware()` (UUID-validated, log-injection safe), `loggerMiddleware()` (per-request structured logging), `getRequestId()` / `getLogger()` safe context helpers, `MiddlewareVariables` base type. Extracts ~185 lines of duplicated middleware from 5 workers |

---

## Compatibility Matrix

Security rollout constraints: Discord 5.5.2+ and moderation 1.7.1+ bundle auth 2.0.2+.
Presets API 2.3.1+ rejects unversioned preview decisions; Discord 5.5.3+ sends the image
key, and 5.5.4+ safely refreshes legacy controls. Presets API 2.3.2+ requires migration
0014 before deployment. The original September 15 rollout merged through PR #183;
Discord 5.5.5 completed the Sprint 0 raw-byte requirement via PR #184 (merged 2026-09-16) and
is deployed. See the
[Sprint 0 follow-up](audits/2026-09-15-security/SPRINT_0_FOLLOWUP.md) for verified release evidence
and the [rollout runbook](operations/security-remediation-2026-09-15.md) for the original procedure.

| Consumer | Minimum Core Version | Notes |
|----------|---------------------|-------|
| xivdyetools-stoat-worker v0.3.5 | @xivdyetools/bot-logic v5.0.0; @xivdyetools/logger v2.4.0; @xivdyetools/types v3.3.0 | Conditional M source; not dependency isolation; publication, acceptance and activation held |
| xivdyetools-moderation-worker v1.9.2 | @xivdyetools/auth v3.0.0; @xivdyetools/bot-logic v5.0.0; @xivdyetools/logger v2.4.0; @xivdyetools/types v3.3.0; @xivdyetools/worker-kit v1.6.0 | Activation release; merge only after the activation gates |
| xivdyetools-moderation-worker v1.9.1 | @xivdyetools/auth v3.0.0; @xivdyetools/bot-logic v5.0.0; @xivdyetools/logger v2.4.0; @xivdyetools/types v3.3.0; @xivdyetools/worker-kit v1.6.0 | Conditional M source; not dependency isolation; publication, acceptance and activation held |
| xivdyetools-discord-worker v5.9.10 | @xivdyetools/auth v3.0.0; @xivdyetools/bot-logic v5.0.0; @xivdyetools/svg v4.4.2; @xivdyetools/core v6.0.0; @xivdyetools/logger v2.4.0; @xivdyetools/types v3.3.0; @xivdyetools/worker-kit v1.6.0 | Conditional M source; not dependency isolation; publication, acceptance and activation held |
| xivdyetools-og-worker v2.12.4 | @xivdyetools/core v6.0.0; @xivdyetools/svg v4.4.2; @xivdyetools/types v3.3.0; @xivdyetools/worker-kit v1.6.0 | Conditional M source; not dependency isolation; publication, acceptance and activation held |
| xivdyetools-web-app v5.17.1 | @xivdyetools/core v6.0.0; @xivdyetools/logger v2.4.0; @xivdyetools/svg v4.4.2; @xivdyetools/types v3.3.0 | Conditional M source; not dependency isolation; publication, acceptance and activation held |
| xivdyetools-api-worker v0.21.3 | @xivdyetools/core v6.0.0; @xivdyetools/types v3.3.0; @xivdyetools/worker-kit v1.6.0 | Conditional M source; not dependency isolation; publication, acceptance and activation held |
| @xivdyetools/bot-logic v5.0.0 | @xivdyetools/core v6.0.0; @xivdyetools/svg v4.4.2; @xivdyetools/types v3.3.0 | Conditional M source; not dependency isolation; publication, acceptance and activation held |
| @xivdyetools/svg v4.4.2 | @xivdyetools/core v6.0.0; @xivdyetools/types v3.3.0 | Conditional M source; not dependency isolation; publication, acceptance and activation held |
| @xivdyetools/core v6.0.0 | @xivdyetools/logger v2.4.0; @xivdyetools/types v3.3.0 | Conditional M source; not dependency isolation; publication, acceptance and activation held |
| xivdyetools-stoat-worker v0.3.4 | @xivdyetools/bot-logic v4.12.0; @xivdyetools/logger v2.4.0; @xivdyetools/types v3.3.0 | Prepared source; publication and deployed acceptance remain pending |
| xivdyetools-image-worker v1.3.5 | @xivdyetools/worker-kit v1.6.0 | Prepared source; publication and deployed acceptance remain pending |
| xivdyetools-moderation-worker v1.9.0 | @xivdyetools/auth v3.0.0; @xivdyetools/bot-logic v4.12.0; @xivdyetools/logger v2.4.0; @xivdyetools/types v3.3.0; @xivdyetools/worker-kit v1.6.0 | Prepared source; publication and deployed acceptance remain pending |
| xivdyetools-og-worker v2.12.2 | @xivdyetools/core v5.16.0; @xivdyetools/svg v4.4.1; @xivdyetools/types v3.3.0; @xivdyetools/worker-kit v1.6.0 | Prepared source; publication and deployed acceptance remain pending |
| xivdyetools-web-app v5.16.4 | @xivdyetools/core v5.16.0; @xivdyetools/logger v2.4.0; @xivdyetools/svg v4.4.1; @xivdyetools/types v3.3.0 | Prepared source; publication and deployed acceptance remain pending |
| xivdyetools-api-worker v0.21.1 | @xivdyetools/core v5.16.0; @xivdyetools/types v3.3.0; @xivdyetools/worker-kit v1.6.0 | Prepared source; publication and deployed acceptance remain pending |
| xivdyetools-discord-worker v5.9.9 | @xivdyetools/auth v3.0.0; @xivdyetools/bot-logic v4.12.0; @xivdyetools/svg v4.4.1; @xivdyetools/core v5.16.0; @xivdyetools/logger v2.4.0; @xivdyetools/types v3.3.0; @xivdyetools/worker-kit v1.6.0 | Prepared source; publication and deployed acceptance remain pending |
| xivdyetools-presets-api v2.8.2 | @xivdyetools/auth v3.0.0; @xivdyetools/types v3.3.0; @xivdyetools/worker-kit v1.6.0 | Prepared source; publication and deployed acceptance remain pending |
| xivdyetools-oauth-worker v3.2.0 | @xivdyetools/auth v3.0.0; @xivdyetools/types v3.3.0; @xivdyetools/worker-kit v1.6.0 | Prepared source; publication and deployed acceptance remain pending |
| @xivdyetools/bot-logic v4.12.0 | @xivdyetools/core v5.16.0; @xivdyetools/svg v4.4.1; @xivdyetools/types v3.3.0 | Prepared source; publication and deployed acceptance remain pending |
| @xivdyetools/svg v4.4.1 | @xivdyetools/core v5.16.0; @xivdyetools/types v3.3.0 | Prepared source; publication and deployed acceptance remain pending |
| @xivdyetools/worker-kit v1.6.0 | @xivdyetools/logger v2.4.0 | Prepared source; publication and deployed acceptance remain pending |
| @xivdyetools/core v5.16.0 | @xivdyetools/logger v2.4.0; @xivdyetools/types v3.3.0 | Prepared source; publication and deployed acceptance remain pending |
| Web App v5.16.1+ | @xivdyetools/core v5.16.0+ | Label cap preserves surrogate pairs; linear GPOSERS newline joining; workspace deployment does not wait for npm |
| Web App v5.16.0+ | @xivdyetools/core v5.15.0+ | `@xivdyetools/core/chara` (`inspectCharaForTools`, `resolveCharaWithProvider`) — the `.chara` inspection Web Worker imports it, and the xivcharakit-backed reader replaces the in-page parse |
| Web App v5.15.5+ | @xivdyetools/core v5.14.0+ | `MAX_CHARA_FILE_BYTES` — the `.chara` cap, and core 5.13.0's bounded parse errors |
| Web App v5.15.4 | @xivdyetools/core v5.12.0+ | `gposersOmittedSlots` — the GPOSERS list leaves out invisible pieces and an Off Hand the main hand doesn't take |
| Web App v5.15.2–5.15.3 | @xivdyetools/core v5.11.0+ | `defaultCharaTwin` prefers a twin with a known acquisition line |
| Web App v5.14.10–5.15.1 | @xivdyetools/core v5.10.0+ | 2026-10-04 remediation Sprint 13 — below this an HSL mix of an exactly gray dye loses the other dye's hue (BUG-035), Harmony's "no duplicates" can repeat a swapped-in dye in an earlier slot (BUG-137), and an unreadable `.chara` color is drawn instead of refused (BUG-133) |
| Web App v5.14.8–5.14.9 | @xivdyetools/core v5.9.0+ | `APIService.getPricesForDataCenterWithOutcome` (market failures shown, BUG-090) and `CHARA_DYEABLE_SLOTS` (the Glamour Reader's dyeable slots) |
| Web App v5.13.0–5.14.7 | @xivdyetools/core v5.8.0+ | The Glamour Reader's twin picker (`charaTwinFacts`); 5.14.4+ needs core v5.8.2+ (the Brass facewear color's fr / ko / zh names) |
| Web App v5.12.6–5.12.7 | @xivdyetools/core v5.7.0+ | Creator palettes from `human.cmp` — below this lip / face-paint / tattoo swatches are not the creator's |
| Web App v5.12.5 | @xivdyetools/core v5.6.0+ | By-name eye pairing — below this a heterochromia character's eyes show on the wrong sides |
| Web App v5.12.2–5.12.4 | @xivdyetools/core v5.5.0+ | Tribe-derived `.chara` race — below this the Swatch Matcher refuses every Lalafell file |
| Web App v5.7–5.12.1 | @xivdyetools/core v5.2.0+ | Color-wheel selector (`getColorWheel`, `HarmonySelectionConfig.wheel`); `@xivdyetools/types` v3.2.0+ (`ColorWheelId`) |
| Web App v5.1–5.6 | @xivdyetools/core v4.2.0+ | `generateHarmonySlots` + `HARMONY_OFFSETS` (harmony convergence); 5.4+ needs core v5.0.0+ (one RYB mixer), 5.5+ core v5.1.0+ (ΔEOK2 labels) |
| Discord Worker v5.9.4+; Moderation v1.8.3+; parked Stoat v0.3.4+ | @xivdyetools/bot-logic v4.12.0+ | Shared sanitizer hardening; Discord also adopts harmony/swatch/glamour fixes. Package publication follows core v5.16.0 then SVG v4.4.1; workspace apps bundle local source. Choice registration follows in A-DISCORD |
| Discord Worker v5.9.3+; OG Worker v2.12.1+ | @xivdyetools/svg v4.4.1+ | Linear card text fitting with unchanged output; package publication requires core v5.16.0 availability, while workspace app deploys bundle local source |
| Discord Worker v5.9.2+ | @xivdyetools/core v5.16.0+ | Linear GPOSERS newline joining; nicknames remain excluded; workspace deployment does not wait for npm |
| Discord Worker v5.9.0+ | @xivdyetools/core v5.15.0+ | `@xivdyetools/core/chara` — `/swatch` and `/glamour` read `.chara` files through the xivcharakit-backed reader; `@xivdyetools/bot-logic` v4.11.0+ |
| Discord Worker v5.8.15+ | @xivdyetools/core v5.14.0+ | `MAX_CHARA_FILE_BYTES`; `@xivdyetools/bot-logic` v4.10.0+ — the `{kb}` size reason and `notChara` |
| Discord Worker v5.8.14 | @xivdyetools/core v5.12.0+ | `@xivdyetools/bot-logic` v4.9.0+ — `/glamour`'s list applies `gposersOmittedSlots` |
| Discord Worker v5.8.12–5.8.13 | @xivdyetools/core v5.11.0+ | `/glamour` names pieces through core's `defaultCharaTwin`, which prefers a twin with a known acquisition line |
| Discord Worker v5.8.7–5.8.11 | @xivdyetools/core v5.10.0+ | CJK subsets cut for core 5.10.0's character-creation sheet names (TERM-021); `/mixer` (HSL) keeps a gray dye's partner hue (BUG-035), `/extractor` shows only the colors an image holds (BUG-036), and `/swatch` / `/glamour` refuse an unreadable `.chara` color (BUG-133) |
| Discord Worker v5.8.1–5.8.6 | @xivdyetools/core v5.8.1+ | CJK subsets cut for core 5.8.1's Korean race names (the `/glamour` card's wear chip) |
| Discord Worker v5.7–5.8.0 | @xivdyetools/core v5.8.0+ | `/glamour` — core's `chara-twins`, reached through `@xivdyetools/bot-logic` |
| Discord Worker v5.6.5 | @xivdyetools/core v5.7.0+ | Creator palettes from `human.cmp` — below this `/swatch` matches lip / face-paint / tattoo rows against the wrong colors |
| Discord Worker v5.6.4 | @xivdyetools/core v5.6.0+ | By-name eye pairing — below this `/swatch` swaps a heterochromia character's `EYES·L` / `EYES·R` rows |
| Discord Worker v5.6.2–5.6.3 | @xivdyetools/core v5.5.0+ | Tribe-derived `.chara` race — below this `/swatch` refuses every Lalafell attachment |
| Discord Worker v5.6–5.6.1 | @xivdyetools/core v5.4.0+ | `@xivdyetools/bot-logic` v4.4.0+ — the `commands.*.options` description keys `localize.ts` reads, `about.builtOnBody`, `card.colours_one/_other`, and core's `foldForSearch` behind dye-name input |
| Discord Worker v5.5 | @xivdyetools/core v5.2.0+ | `@xivdyetools/bot-logic` v4.2.0+ (`HarmonyInput.wheel`) and `@xivdyetools/svg` v4.1.0+ (`wheelLabel`) |
| Discord Worker v5.2–5.4 | @xivdyetools/core v4.2.0+ | `@xivdyetools/bot-logic` v3.2.0+ (shared `generateHarmonySlots`); 5.3+ needs bot-logic v4.0.0+ and therefore `@xivdyetools/svg` v4.0.0+ (`generatePresetSwatch` signature) |
| Moderation Worker v1.6.2+ | — | `@xivdyetools/types` v3.0.0+ (`ModerationStats` field names); `@xivdyetools/bot-logic` v3.1.0+ (shared locale layer) |
| OG Worker v2.11.3+ | @xivdyetools/core v5.10.0+ | CJK subsets cut for core 5.10.0's character-creation sheet names (TERM-021); an `/og/mixer` HSL card with an exactly gray input keeps the other color's hue (BUG-035) |
| OG Worker v2.11.2 | @xivdyetools/core v5.8.1+ | CJK subsets cut for core 5.8.1's Korean race names and Korean / Chinese clan names |
| OG Worker v2.10.4–2.11.1 | @xivdyetools/core v5.7.0+ | Creator palettes on the Swatch Matcher card |
| OG Worker v2.10–2.10.3 | @xivdyetools/core v5.2.0+ | `?wheel=` validated against `COLOR_WHEEL_IDS`; `@xivdyetools/svg` v4.1.0+ |
| OG Worker v2.5–2.9 | @xivdyetools/core v4.2.0+ | `generateHarmonySlots` (2.6.0+); `@xivdyetools/svg` v3.1.0+ (`bandInk` export) |
| API Worker v0.21.1+ | @xivdyetools/worker-kit v1.6.0+ | Opt-in IPv6 /64 keys for API, telemetry, proxy and Chara limits; workspace deployment bundles local source independently of npm publication |
| API Worker v0.16+ | @xivdyetools/core v5.8.0+ | `items.<slot>.rules` on `POST /v1/chara/resolve` (`groupCharaTwinRules`, `charaWearMask`) |
| API Worker v0.14–0.15 | @xivdyetools/core v5.2.0+ | `/v1/wheels`, `/v1/harmony` |
| API Worker v0.12–0.13 | @xivdyetools/core v5.1.0+ | `?method=oklab` is ΔEOK2 |
| Web App v5.0+ | @xivdyetools/core v4.0.0+ | Schema v2, 5.0 matching vocabulary + band tiers, `.chara` parser; `@xivdyetools/types` v2.0.0+ |
| Discord Worker v5.0.1+ | @xivdyetools/core v4.0.0+ | `@xivdyetools/svg` v3.0.0+ and `@xivdyetools/bot-logic` v3.0.0+ (neutral `/swatch` title — chara-name privacy); publish svg before bot-logic |
| Discord Worker v5.0+ | @xivdyetools/core v4.0.0+ | Also `@xivdyetools/svg` v2.0.0+, `@xivdyetools/bot-logic` v2.0.0+ (incl. `/i18n`), `@xivdyetools/worker-kit` v1.0.0+ |
| OG Worker v2.0+ | @xivdyetools/svg v2.0.0+ | 15E band frame generators |
| Any consumer of blending | @xivdyetools/core v2.8.0+ | `@xivdyetools/color-blending` retired; import from `@xivdyetools/core/blending` |
| Callers opting into IPv6 /64 keys; Discord Worker v5.9.1+ | @xivdyetools/worker-kit v1.6.0+ | `getClientIp(..., { ipv6Prefix64: true })`; shared `/glamour` limit selects RL_5 |
| Any worker using middleware | @xivdyetools/worker-kit v1.0.0+ | Replaces `worker-middleware` and `rate-limiter` |
| Web App v4.9–4.12 | @xivdyetools/core v2.5.0+ | Patch 7.5 dye consolidation active end-to-end |
| Web App v4.5–4.8 | @xivdyetools/core v2.0.0+ | Types imported from `@xivdyetools/types` directly |
| Web App v4.0–4.1 | @xivdyetools/core v1.5.4+ | Requires facewear dye support, 9 tools |
| Discord Worker v4.5+ | @xivdyetools/core v2.6.0+ | Allied Society filter removed (co-deleted with types/core) |
| Discord Worker v4.1–4.4 | @xivdyetools/core v2.0.0+ | Types imported from `@xivdyetools/types` directly |
| Discord Worker v4.0.x | @xivdyetools/core v1.5.4+ | Requires facewear dye support |
| API Worker v0.4+ | @xivdyetools/core v2.6.0+ | Allied Society query parameter removed |
| API Worker v0.1–0.3 | @xivdyetools/core v2.4.0+ | Requires DyeTypeFilters |
| Presets API v1.x | @xivdyetools/core v1.2.0+ | Requires localization |
| Web App v3.2.0+ | Universalis Proxy v1.0.0+ | Budget Suggestions tool uses proxy |
| Stoat Worker v0.1.x | @xivdyetools/core v2.0.0+ | Uses bot-logic (+ bot-i18n, before it was absorbed) |

---

## Updating Versions

This is a **pnpm monorepo** with Turborepo. When releasing a new version:

1. **Shared Library** (e.g., `@xivdyetools/core`) — published by the
   **Publish Packages to npm** workflow via trusted publishing (OIDC); no npm
   token is involved. See the root `CLAUDE.md` for the full flow.
   ```bash
   # Build and test the package
   pnpm turbo run build test --filter=@xivdyetools/core

   # Bump version in packages/core/package.json and merge to main
   # Actions → "Publish Packages to npm" → package: @xivdyetools/core
   ```

2. **Workers** (e.g., `xivdyetools-discord-worker`):
   ```bash
   # Build and test
   pnpm turbo run build test --filter=xivdyetools-discord-worker

   # Deploy — note that a BARE `deploy` usually targets the DEV/BETA worker, so
   # production needs the explicit :production script. Exceptions: oauth has no
   # [env.production], so its bare deploy IS production; og-worker's bare deploy
   # is the routed, live beta.
   pnpm --filter xivdyetools-discord-worker run deploy:production
   ```
   See [Deploy Environments](operations/DEPLOY_ENVIRONMENTS.md) before running either.

3. **Web App**:
   ```bash
   pnpm --filter xivdyetools-web-app run build
   # Deployed by deploy-web-app.yml on push to main (wrangler pages deploy)
   ```

4. **Update this document** — the two *Current Versions* tables above and the matching rows in
   the root `README.md` — and add a *Version History* row. `pnpm docs:check-versions` fails CI
   when either table disagrees with a `package.json`, so a bump cannot merge without the docs
   following it.

Internal dependencies use the `workspace:*` protocol and resolve automatically within the monorepo.

See [Release Process](developer-guides/release-process.md) for detailed instructions.
