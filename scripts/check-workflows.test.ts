#!/usr/bin/env tsx
/**
 * Self-test for the workflow invariants BUG-152 / BUG-153 fixed. These live in
 * YAML that no unit test reads, so a revert would otherwise pass every gate.
 * Plain text matching on purpose: the repo has no YAML dependency at the root.
 *
 * @module scripts/check-workflows.test
 */
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const dir = fileURLToPath(new URL('../.github/workflows/', import.meta.url));
const read = (f: string): string => readFileSync(dir + f, 'utf8').replace(/\r\n/g, '\n');

/** Entries of the `push:` trigger's `paths:` list (comments skipped). */
function pushPaths(yaml: string): string[] {
  const lines = yaml.split('\n');
  const start = lines.findIndex((l) => /^ {2}push:\s*$/.test(l));
  if (start < 0) return [];
  const out: string[] = [];
  let inPaths = false;
  for (const line of lines.slice(start + 1)) {
    if (/^ {2}\S/.test(line) || /^\S/.test(line)) break; // next trigger or top-level key
    if (/^ {4}paths:\s*$/.test(line)) {
      inPaths = true;
      continue;
    }
    if (/^ {4}\S/.test(line)) inPaths = false;
    const m = inPaths ? /^ {6}- '?([^'#\s]+)'?/.exec(line) : null;
    if (m?.[1]) out.push(m[1]);
  }
  return out;
}

const ROOT_INPUTS = ['pnpm-lock.yaml', 'pnpm-workspace.yaml', 'turbo.json', 'tsconfig.base.json'];
const deploys = readdirSync(dir).filter((f) => /^deploy-.*\.yml$/.test(f));

test('BUG-153: the deploy workflow set is the 8 production + 3 beta files', () => {
  assert.ok(deploys.length >= 11, `found ${deploys.join(', ')}`);
});

for (const file of deploys) {
  test(`BUG-153: ${file} push.paths lists every root bundle input`, () => {
    const paths = pushPaths(read(file));
    assert.ok(paths.length > 0, 'no push.paths parsed');
    for (const input of ROOT_INPUTS) assert.ok(paths.includes(input), `${input} missing`);
  });
}

/** The beta guard job's `DEPLOY_PATHS:` value, split into pathspecs. */
function guardPaths(yaml: string): string[] {
  const value = /^ {10}DEPLOY_PATHS: (.+)$/m.exec(yaml)?.[1] ?? '';
  return value.trim().split(/\s+/).filter(Boolean);
}
/** A `push.paths` glob as the git pathspec the guard uses: `apps/x/**` is `apps/x`. */
const asPathspec = (glob: string): string => glob.replace(/\/\*\*$/, '');
/** One job's lines, from its `  <name>:` key to the next job or top-level key. */
function jobBlock(yaml: string, name: string): string {
  const lines = yaml.split('\n');
  const start = lines.findIndex((l) => new RegExp(`^ {2}${name}:\\s*(#.*)?$`).test(l));
  if (start < 0) return '';
  const end = lines.findIndex((l, i) => i > start && /^ {0,2}[A-Za-z_][\w-]*:/.test(l));
  return lines.slice(start, end < 0 ? undefined : end).join('\n');
}

