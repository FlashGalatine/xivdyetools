# Swatch Full Color Mode (Discord Bot, Beta) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** On the beta Discord bot, `/swatch color:<hex>` answers with the five nearest dyes for a typed color, with no `.chara` file; the production bot and its registered command are unchanged.

**Architecture:** bot-logic's `executeSwatch` gains an optional `color` input that validates a hex and draws the nearest-dye sheet the `slot:` route already draws. The worker handler passes `color` only when `ENVIRONMENT` is not `production`. The registration script publishes the extra option only when an environment variable set by the beta workflow asks for it.

**Tech Stack:** TypeScript, Hono on Cloudflare Workers, `@xivdyetools/bot-logic`, `@xivdyetools/svg` (`generateNearestSheet`), Vitest 5, GitHub Actions.

**Spec:** `docs/superpowers/specs/2026-12-07-swatch-full-color-mode-design.md` (section "Bot" and decisions 1, 4, 6). Independent of the web plan; do it second.

## Global Constraints

- The production command schema (global registration) must be byte-identical before and after: `file` required, no `color` option.
- On production (`env.ENVIRONMENT === 'production'`) a `color` value is ignored and the missing-file reply is given as today.
- Hex only: 6 digits or 3-digit shorthand, optional `#`. Validate with `isValidHex` / `normalizeHex` from `packages/bot-logic/src/input-resolution.ts`. Do not use `resolveColorInput` (it reads short digit strings as dye ids and accepts names).
- Matching is ΔE2000 over all dyes, five rows (`ROW_CAP`), the same as the `slot:` route. No range or limit talk on the bot.
- A file and a color together: the file wins; the embed says the color was ignored.
- `INVALID_COLOR` records no analytics outcome mark (it stays `ok`, like `NO_LIVE_SLOTS` and `SLOT_MISSING`).
- Every new string exists in all six bot-logic locale files and passes `src/i18n/__tests__/locale-quality.test.ts`. User text reaching an embed goes through `sanitizeEmbedText`.
- No entry in `apps/discord-worker/CHANGELOG-laymans.md` or the root `CHANGELOG-laymans.md`. Technical changelogs only.
- Merging deploys production discord-worker and production moderation-worker (both watch `packages/bot-logic/**`), with the option dark.
- After any locale edit run discord-worker's `font-coverage.test.ts`; re-cut the CJK subsets only if it fails.
- Single test file: `pnpm --filter <pkg> exec vitest run <file> --coverage.enabled=false`.

## Review Focus

1. **Input that is not a hex** (`red`, `Dalamud Red`, `101`, `#12`, empty string, 200 characters, a mention or markdown): one ephemeral-style error reply naming the expected form, the echoed input sanitised and capped; never a dye-id or dye-name match. Pinned in Task 1 and Task 3.
2. **`color:` on production** (a stale client or a hand-built interaction): identical reply to today's missing-file reply; no card. Pinned in Task 3.
3. **Neither file nor color on beta** (both are optional there): a reply saying to attach a file or give a color, not a crash or an empty deferred message. Pinned in Task 3.
4. **Registration without the variable** (a manual `npm run register-commands`, or the production workflow): the published payload equals today's. Pinned in Task 2.
5. **A typed color that equals a dye exactly** (`#FFFFFF`-style edge and a real dye hex): first row is that dye with ΔE 0.00 and the card still has five rows. Pinned in Task 1.

---

### Task 1: The color path in bot-logic

**Files:**
- Modify: `packages/bot-logic/src/commands/swatch.ts` (`SwatchInput`, `SwatchResult`, `executeSwatch`, the `slot:` route, the module docblock)
- Modify: all six `packages/bot-logic/src/i18n/locales/*.json`
- Modify: `packages/bot-logic/package.json` (version `5.0.1` → `5.1.0`), `packages/bot-logic/CHANGELOG.md`
- Test: `packages/bot-logic/src/commands/swatch.test.ts`

**Interfaces:**
- Produces:
  - `SwatchInput.color?: string` — "a typed hex; used only when no file is given".
  - `SwatchResult` error union gains `'INVALID_COLOR'`.
  - Private helper `nearestDyeSheet(args: { targetHex: string; targetText: string; title: string; description: string; t; locale; theme }): { svgString: string; embed: EmbedData }` used by both the `slot:` route and the color path (the top-5 ranking and the `generateNearestSheet` call move into it unchanged).
