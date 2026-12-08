/**
 * Assert that a production dist/ carries none of the Swatch Matcher's full
 * color mode, which is beta only (FULL_COLOR_MODE = APP_ENV === 'beta').
 *
 * The picker and the skin limit table load through a dynamic import() behind
 * that gate, so a production build must emit no `swatch-full-color-*` chunk,
 * and no file may carry the picker's `data-full-color-picker` marker (which
 * would mean the bundler merged the picker into a chunk that does ship).
 * Gated branches and strings inside swatch-tool itself are allowed to ship
 * unreachable; they are not looked for here.
 *
 * Runs in deploy-web-app.yml after the production build, before deploy. On a
 * beta build (dist/index.html title starts with `[BETA] `, as
 * check-beta-build.js asserts) the mode is meant to be present, so it exits 0
 * without checking. Source maps are skipped: they are not code that runs.
 *
 * Usage: node scripts/check-full-color-absent.js [distDir]   (default: ../dist)
 * Exit codes: 0 absent (or a beta build), 1 found, or dist/assets missing.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.resolve(process.argv[2] ?? path.join(__dirname, '../dist'));
const ASSETS = path.join(DIST, 'assets');

const CHUNK = /^swatch-full-color-/;
const MARKER = 'data-full-color-picker';
const CODE = /\.(?:js|mjs|css)$/;

const indexPath = path.join(DIST, 'index.html');
const html = fs.existsSync(indexPath) ? fs.readFileSync(indexPath, 'utf-8') : '';
if (/<title>\[BETA\] /.test(html)) {
  console.log('Beta build: full color mode is expected here; absence check skipped.');
  process.exit(0);
}

if (!fs.existsSync(ASSETS) || !fs.statSync(ASSETS).isDirectory()) {
  console.error(`Full color absence check FAILED: ${ASSETS} not found. Run the build first.`);
  process.exit(1);
}

/** Every file under dir, recursively, as paths relative to ASSETS. */
function listFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? listFiles(full) : [path.relative(ASSETS, full)];
  });
}

const failures = [];
for (const file of listFiles(ASSETS)) {
  const name = path.basename(file);
  if (name.endsWith('.map')) continue;
  if (CHUNK.test(name)) {
    failures.push(`${file}: a full color chunk in a production build`);
    continue;
  }
  if (CODE.test(name) && fs.readFileSync(path.join(ASSETS, file), 'utf-8').includes(MARKER)) {
    failures.push(`${file}: contains "${MARKER}", so the picker was bundled into it`);
  }
}

if (failures.length > 0) {
  console.error('Full color absence check FAILED (the mode is beta only):');
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}
console.log('Full color absence check passed: no full color code in this production build.');
