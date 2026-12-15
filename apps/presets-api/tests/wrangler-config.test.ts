/**
 * wrangler.toml invariants that no source test can reach (the damage happens
 * at deploy time). Parsed with regexes — the file is small and the shapes are
 * simple (same approach as apps/api-worker/tests/wrangler-config.test.ts).
 *
 * FINDING-023 (2026-08-29 security audit): presets-api had no config-drift
 * guard at all — a bare `pnpm deploy` publishing the wrong env, `workers_dev`
 * flipping on, or a KV binding drifting from the oauth namespace it must
 * match (FINDING-013's fail-closed validateEnv only catches a *missing*
 * binding, not one silently pointed at the wrong namespace).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
// Normalise CRLF so `$` anchors line ends on a Windows checkout too.
const toml = readFileSync(join(__dirname, '..', 'wrangler.toml'), 'utf-8').replace(/\r\n/g, '\n');
// The table header at column 0.
const productionStart = toml.search(/^\[env\.production\]$/m);
const topLevel = toml.slice(0, productionStart);
const production = toml.slice(productionStart);

// oauth's wrangler.toml inverts the convention (its TOP LEVEL is production —
// see apps/oauth/CLAUDE.md) and its file interleaves top-level tables with
// `[env.development.*]` ones physically (a `[[kv_namespaces]]` block sits
// AFTER the `[env.development]` header but is still top-level — TOML table
// headers are always fully-qualified from the document root, not nested by
// physical position). Slicing this file the way we slice our own would
// silently misattribute that block, so every assertion below matches an
// exact, anchored header instead of relying on a slice boundary.
const oauthToml = readFileSync(join(__dirname, '..', '..', 'oauth', 'wrangler.toml'), 'utf-8').replace(
  /\r\n/g,
  '\n'
);

describe('wrangler.toml', () => {
  it('selects Google review in both environments and keeps credentials out of config', () => {
    expect(topLevel).toMatch(/^GOOGLE_MODERATION_ENABLED = "true"$/m);
    expect(production).toMatch(/^vars\s*=\s*\{[^\n]*GOOGLE_MODERATION_ENABLED\s*=\s*"true"/m);
    expect(toml).not.toMatch(/GOOGLE_MODERATION_(?:API_KEY|REVIEW_THRESHOLD)\s*=/);
  });

  it.each([
    ['top level', topLevel, ''],
    ['production', production, 'env\\.production\\.'],
  ])(
    'routes %s Discord notifications to the named entrypoint on the existing production service',
    (_environment, config, prefix) => {
      const services = [...config.matchAll(new RegExp(`^\\[\\[${prefix}services\\]\\]\\n([^\\[]*)`, 'gm'))];
      const discordBindings = services.filter((service) =>
        /^binding = "DISCORD_WORKER"$/m.test(service[1])
      );
      expect(discordBindings).toHaveLength(1);
      expect(discordBindings[0]?.[1]).toMatch(/^service = "xivdyetools-discord-worker"$/m);
      // C2 precedes Discord's named provider. C4 restores the named assertion.
      expect(discordBindings[0]?.[1]).toMatch(/^entrypoint = "PresetNotifications"$/m);
    }
  );

  it.each([
    ['top level', topLevel, '', 'xivdyetools-oauth-dev', '891bbbe834ba4055a06b672b589094be', '1012'],
    ['production', production, 'env\\.production\\.', 'xivdyetools-oauth', '0d6f3be3b4704e91a83e6387b9769e45', '1011'],
  ])('preserves %s service and storage targets in the named-binding cut',
    (_environment, config, prefix, oauthService, blacklistId, ratelimitNamespace) => {
      const blocks = (table: string, binding: string, key = 'binding') =>
        [...config.matchAll(new RegExp(`^\\[\\[${prefix}${table}\\]\\]\\n([^\\[]*)`, 'gm'))]
          .map(match => match[1])
          .filter(body => new RegExp(`^${key} = "${binding}"$`, 'm').test(body));
      const only = (table: string, binding: string, key = 'binding') => {
        const matches = blocks(table, binding, key);
        expect(matches).toHaveLength(1);
        return matches[0] ?? '';
      };
      const image = only('services', 'IMAGE_WORKER');
      expect(image).toMatch(/^service = "xivdyetools-image-worker"$/m);
      expect(image).not.toMatch(/^\s*entrypoint\s*=/m);
      const oauth = only('services', 'OAUTH_IDENTITY');
      expect(oauth).toMatch(new RegExp(`^service = "${oauthService}"$`, 'm'));
      expect(oauth).toMatch(/^entrypoint = "IdentityLookup"$/m);
      const database = only('d1_databases', 'DB');
      expect(database).toMatch(/^database_name = "xivdyetools-presets"$/m);
      expect(database).toMatch(/^database_id = "e17d68a1-5a44-4c88-b02b-07d053cbe321"$/m);
      expect(only('r2_buckets', 'THUMBNAILS')).toMatch(
        /^bucket_name = "xivdyetools-presets-preview-thumbnails"$/m
      );
      expect(only('kv_namespaces', 'TOKEN_BLACKLIST')).toMatch(
        new RegExp(`^id = "${blacklistId}"$`, 'm')
      );
      const limiter = only('ratelimits', 'RL_PUBLIC', 'name');
      expect(limiter).toMatch(new RegExp(`^namespace_id = "${ratelimitNamespace}"$`, 'm'));
      expect(limiter).toMatch(/^simple = \{ limit = 100, period = 60 \}$/m);
    }
  );

  it('registers the private continuity wrapper and inactive named OAuth providers in both environments', () => {
    expect(topLevel).toMatch(/^main = "src\/worker.ts"$/m);
    expect(topLevel).toMatch(/^OAUTH_SESSION_CHECK_ENABLED = "false"$/m);
    expect(production).toMatch(/^vars\s*=\s*\{[^\n]*OAUTH_SESSION_CHECK_ENABLED\s*=\s*"false"/m);
    const block=(text:string,prefix:string)=>text.match(new RegExp('^\\[\\['+prefix+'services\\]\\]\\n(?:(?!^\\[)[\\s\\S])*?binding = "OAUTH_IDENTITY"\\nservice = "([^"\\n]+)"\\nentrypoint = "([^"\\n]+)"','m'));
    expect(block(topLevel,'' )?.slice(1)).toEqual(['xivdyetools-oauth-dev','IdentityLookup']);
    expect(block(production,'env\\.production\\.')?.slice(1)).toEqual(['xivdyetools-oauth','IdentityLookup']);
  });
  it('prepares metadata moderation disabled explicitly in both environments', () => {
    const devVars = topLevel.match(/^\[vars\]\n([\s\S]*?)(?=^\[|$(?![\s\S]))/m)?.[1] ?? '';
    expect(devVars).toMatch(/^PRESET_METADATA_MODERATION_ENABLED = "false"$/m);
    expect(production).toMatch(/^vars\s*=\s*\{[^\n]*PRESET_METADATA_MODERATION_ENABLED\s*=\s*"false"/m);
  });
  it('keeps the top-level worker a routeless dev worker', () => {
    expect(productionStart).toBeGreaterThan(-1);
    const name = topLevel.match(/^name = "([^"]+)"$/m)?.[1];
    expect(name).toMatch(/-dev$/);
    expect(topLevel).toMatch(/^workers_dev = false$/m);
    expect(topLevel).not.toMatch(/^routes = \[/m);
  });

  // The retired api.xivdyetools.projectgalatine.com custom domain was removed in
  // the dashboard on 2026-10-05; a deploy would re-attach it if it were listed.
  it('routes production to xivdyetools-presets-api on api.xivdyetools.app only', () => {
    expect(production).toMatch(/^name = "xivdyetools-presets-api"$/m);
    expect(production).toMatch(/^routes = \[/m);
    const patterns = [...production.matchAll(/pattern = "([^"]+)"/g)].map((m) => m[1]);
    expect(patterns).toEqual(['api.xivdyetools.app']);
  });

  it('pins production JWT_ISSUER and ENVIRONMENT', () => {
    expect(production).toContain('JWT_ISSUER = "https://auth.xivdyetools.app"');
    expect(production).toContain('ENVIRONMENT = "production"');
  });

  /**
   * FINDING-013's production validateEnv requires TOKEN_BLACKLIST to be
   * bound, but a binding that silently points at the WRONG namespace passes
   * that check while breaking revocation cross-checking against oauth
   * (FINDING-002) and the FINDING-015 nonce replay cache. The two workers'
   * KV ids must actually agree, in both directions.
   */
  it('shares the TOKEN_BLACKLIST KV namespace with oauth (dev and production)', () => {
    const ourProdId = production.match(
      /^\[\[env\.production\.kv_namespaces\]\]\nbinding = "TOKEN_BLACKLIST"\nid = "([0-9a-f]+)"$/m
    )?.[1];
    const ourDevId = topLevel.match(
      /^\[\[kv_namespaces\]\]\nbinding = "TOKEN_BLACKLIST"\nid = "([0-9a-f]+)"$/m
    )?.[1];
    // oauth's top level IS its production env; its dev block is [env.development].
    const oauthProdId = oauthToml.match(
      /^\[\[kv_namespaces\]\]\nbinding = "TOKEN_BLACKLIST"\nid = "([0-9a-f]+)"$/m
    )?.[1];
    const oauthDevId = oauthToml.match(
      /^\[\[env\.development\.kv_namespaces\]\]\nbinding = "TOKEN_BLACKLIST"\nid = "([0-9a-f]+)"/m
    )?.[1];

    expect(ourProdId).toBe('0d6f3be3b4704e91a83e6387b9769e45');
    expect(ourDevId).toBe('891bbbe834ba4055a06b672b589094be');
    expect(ourProdId).toBe(oauthProdId);
    expect(ourDevId).toBe(oauthDevId);
  });

  it('binds a production RL_PUBLIC ratelimit', () => {
    expect(production).toMatch(/^\[\[env\.production\.ratelimits\]\]\nname = "RL_PUBLIC"$/m);
  });

  it('has no [env.preview] block', () => {
    expect(toml).not.toMatch(/^\[env\.preview\]$/m);
  });

  /**
   * FINDING-006 (2026-10-03 security audit): the retired
   * xivdyetools.projectgalatine.com origin is gone from the CORS allowlist
   * (DOMAIN_DEPRECATION Phase 1). Pin the exact production list so any
   * addition is a reviewed change.
   */
  it('pins the exact production CORS allowlist', () => {
    const additional = production.match(/ADDITIONAL_CORS_ORIGINS = "([^"]*)"/)?.[1];
    expect(additional?.split(',')).toEqual([
      'https://xiv-colorexplorer.pages.dev',
      'https://beta.xivdyetools.app',
    ]);
    expect(production).toContain('CORS_ORIGIN = "https://xivdyetools.app"');
    expect(toml).not.toMatch(/https:\/\/xivdyetools\.projectgalatine\.com/);
  });

  /**
   * FINDING-022 (2026-10-03 security audit): both privacy policies promise
   * Workers Logs are off, so the state is pinned in config in BOTH blocks and
   * no log sink may be added without updating the policies in the same change.
   */
  it('pins observability off at the top level and in production', () => {
    expect(topLevel).toMatch(/^\[observability\]\nenabled = false$/m);
    expect(production).toMatch(/^\[env\.production\.observability\]\nenabled = false$/m);
    expect(toml).not.toMatch(/^\s*enabled\s*=\s*true/m);
  });

  /**
   * The daily retention job (src/retention-job.ts) is what makes the published
   * retention periods hold; it runs in production only. A top-level trigger
   * would give the routeless dev worker a cron of its own.
   */
  it('schedules daily retention and ten-minute preview cleanup only in production', () => {
    expect(topLevel).not.toMatch(/^\[triggers\]$/m);
    expect(topLevel).not.toMatch(/^crons\s*=/m);
    expect(production).toMatch(/^\[env\.production\.triggers\]$/m);
    const crons = production.match(/^crons = \[([^\]]*)\]$/m)?.[1] ?? '';
    const entries = crons.split(',').map((s) => s.trim().replace(/^"|"$/g, ''));
    expect(entries.sort()).toEqual(['*/10 * * * *', '23 4 * * *']);
  });

  it('configures no logpush and no tail consumers', () => {
    expect(toml).not.toMatch(/^\s*logpush\s*=\s*true/m);
    expect(toml).not.toMatch(/^\s*\[\[(env\.[a-z]+\.)?tail_consumers\]\]/m);
    expect(toml).not.toMatch(/^\s*tail_consumers\s*=\s*\[\s*[^\]\s]/m);
  });
});
