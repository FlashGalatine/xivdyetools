# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

The main XIV Dye Tools web application — a static SPA that runs entirely in the browser. It is the primary consumer of `@xivdyetools/core` and exposes ten standalone tools backed by the 125-dye database.

**Stack:** Vite 8 + Lit 3 (web components) + Tailwind CSS 4 + TypeScript (strict). Test stack is Vitest 5 (jsdom) + Playwright 1.63 with multi-project E2E. Deployed as a static bundle on Cloudflare Pages (production `xivdyetools.app` + a second Pages project for `beta.xivdyetools.app`). There is no service worker — see Offline Behavior below.

### The Ten Tools (`ToolId` from `services/router-service.ts`)

| ID | Title | What it does |
|----|-------|--------------|
| `harmony` | Harmony Explorer | Generates color-theory palettes (complementary, triadic, analogous, etc.) from a base dye, with the harmony angles measured on a choice of five color wheels (`HarmonyConfig.wheel`: `rgb` default, `ryb`, `munsell`, `oklch-hue`, `oklch-lightness`) |
| `extractor` | Palette Extractor | Uploads an image and pulls a palette via K-means++; matches each swatch to the closest FFXIV dye |
| `accessibility` | Accessibility Checker | Colorblindness simulation (5 vision types) + WCAG contrast |
| `comparison` | Dye Comparison | Side-by-side compare for up to 4 dyes with hex/RGB/HSV/LAB readouts |
| `gradient` | Gradient Builder | Multi-stop gradients between dyes (was "mixer" in v3) |
| `mixer` | Dye Mixer | Pure two-dye blend across six color spaces (RGB, LAB, OKLAB, RYB, HSL, Spectral via spectral.js) |
| `presets` | Community Presets | Browse / submit / vote on community dye presets via the presets-api worker |
| `budget` | Budget Suggestions | Universalis-priced "what dyes can I afford?" picker |
| `swatch` | Swatch Matcher | Match to character/skin/hair/eye reference swatches (was "character" in v3) |
| `glamour` | Glamour Reader | Reads a loaded `.chara` file as a glamour: the in-game verdict first, every piece with its dyes, the twin a piece is named from (picker), and the GPOSERS list in an editable export sheet with each piece's Acquisition line, plus an Abridged toggle for the shorter social-media form. No sidebar; shares the file with the Swatch Matcher (`CharaSessionService`); key `0` |

## Commands

```bash
npm run dev                  # vite dev server on localhost:5173
npm run build                # copy-chara-notices.mjs && tsc --noEmit && vite build
npm run preview              # serve the production build
npm run type-check           # tsc --noEmit only
npm run lint                 # eslint src && knip (read-only check — this is the gate)
npm run lint:dead            # knip only — unused files/exports/deps (config: knip.jsonc)
npm run lint:fix             # eslint src --fix (explicit, review the diff before committing)
npm run format               # prettier --write src/**/*.ts

npm run test                 # vitest run
npm run test:watch           # vitest in watch mode
npm run test:ui              # vitest UI
npm run test:coverage        # vitest with coverage thresholds

npm run test:e2e             # playwright test (chromium project)
npm run test:e2e:ui          # playwright --ui
npm run test:e2e:headed      # playwright --headed
npm run test:e2e:report      # show last HTML report
npm run test:e2e:coverage    # chromium-coverage project (V8 coverage via CDP)
npm run test:e2e:mobile      # mobile-chrome project
npm run test:e2e:comparison  # only dye-comparison.spec.ts

npm run check-bundle-size    # validate dist/ bundles against limits
npm run validate:i18n        # referenced keys exist + key order, then locale parity (missing / extra /
                             # {placeholders} / left-in-English / same English → same translation).
                             # In no workflow — scripts/i18n-parity-gate.test.js runs both scripts
                             # under vitest, and THAT is the CI gate. Exceptions need a reason in
                             # scripts/i18n-identical-allowlist.json / i18n-same-english-allowlist.json
npm run i18n:unused          # every defined key is referenced (also a vitest gate)
npm run build:check          # build + check-bundle-size (CI guard)
npm run check-full-color-absent # production dist/ holds no full color chunk or picker code (skips a beta dist)
VITE_APP_ENV=beta npm run build     # Beta build (beta.xivdyetools.app)
node scripts/check-beta-build.js    # Assert dist/ really is a beta build
node scripts/generate-beta-icons.mjs # Regenerate the beta favicon set (rarely needed)
node scripts/generate-api-docs-icons.mjs # Regenerate the API docs icon set from apps/api-worker/docs/public/icons/docs-icon.svg — derives the board-free favicon.svg + 16/32 PNGs and renders the 180 touch icon (this package owns sharp)
```

