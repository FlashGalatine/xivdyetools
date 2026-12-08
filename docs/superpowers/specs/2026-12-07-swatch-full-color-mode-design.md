# Swatch full color mode (beta): design

**Date:** 2026-12-07
**Status:** The web part is built, beta only (web app 5.19.0, [plan](../plans/2026-12-07-swatch-full-color-mode-web.md)); it is off in production. The Discord part is not built.
**Research:** [Evercold free color picker](../../research/2026-12-04-evercold-color-picker/README.md) and its [benchmark record of 2026-12-07](../../research/2026-12-04-evercold-color-picker/2026-12-07-benchmark-findings.md), which wins where the two disagree.

## Intent

Evercold (patch 8.0, 2027-02-23) adds a full color mode to the character creator for skin, eye and hair color, beside the palettes. A player picks any color with a hue ring, a saturation/brightness square, H S B sliders and a hex field. The Swatch Matcher and the Discord `/swatch` command only know palette cells and `.chara` files today.

This work lets a player pick or type any color and see the closest dyes, in the same form the creator offers it. It ships to the beta web app (`beta.xivdyetools.app`) and the beta Discord bot only, and stays there until Evercold releases. The benchmark is out now, so players planning a character can already use it.

## Goals

- Web: on the Skin, Eye, Hair and Highlights chips of the Swatch Matcher, a Palette / Full color switch. Full color shows a picker laid out like the creator's and drawn in the app's own theme.
- Web: a picked color is a real selection: dye matches, selection card, Share.
- Web: for skin, show the creator's allowed saturation and brightness range for the chosen clan and gender, and mark a color outside it. Never block a color.
- Discord: `/swatch color:<hex>` on the beta bot answers with the nearest dyes, with no file.
- Production builds and the production bot behave exactly as today.

## Non-goals

- Reading a picked color from a `.chara` file. No producer writes one yet; that follows XIVCharaKit.
- The new or changed palettes (Lips 200, Face Paint 192, Eyebrow 240, the strong colors) and the palette generator's guard.
- OG worker wording for a picked color. A `slot` plus `hex` link already draws a card for that color.
- Replacing the Evercold notice or its strings.
- Limits on the bot. It matches any typed color and says nothing about ranges.
- Publishing the limit table in `@xivdyetools/core`.

## Anti-goals

- Any full color code path reachable in a production web build or on the production bot.
- A production build that requests or contains the picker chunk or the limit table. Gated branches inside `swatch-tool.ts` and the new locale strings do ship in production, unreachable; that cost is accepted, and the existing bundle budgets must still pass.
- Refusing or silently changing a color the player typed.
- Presenting the benchmark's limits as final. They come from a pre-release executable.

## Constraints

- Colors come from `--theme-*` variables and fonts from the font contract; the only fixed colors are the hue and S/B gradients themselves. State amber is the existing warning color.
- All new UI strings exist in six locales and pass the locale gates (`scripts/i18n-parity-gate.test.js` for the web app, `locale-quality.test.ts` for bot-logic).
- Tools mount inside the layout shell's shadow root, so styles are inline or shadow-side, as the tool does today.
- `register-commands` is a bulk PUT. The beta workflow registers guild-scoped; production registers global. The production schema must not change.
- The bundle budgets in `check-bundle-size.js` hold for a production build. A beta build may exceed the one-locale payload row only by the picker chunk; see Left to the builder.
- Version bumps and both changelogs follow `docs/developer-guides/contributing.md`. Each PR is a production deploy on merge even though the feature is dark there.

## Approaches

Three ways to place the picker in the web app were considered.

- **A. A Palette / Full color switch on the grid panel (chosen).** The switch sits above the grid on the chips that have full color, as in the creator. Full color swaps the grid for the picker. It costs a new component and a third selection source through the card, share and empty state. It is where the game puts it, gives the skin range a natural home, and matches the per-step model that share links and `.chara` slots will need later.
- **B. Grow the drawer's Custom Color section.** Less new UI, but the drawer is shared by every tool, is not where the game puts the picker, and has no place for the skin range.
- **C. A separate Full color chip in the palette rail.** Simpler state, but it breaks the "each step has its own switch" model.

The maintainer chose A by asking for the in-game look, then chose styling 1 of three mockups: the game's arrangement in the app's theme (not game-like navy and cyan, and not a ring-less compact form).

The rest had one sensible way and is recorded under Decisions as the author's calls.

## Decisions

### Decided by the maintainer

