# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Workspace Overview

This is the **XIV Dye Tools** monorepo: a pnpm workspace using Turborepo containing all shared libraries, Cloudflare Workers, and web applications for the Final Fantasy XIV color/dye toolkit. Each package and app has its own `CLAUDE.md` with project-specific guidance.

## Repository Structure

```
xivdyetools/
├── packages/                # Shared libraries (@xivdyetools scope, published to npm)
│   ├── types/               # Branded types (HexColor, DyeId, etc.) and shared interfaces
│   ├── logger/              # Multi-runtime logging with secret redaction
│   ├── auth/                # JWT verification, HMAC signing, Discord Ed25519, Base64URL/hex (/encoding)
│   ├── worker-kit/          # Worker toolkit: Hono middleware + sliding-window rate limiting (Memory, KV, Upstash, Cloudflare native binding)
│   ├── core/                # Color algorithms, dye database (125 dyes, schema v2) + separate facewearColors (11), k-d tree, 6-language i18n, /blending
│   ├── svg/                 # Pure SVG card generators on the 5.0 frame system (data → SVG string) + shared glyph set
│   ├── bot-logic/           # Platform-agnostic Discord/Revolt command business logic + bot UI i18n (/i18n)
│   └── test-utils/          # CF Workers mocks (D1, KV, R2) and test factories (workspace-private, not published)
├── apps/                    # Applications
│   ├── discord-worker/        # Primary Discord bot (CF Worker + Hono, 18 registered slash commands — see src/commands/registry.ts)
│   ├── image-worker/          # Photon pixel extraction, service-binding-only (CF Worker)
│   ├── moderation-worker/     # Moderation bot for community presets (CF Worker)
│   ├── presets-api/           # Community presets REST API (CF Worker + D1)
│   ├── oauth/                 # Discord OAuth + JWT issuance (CF Worker + D1)
│   ├── api-worker/            # Public dye/color-matching API + absorbed Universalis proxy + VitePress docs (CF Worker + KV)
│   ├── og-worker/             # Dynamic OpenGraph image generation (CF Worker)
│   ├── stoat-worker/          # Revolt chat bot (Node.js + revolt.js, NOT a CF Worker)
│   └── web-app/               # Main web app with 10 color tools (Vite + Lit + Tailwind)
├── docs/                    # Architecture, specs, deployment guides, research
└── scripts/                 # Repo-level utility scripts
```

## Dependency Flow

```
types, logger, auth (incl. /encoding) ─────────────────────────┐ (Level 0: no internal deps)
worker-kit (→ logger; incl. /rate-limiter) ────────────────────┤ (Level 1 — workers only)
core (→ types, logger; incl. /blending) ───────────────────────┤ (Level 1)
test-utils (→ auth, types; private) ───────────────────────────┤ (Level 1)
svg (→ core, types) ───────────────────────────────────────────┤ (Level 2)
bot-logic (→ core, svg, types; incl. /i18n) ───────────────────┤ (Level 3)
                                                                │
                            Applications ◄─────────────────────┘
```

`stoat-worker` consumes `bot-logic` (incl. its `/i18n` engine), `logger` and `types` only, so it shares command logic with `discord-worker` despite running on Node.js + Revolt instead of Cloudflare + Discord — `svg`, `core`, and `worker-kit` were dropped from its dependencies during the Monorepo 2.0 consolidation (it renders no cards and needs no Workers-only middleware).

## Common Commands

All commands run from the **repository root**:

```bash
pnpm install                          # Install all workspace dependencies
pnpm turbo run build                  # Build all packages (respects dependency order)
pnpm turbo run test                   # Test all packages
pnpm turbo run type-check             # Type-check all packages
pnpm turbo run lint                   # Lint all packages
pnpm coverage:report                  # Aggregate coverage vs baselines (90% packages / 80% apps).
                                      # Reads each workspace's coverage/coverage-summary.json, so
                                      # run the coverage suites first — it silently skips any
                                      # workspace that has no summary yet.
pnpm type-check:scripts               # Type-check scripts/ (permanent tsconfig, not a throwaway)
pnpm test:scripts                     # Self-tests for every scripts/ gate (node:test)
pnpm dead-code:check                  # Test-only reachability gate — tags/limits under Tooling below
pnpm docs:check-versions              # Root README + docs/versions.md version tables vs package.json
pnpm docs:check-links                 # Relative markdown links in the living docs tier resolve

# Filter to specific packages/apps
pnpm turbo run build --filter=@xivdyetools/core
pnpm turbo run test --filter=xivdyetools-discord-worker
pnpm turbo run build --filter='./packages/*'
pnpm turbo run test --filter='./apps/*'

# Run a single test file
pnpm --filter @xivdyetools/core exec vitest run src/path/to/file.test.ts

# Dev servers
pnpm --filter xivdyetools-web-app run dev          # Vite, localhost:5173
pnpm --filter xivdyetools-discord-worker run dev   # Wrangler local
pnpm --filter xivdyetools-api-worker run docs:dev  # VitePress docs site (absorbed into api-worker)
pnpm --filter xivdyetools-stoat-worker run dev     # tsx watch (Node.js)
```