### Pre-commit Checklist

```bash
npm run lint && npm run test -- --run && npm run type-check && npm run build:check
```

## Architecture

The app boots from `src/main.ts`, which initializes services, then dynamically imports `@components/v4-layout` (the v4 glassmorphism shell). Tools are lazy-loaded from inside the shell when the user navigates to them.

```
src/main.ts
   │
   ├─ initializeServices() ── theme, language, dye, storage, api, toast, modal, keyboard, world, ...
   ├─ import('@components/v4-layout')
   │     └─ V4LayoutShell ── header + tool-banner + sidebar + content slot
   │           └─ RouterService routes ToolId → dynamic import('@components/<tool>-tool')
   │                 └─ activeTool.init(container)   ◄── BaseComponent contract
   │
   └─ import() welcome-modal + changelog-modal ── first-visit welcome or What's New
```

### Key Directories

```
src/
├── main.ts                          # Bootstrap, error handling, dev-only service exposure on window
├── components/
│   ├── base-component.ts            # BaseComponent abstract class (init/render/destroy)
│   ├── v4-layout.ts                 # Layout entry point, RouterService glue, tool lazy-load
│   ├── v4/                          # Lit-based v4 shell pieces (header, sidebar, modals)
│   │   ├── v4-layout-shell.ts       # Custom element <v4-layout-shell>
│   │   ├── config-sidebar.ts        # Centralized config panel
│   │   ├── theme-modal.ts           # Theme picker
│   │   ├── language-modal.ts        # Language picker
│   │   ├── preset-tool.ts           # <v4-preset-tool> — the only tool that is a Lit element
│   │   ├── preset-card.ts / preset-detail.ts
│   │   └── ... range-slider, toggle-switch, display-options, dye-filters, share-button, color-wheel
│   ├── harmony-tool.ts              # The ten tool components (lazy-loaded chunks)
│   ├── extractor-tool.ts
│   ├── accessibility-tool.ts
│   ├── comparison-tool.ts
│   ├── gradient-tool.ts
│   ├── mixer-tool.ts
│   ├── budget-tool.ts
│   ├── swatch-tool.ts
│   │                                # (`glamour-tool.ts` is below; `presets` is the Lit v4/preset-tool.ts above)
│   ├── swatch-full-color.ts         # Beta only: the Swatch Matcher's full color panel (one or two pickers, the skin range note) — a lazy chunk import()ed behind FULL_COLOR_MODE
│   ├── full-color-picker.ts         # Beta only: the HSB picker (hue ring, S/B square, H S B sliders, hex field, PREVIOUS / CURRENT); only swatch-full-color.ts imports it
│   ├── modal-container.ts           # Modal stack/host
│   ├── toast-container.ts           # ToastService host
│   ├── tutorial-spotlight.ts        # First-run tutorial overlay
│   ├── welcome-modal.ts             # First-visit welcome
│   ├── changelog-modal.ts           # "What's New" modal (import()s virtual:changelog, built from CHANGELOG-laymans.md)
│   ├── chara-file-card.ts / chara-sheet.ts / chara-ui.ts # .chara views: drop zone + file card (both tools), THIS CHARACTER (Swatch), shared helpers
│   ├── glamour-tool.ts              # Glamour Reader (tenth tool): header + file card + the glamour block
│   ├── glamour-block.ts             # DYES ON THIS GLAMOUR + IN THE GAME verdict — its own chunk, imported by the reader once a loaded file wears anything
│   ├── glamour-twin-picker.ts       # SAME LOOK · N ITEMS popover / sheet (twin rules: core chara-twins)
│   ├── glamour-sheet.ts             # Export sheet (design 2c): editable Acquisition lines, Copy list / Save .md, the Abridged toggle (form remembered on the device), a per-row include switch (off until reload, never stored)
│   └── ... image-zoom-controller, dye-grid, dye-search-box, dye-selector, market-board, metric-help, etc.
├── services/
│   ├── index.ts                     # initializeServices(), getServicesStatus(), re-exports
│   ├── router-service.ts            # ToolId, ROUTES, history.pushState navigation
│   ├── config-controller.ts         # Centralized tool config state
│   ├── theme-service.ts             # THEME_PALETTES (Light/Dark) + legacy-name migration
│   ├── language-service.ts          # 6 languages: en, ja, de, fr, ko, zh
│   ├── storage-service.ts           # localStorage wrapper, all keys prefixed
│   ├── auth-service.ts              # Discord OAuth via oauth worker, JWT in localStorage
│   ├── api-service-wrapper.ts       # Wraps core APIService (Universalis through proxy)
│   ├── chara-session-service.ts     # The loaded .chara character, shared by every view of it — memory only (a reload clears it); tiny because ConfigController (main entry) imports it to pin the swatch tribe/gender to the file, and the sidebar's lock subscribes to it
│   ├── chara-file-loader.ts         # Reads a dropped .chara into the session: `*.chara` names only, core's 8 KiB MAX_CHARA_FILE_BYTES (both before reading), the capped read, the inspection service, chara_parse telemetry; returns a fixed failure code (`notChara`/`tooLarge`/`unreadable`/`workerFailed`/`timedOut`), the file card toasts it; a newer load or SWAP's `cancelCharaLoad()` supersedes an older one
│   ├── chara-inspection-service.ts  # Runs one cancellable inspection in the Web Worker: transfers the bytes, answers the worker's palette requests from the page's own CharacterColorService, 5,000 ms deadline, terminates every worker once, validates the answer through the protocol, then attaches gearDyes[].dye from the offline dye database. `prefetchCharaPalettes()` warms the palettes from the drop zone (skipped under saveData)
│   ├── chara-inspection-protocol.ts # The worker's message shapes and validators: rebuilds a fresh DTO from validated values (eight unique slots, 24 dye channels, 64 diagnostics, 256 KiB, the matchHex rule); the page never trusts a worker answer as received
│   ├── chara-resolve-service.ts     # POST data.xivdyetools.app/v1/chara/resolve — .chara model keys → Glamour Reader equipment names/icons; session cache; any failure = CharaResolveUnavailableError
│   ├── dye-service-wrapper.ts       # Wraps core DyeService
│   ├── harmony-generator.ts         # The harmony-type UI vocabulary only (ids, icons, names) —
│   │                                # slot SELECTION is core's generateHarmonySlots
│   ├── community-preset-service.ts  # Talks to presets-api worker
│   ├── hybrid-preset-service.ts     # Local + community preset combiner
│   ├── market-board-service.ts      # Universalis pricing for budget/comparison
│   ├── world-service.ts             # FFXIV worlds + datacenters
│   ├── share-service.ts             # Share URLs (generate/parse/copy)
│   ├── telemetry-service.ts         # Opt-in usage telemetry → api-worker POST /v1/telemetry (default off, GPC-aware, no ids)
│   ├── theme-switch.ts              # Deliberate theme changes (theme modal, Shift+T) — the one path that records theme_change
│   ├── modal-service.ts             # Modal stack
│   ├── toast-service.ts             # Toasts
│   ├── tutorial-service.ts          # First-run tutorial flows per tool
│   ├── keyboard-service.ts          # Global shortcuts
│   ├── indexeddb-service.ts         # IDB wrapper — DB v3 stores: price_cache, palettes, settings
│   │                                # (image_cache was dropped in v3; nothing persists images)
│   └── pricing-mixin.ts             # Shared price-formatting helpers
├── workers/
│   └── chara-inspection.worker.ts   # The app's only Web Worker: core's inspectCharaForTools + resolveCharaWithProvider off the main thread. Imports ONLY `@xivdyetools/core/chara` (never the barrel: core declares no sideEffects), loads no palette JSON (it asks the page for each color by message, 64 per inspection) and sends no dye objects. Same-origin module worker, so `script-src 'self'` covers it; `vite.config.ts` sets `worker.format: 'es'` and minifies worker output
├── shared/
│   ├── constants.ts                 # APP_VERSION, STORAGE_PREFIX, APP_ENV, FULL_COLOR_MODE (beta-only gate), etc.
│   ├── full-color/                  # hsb.ts (whole-number HSB <-> hex, hex field parsing) + skin-color-limits.ts (the benchmark's skin range; lazy chunk only)
│   ├── error-handler.ts             # Centralized error mapping + user-friendly messages
│   ├── logger.ts                    # Wraps @xivdyetools/logger for browser
│   ├── utils.ts                     # escapeHtml, clearContainer
│   ├── ui-icons.ts                  # SVG icon constants (innerHTML-safe, all static)
│   ├── tool-icons.ts / harmony-icons.ts / category-icons.ts / state-icons.ts
│   ├── glamour-markdown.ts / glamour-abridged.ts # GPOSERS list renderings (full + Abridged); Abridged's one-source rules, pinned by a test CI always runs
│   ├── i18n-types.ts / tool-config-types.ts / browser-api-types.ts / types.ts
│   └── subscription-manager.ts      # Pub/sub helpers for service events
├── styles/                          # themes.css, globals.css (font contract), tool-content.css (+error-boundary.css; loaded page-side AND into the shell's shadow root), v4-layout.css (host/print only), tailwind.css
├── locales/                         # Per-language UI strings (en, ja, de, fr, ko, zh)
└── ../public/                       # sibling of src/: manifest.json, _headers (CSP), _redirects, fonts/, og/, json/, assets/icons/
# (dev-only mockups relocated 2026-05-31 → docs/historical/web-app/20260531-Mockups/ — see docs/audits/2026-05-31/findings/DEAD-112.md)
```

