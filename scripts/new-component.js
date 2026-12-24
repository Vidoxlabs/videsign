#!/usr/bin/env node
'use strict';

/**
 * new-component.js — Canonical Component Contract scaffold generator (ADR-029).
 *
 * Usage:
 *   npm run component:new -- --id <slug> --category <cat> [--title "..."] [--sub-facet <facet>]
 *                            [--adr ADR-029] [--stability stable|experimental]
 *                            [--surfaces website,docs,workspace] [--consumers videsign,docs]
 *                            [--dry-run]
 *
 * Creates:
 *   1. preview/<id>.html — compliant flat semantic HTML fragment with @videsign-contract header
 *   2. Registers the catalog entry in lib/design-studio.js and preview/index.html
 *   3. test/<id>.contract.test.js — contract test stub verifying lint, ARIA, touch floor & pull bundle
 */

const fs = require('fs');
const path = require('path');
const {
  CATALOG_CATEGORIES,
  CATALOG_CONSUMERS,
  COMPONENT_CATALOG,
  STABILITY_LEVELS,
  SURFACE_TARGETS,
  WORKSPACE_SUB_FACETS,
} = require('../lib/design-studio');
const { lintFragment } = require('./lint-preview');

const DEFAULT_ROOT = path.join(__dirname, '..');
const SLUG_RE = /^[a-z][a-z0-9-]{1,48}$/;

function parseArgs(argv) {
  const opts = {
    id: '',
    category: '',
    title: '',
    subFacet: '',
    adr: 'ADR-029',
    stability: 'stable',
    surfaces: [],
    consumers: [],
    summary: '',
    dryRun: false,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--dry-run') {
      opts.dryRun = true;
      continue;
    }
    if (!arg.startsWith('--')) continue;
    const eq = arg.indexOf('=');
    const key = eq === -1 ? arg.slice(2) : arg.slice(2, eq);
    const val = eq === -1 ? argv[i + 1] : arg.slice(eq + 1);
    if (eq === -1) i += 1;
    if (key === 'id') opts.id = String(val || '').trim();
    else if (key === 'category') opts.category = String(val || '').trim();
    else if (key === 'title') opts.title = String(val || '').trim();
    else if (key === 'sub-facet' || key === 'subFacet') opts.subFacet = String(val || '').trim();
    else if (key === 'adr') opts.adr = String(val || '').trim();
    else if (key === 'stability') opts.stability = String(val || '').trim();
    else if (key === 'summary') opts.summary = String(val || '').trim();
    else if (key === 'surfaces') {
      opts.surfaces = String(val || '').split(',').map((s) => s.trim()).filter(Boolean);
    } else if (key === 'consumers') {
      opts.consumers = String(val || '').split(',').map((s) => s.trim()).filter(Boolean);
    }
  }
  return opts;
}

function defaultTitle(id) {
  const words = id.split('-').filter(Boolean);
  return words.map((w, idx) => (idx === 0 ? w.charAt(0).toUpperCase() + w.slice(1) : w)).join(' ');
}

function tierForCategory(category, subFacet) {
  if (category === 'ui-primitives' || category === 'markdown-and-code') return 'primitives';
  if (category === 'persona-canon') return 'foundations';
  if (category === 'conversation' || category === 'agent-workspace' || category === 'harness-contracts') {
    if (WORKSPACE_SUB_FACETS.includes(subFacet)) return subFacet;
    if (category === 'conversation') return 'conversation';
    if (category === 'harness-contracts') return 'harness-eval';
    return 'governance-gates';
  }
  return 'public';
}