- Locale keys (English): `card.swatchFullColor` "Full color"; `card.swatchInvalidColor` "\"{input}\" is not a hex color. Give six digits, like `#7B7DBD`."; `card.swatchColorIgnored` "The color was ignored because a file was attached."; `errors.swatchNeedsInput` "Attach a .chara file or give a color."; `commands.swatch.options.color.description` "Hex color to match instead of a file (beta)".

Behavior:
- No file, `color` set: `isValidHex(color)` false → `{ ok: false, error: 'INVALID_COLOR', errorMessage: t.t('card.swatchInvalidColor', { input }) }` with `input` the raw value cut to 32 characters (the handler sanitises). Valid → `normalizeHex`, then `nearestDyeSheet` with `targetText` = `"{Full color} #RRGGBB"`, embed description `` `#RRGGBB` `` plus the existing share URL line, embed color from the hex. `order` and `slot` are ignored.
- File present and `color` set: today's result, with `card.swatchColorIgnored` appended as a last line of the embed description.
- Neither: today's `PARSE_FAILED`.

- [ ] **Step 1: Write the failing tests**

```ts
describe('typed color', () => {
  it('draws the nearest-dye sheet for a hex with no file')   // ok; svgString contains '#7B7DBD'; embed.color === 0x7B7DBD; embed.description contains '`#7B7DBD`'
  it('accepts no-hash and 3-digit shorthand')                // '7b7dbd' and '#abc' -> '#7B7DBD' / '#AABBCC'
  it('ranks an exact dye first with five rows')              // a real dye hex from dyeService -> first row is that dye, ΔE 0, 5 rows
  it.each(['red', 'Dalamud Red', '101', '#12', '', 'x'.repeat(200)])('rejects %s as INVALID_COLOR')  // never ok; errorMessage holds at most 32 chars of the input
  it('ignores order and slot on the color path')
  it('a file wins over a color and says the color was ignored')
  it('neither file nor color is still PARSE_FAILED')
})
it('the slot route output is unchanged by the helper extraction')  // snapshot or exact svg equality against the pre-change fixture already in this file
```

- [ ] **Step 2: Run `pnpm --filter @xivdyetools/bot-logic exec vitest run src/commands/swatch.test.ts --coverage.enabled=false`; the new cases fail.**
- [ ] **Step 3: Implement.** Add the five keys to all six locale files (translated; `locale-quality.test.ts` fails on values left in English).
- [ ] **Step 4: Run `swatch.test.ts` and `src/i18n/__tests__/locale-quality.test.ts`; both pass.**
- [ ] **Step 5: Commit** `feat(bot-logic): match a typed hex in executeSwatch (5.1.0)`.

---

### Task 2: Beta-only command option

**Files:**
- Modify: `apps/discord-worker/src/commands/schemas.ts`
- Modify: `apps/discord-worker/scripts/register-commands.ts`
- Modify: `.github/workflows/deploy-discord-worker-beta.yml` (the "Register beta commands (guild-scoped)" step's `env`)
- Test: `apps/discord-worker/src/commands/schemas.test.ts` (create if absent), `apps/discord-worker/src/commands/localize.test.ts`

**Interfaces:**
- Produces: `export function commandsFor(options: { swatchFullColor: boolean }): typeof commands` in `schemas.ts`. With `false` it returns `commands` itself. With `true` it returns a copy in which the `swatch` command's `file` option has `required: false` and a new option `{ name: 'color', description: 'Hex color to match instead of a file (beta)', type: OptionType.STRING, required: false, max_length: 32 }` follows `file`.
- `register-commands.ts` publishes `localizeCommands(commandsFor({ swatchFullColor: process.env.SWATCH_FULL_COLOR === '1' }))` and logs one line saying whether the beta option is included.
- Workflow: `SWATCH_FULL_COLOR: '1'` in the beta registration step only. `deploy-discord-worker.yml` is not touched.

- [ ] **Step 1: Write the failing tests**

```ts
it('commandsFor({ swatchFullColor: false }) is the production schema')     // toBe(commands)
it('commandsFor({ swatchFullColor: true }) adds color and makes file optional, and leaves every other command equal')
it('does not mutate the exported commands')                                // commands swatch.file.required still true afterwards
// localize.test.ts
it('localizes the swatch color option description in all six languages')   // through localizeCommands(commandsFor({ swatchFullColor: true }))
```

- [ ] **Step 2: Run and confirm failure.**
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run both files and `pnpm test:scripts` (the workflow invariants self-test must still pass with the added env line).**
- [ ] **Step 5: Commit** `feat(discord-worker): publish /swatch color: on the beta bot only`.

---

### Task 3: The handler gate

**Files:**
- Modify: `apps/discord-worker/src/handlers/commands/swatch.ts`
- Test: `apps/discord-worker/src/handlers/commands/swatch.test.ts`

**Interfaces:**
- Consumes: `SwatchInput.color`, the `INVALID_COLOR` error, `errors.swatchNeedsInput`.

Behavior in `handleSwatchCommand`:
- `const fullColor = env.ENVIRONMENT !== 'production'`. Read `colorRaw` (string option `color`) only when `fullColor`.
- Decide before `checkCharaAttachment`: is a `file` option present in `interaction.data.options`?
  - File present → today's path; if `colorRaw` is also set, pass `input.color = colorRaw` so bot-logic adds the "ignored" line.
  - No file, `colorRaw` set → set `input.color`, defer, and run a color branch of `processSwatchCommand` that skips the download and goes straight to `executeSwatch`.
  - No file, no color, `fullColor` → ephemeral `errors.swatchNeedsInput`.
  - No file on production → `checkCharaAttachment`'s reply, unchanged.
- `INVALID_COLOR` takes the existing `!result.ok` branch (sanitised, no outcome mark). Render failures on the color path are marked `render` as on the file path.

- [ ] **Step 1: Write the failing tests** (env fixtures with `ENVIRONMENT: 'development'` and `'production'`):

```ts
it('beta: color with no file defers, downloads nothing and posts the sheet')   // fetch not called for a CDN URL; edit carries swatch.png
it('beta: an invalid color posts the sanitised error and marks no outcome')    // input '@everyone [x](http://y)' -> no live mention or masked link in the embed
it('beta: neither file nor color is the needs-input reply')
it('beta: file and color runs the file path and passes the color through')
it('production: color with no file gets exactly the missing-file reply')       // same response body as a call with no options
it('production: file and color never passes color to executeSwatch')
```

- [ ] **Step 2: Run and confirm failure.**
- [ ] **Step 3: Implement.** Update the module docblock: the `file:` attachment is required on production and optional beside `color:` on the beta bot.
- [ ] **Step 4: Run `swatch.test.ts`; all pass.**
- [ ] **Step 5: Commit** `feat(discord-worker): accept /swatch color: when not in production`.

---

### Task 4: Docs, versions and the gate

**Files:**
- Modify: `apps/discord-worker/package.json` (next free patch-or-minor; check open PRs first), `apps/discord-worker/CHANGELOG.md`, root `README.md` and `docs/versions.md` (discord-worker and bot-logic rows)
- Modify: `docs/projects/discord-worker/commands.md` (`/swatch`: a "Beta bot only" row for `color`), `apps/discord-worker/CLAUDE.md` (Available Commands row and the Registering Commands block: `SWATCH_FULL_COLOR`), `packages/bot-logic/CLAUDE.md` or README where `SwatchInput` is described, `docs/developer-guides/environment-variables.md` (`SWATCH_FULL_COLOR`, registration-time only)
- Not modified: the bot's `/manual` strings, the user guides, any `CHANGELOG-laymans.md`

- [ ] **Step 1: Make the edits above.**
- [ ] **Step 2: Run the gate.**

Run: `pnpm turbo run build type-check lint test --filter=...@xivdyetools/bot-logic && pnpm test:scripts && pnpm dead-code:check && pnpm docs:check-versions && pnpm docs:check-links && pnpm workers:check-logs`
Expected: all green, including discord-worker's `font-coverage.test.ts` and `item-name-coverage.test.ts`, and `pnpm --filter xivdyetools-discord-worker run check-bundle-size` under the warning band.

- [ ] **Step 3: Check the production payload did not change.** Run the registration script's payload builder with `SWATCH_FULL_COLOR` unset on this branch and on `origin/main` (a small `tsx -e` that prints `JSON.stringify(localizeCommands(commands))`), and diff the two outputs. Expected: identical.
- [ ] **Step 4: Commit** `chore(discord-worker): document the beta color option; versions`, then open the PR against `main` titled "Bot: /swatch color: on the beta bot (full color mode, beta only)". Do not merge. After the beta workflow runs, try `/swatch color:#7B7DBD`, `/swatch color:red` and a plain file in the test guild and record the results on the PR.