### Path Aliases (vite.config.ts + tsconfig)

```typescript
import { ColorService } from '@services/index';
import { BaseComponent } from '@components/base-component';
import { escapeHtml } from '@shared/utils';
import { showThemeModal } from '@components/v4/theme-modal';
// Also: @ → src/
```

## Key Patterns

### Component Lifecycle

Every tool extends `BaseComponent`, which standardizes init/render/destroy. Tools render into a single container element handed to them by `v4-layout.ts`. When the user navigates away, the layout calls `activeTool.destroy()` before swapping in the next tool.

```typescript
export class MyTool extends BaseComponent {
  init(): void { this.container.innerHTML = this.render(); this.attachEventListeners(); }
  render(): string { return `<div style="color: var(--theme-text)">...</div>`; }
  destroy(): void { /* remove listeners, clear timers */ }
}
```

### Routing

`RouterService` owns `history.pushState`, parses `LEGACY_ROUTE_REDIRECTS` (e.g. `/matcher` → `/extractor`), and emits navigation events. `ROUTES` is the single source of truth for `ToolId → path → title`.

### Service Initialization

`initializeServices()` runs in a fixed order (theme → language → dye → storage → api → toast → modal → keyboard → world → hybrid presets → auth). Services are singletons — there is no DI container; every consumer imports the same module. Mutating a service in one tool affects all tools.

