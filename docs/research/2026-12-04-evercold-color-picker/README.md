# Evercold free color picker: what changes for the Swatch Matcher

**Status:** In progress (recorded 2026-12-04, followed up 2026-12-05 and 2026-12-07). A beta-only full color mode for the Swatch Matcher is built (web app 5.19.0, `beta.xivdyetools.app` only; see its [design](../../superpowers/specs/2026-12-07-swatch-full-color-mode-design.md)); the beta Discord bot also answers `/swatch color:` with a typed hex (discord-worker 5.10.0). Both are off in production, and nothing else described here is built. Two dated follow-ups sit beside this note, and where they disagree with the body below, they win: the [caption record of 2026-12-05](2026-12-05-broadcast-captions.md), a reading of machine captions of the broadcast, and the [benchmark record of 2026-12-07](2026-12-07-benchmark-findings.md), which rests on the official benchmark guide and on the benchmark itself. Where the two disagree, the later one wins. The caption record's statement that lip color is on the picker (B9) is wrong: lip color and face paint are palette-only. Evercold is patch 8.0, releasing on 2027-02-23 (early access 2027-02-19), and the game keeps its palettes beside a new full color mode for skin, eye and hair. The broadcast's official digest has still not been read (see the [reminder](#reminder-read-the-broadcasts-notes-when-they-are-out)); the next check is 2026-12-21. The web-app work can be designed now and finished once the picker ships (see [Not known yet](#not-known-yet)); its palette data waits on the retail files. The `.chara` work also waits on the Anamnesis, Ktisis and Brio builds that follow.

**Question:** the Evercold character creator lets a player pick any color where it offers preset sheets today. Which parts of the Swatch Matcher assume a character color is a cell in a preset sheet, and what has to change?

## The TODO

1. **Give the Swatch Matcher the creator's picker.** For each category that goes free, offer an HSB picker (a hue ring around a saturation/brightness square, with H, S and B sliders) and a hex field for an exact value, where the preset grid is today. Skin is confirmed by the broadcast below; eye and hair were already announced.
2. **Let a picked color reach the matcher.** Today a selection is a sheet cell with an index. A picked color has none, and the selection card, the share link and the grid highlight all read that index.
3. **Decide what stays of the presets.** Whether the eye, hair and skin grids remain as shortcuts beside the picker or go away, and whether skin and hair still need CLAN & GENDER.
4. **Settle how a picked color is shared,** together with the OG worker, which reads the same link.
5. **Replace the Evercold notice,** its strings in all six languages, and the documents listed under [Documents to revise](#documents-to-revise).
6. **Follow XIVCharaKit for `.chara` files.** How a picked color is stored in a character file is decided by the game and by the three producers, and read by XIVCharaKit before this repository sees it. See [XIVCharaKit and the producers](#xivcharakit-and-the-producers).
7. **Then update what reads the file:** THIS CHARACTER in the web app, the Discord `/swatch` card, and the slot lists both carry.

Steps 1 to 5 depend only on the game's interface. Steps 6 and 7 depend on file formats that do not exist yet.

## Reminder: read the broadcast's notes when they are out

This note rests on one frame. On 2026-12-04 no written notes for the broadcast could be found: no official digest on the Lodestone or the official forum, and no community summary. When they are published, read them before starting any step above, and read the Evercold patch notes the same way when those are out. The community's translated notes usually come first and the official digest later; the digest is the one to cite.

Look for:

- **The picker.** Which creator steps use it, whether any limit by clan remains, whether today's sheets stay as presets, how an existing character's colors carry over, and when it ships. Each answer closes a line under [Not known yet](#not-known-yet) and firms up the rows marked `likely` or `unknown`.
- **Anything else that reaches this repository.** New or changed dyes and the ways to get them (the dye database and the Acquisition lines). A new clan, race or gender option (the clan lists, the per-clan sheets and their names in six languages). Changes to equipment slots, glamour or dye channels (the Glamour Reader and the `.chara` equipment resolver). Facewear. New worlds or data centers (market prices). The date of the release, which the Evercold notice and the user guide state, and the date of a benchmark if one is announced.
- **Anything about saved character data.** That belongs to XIVCharaKit, whose TODO carries the same reminder.

Record what the notes add in a dated file beside this one, not by rewriting this note. Then update the Status line above and this note's row in the [research index](../index.md).

## Evidence

### What the repository already recorded

Before the broadcast, the web app already treated the eye, hair and skin sheets as retiring in Evercold. The three carry a notice above their grids (`tools.character.evercoldNoticeTitle` and `tools.character.evercoldNotice`, in six languages), and the [user guide](../../user-guides/web-app/swatch-matcher.md) says those three "are switching to a free color picker". Nothing recorded what the picker looks like or how a color is entered.

### What the 2026-12-04 broadcast showed

The maintainer supplied one frame of the Letter from the Producer LIVE broadcast of 2026-12-04, showing the Japanese-language creator on its Skin Color step (肌の色). The frame is a broadcast still and is not committed here.

- **An HSB picker.** A hue ring surrounds a saturation/brightness square. Beside it are H, S and B sliders, reading 238, 35 and 74, and each slider carries an `ORIGIN` marker.
- **A hex field.** A `#` field holds `7b7dbd`, with two small buttons beside it. What they do is not visible; copy and paste are likely.
- **Before and after.** `ORIGIN` and `NEW` chips give RGB readouts: 189, 149, 123 and 123, 125, 189. The readouts agree with each other: HSB 238, 35, 74 is RGB 123, 125, 189, which is `#7b7dbd`.
- **A skin color outside today's sheets.** The new color is a blue-violet. Neither readout is an exact entry in the current skin data (6,144 entries across 32 clan-and-gender sheets). The `ORIGIN` color is about 2 RGB units from the nearest entry, so the frame does not tie it to a sheet cell. The new color is about 13 units from the nearest, which is a Hrothgar color.
- **A longer step list.** The steps read: body, face, jaw, skin color, hairstyle, hair color, eyes, eye color, eyelash color, eyebrows, eyebrow color, nose, mouth, lips, lip line, other features, tattoo, tattoo color, face paint 1, face paint 2, face paint 3, voice. Eyelash color, eyebrow color, lip line and a second and third face paint have no sheet in the Swatch Matcher.

Public reporting could not add to this on the day. Search results name the broadcast as Letter from the Producer LIVE Part 94 and repeat the release date, and preview articles say the picker covers eyes, hair and skin. None of that was read at an official source, and no text found describes HSB, a hex field or the `ORIGIN` chips.

### Not known yet

- When the picker ships. The repository records the Evercold release, 2027-02-23. One search result on 2026-12-04 was titled "New Character Creation Updates With FFXIV's Patch 8.1" (Icy Veins), which may mean a patch after the release; the article could not be read.
- Which steps other than skin use the picker, and whether highlights, lips, tattoo and face paint keep their sheets.
- Whether any limit by clan remains for skin or hair, and whether today's sheets survive as presets or as the `ORIGIN` default.
- Whether the new steps (eyelash color, eyebrow color, lip line, a second and third face paint) are colors the Swatch Matcher should match.
- How the game stores a picked color, and how Anamnesis, Ktisis and Brio will write it to a `.chara` file.

## Affected areas

Each table lists the places that assume a character color is a cell in a preset sheet. A place is named by its file and a handle to search for (a symbol, locale key, test name or heading); line numbers are left out because they will have moved by the time this is acted on. **Basis** says how firm the entry is: `announced` follows from eye, hair and skin going free, which was already recorded, and from the skin step in the broadcast; `likely` is expected but not shown; `file format` depends on how a picked color is stored in a `.chara` file; `unknown` depends on something else the broadcast did not show.

### Web app: the Swatch Matcher tool

All rows are in `apps/web-app/src/components/swatch-tool.ts`.

| Place | Today | What changes | Basis |
| --- | --- | --- | --- |
| `ColorCategory`, `COLOR_CATEGORIES`, `isColorCategory` | Nine fixed palette keys; saved config, share links and old v3 settings are checked against them. | Decide how free-picker mode is represented (a new category value or a mode flag) and which categories keep presets; update `DEFAULTS` and `getCategoryDisplayName`. | `announced` |
| `RACE_SPECIFIC_CATEGORIES` | Hair and skin need clan and gender; the list drives palette loading, grid reload and the race/gender share parameters. | Decide whether skin and hair keep a clan/gender dependency. If not, drop them from this list and from the share parameters. | `announced` |
| `EVERCOLD_DEPRECATED_CATEGORIES`, `createEvercoldNotice`, `updateEvercoldNotice` | Eye, hair and skin get a notice above their preset grid saying the sheets are being replaced by a picker. | Put the HSB picker and hex field where the notice and grid sit, set membership per category, and remove or reword the notice at launch. | `announced` |
| `updateColorGrid`, grid build loop | One button per palette color in an 8-column grid, each addressed `R{row}·C{col}`, with the color count in the heading. | For free categories render the HSB picker and hex field instead of, or above, the grid; no address or count there. | `announced` |
| `selectColor`, `selectedColor` | The selection is always a `CharacterColor` taken from a palette cell and carries that cell's index. | Decide how an arbitrary hex is matched forward: a hex-only selection, a synthetic color with a flagged index, or `closestDyeTo`. | `announced` |
| `pickCharaSlot`, `applyCustomColor`, off-grid branch | A THIS CHARACTER slot with no grid reference takes the off-grid path: OFF GRID label, hex-based sentence, no excerpt. | Decide whether picker colors reuse the off-grid card or get a separate picked-color state, and whether `CharaSlotGridRef` needs a free-color shape. | `likely` |
| `updateSelectionCard`, tag, address and sentence | A grid pick prints the palette name and `R·C` address from the cell index, then the IN THE CREATOR excerpt. | Give a picker selection its own tag and sentence (hex, or H/S/B and RGB) and skip the excerpt; keys `swatch.cellTag`, `swatch.selSentenceCell`, `swatch.inGrid`. | `announced` |
| `buildSelectionExcerpt` | Draws a 5-by-8 excerpt of the sheet around the picked cell, with row and column labels. | Hide it for free-picker categories; keep it only if presets survive as a reference grid. | `announced` |
| `performReverseMatch`, `updateReverseResults` | A picked dye is ranked against every palette cell; result rows print "Row, Column" from the cell index. | For free categories show the dye's hex (and H/S/B) to enter in the picker instead of a ranked list; settle the empty-colors early return. | `announced` |
| `updateReverseHighlights` | Rings grid buttons by cell index to show the reverse-match ranking. | Skip it for free-picker categories; it already does nothing without grid buttons, so this is a decision, not a crash. | `likely` |
| `renderPaletteRail`, `PALETTES` | Seven fixed palette chips plus a Dark/Light toggle for the split palettes; the target is built as base plus range. | Decide which chips exist after Evercold, whether each is free or preset, and whether Dark/Light survives; `moveToSheet` and `pickCharaSlot` build the same string. | `likely` |
| `currentPalettePins` | Maps .chara slots to numbered pins on the current palette through a fixed slot-to-palette table. | Decide what a free-colored slot shows (a hex chip or the OFF GRID path); extend the table when core's slot list grows. | `likely` |
| `getShareParams` | Shares slot, cell index `i`, algorithm and limit, plus race and gender for hair and skin; returns nothing without a selection. | Add a hex parameter for free-picker selections and decide what old preset links to categories that go free do. | `announced` |
| `loadFromShareUrl` | Reads slot, race, gender and cell index `i`, with a legacy hex path matched against the loaded palette. | For free categories accept a hex and set it as the picker value; define what a preset-era slot plus `i` link does. | `announced` |
| `DEFAULTS` | Opens on eye colors, Midlander, Male; clan and gender feed the hair and skin palettes and the share link. | Revisit `DEFAULTS.colorCategory` once the opening mode is known; keep clan and gender only if presets survive as ORIGIN defaults. | `unknown` |
| `loadColors` | Loads `this.colors` per category; hair and skin load per clan and gender through a lazily imported chunk. | Define the free-mode state (an empty color list is legal); the chunk holding hair and skin data may become unneeded, a bundle decision. | `likely` |
| `gridTitleEl`, `GRID_WIDTH_DESKTOP` | The heading prints the color count, and panel widths are sized to the 8-column grid. | Show no count in free mode; give the picker its own width rule or reuse the notice's `GRID_WIDTH_DESKTOP` cap. | `announced` |
| `SwatchSelectionContext` | The verdict card has two selection sources, a .chara slot or a palette cell; Share and the empty state key off `selectedColor`. | Add a picker/hex source carrying the hex, and make `updateEmptyState`, `updateShareButton` and `updateSelectionCard` handle it. | `likely` |

### Web app: configuration, sidebar, sharing and strings

Every locale row applies to all six locale files, not only `apps/web-app/src/locales/en.json`.

| Place | Today | What changes | Basis |
| --- | --- | --- | --- |
| `apps/web-app/src/shared/tool-config-types.ts`: `SwatchConfig`, `DEFAULT_CONFIGS` | `colorSheet` is one of nine palette names, with `race` and `gender`; defaults are eye colors, Midlander, Male. No field holds a free color. | Add a field or picker mode for a free color with a default, decide if race and gender stay, and update the doc comment. | `announced` |
| `apps/web-app/src/services/config-controller.ts`: `pinToCharaFile`, `onCharaSession`, `loadFromStorage` | While a .chara file names a clan and gender, every swatch config write is overwritten with them; stored `colorSheet` is never validated. | Decide whether the pin stays, whether a free-color field is seeded from the file, and how a stored retired `colorSheet` is handled. | `likely` |
| `apps/web-app/src/components/v4/config-sidebar.ts`: `isRaceSpecificColorSheet` | The CLAN & GENDER group shows only for hair or skin, and both selects lock while a file is loaded. | Decide whether to hide, remove or keep CLAN & GENDER and its lock readout once hair and skin are pickers; update `whoHead` and `whoHint`. | `likely` |
| `apps/web-app/src/services/share-service.ts`: `SwatchShareParams`, `validateShareParams` (swatch case) | A link is a sheet plus cell index `i`, or a legacy bare hex that selects the sheet cell with exactly that color; race and gender apply to race-specific sheets. The `hex` field's own comment still calls it the reverse-match form, which the code does not do. | Decide the grammar: hex alone for free colors, and whether slot, `i`, race and gender still round-trip for any grids that survive. | `announced` |
| `apps/web-app/src/components/v4/dye-palette-drawer.ts`: `renderCustomColor`, `handleApplyCustomColor` | The Custom Color section offers a hex field, a native color input and Apply for swatch; no H/S/B controls or ORIGIN marker. | Decide whether the swatch HSB picker extends this section or is a new component in the grid panel, and share the hex parsing. | `unknown` |
| `apps/web-app/src/locales/en.json`: `tools.character.evercoldNoticeTitle`, `tools.character.evercoldNotice` | Title and body of the notice saying eye, hair and skin switch to a free picker. | Reword or remove at launch, keeping all six locales in parity. | `announced` |
| `apps/web-app/src/locales/en.json`: `tools.character.eyeColors` to `tools.character.facePaintLight`, `tools.character.noColorSelected` | Names the nine color sheets; `noColorSelected` reads "Select a color from the grid to find matching dyes". | Retire or reword the sheet names that become pickers and reword `noColorSelected` for a picker. | `likely` |
| `apps/web-app/src/locales/en.json`: `swatch.dropBody`, `swatch.orGrid`, `swatch.whoHead`, `swatch.whoHint`, `swatch.inGrid`, `swatch.offGrid`, `swatch.offGridNote`, `swatch.slotError` | These strings name the grid, the creator, CLAN & GENDER, OFF GRID and the 96-127 index gap. | Reword them for free colors and add picker strings, in all six locales. | `announced` |

### Web app: `.chara` views and the inspection worker

| Place | Today | What changes | Basis |
| --- | --- | --- | --- |
| `apps/web-app/src/components/chara-sheet.ts`: `CharaSlotGridRef`, `gridRefOf` | Picking a slot hands the tool a grid reference (palette base, variant, sheet index) through a hard-coded slot-to-palette chain. | Decide how picking a free-color slot reaches the tool, for example by seeding the picker with its color; revisit the slot map. | `announced` |
| `apps/web-app/src/components/chara-sheet.ts`: `renderSlotCard` | Each slot card shows its `R·C` address, or an amber OFF GRID label with a note for an off-grid slot. | Decide what the address line shows for a free color (hex, RGB or HSB), and whether OFF GRID stays a warning for sheets that keep palettes. | `announced` |
| `apps/web-app/src/components/chara-ui.ts`: `slotViewState`, `hasValidGridCoordinate`, `slotProblem` | A slot is on-grid only for a palette interpretation; any other confirmed one is off-grid. Lookup failures map to index, clan and gender errors. | Decide whether free-color slots get their own view kind, and whether the index-gap and missing clan/gender errors still apply to them. | `file format` |
| `apps/web-app/src/components/chara-ui.ts`: `charaWarnings` | Every off-grid slot adds an amber `swatch.offGrid` row to the file card's warnings. | Decide whether free-color slots are left out of the warnings or get a neutral row instead of an amber one. | `likely` |
| `apps/web-app/src/components/chara-ui.ts`: `APPEARANCE_INDEX_FIELDS`, `slotLabel` | Lists the eight .chara index fields a slot explains, and labels eight slots. | Extend both if the file format gains color fields for the new steps. | `file format` |
| `apps/web-app/src/components/chara-file-card.ts`: `CharaFileCardOptions.dropBody`, `renderDropZone` | The drop zone pitches clan and gender for hair and skin, and "or pick a swatch from the grid below". | Reword the pitch, the `orGrid` line and the doc comment once the eye, hair and skin grids give way to the picker. | `likely` |
| `apps/web-app/src/services/chara-inspection-protocol.ts`: `APPEARANCE_SLOTS`, `SLOT_COUNT`, `SLOT_KEYS` | Validators accept exactly eight slots with fixed keys and closed lists of interpretations and reasons. | Follow core's `ImportedCharaSlot`: add slot ids, interpretations and reasons, and change the slot count. | `likely` |
| `apps/web-app/src/services/chara-inspection-protocol.ts`: `CharaPaletteRequest`, `MAX_PALETTE_INDEX`, `CHARA_PALETTE_REQUEST_CAP` | The worker asks the page for one palette color by table, palette name, index 0-255, clan and gender. At most 64 per inspection. | None unless core's palette-provider contract changes; keep in step with it. | `file format` |
| `apps/web-app/src/services/chara-inspection-service.ts`: `WARM_UP_REQUESTS`, `prefetchCharaPalettes` | Preloads four palette tables (creator hair and skin, shader hair and eyes) in idle time to keep a cold import fast. | Revisit if the creator hair and skin tables leave the .chara import path. | `unknown` |

### Core and types

| Place | Today | What changes | Basis |
| --- | --- | --- | --- |
| `packages/types/src/character/index.ts`: `CharacterColor`, `CharacterColorMatch` | `index` is required and documented as the palette index; a match wraps one such color with a dye and a distance. | Decide how a free color is represented: optional `index`, a source discriminant, or a separate type. Published types change. | `announced` |
| `packages/types/src/character/index.ts`: `SharedColorCategory`, `RaceSpecificColorCategory` | Closed unions of seven shared sheet names and of hairColors/skinColors, marked internal for the color service. | Decide whether categories stay preset-sheet names with a separate custom mode, or gain entries for the new steps. | `likely` |
| `packages/types/src/character/index.ts`: `SubRace` doc comment, `RACE_SUBRACES`, `SUBRACE_TO_RACE` | The doc says each race has two clans with possibly different hair and skin palettes; the types address palettes only. | No type change is forced; revisit the palette wording once per-race limits are known. | `unknown` |
| `packages/core/src/services/CharacterColorService.ts`: `getEyeColors` and the other shared getters, `getSharedColors` | Seven shared palette files are imported eagerly; getter docs give fixed counts (192 or 96 colors). | Decide whether to add a way to build a `CharacterColor` from hex or HSB, and whether eye stays as presets or as the ORIGIN default. | `announced` |
| `packages/core/src/services/CharacterColorService.ts`: `getSkinColors`, `getHairColors`, `loadSkinColors`, `loadHairColors`, `getRaceSpecificColors` | Lazy loaders return 192 colors per clan and gender, 16 clans by two genders. | Decide whether they stay for presets, ORIGIN defaults or legacy .chara lookup; add a clan-free path for a picked color. | `announced` |
| `packages/core/src/services/CharacterColorService.ts`: `findClosestDyes`, `findClosestDye`, `findDyesWithinDistance` | Take a `CharacterColor` but read only its RGB; `findClosestDyes` matches with a selectable method (CIEDE2000 by default), `findClosestDye` always uses CIEDE2000, `findDyesWithinDistance` uses plain RGB distance, and Facewear is skipped. | A signature decision (accept hex and RGB, or bare RGB) once `CharacterColor` is decided; the matching logic needs no change. | `likely` |
| `packages/core/src/services/chara/chara-palette-provider.ts`: `createCharaPaletteProvider` | Resolves a slot only for an index below 192 with a valid clan and gender, reading the palette getters or shader table. | Decide once the .chara storage format for free colors is known; keep consistent with any change to the service getters. | `likely` |
| `packages/core/src/services/chara/chara-palette-provider.ts`: `SHARED_SIZES`, `RACE_PALETTE_SIZE`, `SHADER_PALETTES` | Fixed palette sizes (192 or 96) and the list of shader palettes the provider bounds against. | Update the tables when palettes are added or resized. | `unknown` |
| `packages/core/src/services/chara/chara-shader-colors.ts`: `CharaShaderPalette`, `charaShaderHex` | Reads the shader-half palette entry for an index; an unedited .chara float equals it, which is how OFF GRID is judged. | Decide what off-grid means for a free color: drop the concept, or compare only when an index is present. | `file format` |
| `packages/core/src/services/chara/chara-types.ts`: `CharaSlotVerdict`, `CharaSlotErrorCode`, `ResolvedCharaSlot`, `CharaSlotId` | Verdicts are index, offGrid, floatOnly, inert or error; a resolved slot carries an index, sheet index and `R·C` address; eight slot ids. | Mostly a documentation and API-surface decision for these published types. `floatOnly` already describes a color with no index, so revisit once the kit says how it reports a picked color. | `file format` |
| `packages/core/src/services/chara/chara-types.ts`: `ResolvedCharaCharacter.eyesShareIndex` | True when both eyes carry the same palette index, so the tool merges them into one badge; computed upstream. | Decide whether to compare eyes by color rather than index once free eye colors are stored. | `file format` |
| `packages/core/src/services/chara/chara-library-types.ts`: `ImportedCharaSlot` | Projects the kit's slot inspection into `index`, `indexState`, `matchHex` and `indexGap`; also inherits sheet index, address and interpretation. | Likely nothing for `matchHex`; consumers of `index`, `indexGap` and `gridAddress` need a decision once free colors exist. | `likely` |
| `packages/core/src/services/chara/chara-library.ts`: `SLOT_ORDER`, `isIndexGap`, `resolveCharaWithProvider`, `isKnownPathSegment` | Fixes eight projected slots, the 96-127 gap rule and a whitelist of schema path names. | Revisit once a kit release models free colors or the new steps; this is the in-code place to track the upstream dependency. | `file format` |
| `packages/core/package.json`: `xivcharakit` dependency | An exact-pinned dependency that reads .chara files; it is imported by the chara modules, and core re-exports its palette provider type. | Needs an upstream kit release that knows the new color fields, then a deliberate pin bump here. | `file format` |
| `packages/core/src/data/character_colors/index.json`: `meta.gridColumns`, `files`, `subraces` | The manifest records 8 grid columns, seven shared sheets, two race-specific sheets and sixteen clans. Its description says it is generated, but the generator does not write it and no code reads it. | Update it by hand if the sheet list or the clans change. | `likely` |
| `packages/types/src/localization/index.ts`: `SheetKey`, `LocaleData.sheets` | Nine sheet-label keys, the same names as the two category unions. | Add keys only if the new steps or a custom-color label need them; the locale parity gates apply. | `likely` |
| `packages/core/scripts/build-locales.ts`: `buildSheets` | A hard-coded nine-key label table per locale, using game-client wording from the terminology glossary. | Add labels here and in the glossary if new keys are added. | `unknown` |
| `packages/core/src/index.ts`: `CharacterColorService` and the chara exports | The barrel exports the color service and the chara resolver, provider and slot types. | Any new export needs a version bump and a `@public` tag; the barrel itself needs no change. | `unknown` |
| `packages/core/scripts/build-character-colors.ts`: `PLAYER_COLORS`, `TONED_COLORS`, `SUBRACES`, `SHARED` | Cuts the game file `human.cmp` into fixed 192- or 96-entry palettes per clan and gender, plus the shader half. | Decide whether eye, hair and skin sheets are still generated; re-check the `human.cmp` layout once the new client ships. | `likely` |
| `packages/core/scripts/README.md`: `build-character-colors.ts` table row | Says the script regenerates every sheet in `src/data/character_colors/` from `human.cmp`, interface half and shader half. | Update together with the generator once the post-Evercold role of the sheets is decided. | `likely` |
| `apps/web-app/scripts/check-bundle-size.js`: `swatch reference data` budget | Budgets the `vendor-core` chunk, which is purely the per-race palette JSON. | Re-budget or remove once race-specific palettes are kept, reduced or dropped. | `unknown` |
| `apps/web-app/vite-plugin-core-json.ts`: `CORE_JSON_MODULE` | A dev-only transform bridging the lazy palette JSON imports in the color service and the shader module. | Narrow or remove if the palette JSON imports go away. | `unknown` |

### Discord `/swatch`

The command takes a `.chara` file and optional `order:` and `slot:` choices but no typed color, and it matches by hex, so a picked color is already matched; what assumes a sheet is how the result is presented.

| Place | Today | What changes | Basis |
| --- | --- | --- | --- |
| `packages/bot-logic/src/commands/swatch.ts`: `floatWon` | Treats an offGrid or extendedOnly interpretation as the float winning the slot; other matched slots are palette entries with an address. | Once core decides how a free color is reported, decide how the bot marks it; keep OFF GRID only where a palette index exists. | `likely` |
| `packages/bot-logic/src/commands/swatch.ts`: `addrWarn`, address line, module docblock | The address line is OFF GRID short when the float won, else the grid address (for example `R6·C3`), else a dash. | Decide what the line shows for a free color; keep the grid address only where a palette still applies, and update the docblock. | `likely` |
| `packages/bot-logic/src/commands/swatch.ts`: `card.swatchOffGrid` embed line, lip raw-vs-blend | Every OFF GRID row adds an embed line with the creator index color and the live color. | Reword or drop the line for free-picked slots, and revisit the lip raw-color choice; keep it only where an index exists. | `likely` |
| `packages/bot-logic/src/commands/swatch.ts`: `UNUSABLE_REASONS` | Unusable colors are an invalid index, an index in the 96-127 gap, or a missing clan, gender or palette entry. | Review which reasons still apply per slot once a slot can hold an RGB value; older index-based files still need them. | `likely` |
| `packages/bot-logic/src/commands/swatch.ts`: `SLOT_KEYS`, `SLOT_OPTION_IDS`, `SLOT_OPTION_NAME_KEYS`, `COLOUR_FIELDS` | Seven `slot:` options over ten slot kinds, each with a short; face paint is one slot with no color field. | Decide which new slots get a short, an option and a color field, and whether face paint splits into three; follows core's `CharaSlotId`. | `file format` |
| `packages/bot-logic/src/commands/chara-identity.ts`: `getCharacterColors`, `readCharaForTools` | A shared color service is passed to core's resolver to look the file's indices up in the per-clan and per-gender palettes. | Follow core's facade if its signature or palette data changes; otherwise keep it for older files. | `unknown` |
| `packages/svg/src/swatch-card.ts`: `SwatchCardRow.addr`, `addrWarn` | The row lead is a grid address or OFF GRID in amber, in a 56 px column at 11 px mono. | Pick the sub-line for free colors: a short tag, the hex (check that seven characters fit the 56 px column) or none; update the doc comments. | `likely` |
| `packages/bot-logic/src/i18n/locales/en.json`: `card.offGridShort` | "OFF GRID", the amber short on the card, in six locales; it must fit the 56 px lead. | Rename it or add a free-color key in all six locales, under the locale-quality gate and the 56 px fit. | `likely` |
| `packages/bot-logic/src/i18n/locales/en.json`: `card.swatchOffGrid` | The embed line "{slot} off grid, index {index}, live {float}". | Reword it or add a free-color line in all six locales. | `likely` |
| `packages/bot-logic/src/i18n/locales/en.json`: `card.swatchUnusable` | Says some colors were not matched because the file stores an invalid value or lacks the clan or gender they need. | Reword after the `UNUSABLE_REASONS` review, in six locales. | `likely` |
| `packages/bot-logic/src/i18n/locales/en.json`: `card.slotSkin` to `card.slotLimbal`, `card.swatchSlotName` | Short column heads and sentence names for the seven `slot:` choices. | Add a short, a sentence name and a choice label per new slot in six locales, if any slot is added. | `file format` |
| `packages/bot-logic/src/i18n/locales/en.json`: `manual5.topics.characterFile.body`, `manual.swatch.description` | The /manual text lists the slots and says off-grid colors are matched by live value and flagged OFF GRID. | Update both strings in six locales once free-color handling is decided, and the slot list if it grows. | `likely` |
| `apps/discord-worker/src/commands/schemas.ts`: swatch command schema, `slot` choices | A required `file:` attachment, `order:` and a `slot:` with seven choices; no index, clan, gender or race option. | Add choices with matching locale keys if slots grow; whether to accept a typed hex is a product decision. | `file format` |
| `apps/discord-worker/src/handlers/commands/swatch.ts`: `SLOT_VALUES` | A third hard-coded copy of the seven slot values, validating the incoming option. | Update it together with the other two slot lists if slots change. | `file format` |

### OG worker

The image route and the card already accept any hex. The sheet assumptions are on the crawler and description path.

| Place | Today | What changes | Basis |
| --- | --- | --- | --- |
| `apps/og-worker/src/types.ts`: `ColorSheetCategory` | A union of nine sheet names used as context for the card description. | Decide whether the sheet stays as context for free colors, and add values for steps the union does not cover. | `likely` |
| `apps/og-worker/src/types.ts`: `SwatchParams` | Carries `color`, algorithm and limit, plus optional `sheet`, `cell` (the sheet index), `race` and `gender`. | Decide how a free color travels in the share: hex only, an HSB triple, or a slot plus hex; `cell`, race and gender become optional context. | `announced` |
| `apps/og-worker/src/types.ts`: `CharacterGender` | Male or Female, documented as the gender for race-specific color sheets. | Follows the clan and gender decision for free-color shares. | `unknown` |
| `apps/og-worker/src/og-params.ts`: `VALID_SHEETS`, `isSheet` | A closed nine-name allowlist gates `?slot=` and `?sheet=`; an unknown value is dropped. | Extend or replace the allowlist once the web-app share grammar for free colors is decided. | `likely` |
| `apps/og-worker/src/og-params.ts`: `parseGender` | Reads `?gender=` as Male or Female; anything else is dropped. | Follows the decision on whether race and gender stay in the share for free colors. | `unknown` |
| `apps/og-worker/src/services/character-cells.ts`: `resolveCellHex`, `parseCellIndex` | Resolves sheet, cell index, clan and gender to a hex through the color service; hair and skin need a clan and gender. | Keep the resolver for old links and surviving preset cells and let the crawler take a free color directly; add a version split or degrade path. | `announced` |
| `apps/og-worker/src/og-data-generator.ts`: `generateOGDataForTool` (swatch case) | Reads slot, race, gender and cell index and resolves the cell; otherwise takes `?hex=` or `?color=`, else the default card. | Read the new free-color grammar next to the address path and settle precedence when both an address and a free color are present. | `likely` |
| `apps/og-worker/src/og-data-generator.ts`: `generateSwatchOGData` | The description switches on the sheet, hard-codes hair and skin as race-specific, and `og:url` re-emits slot, cell index, race and gender. | Decide the wording for a free-picked skin, hair or eye color (no palette, maybe no clan) and whether race and gender stay on `og:url`. | `likely` |
| `apps/og-worker/src/og-data-generator.ts`: `getSheetName`, `getGenderName` | Sheet names come from core's sheet-name table; clan and gender are localized through the embed keys. | Needed only if free-color descriptions name the body part of a step core has no sheet key for. | `likely` |
| `apps/og-worker/src/og-data-generator.ts`: `generateOGDataForTool` docblock, BUG-021 note | The docblock says the function is async because a cell address resolves against lazily imported race-specific tables. | Update the comment if `resolveCellHex` is dropped or changed. | `unknown` |
| `apps/og-worker/src/services/og-embed.ts`: `swatch.descriptionSheet`, `swatch.descriptionSheetRace` | Two sheet-aware sentences in six locales; de and fr use "Palette" wording with no gendered article. | Decide which sentences survive and add free-color wording (or reuse `swatch.description`) in all six locales, keeping the locale gates. | `likely` |
| `apps/og-worker/src/services/og-embed.ts`: `gender.male`, `gender.female` | Two keys in six locales, used only for the clan and gender description sentence. | Keep or remove them depending on the clan and gender decision. | `unknown` |

### Tests that pin today's behavior

| File | Test | Follows |
| --- | --- | --- |
| `apps/web-app/src/components/__tests__/swatch-tool.test.ts` | `renders one clickable cell per colour in the sheet`; `addresses each cell by its grid position, not its hex`; `titles the grid through swatch.gridTitle rather than name + "(n)"`; `feeds the selection sentence the palette and the address as separate params`; `re-renders the grid when the colour sheet changes`; `loads a race-specific sheet through its async getter`; describe `the swatch grid` | Web app: the grid and selection card |
| `apps/web-app/src/components/__tests__/swatch-tool.test.ts` | `switches the grid for a colour sheet change and keeps no copy of its own`; `keeps the selection through a tribe change on a sheet that has no tribe`; describe `setConfig — race, gender and colour sheet`; describe `a sheet change clears the forward selection` | Web app: color category, clan/gender lock, selection |
| `apps/web-app/src/components/__tests__/swatch-tool.test.ts` | describe `share links` | Web app: share grammar |
| `apps/web-app/src/components/__tests__/swatch-tool.test.ts` | `pins both eyes on their shared cell as one merged badge`; describe `pins (Task 5, D3)`; `pins a lip only on its own range (variant)`; `a slot on another palette commits that palette and survives its reload`; describe `the sheet stops showing a slot pick the workspace dropped` | Web app: THIS CHARACTER pins and slot picks |
| `apps/web-app/src/components/__tests__/swatch-tool.config.test.ts` | `opens on a persisted config: sheet, count, method, filters, display options`; describe `the v3 settings migration` | Web app: configuration (`SwatchConfig`) |
| `apps/web-app/src/components/__tests__/swatch-tool.config.test.ts` | describe `a share link` | Web app: share grammar |
| `apps/web-app/src/components/__tests__/v4/config-sidebar.test.ts` | describe `Swatch tribe/gender lock follows the loaded .chara file` | Web app: CLAN & GENDER lock |
| `apps/web-app/src/components/__tests__/chara-ui.test.ts` | describe `previewHex / matchTargetHex / hasValidGridCoordinate`; describe `slotViewState` | Web app: `.chara` views, OFF GRID classification |
| `apps/web-app/src/components/__tests__/chara-sheet.test.ts` | `hands a picked slot to the host with its grid address, and rings it` | Web app: `.chara` views, grid reference |
| `apps/web-app/src/services/__tests__/chara-inspection-service.test.ts` | `raceTable` (192-entry stand-in) | Web app: inspection worker palette warm-up |
| `apps/web-app/src/__tests__/mocks/imported-chara.ts` | `IMPORTED_SLOT_ORDER` | Core: `SLOT_ORDER` (eight slots) |
| `apps/web-app/e2e/swatch-json-palettes.spec.ts` | `loads the ${palette} palette through the dev server without module errors` | Web app: preset hair, skin and eye grids |
| `apps/web-app/e2e/swatch-chara-session.spec.ts` | `locks tribe and gender while a file is loaded, and unlocks them on SWAP`; `locks for a file that names no tribe or gender` | Web app: CLAN & GENDER lock |
| `apps/web-app/e2e/swatch-chara-session.spec.ts` | `reads the file in the inspection worker and draws a confirmed eye as a pickable card`; `a colour whose switch the file does not state is shown UNCONFIRMED and is not matched`; helpers `tribeAndGender`, `hairPalette` | Web app: slot cards, Hair chip, eight-slot count |
| `apps/web-app/e2e/swatch-narrow-pane.spec.ts` | `PALETTE_TABS`, `cell(page, n)` | Web app: palette rail and grid cells |
| `apps/web-app/e2e/swatch-narrow-pane.spec.ts` | `shows the heading, tabs and whole grid`; `shows all eight columns without sideways scrolling from 884px`; `gives the grid panel the whole pane at ${width}px`; `brings the grid up from 5,440px down at 769px` | Web app: grid layout and Evercold notice |
| `packages/core/src/services/__tests__/CharacterColorService.test.ts` | describe `Race-Specific Colors`; `should work with all subraces and genders` | Core: color service palettes |
| `packages/core/src/services/chara/__tests__/chara-palette-provider.test.ts` | `matches the bundled provider for skin and hair in all sixteen tribes, both genders and both tables` | Core: palette provider |
| `packages/core/scripts/build-locales.test.ts` | describe `character-creation sheet names are the game client wording (TERM-021)` | Core: `SheetKey` labels |
| `packages/bot-logic/src/commands/swatch.test.ts` | describe `BUG-006: off-grid eyes keep their L/R marker`; describe `slots the file leaves without an index` | Discord: OFF GRID and index states |
| `packages/svg/src/swatch-card.test.ts` | `flags an OFF GRID address in the warn ink, quiet label ink otherwise` | Discord: card address lead |
| `apps/discord-worker/src/commands/localize.test.ts` | `localizes all twelve swatch and preset choices while retaining emoji and canonical values` (its swatch `slot` row lists the seven values) | Discord: slot list |
| `apps/og-worker/src/og-data-generator.test.ts` | describe `BUG-021: the Swatch card reads the cell address the SPA actually shares` | OG worker: cell address resolution |
| `apps/og-worker/src/services/og-strings.test.ts` | describe `swatch sheet descriptions`, `SHEET_KEYS` | OG worker: sheet-aware sentences |

### Documents to revise

| Document | Section | What changes | Basis |
| --- | --- | --- | --- |
| `docs/projects/web-app/tools.md` | `## 9. Swatch Matcher` heading | Add a TODO note at the section head: offer an HSB picker with a `#` hex field and ORIGIN and NEW chips where preset grids sit today. | `announced` |
| `docs/projects/web-app/tools.md` | The paragraph naming `EVERCOLD_DEPRECATED_CATEGORIES` | Rewrite once the picker ships: banner removed or replaced, rail gains a picker mode, clan/gender lock narrowed to the sheets that stay presets. | `announced` |
| `docs/projects/web-app/tools.md` | THIS CHARACTER clause: "R·C grid address or amber `OFF GRID`", "five-row excerpt around a picked cell" | Decide how a free-picker slot shows (hex or RGB, perhaps an ORIGIN/NEW pair) instead of an address or OFF GRID; keep OFF GRID only for palettes. | `likely` |
| `docs/projects/web-app/tools.md` | The reader paragraph: evidence states, `indexGap`, "at most 64" | Revisit once the .chara storage format for free colors is known. | `file format` |
| `docs/projects/web-app/tools.md` | `**Config (`SwatchConfig`):**` | Document any picker state added to `SwatchConfig`, and whether race and gender still apply to skin. | `likely` |
| `docs/projects/web-app/tools.md` | `**Share params**` of the Swatch Matcher (`loadFromShareUrl()` / `getShareParams()`) | Define how a picker color is shared (for example slot plus hex) and whether race and gender are still written for skin. Its `hex` row calls a bare color a reverse match; the code selects the sheet cell with exactly that color, so correct the row as well. | `announced` |
| `docs/projects/og-worker/overview.md` | `/swatch` share-grammar row (`?slot=`, `?hex=` fallback) | Update the documented crawler query when the swatch share URL changes. | `likely` |
| `docs/user-guides/web-app/swatch-matcher.md` | Intro and `### Pick a swatch from the grid` | Add a picker section (hue ring, S/B square, H/S/B sliders, `#` hex field, ORIGIN and NEW) and revise the intro. | `announced` |
| `docs/user-guides/web-app/swatch-matcher.md` | CLAN & GENDER readout bullet under `### Drop a `.chara` file` | Narrow "hair and skin are looked up on the right sheet" to the sheets that stay per-race palettes. | `likely` |
| `docs/user-guides/web-app/swatch-matcher.md` | `## The Color Sheets`: chips, Dark/Light, swatch count, palette table, `R·C` address | Mark which sheets become pickers; revisit the list against the new creator steps once confirmed. | `announced` |
| `docs/user-guides/web-app/swatch-matcher.md` | **Available clans** (for hair and skin) | Narrow or remove the skin reference once the picker's clan behavior is known. | `likely` |
| `docs/user-guides/web-app/swatch-matcher.md` | `### Evercold notice` | Rewrite as picker text (HSB and hex) at launch; re-check "the other four palettes are not affected" as more creator steps are seen. | `announced` |
| `docs/user-guides/web-app/swatch-matcher.md` | `### The selection card` (IN THE CREATOR excerpt) | Describe what the card shows for a picker color (for example hex and H/S/B) instead of an excerpt. | `likely` |
| `docs/user-guides/web-app/swatch-matcher.md` | `### Share` | Describe picker share links once the grammar is decided. | `announced` |
| `docs/user-guides/web-app/swatch-matcher.md` | `### THIS CHARACTER` (address or OFF GRID, pins) and `## Reverse Matching` | Decide how pins, OFF GRID and reverse matching behave on picker sheets (for example a dye sets the picker to its hex). | `likely` |
| `docs/user-guides/web-app/swatch-matcher.md` | `### Planning Before Character Creation` ("Browse available colors per clan") and Tips ("Use the address") | Reword for picker use, such as typing a dye's hex into the creator. | `announced` |
| `docs/user-guides/web-app/getting-started.md` | `### 9. Swatch Matcher` one-liner | Mention the picker or hex input in the summary once it ships. | `likely` |
| `docs/reference/ffxiv-terminology.md` | `## Character-Creation Color Sheets` and the `sheets` row | Add rows and update the nine-entry count only if new sheets or picker labels are added, sourced from the client in all six languages. | `unknown` |
| `docs/projects/core/services.md` | "Current `.chara` import on `xivcharakit`" bullet | Revisit after the producers' storage format is known; it describes eight slots resolved through a palette provider. | `file format` |
| `packages/core/CLAUDE.md` | `### Character color sheets (generated)` | Record the fate of the eye, hair and skin sheet data and update this section. | `likely` |
| `packages/core/CLAUDE.md` | File tree comment on `character_colors/` | Update the tree comment together with the section above. | `likely` |
| `apps/og-worker/CLAUDE.md` | `GET /og/swatch/:color/:limit[.png]` row (`?slot=`, `?race=`, `?gender=`) | Follow the picker share grammar in the description context. | `likely` |
| `apps/og-worker/CLAUDE.md` | File tree entry for `character-cells.ts` | Update if the file gains a hex path or is dropped for picker slots. | `likely` |
| `packages/svg/CLAUDE.md` | State amber `#F4BF4F` ("OFF GRID on the swatch card") | Revisit whether OFF GRID stays an attention state for picker slots. | `unknown` |
| `apps/web-app/CLAUDE.md` | Manual chunk `vendor-core` | Update the chunk description if the per-race palette data is dropped. | `unknown` |
| `docs/user-guides/discord-bot/command-reference.md` | `### /swatch`, `slot` parameter row | Revisit the slot list after the .chara format is known. | `file format` |
| `docs/projects/discord-worker/commands.md` | `### /swatch`: slots paragraph and `slot` option row | Keep in step with the command if the slot list or OFF GRID handling changes. | `file format` |

### Checked and not affected

- `apps/web-app/src/components/swatch-tool.ts` `migrateLegacySwatchSettings`: runs once and never reads `color_index`; a category rename is handled by `isColorCategory`.
- `apps/web-app/src/components/v4/config-sidebar.ts` `renderSwatchConfig`: the colorSheet dropdown is already cut; only a comment remains.
- `apps/web-app/src/services/collection-service.ts` `CollectionKind`: a 'character' collection stores only dye ids, no colors, clan or gender.
- `apps/web-app/src/components/chara-sheet.ts` `saveCharacterColors`: matches each slot's hex to its closest dye and stores stain IDs only.
- `packages/bot-logic/src/commands/swatch.ts` `ROW_CAP`: a five-row layout cap, not a palette count.
- `packages/bot-logic/src/commands/chara-identity.ts` `tribeDisplay`: prints the file's clan as identifier text only.
- `apps/discord-worker/src/utils/chara-attachment.ts` `checkCharaAttachment`: checks file name, size and host, then downloads the bytes untouched.
- `apps/discord-worker/src/types/preferences.ts` `UserPreferences`: stored `clan` and `gender` that no command reads.
- `apps/og-worker/src/og-params.ts` `parseHexColor`: already accepts any six-digit hex; changes only if the web app ever shares HSB.
- `apps/og-worker/src/services/svg/swatch.ts` `generateSwatchOG`: draws any six-digit hex target; its only input gate is a hex check.
- `apps/og-worker/src/index.ts` `CANONICAL_SWATCH_COLOR`: the image route accepts any uppercase six-digit hex.
- `docs/projects/web-app/tools.md` `swatch`: tool table row holds only route, key and legacy name.
- `docs/reference/glossary.md` `### Swatch Matcher`: the definition (colors sampled from character customization) stays true.
- `docs/user-guides/discord-bot/favorites-collections.md` `/preferences`: its `clan` and `gender` row already says nothing consults them.
- `apps/web-app/src/components/swatch-tool.ts` `selectCustomColor`, `closestDyeTo`, `calculateColorDistance`: work on bare hex strings and already handle free colors.
- `apps/web-app/src/components/swatch-tool.ts` `updateHandoffRow`, `updateMatchResults`, `updateSwatchLayout`, `setMarketConfig`: use only the hex, layout or market data.
- `apps/web-app/src/components/glamour-tool.ts`, `glamour-block.ts`: the Glamour Reader works on gear dyes and models; its clan and gender are gear rules.
- `apps/web-app/src/components/palette-slots.ts`, `v4/result-card.ts`: no character color or sheet concept.
- `apps/web-app/src/services/chara-file-loader.ts`, `chara-session-service.ts`, `chara-resolve-service.ts`, `workers/chara-inspection.worker.ts`: load, hold or relay the file, or map gear; no palette assumption of their own.
- `apps/web-app/src/services/share-service.ts` `generateTitle`, `generateDescription` (swatch case): generic text with no sheet reference.
- `apps/web-app/src/shared/tool-config-types.ts` `ConfigKey`, and the sidebar's max results, matching method, display options and dye filters: color-agnostic.
- `packages/core/src/chara.ts`, `chara-game-rules.ts`, `chara-gposers.ts`, `chara-twins.ts`, `chara-models.ts`, `chara-limits.ts`: re-export, gear or file-size code with no palette logic. `chara-library-resolve.ts` only picks a palette provider and passes it on, so it changes only if `createCharaPaletteProvider` does.
- `packages/core/src/services/color/ColorConverter.ts`: `hexToRgb`, `rgbToHsv` and `hsvToRgb` already exist, so hex and HSB conversion needs no new core math.
- `packages/core/src/services/localization/TranslationProvider.ts` `getSheetName`: a generic key lookup that changes only if `SheetKey` does.
- `packages/bot-logic/src/commands/swatch.ts` `nearestDye`, `winningHex`, `REFUSED_FIELD_CODES`: match any hex or read issue codes and activation state.
- `packages/svg/src/swatch-card.ts` beyond the address lead: header, name and ΔE columns take any hex.
- `apps/discord-worker/src/commands/registry.ts`, `localize.ts`, `src/index.ts` dispatch: roster entry, generic choice localization and plain dispatch.
- `apps/stoat-worker`: has no swatch command handler (the name appears only in a parser list); the `/swatch` share URL in the bot is a plain link with no query grammar.
- `apps/og-worker/src/services/og-strings.ts` swatch entries, `og-params.ts` `clampInt`, `OG_MAX_SWATCH_LIMIT`, and `og-embed.ts` `swatch.descriptionDefault`: hex-target wording and dye-match counts.
- `apps/api-worker` chara routes, `docs/reference/chara.md`, `docs/projects/api-worker/endpoints.md`, `telemetry/schema.ts`: the .chara resolver carries gear model keys only, and `swatch` there is a tool id.
- `docs/projects/web-app/components.md`, `overview.md`, `docs/architecture/overview.md`, `docs/user-guides/index.md`: generic one-line tool descriptions that stay accurate.
- `docs/projects/types/overview.md`, `docs/projects/core/overview.md`, `packages/core/README.md` Character files section: type or API names only, no palette claims.
- `docs/projects/discord-worker/overview.md`, `rendering.md`, the bot's getting-started and FAQ guides: describe `/swatch` only as reading a .chara file.
- `docs/user-guides/web-app/glamour-reader.md`, `docs/user-guides/web-app/favorites-collections.md` (Save character colors): no palette assumption.
- `docs/versions.md`, `docs/architecture/dependency-graph.md`, `docs/specifications/*`, root `README.md`: release notes, a tree line, unrelated preset strips, no palette claims.
- `apps/presets-api`, `apps/moderation-worker`, `packages/test-utils`, root `scripts/`: no character-color code or factories.
- `apps/web-app/public/sitemap.xml`: plain `/swatch` URL, no sheet text.
- api-worker VitePress theme (`DocsHome.vue`, `LiveStrip.vue`, `live.ts`): `swatch` there means dye swatch strips or a glyph name.
- `tools.character` uses in `router-service.ts`, `v4-app-header.ts`, `welcome-modal.ts`, `tool-handoff.ts`, `glamour-tool.ts`: tool name only.
- `packages/svg/src/frame.ts` generic amber warn tier, `packages/core/src/blending/blending.ts` and `PaletteService.ts` comments, `packages/types/src/index.ts` re-exports: no sheet assumption.
- `apps/web-app/src/components/dye-grid.ts` `gridColumns`: the dye picker grid, not a creator palette.
- `docs/operations/REMEDIATION_*_2026_10.md`: dated release records, not current-state descriptions.

## XIVCharaKit and the producers

A `.chara` file is read by [XIVCharaKit](https://github.com/FlashGalatine/XIVCharaKit), which `@xivdyetools/core` pins to one exact version. The kit decides what a stored value means: it reads each customize color as a one-byte index, looks it up in a palette this repository supplies, and reports eight fixed slots, each read as a palette cell with a grid address, or as off grid, extended only, inactive or unresolved. Core only projects that result for the web app and the bot. So the file side of this change starts upstream:

1. **The producers move first.** Anamnesis, Ktisis and Brio each decide how to write a picked color. They may not do it at the same time or in the same way.
2. **XIVCharaKit follows them.** Its TODO is recorded in the kit's `docs/compatibility.md`, under [Evercold color-picker follow-up](https://github.com/FlashGalatine/XIVCharaKit/blob/main/docs/compatibility.md#evercold-color-picker-follow-up): watch each producer's releases from the Evercold release on, run the kit's producer refresh, establish the new field names, encoding and precedence from source and from real exports, and only then change the reader and its public types.
3. **This repository follows the kit.** Once a kit version reads the new files, core's pin moves deliberately and the rows marked `file format` above can be decided.

Until then, a slot whose live color is not a sheet cell shows as OFF GRID in the web app and on the `/swatch` card, while a stored index the kit cannot use leaves the slot unmatched. How a file that holds a picked color will read is not known. If picked colors arrive as off-grid live colors, OFF GRID stops being the exception and becomes the usual case, and its warning color and wording no longer fit.

## Markers in the code

Nine `TODO(evercold-picker)` comments mark the web-app code that steps 1 to 4 change. Each points back to this note.

| File | Marked at |
| --- | --- |
| `apps/web-app/src/components/swatch-tool.ts` | the category type, the race-specific category list, the Evercold category list (the main marker), the grid builder, the cell selection, the share parameters |
| `apps/web-app/src/shared/tool-config-types.ts` | the color sheet field of the swatch configuration |
| `apps/web-app/src/services/share-service.ts` | the swatch share parameters |
| `apps/web-app/src/components/v4/config-sidebar.ts` | the check that shows CLAN & GENDER |

The markers are in the web app only. The affected code in `packages/types`, `packages/core`, `packages/bot-logic`, `packages/svg`, `apps/discord-worker` and `apps/og-worker` is listed above instead: a comment added there would start up to seven production deploys on merge (six workers and the web app, for a change in `packages/types`) without changing what any of them does.

## How this note was made

Six maps were made, one per surface (the tool, the rest of the web app, core and types, the Discord command, the OG worker and API, the kept-current documents), each by reading the files in full. A second reviewer then checked every entry against the code and tried to refute it, and a final pass searched the whole repository by content for anything the maps missed. XIVCharaKit was mapped and checked the same way in its own repository. No game build, producer source or `.chara` export was examined: the evidence for the picker is the one broadcast frame.
