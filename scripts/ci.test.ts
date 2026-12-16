import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const script = (name: string) => fileURLToPath(new URL(name, import.meta.url));
const workflow = readFileSync(script('../.github/workflows/ci.yml'), 'utf8').replace(/\r\n/g, '\n');

test('scope uses the entire push, the PR merge first parent, or all workspaces on uncertainty', (t) => {
  const cwd = mkdtempSync(join(tmpdir(), 'ci-scope-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const git = (...args: string[]) =>
    execFileSync(
      'git',
      [
        '-c',
        'user.name=Test',
        '-c',
        'user.email=test@example.org',
        '-c',
        'commit.gpgsign=false',
        ...args,
      ],
      { cwd, encoding: 'utf8' },
    ).trim();
  const commit = (file: string) => {
    writeFileSync(join(cwd, file), file);
    git('add', file);
    git('commit', '-qm', file);
    return git('rev-parse', 'HEAD');
  };
  git('init', '-q', '--object-format=sha1', '-b', 'base');
  const before = commit('README.md');
  mkdirSync(join(cwd, 'apps/presets-api'), { recursive: true });
  const first = commit('apps/presets-api/edit.ts');
  const second = commit('docs.md');

  const scope = (event: string, sha = '') =>
    execFileSync(process.execPath, ['--experimental-strip-types', script('ci-scope.ts')], {
      cwd,
      encoding: 'utf8',
      env: { ...process.env, GITHUB_EVENT_NAME: event, PUSH_BEFORE: sha },
      stdio: ['ignore', 'pipe', 'pipe'],
    })
      .trim()
      .replace(/\r\n/g, '\n');
  const all = 'filter=*\npresets=true';
  assert.equal(scope('push', before), `filter=...[${before}]\npresets=true`);
  assert.equal(scope('push', first), `filter=...[${first}]\npresets=false`);
  for (const sha of ['', '0'.repeat(40), 'a'.repeat(40), 'invalid']) {
    assert.equal(scope('push', sha), all);
  }
  git('checkout', '-qb', 'stack', first);
  const stack = commit('sibling.md');
  assert.equal(scope('push', second), all); // non-ancestor, e.g. a force push
  git('merge', '-q', '--no-ff', '-m', 'PR merge', second);
  assert.equal(scope('pull_request', before), `filter=...[${stack}]\npresets=false`);
});

test('the preset check and all five Turbo tasks share the scope decision', () => {
  const ci = workflow.split('\n  ci:\n')[1].split(/\n  \w+:\n/)[0];
  assert.match(ci, /fetch-depth: .*github.event_name == 'push' && '0' \|\| '2'/);
  assert.match(ci, /PUSH_BEFORE: \$\{\{ github.event.before \}\}/);
  assert.match(ci, /scripts\/ci-scope\.ts >> "\$GITHUB_OUTPUT"/);
  assert.match(ci, /steps\.scope\.outputs\.presets == 'true'/);
  for (const task of ['lint', 'type-check', 'test', 'build', 'check-bundle-size']) {
    assert.ok(
      ci.includes(`run: pnpm turbo run ${task} --filter="\${{ steps.scope.outputs.filter }}"`),
      task,
    );
  }
});

function audit(scope: 'production' | 'full', status: number, input: string) {
  const result = spawnSync(
    process.execPath,
    ['--experimental-strip-types', script('ci-audit.ts'), scope, String(status)],
    { input, encoding: 'utf8' },
  );
  assert.equal(result.error, undefined);
  return result;
}

test('audit summary shows findings, validates links and preserves the scanner exit status', () => {
  const report = (high: number, critical: number) =>
    JSON.stringify({
      metadata: { vulnerabilities: { info: 0, low: 1, moderate: 0, high, critical } },
      advisories: high
        ? {
            a: {
              severity: 'critical',
              module_name: 'cross-spawn',
              github_advisory_id: 'GHSA-ghv9-86vm-4v8m',
            },
            b: { severity: 'high', github_advisory_id: 'bad](https://example.org)' },
            c: { severity: 'high' },
            d: { severity: 'high' },
          }
        : {},
    });
  const clean = audit('production', 0, report(0, 0));
  assert.equal(clean.status, 0);
  assert.match(clean.stdout, /Production.*blocking/);
  assert.match(clean.stdout, /High 0 .* Critical 0/);
  for (const mode of ['production', 'full'] as const) {
    const findings = audit(mode, 1, report(3, 1));
    assert.equal(findings.status, 1);
    assert.match(findings.stdout, /High 3 .* Critical 1/);
    assert.match(findings.stdout, /https:\/\/github.com\/advisories\/GHSA-ghv9-86vm-4v8m/);
    assert.doesNotMatch(findings.stdout, /example.org/);
    if (mode === 'full') assert.match(findings.stdout, /report only/);
  }
});

test('pnpm ignored and below-threshold counts are not blocking findings', () => {
  const report = JSON.stringify({
    metadata: { vulnerabilities: { info: 0, low: 0, moderate: 1, high: 1, critical: 0 } },
    advisories: {},
  });
  const result = audit('production', 0, report);
  assert.equal(result.status, 0);
  assert.match(result.stdout, /High 0 .* Critical 0/);
});

test('registry diagnostics expose only a safe error code and the scanner status', () => {
  const result = audit(
    'full',
    2,
    JSON.stringify({ error: { code: 'ERR_PNPM_FETCH_503', message: 'untrusted detail' } }),
  );
  assert.equal(result.status, 2);
  assert.match(result.stdout, /pnpm exit 2, ERR_PNPM_FETCH_503/);
  assert.doesNotMatch(result.stdout, /untrusted detail/);
});

test('a registry error or malformed response cannot appear clean', () => {
  for (const input of [
    'not JSON',
    '{"error":{"message":"registry unavailable"}}',
    '{"metadata":{"vulnerabilities":{"critical":0,"high":"0"}}}',
  ]) {
    const result = audit('production', 1, input);
    assert.equal(result.status, 1);
    assert.match(result.stdout, /unavailable/);
    assert.doesNotMatch(result.stdout, /High 0/);
  }
});

function step(name: string): string {
  const match = workflow.split('      - name: ').find((s) => s.startsWith(name + '\n'));
  assert.ok(match, name);
  return match;
}

test('full audit still reports after a blocking production failure', () => {
  const prod = step('Production audit');
  const full = step('Full-tree audit (report only)');
  assert.match(prod, /pnpm audit --prod --audit-level high --json/);
  assert.doesNotMatch(prod, /continue-on-error/);
  assert.match(full, /if: .* !cancelled\(\) && steps.install.outcome == 'success'/);
  assert.match(full, /pnpm audit --audit-level moderate --json/);
  assert.match(full, /continue-on-error: true/);
  for (const scan of [prod, full])
    assert.match(scan, /ci-audit\.ts .*tee -a "\$GITHUB_STEP_SUMMARY"/);
});

test('lint failure leaves independent checks enabled without masking failures', () => {
  const ready = "!cancelled() && steps.scope.outcome == 'success'";
  for (const name of [
    'Lint (affected)',
    'Type-check (affected)',
    'Type-check (scripts)',
    'Scripts self-tests (dead-code checker, knip config, docs gates)',
    'Test (affected)',
    'Build (affected)',
    'Workers Logs pinned off (all workers)',
  ]) {
    const block = step(name);
    assert.ok(block.includes('if: ${{ ' + ready + ' }}'), name);
    assert.doesNotMatch(block, /continue-on-error/);
  }
  for (const name of ['Dead-code reachability', 'Docs version tables', 'Docs relative links']) {
    assert.match(
      step(name),
      /!cancelled\(\) && steps\.scripts_types\.outcome == 'success' && steps\.scripts_tests\.outcome == 'success'/,
    );
  }
  assert.match(
    step('Check worker bundle sizes (affected)'),
    /!cancelled\(\) && steps\.build\.outcome == 'success'/,
  );
  assert.doesNotMatch(workflow, /Report bundle sizes|5242880/);
});
