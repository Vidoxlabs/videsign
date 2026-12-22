'use strict';

/**
 * Package Tarball Integrity, Size Budget & Standalone Smoke Contract:
 *   1. Every explicit subpath in package.json `exports` and every `bin` entry
 *      is present in `npm pack --dry-run --json`.
 *   2. Forbidden directories (brand/, canon/, assets/, test/, consumer/test/,
 *      .github/) and binary/raster media extensions are strictly excluded.
 *   3. Deterministic size budgets keep unpacked <= 5 MiB and compressed <= 1.5 MiB
 *      (printing the top 5 largest files on violation).
 *   4. Extracts a real tarball into an isolated temp directory and executes the
 *      `videsign` CLI detached from the repo root.
 */

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const MAX_UNPACKED_BYTES = 5 * 1024 * 1024;
const MAX_PACKED_BYTES = 1.5 * 1024 * 1024;

const FORBIDDEN_PATH_RE = /^(?:brand|canon|assets|test|consumer\/test|\.github)\//;
const FORBIDDEN_EXT_RE = /\.(?:png|jpe?g|webp|gif|mp4|psd|fig|zip|tgz|woff2?|ttf|pdf)$/i;

function formatTopLargest(files, count = 5) {
  return [...files]
    .sort((a, b) => b.size - a.size)
    .slice(0, count)
    .map((f) => `  ${f.size} ${f.path}`)
    .join('\n');
}

test('npm pack --dry-run meets exports, forbidden-path, media, and size budget gates', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf-8'));
  const npmBin = path.join(path.dirname(process.execPath), process.platform === 'win32' ? 'npm.cmd' : 'npm');
  const tmpCache = fs.mkdtempSync(path.join(os.tmpdir(), 'videsign-npm-cache-'));

  try {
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

    const packInfo = parsed[0];
    const files = packInfo.files.map((f) => ({ path: f.path.replace(/\\/g, '/'), size: f.size }));
    const filePaths = new Set(files.map((f) => f.path));

    // 1. Exports & bin completeness
    for (const [subpath, target] of Object.entries(pkg.exports || {})) {
      if (typeof target !== 'string' || target.includes('*')) continue;
      const normalized = target.replace(/^\.\//, '');
      assert.ok(
        filePaths.has(normalized),
        `package.json export "${subpath}" -> "${normalized}" missing from npm pack tarball`,
      );
    }
    const binEntries = typeof pkg.bin === 'string' ? { [pkg.name]: pkg.bin } : (pkg.bin || {});
    for (const [binName, target] of Object.entries(binEntries)) {
      const normalized = target.replace(/^\.\//, '');
      assert.ok(filePaths.has(normalized), `package.json bin "${binName}" -> "${normalized}" missing from tarball`);
    }

    // Required generated dist artifacts and governance files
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

    // 2. Forbidden paths & binary/raster media guard
    for (const f of files) {
      assert.equal(FORBIDDEN_PATH_RE.test(f.path), false, `tarball contains forbidden path: ${f.path}`);
      assert.equal(FORBIDDEN_EXT_RE.test(f.path), false, `tarball contains forbidden binary/media file: ${f.path}`);
    }
    assert.equal(filePaths.has('preview/index.html'), false, 'catalog-only preview/index.html should be excluded from tarball');

    // 3. Deterministic size budgets
    assert.ok(
      packInfo.unpackedSize <= MAX_UNPACKED_BYTES,
      `unpackedSize ${packInfo.unpackedSize} exceeds budget ${MAX_UNPACKED_BYTES}\nTop 5 largest:\n${formatTopLargest(files)}`,
    );
    assert.ok(
      packInfo.size <= MAX_PACKED_BYTES,
      `compressed .tgz size ${packInfo.size} exceeds budget ${MAX_PACKED_BYTES}\nTop 5 largest:\n${formatTopLargest(files)}`,
    );
  } finally {
    fs.rmSync(tmpCache, { recursive: true, force: true });
  }
});

test('extracted tarball runs videsign CLI standalone detached from the repository', () => {
  const npmBin = path.join(path.dirname(process.execPath), process.platform === 'win32' ? 'npm.cmd' : 'npm');
  const tmpPackDir = fs.mkdtempSync(path.join(os.tmpdir(), 'videsign-pack-'));
  const tmpCache = path.join(tmpPackDir, 'npm-cache');
  const unpackedDir = path.join(tmpPackDir, 'unpacked');
  fs.mkdirSync(tmpCache, { recursive: true });
  fs.mkdirSync(unpackedDir, { recursive: true });

  try {
    execFileSync(npmBin, ['pack', '--pack-destination', tmpPackDir], {
      cwd: ROOT,
      encoding: 'utf-8',
      env: { ...process.env, npm_config_cache: tmpCache },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    const tgzName = fs.readdirSync(tmpPackDir).find((name) => name.endsWith('.tgz'));
    assert.ok(tgzName, 'expected npm pack to produce a .tgz archive');

    execFileSync('tar', ['-xzf', path.join(tmpPackDir, tgzName), '-C', unpackedDir], {
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    const pkgRoot = path.join(unpackedDir, 'package');
    assert.ok(fs.existsSync(pkgRoot), 'expected extracted package/ directory');

    const astroOut = execFileSync(
      process.execPath,
      ['./scripts/pull-component.js', 'pull', 'canvas-atmosphere-backdrop', '--target', 'astro'],
      { cwd: pkgRoot, encoding: 'utf-8' },
    );
    assert.match(astroOut, /^---/);
    assert.match(astroOut, /@videsign-provenance/);
    assert.ok(astroOut.length > 200);

    const kitOut = execFileSync(
      process.execPath,
      ['./scripts/pull-component.js', 'kit', 'website', '--target', 'react'],
      { cwd: pkgRoot, encoding: 'utf-8' },
    );
    assert.match(kitOut, /Kit "website" \(react/);
    assert.ok(kitOut.length > 100);

    const reactOut = execFileSync(
      process.execPath,
      ['./scripts/pull-component.js', 'pull', 'owner-approval-gate', '--target', 'react'],
      { cwd: pkgRoot, encoding: 'utf-8' },
    );
    assert.match(reactOut, /@videsign-provenance/);
    assert.match(reactOut, /export function OwnerApprovalGate\(/);
  } finally {
    fs.rmSync(tmpPackDir, { recursive: true, force: true });
  }
});
