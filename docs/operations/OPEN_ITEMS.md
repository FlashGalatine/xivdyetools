# Open operational items

**Status:** living list, last walked 2026-09-05; individual items updated through 2026-12-07.
**Owner:** the maintainer — every item needs credentials CI does not have (GitHub settings,
the Cloudflare dashboard, `wrangler` against production, a browser session).
**Where it came from:** the 5.0 post-merge checklist
([archived record](../historical/20260828-PostMerge5.0/POST_MERGE_CHECKLIST.md)) — the merge
itself (2026-08-28) and everything gated on it are closed; what is left is dashboard work,
manual verification, and code removals gated on that verification. Tick items here as they
close and note the date; when an item needs its history, the archived checklist has it.

Conventions: `[ ]` open · `[x]` done · **→ prod** = the command targets production, so check the
`wrangler.toml` first ([DEPLOY_ENVIRONMENTS.md](DEPLOY_ENVIRONMENTS.md): a bare `wrangler deploy`
/ `wrangler secret put` hits the **dev** worker on discord-worker, moderation-worker, presets-api,
api-worker, image-worker; the **routed beta** worker on og-worker; and **production** on oauth).

---

## 1. GitHub repository settings

Verified with `gh api` on 2026-09-05; the state noted is the state found.

- [x] **Published XIVCharaKit release tags backfilled 2026-10-27** (security FINDING-052):
      `chara-v0.1.0-beta.1` through `.4` are annotated tags at their verified npm source commits.
      The `0.0.0-stage` registry stub contains no library code and has no source tag. GitHub,
      peeled Git refs and tagged package versions agree; npm artifacts/dist-tags and main are
      unchanged. [Mapping and verification evidence](../audits/2026-10-26-security/evidence/remediation-finding-052-2026-10-27.md).
- [ ] **Secret-scanning generic/non-provider patterns and validity checks** (2026-10-26
      FINDING-050): the authorized 2026-10-26 enable attempt left both disabled. The repository
      is user-owned; GitHub documents these options for eligible organization-owned repositories
      with Secret Protection, and exposes neither control here. Revisit eligibility before retrying.
      Existing scanning and push protection remain on; no deferral was accepted.
      [Attempt and eligibility evidence](../audits/2026-10-26-security/evidence/remediation-finding-050-2026-10-26.md).
- [x] **Code security → Private vulnerability reporting: ON.** Done 2026-10-04 (verified with
      `gh api`: `repos/…/private-vulnerability-reporting` → `enabled: true`), matching what
      `SECURITY.md` tells reporters. Defaults kept: no CWE requirement, a daily limit of 10, no
      trusted reporters.
- [x] **Dependabot alerts + security updates: ON.** Done 2026-10-04 (2026-10-03 audit FINDING-030;
      verified with `gh api`: `vulnerability-alerts` → 204, `automated-security-fixes` →
      `enabled: true`). The nightly `pnpm audit --prod` job is the in-repo half; this is the
      GitHub half. Actions now also require full-length SHA pins (`sha_pinning_required: true`,
      same date).
- [x] **Branch protection on `main`: `strict` and `enforce_admins` enabled 2026-10-26**
      (security FINDING-051; closes the 2026-10-03 FINDING-024 deferral). Fresh API readback
      and full before/after comparison confirm only these two values changed. All four required
      checks, their GitHub App bindings and the other protection rules are preserved.
      [Verification evidence](../audits/2026-10-26-security/evidence/remediation-finding-051-2026-10-26.md).
- [ ] **Branch protection on `main`: turn on linear history.** Still disabled after the
      narrowly scoped 2026-10-26 change; this separate item was not selected.