1. Discord gets a typed `color:` option on `/swatch`.
2. Skin limits: show, don't block.
3. The picker mimics the in-game layout, in the app's theme (mockup 1).
4. Beta only until Evercold releases.
5. A full color share link is built on `https://beta.xivdyetools.app` so it reopens the picker. Every other share link stays on `https://xivdyetools.app` as today.
6. No player-facing notes until the feature is on in production: technical `CHANGELOG.md` entries in each unit, and nothing in the web app's, the bot's or the root `CHANGELOG-laymans.md`.

### The author's calls (correct any of these)

**Gating**

- Web: `FULL_COLOR_MODE = APP_ENV === 'beta'` in `apps/web-app/src/shared/constants.ts`, the first feature to branch on `APP_ENV`. Every entry point checks it; the picker component and the limit table are behind a dynamic `import()` inside that check. The builder must confirm on a production `dist/` that the picker chunk is absent, and if the bundler does not fold the exported constant, branch on the `__APP_ENV__` define directly at the import site. Local use: `VITE_APP_ENV=beta` on the dev server. Tests mock the constants module, as `telemetry-service.test.ts` does.
- Bot: the handler accepts `color:` only when `env.ENVIRONMENT !== 'production'`; on production a `color:` value is ignored and the missing-file reply is given as today. `scripts/register-commands.ts` reads a new `SWATCH_FULL_COLOR=1` variable; when set it adds the `color:` option and makes `file:` optional. Only `deploy-discord-worker-beta.yml` sets it.

**Web: the switch and the picker**

- The switch shows on `skinColors`, `eyeColors`, `hairColors` and `highlightColors`. The mode is remembered per chip for the visit (memory only, not in `SwatchConfig`).
- New component `apps/web-app/src/components/full-color-picker.ts`, a plain `BaseComponent`-style element in the tool's own chunk family, lazy loaded. Parts, top to bottom: title; hue ring around the S/B square; H, S, B sliders with a PREVIOUS mark and a whole-number readout; `#` field with copy and paste buttons; PREVIOUS and CURRENT chips with RGB; for skin, the range note.
- Sliders move in whole numbers of H (0 to 359), S and B (0 to 100), as the benchmark's do. A typed or pasted hex is kept exactly as entered until a slider or the square moves, as the benchmark's skin picker does.
- PREVIOUS is the color the player had when they switched to full color: the selected palette cell or `.chara` slot color. With none, the chip's first palette color. PREVIOUS does not change while the picker is open.
- Switching a chip to Full color starts with CURRENT equal to PREVIOUS and makes it the live picker selection at once: matches, card and Share show without a further click. The cell or slot selection it came from is replaced by it. Switching back to Palette clears the picker selection and restores nothing.
- Keyboard: ring, square and sliders are focusable with arrow-key steps, and each has an accessible name and value text. The hex field accepts 6 digits with or without `#`, and 3-digit shorthand (`#abc` is `#aabbcc`); the bot accepts the same.
- Hair chip: two pickers side by side, Hair and Highlights, like the Fur Color screen; the one last touched is the active selection and is ringed. They stack when the panel is narrower than two pickers. The Highlights chip shows the Highlights picker alone. **This is the call most worth a second look:** the tool has one selection at a time, so "side by side" means one active picker, not two matches at once.
- Below the tool's narrow-pane width the ring layout stays; only the stacking changes.

**Web: a picked color as a selection**

