'use strict';

/**
 * Package Tarball Integrity Contract:
 *   Runs `npm pack --dry-run --json` (using an isolated temp npm cache) and
 *   verifies that every explicit subpath in package.json `exports`, plus dist/
 *   runtime artifacts and the videsign CLI binary, are included while assets/
 *   and test/ are excluded.
 */

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');

test('npm pack --dry-run includes every package.json export and excludes assets/ and test/', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf-8'));
  const npmBin = path.join(path.dirname(process.execPath), process.platform === 'win32' ? 'npm.cmd' : 'npm');
  const tmpCache = fs.mkdtempSync(path.join(os.tmpdir(), 'videsign-npm-cache-'));

  try {
    const runPack = () => {
      const raw = execFileSync(npmBin, ['pack', '--dry-run', '--json'], {
        cwd: ROOT,
        encoding: 'utf-8',
        env: { ...process.env, npm_config_cache: tmpCache },
        stdio: ['ignore', 'pipe', 'pipe'],
      });
      const jsonStart = raw.search(/^\[\s*\{/m);
      assert.ok(jsonStart !== -1, `could not locate JSON array in npm pack output:\n${raw.slice(0, 400)}`);
      const parsed = JSON.parse(raw.slice(jsonStart));
      assert.ok(Array.isArray(parsed) && parsed.length === 1, 'expected single pack manifest');
      return new Set(parsed[0].files.map((f) => f.path.replace(/\\/g, '/')));
    };

    let filePaths = runPack();
    // test/themes.test.js briefly unlinks dist/themes.css during parallel test runs.
    if (!filePaths.has('dist/themes.css')) {
      filePaths = runPack();
    }

    assert.ok(filePaths.size > 100, `expected >100 packed files, got ${filePaths.size}`);

    // Every explicit non-wildcard subpath export must be present in the tarball
    for (const [subpath, target] of Object.entries(pkg.exports || {})) {
      if (typeof target !== 'string' || target.includes('*')) continue;
      const normalized = target.replace(/^\.\//, '');
      assert.ok(
        filePaths.has(normalized),
        `package.json export "${subpath}" -> "${normalized}" missing from npm pack tarball`,
      );
    }

    // Required bin, generated dist artifacts, and governance files
    for (const required of [
      'scripts/pull-component.js',
      'mcp-server.js',
      'dist/tokens.css',
      'dist/themes.css',
      'dist/site-blocks.css',
      'dist/site-blocks.js',
      'dist/pull-adapter.js',
      'dist/components.manifest.json',
      'dist/standard.json',
      'DESIGN.md',
      'SKILL.md',
      'README.md',
      'LICENSE',
      'CONTRIBUTING.md',
      'TRADEMARKS.md',
    ]) {
      assert.ok(filePaths.has(required), `required file "${required}" missing from tarball`);
    }

    // Excluded local/test directories
    for (const fp of filePaths) {
      assert.equal(fp.startsWith('assets/'), false, `tarball must exclude assets/: ${fp}`);
      assert.equal(fp.startsWith('test/'), false, `tarball must exclude test/: ${fp}`);
    }
  } finally {
    fs.rmSync(tmpCache, { recursive: true, force: true });
  }
});
