#!/usr/bin/env tsx
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';
import type { TestContext } from 'node:test';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import {
  detectPackages,
  publishArguments,
  publishRelease,
  publishTarball,
  requireRegularFile,
  TIER_ORDER,
  verifyRelease,
  writeRelease,
} from './publish-packages.js';
import type { ReleaseOptions } from './publish-packages.js';

const workflowPath = fileURLToPath(
  new URL('../.github/workflows/publish-packages.yml', import.meta.url),
);
const workflow = (): string => readFileSync(workflowPath, 'utf8').replace(/\r\n/g, '\n');
const pinnedPnpm = ((): string => {
  const manifest = JSON.parse(
    readFileSync(new URL('../package.json', import.meta.url), 'utf8'),
  ) as { packageManager?: unknown };
  const match = /^pnpm@(\d+\.\d+\.\d+)$/.exec(String(manifest.packageManager));
  if (!match) throw new Error('packageManager must pin an exact pnpm version');
  return match[1];
})();
function job(yaml: string, name: string): string {
  return (
    new RegExp(`^  ${name}:\\n[\\s\\S]*?(?=^  [a-z][\\w-]*:|$(?![\\s\\S]))`, 'm').exec(yaml)?.[0] ??
    ''
  );
}

test('FINDING-049: build/test/pack has no publishing identity', () => {
  const build = job(workflow(), 'build');
  assert.ok(build, 'missing unprivileged build job');
  assert.doesNotMatch(build, /id-token:|environment:/);
  assert.match(build, /pnpm install --frozen-lockfile/);
  assert.match(build, /pnpm turbo run build/);
  assert.match(build, /pnpm turbo run test/);
  assert.match(build, /pnpm --filter "\$pkg" pack/);
  assert.match(build, /artifact-id: \$\{\{ steps\.upload\.outputs\.artifact-id \}\}/);
  assert.match(build, /if-no-files-found: error/);
});