- `SwatchSelectionContext.source` gains `'picker'`, carrying `hex` and the category. `selectedColor` stays null for it. This is a new forward-match path, not an extension of the slot path: today a slot pick runs only the reverse match through `applyCustomColor`, and the forward match takes a `CharacterColor`. The builder adds a hex-based forward match (same method, limit and filters as a cell's) and makes `updateSelectionCard`, `updateEmptyState` and `updateShareButton` handle the picker source.
- Selection card: tag "Full color", the hex, H S B and RGB; no `R·C` address and no IN THE CREATOR excerpt. For skin outside the range it repeats the range note.
- Matching runs on every committed change (pointer up, slider change, valid hex), not on every pointer move.
- A chip or mode change clears a picker selection the same way it clears a cell selection.
- Reverse matching (pick a dye, find swatches) in full color mode: no ranked list. The section shows the dye's hex with a copy button and a "Set the picker to this color" action. For skin it says whether that color is inside the range.
- THIS CHARACTER slot picks and pins are unchanged. Picking a slot while in full color mode switches that chip back to Palette.

**Web: sharing**

- A picker selection shares `slot=<category>&hex=<RRGGBB>` plus `algo` and `limit`, and `race`/`gender` for skin only (they give the range). No `i`.
- On beta, `loadFromShareUrl` with a `hex`, no `i` and a full color category opens that chip in full color with the hex set. Any other case keeps today's behavior. On production the link falls through to today's legacy path (select the cell with exactly that color, else nothing).
- `ShareService` builds every link on `https://xivdyetools.app`; a picker selection is the one exception (decision 5), so the origin becomes a parameter of the link builder for that case only.

**Web: skin limits**

- New file `apps/web-app/src/shared/skin-color-limits.ts`: the table from section 3 of the benchmark record (S-Min, S-Max and B-Min per race; B-Max per clan and gender), with a header naming the source, its date and that it is pre-release. One function: `skinLimitsFor(subrace, gender)` returning the four numbers. One function: `isInsideSkinLimits(hsb, limits)` that rounds S and B to whole numbers first, as the executable's check does.
- The range is drawn as a dashed box on the S/B square. Outside it, an amber line under the picker: "Outside the creator's range for {clan} {gender}". Hue is never limited. Eye, hair and highlights have no range.
- Clan and gender come from the tool's existing fields, including the `.chara` lock. The sidebar's CLAN & GENDER group already shows for hair and skin; no change.

**Bot**

- `packages/bot-logic/src/commands/swatch.ts`: `SwatchInput` gains `color?: string`. When it is set and no file is given, `executeSwatch` validates it with `isValidHex` (shorthand allowed) and `normalizeHex` from `input-resolution.ts`, and returns a new `INVALID_COLOR` error otherwise. It does not use `resolveColorInput`, which reads a short digit string as a dye id and accepts dye and CSS names. It then builds the same nearest-dye sheet the `slot:` route builds (`generateNearestSheet`, five rows, ΔE2000), with the typed hex as the target and a localized "Full color" target label. `order:` and `slot:` are ignored on this path. A file and a color together: the file wins and the embed says the color was ignored.
- The top-5 ranking the `slot:` route does inline is extracted into one private helper both paths call.
- `apps/discord-worker/src/handlers/commands/swatch.ts`: read `color` before `checkCharaAttachment`; with a color, no file and the gate open, defer and run the color path (no download). `INVALID_COLOR` records no outcome mark, so it stays `ok` like `NO_LIVE_SLOTS` and `SLOT_MISSING`.
- Schema: the `color` option's name and description are localized in six languages. The embed links to `https://beta.xivdyetools.app/swatch?slot=skinColors&hex=…` is **not** added: the bot does not know which step the color is for, so the link carries no step or color. Ruled 2026-12-08 after the first beta guild try: it is the plain beta address, `https://beta.xivdyetools.app/swatch`, since the production Swatch Matcher has no full color mode.
- bot-logic gets a minor version bump (new optional input, new error code). The apps resolve it through `workspace:*`; the npm publish is ordinary release hygiene, not a blocker.

**Shape of the work**

- Two PRs: web first (web-app only, one deploy), then bot (bot-logic plus discord-worker; a change under `packages/bot-logic/**` deploys production discord-worker and production moderation-worker on merge). Each bumps its unit's version and its technical changelog (decision 6).
- Docs in the same PRs: the tool's section in `docs/projects/web-app/tools.md` and the `/swatch` rows in `docs/projects/discord-worker/commands.md`, each marked beta only; the research README's Status line. The user guides wait for release.
- The nine `TODO(evercold-picker)` markers stay; the ones this work resolves are reworded to say what remains.

## What turning it on for production looks like

Flip `FULL_COLOR_MODE` to true (or remove it), set `SWATCH_FULL_COLOR` in the production deploy workflow, re-check the limit table against the retail executable, and do the non-goals above that the release needs (notice text, user guides, OG wording). That is a later change with its own design.

## Left to the builder

- The exact geometry of the ring and square, hit-testing, and pointer capture; the mockup at `.superpowers/brainstorm/` (styling 1) is the reference for arrangement, not for pixels.
- Whether the picker is a Lit element or hand-built DOM like the rest of `swatch-tool.ts`. If Lit, keep any text inside `pre`-styled elements out of static templates (the template minifier).
- How the beta build's bundle check is handled: either the picker chunk gets its own named row in `check-bundle-size.js`, or the beta workflow's check allows for it. A production build must pass unchanged, and a test should assert the picker chunk is absent from a production `dist/`.
- Test layout. At least: unit tests for HSB/hex round-trips and whole-number stepping, the limit table against the record's numbers, the gate (production renders no switch and ignores a `hex`-only link), the picker selection through card, share and reload, and a Playwright spec run against a beta dev server. For the bot: bot-logic tests for the color path and `INVALID_COLOR`, a handler test for the production gate, and a `register-commands` test that the schema changes only with the variable set.
- Locale strings and their wording in six languages.