test('API deployment builds the documentation once after the checks and before Wrangler', () => {
  const deploy = jobBlock(read('deploy-api-worker.yml'), 'deploy');
  // The worker's Turbo build runs VitePress too, but docs/.vitepress/dist
  // is outside Turbo's cached dist/**. Keep the explicit asset build.
  const steps = [
    ...deploy.matchAll(/^ +(?:- )?(?:(?:run|command): )?((?:pnpm|turbo|vitepress|deploy) .+)$/gm),
  ];
  assert.deepEqual(
    steps.map((m) => m[1]),
    [
      'pnpm install --frozen-lockfile',
      "pnpm turbo run build --filter='xivdyetools-api-worker^...'",
      'pnpm turbo run type-check --filter=xivdyetools-api-worker',
      'pnpm turbo run test --filter=xivdyetools-api-worker',
      'pnpm --filter xivdyetools-api-worker run build:docs',
      'deploy --env production',
    ],
  );
  const smoke = deploy.slice(deploy.indexOf('command: deploy --env production'));
  assert.match(smoke, /https:\/\/data\.xivdyetools\.app\/health/);
  assert.match(smoke, /https:\/\/developers\.xivdyetools\.app\//);
});

const betas = deploys.filter((f) => /-beta\.yml$/.test(f));

test('Beta guard: there are 3 beta deploy workflows', () => {
  assert.equal(betas.length, 3, `found ${betas.join(', ')}`);
});

// A push filter sees only the pushed commits, so merging main into a branch used
// to redeploy the shared betas; each beta workflow now runs a `changes` job that
// diffs the branch against its merge base on main. These pin that design.
for (const file of betas) {
  const yaml = read(file);

  test(`Release preparation: ${file} excludes isolated release-cut pushes`, () => {
    const push = /^ {2}push:\n([\s\S]*?)(?=^ {2}\S|^\S)/m.exec(yaml)?.[1] ?? '';
    const branches = /^ {4}branches-ignore:\n([\s\S]*?)(?=^ {4}\S)/m.exec(push)?.[1] ?? '';
    assert.match(branches, /^ {6}- 'codex\/release-cut-\*'$/m);
  });

  test(`Beta guard: ${file} guard pathspec mirrors push.paths`, () => {
    const filter = pushPaths(yaml)
      .filter((p) => !p.startsWith('!'))
      .map(asPathspec);
    assert.deepEqual([...guardPaths(yaml)].sort(), [...filter].sort());
  });

  test(`Beta guard: ${file} leaves out CLAUDE.md and README.md, last in the filter`, () => {
    const paths = pushPaths(yaml);
    const negated = paths.filter((p) => p.startsWith('!'));
    assert.deepEqual([...negated].sort(), ['!**/CLAUDE.md', '!**/README.md']);
    // GitHub reads the list in order: a positive pattern after a `!` one matches the file again.
    assert.deepEqual(paths.slice(-negated.length), negated, 'the `!` patterns must come last');
  });

  // Anchored at the step's indentation, so a commented-out or echoed copy cannot pass.
  test(`Beta guard: ${file} guard script keeps its shape`, () => {
    const changes = jobBlock(yaml, 'changes');
    assert.match(changes, /^ {10}fetch-depth: 0$/m, 'the merge base needs full history');
    assert.match(changes, /^ {10}EVENT: \$\{\{ github\.event_name \}\}$/m);
    assert.match(
      changes,
      /^ {10}if \[ "\$EVENT" = workflow_dispatch \]; then\n {12}echo "deploy=true" >> "\$GITHUB_OUTPUT"\n {12}exit 0$/m,
      'a manual run must always deploy',
    );
    assert.match(
      changes,
      /^ {10}if ! base=\$\(git merge-base origin\/main HEAD\); then\n {12}echo "::warning::.+"\n {12}echo "deploy=true" >> "\$GITHUB_OUTPUT"\n {12}exit 0$/m,
      'a branch with no merge base must deploy',
    );
    // The deploy job reads this output; a lost id or mapping skips every deploy.
    assert.match(changes, /^ {6}deploy: \$\{\{ steps\.diff\.outputs\.deploy \}\}$/m);
    assert.match(changes, /^ {8}id: diff$/m);
    // Without --quiet, git diff exits 0 and every push skips its deploy.
    const diff =
      /^ {10}if git diff --quiet "\$base" HEAD -- \$DEPLOY_PATHS ':\(exclude,glob\)\*\*\/CLAUDE\.md' ':\(exclude,glob\)\*\*\/README\.md'; then\n((?:(?: {12}.+)?\n)+) {10}else\n {12}echo "deploy=true" >> "\$GITHUB_OUTPUT"$/m.exec(
        changes,
      );
    assert.ok(diff, 'the guard diff line or its else branch changed');
    assert.match(diff[1], /^ {12}echo "deploy=false" >> "\$GITHUB_OUTPUT"$/m);
  });

  test(`Beta guard: ${file} serializes runs per ref and deploys through a shared group`, () => {
    const deploy = jobBlock(yaml, 'deploy');
    assert.match(deploy, /^ {4}needs: changes$/m);
    assert.match(deploy, /^ {4}if: needs\.changes\.outputs\.deploy == 'true'$/m);
    const shared =
      /^ {4}concurrency:\n {6}group: (deploy-[a-z-]+-beta)\n(?: {6}#.*\n)* {6}cancel-in-progress: true$/m.exec(
        deploy,
      )?.[1];
    assert.ok(shared, 'the deploy job holds no shared group with cancel-in-progress');
    assert.equal(
      shared,
      file.replace(/\.yml$/, ''),
      'the shared group is named after its own workflow',
    );
    // Per ref only: a shared workflow-level group would let a run that skips its deploy
    // cancel another branch's deploy in progress. Per ref, a newer push cancels its own
    // branch's older run, guard included, so two quick pushes no longer race to deploy.
    const top = /^concurrency:\n {2}group: (.+)\n(?: {2}#.*\n)* {2}cancel-in-progress: true$/m.exec(
      yaml,
    )?.[1];
    assert.equal(top, `${shared}-\${{ github.ref }}`, 'the workflow-level group must be per ref');
  });
}

for (const file of ['deploy-web-app.yml', 'deploy-web-app-beta.yml']) {
  test('Pages builds the app once with the target environment in ' + file, () => {
    const deploy = jobBlock(read(file), 'deploy');
    // Vite must run only after the checks, with the beta flag scoped to the final build.
    const commands = [...deploy.matchAll(/^ +run: (.* (?:build|type-check|test)\b.*)$/gm)];
    assert.deepEqual(
      commands.map((m) => m[1]),
      [
        "pnpm turbo run build --filter='xivdyetools-web-app^...'",
        'pnpm turbo run type-check --filter=xivdyetools-web-app',
        'pnpm turbo run test --filter=xivdyetools-web-app --continue',
        'pnpm --filter xivdyetools-web-app run build',
      ],
    );
    const beta = file === 'deploy-web-app-beta.yml';
    assert.equal(deploy.match(/^ +VITE_APP_ENV:/gm)?.length ?? 0, beta ? 1 : 0);
    if (beta) {
      assert.match(
        deploy,
        /run: pnpm --filter xivdyetools-web-app run build\n +env:\n +VITE_APP_ENV: beta$/m,
      );
    }
  });
}

// The image-worker hold is a repository variable read by the deploy job, so a merge
// during the hold queues no production approval. A manual dispatch must still deploy.
test('Image hold: deploy-image-worker.yml skips push runs while IMAGE_WORKER_DEPLOY_HOLD is true', () => {
  const yaml = read('deploy-image-worker.yml');
  const deploy = jobBlock(yaml, 'deploy');
  assert.match(
    deploy,
    /^ {4}if: github\.event_name == 'workflow_dispatch' \|\| vars\.IMAGE_WORKER_DEPLOY_HOLD != 'true'$/m,
  );
  assert.match(
    deploy,
    /^ {4}environment: production$/m,
    'the reviewer gate stays on the deploy job',
  );
  assert.match(yaml, /^ {2}workflow_dispatch:\s*$/m, 'a manual dispatch must remain available');
});

test('BUG-152: ci.yml cancels only superseded pull_request runs', () => {
  const yaml = read('ci.yml');
  const block = yaml.slice(yaml.indexOf('\nconcurrency:'));
  const group = /^ {2}group: (.+)$/m.exec(block)?.[1] ?? '';
  const cancel = /^ {2}cancel-in-progress: (.+)$/m.exec(block)?.[1] ?? '';
  assert.match(cancel, /github\.event_name == 'pull_request'/);
  assert.match(group, /github\.run_id/, 'non-PR runs need a group of their own');
});

test('Issue 422: both Playwright projects feed the required E2E check', () => {
  const yaml = read('ci.yml');
  const scope = jobBlock(yaml, 'browser_scope');
  const projects = jobBlock(yaml, 'playwright');
  const gate = jobBlock(yaml, 'e2e');

  assert.match(scope, /^ +if: github\.event_name != 'schedule'$/m);
  assert.match(scope, /fetch-depth: 0/);
  assert.match(scope, /persist-credentials: false/);
  assert.match(scope, /BASE: \$\{\{ github\.event\.pull_request\.base\.sha \}\}/);
  assert.match(scope, /TIP: \$\{\{ github\.event\.pull_request\.head\.sha \}\}/);
  assert.match(scope, /decision: \$\{\{ steps\.scope\.outputs\.decision \}\}/);
  assert.match(scope, /ALLOW_SKIP: \$\{\{ vars\.CI_SKIP_DOCS_E2E \}\}/);

  assert.match(projects, /^ +needs: browser_scope$/m);
  assert.match(
    projects,
    /^ +if: github\.event_name != 'schedule' && needs\.browser_scope\.outputs\.decision != 'skip'$/m,
  );
  assert.match(projects, /^ +project: \[chromium, mobile-chrome\]$/m);
  assert.match(projects, /^ +fail-fast: false$/m);
  assert.match(projects, /playwright test .*--project=\$\{\{ matrix\.project \}\}$/m);
  assert.match(projects, /chromium: \$\{\{ steps\.suite\.outputs\.chromium \}\}/);
  assert.match(projects, /mobile: \$\{\{ steps\.suite\.outputs\.mobile-chrome \}\}/);
  assert.match(projects, /echo "\$\{\{ matrix\.project \}\}=passed" >> "\$GITHUB_OUTPUT"/);
  assert.match(projects, /^ +name: playwright-report-\$\{\{ matrix\.project \}\}$/m);
  assert.doesNotMatch(projects, /^ +continue-on-error:/m);
  assert.match(projects, /--filter='xivdyetools-web-app\^\.\.\.'/);
  assert.match(projects, /E2E_SERVER.*preview/);
  assert.match(projects, /--filter=xivdyetools-web-app\.\.\./);
  assert.match(projects, /playwright install --with-deps --only-shell chromium/);
  assert.match(projects, /--global-timeout=/);
  assert.match(projects, /^ +timeout-minutes: 30$/m);
  assert.match(projects, /^ +timeout-minutes: 20$/m);
  assert.match(projects, /^ +if: failure\(\)$/m);
  assert.match(projects, /^ +retention-days: 7$/m);

  assert.match(gate, /^ +name: E2E \(Playwright, chromium\)$/m);
  assert.match(gate, /^ +needs: \[browser_scope, playwright\]$/m);
  assert.match(gate, /^ +if: always\(\) && github\.event_name != 'schedule'$/m);
  assert.match(gate, /SCOPE: \$\{\{ needs\.browser_scope\.result \}\}/);
  assert.match(gate, /DECISION: \$\{\{ needs\.browser_scope\.outputs\.decision \}\}/);
  assert.match(gate, /BROWSERS: \$\{\{ needs\.playwright\.result \}\}/);
  assert.match(gate, /DESKTOP: \$\{\{ needs\.playwright\.outputs\.chromium \}\}/);
  assert.match(gate, /MOBILE: \$\{\{ needs\.playwright\.outputs\.mobile \}\}/);
  assert.match(gate, /ALLOW_SKIP: \$\{\{ vars\.CI_SKIP_DOCS_E2E \}\}/);
});

// Exercise the actual shell blocks without a YAML parser or an Actions emulator.
function browserStep(id: string): string {
  const block = jobBlock(read('ci.yml'), id);
  const script = /        run: \|\n((?:          .*\n|\n)+)/.exec(block + '\n');
  assert.ok(script, 'missing browser step in ' + id);
  return script[1].replace(/^ {10}/gm, '');
}

const bash =
  process.platform === 'win32'
    ? resolve(
        execFileSync('git', ['--exec-path'], { encoding: 'utf8' }).trim(),
        '../../../bin/bash.exe',
      )
    : 'bash';

test('browser scope uses the complete PR diff, including deletions and both sides of moves', (t) => {
  const cwd = mkdtempSync(join(tmpdir(), 'browser-scope-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const git = (...args: string[]) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
  const write = (path: string) => {
    mkdirSync(dirname(join(cwd, path)), { recursive: true });
    writeFileSync(join(cwd, path), path);
  };
  const commit = () => {
    git('add', '-A');
    git(
      '-c',
      'user.name=Fixture',
      '-c',
      'user.email=test@example.org',
      'commit',
      '-qm',
      'fixture',
      '--no-gpg-sign',
    );
    return git('rev-parse', 'HEAD');
  };
  const script = browserStep('browser_scope');
  const decide = (base: string, tip: string, event = 'pull_request', flag = 'true') => {
    writeFileSync(join(cwd, '.git/output'), '');
    execFileSync(bash, ['-eo', 'pipefail', '-c', script], {
      cwd,
      env: {
        ...process.env,
        BASE: base,
        TIP: tip,
        ALLOW_SKIP: flag,
        GITHUB_EVENT_NAME: event,
        RUNNER_TEMP: '.git',
        GITHUB_OUTPUT: '.git/output',
        GITHUB_STEP_SUMMARY: '.git/summary',
      },
    });
    return readFileSync(join(cwd, '.git/output'), 'utf8').trim();
  };
  git('init', '-q');
  git('config', 'core.autocrlf', 'false');
  write('apps/web-app/src/code.ts');
  write('docs/old.md');
  const base = commit();
  write('AGENTS.md');
  write('CHANGELOG-laymans.md');
  write('.agents/skills/some/SKILL.md');
  write('docs/path with spaces/guide.md');
  git('rm', '-q', 'docs/old.md');
  const docs = commit();
  git('mv', 'apps/web-app/src/code.ts', 'docs/code.md');
  const moved = commit();
  write('docs/more.md');
  const stacked = commit();
  let previous = stacked;
  for (const path of [
    'pnpm-lock.yaml',
    '.github/workflows/ci.yml',
    'apps/web-app/README.md',
    'scripts/task.ts',
    'packages/core/data.json',
    'docs/generated.json',
    'README.md',
  ]) {
    write(path);
    const next = commit();
    assert.equal(decide(previous, next), 'decision=full', path);
    previous = next;
  }

  // The target branch may have moved since the PR was opened.
  assert.equal(decide(previous, docs), 'decision=full'); // empty diff
  assert.equal(decide(base, docs), 'decision=skip');
  assert.equal(decide(base, docs, 'pull_request', ''), 'decision=observe');
  assert.equal(decide(base, docs, 'push'), 'decision=full');
  assert.equal(decide(base, moved), 'decision=full');
  assert.equal(decide(base, stacked), 'decision=full');
  assert.equal(decide(moved, stacked), 'decision=skip');
  assert.equal(decide(moved, previous), 'decision=full');
  assert.equal(decide(base, base), 'decision=full');
  assert.equal(decide('', docs), 'decision=full');
  assert.equal(decide('0'.repeat(40), docs), 'decision=full');
});

test('the required E2E check rejects missing decisions, cancellations and unexpected skips', () => {
  const script = 'GITHUB_STEP_SUMMARY=/dev/null\n' + browserStep('e2e');
  for (const SCOPE of ['success', 'failure', 'cancelled', 'skipped']) {
    for (const DECISION of ['full', 'observe', 'skip', '', 'invalid']) {
      for (const BROWSERS of ['success', 'skipped', 'failure', 'cancelled']) {
        const env = {
          ...process.env,
          SCOPE,
          DECISION,
          BROWSERS,
          DESKTOP: BROWSERS === 'success' ? 'passed' : '',
          MOBILE: BROWSERS === 'success' ? 'passed' : '',
          ALLOW_SKIP: 'true',
          GITHUB_EVENT_NAME: 'pull_request',
        };
        const pass =
          SCOPE === 'success' &&
          (DECISION === 'skip'
            ? BROWSERS === 'skipped'
            : ['full', 'observe'].includes(DECISION) && BROWSERS === 'success');
        const result = spawnSync(bash, ['-eo', 'pipefail', '-c', script], { env });
        assert.equal(result.status, pass ? 0 : 1, [SCOPE, DECISION, BROWSERS].join('/'));
      }
    }
  }
  // Even a successful aggregate must provide evidence from each matrix runner.
  for (const missing of ['DESKTOP', 'MOBILE']) {
    const env = {
      ...process.env,
      SCOPE: 'success',
      DECISION: 'full',
      BROWSERS: 'success',
      DESKTOP: 'passed',
      MOBILE: 'passed',
      [missing]: '',
    };
    assert.equal(spawnSync(bash, ['-eo', 'pipefail', '-c', script], { env }).status, 1);
  }
  for (const [event, flag] of [
    ['push', 'true'],
    ['pull_request', ''],
  ]) {
    const env = {
      ...process.env,
      SCOPE: 'success',
      DECISION: 'skip',
      BROWSERS: 'skipped',
      ALLOW_SKIP: flag,
      GITHUB_EVENT_NAME: event,
    };
    assert.equal(spawnSync(bash, ['-eo', 'pipefail', '-c', script], { env }).status, 1);
  }
});
