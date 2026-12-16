# Contributing

**Branch conventions, commit format, and what a pull request needs to pass**

---

## Before you start

Get the workspace running first — see [Local Setup](local-setup.md) and
[Monorepo Setup](monorepo-setup.md). Everything below assumes `pnpm install` has succeeded from
the repository root.

---

## Branches

Work happens on a feature branch off `main`; `main` is protected and deploys on merge (see
[Deployment](deployment.md)). Long-running initiative branches (e.g. `monorepo-2.0-prep`) exist
for coordinated multi-project work and are merged as a unit.

Because **merging to `main` is the deploy**, a branch is not "done" until it is releasable: CI
green, versions bumped, changelogs written, and any out-of-band steps (slash-command
registration, D1 migrations) identified. See [Release Process](release-process.md).

---

## Commit messages

[Conventional Commits](https://www.conventionalcommits.org/), scoped by workspace project:

```
<type>(<scope>): <imperative summary>
```

| Type | Use for |
|------|---------|
| `feat` | New capability |
| `fix` | Bug fix |
| `refactor` | Restructuring with no behavior change |
| `test` | Adding or repairing tests |
| `docs` | Documentation only |
| `chore` | Tooling, dependencies, config |
| `revert` | Reverting a previous commit |

The scope is the package or app directory name — `web-app`, `presets-api`, `discord-worker`,
`core`, `types`, `svg`, `test-utils`. Omit it for changes that genuinely span the workspace.

Write the summary as a claim about behavior, not a description of the diff:

```
✅ fix(presets-api): pending preview images now reach the moderator queue
✅ feat(web-app): shared 1-primary + 2-secondary category selector
❌ fix(presets-api): update preset-service.ts
❌ feat: changes
```

---

## Code style

Enforced by tooling, so let the tools decide:

```bash
pnpm turbo run lint          # ESLint 10 flat config + typescript-eslint
pnpm --filter <project> exec eslint src --fix   # `lint:fix` exists only in web-app and core
```

`lint` (which also runs knip dead-code checks everywhere but the parked `stoat-worker`) is the gate;
`eslint --fix` only saves you hand edits.

Prettier 3 handles formatting. TypeScript is strict, ES2022, bundler resolution, from the shared
`tsconfig.base.json`.

### `verbatimModuleSyntax`

The base tsconfig enables `verbatimModuleSyntax`, so **type-only imports must be marked**:

```typescript
import type { Dye } from '@xivdyetools/types';   // ✅
import { Dye } from '@xivdyetools/types';        // ❌ compile error if only used as a type
```

This is the most common first-contribution compile failure.

### Match the surrounding code

Comment density, naming, and idiom vary by package — follow whatever the file you are editing
already does rather than importing conventions from elsewhere.

---

## Testing

Vitest for everything; Playwright for `web-app` E2E.

```bash
pnpm turbo run test                                    # everything
pnpm turbo run test --filter=@xivdyetools/core         # one package
pnpm --filter @xivdyetools/core exec vitest run src/path/to/file.test.ts   # one file
pnpm --filter xivdyetools-web-app run test:e2e         # Playwright
```

New behavior needs a test. Bug fixes need a test that fails before the fix — a regression guard
that never went red is not a guard. See [Testing](testing.md) for the fuller strategy.

---

## Continuous integration

`.github/workflows/ci.yml` (lint, type-check, test, build, production-dependency audit, E2E, plus
the repo-wide gates below) runs on **every pull request, whatever its base branch**, and on pushes to `main` and the long-lived
integration branches (`*-prep`, e.g. `monorepo-2.0-prep` for the 5.0 wave — that branch no longer
exists). Feature branches get CI through their PR, not through pushes. `main` is protected with
four required checks ("Lint, Type-check, Test, Build", "Security audit (production
dependencies)", "Secret scan (gitleaks)" and "E2E (Playwright, chromium)"). The last check
requires both [Playwright projects](testing.md#e2e-testing-web-app) to pass unless
the documented Markdown-only exception is enabled and verified for that PR.
Besides the per-project steps, the "Lint, Type-check, Test, Build" job runs gates that ignore the
affected filter: Wrangler config invariants, `pnpm type-check:scripts`, `pnpm test:scripts`,
`pnpm dead-code:check`, `pnpm docs:check-versions`, `pnpm docs:check-links`, and
`pnpm workers:check-logs` (every `apps/*/wrangler.toml` pins `[observability] enabled = false` and
declares no Logpush or tail consumers).
The `deploy-*-beta.yml` workflows are **not** CI: they build and test only the app they deploy,
and deploy to the shared beta as a side effect of a non-main push whose own changes touch that app
(see [Beta deploys follow the branch's own changes](deployment.md#beta-deploys-follow-the-branchs-own-changes)).

---

## Secret scanning

CI runs [gitleaks](https://github.com/gitleaks/gitleaks) on every push and pull request
(`secret-scan` job in `.github/workflows/ci.yml`, FINDING-030 of the 2026-08-21 security audit);
it scans exactly the commits of the event. Rules and the allowlist live in `.gitleaks.toml` at the
repo root — add an allowlist entry only for a confirmed false positive (test fixtures, already
rotated values quoted in an audit), with a comment saying why. GitHub's own secret scanning +
push protection (repository settings → Code security) is the full-history complement — keep it
enabled; it is a post-merge checklist item, not something the repo can configure for itself.

Run the same scan locally before pushing (binary from the gitleaks releases page):

```bash
gitleaks git --no-banner --redact --log-opts="origin/main..HEAD"   # commits you are about to push
gitleaks dir --no-banner --redact .                               # the working tree
```

Wrangler's `.dev.vars` and `.dev.vars.<env>` files are git-ignored (only `.dev.vars.example`
may be committed); worker secrets are set with `wrangler secret put` — see
`docs/operations/SECRET_ROTATION.md`.

---

## Pull request checklist

- [ ] `pnpm turbo run build type-check lint test` passes for the affected projects, and the repo-wide gates pass: `pnpm test:scripts && pnpm dead-code:check && pnpm docs:check-versions && pnpm docs:check-links && pnpm workers:check-logs`
- [ ] New behavior is covered by a test; bug fixes have a regression guard
- [ ] Type-only imports use `import type`
- [ ] Version bumped and `CHANGELOG.md` updated for every project you changed
- [ ] User-visible web-app changes are in `CHANGELOG-laymans.md`
- [ ] If a new shared-package dependency was added, the relevant deploy workflow's `paths:` filter includes it
- [ ] Slash-command shape changes are flagged so `register-commands` gets run
- [ ] D1 schema changes ship a migration, applied by hand before or after the deploy as its header says — per file, with `wrangler d1 execute --file`, never `d1 migrations apply` (see [deployment.md § Applying D1 migrations](deployment.md#applying-d1-migrations))
- [ ] Documentation in `docs/` reflects the change — especially [versions.md](../versions.md)

---

## Documentation conventions

`docs/` has a living tier and an archived tier, and the distinction matters:

| Tier | Directories | Rule |
|------|-------------|------|
| **Living** | `architecture/`, `projects/`, `developer-guides/`, `user-guides/`, `maintainer/`, `operations/`, `reference/`, `specifications/`, plus the root files | Must stay accurate. Update when the code changes. |
| **Frozen-body** | `research/`, `superpowers/` | Dated investigations and spec/plan pairs. **Do not rewrite the body** — but keep each file's `Status:` line current and its links valid (`pnpm docs:check-links` covers these folders). |
| **Archive** | `audits/`, `historical/` | Dated snapshots. **Do not retro-edit** — stale facts are what makes them an archive; not link-checked. |

`docs/brainstorming/` no longer exists: its contents moved into
`docs/historical/20260108-Brainstorm/`, `docs/historical/20260115-v4-DiscordBot/` and
`docs/historical/20260218-AnalyticsExploration/`. `docs/operations/plans/` was likewise folded
into `docs/superpowers/plans/` (the single file it held moved there).

When a fact changes in code, grep the living tier for it. Dye counts, theme counts, and command
counts appear in several index files that serve different audiences, so they must be updated
together.

**Version numbers are the exception, and they live in exactly two files:** the root
`README.md` and [`docs/versions.md`](../versions.md). `pnpm docs:check-versions`
(`scripts/check-doc-versions.ts`, run in CI) fails when either disagrees with a `package.json`.
No other document under `docs/` should state a current version — link to `versions.md` instead.

---

## Related Documentation

- [Local Setup](local-setup.md) — getting the workspace running
- [Testing](testing.md) — test strategy and coverage expectations
- [Release Process](release-process.md) — version bumping and publishing
- [Deployment](deployment.md) — how merges reach production
- [Troubleshooting](troubleshooting.md) — common failures and their causes
- [Logging Standards](logging-standards.md) — structured logging conventions