test('FINDING-049: production publisher only verifies and publishes same-run tarballs', () => {
  const publish = job(workflow(), 'publish');
  assert.match(publish, /needs: \[detect, build\]/);
  assert.match(publish, /github\.ref == 'refs\/heads\/main'/);
  assert.match(publish, /environment: production/);
  assert.match(publish, /id-token: write/);
  assert.doesNotMatch(
    publish,
    /pnpm install|turbo run|tsx |cache:|registry-url:|NODE_AUTH_TOKEN|NPM_TOKEN/,
  );
  assert.match(publish, /artifact-ids: \$\{\{ needs\.build\.outputs\.artifact-id \}\}/);
  assert.match(publish, /digest-mismatch: error/);
  assert.match(publish, /ref: \$\{\{ github\.sha \}\}/);
  assert.match(publish, /persist-credentials: false/);
  assert.match(publish, /version: 11\.17\.0/);
  assert.match(publish, /run_install: false/);
  assert.match(publish, /node --experimental-strip-types .*publish-packages\.ts publish/);
  for (const action of publish.matchAll(/uses: ([^\s#]+)/g))
    assert.match(action[1], /@[0-9a-f]{40}$/);
});

test('publisher helper is reviewed source, not an artifact-supplied executable', () => {
  assert.ok(
    existsSync(fileURLToPath(new URL('./publish-packages.ts', import.meta.url))),
    'missing helper',
  );
});

test('native Node strip-types runs helper without dependencies and refuses a non-main publish', (t) => {
  const options = fixture(t, [name('types')]);
  const scripts = join(options.sourceRoot, 'scripts');
  mkdirSync(scripts);
  const helper = join(scripts, 'publish-packages.ts');
  writeFileSync(join(options.sourceRoot, 'package.json'), '{"type":"module"}');
  writeFileSync(helper, readFileSync(new URL('./publish-packages.ts', import.meta.url)));
  const env = {
    ...process.env,
    PACKAGES_JSON: JSON.stringify(options.selected),
    GITHUB_REPOSITORY: options.identity.repository,
    GITHUB_SHA: options.identity.sha,
    GITHUB_RUN_ID: options.identity.runId,
    GITHUB_RUN_ATTEMPT: options.identity.runAttempt,
    GITHUB_REF: 'refs/heads/feature',
  };
  execFileSync(
    process.execPath,
    ['--experimental-strip-types', helper, 'manifest', options.artifactRoot],
    { cwd: options.sourceRoot, env, stdio: 'pipe' },
  );
  assert.equal(verifyRelease(options).length, 1);
  assert.throws(
    () =>
      execFileSync(
        process.execPath,
        ['--experimental-strip-types', helper, 'publish', options.artifactRoot],
        { cwd: options.sourceRoot, env, stdio: 'pipe' },
      ),
    (error: unknown) => {
      assert.match(String((error as { stderr: Buffer }).stderr), /publishing requires main/);
      return true;
    },
  );
});

const name = (short: string): string => `@xivdyetools/${short}`;
const INTERNAL: Record<string, string[]> = {
  core: ['types', 'logger'],
  'worker-kit': ['logger'],
  svg: ['core', 'types'],
  'bot-logic': ['core', 'svg', 'types'],
};
type Manifest = Record<string, unknown>;
function fixture(t: TestContext, selected = TIER_ORDER): ReleaseOptions {
  const root = mkdtempSync(join(tmpdir(), 'xiv-publish-test-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const options = {
    sourceRoot: join(root, 'source'),
    artifactRoot: join(root, 'artifact'),
    selected,
    identity: { repository: 'example/project', sha: 'a'.repeat(40), runId: '123', runAttempt: '2' },
  };
  mkdirSync(options.artifactRoot);
  for (const pkg of TIER_ORDER) {
    const short = pkg.split('/')[1];
    const dir = join(options.sourceRoot, 'packages', short);
    mkdirSync(dir, { recursive: true });
    const deps = Object.fromEntries(
      (INTERNAL[short] ?? []).map((dep) => [name(dep), 'workspace:*']),
    );
    writeFileSync(
      join(dir, 'package.json'),
      JSON.stringify({ name: pkg, version: '1.2.3', dependencies: deps }),
    );
    if (selected.includes(pkg))
      pack(options, short, {
        name: pkg,
        version: '1.2.3',
        dependencies: Object.fromEntries(Object.keys(deps).map((dep) => [dep, '1.2.3'])),
      });
  }
  writeRelease(options);
  return options;
}
function pack(options: ReleaseOptions, short: string, manifest: Manifest): void {
  const stage = join(options.sourceRoot, `stage-${short}`);
  mkdirSync(join(stage, 'package'), { recursive: true });
  writeFileSync(join(stage, 'package', 'package.json'), JSON.stringify(manifest));
  writeFileSync(join(stage, 'package', 'index.js'), 'export const fixture = true;');
  execFileSync('tar', [
    '--format=ustar',
    '-czf',
    join(options.artifactRoot, `${short}.tgz`),
    '-C',
    stage,
    'package',
  ]);
}
function mutateRelease(
  options: ReleaseOptions,
  mutate: (release: Record<string, unknown>) => void,
): void {
  const path = join(options.artifactRoot, 'release.json');
  const release = JSON.parse(readFileSync(path, 'utf8')) as Record<string, unknown>;
  mutate(release);
  writeFileSync(path, JSON.stringify(release));
}
function editSource(
  options: ReleaseOptions,
  short: string,
  edit: (manifest: Manifest) => void,
): void {
  const path = join(options.sourceRoot, 'packages', short, 'package.json');
  const manifest = JSON.parse(readFileSync(path, 'utf8')) as Manifest;
  edit(manifest);
  writeFileSync(path, JSON.stringify(manifest));
}

test('detect runs the native helper without credentials, dependencies or a shell-interpolated choice', () => {
  const yaml = workflow();
  const detect = job(yaml, 'detect');
  assert.match(detect, /REQUESTED_PACKAGE: \$\{\{ inputs.package \}\}/);
  assert.match(detect, /node --experimental-strip-types scripts\/publish-packages\.ts detect/);
  assert.doesNotMatch(
    detect,
    /npm view|NOT_FOUND|id-token:|environment:|registry-url:|pnpm install/,
  );
  assert.match(detect, /persist-credentials: false/);
  assert.match(job(yaml, 'build'), /if: needs\.detect\.outputs\.count != '0'/);
  const choices = [...yaml.matchAll(/^          - '(@xivdyetools\/[^']+)'$/gm)].map((m) => m[1]);
  assert.deepEqual(choices.sort(), [...TIER_ORDER].sort());
});

function metadata(pkg: string, latest = '1.2.3', versions = [latest]) {
  return {
    name: pkg,
    'dist-tags': { latest },
    time: Object.fromEntries(versions.map((version) => [version, '2026-11-23T00:00:00Z'])),
    versions: Object.fromEntries(versions.map((version) => [version, { name: pkg, version }])),
  };
}

test('all-modified skips exact releases under other tags and preserves dependency order', async (t) => {
  const options = fixture(t, []);
  const { sourceRoot } = options;
  editSource(options, 'types', (manifest) => {
    manifest.version = '1.10.0';
  });
  const calls: string[] = [];
  const picked = await detectPackages(sourceRoot, 'all-modified', async (url, init) => {
    assert.equal(init?.redirect, 'error');
    assert.ok(init?.signal);
    const pkg = TIER_ORDER[calls.length];
    assert.equal(url, 'https://registry.npmjs.org/' + encodeURIComponent(pkg));
    calls.push(pkg);
    if (pkg === name('core')) return Response.json(metadata(pkg, '2.0.0', ['1.2.3', '2.0.0']));
    if (pkg === name('logger')) {
      return Response.json({
        ...metadata(pkg, '1.2.2', ['1.2.2', '1.2.3']),
        'dist-tags': { latest: '1.2.2', next: '1.2.3' },
      });
    }
    if (pkg === name('types')) return Response.json(metadata(pkg, '1.9.9'));
    if (pkg === name('svg')) return Response.json(metadata(pkg, '1.2.2'));
    return Response.json(metadata(pkg));
  });
  assert.deepEqual(calls, TIER_ORDER);
  assert.deepEqual(picked, [name('types'), name('svg')]);
});

test('an explicit package stays a deliberate selection and never queries the registry', async (t) => {
  const { sourceRoot } = fixture(t, []);
  const offline = async () => assert.fail('unexpected lookup');
  assert.deepEqual(await detectPackages(sourceRoot, name('core'), offline), [name('core')]);
  await assert.rejects(detectPackages(sourceRoot, name('test-utils'), offline), /unknown package/);
});

test('automatic selection stops on older or ambiguous missing versions', async (t) => {
  const options = fixture(t, []);
  for (const version of ['1.2.2', '1.3.0-beta.1', '1.3.0+build']) {
    editSource(options, 'types', (m) => {
      m.version = version;
    });
    await assert.rejects(
      detectPackages(options.sourceRoot, 'all-modified', async () =>
        Response.json(metadata(name('types'))),
      ),
      /review/i,
    );
  }
});

test('registry failures and malformed package metadata stop detection', async (t) => {
  const { sourceRoot } = fixture(t, []);
  const pkg = name('types');
  const bad = [
    ...[401, 403, 404, 429, 500, 503].map((status) => async () => new Response('', { status })),
    async () => {
      throw new DOMException('timed out', 'TimeoutError');
    },
    async () => {
      throw new TypeError('network failure');
    },
    async () => new Response('invalid JSON'),
    ...[
      {},
      metadata(name('logger')),
      metadata(pkg, '1.2.2', []),
      { ...metadata(pkg, '1.2.2'), 'dist-tags': { latest: '1.2.2', next: '1.2.3' } },
      { ...metadata(pkg, '1.2.2'), time: undefined },
      { ...metadata(pkg, '1.2.2'), time: {} },
      { ...metadata(pkg, '1.2.2'), time: metadata(pkg, '1.2.2', ['1.2.2', '1.2.3']).time },
      { ...metadata(pkg, '1.2.2'), time: null },
      { ...metadata(pkg, '1.2.2'), error: 'registry unavailable' },
      { ...metadata(pkg), versions: [] },
      { ...metadata(pkg), 'dist-tags': {} },
      { ...metadata(pkg), versions: { '1.2.3': { name: pkg, version: '1.0.0' } } },
      {
        ...metadata(pkg, '1.2.2'),
        versions: { '1.2.2': { name: name('auth'), version: '1.2.2' } },
      },
    ].map((data) => async () => Response.json(data)),
  ];
  for (const request of bad) {
    await assert.rejects(
      detectPackages(sourceRoot, 'all-modified', request),
      /@xivdyetools\/types/,
    );
  }
});

test('native detect writes both outputs only after a complete scan', (t) => {
  const { sourceRoot } = fixture(t, []);
  const scripts = join(sourceRoot, 'scripts');
  mkdirSync(scripts);
  writeFileSync(join(sourceRoot, 'package.json'), '{"type":"module"}');
  writeFileSync(
    join(scripts, 'publish-packages.ts'),
    readFileSync(new URL('./publish-packages.ts', import.meta.url)),
  );
  const output = join(sourceRoot, 'outputs');
  const stub = join(sourceRoot, 'registry.mjs');
  writeFileSync(
    stub,
    `
    globalThis.fetch = async url => {
      const name = decodeURIComponent(new URL(url).pathname.slice(1));
      if (process.env.FAIL && name.endsWith('/bot-logic')) return new Response('',{status:503});
      const version = process.env.FAIL ? '1.0.0' : '1.2.3';
      return Response.json({name, 'dist-tags': {latest: version}, versions: {[version]:{name,version}},
        time: {[version]:'2026-11-23T00:00:00Z'}});
    };
  `,
  );
  const run = (choice: string, fail = '') =>
    execFileSync(
      process.execPath,
      [
        '--experimental-strip-types',
        '--import',
        './registry.mjs',
        'scripts/publish-packages.ts',
        'detect',
      ],
      {
        cwd: sourceRoot,
        stdio: 'pipe',
        env: { ...process.env, REQUESTED_PACKAGE: choice, GITHUB_OUTPUT: output, FAIL: fail },
      },
    );
  assert.throws(() => run('all-modified', 'yes'), /bot-logic/);
  assert.equal(existsSync(output), false);
  run('all-modified');
  assert.equal(readFileSync(output, 'utf8'), 'packages=[]\ncount=0\n');
  run(name('types'));
  assert.equal(
    readFileSync(output, 'utf8'),
    'packages=[]\ncount=0\npackages=["@xivdyetools/types"]\ncount=1\n',
  );
});

test('verified handoff preserves dependency tiers and exact rewritten workspace versions', (t) => {
  const options = fixture(t, [...TIER_ORDER].reverse());
  const packages = verifyRelease(options);
  assert.deepEqual(
    packages.map((pkg) => pkg.name),
    TIER_ORDER,
  );
  assert.deepEqual(packages.find((pkg) => pkg.name === name('svg'))?.internalDependencies, {
    [name('core')]: '1.2.3',
    [name('types')]: '1.2.3',
  });
});

for (const field of ['repository', 'sha', 'runId', 'runAttempt']) {
  test(`rejects artifact from a different ${field}`, (t) => {
    const options = fixture(t, [name('types')]);
    mutateRelease(options, (release) => {
      release[field] = 'wrong';
    });
    assert.throws(() => verifyRelease(options), new RegExp(`release ${field} mismatch`));
  });
}

test('rejects corrupt tarball before invoking any publishing operation', async (t) => {
  const options = fixture(t, [name('types')]);
  writeFileSync(join(options.artifactRoot, 'types.tgz'), 'corruption');
  let calls = 0;
  await assert.rejects(
    publishRelease(options, {
      queryExactVersion: async () => {
        calls++;
        return true;
      },
      publishTarball: async () => {
        calls++;
      },
    }),
    /digest mismatch/,
  );
  assert.equal(calls, 0);
});

for (const [label, manifest] of [
  ['name', { name: name('logger'), version: '1.2.3' }],
  ['version', { name: name('types'), version: '9.9.9' }],
  ['private', { name: name('types'), version: '1.2.3', private: true }],
  [
    'publishConfig',
    {
      name: name('types'),
      version: '1.2.3',
      publishConfig: { registry: 'https://attacker.invalid/' },
    },
  ],
] as const) {
  test(`rejects packed ${label} mismatch even with matching builder hashes`, (t) => {
    const options = fixture(t, [name('types')]);
    pack(options, 'types', manifest);
    writeRelease(options);
    assert.throws(() => verifyRelease(options), new RegExp(label));
  });
}

test('verifies every archive before publishing even the first package', async (t) => {
  const options = fixture(t, [name('types'), name('logger')]);
  pack(options, 'logger', { name: name('logger'), version: '9.9.9' });
  writeRelease(options);
  let calls = 0;
  await assert.rejects(
    publishRelease(options, {
      queryExactVersion: async () => true,
      publishTarball: async () => {
        calls++;
      },
    }),
    /version mismatch/,
  );
  assert.equal(calls, 0);
});

for (const [key, value] of Object.entries({
  registry: 'https://attacker.invalid/',
  tag: 'evil',
  directory: '../../outside',
  provenance: false,
  access: 'restricted',
})) {
  test(`rejects artifact-controlled publishConfig.${key}`, (t) => {
    const options = fixture(t, [name('types')]);
    pack(options, 'types', {
      name: name('types'),
      version: '1.2.3',
      publishConfig: { [key]: value },
    });
    writeRelease(options);
    assert.throws(() => verifyRelease(options), /unexpected publishConfig/);
  });
}

test('rejects packed pnpm config and permits reviewed packed exports override', (t) => {
  const options = fixture(t, [name('types')]);
  pack(options, 'types', {
    name: name('types'),
    version: '1.2.3',
    pnpm: { config: { registry: 'https://attacker.invalid/' } },
  });
  writeRelease(options);
  assert.throws(() => verifyRelease(options), /unexpected packed pnpm config/);
  const exports = { '.': './dist/index.js' };
  editSource(options, 'types', (source) => {
    source.publishConfig = { exports };
  });
  pack(options, 'types', { name: name('types'), version: '1.2.3', exports });
  writeRelease(options);
  assert.equal(verifyRelease(options).length, 1);
  pack(options, 'types', {
    name: name('types'),
    version: '1.2.3',
    exports: { '.': './unexpected.js' },
  });
  writeRelease(options);
  assert.throws(() => verifyRelease(options), /override mismatch/);
});

test('rejects duplicate packed manifests', (t) => {
  const options = fixture(t, [name('types')]);
  const manifest = JSON.stringify({ name: name('types'), version: '1.2.3' });
  // GNU tar may encode a repeated filesystem path as a hardlink. Construct two
  // regular members so this fixture reaches manifest uniqueness on every OS.
  writeFileSync(
    join(options.artifactRoot, 'types.tgz'),
    gzipSync(
      Buffer.concat([
        tarMember('package/package.json', manifest, '0'),
        tarMember('package/package.json', manifest, '0'),
        Buffer.alloc(1024),
      ]),
    ),
  );
  writeRelease(options);
  assert.throws(() => verifyRelease(options), /expected one normalized packed package.json/);
});

function tarMember(path: string, content: string, kind = '0', target = '', prefix = ''): Buffer {
  const data = Buffer.from(content);
  const header = Buffer.alloc(512);
  header.write(path, 0, 100);
  for (const [offset, length, value] of [
    [100, 8, 0o644],
    [108, 8, 0],
    [116, 8, 0],
    [124, 12, data.length],
    [136, 12, 0],
  ]) {
    header.write(value.toString(8).padStart(length - 1, '0') + '\0', offset, length);
  }
  header.fill(32, 148, 156);
  header.write(kind, 156, 1);
  header.write(target, 157, 100);
  header.write('ustar\0', 257, 6);
  header.write('00', 263, 2);
  header.write(prefix, 345, 155);
  header.write(
    [...header]
      .reduce((sum, byte) => sum + byte, 0)
      .toString(8)
      .padStart(6, '0') + '\0 ',
    148,
    8,
  );
  return Buffer.concat([header, data, Buffer.alloc((512 - (data.length % 512)) % 512)]);
}

test('accepts canonical directory suffixes and USTAR prefix names', (t) => {
  const options = fixture(t, [name('types')]);
  writeFileSync(
    join(options.artifactRoot, 'types.tgz'),
    gzipSync(
      Buffer.concat([
        tarMember('package/', '', '5'),
        tarMember(
          'package/package.json',
          JSON.stringify({ name: name('types'), version: '1.2.3' }),
        ),
        tarMember('package/dist/', '', '5'),
        tarMember('index.js', 'export {};', '0', '', 'package/dist'),
        Buffer.alloc(1024),
      ]),
    ),
  );
  writeRelease(options);
  assert.equal(verifyRelease(options).length, 1);
});

test('rejects alias hidden in USTAR prefix and repeated directory slash', (t) => {
  const options = fixture(t, [name('types')]);
  for (const member of [
    tarMember('package.json', '{}', '0', '', 'package/.'),
    tarMember('package//', '', '5'),
  ]) {
    writeFileSync(
      join(options.artifactRoot, 'types.tgz'),
      gzipSync(
        Buffer.concat([
          tarMember(
            'package/package.json',
            JSON.stringify({ name: name('types'), version: '1.2.3' }),
          ),
          member,
          Buffer.alloc(1024),
        ]),
      ),
    );
    writeRelease(options);
    assert.throws(() => verifyRelease(options), /noncanonical archive path/);
  }
});
function tarWithSpecialEntry(type: string): Buffer {
  return gzipSync(
    Buffer.concat([
      tarMember('package/package.json', JSON.stringify({ name: name('types'), version: '1.2.3' })),
      tarMember('package/link', '', type, '../../outside'),
      Buffer.alloc(1024),
    ]),
  );
}

for (const alias of ['package/./package.json', 'package//package.json', './package/package.json']) {
  for (const beforeGood of [false, true]) {
    test(`rejects aliased manifest ${alias} ${beforeGood ? 'before' : 'after'} the good manifest`, async (t) => {
      const options = fixture(t, [name('types')]);
      const good = tarMember(
        'package/package.json',
        JSON.stringify({ name: name('types'), version: '1.2.3' }),
      );
      const evil = tarMember(
        alias,
        JSON.stringify({
          name: name('types'),
          version: '1.2.3',
          publishConfig: { registry: 'https://attacker.invalid/' },
        }),
      );
      const archive = gzipSync(
        Buffer.concat([
          ...(beforeGood ? [evil, good] : [good, evil]),
          tarMember('package/README.md', 'end'),
          Buffer.alloc(1024),
        ]),
      );
      writeFileSync(join(options.artifactRoot, 'types.tgz'), archive);
      writeRelease(options);
      let publishCalls = 0;
      await assert.rejects(
        publishRelease(options, {
          queryExactVersion: async () => true,
          publishTarball: async () => {
            publishCalls++;
          },
        }),
        /noncanonical archive path|expected one normalized packed package.json/,
      );
      assert.equal(publishCalls, 0);
    });
  }
}

test('rejects nonzero tar content after the first end marker, within one gzip member', (t) => {
  const options = fixture(t, [name('types')]);
  const good = tarMember(
    'package/package.json',
    JSON.stringify({ name: name('types'), version: '1.2.3' }),
  );
  const evil = tarMember(
    'package/package.json',
    JSON.stringify({
      name: name('types'),
      version: '1.2.3',
      publishConfig: { registry: 'https://attacker.invalid/' },
    }),
  );
  writeFileSync(
    join(options.artifactRoot, 'types.tgz'),
    gzipSync(Buffer.concat([good, Buffer.alloc(1024), evil, Buffer.alloc(1024)])),
  );
  writeRelease(options);
  assert.throws(() => verifyRelease(options), /nonzero data after archive end/);
});

test('rejects a second gzip member containing a second tar archive', (t) => {
  const options = fixture(t, [name('types')]);
  const good = gzipSync(
    Buffer.concat([
      tarMember('package/package.json', JSON.stringify({ name: name('types'), version: '1.2.3' })),
      Buffer.alloc(1024),
    ]),
  );
  const evil = gzipSync(
    Buffer.concat([
      tarMember(
        'package/package.json',
        JSON.stringify({
          name: name('types'),
          version: '1.2.3',
          publishConfig: { registry: 'https://attacker.invalid/' },
        }),
      ),
      Buffer.alloc(1024),
    ]),
  );
  writeFileSync(join(options.artifactRoot, 'types.tgz'), Buffer.concat([good, evil]));
  writeRelease(options);
  assert.throws(() => verifyRelease(options), /nonzero data after archive end/);
});

for (const [label, kind] of [
  ['PAX local', 'x'],
  ['PAX global', 'g'],
  ['GNU long name', 'L'],
  ['GNU long link', 'K'],
]) {
  test(`rejects unsupported ${label} archive metadata`, (t) => {
    const options = fixture(t, [name('types')]);
    writeFileSync(
      join(options.artifactRoot, 'types.tgz'),
      gzipSync(
        Buffer.concat([
          tarMember('package/metadata', '35 path=package/package.json\n', kind),
          tarMember(
            'package/package.json',
            JSON.stringify({ name: name('types'), version: '1.2.3' }),
          ),
          Buffer.alloc(1024),
        ]),
      ),
    );
    writeRelease(options);
    assert.throws(() => verifyRelease(options), /unsupported archive entry/);
  });
}

for (const [label, type] of [
  ['symlink', '2'],
  ['hardlink', '1'],
  ['FIFO', '6'],
]) {
  test(`rejects path-safe archive ${label} entries before publishing`, (t) => {
    const options = fixture(t, [name('types')]);
    writeFileSync(join(options.artifactRoot, 'types.tgz'), tarWithSpecialEntry(type));
    writeRelease(options);
    assert.throws(() => verifyRelease(options), /unsupported archive entry/);
  });
}

for (const section of ['dependencies', 'peerDependencies', 'optionalDependencies']) {
  test(`rejects wrong or unreplaced workspace version in ${section}`, (t) => {
    const options = fixture(t, [name('types')]);
    editSource(options, 'types', (source) => {
      source[section] = { [name('logger')]: 'workspace:*' };
    });
    for (const spec of ['workspace:*', '9.9.9']) {
      pack(options, 'types', {
        name: name('types'),
        version: '1.2.3',
        [section]: { [name('logger')]: spec },
      });
      writeRelease(options);
      assert.throws(() => verifyRelease(options), new RegExp(`packed ${section} mismatch`));
    }
  });
}

test('rejects unexpected files, duplicate selections, unknown packages, and path changes', (t) => {
  const options = fixture(t, [name('types')]);
  assert.throws(
    () => verifyRelease({ ...options, selected: [name('types'), name('types')] }),
    /duplicate/,
  );
  assert.throws(() => verifyRelease({ ...options, selected: [name('test-utils')] }), /unknown/);
  mutateRelease(options, (release) => {
    (release.packages as Manifest[])[0].filename = '../types.tgz';
  });
  assert.throws(() => verifyRelease(options), /entry\/digest mismatch/);
  writeRelease(options);
  writeFileSync(join(options.artifactRoot, 'attacker.ts'), 'throw new Error("must not run");');
  assert.throws(() => verifyRelease(options), /unexpected artifact files/);
});

test('rejects symlink tarballs', (t) => {
  const options = fixture(t, [name('types')]);
  const path = join(options.artifactRoot, 'types.tgz');
  const target = join(options.sourceRoot, 'elsewhere');
  if (process.platform === 'win32') mkdirSync(target);
  else writeFileSync(target, readFileSync(path));
  rmSync(path);
  // Junctions need no Developer Mode/admin privileges on Windows; both are
  // non-regular entries and must be rejected before any read follows the link.
  try {
    symlinkSync(target, path, process.platform === 'win32' ? 'junction' : 'file');
  } catch (error) {
    if (process.platform !== 'win32' || (error as NodeJS.ErrnoException).code !== 'EPERM')
      throw error;
    t.diagnostic(
      'Sandbox forbids junctions: exercise injected lstat link verdict plus real non-regular entry',
    );
    assert.throws(
      () => requireRegularFile(path, 100, () => ({ isFile: () => false, size: 1 })),
      /not a regular file/,
    );
    mkdirSync(path);
  }
  assert.throws(() => verifyRelease(options), /not a regular file/);
});

test('core publish failure blocks svg and bot-logic transitively but worker-kit still publishes', async (t) => {
  const options = fixture(t);
  const calls: string[] = [];
  const result = await publishRelease(options, {
    queryExactVersion: async () => {
      assert.fail('all dependencies are selected');
    },
    publishTarball: async (tarball) => {
      calls.push(tarball);
      if (tarball.endsWith('core.tgz')) throw new Error('mock registry failure');
    },
  });
  assert.deepEqual(result.failed, [name('core')]);
  assert.deepEqual(result.skipped, [name('svg'), name('bot-logic')]);
  assert.deepEqual(result.published, ['types', 'logger', 'auth', 'worker-kit'].map(name));
  assert.equal(calls.length, 5);
});

test('single package queries exact outside-run versions; missing dependency skips publish', async (t) => {
  const options = fixture(t, [name('core')]);
  const queries: [string, string][] = [];
  const result = await publishRelease(options, {
    queryExactVersion: async (dep, version) => {
      queries.push([dep, version]);
      return dep !== name('logger');
    },
    publishTarball: async () => {
      assert.fail('unavailable dependency must block');
    },
  });
  assert.deepEqual(queries, [
    [name('types'), '1.2.3'],
    [name('logger'), '1.2.3'],
  ]);
  assert.deepEqual(result.skipped, [name('core')]);
});

test('registry lookup failure blocks dependent but permits unrelated selected package', async (t) => {
  const options = fixture(t, [name('core'), name('auth')]);
  const result = await publishRelease(options, {
    queryExactVersion: async () => {
      throw new Error('mock offline');
    },
    publishTarball: async () => {},
  });
  assert.deepEqual(result.published, [name('auth')]);
  assert.deepEqual(result.skipped, [name('core')]);
});

test('dev-only workspace dependencies do not block publishing', async (t) => {
  const options = fixture(t, [name('types')]);
  editSource(options, 'types', (source) => {
    source.devDependencies = { [name('test-utils')]: 'workspace:*' };
  });
  const result = await publishRelease(options, {
    queryExactVersion: async () => {
      assert.fail('dev dependencies must not be queried');
    },
    publishTarball: async () => {},
  });
  assert.deepEqual(result.published, [name('types')]);
});

test('empty selection is a no-op and a valid single package publishes once', async (t) => {
  for (const selected of [[], [name('types')]]) {
    const options = fixture(t, selected);
    let calls = 0;
    const result = await publishRelease(options, {
      queryExactVersion: async () => true,
      publishTarball: async () => {
        calls++;
      },
    });
    assert.equal(calls, selected.length);
    assert.deepEqual(result.published, selected);
  }
});

test('publish arguments force native pnpm tarball publishing with lifecycle scripts disabled', () => {
  const args = publishArguments('fixture.tgz');
  assert.equal(args[0], 'publish');
  assert.equal(args[1], resolve('fixture.tgz'));
  for (const option of [
    '--ignore-scripts',
    '--provenance',
    '--no-git-checks',
    '--registry=https://registry.npmjs.org/',
  ])
    assert.ok(args.includes(option));
  assert.ok(args.includes('--access') && args.includes('public'));
});

test('publisher runtime imports only Node built-ins', () => {
  const source = readFileSync(new URL('./publish-packages.ts', import.meta.url), 'utf8');
  const imports = [...source.matchAll(/from ['"]([^'"]+)['"]/g)].map((match) => match[1]);
  assert.ok(imports.length > 5);
  assert.ok(imports.every((specifier) => specifier.startsWith('node:')));
  assert.match(source, /mkdtempSync\(join\(tmpdir\(\), 'xivdyetools-publish-'\)\)/);
  assert.match(source, /file: 'pnpm', prefix: \[\]/);
  assert.match(source, /\.\.\.publishArguments\(tarball\)/);
});

test('pnpm pin agrees across packageManager, the publisher and the publish workflow', () => {
  const source = readFileSync(new URL('./publish-packages.ts', import.meta.url), 'utf8');
  assert.equal(
    /const PNPM_VERSION = '([^']+)'/.exec(source)?.[1],
    pinnedPnpm,
    'bump PNPM_VERSION in scripts/publish-packages.ts together with packageManager',
  );
  const pins = [...workflow().matchAll(/^\s+version: (\S+)\s*$/gm)].map((match) => match[1]);
  assert.ok(pins.length > 0, 'publish-packages.yml must pin the pnpm/action-setup version');
  assert.deepEqual(
    [...new Set(pins)],
    [pinnedPnpm],
    'bump the pnpm/action-setup version in publish-packages.yml together with packageManager',
  );
});

// Not hermetic by design: this runs the real `pnpm publish --provenance --dry-run` and fails
// closed when the installed pnpm drifts from the pinned version.
test('local pnpm dry-run cannot execute packed lifecycle hooks', async (t) => {
  let pnpmJs = process.env.PUBLISH_TEST_PNPM_JS;
  if (process.platform === 'win32' && !pnpmJs) {
    const home = process.env.PNPM_HOME ?? join(homedir(), 'AppData', 'Local', 'pnpm');
    const versions = join(home, '.tools', 'pnpm');
    const candidates = [join(home, 'node_modules', 'pnpm', 'bin', 'pnpm.cjs')];
    if (existsSync(versions)) {
      for (const version of readdirSync(versions).filter((value) =>
        new RegExp(`^${pinnedPnpm.replace(/\./g, '\\.')}(?:_|$)`).test(value),
      )) {
        candidates.push(join(versions, version, 'node_modules', 'pnpm', 'bin', 'pnpm.cjs'));
      }
    }
    pnpmJs = candidates.find((path) => existsSync(path));
    assert.ok(
      pnpmJs,
      `set PUBLISH_TEST_PNPM_JS to pnpm ${pinnedPnpm} bin/pnpm.cjs for the local dry-run (Windows has no PATH shim it can exec directly)`,
    );
  }
  const options = fixture(t, [name('types')]);
  const sentinel = join(options.sourceRoot, 'lifecycle-executed');
  const script = `node -e "require('node:fs').writeFileSync(${JSON.stringify(sentinel).replace(/"/g, '\\"')}, 'ran')"`;
  const hooks = [
    'prepublishOnly',
    'prepublish',
    'prepack',
    'prepare',
    'postpack',
    'publish',
    'postpublish',
  ];
  pack(options, 'types', {
    name: '@xivdyetools/lifecycle-fixture-never-publish',
    version: '0.0.0',
    scripts: Object.fromEntries(hooks.map((hook) => [hook, script])),
  });
  await publishTarball(
    join(options.artifactRoot, 'types.tgz'),
    true,
    pnpmJs ? { file: process.execPath, prefix: [pnpmJs] } : { file: 'pnpm', prefix: [] },
  );
  assert.equal(existsSync(sentinel), false);
});

test('rejects malformed tarball even when its builder hash matches', (t) => {
  const options = fixture(t, [name('types')]);
  writeFileSync(join(options.artifactRoot, 'types.tgz'), 'not an archive');
  writeRelease(options);
  assert.throws(() => verifyRelease(options));
  // Keep crypto in the fixture surface: the verification above must not be a
  // digest-only check that accepts arbitrary bytes with a freshly supplied hash.
  const release = JSON.parse(readFileSync(join(options.artifactRoot, 'release.json'), 'utf8'));
  assert.equal(
    release.packages[0].sha256,
    createHash('sha256').update('not an archive').digest('hex'),
  );
});
