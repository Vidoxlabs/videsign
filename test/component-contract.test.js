'use strict';

/**
 * ADR-029 Canonical Component Contract verification:
 *   1. scripts/new-component.js scaffolds a compliant fragment, registers it in
 *      copied lib/design-studio.js and preview/index.html, creates a contract test
 *      stub, and passes lintFragment() cleanly in an isolated temp workspace.
 *   2. Extended scripts/lint-preview.js checks enforce valid token references,
 *      ARIA contracts, redundant nested frame detection, and DESIGN.md tonal
 *      WCAG contrast verification.
 */

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');

const { scaffoldComponent } = require('../scripts/new-component');
const { lintFragment, lintDesignTokenContrast } = require('../scripts/lint-preview');
const { parseFrontMatter } = require('../scripts/generate-tokens');

const ROOT = path.join(__dirname, '..');

test('scripts/new-component.js scaffolds a compliant component in an isolated workspace', () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'videsign-scaffold-'));
  try {
    fs.mkdirSync(path.join(tmpRoot, 'preview'), { recursive: true });
    fs.mkdirSync(path.join(tmpRoot, 'lib'), { recursive: true });
    fs.mkdirSync(path.join(tmpRoot, 'test'), { recursive: true });
    fs.copyFileSync(path.join(ROOT, 'lib', 'design-studio.js'), path.join(tmpRoot, 'lib', 'design-studio.js'));
    fs.copyFileSync(path.join(ROOT, 'preview', 'index.html'), path.join(tmpRoot, 'preview', 'index.html'));

    const res = scaffoldComponent({
      id: 'sample-release-note',
      category: 'agent-workspace',
      subFacet: 'governance-gates',
      title: 'Sample release note',
      surfaces: ['workspace', 'docs'],
      consumers: ['bloom', 'docs'],
      summary: 'Compact release note fixture for contract verification.',
    }, tmpRoot);

    assert.equal(res.spec.id, 'sample-release-note');
    assert.equal(res.spec.tier, 'governance-gates');
    assert.ok(fs.existsSync(path.join(tmpRoot, 'preview', 'sample-release-note.html')));
    assert.ok(fs.existsSync(path.join(tmpRoot, 'test', 'sample-release-note.contract.test.js')));

    const frag = fs.readFileSync(path.join(tmpRoot, 'preview', 'sample-release-note.html'), 'utf-8');
    assert.deepEqual(lintFragment('sample-release-note.html', frag), []);
    assert.match(frag, /@videsign-contract/);

    const updatedStudio = fs.readFileSync(path.join(tmpRoot, 'lib', 'design-studio.js'), 'utf-8');
    assert.ok(updatedStudio.includes("id: 'sample-release-note'"));
    assert.ok(updatedStudio.includes("subFacet: 'governance-gates'"));

    const updatedIndex = fs.readFileSync(path.join(tmpRoot, 'preview', 'index.html'), 'utf-8');
    assert.ok(updatedIndex.includes("file: 'sample-release-note.html'"));
    assert.ok(updatedIndex.includes("tier: 'governance-gates'"));
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test('ADR-029 linter catches unknown tokens, ARIA omissions, redundant nested frames, and low tonal contrast', () => {
  const badToken = lintFragment('bad-token.html', '<div class="text-text-content-primary-base" data-x="--vi-colors-not-real-token">OK</div>');
  assert.ok(badToken.some((p) => /--vi-colors-not-real-token/.test(p)), `expected unknown token error, got: ${badToken.join('; ')}`);

  const badImg = lintFragment('bad-img.html', '<img src="{ASSET_BASE}/sample.png" />');
  assert.ok(badImg.some((p) => /alt/i.test(p)), `expected missing alt error, got: ${badImg.join('; ')}`);

  const badTablist = lintFragment('bad-tablist.html', '<div role="tablist" aria-label="Tabs"><span>No tab</span></div>');
  assert.ok(badTablist.some((p) => /tablist/i.test(p)), `expected tablist error, got: ${badTablist.join('; ')}`);

  const badSwitch = lintFragment('bad-switch.html', '<button type="button" role="switch">Toggle</button>');
  assert.ok(badSwitch.some((p) => /aria-checked/i.test(p)), `expected switch error, got: ${badSwitch.join('; ')}`);

  const badDialog = lintFragment('bad-dialog.html', '<div role="dialog"><p>Body</p></div>');
  assert.ok(badDialog.some((p) => /aria-label/i.test(p)), `expected dialog label error, got: ${badDialog.join('; ')}`);

  const badBtn = lintFragment('bad-btn.html', '<button type="button"><span aria-hidden="true"></span></button>');
  assert.ok(badBtn.some((p) => /unlabeled <button>/i.test(p)), `expected unlabeled button error, got: ${badBtn.join('; ')}`);

  const badFrame = lintFragment(
    'bad-frame.html',
    '<div class="border rounded-layout-radius-standard-base"><div class="border rounded-layout-radius-control-base">Inside</div></div>',
  );
  assert.ok(badFrame.some((p) => /redundant nested bordered frame/i.test(p)), `expected redundant frame error, got: ${badFrame.join('; ')}`);

  const goodFrame = lintFragment(
    'good-frame.html',
    '<div class="border rounded-layout-radius-standard-base">Heading<div class="border rounded-layout-radius-control-base">Inside</div></div>',
  );
  assert.deepEqual(goodFrame, []);

  // Tonal WCAG AA contrast check on real DESIGN.md tokens and on a synthetic regression
  const realTokens = parseFrontMatter(fs.readFileSync(path.join(ROOT, 'DESIGN.md'), 'utf-8'));
  assert.deepEqual(lintDesignTokenContrast(realTokens), []);

  const brokenTokens = structuredClone(realTokens);
  brokenTokens.colors['ink-text-muted-base'] = 'oklch(0.280 0.010 275)';
  const contrastProblems = lintDesignTokenContrast(brokenTokens);
  assert.ok(
    contrastProblems.some((p) => p.includes('ink-text-muted-base') && p.includes('< 4.5:1')),
    `expected muted contrast regression, got: ${contrastProblems.join('; ')}`,
  );
});