### Theme Tokens (Never Hardcode Colors)

5.0 ships **two** themes — `standard-light` and `standard-dark` — defined as `THEME_PALETTES` in `services/theme-service.ts` on the confirmed 16A token sets. The ten other pre-5.0 themes were retired (the old `THEME_NAMES` list had twelve entries, `standard-light`/`standard-dark` among them); `migrateLegacyThemeName()` maps any stored legacy name onto Light or Dark by family (`*-light`, `cotton-candy` and `parchment-light` → light, everything else → dark) so an old localStorage value never throws.

The picker also offers **Use device setting**. `ThemeService.getPreference()` can return `system`, while `getCurrentTheme()` and subscribers always receive the resolved Light or Dark palette. A manual pick or Shift+T stops following the device.

Components must use the `--theme-*` CSS variables; hardcoded colors break theme switching. Tailwind has no color tokens of its own; `tailwind.config.js` only points its `sans`/`mono` families at the font variables.

```css
color: var(--theme-text);
background: var(--theme-card-background);
border-color: var(--theme-border);
```

### Lazy Loading & Manual Chunks

`vite.config.ts` declares manual chunks so the initial bundle stays small:

- `vendor-core` — `@xivdyetools/core` by name, but in practice only the race-specific character-color JSON (~1.8 MB raw) that `CharacterColorService` `import()`s on demand
- `vendor-lit` — Lit framework
- `vendor` — reserved for other `node_modules` dependencies, with a retained 30 KB budget; the current build emits no such chunk
- `modals` — named for the welcome + changelog modals, but Rolldown merges the shared color engine (ColorService, APIService, core utils) into it, so it is the app's core runtime and loads on every visit (budget 287 KB since web-app 5.15.4)