- [x] **`CLOUDFLARE_API_TOKEN` scoped to Workers Scripts: Edit + Pages: Edit on the account, and
      Workers Routes: Edit on the `xivdyetools.app` zone — no KV / D1 / R2 Edit** (2026-08-29 audit
      FINDING-030). Done 2026-11-09 during the quarterly rotation. A new token was issued at exactly
      those grants with an expiry of 2027-03-01, and the *Deploy API Worker*, *Deploy Presets API*
      and *Deploy OG Worker* dispatches from `main` passed with it. Between them those runs
      showed that the token can upload Worker scripts, attach custom domains and zone routes,
      publish static assets, and deploy Workers that carry KV, D1 and R2 bindings. None of the
      three deploys Pages, so the production token's Pages grant has not been exercised yet; the
      next *Deploy Web App* run will be its first use. The old token was then revoked.
      `CLOUDFLARE_API_TOKEN_BETA` was re-issued the same way and verified on beta.
      [Rotation log](SECRET_ROTATION.md#rotation-log). The tokens' *homing* was already done: each
      is an environment secret (`production` and `beta`), with no repository-level copy (verified
      2026-09-05).
- [x] 2026-10-03 audit FINDING-023 / 2026-10-26 FINDING-028: deleted the four repository-scope
      Discord secret copies on 2026-10-26 after verifying successful production command registration.
      `DISCORD_TOKEN` and `MODERATION_DISCORD_TOKEN` remain on `production`;
      `BETA_DISCORD_TOKEN` and `BETA_DISCORD_GUILD_ID` remain on `beta`. Both environment inventories
      and their secret metadata are unchanged; `CLOUDFLARE_ACCOUNT_ID` remains at repository scope.
      [Verification evidence](../audits/2026-10-26-security/evidence/remediation-finding-028-2026-10-26.md);
      [secret inventory](SECRET_ROTATION.md).

Closed on the same walk, recorded here so the archived checklist's open boxes read correctly:
the `beta` environment exists with `CLOUDFLARE_API_TOKEN_BETA` and the three beta deploy
workflows succeed (latest `deploy-web-app-beta.yml` run green 2026-09-05); the `production`
environment carries its one branch-policy rule (`main` only); secret scanning and push
protection are on.

## 2. Cloudflare

- [x] **One-off Pages history cleanup completed 2026-10-26** (security FINDING-009):
      deleted 521 superseded deployments from `xivdyetools` and 239 from `xivdyetools-beta`,
      including the `v4-ui-migration` alias. Each project retains exactly its original current
      deployment; six live URL HTML hashes and CSPs are unchanged, and sampled retired URLs
      return 404. [Verification evidence](../audits/2026-10-26-security/evidence/remediation-finding-009-2026-10-26.md).
- [ ] **Automate Pages retention in R-CI** (remaining FINDING-009 work): prune superseded
      deployments after web deploys while protecting the current production/beta deployments;
      include branch-alias and hash-host probes in live-origin checks.
- [x] `xivdyetools.app` Always Use HTTPS enabled and minimum TLS raised to 1.2 on
      2026-10-26 (security FINDING-055). Fresh settings reads confirm both values;
      HTTP redirects on the five main hosts reach HTTPS 200 responses, and an
      explicit TLS probe accepts 1.2 while rejecting 1.0/1.1. See
      [verification evidence](../audits/2026-10-26-security/evidence/remediation-finding-055-2026-10-26.md).
      Include both setting readbacks and HTTP redirect probes in future live-origin checks.
- [x] **Deleted the retired `xivdyetools-universalis-proxy` worker and `xivdyetools-api-docs`
      Pages project** on 2026-10-26 (security FINDING-056). Fresh inventory and 404 responses
      confirm removal; the live docs and both current proxy URLs still return expected content.
      [Verification evidence](../audits/2026-10-26-security/evidence/remediation-finding-056-2026-10-26.md);
      both removal checklists in [DEPRECATIONS.md](../../DEPRECATIONS.md) are complete.
- [ ] **Confirm the `[[ratelimits]]` bindings on every production worker** (Worker → Settings →
      Bindings) and that the KV rate-limit namespaces are idle — the gate for the KV-fallback
      removal in §5. (Bindings were confirmed via the API on 2026-08-29 for all seven workers;
      the *idle KV* half has not been checked.)
- [ ] **Workers Logs / Logpush stay OFF until the redaction is spot-verified** (2026-08-29
      FINDING-010 / FINDING-012). The precondition is met — every `@xivdyetools/worker-kit`
      consumer has redeployed since worker-kit 1.2.0 (2026-08-30) — so the remaining step is:
      `wrangler tail` a production worker, trigger a rate-limiter fail-open, confirm the line
      carries `keyScope` (e.g. `public:ip`) and no raw IP or Discord snowflake, and only then
      decide whether to enable log retention at all.
- [ ] `presets-api` R2 preview bucket: lifecycle / cache behavior as set by FINDING-018.
- [x] api-worker's stale dev worker `xivdyetools-api-worker-dev` deleted on 2026-10-26
      (2026-10-26 security FINDING-054): absent from the live inventory, settings GET returns
      404 / 10007, and its `workers.dev` HEAD probe returns 404. See
      [verification evidence](../audits/2026-10-26-security/evidence/remediation-finding-054-2026-10-26.md).
- [ ] og-worker's dev worker is not reachable over `*.workers.dev`
      (`workers_dev = false`, FINDING-025) — confirm once in the dashboard.
- [ ] `xivdyetools-oauth-preview` / `auth-preview.xivdyetools.app` — no such worker exists in the
      account (2026-09-05); confirm the DNS record is absent too, then close.
- [ ] **One-off: clear discord-worker's legacy preference keys → prod** (2026-10-03 security
      audit, FINDING-015). Since discord-worker 5.7.2, migrating a user's v4 keys into
      `prefs:v1:<id>` deletes them, and `/preferences reset` deletes them too. Keys of users who
      never return stay, because nothing has written them since March 2026 and they have no TTL.
      After 5.7.2 is live:
  - List them with `wrangler kv key list --binding KV --env production --remote --prefix "i18n:user:"`,
    then again with `--prefix "budget:world:v1:"`.
  - For an id that already has a `prefs:v1:<id>` blob, delete its legacy keys with
    `wrangler kv key delete --binding KV --env production --remote "<key>"`.
  - For an id without one, the next command it runs migrates and deletes them. Delete whatever is
    still left after 90 days.
  - Afterwards, the legacy fallback in `@xivdyetools/bot-logic`'s `resolveUserLocale` and
    moderation-worker's `getUserLanguagePreference` can go.
