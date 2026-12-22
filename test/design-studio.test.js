'use strict';

/**
 * Collaborative Design Studio & Scaffolding Engine contract (ADR-023).
 * Verifies archetypes, Keep/Change/Do-not-copy contracts, dist/components.manifest.json,
 * and lint cleanliness across every composed scaffold.
 */

const { test, describe, before } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const {
  CATALOG_CATEGORIES,
  CATALOG_CONSUMERS,
  COMPONENT_CATALOG,
  DesignStudioError,
  STUDIO_ARCHETYPES,
  WORKSPACE_SUB_FACETS,
  buildComponentsManifest,
  buildDesignBrief,
  pullComponent,
  scaffoldPage,
  searchComponents,
  stylesheetsForSlots,
} = require('../lib/design-studio');
const { parseFrontMatter } = require('../scripts/generate-tokens');
const { lintFragment } = require('../scripts/lint-preview');

const ROOT = path.join(__dirname, '..');

before(() => {
  execFileSync(process.execPath, [path.join(ROOT, 'scripts', 'generate-tokens.js')], {
    cwd: ROOT,
    stdio: 'ignore',
  });
});

describe('collaborative design studio & reference contracts', () => {
  test('all archetypes map to valid COMPONENT_CATALOG IDs and scaffold lint-clean HTML', () => {
    const validIds = new Set(COMPONENT_CATALOG.map((c) => c.id));
    for (const [archetype, ids] of Object.entries(STUDIO_ARCHETYPES)) {
      assert.ok(ids.length > 0, `empty archetype ${archetype}`);
      for (const id of ids) {
        assert.ok(validIds.has(id), `archetype ${archetype} references unknown component ${id}`);
      }
      const scaffold = scaffoldPage({ archetype, wrapDocument: false }, ROOT);
      assert.equal(scaffold.slots.length, ids.length);
      assert.deepEqual(scaffold.slots.map((s) => s.id), ids);
      const problems = lintFragment(`${archetype}.html`, scaffold.html);
      assert.deepEqual(problems, [], `lint issues in scaffolded ${archetype}: ${problems.join('; ')}`);
    }
  });

  test('buildDesignBrief validates inputs and merges Keep / Change / Do-not-copy boundaries', () => {
    const brief = buildDesignBrief({
      archetype: 'interactive-check-lab',
      theme: 'light',
      density: 'compact',
      framework: 'svelte',
      viewport: '390px',
      keep: ['Preserve polite live regions on all check readouts'],
      change: ['Connect command check engine cleanly in Svelte'],
      doNotCopy: ['Never inline script tags'],
    });
    assert.equal(brief.schemaVersion, 'videsign.design-brief/v1');
    assert.match(brief.designRead, /^Reading this as: interactive-check-lab/);
    assert.deepEqual(brief.dials, { variance: 4, motion: 4, visualDensity: 7 });
    assert.equal(brief.guardrails.banEmDash, true);
    assert.equal(brief.guardrails.banRawViewportHeight, true);
    assert.equal(brief.guardrails.banPlaceholderImageServices, true);
    assert.equal(brief.guardrails.requireVisibleFocus, true);
    assert.equal(brief.guardrails.maxEntitiesPerGroup, 7);
    assert.ok(Array.isArray(brief.preFlightChecklist) && brief.preFlightChecklist.length >= 8);
    assert.equal(brief.theme, 'light');
    assert.equal(brief.density, 'compact');
    assert.equal(brief.framework, 'svelte');
    assert.equal(brief.viewport, '390px');
    assert.ok(brief.referenceContract.keep.includes('Preserve polite live regions on all check readouts'));
    assert.ok(brief.referenceContract.change.includes('Connect command check engine cleanly in Svelte'));
    assert.ok(brief.referenceContract.doNotCopy.includes('Never inline script tags'));
    assert.ok(brief.integrationNotes.some((note) => note.includes('dist/themes.css')));
    assert.ok(brief.integrationNotes.some((note) => note.includes('Svelte')));

    const customDialBrief = buildDesignBrief({ archetype: 'public-site-landing', variance: 8, motion: 6, density: 'spacious' });
    assert.deepEqual(customDialBrief.dials, { variance: 8, motion: 6, visualDensity: 3 });

    assert.throws(() => buildDesignBrief({ variance: 11 }), (err) => err instanceof DesignStudioError && err.code === 'INVALID_DIAL');
    assert.throws(() => buildDesignBrief({ motion: 0 }), (err) => err instanceof DesignStudioError && err.code === 'INVALID_DIAL');
    assert.throws(() => buildDesignBrief({ theme: 'sepia' }), (err) => err instanceof DesignStudioError && err.code === 'INVALID_THEME');
    assert.throws(() => buildDesignBrief({ palette: 'amber' }), (err) => err instanceof DesignStudioError && err.code === 'INVALID_PALETTE');
    assert.throws(() => buildDesignBrief({ framework: 'jquery' }), (err) => err instanceof DesignStudioError && err.code === 'INVALID_FRAMEWORK');
    assert.throws(() => buildDesignBrief({ components: ['not-a-component'] }), (err) => err instanceof DesignStudioError && err.code === 'UNKNOWN_COMPONENT');
  });

  test('scaffoldPage detects optional stylesheets (glass, stage, memory-field, dialects, themes, site-blocks)', () => {
    const landingLight = scaffoldPage({ archetype: 'public-site-landing', theme: 'light', wrapDocument: true }, ROOT);
    assert.ok(landingLight.stylesheets.includes('dist/themes.css'));
    assert.ok(landingLight.stylesheets.includes('dist/glass.css'));
    assert.match(landingLight.html, /<html lang="en" data-theme="light" data-palette="violet">/);

    const hcWisteria = scaffoldPage({ archetype: 'repository-showcase', theme: 'high-contrast', palette: 'wisteria', wrapDocument: true }, ROOT);
    assert.ok(hcWisteria.stylesheets.includes('dist/themes.css'));
    assert.ok(hcWisteria.stylesheets.includes('dist/site-blocks.css'));
    assert.match(hcWisteria.html, /<html lang="en" data-theme="high-contrast" data-palette="wisteria">/);

    const plain = scaffoldPage({ components: ['locked-panel', 'browser-check-runner'], wrapDocument: true }, ROOT);
    assert.deepEqual(plain.stylesheets, ['dist/tokens.css', 'dist/catalog.css']);

    const specimenRepo = scaffoldPage({ components: ['public-repo-card', 'browser-check-runner'], wrapDocument: true }, ROOT);
    assert.deepEqual(specimenRepo.stylesheets, ['dist/tokens.css', 'dist/catalog.css', 'dist/specimen-layouts.css']);

    const detected = stylesheetsForSlots(
      [
        '<div class="stage__glow"></div>',
        '<svg class="vi-mf-svg"></svg>',
        '<span class="vi-agent-badge"></span>',
        '<vi-orbital-field class="vi-orbital-host"></vi-orbital-field>',
        '<div class="vi-docs-portal"></div>',
        '<div class="vi-settings-shell"></div>',
        '<div class="vi-library-stage"></div>',
        '<div class="vi-specimen-cq"><dl class="vi-ledger"><div class="vi-ledger-row"></div></dl></div>',
        '<section class="vi-core-scope"></section>',
        '<section class="vi-ext-scope"></section>',
        '<section class="vi-ws-scope"></section>',
        '<section class="vi-fc-scope"></section>',
        '<section class="vi-fs-scope"></section>',
        '<section class="vi-hr-scope"></section>',
        '<section class="vi-bw-scope"></section>',
        '<section class="vi-sb-scope"></section>',
      ],
      'high-contrast',
      'yarrow',
    );
    assert.ok(detected.includes('dist/themes.css'));
    assert.ok(detected.includes('dist/stage.css'));
    assert.ok(detected.includes('dist/memory-field.css'));
    assert.ok(detected.includes('dist/dialects.css'));
    assert.ok(detected.includes('dist/vi-orbital-hero.css'));
    assert.ok(detected.includes('dist/docs-portal.css'));
    assert.ok(detected.includes('dist/settings-surface.css'));
    assert.ok(detected.includes('dist/library-surface.css'));
    assert.ok(detected.includes('dist/specimen-layouts.css'));
    assert.ok(detected.includes('dist/core-components.css'));
    assert.ok(detected.includes('dist/extended-primitives.css'));
    assert.ok(detected.includes('dist/workspace-components.css'));
    assert.ok(detected.includes('dist/family-contracts.css'));
    assert.ok(detected.includes('dist/family-surfaces.css'));
    assert.ok(detected.includes('dist/harness-runtime.css'));
    assert.ok(detected.includes('dist/bloom-workflows.css'));
    assert.ok(detected.includes('dist/site-blocks.css'));
    assert.equal(detected.includes('dist/glass.css'), false);
  });

  test('dist/components.manifest.json matches buildComponentsManifest output', () => {
    const tokens = parseFrontMatter(fs.readFileSync(path.join(ROOT, 'DESIGN.md'), 'utf8'));
    const expected = buildComponentsManifest(COMPONENT_CATALOG, tokens);
    const actual = JSON.parse(fs.readFileSync(path.join(ROOT, 'dist', 'components.manifest.json'), 'utf8'));
    assert.deepEqual(actual, expected);
    assert.equal(actual.schemaVersion, 'videsign.components-manifest/v2');
    assert.equal(actual.componentCount, 141);
    assert.equal(actual.components.filter((c) => c.kind === 'object').length, 135);
    assert.equal(actual.components.filter((c) => c.kind === 'reference-composition').length, 6);
    assert.equal(actual.files.chatCss, 'dist/chat.css');
    assert.equal(actual.files.pluginsCss, 'dist/plugins.css');
    assert.equal(actual.files.siteBlocksCss, 'dist/site-blocks.css');
    assert.equal(actual.files.siteBlocksJs, 'dist/site-blocks.js');
    assert.equal(actual.files.memoryGraphCss, 'dist/memory-graph-explorer.css');
    assert.deepEqual(actual.categories, CATALOG_CATEGORIES);
    assert.deepEqual(actual.workspaceSubFacets, WORKSPACE_SUB_FACETS);
    assert.deepEqual(actual.consumers, CATALOG_CONSUMERS);
    assert.equal(Object.keys(actual.archetypes).length, 12);
    for (const item of actual.components) {
      assert.ok(typeof item.title === 'string' && item.title.length > 0, `missing title on ${item.id}`);
      assert.ok(typeof item.subFacet === 'string' && item.subFacet.length > 0, `missing subFacet on ${item.id}`);
      assert.ok(['stable', 'experimental', 'legacy'].includes(item.stability), `bad stability on ${item.id}`);
      assert.ok(Array.isArray(item.surfaces) && item.surfaces.length > 0, `missing surfaces on ${item.id}`);
      assert.ok(item.dependencies && Array.isArray(item.dependencies.css) && Array.isArray(item.dependencies.js), `missing dependencies on ${item.id}`);
      assert.ok(item.slots && item.slots.rootTag, `missing slots on ${item.id}`);
      assert.ok(item.states && Array.isArray(item.states.responsiveConstraints), `missing states on ${item.id}`);
      assert.ok(item.pull && item.pull.mcpUri === item.uri && item.pull.fragmentPath === item.file, `bad pull uri/path on ${item.id}`);
      assert.ok(Array.isArray(item.pull.cssDeps) && Array.isArray(item.pull.jsDeps) && Array.isArray(item.pull.tokensUsed), `bad pull deps on ${item.id}`);
      assert.ok(item.pull.targetHints && item.pull.targetHints.html && item.pull.targetHints.astro && item.pull.targetHints.react, `missing targetHints on ${item.id}`);
    }
  });

  test('searchComponents filters compactly and validates arguments (ADR-029)', () => {
    const gov = searchComponents({ subFacet: 'governance-gates', limit: 5 }, COMPONENT_CATALOG, ROOT);
    assert.equal(gov.returned, 5);
    assert.equal(gov.truncated, true);
    assert.ok(gov.totalMatches >= 10);
    assert.ok(gov.results.every((r) => r.subFacet === 'governance-gates' && r.html === undefined));

    const queryHit = searchComponents({ query: 'owner-approval', category: 'agent-workspace' }, COMPONENT_CATALOG, ROOT);
    assert.ok(queryHit.results.some((r) => r.id === 'owner-approval-gate'));

    const docsHit = searchComponents({ surface: 'docs', limit: 10 }, COMPONENT_CATALOG, ROOT);
    assert.ok(docsHit.returned > 0 && docsHit.returned <= 10);

    const legacy = searchComponents({ stability: 'legacy', limit: 5 }, COMPONENT_CATALOG, ROOT);
    assert.ok(legacy.returned > 0);
    assert.ok(legacy.results.every((r) => r.stability === 'legacy'));

    assert.throws(() => searchComponents({ category: 'bogus' }), (e) => e instanceof DesignStudioError && e.code === 'INVALID_CATEGORY');
    assert.throws(() => searchComponents({ surface: 'vr' }), (e) => e instanceof DesignStudioError && e.code === 'INVALID_SURFACE');
    assert.throws(() => searchComponents({ stability: 'alpha' }), (e) => e instanceof DesignStudioError && e.code === 'INVALID_STABILITY');
    assert.throws(() => searchComponents({ limit: 99 }), (e) => e instanceof DesignStudioError && e.code === 'INVALID_LIMIT');
  });

  test('pullComponent returns self-contained html, astro, and react bundles (ADR-029)', () => {
    const tokens = parseFrontMatter(fs.readFileSync(path.join(ROOT, 'DESIGN.md'), 'utf8'));
    const htmlBundle = pullComponent({ id: 'owner-approval-gate', target: 'html', includeTokens: true }, tokens, ROOT, COMPONENT_CATALOG);
    assert.equal(htmlBundle.schemaVersion, 'videsign.pull-bundle/v1');
    assert.equal(htmlBundle.id, 'owner-approval-gate');
    assert.equal(htmlBundle.target, 'html');
    assert.ok(htmlBundle.cssDeps.includes('dist/tokens.css'));
    assert.ok(htmlBundle.tokenValues && Object.keys(htmlBundle.tokenValues).length > 0);
    assert.ok(Array.isArray(htmlBundle.adrConstraints) && htmlBundle.adrConstraints.length > 0);

    const reactBundle = pullComponent({ id: 'owner-approval-gate', target: 'react', includeTokens: false }, tokens, ROOT, COMPONENT_CATALOG);
    assert.equal(reactBundle.target, 'react');
    assert.match(reactBundle.markup, /className=/);
    assert.doesNotMatch(reactBundle.markup, /\sclass="/);
    assert.equal(reactBundle.tokenValues, undefined);

    const astroBundle = pullComponent({ id: 'canvas-atmosphere-backdrop', target: 'astro', includeTokens: true }, tokens, ROOT, COMPONENT_CATALOG);
    assert.equal(astroBundle.target, 'astro');
    assert.match(astroBundle.markup, /^---/);
    assert.ok(astroBundle.jsDeps.includes('dist/site-blocks.js'));
    assert.match(astroBundle.initHook, /initSiteBlocks/);

    assert.throws(() => pullComponent({ id: 'missing-component' }, tokens, ROOT), (e) => e instanceof DesignStudioError && e.code === 'UNKNOWN_COMPONENT');
    assert.throws(() => pullComponent({ id: 'owner-approval-gate', target: 'vue' }, tokens, ROOT), (e) => e instanceof DesignStudioError && e.code === 'INVALID_TARGET');
  });

  test('chat scaffolds load the shared canvas and composer stylesheet', () => {
    for (const id of ['conversation-surface', 'group-conversation', 'chat-dock', 'layout-agent-workspace']) {
      const scaffold = scaffoldPage({ components: [id] }, ROOT);
      assert.ok(scaffold.stylesheets.includes('dist/chat.css'), id);
      assert.match(scaffold.html, /href="dist\/chat\.css"/);
      assert.match(scaffold.html, /\bvi-composer\b/);
    }
    const css = fs.readFileSync(path.join(ROOT, 'dist', 'chat.css'), 'utf8');
    assert.match(css, /@container vi-chat-stage \(min-width: 40rem\)/);
    assert.match(css, /@container vi-chat-stage \(min-width: 64rem\)/);
    assert.match(css, /\.vi-chat-action,\s*\.vi-chat-summary\s*\{[^}]*min-inline-size: var\(--vi-size-action-min-default\);[^}]*min-block-size: var\(--vi-size-action-min-default\);/);
    assert.doesNotMatch(css, /#[\da-f]{3,8}\b|\b(?:rgba?|hsla?)\(/i);
  });

  test('memory graph scaffolds include the stylesheet and sample controller', () => {
    const scaffold = scaffoldPage({ components: ['memory-graph-explorer'], theme: 'light' }, ROOT);
    assert.ok(scaffold.stylesheets.includes('dist/memory-graph-explorer.css'));
    assert.ok(scaffold.stylesheets.includes('dist/themes.css'));
    assert.match(scaffold.html, /src="dist\/memory-graph-explorer\.js" defer/);
    assert.match(scaffold.html, /data-graph-explorer/);
  });

  test('connector specimens scaffold the same named-container stylesheet', () => {
    for (const id of ['plugin-connector-row', 'plugins-connectors-surface', 'custom-connector-drawer']) {
      const scaffold = scaffoldPage({ components: [id] }, ROOT);
      assert.ok(scaffold.stylesheets.includes('dist/plugins.css'), id);
      assert.match(scaffold.html, /href="dist\/plugins\.css"/);
    }
    const css = fs.readFileSync(path.join(ROOT, 'dist', 'plugins.css'), 'utf8');
    for (const width of [40, 48, 64]) {
      assert.ok(css.includes('vi-plugins-stage (min-width: ' + width + 'rem)'));
    }
    assert.match(css, /select\.vi-plugin-input\s*\{[^}]*\bblock-size: var\(--vi-size-action-min-default\);/);
    assert.doesNotMatch(css, /#[\da-f]{3,8}\b|\b(?:rgba?|hsla?)\(/i);
  });
});
