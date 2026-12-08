/**
 * The production deploy's proof that the Swatch Matcher's full color mode
 * (beta only) stayed out of the bundle: no `swatch-full-color-*` chunk and no
 * file carrying the picker's `data-full-color-picker` marker. A beta build is
 * meant to have both, so it passes without being checked.
 *
 * Each case builds a small dist/ in a temp folder and runs the script as CI
 * does, through `node`, so the exit code is what is under test.
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const SCRIPT = join(dirname(fileURLToPath(import.meta.url)), 'check-full-color-absent.js');

const PRODUCTION_TITLE = '<title>XIV Dye Tools - FFXIV Dye Color Matcher</title>';
const BETA_TITLE = '<title>[BETA] XIV Dye Tools - FFXIV Dye Color Matcher</title>';

let dist;

function makeDist(title, assets) {
  writeFileSync(join(dist, 'index.html'), `<!doctype html><html><head>${title}</head></html>`);
  mkdirSync(join(dist, 'assets', 'icons'), { recursive: true });
  for (const [name, body] of Object.entries(assets)) {
    writeFileSync(join(dist, 'assets', name), body);
  }
}

function run(...args) {
  return spawnSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf-8' });
}

beforeEach(() => {
  dist = mkdtempSync(join(tmpdir(), 'full-color-absent-'));
});

afterEach(() => {
  rmSync(dist, { recursive: true, force: true });
});

describe('check-full-color-absent', () => {
  const clean = {
    'index-abc123.js': 'console.log("app")',
    'swatch-tool-def456.js': 'const mode = "data-full-color-host";',
    'index-abc123.css': 'body{}',
  };

  it('passes a clean production dist', () => {
    makeDist(PRODUCTION_TITLE, clean);
    const result = run(dist);
    expect(result.stderr).toBe('');
    expect(result.status).toBe(0);
    expect(result.stdout).toMatch(/no full color code/i);
  });

  it('fails a production dist with a swatch-full-color chunk', () => {
    makeDist(PRODUCTION_TITLE, { ...clean, 'swatch-full-color-abc.js': 'export{}' });
    const result = run(dist);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('swatch-full-color-abc.js');
  });

  it('fails a production dist whose chunk carries the picker marker', () => {
    makeDist(PRODUCTION_TITLE, {
      ...clean,
      'swatch-tool-def456.js': 'el.setAttribute("data-full-color-picker","")',
    });
    const result = run(dist);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('swatch-tool-def456.js');
    expect(result.stderr).toContain('data-full-color-picker');
  });

  it('does not read source maps, which are not the code that runs', () => {
    makeDist(PRODUCTION_TITLE, {
      ...clean,
      'swatch-tool-def456.js.map': '{"sourcesContent":["data-full-color-picker"]}',
    });
    expect(run(dist).status).toBe(0);
  });

  it('passes a beta dist that has the chunk, without checking', () => {
    makeDist(BETA_TITLE, {
      ...clean,
      'swatch-full-color-abc.js': 'el.setAttribute("data-full-color-picker","")',
    });
    const result = run(dist);
    expect(result.status).toBe(0);
    expect(result.stdout).toMatch(/beta build/i);
  });

  it('fails closed when dist/assets is missing', () => {
    writeFileSync(join(dist, 'index.html'), PRODUCTION_TITLE);
    const result = run(dist);
    expect(result.status).toBe(1);
    expect(result.stderr).toMatch(/assets/);
  });
});