function normalizeOptions(rawOpts, rootDir = DEFAULT_ROOT) {
  const id = String(rawOpts.id || '').trim();
  const category = String(rawOpts.category || '').trim();
  if (!SLUG_RE.test(id)) {
    throw new Error(`Invalid --id "${id}". Expected kebab-case slug matching ${SLUG_RE}.`);
  }
  if (!CATALOG_CATEGORIES.includes(category)) {
    throw new Error(`Invalid --category "${category}". Expected one of: ${CATALOG_CATEGORIES.join(', ')}.`);
  }
  const stability = rawOpts.stability || 'stable';
  if (!STABILITY_LEVELS.includes(stability) || stability === 'legacy') {
    throw new Error(`Invalid --stability "${stability}". Expected "stable" or "experimental".`);
  }
  const isWorkspaceCat = category === 'conversation' || category === 'agent-workspace' || category === 'harness-contracts';
  const defaultSubFacet = category === 'conversation'
    ? 'conversation'
    : category === 'harness-contracts'
      ? 'harness-eval'
      : category === 'agent-workspace'
        ? 'governance-gates'
        : category;
  const subFacet = rawOpts.subFacet || defaultSubFacet;
  if (isWorkspaceCat && !WORKSPACE_SUB_FACETS.includes(subFacet)) {
    throw new Error(`Invalid --sub-facet "${subFacet}" for category "${category}". Expected one of: ${WORKSPACE_SUB_FACETS.join(', ')}.`);
  }
  const surfaces = rawOpts.surfaces && rawOpts.surfaces.length
    ? rawOpts.surfaces
    : (isWorkspaceCat ? ['workspace'] : ['website', 'docs']);
  for (const s of surfaces) {
    if (!SURFACE_TARGETS.includes(s)) {
      throw new Error(`Invalid surface "${s}". Expected one of: ${SURFACE_TARGETS.join(', ')}.`);
    }
  }
  const consumers = rawOpts.consumers && rawOpts.consumers.length
    ? rawOpts.consumers
    : (isWorkspaceCat ? ['bloom', 'videsign'] : ['vidoxlabs.dev', 'docs', 'videsign']);
  for (const c of consumers) {
    if (!CATALOG_CONSUMERS.includes(c)) {
      throw new Error(`Invalid consumer "${c}". Expected one of: ${CATALOG_CONSUMERS.join(', ')}.`);
    }
  }
  const adr = /^ADR-\d{3}$/.test(rawOpts.adr || '') ? rawOpts.adr : 'ADR-029';
  const title = rawOpts.title || defaultTitle(id);
  const summary = rawOpts.summary || `${title} component following the canonical ADR-029 tonal surface contract.`;
  const tier = tierForCategory(category, subFacet);

  const fragPath = path.join(rootDir, 'preview', `${id}.html`);
  if (fs.existsSync(fragPath)) {
    throw new Error(`Component fragment already exists: preview/${id}.html`);
  }
  if (COMPONENT_CATALOG.some((c) => c.id === id)) {
    throw new Error(`Component id "${id}" is already registered in COMPONENT_CATALOG.`);
  }

  return { id, title, category, subFacet, adr, stability, surfaces, consumers, summary, tier };
}

function buildFragmentHtml(spec) {
  const contractMeta = JSON.stringify({
    id: spec.id,
    title: spec.title,
    category: spec.category,
    subFacet: spec.subFacet,
    adr: spec.adr,
    stability: spec.stability,
    surfaces: spec.surfaces,
  });
  return [
    `<!-- @videsign-contract ${contractMeta} -->`,
    `<section aria-label="${spec.title}" class="vi-sb-scope">`,
    `  <div class="vi-sb-surface vi-sb-surface--wide" data-vi-component="${spec.id}">`,
    '    <div class="vi-sb-head vi-sb-head--divider">',
    '      <div class="vi-sb-title-wrap">',
    `        <h2 class="vi-sb-title">${spec.title}</h2>`,
    `        <p class="vi-sb-meta">${spec.summary}</p>`,
    '      </div>',
    '      <div class="vi-sb-inline-status" role="status" aria-live="polite">',
    '        <span aria-hidden="true" class="vi-sb-dot"></span>',
    '        <span>Ready</span>',
    '      </div>',
    '    </div>',
    '    <div class="vi-sb-card">',
    '      <p class="vi-sb-copy">Replace this sample body with domain content using Nocturne tonal surfaces and 44px controls.</p>',
    '      <div class="vi-sb-actions">',
    '        <button type="button" class="vi-sb-btn vi-sb-btn--primary h-action-min-default">Primary action</button>',
    '        <button type="button" class="vi-sb-btn h-action-min-default">Secondary action</button>',
    '      </div>',
    '    </div>',
    '  </div>',
    '</section>',
    '',
  ].join('\n');
}

function buildCatalogEntrySource(spec) {
  return [
    '  {',
    `    id: '${spec.id}',`,
    `    file: 'preview/${spec.id}.html',`,
    `    category: '${spec.category}',`,
    `    subFacet: '${spec.subFacet}',`,
    `    adr: '${spec.adr}',`,
    `    stability: '${spec.stability}',`,
    `    surfaces: [${spec.surfaces.map((s) => `'${s}'`).join(', ')}],`,
    `    consumers: [${spec.consumers.map((c) => `'${c}'`).join(', ')}],`,
    `    summary: '${spec.summary.replace(/'/g, "\\'")}',`,
    '  },',
  ].join('\n');
}

function buildIndexEntrySource(spec) {
  return `        { file: '${spec.id}.html', tier: '${spec.tier}', label: '${spec.title.replace(/'/g, "\\'")}', desc: '${spec.summary.replace(/'/g, "\\'")} (${spec.adr}).' },`;
}