Workers additionally support:

```bash
pnpm --filter xivdyetools-discord-worker run deploy              # BETA bot (…-dev, *.workers.dev)
# NOTE: a bare `deploy` targets the routeless `…-dev` worker on discord-worker /
# moderation-worker / presets-api / api-worker / image-worker, and the ROUTED BETA
# worker on og-worker (beta.xivdyetools.app). Production needs `--env production`.
# `oauth` is the INVERSE: it has no [env.production] — a bare `wrangler deploy` IS
# the production deploy. Check the wrangler.toml first; see
# docs/operations/DEPLOY_ENVIRONMENTS.md.
pnpm --filter xivdyetools-discord-worker run deploy:production   # Production
```

## Working in this checkout

Short form of `.agents/skills/audit-shared/traps/git-worktrees-and-finishing.md`; read that file before worktree, verification, or branch-finishing work. The project skills are tracked in `.agents/skills/` (vendor-neutral; `.claude/skills` is a tracked symlink to it, and `AGENTS.md` is the entry point for non-Claude agents) — edit them there, and see `.agents/skills/audit-shared/README.md` § *Discovery* for the Windows symlink and parent-folder caveats.

- **Worktrees** go in `.claude/worktrees/<name>` (the runtime's native worktree tool, or `git worktree add`; ignored via `.gitignore`). Each needs its own `pnpm install --frozen-lockfile`. `git worktree remove` half-deletes on Windows unless `core.longpaths=true` is set (it is here); purge leftovers with robocopy, then `git worktree prune`. Another session usually has this checkout open: never `git stash`, never switch branches here, and commit with `git commit --only -- <paths>`.
- **The gate** is `pnpm turbo run build type-check lint test` (`--filter=...<unit>` — leading dots — for a unit and its dependents; `<unit>...` with trailing dots selects its dependencies instead). It hides more than tests: knip inside `lint` for every workspace except the parked stoat-worker, the no-hardcoded-UI-strings ESLint rule, i18n orphan + public-metadata vitest files, the locale-quality gates (web-app `scripts/i18n-parity-gate.test.js`, bot-logic `src/i18n/__tests__/locale-quality.test.ts` — key parity, `{placeholders}`, values left in English, **same English → same translation**; exceptions need a reason in the allow-list beside each, and a stale exception fails), and the CJK `font-coverage` / `font-faces` tests in discord-worker and og-worker. Not inside it: web-app's bundle budget (`run build:check`), the wrangler-invariants step (CI only), and gitleaks. `validate:i18n` itself still runs in no workflow — since 2026-09-20 the parity-gate test runs both of its scripts, which is what makes them a gate. Single test file: `pnpm --filter <pkg> exec vitest run <file> --coverage.enabled=false` (without the flag a green subset run exits 1 on coverage thresholds) — never `npm test <path>`.
- **Subagent models (Claude Code: Ultracode, Workflow, `Agent`)** — this overrides the workflow-authoring default of omitting `model`. Every Workflow `agent()` or `Agent` call doing collector, worker or verifier work names a tier (purpose-built agent types such as `Explore`, `Plan` or `claude-code-guide` keep their own definitions): a bare call inherits the session's model *and* effort, which a 2026-10-06 probe measured as Opus 5.5 at `xhigh` for a one-line `printenv`. Pick the tier by the task, never by the session. The agent files name model aliases (`haiku` / `sonnet` / `opus`), so each tier normally runs the newest model of its family (an alias is whatever the client maps it to; checked 2026-10-11 as Haiku 5.5, Sonnet 5.5 and Opus 5.5) — and every file names its effort, since a model that honors effort otherwise inherits the session's:

  | Task | `agent()` options (the same on `Agent`, with `subagent_type` for `agentType`) | Runs as |
  |---|---|---|
  | A batch of fixed commands, gate runs, inventories, greps, git/npm facts, noisy logs | `agentType: 'xivdye-collector'` | Haiku · `low` |
  | Bounded work: one finder or review lens, an assigned file set, one test file, a doc draft | `agentType: 'xivdye-worker'` | Sonnet · `medium` |
  | Implementation too hard for Sonnet: cross-unit refactor, unfamiliar subsystem, subtle concurrency, or a Sonnet attempt that failed review | `agentType: 'xivdye-worker', model: 'opus', effort: 'high'` | Opus · `high` — on `Agent` too, which takes `effort` since Claude Code 2.1.292; `model` alone keeps the file's `medium` |
  | Adversarial verify, judge panels, verdicts that change what ships, read-only synthesis of findings into a verdict or ordering (the coordinator writes the report) | `agentType: 'xivdye-verifier'` | Opus · `high` |
  | Escalation only: verifier votes with no clear majority, a security-critical final call, a root cause Opus missed | `agentType: 'xivdye-verifier', model: 'fable'` | Fable · `high` — about 2.5× Opus per token as of Fable 5.1 / Opus 5.5, a handful per run |

  A single short command doesn't earn an agent — the 2026-10-06 Claude setup observed ~75k tokens of start-up context per spawn — so run it inline, and batch related items into one assignment (independent verifier votes stay separate agents). That observation is specific to that setup; context and billing vary across clients and models. A Fable session instead delegates every role, even one command, and makes the escalation call itself rather than spawning Fable. Option semantics and the rest of the coordinator rules: `.agents/skills/audit-shared/model-routing.md`.
- **Codex routing** is documented in `AGENTS.md`, including when Terra can take a bounded worker task.
- **Finishing a branch** means opening a PR against `main`; merging is the production deploy, so "done" also needs the version bump, both changelogs where they apply, and any hand-run step named in `docs/developer-guides/contributing.md` (D1 migrations go through `wrangler d1 execute --file`, never `d1 migrations apply`). Never merge locally into `main` or push it.

## Key Technical Details

### Tooling
- **pnpm 11.17** with `workspace:*` protocol for internal dependencies; workspace-level settings (overrides, `allowBuilds` script policy, `minimumReleaseAge` supply-chain window) live in `pnpm-workspace.yaml`
- **Turborepo 2.11** for task orchestration with dependency-aware caching
- **TypeScript 5.9** with shared `tsconfig.base.json` (strict, ES2022, bundler resolution, `verbatimModuleSyntax`)
- **Vitest 5** for all packages and apps; **Playwright** for `web-app` E2E
- **ESLint 10** flat config with typescript-eslint
- **Prettier 3** for formatting
- **knip 6** for dead code. The root `knip.jsonc` is the monorepo graph; every package under `packages/*` is gated on it via its own `lint:dead` (`knip --directory ../.. --workspace packages/<p>`, part of `lint`) — `core`/`svg`/`bot-logic` first, then `types`/`worker-kit`/`auth`/`logger`/`test-utils` joined in Phase 3 (2026-09-01) — while `apps/web-app` and `apps/og-worker` keep their own per-app `knip.jsonc`. All eight packages run with `includeEntryExports`, so a **barrel export nothing in the monorepo imports fails `lint` unless its specifier carries a `/** @public */` tag** — `@public` meaning "published npm API, deliberately kept without an in-repo consumer" (the workspace-private `test-utils` is the one package that deletes an unused export instead of tagging it, since it has no npm consumers to break). That exemption comes from knip's built-in `isAlwaysIgnored`, **not** from the `"tags": ["-public"]` line in `knip.jsonc`, which is inert (removing it, keeping it, or inverting it to `+public` all give byte-identical output, and `--tags=+public` cannot enumerate the tagged symbols). The same built-in also exempts `@beta` and `@alias`, which this repo does not use — `pnpm dead-code:check` fails on either so that undocumented escape hatch cannot be taken by accident. Eight of the nine apps (all but the parked `stoat-worker`) are also gated via their own `lint:dead` scripts. `pnpm lint:dead` at the root sweeps every workspace; as of 2026-09-01 (post-Phase 3), every package and gated app is clean and it reports only 3 known-and-documented findings, all from `apps/web-app` (2 unused `.d.ts` files + 1 kept `wrangler` devDependency, all ignored by web-app's local `knip.jsonc` but visible at root due to config scope divergence). Every workspace except `apps/stoat-worker` (parked) is now gated, so the per-package/per-app `lint` commands are the actual gate and the root sweep is a cross-check that should stay at exactly those 3.
- **Dead-code reachability gate** (`pnpm dead-code:check` → `scripts/check-dead-code.ts`, self-tested by `pnpm test:scripts`; both run in CI immediately after `Type-check (affected)`, alongside a permanent `pnpm type-check:scripts` for the `scripts/` directory itself) closes a gap knip cannot: modules, exports, and **class members** reachable only from test files. knip treats every test file as an entry, so anything a test imports counts as used, and knip 6 dropped its `classMembers` rule entirely — a dead public method is invisible to it no matter how it's configured. Three exemption tags, asymmetric on purpose: `@testonly <reason>` (only tests reach this; it may be deletable) and `@entrypoint <reason>` (reached only by an external convention static analysis can't see — Pages `functions/`, a CLI script run from `package.json`; must never be deleted) both require a reason, a bare tag fails the gate, while `@public` (published `@xivdyetools/*` API with no in-repo consumer) does not. `@beta` and `@alias` are **rejected outright**: knip hard-codes all three of `@public`/`@beta`/`@alias` as always-ignored, so either of the latter two would silently exempt a dead export with no review signal, and only `@public` is a convention here.

  Known limits, so a maintainer who hits one recognizes it instead of distrusting the gate:
  - Reference matching runs on raw file text, so a name inside a comment, a JSDoc `@example`, or a `vitest.config.ts` coverage glob can mask an export- or member-level finding by looking like a reference (orphan-module/file-level matching is import-specifier-shaped only — `extractSpecifiers` — so a glob string cannot touch it) — under-reports, the safe direction. The converse is deliberate: per the checker's own leading docblock, "candidates come from MASKED text; references and exemption tags come from RAW text," so a declaration-shaped line inside a comment or template can never invent a candidate that does not exist.
  - Regex literals are never masked (telling a regex `/` from division needs the preceding token, a parser's job), so a quote or backtick inside one throws the span tracker off — a backtick opens a template that runs to end of file, and a quote can swallow a real backtick later on the same line with the same effect; either way the checker falls back to raw text for candidacy on that whole file — over-reports, but bounded to that file. Recount at any time: over `listTracked()`, a file where `declarationLines(text)` differs from `maskSource(text).split('\n')` fell back (8 differ as of 2026-10-06). It cuts the other way at **member** granularity, where `attributeLinesToBlockFrames` deliberately takes no such fallback: one of those regexes inside a *method body* freezes the brace depth one level below the class's own, every later line in the file then reads as nested rather than direct, and every member declared after it — in that class and in every class below it — is silently dropped (masked lines are blank, so the column-0 resync never fires either). Under-reports, bounded to that file. The same regex sitting at the class's own body depth instead keeps the members but misattributes every later one to that class.
  - A member reached only through a computed bracket key (`obj[name]()`) is invisible to the reference scan and gets reported as a false positive — tag it `@entrypoint` naming the call site.
  - `apps/stoat-worker` is filtered out of `listTracked()` wholesale, so it is neither a production nor a test referrer. A package export whose only real consumer is that app therefore looks unreferenced — `resolveDyeInput` (`packages/bot-logic`) was this case until 2026-10-06, when stoat-worker stopped importing it (Sprint 24) and it was tagged `/** @public */` as published API with no in-repo consumer. Before deleting anything the gate flags in `packages/bot-logic`, grep `apps/stoat-worker` for it by hand.
  - Path-alias imports (`@shared/…`, `@services/…`) are resolved against the importing workspace's own `compilerOptions.paths` (`resolveAliasSpecifier`). Before 2026-09-02 they fell through to filename-only matching that crossed workspace boundaries — web-app's `@shared/logger` also matched `packages/worker-kit/src/middleware/logger.ts` — which under-reported. A specifier whose workspace declares no matching alias still takes that basename fallback, so a bare package name resolves as before.
  - Several declaration shapes are not candidates in the first place, so a dead one is never reported (all under-report, all verified against the regexes): `export abstract class`, `export enum` and `export default` are not `EXPORT_DECL` matches, which only accepts `export [async] function|const|let|class Name` — an `export default class` is not even a `CLASS_DECL`, so it does not open its file for member scanning at all; `override` methods, `abstract`/`declare` method signatures, and arrow-function class fields (`handler = (): void => {`, common in Lit) are not `MEMBER_DECL` matches, which needs `name(` after only `public|static|async|get|set`; and an `index.ts` is never an orphan-module candidate by construction.
  - A member with zero references from any test file is outside both tools' visibility — knip has no class-member rule, and this checker needs at least one test importer before it will flag anything — so it still needs a manual survey; `SavedPresetsService.__reloadForTesting` was one, found and removed by hand during the gate's 2026-09-01 rollout.
  - **Self-reference trap:** a tag's own reason prose is matched as raw text too, so a reason that names a sibling symbol in the same production file (a dotted `.method` or a bare export name) becomes a "reference" to that sibling and silently drops it from both the violation and exempt lists with no error and exit 0 — write reasons that name the test file and behavior, never a neighboring symbol, and after tagging diff the `ℹ … exempt` counts against the pre-tag violation count to catch a shortfall. (The checker's own two files — `scripts/check-dead-code.ts` and its test — sit in `EXCLUDED_REFERRERS`, which since 2026-09-02 means their text is read MASKED rather than skipped entirely, in every referrer scan (orphan-module, export and class-member alike since BUG-155; before it the module and member scans still read them raw): real calls still count, but the symbol names in their own docblocks and fixture strings can never swallow anything. Skipping them outright was the earlier rule and it went too far — it discarded the checker's own real calls too, and reported `listTracked` as test-only the moment a test imported it; this Markdown doc is outside that concern entirely, since `listTracked()` only tracks `.ts/.tsx/.js/.mjs` files and never scans it at all.)
  - Class-member candidacy is depth-aware — a `MEMBER_DECL` match nested deeper than its class's own body (a bare call statement inside a method) is not a candidate — but an unbalanced brace inside an unmasked regex literal in a class body inflates that depth count, so, per `attributeLinesToBlocks`'s docblock, "every member declared after it in that class reads as nested rather than direct and `findTestOnlyMembers` drops it as a candidate — until the next column-0 declaration resyncs" (under-reports, bounded to that one class).

  Before committing: `pnpm turbo run build type-check lint test && pnpm test:scripts && pnpm dead-code:check && pnpm docs:check-versions && pnpm docs:check-links && pnpm workers:check-logs`.
- **Documentation gates** (`scripts/check-doc-versions.ts`, `scripts/check-doc-links.ts`, both self-tested by `pnpm test:scripts` and run in CI beside the dead-code gate). Version numbers live in exactly two documents — the root `README.md` and `docs/versions.md` — and the first gate fails when either disagrees with a `package.json` or when `docs/versions.md` lacks a row for any workspace; no other document under `docs/` may carry a current-version table — a release note naming the version a change shipped in is fine (the 2026-09-05 documentation audit found five hand-maintained tables carrying four different stale snapshots). The second gate resolves every relative markdown link in the living tier (`docs/**` minus `docs/audits/**` and `docs/historical/**`, plus the root, `apps/*` and `packages/*` README / CLAUDE files) and fails on a missing target; the frozen archive tier is excluded on purpose, since its links describe the tree as it was.

### `verbatimModuleSyntax` Caveat
The base tsconfig enables `verbatimModuleSyntax`, so type-only imports must be explicitly marked: `import type { Foo } from '...'`. A regular `import { Foo }` for something only used as a type is a compile error.

### Inter-Worker Communication
Workers communicate via Cloudflare **Service Bindings** (direct Worker-to-Worker, no HTTP overhead):

```
discord-worker ──► presets-api
discord-worker ──► image-worker        (POST /extract — palette pixels)
discord-worker ──► api-worker          (UNIVERSALIS_PROXY binding — market prices for /budget, .chara resolve for /glamour)
moderation-worker ──► presets-api
presets-api ──► discord-worker (notifications)
presets-api ──► image-worker           (POST /thumbnail — preview images)
api-worker ──► (standalone, public-facing)
```

All Cloudflare Workers use **Hono** (`^4.13.12` floor) as the HTTP framework and consume `@xivdyetools/worker-kit` for request-ID / logger / rate-limit middleware. Persistence is **D1** (SQLite): `presets-api` owns `xivdyetools-presets` (also bound read/write by `moderation-worker` — `discord-worker`'s own D1 binding was removed, DEAD-007; it reaches preset data only through the `presets-api` service binding), `oauth` owns `xivdyetools-users`; `presets-api` additionally stores preview images in R2.

### Localization
6 languages throughout: `en`, `ja`, `de`, `fr`, `ko`, `zh`
- XIVAPI v2 only serves en/ja/de/fr; Korean and Chinese names are manually sourced
- Locale pipeline: `fetch_dye_names.py` → `dyenames.csv` → `build-locales.ts` → JSON
- CJK rendering needs subset fonts (Noto Sans JP + SC + KR, regenerated by each worker's `scripts/subset-cjk-fonts.py`) in SVG-to-PNG rendering

### Dye Database Composition (schema v2, since 2026-07-31)
The dye database is **125 standard dyes** in `packages/core/src/data/dyes.json` — 7 fields per entry (`stainID` [canonical key], `name`, `hex`, `category`, `acquisition`, `consolidationType`, `legacyItemID`). Everything else (`rgb`/`hsv`/`lab`, `cost`/`currency` via `ACQUISITION_META`, the five `is*` flags) is **derived at `DyeDatabase.initialize()`** — the runtime `Dye` object keeps its full 16-field shape, and `Dye.itemID` remains a `number` (= `legacyItemID`, falling back to `stainID` for future consolidated-only dyes). `isMetallic` = the Stain sheet's gloss set (`METALLIC_STAIN_IDS`, 16); `isCosmic ≡ consolidationType 'C'`; `isIshgardian ≡ 'B'`.

The **11 Facewear colors are NOT dyes** — they live in `facewear_colors.json` / the `facewearColors` export (`FacewearColor`: string slug `id`, `name`, `hex`). The pre-v2 synthetic negative itemIDs survive only as the frozen `LEGACY_FACEWEAR_ITEM_IDS` compatibility map (`getFacewearColorByLegacyItemID()`).

## Publishing Libraries to npm

All 7 publishable packages — types, logger, auth, worker-kit, core, svg, bot-logic — publish through the **Publish Packages to npm** GitHub Actions workflow (`workflow_dispatch`), which authenticates with npm via **trusted publishing (OIDC)**. (`@xivdyetools/test-utils` is the 8th package; it is workspace-private and not published.) There is no npm token anywhere in CI. Only the main-ref, `production`-environment publish job has `id-token: write`; detection and dependency installation/build/test/packing run without it.

The build job uploads prebuilt tarballs plus a manifest bound to repository, source SHA and run/attempt. The publisher downloads that same-run artifact by ID and verifies its selected package set, hashes, package identities/versions and workspace dependency rewrites against a fresh checkout of the reviewed source. Its stdlib-only helper is checked out from source, never executed from the artifact. Archive inspection accepts a strict bounded USTAR subset; unsupported formats fail closed. Publishing runs from an isolated temporary directory with `--ignore-scripts`, without dependency installation or build/test hooks. Artifact verification detects corruption/substitution; it does not prove that a compromised builder produced safe package contents. Rerun the whole workflow/build after a publish failure: an artifact from a prior run attempt is rejected. See `scripts/publish-packages.ts` and its root-script tests.

```bash
# 1. Make changes in packages/<name>/
# 2. Build and test
pnpm turbo run build test --filter=@xivdyetools/<name>

# 3. Bump version in packages/<name>/package.json and merge to main
# 4. Actions → "Publish Packages to npm" → package: @xivdyetools/<name>
#    (or "all-modified" to detect unpublished stable versions newer than npm latest)
```

**A version bump is required.** `all-modified` skips every exact version already on npm, regardless of tag. It stops the whole batch on registry uncertainty or when a missing version needs release-line review. Explicit selection bypasses automatic detection. Verify the version and intended tag before choosing a single package. See [Release Process](docs/developer-guides/release-process.md).

**Local publishing is deliberately not a normal path.** Every package is set to *"Require two-factor authentication and disallow tokens"*, so an unattended local publish is impossible by design. The break-glass case is a **new package's first version** (OIDC cannot create a package that doesn't exist yet — `worker-kit` on 2026-08-28 was the last one). The maintainer's 2FA is a security key, not an OTP app, so the flow is token-based, not `--otp`:

1. Log in to npmjs.com (security key) → *Access Tokens* → generate a **granular access token**: scope `@xivdyetools` read + write, **Bypass 2FA** on, a short expiry.
2. Put it in the **user-level** `~/.npmrc` (`//registry.npmjs.org/:_authToken=…`) — never the committed repo `.npmrc`.
3. Build and publish **without `--provenance`** (provenance generation only works inside CI and aborts a local publish):

```bash
pnpm turbo run build --filter=@xivdyetools/<name>
pnpm --filter @xivdyetools/<name> publish --access public --no-git-checks
```

4. On npmjs.com set the new package to *Require two-factor authentication and disallow tokens*, add its trusted publisher (below), then delete the token and the `~/.npmrc` line.

Writes to a package that *already* disallows tokens (`npm deprecate`, a re-publish) reject the token with `Two-factor authentication is required to publish this package but an automation token was specified` — for those, `npm login --auth-type=web` (the browser prompt takes the security key) and rerun.

**Trusted publisher config** (npmjs.com → package → Settings): GitHub Actions, `FlashGalatine/xivdyetools`, workflow `publish-packages.yml`, environment `production` (the publish job runs in that environment), permission `npm publish`. A new package needs this configured before the workflow can publish it.

pnpm 11 publishes natively and performs the OIDC exchange itself — no npm CLI involvement. (Under pnpm 10 the publish was delegated to npm, which needed an explicit upgrade to ≥ 11.5.1 for OIDC support; that workflow step was removed with the pnpm 11 migration.)

`@xivdyetools/core`'s `build` script runs `build:locales` → `tsc` → `copy:locales`. `build:locales` regenerates from `dyenames.csv` / `localize.yaml`, so hand-edits to the generated locale JSON are overwritten — fold corrections into the source files instead.

## CI/CD

- **CI**: lint, type-check, test, build on affected packages (push/PR; concurrency is per pull request with cancel-in-progress only for `pull_request` runs, while every `main` push and the nightly schedule run in a group of their own and always complete), plus the repo-wide gates that ignore the affected filter — wrangler-config invariants, the workflow invariants self-test (`scripts/check-workflows.test.ts`, run by `pnpm test:scripts`: every `deploy-*.yml` carries the four root `paths:` inputs, `ci.yml` cancels only superseded `pull_request` runs, and each `*-beta.yml` keeps its own-changes guard, its trailing `!**/CLAUDE.md` / `!**/README.md` exclusions and its per-ref plus shared concurrency groups), the Workers Logs gate (`workers:check-logs`: every `apps/*/wrangler.toml` pins `[observability] enabled = false` and declares no Logpush or tail consumers — 2026-10-03 FINDING-022), the dead-code reachability check, and the two documentation gates (`docs:check-versions`, `docs:check-links`)
- **Deploy**: path-filtered workflows per worker (push to main + manual dispatch). Each filter lists the worker's own app and packages plus four root inputs (`pnpm-lock.yaml`, `pnpm-workspace.yaml`, `turbo.json`, `tsconfig.base.json`), so a lockfile-only bump redeploys every worker with identical code: merging one starts all 8 production deploys, `oauth` (whose bare deploy is production) included. There is no turbo `deploy` task; deploys run per workspace
- **Publish**: manual `workflow_dispatch` on main; separate unprivileged build/test/pack and minimal OIDC tarball publish jobs (no token). Failed/skipped dependencies block transitive dependents; dependencies outside the selected run must already be on npm at the packed version. No package lifecycle scripts run in the publisher.
- **Secrets**: `CLOUDFLARE_API_TOKEN` + `CLOUDFLARE_ACCOUNT_ID` for the 8 production deploy workflows; the 3 `*-beta.yml` workflows use a separate `CLOUDFLARE_API_TOKEN_BETA` instead (2026-08-29 FINDING-028)

## Documentation Hub

`docs/` contains architecture overviews, API contracts, deployment guides, and specs — `docs/index.md` is the front page and `docs/CLAUDE.md` the quick reference. The living tier (`architecture/`, `projects/`, `developer-guides/`, `user-guides/`, `operations/`, `maintainer/`, `specifications/`, `reference/`, `versions.md`) is kept current; `audits/`, `research/`, `superpowers/` and `historical/` are dated snapshots that are never edited to match later code. The public-facing API documentation lives in `apps/api-worker/docs/` (VitePress) and deploys with api-worker as Workers Static Assets on developers.xivdyetools.app.
