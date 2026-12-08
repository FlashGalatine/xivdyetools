# Swatch Full Color Mode (Web, Beta) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** On a beta build of the web app, the Swatch Matcher's Skin, Eye, Hair and Highlights chips get a Palette / Full color switch whose picker (hue ring, S/B square, H S B sliders, hex field) makes any color a real selection with dye matches, a selection card and a share link.

**Architecture:** A build-time constant gates everything. Pure color math and the skin limit table are small shared modules. The picker is one self-contained component; a lazily imported panel module owns one or two pickers, the range note and the reverse-match text, so `swatch-tool.ts` only gains thin hooks and a third selection source. Production never requests the lazy chunk.

**Tech Stack:** TypeScript (strict, `verbatimModuleSyntax`), Vite 8, hand-built DOM as in `swatch-tool.ts`, Vitest 5 (jsdom), Playwright.

**Spec:** `docs/superpowers/specs/2026-12-07-swatch-full-color-mode-design.md`. The bot half is a separate plan: `2026-12-07-swatch-full-color-mode-bot.md`.

## Global Constraints

- Reachable only when `APP_ENV === 'beta'`. A production build must not contain or request the picker chunk or the limit table; gated branches and strings may ship unreachable. Existing rows in `scripts/check-bundle-size.js` must pass on a production build (`tool: swatch` is 95 KB).
- Colors only from `--theme-*` variables; the hue and S/B gradients are the only fixed colors. Warning color: the existing state amber the tool uses for OFF GRID. Fonts only through the font variables; numbers use the `.number` class.
- Styles are inline or built in JS (the tool renders inside the layout shell's shadow root).
- Every new string exists in all six files under `apps/web-app/src/locales/` and passes `scripts/i18n-parity-gate.test.js`. No hardcoded UI strings (ESLint rule).
- Type-only imports use `import type`.
- H is a whole number 0 to 359; S and B are whole numbers 0 to 100. A typed or pasted hex is kept exactly until a slider, the ring or the square moves.
- Never block or alter a color because of the skin range. Hue is never limited. Eye, hair and highlights have no range.
- Full color share links are built on `https://beta.xivdyetools.app`; every other link stays on `https://xivdyetools.app`.
- No entry in `apps/web-app/CHANGELOG-laymans.md` or the root `CHANGELOG-laymans.md`. Technical `apps/web-app/CHANGELOG.md` only.
- Single test file: `pnpm --filter xivdyetools-web-app exec vitest run <file> --coverage.enabled=false`.
- Commit with `git commit --only -- <paths>`; never stash; never switch branches in a shared checkout.

## Review Focus

1. **Hex input that is not a color** (`#12`, `zzzzzz`, empty, 7+ digits, pasted with spaces): the field shows an invalid state, the selection and matches stay on the last valid color. Pinned in Task 2.
2. **A grey or black color** (S 0 or B 0, where hue is undefined): the hue slider keeps its last position instead of jumping to 0, and the hex round-trips. Pinned in Task 1 and Task 2.
3. **Clan or gender changes while a skin color is picked** (sidebar, or a `.chara` file loading and locking them): the dashed box and the range note update; the picked color and its matches do not change. Pinned in Task 4.
4. **A full color link opened where it cannot apply** (production build; or beta with `slot` not one of the four categories; or `hex` malformed): today's behavior exactly, no error, no switch shown on production. Pinned in Task 6.
5. **Leaving and returning** (chip change, tool change and back, `destroy()` during the lazy import): no picker left mounted, no selection on the wrong chip, no late mount into a destroyed tool. Pinned in Task 4.

---

### Task 1: Gate, color math and the skin limit table

**Files:**
- Modify: `apps/web-app/src/shared/constants.ts` (after `APP_NAME`)
- Create: `apps/web-app/src/shared/full-color/hsb.ts`
- Create: `apps/web-app/src/shared/full-color/skin-color-limits.ts`
- Test: `apps/web-app/src/shared/full-color/__tests__/hsb.test.ts`, `.../__tests__/skin-color-limits.test.ts`, `apps/web-app/src/shared/__tests__/constants.test.ts`

**Interfaces:**
- Produces:
  - `export const FULL_COLOR_MODE: boolean` (`APP_ENV === 'beta'`) in `constants.ts`.
  - `hsb.ts`: `interface Hsb { h: number; s: number; b: number }`; `hexToHsb(hex: string): Hsb` (whole numbers; `h` is 0 when S or B is 0); `hsbToHex(hsb: Hsb): string` (`#RRGGBB` uppercase); `parseHexInput(raw: string): string | null` (trims, optional `#`, 6 digits or 3-digit shorthand, returns `#RRGGBB` uppercase, else null); `hexToRgbText(hex: string): string` (`"123, 125, 189"`).
  - `skin-color-limits.ts`: `interface SkinLimits { sMin: number; sMax: number; bMin: number; bMax: number }`; `skinLimitsFor(subrace: SubRace, gender: Gender): SkinLimits`; `isInsideSkinLimits(hsb: Hsb, limits: SkinLimits): boolean` (rounds S and B, both ends inclusive, ignores H).

- [ ] **Step 1: Write the failing tests**

```ts
// hsb.test.ts
expect(hexToHsb('#7B7DBD')).toEqual({ h: 238, s: 35, b: 74 });
expect(hsbToHex({ h: 238, s: 35, b: 74 })).toBe('#7B7DBD');
expect(hsbToHex({ h: 0, s: 100, b: 100 })).toBe('#FF0000');
expect(hsbToHex({ h: 31, s: 100, b: 100 })).toBe('#FF8400');
expect(hexToHsb('#808080')).toEqual({ h: 0, s: 0, b: 50 });
expect(hexToHsb('#000000')).toEqual({ h: 0, s: 0, b: 0 });
expect(parseHexInput(' 7b7dbd ')).toBe('#7B7DBD');
expect(parseHexInput('#abc')).toBe('#AABBCC');
for (const bad of ['', '#12', 'zzzzzz', '#7b7dbd0', '7b 7dbd']) expect(parseHexInput(bad)).toBeNull();
expect(hexToRgbText('#7B7DBD')).toBe('123, 125, 189');

// skin-color-limits.test.ts — numbers from section 3 of
// docs/research/2026-12-04-evercold-color-picker/2026-12-07-benchmark-findings.md
expect(skinLimitsFor('Duskwight', 'Female')).toEqual({ sMin: 1, sMax: 63, bMin: 15, bMax: 97 });
expect(skinLimitsFor('Highlander', 'Male')).toEqual({ sMin: 5, sMax: 57, bMin: 15, bMax: 84 });
expect(skinLimitsFor('Xaela', 'Male')).toEqual({ sMin: 1, sMax: 72, bMin: 15, bMax: 89 });
expect(skinLimitsFor('TheLost', 'Female')).toEqual({ sMin: 0, sMax: 83, bMin: 9, bMax: 100 });
// every SubRace × Gender returns a record with sMin <= sMax and bMin <= bMax (32 cases)
const L = skinLimitsFor('Midlander', 'Male'); // 5, 57, 15, 90
expect(isInsideSkinLimits({ h: 200, s: 57, b: 90 }, L)).toBe(true);
expect(isInsideSkinLimits({ h: 200, s: 58, b: 90 }, L)).toBe(false);
expect(isInsideSkinLimits({ h: 200, s: 30, b: 14 }, L)).toBe(false);

// constants.test.ts: FULL_COLOR_MODE is false when __APP_ENV__ is undefined,
// true when the module is re-imported with globalThis.__APP_ENV__ = 'beta'
// (follow the file's existing APP_ENV cases).
```

Use the `SubRace` spellings from `@xivdyetools/types` (`RACE_SUBRACES`); adjust the four names above to them if they differ.

- [ ] **Step 2: Run them and confirm they fail** (modules not found).

- [ ] **Step 3: Implement.** `hsb.ts` wraps `ColorService.hexToRgb` / `rgbToHsv` / `hsvToRgb` from `@xivdyetools/core` with rounding. `skin-color-limits.ts`: copy both tables of section 3 verbatim (S-Min, S-Max, B-Min per race; B-Max per clan and gender, 16 clans × 2), with a header comment naming the source file, "benchmark executable built 2026-11-25, pre-release, re-check against retail".

- [ ] **Step 4: Run the three test files; all pass.**

- [ ] **Step 5: Commit** `feat(web-app): full color gate, HSB math and the benchmark's skin limit table`.

---

### Task 2: The picker component

**Files:**
- Create: `apps/web-app/src/components/full-color-picker.ts`
- Modify: all six `apps/web-app/src/locales/*.json` (new `fullColor.*` keys below)
- Test: `apps/web-app/src/components/__tests__/full-color-picker.test.ts`

**Interfaces:**
- Consumes: Task 1's `Hsb`, `hexToHsb`, `hsbToHex`, `parseHexInput`, `hexToRgbText`, `SkinLimits`, `isInsideSkinLimits`.
- Produces:

```ts
export interface FullColorPickerOptions {
  title: string;                 // already localized, e.g. "Skin Color"
  previousHex: string;           // PREVIOUS; fixed for the picker's life
  initialHex: string;            // CURRENT at mount
  limits?: SkinLimits | null;    // dashed box + inside/outside state
  onCommit: (hex: string) => void; // pointer up, slider change, valid hex, paste
  onFocus?: () => void;          // any interaction; the panel uses it for "active"
}
export class FullColorPicker {
  constructor(container: HTMLElement, options: FullColorPickerOptions);
  getHex(): string;
  setHex(hex: string): void;               // no onCommit
  setLimits(limits: SkinLimits | null): void;
  setActive(active: boolean): void;        // ring outline in --theme-primary
  isOutsideLimits(): boolean;
  destroy(): void;
}
```

- DOM contract (tests and e2e rely on it): root `[data-full-color-picker]`; `[data-fc="ring"]`, `[data-fc="square"]`, `input[type=range][data-fc="h"|"s"|"b"]`, `input[data-fc="hex"]`, `button[data-fc="copy"]`, `button[data-fc="paste"]`, `[data-fc="previous"]`, `[data-fc="current"]`, `[data-fc="limit-box"]` (present only with limits).
- Locale keys (English): `fullColor.modePalette` "Palette", `fullColor.modeFull` "Full color", `fullColor.modeLabel` "Color selection mode", `fullColor.hue` "Hue", `fullColor.saturation` "Saturation", `fullColor.brightness` "Brightness", `fullColor.hexLabel` "Hex code", `fullColor.copy` "Copy hex code", `fullColor.paste` "Paste hex code", `fullColor.previous` "PREVIOUS", `fullColor.current` "CURRENT", `fullColor.rgb` "RGB {rgb}", `fullColor.hexInvalid` "Enter a six-digit hex code", `fullColor.outsideRange` "Outside the creator's range for {clan} {gender}", `fullColor.rangeSource` "Range read from the Evercold benchmark; it may change at release", `fullColor.tag` "Full color", `fullColor.selSentence` "{hex} · H {h} S {s} B {b} · RGB {rgb}", `fullColor.reverseHead` "Enter this in the creator", `fullColor.reverseSet` "Set the picker to this color", `fullColor.reverseInside` "Inside the creator's range for {clan} {gender}". Later tasks use these; add them all here so the parity gate passes once.

Layout follows mockup 1 (`.superpowers/brainstorm/*/content/picker-style.html`, card 1): title, ring around square, three slider rows each with a PREVIOUS tick and a readout, `#` field with two buttons, PREVIOUS/CURRENT chips with RGB. Width 300 px, shrinking to the container.

- [ ] **Step 1: Write the failing tests** (mount into a `div`, default `previousHex: '#BD957B'`, `initialHex: '#BD957B'`):

```ts
it('shows CURRENT equal to initialHex and never changes PREVIOUS')      // after setting s slider, [data-fc=previous] still #BD957B
it('commits a whole-number color when a slider changes')                 // set h=238,s=35,b=74 -> onCommit last called with '#7B7DBD'; hex field shows 7B7DBD
it('keeps a typed hex exactly until a slider moves')                     // type 'E4DFD0' + Enter -> getHex() '#E4DFD0', onCommit('#E4DFD0'); then change b slider by 1 and back -> getHex() !== '#E4DFD0' only if the whole-number color differs (assert it equals hsbToHex(hexToHsb('#E4DFD0')))
it('rejects a bad hex without committing')                               // for '', '#12', 'zzzzzz', '7b 7dbd': aria-invalid="true" on the field, onCommit not called, getHex() unchanged
it('accepts 3-digit shorthand')                                          // 'abc' -> '#AABBCC'
it('keeps the hue slider where it was for a grey')                       // h=120, then s=0 -> h slider value still '120'; setHex('#808080') on a picker at h=120 keeps '120'
it('draws the limit box only with limits and reports outside')           // limits {5,57,15,90}: box style left/width = 5%/52%, bottom from 15%, height 75%; s=58 -> isOutsideLimits() true; setLimits(null) removes the box
it('steps with arrow keys on the square and the ring')                   // ArrowRight on square: s +1; ArrowUp: b +1; ArrowRight on ring: h +1, wrapping 359 -> 0; each commits
it('names every control')                                                // sliders, ring, square, hex, copy, paste have aria-label from the fullColor.* keys; ring/square have role="slider" and aria-valuetext
it('setHex does not call onCommit; destroy empties the container')
```

- [ ] **Step 2: Run and confirm failure.**

- [ ] **Step 3: Implement `FullColorPicker`.** Internal state is `{ hsb: Hsb; exactHex: string | null }`: `exactHex` is set by hex entry/paste/`setHex` and cleared by any ring, square or slider change; `getHex()` returns `exactHex ?? hsbToHex(hsb)`. Hue is held separately so S 0 or B 0 does not reset it. Pointer drags use pointer capture and call `onCommit` on `pointerup` only; `input` events on range sliders update the view, `change` commits. Paste reads `navigator.clipboard.readText()` and treats a rejection as "nothing pasted". Copy writes the hex without `#`.

- [ ] **Step 4: Run the picker test file and `pnpm --filter xivdyetools-web-app exec vitest run scripts/i18n-parity-gate.test.js --coverage.enabled=false`; both pass.** Translate the new keys into ja, de, fr, ko, zh (game-client wording for Hue/Saturation/Brightness where the glossary `docs/reference/ffxiv-terminology.md` has it; otherwise standard UI terms).

- [ ] **Step 5: Commit** `feat(web-app): full color picker component`.

---

### Task 3: The lazy full color panel

**Files:**
- Create: `apps/web-app/src/components/swatch-full-color.ts`
- Test: `apps/web-app/src/components/__tests__/swatch-full-color.test.ts`

**Interfaces:**
- Consumes: `FullColorPicker`; `skinLimitsFor`, `isInsideSkinLimits`; `hexToHsb`.
- Produces:

```ts
export type FullColorCategory = 'skinColors' | 'eyeColors' | 'hairColors' | 'highlightColors';
export interface FullColorPanelOptions {
  category: FullColorCategory;            // the active chip
  previous: Partial<Record<FullColorCategory, string>>; // PREVIOUS hex per picker shown
  subrace: SubRace;
  gender: Gender;
  onSelect: (category: FullColorCategory, hex: string) => void;
}
export interface FullColorPanel {
  setWho(subrace: SubRace, gender: Gender): void;   // updates skin box + note only
  setColor(category: FullColorCategory, hex: string): void; // no onSelect
  getActive(): { category: FullColorCategory; hex: string };
  describeForReverse(hex: string): { hex: string; insideSkinRange: boolean | null };
  destroy(): void;
}
export function mountFullColorPanel(container: HTMLElement, options: FullColorPanelOptions): FullColorPanel;
```

- Pickers shown: `hairColors` → Hair and Highlights side by side (flex-wrap, so they stack when narrow), Hair active first; every other category → one picker. Titles from the existing `swatch.palSkin` / `palEye` / `palHair` / `palHighlight` keys.
- Range note: only for `skinColors`, under the picker, `role="status"`, amber, text `fullColor.outsideRange` with the localized clan and gender names the sidebar uses, followed by the muted `fullColor.rangeSource` line. Hidden when inside.
- On mount it calls `onSelect(activeCategory, previousHex)` once (the design's "CURRENT starts as PREVIOUS and is the live selection").

- [ ] **Step 1: Write the failing tests**

```ts
it('mounts one picker for skin, eye and highlights, two for hair')
it('selects PREVIOUS at mount')                         // onSelect called once with (category, previous[category])
it('makes the last touched hair picker active')         // interact with Highlights -> getActive().category === 'highlightColors', its picker has the active outline, onSelect('highlightColors', hex)
it('shows the range note only for a skin color outside the box') // Midlander Male, commit S 58 -> note visible with clan+gender text; commit S 30 -> hidden; eye category never renders a note or a limit box
it('setWho moves the box and the note without re-selecting')     // onSelect not called again; picker hex unchanged; note toggles for a color inside one sheet's box and outside the other's (S 40, B 92: inside Midlander Female 93, outside Midlander Male 90)
it('describeForReverse reports range only for skin')    // skin: boolean; eye: null
it('destroy removes every picker')
```

- [ ] **Step 2: Run and confirm failure.**
- [ ] **Step 3: Implement `mountFullColorPanel`.**
- [ ] **Step 4: Run the file; all pass.**
- [ ] **Step 5: Commit** `feat(web-app): full color panel for the Swatch Matcher`.

---

### Task 4: The switch and the picker selection in `swatch-tool.ts`

**Files:**
- Modify: `apps/web-app/src/components/swatch-tool.ts` (`SwatchSelectionContext`, `renderRightPanel`, `updateColorGrid`, `setConfig`, `clearForwardSelection`, `findMatchingDyes`, `pickCharaSlot`, `onCharaSession`, `destroy`)
- Test: `apps/web-app/src/components/__tests__/swatch-tool.full-color.test.ts` (new file; mock `@shared/constants` to set `FULL_COLOR_MODE`, as `telemetry-service.test.ts` mocks `APP_ENV`)

**Interfaces:**
- Consumes: `FULL_COLOR_MODE`; `mountFullColorPanel`, `FullColorPanel`, `FullColorCategory` via `await import('./swatch-full-color')` only.
- Produces (private members later tasks use):
  - `SwatchSelectionContext.source: 'slot' | 'grid' | 'picker'`; for `'picker'`: `hex: string` and `category: FullColorCategory`.
  - `private fullColorMode: Partial<Record<FullColorCategory, boolean>>` (memory only).
  - `private fullColorPanel: FullColorPanel | null`.
  - `private isFullColorActive(): boolean` (gate on, category is one of the four, mode on).
  - `private pickedHex(): string | null` (the picker context's hex, else null).
  - `private selectPickedColor(category: FullColorCategory, hex: string): void`.
  - DOM: the switch is `[data-swatch-mode]` with two buttons `[data-mode="palette"]`, `[data-mode="full"]` (`role="radiogroup"`, labelled `fullColor.modeLabel`), placed in `gridHeader` beside `gridTitleEl`; the panel mounts in `[data-full-color-host]`, inserted before `colorGridContainer`.

Behavior to implement:
- `updateColorGrid()`: render the switch only when `FULL_COLOR_MODE` and the category is one of the four. When `isFullColorActive()`: hide `colorGridContainer` and the Evercold notice, show the host, title shows the palette name without a count, and mount the panel if none is mounted for this category. Otherwise destroy the panel and show the grid as today.
- PREVIOUS for the panel: the current `selectedColor.hex`, or a slot context's hex, when it belongs to that category; else the first color of that category's loaded palette. For hair, Highlights' PREVIOUS is the first highlight color unless a highlights selection exists.
- `selectPickedColor`: sets `selectionContext = { source: 'picker', hex, category }`, `selectedColor = null`, then runs the forward match, `updateSelectionCard()`, `updateEmptyState()`, `updateShareButton()`.
- `findMatchingDyes()`: when `selectedColor` is null and `pickedHex()` is set, match a synthetic `CharacterColor` (`{ index: -1, hex, rgb }`) through the same `findClosestDyes` call, filters and price fetch. `index: -1` must never reach the grid, share or card code.
- Switching to Palette: destroy the panel, clear the picker selection (`clearForwardSelection` also clears a `'picker'` context), restore nothing.
- A chip change (`setConfig` with a new `colorSheet`) clears a picker selection like a cell selection and destroys the panel; the new chip opens in its own remembered mode.
- `pickCharaSlot`: if the slot's palette is a full color category whose mode is on, set that mode off first, then proceed as today.
- Clan or gender change (`setConfig`, `onCharaSession`): call `fullColorPanel.setWho(...)`; do not re-run selection.
- The lazy import: guard with a mount token so a resolve after `destroy()` or after a chip/mode change mounts nothing. `destroy()` destroys the panel.

- [ ] **Step 1: Write the failing tests** (reuse the fixture helpers of `swatch-tool.test.ts`):

```ts
describe('gate off (production)', () => {
  it('renders no mode switch on any chip')
  it('never imports the full color module')            // vi.mock('./swatch-full-color') factory throws if loaded
})
describe('gate on', () => {
  it('shows the switch on skin, eye, hair and highlights only')   // not on tattoo, lip, face paint
  it('Full color hides the grid and the Evercold notice and mounts the panel')
  it('selects PREVIOUS at once: matches, card and Share are live') // matchedDyes.length === maxResults; share button enabled
  it('uses the selected cell as PREVIOUS')              // select a cell, switch -> panel opened with that hex
  it('a picked color re-runs the match with the same method, limit and filters')
  it('Palette clears the picker selection and restores no cell')
  it('a chip change clears the picker selection and remembers each chip mode')
  it('a slot pick on a full color chip returns that chip to Palette')
  it('a clan or gender change calls setWho and keeps the selection') // also when CharaSessionService locks them
  it('does not mount after destroy() during the import')            // resolve the import late; host stays empty
  it('never passes index -1 to the grid highlight or the excerpt')
})
```

- [ ] **Step 2: Run and confirm failure.**
- [ ] **Step 3: Implement.** Reword the `TODO(evercold-picker)` comments at the category type, the Evercold list, the grid builder and the cell selection to say what remains after this change (palettes for the new steps, `.chara` picked colors, release gating).
- [ ] **Step 4: Run `swatch-tool.full-color.test.ts`, `swatch-tool.test.ts` and `swatch-tool.config.test.ts`; all pass.**
- [ ] **Step 5: Commit** `feat(web-app): Palette / Full color switch and picker selection (beta)`.

---

### Task 5: Selection card, empty state and reverse matching in full color

**Files:**
- Modify: `apps/web-app/src/components/swatch-tool.ts` (`updateSelectionCard`, `updateEmptyState`, `performReverseMatch`, `updateReverseResults`, `updateReverseHighlights`)
- Test: `apps/web-app/src/components/__tests__/swatch-tool.full-color.test.ts`

**Interfaces:**
- Consumes: Task 4's context and `fullColorPanel` (`describeForReverse`, `setColor`, `getActive`), locale keys from Task 2.
- Produces: reverse section DOM in full color: `[data-fc-reverse]` containing the dye's hex, `button[data-fc-reverse="copy"]`, `button[data-fc-reverse="set"]`.

Behavior:
- Card for a picker source: tag `fullColor.tag`, palette name, sentence `fullColor.selSentence` (hex uppercase with `#`, whole-number H S B, RGB), best dye as today via `closestDyeTo(hex)`. No `R·C` address, no IN THE CREATOR excerpt (`buildSelectionExcerpt` not called). For skin outside the range, the `fullColor.outsideRange` line in amber.
- Empty state hidden while a picker selection exists.
- Reverse matching while `isFullColorActive()`: no ranking, no grid highlights. The section shows `fullColor.reverseHead`, the dye's hex, Copy, and `fullColor.reverseSet`, which calls `fullColorPanel.setColor(active, dyeHex)` then `selectPickedColor(active, dyeHex)`. For skin it adds `fullColor.reverseInside` or `fullColor.outsideRange`.

- [ ] **Step 1: Write the failing tests**

```ts
it('the card shows the Full color tag, hex, H S B and RGB, and no address or excerpt')
it('the card repeats the range note for a skin color outside the box, not for eye')
it('the empty state is hidden for a picker selection')
it('picking a dye in full color shows its hex and no ranked swatches')
it('"Set the picker to this color" selects the dye hex and matches it')   // top match distance 0
it('reverse text says inside/outside for skin only')
```

- [ ] **Step 2: Run and confirm failure.**
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run the full color test file and `swatch-tool.test.ts`; all pass.**
- [ ] **Step 5: Commit** `feat(web-app): selection card and reverse matching for a picked color (beta)`.

---

### Task 6: Sharing a picked color

**Files:**
- Modify: `apps/web-app/src/services/share-service.ts` (`generateUrl`, `SwatchShareParams` comment, `validateShareParams` swatch case)
- Modify: `apps/web-app/src/components/swatch-tool.ts` (`getShareParams`, `updateShareButton`, `loadFromShareUrl`)
- Modify: `apps/web-app/src/components/v4/share-button.ts` only if it calls `generateUrl` without a way to pass the origin
- Test: `apps/web-app/src/services/__tests__/share-service.test.ts`, `apps/web-app/src/components/__tests__/swatch-tool.full-color.test.ts`

**Interfaces:**
- Produces: `ShareService.generateUrl(shareData: ShareParams, options?: { origin?: 'production' | 'beta' }): ShareResult`. `'beta'` builds on `https://beta.xivdyetools.app`; default unchanged. The swatch tool passes `'beta'` exactly when the selection source is `'picker'`.
- Share params for a picker selection: `{ slot: category, hex: 'RRGGBB' (no #, uppercase), algo, limit }` plus `race` and `gender` when `category === 'skinColors'` only. No `i`.

`loadFromShareUrl`: when `FULL_COLOR_MODE`, `i` is absent, `slot` is one of the four categories and `ShareService.parseSharedHex(hex)` is non-null → set that category, its mode on, mount the panel with that hex as CURRENT (PREVIOUS is the first palette color) and select it. Every other combination runs today's code unchanged.

- [ ] **Step 1: Write the failing tests**

```ts
// share-service.test.ts
it('builds on beta.xivdyetools.app only when asked')   // origin 'beta' -> url starts https://beta.xivdyetools.app/swatch/ ; default -> https://xivdyetools.app/swatch/
it('validates a swatch link with slot + hex and no i')

// swatch-tool.full-color.test.ts
it('shares slot + hex (+ race and gender for skin only), never i')
it('asks ShareService for the beta origin for a picker selection and not for a cell')
it('reopens a slot + hex link in full color with that color selected')
it('gate off: the same link takes the legacy path and renders no switch')        // Review Focus 4
it('gate on: slot=tattooColors + hex, and a malformed hex, take the legacy path')
it('a link with i keeps selecting the cell even when hex is also present')
```

- [ ] **Step 2: Run and confirm failure.**
- [ ] **Step 3: Implement.** Reword the `TODO(evercold-picker)` comments in `share-service.ts` and at `getShareParams`.
- [ ] **Step 4: Run both test files plus `swatch-tool.config.test.ts`; all pass.**
- [ ] **Step 5: Commit** `feat(web-app): share and reopen a picked color on beta`.

---

### Task 7: Build proof, end-to-end check, docs and release

**Files:**
- Modify: `apps/web-app/scripts/check-bundle-size.js` (new row `{ label: 'swatch: full color (beta only)', pattern: /^swatch-full-color-/, limit: 25 * KB }`)
- Create: `apps/web-app/scripts/check-full-color-absent.js` and its `scripts/check-full-color-absent.test.js`
- Modify: `.github/workflows/deploy-web-app.yml` (run the absence check after the production build) and `apps/web-app/package.json` (`"check-full-color-absent"` script; version)
- Create: `apps/web-app/e2e/swatch-full-color.spec.ts`
- Modify: `apps/web-app/CHANGELOG.md`, `README.md` (root version table), `docs/versions.md`, `docs/projects/web-app/tools.md` (Swatch Matcher section: a "Full color mode (beta only)" paragraph covering the switch, the picker, the range note, the share form and the gate), `docs/research/2026-12-04-evercold-color-picker/README.md` (Status line only), `apps/web-app/CLAUDE.md` (components list: the two new files; Build notes: the gate and the absence check)

**Interfaces:**
- Produces: `node scripts/check-full-color-absent.js [distDir]` exits 1 if any file in `dist/assets` matches `/^swatch-full-color-/` or contains the string `data-full-color-picker`; exits 0 otherwise. On a beta build (`dist/` title carries `[BETA]`, as `check-beta-build.js` detects) it exits 0 without checking.

- [ ] **Step 1: Write the failing script test** (temp dirs: clean dist passes; a `swatch-full-color-abc.js` file fails; a chunk containing `data-full-color-picker` fails; a beta dist with the chunk passes).
- [ ] **Step 2: Run `pnpm --filter xivdyetools-web-app exec vitest run scripts/check-full-color-absent.test.js --coverage.enabled=false`; it fails.**
- [ ] **Step 3: Implement the script; the test passes.**
- [ ] **Step 4: Prove both builds.**

Run: `pnpm --filter xivdyetools-web-app run build:check && pnpm --filter xivdyetools-web-app run check-full-color-absent`
Expected: budgets pass, `tool: swatch` under 95 KB, absence check passes. If the picker chunk is present, the bundler did not fold `FULL_COLOR_MODE`: change the import site in `swatch-tool.ts` to branch on `typeof __APP_ENV__ !== 'undefined' && __APP_ENV__ === 'beta'` directly and rebuild.

Run: `VITE_APP_ENV=beta pnpm --filter xivdyetools-web-app run build:check && node apps/web-app/scripts/check-beta-build.js`
Expected: pass, with a `swatch-full-color-*` chunk under 25 KB. If the one-locale payload row fails by the size of that chunk, raise that row by the measured amount and say so in the changelog.

- [ ] **Step 5: Write `e2e/swatch-full-color.spec.ts`** and run it against a beta dev server (check port 5173 is free first; `VITE_APP_ENV=beta` on the server, `--project=chromium --reporter=list`):

```ts
test('Skin: switch to Full color, type a hex, see matches and the range note')  // type 393DCC with Midlander Male -> result cards visible, note visible
test('Hair shows two pickers and the last touched one is selected')
test('keyboard only: tab to the square, arrows change S and B, results update')
test('Share link reopens the picked color')                                     // copy link -> origin beta.xivdyetools.app, has slot + hex, no i; visiting its path+query on the dev server restores the picker
test('light and dark themes: no hardcoded panel colors')                        // computed background of the picker root equals the theme card background in both
```

Also run the existing `e2e/swatch-narrow-pane.spec.ts` and `swatch-chara-session.spec.ts` against a default (production-flag) dev server: unchanged and green.

- [ ] **Step 6: Version and notes.** Before choosing the number, list open PRs (`gh pr list`) and check none claims the next web-app minor; then bump `apps/web-app/package.json` to the next free minor, add the `CHANGELOG.md` entry (what is gated, the new files, the bundle rows), and update the two version tables. No laymans entries.
- [ ] **Step 7: Run the gate.**

Run: `pnpm turbo run build type-check lint test --filter=...xivdyetools-web-app && pnpm test:scripts && pnpm dead-code:check && pnpm docs:check-versions && pnpm docs:check-links`
Expected: all green.

- [ ] **Step 8: Commit** `chore(web-app): prove full color stays out of production; docs and release notes`, then open the PR against `main` titled "Web: full color mode for the Swatch Matcher (beta only)". Do not merge.