Each tool component is its own dynamic import.

Rolldown merges `spectral.js` (reached through `@xivdyetools/core/blending`) into
the core runtime chunk named `modals`; the dye selector is shared through
`collapsible-panel`. Neither has a separate chunk or named budget.

### Storage Keys

All `StorageService` keys are prefixed with `xivdyetools_`. Tutorial-offered flags use `${STORAGE_PREFIX}_tutorial_offered_${tool}`.

Sign-in attempts use the initiating tab’s `sessionStorage` for PKCE, state, provider selection and return navigation. Both providers’ terminal callbacks consume those records before exchanging a code or returning to the app. The authenticated session uses `localStorage`.

### Universalis Pricing

`MarketBoardService` calls Universalis through `data.xivdyetools.app/universalis` (api-worker's absorbed proxy routes — formerly the standalone universalis-proxy worker), never the upstream directly — this is the only way the browser gets reliable CORS. Market calls filter on `dye.itemID > 0` (see `budget-tool.ts`) rather than null-checking; `Dye.itemID` is always a number.

### Offline Behavior

There is **no service worker** — the app has no offline cache. (The v3 `service-worker.js` was never shipped by the Vite build and was deleted in the 2026-08-16 dead-code cleanup.) The `OfflineBanner` component listens to `online`/`offline` events and shows a banner; `manifest.json` still makes the site installable.

## Custom Vite Plugins

| Plugin | File | Role |
|--------|------|------|
| `asyncCss` | `vite-plugin-async-css.ts` | Defers non-critical CSS to avoid render-block |
| `changelogParser` | `vite-plugin-changelog-parser.ts` | Parses `CHANGELOG-laymans.md` into the `virtual:changelog` module the What's New modal imports. The module is **bounded in bytes** (`boundChangelog`, 36 KB of JSON, newest first, never fewer than ten releases) because its chunk is gated in bytes (`check-bundle-size.js`, 40 KB); `olderReleases` tells the modal to link the full file. Do not swap the bound back to a release count — the two units never agree |
| `coreJsonCompatibility` | `vite-plugin-core-json.ts` | Client-only `vite dev` bridge for native JSON import attributes in two compiled Core modules; preserves Node packages and production chunking |
| `betaBranding` | `vite-plugin-beta-branding.ts` | `VITE_APP_ENV=beta` only: `[BETA]` title, beta icon set, `__APP_ENV__` define, `X-Robots-Tag: noindex` on `dist/_headers`. Inert without the flag |
| `minifyTemplatesPlugin` | `vite-plugin-minify-templates.ts` | Build only: collapses whitespace inside Lit `html` / `svg` / `css` tagged templates, which the minifier leaves as written (payload 2251.71 KB to 2186.67 KB, layout shell 226.23 KB to 188.34 KB on 2026-11-13). No dependency: Vite's own `parseAst` finds the templates, and the source map is written by hand |

**What the template minifier does to a template you write.** In `html` and `svg`, a whitespace run in
text becomes one character (a newline if it held one, otherwise a space) and a run between attributes
becomes one space; it is never removed, because a space between inline elements shows. In `css`, a
run becomes one space and goes entirely beside `{`, `}` and `;`, and a comment with whitespace beside
it goes too. It leaves alone: `${...}` expressions, attribute values, HTML comments, the contents of
`<pre>`, `<textarea>`, `<script>`, `<style>` and `<title>`, CSS strings, and any template containing a
backslash. It only reads tags imported from `lit`, so untagged template strings (the `innerHTML`
templates in the tool components, about 8 KB of whitespace) ship as written.

It cannot see CSS that is applied from elsewhere. **Text inside an element styled `white-space: pre`
or `pre-wrap` must come from an `${expression}` or sit in a `<pre>`**, or the build will change how it
looks; `pre-line` is safe (line breaks survive). `vite dev` and vitest never run the plugin, so a
template problem shows only in a production build: run the Playwright suite against one with
`npm run build`, then `E2E_SERVER=preview npx playwright test --project=chromium` (port 4173).

Core retains JSON import attributes for native Node. The dev bridge uses Vite's existing
`transformWithEsbuild` with both import-attribute/assertion syntax disabled and `esnext` output.
It adapts only browser-served copies of `CharacterColorService` and `chara-shader-colors`, with
source maps. The API is deprecated; revisit the bridge when Vite handles these dynamic imports.
Production builds and SSR do not apply it.

## Dependencies

| Package | Purpose |
|---------|---------|
| `@xivdyetools/core` | Dye database, color algorithms, Universalis client |
| `@xivdyetools/types` | `HexColor`, `DyeId`, branded types |
| `@xivdyetools/logger` | Browser-flavored logger |
| `@xivdyetools/svg` | Shared glyph set (`categoryGlyph`, `harmonyGlyph`, `GLYPH_ACCENT_DARK`) used by `shared/*-icons.ts` |
| `lit` | Web-components framework for v4 shell pieces |
| `@xivdyetools/core/blending` (→ `spectral.js`) | Pigment-physics color blending (Mixer "Spectral" mode); `spectral.js` is core's dependency, not the app's |
| `@tailwindcss/postcss` / `tailwindcss` | Styling |
| `vite` | Bundler / dev server |
| `vitest` / `@vitest/coverage-v8` | Unit tests |
| `@playwright/test` | E2E |
| `msw` | Network mocks for unit tests |

## Build & Bundle Notes

- `npm run build:check` runs `vite build` then `scripts/check-bundle-size.js`, which enforces per-bundle byte ceilings (e.g. CSS ≤ 105 KB, main entry ≤ 150 KB raw, layout shell ≤ 200 KB; the one-locale JS payload ≤ 2250 KB, at 2186.67 KB since the template minifier in 5.18.1). CI fails if a chunk grows past its budget. The `.chara` inspection worker chunk has its own named row (35 KB; it measured 30 KB, 11 KB gzipped, at 5.16.0): a new limit for a new chunk, not a raised one. If it grows, the worker has started importing something beyond `@xivdyetools/core/chara` (usually the core barrel, which drags the whole library in) or has started shipping palette JSON; fix the import, don't raise the row.
- **Fonts are a contract, not a per-file choice.** All three faces are self-hosted woff2 in `public/fonts/` (Space Grotesk display, Onest body, Fragment Mono numeric/mono — matching `FONTS` in `packages/svg`). The `@font-face` blocks and the `--font-display` / `--font-body` / `--font-mono` / `--font-cjk` variables in `src/styles/globals.css` are the **single** declaration site; `tailwind.config.js` points its `sans`/`mono` families at the same variables; the `.number` rule (Fragment Mono + tabular figures) lives in `src/styles/tool-content.css`, which is loaded both page-side and inside the layout shell's shadow root. Nothing else should name a family — that is how four sources ended up disagreeing before `REFACTOR-002`. There is no runtime Google Fonts request, and the CSP's `font-src` is `'self'` only. `--font-cjk` names locally-installed CJK families (nothing is downloaded) so ja/ko/zh rendering is a decision rather than an OS accident. The web app renders no SVG-to-PNG of its own; the Noto Sans JP/SC/KR subsets used for card rasterization live in `apps/discord-worker/src/fonts/` and `apps/og-worker/src/fonts/` (`@xivdyetools/svg` ships no font files — it only names the stacks in `FONTS`).
- **Full color mode is beta only** (the Swatch Matcher's HSB picker, 5.19.0). `FULL_COLOR_MODE` in `src/shared/constants.ts` is `APP_ENV === 'beta'`, and `swatch-tool.ts` reaches `swatch-full-color.ts` (picker, panel, skin limit table) only through an `import()` behind both that constant and `__APP_ENV__ === 'beta'` at the import site: the constant alone was not folded early enough and left the chunk in a production `dist/`. Gated branches and the new `fullColor.*` strings ship in production unreachable. `scripts/check-full-color-absent.js` (`npm run check-full-color-absent`, run by `deploy-web-app.yml` after the production build) fails when a production `dist/assets` holds a `swatch-full-color-*` file or any `.js`/`.css` file containing the picker's `data-full-color-picker` marker, and exits 0 without checking on a beta `dist/` (`[BETA] ` title). The beta chunk has its own 25 KB row in `check-bundle-size.js` (15.50 KB at 5.19.0). Turning it on for production is a later change with its own design.
- `src/index.html` is the Vite entry; `vite.config.ts` sets `root: 'src'` and `outDir: '../dist'`.
- Tailwind v4 is compiled inside Vite by `@tailwindcss/postcss` (`postcss.config.js`) from `src/styles/tailwind.css` (`@import "tailwindcss" source("../")` + `@config "../../tailwind.config.js"`); there is no separate CSS build step and no committed CSS output. **The class scan is rooted at `src/`**, so a class written anywhere else (`public/`, `functions/`, a changelog, a script) generates nothing. Without `source()` the base was Vite's cwd: the scan read `CHANGELOG.md` and shipped about 2.5 KB of dead utilities, and a checkout under `.turbo/` (or any folder on Tailwind's ignored-dir list, such as `.next` or `.vercel`) turned off the scanner's ignore rules, pulled in `node_modules`, `dist` and `.git`, and pushed the index CSS past its 105 KB budget on a local `build:check` while CI passed.
- `public/_headers` (Cloudflare Pages) is the **single** source of truth for the production CSP: `script-src 'self'`, `style-src 'self' 'unsafe-inline'`, `frame-ancestors 'none'`. Do not add a second copy — a `<meta http-equiv>` tag cannot express `frame-ancestors` and will silently diverge.
- **`public/licenses/xivcharakit.txt` is generated, then committed.** `npm run build` runs `scripts/copy-chara-notices.mjs` (also `npm run copy-chara-notices`) before `tsc`, which finds `xivcharakit` through `@xivdyetools/core` (never a hoisted path), fails unless it is the version core pins, and writes its `dist/LICENSE` and `dist/THIRD_PARTY_NOTICES.md` verbatim under a fixed header; `copy-chara-notices.test.js` fails when the committed file drifts from the installed package, the About modal links it, and `e2e/reader-license.spec.ts` plus `smoke-test-pages.js` check the served body (because `_redirects` answers a missing file with `index.html` and a 200) and, in production, its type: `text/plain; charset=utf-8` comes from the `/licenses/*` rule in `public/_headers`, since Pages sends no charset for `.txt` and the notice holds non-ASCII text.
- **Only `public/` reaches `dist/`.** `publicDir` is `../public`, so anything sitting at the package root is copied by nothing and is absent from a production build. Anything that must ship belongs under `public/`. (The 2026-08-16 cleanup deleted the stray root-level `assets/`, `robots.txt`, `service-worker.js` and `src/public/` for exactly this reason — production has **no** `robots.txt`; crawler policy is the `X-Robots-Tag` header in `_headers`/beta branding.)
- **`VITE_APP_ENV=beta` produces a beta build**: `[BETA] ` title prefix, the blue favicon set from `public/assets/icons/beta/`, and `X-Robots-Tag: noindex, nofollow` added **inside** the existing `/*` rule of `dist/_headers` (never as a second `/*` rule: Pages keeps only the last rule for a repeated pattern, which is how beta lost its CSP / X-Frame-Options / HSTS from 2026-08-09 to 2026-10-03 — 2026-10-03 security audit FINDING-001). All of it lives in `vite-plugin-beta-branding.ts`, which is inert without the flag, so a production build is unaffected. `node scripts/check-beta-build.js` asserts the result (no repeated pattern; the `/*` rule carries the security headers and the robots header) and is run by the beta workflow before deploy. See `docs/operations/DEPLOY_ENVIRONMENTS.md`. The end-to-end counterpart is `scripts/smoke-test-pages.js`, which asserts the robots header and the four security headers on the custom domain after deploy — **not** on the `*.pages.dev` deployment alias, because Cloudflare injects `x-robots-tag: noindex` onto those hostnames itself and an assertion there passes even when the plugin never ran.

## Security Patterns

- **innerHTML for static SVG only** — icons in `shared/*-icons.ts` are compile-time constants. User content always goes through `textContent` or `escapeHtml`.
- **Tokens in localStorage** — `auth-service.ts` documents the rationale: strict CSP prevents XSS exfil, expiry is checked on every `isAuthenticated()` call, server revokes on logout.
- **CSP** — production headers prevent inline scripts, frame embedding, and form hijacking.
- **No PII in telemetry** — `telemetry-service.ts` sends only allowlisted event names/dimensions (tool id, stainID, entry, producer bucket, theme) plus version/env/locale/theme/viewport bucket; no ids, nothing persisted. Default off; `navigator.globalPrivacyControl` honored. Spec: `docs/superpowers/specs/2026-08-29-web-analytics-design.md`.

## Testing

- **Unit (Vitest, jsdom):** Co-located `*.test.ts` next to source, plus `src/__tests__/`. Coverage thresholds (`vitest.config.ts`) are statements 79 / branches 65 / functions 76 / lines 80 — a ratchet: raise them as the tool-component suites deepen, never lower them.
- **E2E (Playwright):** `e2e/` directory. Three projects: `chromium` (default), `chromium-coverage` (V8 coverage via CDP, merged in `global-teardown.ts`), `mobile-chrome`.
- **Beta-only E2E:** `VITE_APP_ENV=beta npx playwright test e2e/swatch-full-color.spec.ts --project=chromium` starts a beta dev server on its own port, 5179 (`playwright.config.ts`), so a production-flag server on 5173 is never reused for it. `e2e/swatch-full-color.spec.ts` skips itself on any server whose title lacks `[BETA]`, so the default run and CI stay green without it.
- **Mocks:** `msw` intercepts network in unit tests; shared component/service fakes live in `src/__tests__/mocks/`. (This app does **not** depend on `@xivdyetools/test-utils` — that is for the Workers.)

```bash
npx vitest run src/services/__tests__/storage-service.test.ts
npx playwright test --project=mobile-chrome
```

## Related Projects

**Dependencies:**
- `@xivdyetools/core`, `@xivdyetools/types`, `@xivdyetools/logger`, `@xivdyetools/svg`

**Sibling apps it talks to:**
- `xivdyetools-presets-api` — community presets (HTTPS)
- `xivdyetools-oauth` — Discord login + JWT issuance
- `xivdyetools-api-worker` — market-board pricing via its `/universalis` routes (absorbed CORS proxy), and `.chara` equipment identity via `POST /v1/chara/resolve` + `GET /v1/chara/icon/:id` (the Glamour Reader's DYES ON THIS GLAMOUR names/icons; the SPA never talks to XIVAPI — CSP `img-src` allows `data.xivdyetools.app` for the proxied icons, `connect-src` explicitly allows `api.xivdyetools.app`, `auth.xivdyetools.app` and `data.xivdyetools.app`, plus the site itself). Local dev: `VITE_API_WORKER_URL` (default `http://localhost:8790`); when the worker is down the block degrades to slot-only rows by design; opt-in telemetry via `POST /v1/telemetry`
- `xivdyetools-og-worker` — dynamic OpenGraph images for share links

## Documentation

The project's deeper design docs live in the repo-level hub at `xivdyetools/docs/projects/web-app/` (`overview.md`, `components.md`, `tools.md`, `theming.md`) — there is no `docs/` folder inside this app any more — plus the cross-cutting guides under `xivdyetools/docs/developer-guides/`.
