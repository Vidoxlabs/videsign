'use strict';

/**
 * Docs sync, package exports, license guardrail, and open-source checklist contract.
 * Prevents README/AGENTS count drift against dist/components.manifest.json.
 */

const { test, before } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { scanPaths } = require('../scripts/check-public-safety');

const ROOT = path.join(__dirname, '..');

before(() => {
  execFileSync(process.execPath, [path.join(ROOT, 'scripts', 'generate-tokens.js')], {
    cwd: ROOT,
    stdio: 'ignore',
  });
});

test('README.md and AGENTS.md stay synchronized with dist/components.manifest.json', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'dist', 'components.manifest.json'), 'utf-8'));
  const readme = fs.readFileSync(path.join(ROOT, 'README.md'), 'utf-8');
  const agents = fs.readFileSync(path.join(ROOT, 'AGENTS.md'), 'utf-8');

  const objectCount = manifest.components.filter((c) => c.kind === 'object').length;
  const refCount = manifest.components.filter((c) => c.kind === 'reference-composition').length;

  assert.ok(readme.includes(`${manifest.componentCount} modular fragments`), `README.md missing ${manifest.componentCount} modular fragments`);
  assert.ok(readme.includes(`\`${objectCount}\` modular \`object\` blocks`), `README.md missing ${objectCount} modular object blocks`);
  assert.ok(readme.includes(`\`${refCount}\` optional \`reference-composition\` layouts`), `README.md missing ${refCount} reference-composition layouts`);
  for (const cat of manifest.categories) {
    assert.ok(readme.includes(`\`${cat}\``), `README.md missing category ${cat}`);
  }
  for (const facet of manifest.workspaceSubFacets) {
    assert.ok(readme.includes(`\`${facet}\``), `README.md missing workspace sub-facet ${facet}`);
  }
  assert.doesNotMatch(readme, /\b94 modular fragments\b/, 'README.md must not retain stale 94 count');
  assert.doesNotMatch(readme, /\b137-component\b/, 'README.md must not retain stale 137 count');

  assert.doesNotMatch(agents, /\b137-component\b/, 'AGENTS.md must not retain stale 137 count');
  for (const token of [String(manifest.componentCount), 'search_components', 'pull_component', 'npm run component:new', 'ADR-029']) {
    assert.ok(agents.includes(token), `AGENTS.md missing ${token}`);
  }
});

test('every explicit subpath target in package.json exports exists on disk', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf-8'));
  assert.ok(pkg.exports && typeof pkg.exports === 'object', 'package.json must declare exports');
  for (const [subpath, target] of Object.entries(pkg.exports)) {
    if (typeof target !== 'string' || target.includes('*')) continue;
    assert.ok(
      fs.existsSync(path.join(ROOT, target)),
      `package.json export "${subpath}" points to missing file "${target}"`,
    );
  }
});

test('MIT license, TRADEMARKS.md carve-out, package metadata, and OPEN_SOURCE_CHECKLIST.md stay in sync', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf-8'));
  const license = fs.readFileSync(path.join(ROOT, 'LICENSE'), 'utf-8');
  const trademarks = fs.readFileSync(path.join(ROOT, 'TRADEMARKS.md'), 'utf-8');
  assert.equal(pkg.license, 'MIT');
  assert.match(license, /MIT License/);
  assert.match(license, /Copyright \(c\) 2026 Vidoxlabs LLC/);
  assert.match(trademarks, /The Vidoxlabs name and mark are trademarks of Vidoxlabs LLC/);
  assert.match(trademarks, /not covered by this repository's MIT license/);

  const checklistPath = path.join(ROOT, 'OPEN_SOURCE_CHECKLIST.md');
  assert.ok(fs.existsSync(checklistPath), 'OPEN_SOURCE_CHECKLIST.md must exist');
  const checklist = fs.readFileSync(checklistPath, 'utf-8');
  assert.match(checklist, /CEO approval/i);
  assert.match(checklist, /MIT/);
  assert.deepEqual(scanPaths(['OPEN_SOURCE_CHECKLIST.md'], ROOT), { ok: true, hits: [] });

  assert.equal(pkg.bin && pkg.bin.videsign, './scripts/pull-component.js');
  assert.equal(pkg.scripts && pkg.scripts.prepack, 'npm run tokens');
  assert.ok(Array.isArray(pkg.files) && pkg.files.includes('dist/'), 'package.json files must include dist/');

  for (const rel of ['CONTRIBUTING.md', 'TRADEMARKS.md', 'consumer/astro.md', 'consumer/react.md', 'consumer/html.md']) {
    assert.ok(fs.existsSync(path.join(ROOT, rel)), `missing required release/consumer doc: ${rel}`);
    assert.deepEqual(scanPaths([rel], ROOT), { ok: true, hits: [] }, `public-safety failure in ${rel}`);
  }
});