function buildTestStubSource(spec) {
  return [
    "'use strict';",
    '',
    `/** Contract test for preview/${spec.id}.html (${spec.adr}). */`,
    '',
    "const { test } = require('node:test');",
    "const assert = require('node:assert/strict');",
    "const fs = require('fs');",
    "const path = require('path');",
    "const { lintFragment } = require('../scripts/lint-preview');",
    "const { pullComponent } = require('../lib/design-studio');",
    '',
    "const ROOT = path.join(__dirname, '..');",
    '',
    `test('${spec.id} passes lint, ARIA, 44px touch target, and pull bundle contracts', () => {`,
    `  const html = fs.readFileSync(path.join(ROOT, 'preview', '${spec.id}.html'), 'utf-8');`,
    `  assert.deepEqual(lintFragment('${spec.id}.html', html), []);`,
    '  assert.match(html, /@videsign-contract/);',
    '  assert.match(html, /aria-label=/);',
    '  assert.match(html, /h-action-min-default/);',
    '',
    `  const bundle = pullComponent({ id: '${spec.id}', target: 'html', includeTokens: true }, {}, ROOT);`,
    `  assert.equal(bundle.id, '${spec.id}');`,
    `  assert.equal(bundle.category, '${spec.category}');`,
    `  assert.equal(bundle.subFacet, '${spec.subFacet}');`,
    "  assert.ok(bundle.cssDeps.includes('dist/tokens.css'));",
    '});',
    '',
  ].join('\n');
}

function registerInDesignStudio(content, spec) {
  const marker = '\n];\n\nconst COMPONENT_CATALOG =';
  const at = content.indexOf(marker);
  if (at === -1) throw new Error('Could not locate RAW_COMPONENT_CATALOG terminator in lib/design-studio.js.');
  return `${content.slice(0, at)}\n${buildCatalogEntrySource(spec)}${content.slice(at)}`;
}

function registerInPreviewIndex(content, spec) {
  const marker = '\n      ]\n    };\n  </script>';
  const at = content.indexOf(marker);
  if (at === -1) throw new Error('Could not locate VIDESIGN_CATALOG_DATA.fragments terminator in preview/index.html.');
  return `${content.slice(0, at)}\n${buildIndexEntrySource(spec)}${content.slice(at)}`;
}

function scaffoldComponent(rawOpts, rootDir = DEFAULT_ROOT) {
  const spec = normalizeOptions(rawOpts, rootDir);
  const fragmentHtml = buildFragmentHtml(spec);
  const problems = lintFragment(`${spec.id}.html`, fragmentHtml);
  if (problems.length > 0) {
    throw new Error(`Generated fragment failed lint: ${problems.join('; ')}`);
  }
  const testStub = buildTestStubSource(spec);
  const designStudioPath = path.join(rootDir, 'lib', 'design-studio.js');
  const indexHtmlPath = path.join(rootDir, 'preview', 'index.html');
  const fragmentPath = path.join(rootDir, 'preview', `${spec.id}.html`);
  const testPath = path.join(rootDir, 'test', `${spec.id}.contract.test.js`);

  const updatedDesignStudio = registerInDesignStudio(fs.readFileSync(designStudioPath, 'utf-8'), spec);
  const updatedIndexHtml = registerInPreviewIndex(fs.readFileSync(indexHtmlPath, 'utf-8'), spec);

  if (!rawOpts.dryRun) {
    fs.writeFileSync(fragmentPath, fragmentHtml, 'utf-8');
    fs.writeFileSync(designStudioPath, updatedDesignStudio, 'utf-8');
    fs.writeFileSync(indexHtmlPath, updatedIndexHtml, 'utf-8');
    fs.writeFileSync(testPath, testStub, 'utf-8');
  }

  return {
    spec,
    files: {
      fragment: `preview/${spec.id}.html`,
      catalog: 'lib/design-studio.js',
      index: 'preview/index.html',
      test: `test/${spec.id}.contract.test.js`,
    },
    fragmentHtml,
    testStub,
  };
}

function main() {
  try {
    const opts = parseArgs(process.argv.slice(2));
    const result = scaffoldComponent(opts, DEFAULT_ROOT);
    const mode = opts.dryRun ? '[dry-run] ' : '';
    process.stdout.write(`${mode}scaffolded component "${result.spec.id}" (${result.spec.category} / ${result.spec.subFacet})\n`);
    process.stdout.write(`  fragment: ${result.files.fragment}\n`);
    process.stdout.write(`  catalog:  ${result.files.catalog}\n`);
    process.stdout.write(`  index:    ${result.files.index}\n`);
    process.stdout.write(`  test:     ${result.files.test}\n`);
    if (!opts.dryRun) {
      process.stdout.write('Next: run `npm run tokens && npm run lint && npm test`.\n');
    }
  } catch (err) {
    process.stderr.write(`Error: ${err.message}\n`);
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}

module.exports = {
  buildCatalogEntrySource,
  buildFragmentHtml,
  buildIndexEntrySource,
  buildTestStubSource,
  normalizeOptions,
  parseArgs,
  registerInDesignStudio,
  registerInPreviewIndex,
  scaffoldComponent,
};