- [ ] [DOMAIN_DEPRECATION.md](DOMAIN_DEPRECATION.md) Phase 4: remove the old-apex redirect from
      `apps/web-app/functions/_middleware.ts` and its README section. Phases 0–3 are done: every
      `*.xivdyetools.projectgalatine.com` custom domain was removed on 2026-10-04/05, and the
      route lines left with the 2026-10-03 security audit batch.

The og-worker WAF rate-limiting rule (FINDING-024) is **done** — deployed and active since
2026-09-01; the rule and the Free-plan constraints that shaped it are recorded in the archived
checklist §2.

## 3. Secrets

- [x] **Rotate the Discord credentials after the M-line release → prod.** Done 2026-11-16: the
      main, moderation and beta bot tokens and `DISCORD_CLIENT_SECRET`, per
      [SECRET_ROTATION.md](SECRET_ROTATION.md) §4–§5
      ([rotation log](SECRET_ROTATION.md#rotation-log)). It was hygiene, deferred from the
      2026-11-09 rotation until the M-line merges' deploys had finished green.
      The bot tokens took two resets that day: the first pass missed the GitHub copies.
- [x] Prove the GitHub `production` copies of the bot tokens set on 2026-11-16 (`DISCORD_TOKEN`,
      `MODERATION_DISCORD_TOKEN`). Done 2026-11-16 by the first push deploys after the rotation,
      so no dispatch was needed: *Register Discord commands* passed in *Deploy Discord Worker*
      [43902124023](https://github.com/FlashGalatine/xivdyetools/actions/runs/43902124023) and in
      *Deploy Moderation Worker*
      [43904550208](https://github.com/FlashGalatine/xivdyetools/actions/runs/43904550208). The
      `beta` copy (`BETA_DISCORD_TOKEN`) has not been used by a run since the rotation.
- [x] Confirm production `moderation-worker` `DISCORD_TOKEN` and `discord-worker`
      `MODERATION_BOT_TOKEN` carry the token that was reset on 2026-08-29. Superseded
      2026-11-16: the moderation bot token was reset again and all three holders were updated
      in one sitting ([rotation log](SECRET_ROTATION.md#rotation-log)).
- [ ] Any secret set with a bare `wrangler secret put` before 2026-08-21 landed on the **dev**
      worker — re-set it on production (`--env production`) per SECRET_ROTATION.md.
      2026-11-09: `wrangler secret list` on all four production workers showed every secret the
      code reads, and the four quarterly secrets were re-set there that day. The Discord
      credentials were re-set on 2026-11-16. What remains unproven is whether the older
      configuration values (`PERSPECTIVE_API_KEY`, `MODERATOR_IDS`, the channel IDs,
      `STATS_AUTHORIZED_USERS`) are current on production. Close this item after the Discord
      rotation, once those have been checked.
- [x] Rotate `BOT_SIGNING_SECRET` (all three consumers, one window) now that the v2 scheme is
      live. Done 2026-11-09 with the quarterly rotation, together with `BOT_API_SECRET`,
      `JWT_SECRET` and `INTERNAL_WEBHOOK_SECRET` ([rotation log](SECRET_ROTATION.md#rotation-log)).

## 4. Manual verification still to run

Ten-minute tails on 2026-08-29 were clean but saw ten requests in total, so none of these is
proven under load.

- [ ] `wrangler tail` each production worker for 10 minutes under real traffic: no
      `Rate limiter using KV fallback` warning, no 5xx bursts; one real bot `/preset` command to
      observe the v2-signature round trip end to end.
- [ ] oauth: login → `POST /auth/revoke` → `GET /auth/me` **and** an authenticated presets-api
      write with the same token both answer 401 (needs a browser session).
- [ ] api-worker telemetry: rows written to `xivdyetools_web_analytics` in the last 24 h are
      non-zero ([ANALYTICS_QUERIES.md](ANALYTICS_QUERIES.md) §0) — a silent zero after a web-app
      host change means the Origin allowlist needs the new host (FINDING-014).
- [ ] image-worker: an oversize PNG sent through `/swatch` is rejected at the header gate
      (FINDING-004; the worker is service-binding-only).
- [ ] presets-api preview-image purge (FINDING-018): upload a preview → `curl -I
      https://shots.xivdyetools.app/<key>` twice → `cf-cache-status: HIT`; delete it → the next
      `curl -I` is not `HIT`; the tail shows `[preview-image] cache purged`.
- [ ] web-app in-app: Swatch `.chara` import resolves gear; presets list / submit / vote; OG card
      for `/`. (Response headers incl. CSP were verified 2026-08-28.)
- [ ] moderation bot: autocomplete only for moderators; ban flow on a long CJK name
      (FINDING-006/007).
- [ ] Discord / X link-preview validators for `/`, each tool path, a preset, and the beta host.
- [ ] **Confirm presets-api migration 0015 ran in production → prod** (read-only). The
      `0015_rewrite_legacy_dead_letters.sql` rewrite is hand-run after the 2.4.0 deploy, and no
      operations page records that it ran.
  - From `apps/presets-api`: `pnpm exec wrangler d1 execute xivdyetools-presets --env production --remote --command "SELECT COUNT(*) FROM failed_notifications WHERE CASE WHEN json_valid(payload) THEN json_extract(payload, '$.preset.id') IS NOT NULL ELSE 0 END"`
  - `0` means no legacy-shape dead-letter rows remain. Anything else: run the `--file` command in
    the *Rollout* section of the [presets-api 2.4.0 changelog entry](../../apps/presets-api/CHANGELOG.md).

## 5. Code removals gated on the above

Each names the gate that must be true first. Remove with a test that proves the old path is
gone, and a CHANGELOG line.

| Remove | Where | Gate |
|---|---|---|
| **KV rate-limiter fallbacks** (`selectApiRateLimiter` KV branch, oauth `kv` backend, discord-worker / moderation-worker KV paths, the `RATE_LIMIT` KV bindings) | api-worker `middleware/rate-limit.ts`, oauth `services/rate-limit.ts`, discord-worker `services/rate-limiter.ts`, moderation-worker `middleware/rate-limit.ts`, wrangler KV bindings | one week of production logs with no fallback warning (§2 + §4) — FINDING-003/005 |
| `/api/v2/*` compat mount of the absorbed Universalis proxy | api-worker | after the proxy-domain cutover window (§2, DEPRECATIONS.md) |
| `LEGACY_FACEWEAR_ITEM_IDS` | `@xivdyetools/core` | **do not remove** — frozen compatibility map by design |

Not removals, still open from the same list: the web-app submission form does not mirror
presets-api's tag charset / control-character rules, so users see the API's 400 message
(FINDING-019/028). Closed: cross-identity (`xivauth_id`) bans (2026-10-03 FINDING-014). The
presets-api side shipped in presets-api 2.4.0 (Sprint 3: the ban check matches the acting id, JWT
`sub` and `discord_id` claim against both ban columns, and `PATCH /refresh-author` re-keys an
XIVAuth-only account's rows once it links Discord); the moderation-worker side shipped in
moderation-worker 1.8.0 (2026-10-04, Sprint 4: bans follow XIVAuth identities). The
"`/preset submit` still sends legacy itemIDs" item closed on 2026-08-29.

## 6. Recurring audits

| Audit | How | Cadence |
|---|---|---|
| Dependency advisories | nightly `pnpm audit --prod` job; manual `pnpm audit` for dev deps — drop the `vitepress>vite` override from `pnpm-workspace.yaml` once VitePress ships on Vite ≥ 6.4.3 | monthly |
| Secret scanning, full history | `gitleaks git . --config .gitleaks.toml` locally (CI scans only each push's commits); GitHub's secret-scanning dashboard | quarterly |
| Dead code | `pnpm lint:dead` root sweep (triage, not a gate — exactly 3 known findings today) + the per-workspace knip gates + `pnpm dead-code:check` | after each removal in §5 |
| i18n | the parity / order / no-hardcoded-strings / font-coverage gates in `lint` / `test`; spot-check each locale on production | each release wave |
| Bundle size | discord-worker gzip vs the 3 MiB limit (`check-bundle-size`), web-app `v4-layout` budget | every deploy (CI) |
| E2E | Playwright runs in CI since 2026-09-03; a run against production after each wave | each release wave |
| Accessibility / performance | Lighthouse + axe on the 10 tools (open 5.0 item: a11y bands) | next wave |
| Documentation | `pnpm docs:check-versions` + `pnpm docs:check-links` (CI); a fact-check sweep like [2026-09-05](../audits/2026-09-05-documentation/README.md) after any large wave | each major wave |
| Test quality | the standing review check "what source edit would make this test fail?" on touched suites | ongoing |

## 7. Accepted residual risks

- `pnpm audit` is clean (0 advisories) only because of the security overrides in
  `pnpm-workspace.yaml`, whose comments say what each one is for. Three are parent-scoped:
  `vitepress>vite` and `tsup>esbuild` (2026-08-21 FINDING-036) and `miniflare>undici`
  (2026-10-03 FINDING-025). A vitepress / tsup / wrangler upgrade that changes its own vite /
  esbuild / undici range may need them revisited. The three added on 2026-12-07 for Dependabot
  alerts #28-#32 (`cross-spawn`, `ws`, `minimatch`) are floors for a vulnerable version range
  inside one major, and all three packages are reached only through devDependencies. The `ws`
  floor patches only the copy miniflare loads from `node_modules`: wrangler 4.161.0 and its
  miniflare also carry ws 8.21.0 bundled inside their own dist files, which no override and no
  audit reaches. Those go with a wrangler release built on ws 8.23.0 or later.
- Beta surfaces share production presets-api / oauth data by design.
- stoat-worker stays parked; its abuse controls exist but it has no deploy workflow.
- discord-worker `PRIVACY_POLICY.md` states Analytics Engine retention as "3 months" — confirm
  against Cloudflare's current limits page and correct if needed (FINDING-022).
- api-worker has no second-tier / origin-aware rate limiter (API-6) and discord-worker does not
  forward a per-user key to the Universalis proxy — policy decisions, not bugs.
- web-app ships source maps (WEB-10) — MIT project, no secrets; kept for E2E coverage mapping
  and bundle bisects.
- Bot → API v2 signatures: nonce replay detection is best-effort across colos (KV is eventually
  consistent); the 60 s signature window is the primary bound (FINDING-015, closed 2026-08-29).
