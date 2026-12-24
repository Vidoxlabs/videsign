'use strict';

/**
 * GitHub Pages Catalog CSS, Controls & Subpath Regression Suite:
 *   1. Every <link rel="stylesheet"> and <script src> in preview/index.html uses
 *      a subpath-safe relative URL (zero root-absolute or external loads), resolves
 *      to an existing non-empty file on disk, and loads ./catalog.css last.
 *   2. preview/catalog.css defines non-empty rules for Surface/Workspace filter chips,
 *      the 3x12px .palette-bar indicator (zero .palette-dot), flattened specimen stages
 *      (no concentric rounded outline), and Pull button/drawer controls.
 *   3. preview/index.html & preview/catalog.js emit the top-level Pull button with
 *      ARIA state (aria-label, aria-expanded, aria-controls), .palette-bar inside
 *      #toggle-palette, and deterministic .is-active filter chip sync.
 *   4. .github/workflows/deploy-preview.yml triggers on main + workflow_dispatch,
 *      builds tokens before staging, stages dist/ + preview/ + lib/ + brand/,
 *      stamps deploy-SHA ?v= cache-busting on _site/preview/index.html, and uploads _site.
 *   5. Built-in http.createServer mounted strictly at /videsign/ on localhost serves
 *      /videsign/preview/index.html and every linked stylesheet/script with HTTP 200
 *      and matching Content-Type, while rejecting paths outside /videsign/ with 404.
 */

const { test, before } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const http = require('http');
const path = require('path');
const { execFileSync } = require('child_process');
const { parseUrlState, serializeHashState, cleanLocationUrl } = require('../preview/catalog');
const { lintCatalogContract } = require('../scripts/lint-preview');

const ROOT = path.join(__dirname, '..');
const PREVIEW_DIR = path.join(ROOT, 'preview');
const INDEX_HTML_PATH = path.join(PREVIEW_DIR, 'index.html');
const SUBPATH = '/videsign';

const CONTENT_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
};

function stripQueryAndHash(rawUrl) {
  return String(rawUrl || '').split('#')[0].split('?')[0];
}

function parseHeadAssets(html) {
  const headMatch = html.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i);
  assert.ok(headMatch, 'preview/index.html must contain a <head> block');
  const head = headMatch[1];

  const stylesheets = [...head.matchAll(/<link\b[^>]*\brel\s*=\s*"stylesheet"[^>]*\bhref\s*=\s*"([^"]+)"[^>]*>/gi)]
    .map((m) => m[1].trim());
  const scripts = [...head.matchAll(/<script\b[^>]*\bsrc\s*=\s*"([^"]+)"[^>]*>/gi)]
    .map((m) => m[1].trim());
  return { stylesheets, scripts };
}

function fetchUrl(baseUrl, urlPath) {
  return new Promise((resolve, reject) => {
    const req = http.get(`${baseUrl}${urlPath}`, (res) => {
      const chunks = [];
      res.on('data', (chunk) => chunks.push(chunk));
      res.on('end', () => {
        resolve({
          status: res.statusCode || 0,
          contentType: String(res.headers['content-type'] || ''),
          body: Buffer.concat(chunks).toString('utf-8'),
        });
      });
    });
    req.on('error', reject);
  });
}

function extractCssBlock(css, selector) {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`(?:^|[}\\s,])${escaped}\\s*\\{([^}]*)\\}`, 'm');
  const match = css.match(re);
  return match ? match[1].trim() : null;
}

before(() => {
  if (!fs.existsSync(path.join(ROOT, 'dist', 'tokens.css'))) {
    execFileSync(process.execPath, [path.join(ROOT, 'scripts', 'generate-tokens.js')], { cwd: ROOT, stdio: 'ignore' });
  }
});

test('preview/index.html links and scripts are subpath-safe, non-empty, and load ./catalog.css last', () => {
  const html = fs.readFileSync(INDEX_HTML_PATH, 'utf-8');
  const { stylesheets, scripts } = parseHeadAssets(html);

  assert.ok(stylesheets.length >= 10, 'expected generated dist stylesheets + ./catalog.css');
  assert.ok(scripts.length >= 5, 'expected runtime scripts + ./catalog.js');

  for (const rawUrl of [...stylesheets, ...scripts]) {
    assert.equal(rawUrl.startsWith('/'), false, `root-absolute asset URL breaks under /videsign/preview/: ${rawUrl}`);
    assert.equal(/^https?:\/\//i.test(rawUrl), false, `external asset URL forbidden in catalog shell: ${rawUrl}`);
    const cleanRel = stripQueryAndHash(rawUrl);
    const resolved = path.resolve(PREVIEW_DIR, cleanRel);
    assert.ok(fs.existsSync(resolved), `missing referenced asset on disk: ${rawUrl} -> ${resolved}`);
    const stat = fs.statSync(resolved);
    assert.ok(stat.isFile() && stat.size > 0, `referenced asset is empty: ${rawUrl}`);
  }

  const sheetFiles = stylesheets.map(stripQueryAndHash);
  const tokensIdx = sheetFiles.indexOf('../dist/tokens.css');
  const themesIdx = sheetFiles.indexOf('../dist/themes.css');
  const twCatalogIdx = sheetFiles.indexOf('../dist/catalog.css');
  const shellCatalogIdx = sheetFiles.indexOf('./catalog.css');
  assert.ok(tokensIdx >= 0, 'must link ../dist/tokens.css');
  assert.ok(themesIdx > tokensIdx, 'must link ../dist/themes.css after tokens.css');
  assert.ok(twCatalogIdx > themesIdx, 'must link ../dist/catalog.css after themes.css');
  assert.equal(shellCatalogIdx, sheetFiles.length - 1, './catalog.css must load last so shell controls override Preflight');

  const scriptFiles = scripts.map(stripQueryAndHash);
  assert.ok(scriptFiles.includes('../dist/pull-adapter.js'), 'must link ../dist/pull-adapter.js');
  assert.equal(scriptFiles[scriptFiles.length - 1], './catalog.js', './catalog.js must load last');
});

test('preview/catalog.css defines styled filter chips, 3x12px .palette-bar, flattened stages, and Pull drawer contrast', () => {
  const html = fs.readFileSync(INDEX_HTML_PATH, 'utf-8');
  const { stylesheets } = parseHeadAssets(html);
  const catalogSheetRel = stylesheets.map(stripQueryAndHash).find((s) => s === './catalog.css');
  assert.ok(catalogSheetRel, 'preview/index.html must reference ./catalog.css');
  const css = fs.readFileSync(path.resolve(PREVIEW_DIR, catalogSheetRel), 'utf-8');

  for (const sel of [
    '.catalog-filter-bar',
    '.filter-group',
    '.filter-group-label',
    '.filter-chip-row',
    '.filter-chip',
    '.filter-chip:hover',
    '.filter-chip:focus-visible',
    '.ctl-btn--pull',
    '.pull-drawer',
    '.pull-target-group',
    '.pull-code',
  ]) {
    const body = extractCssBlock(css, sel);
    assert.ok(body && body.length > 0, `preview/catalog.css missing non-empty rule for ${sel}`);
  }

  const chipBody = extractCssBlock(css, '.filter-chip');
  assert.match(chipBody, /appearance:\s*none;/, '.filter-chip must set appearance: none for Preflight immunity');
  assert.match(css, /\.filter-chip\[aria-pressed="true"\],\s*\.filter-chip\.is-active\s*\{[^}]*--vi-accent-focus/, 'active filter chip must highlight with --vi-accent-focus');

  const barBody = extractCssBlock(css, '.palette-bar');
  assert.ok(barBody, 'missing .palette-bar rule');
  assert.match(barBody, /width:\s*3px;/, '.palette-bar width must be 3px');
  assert.match(barBody, /height:\s*12px;/, '.palette-bar height must be 12px');
  assert.match(barBody, /border-radius:\s*1px;/, '.palette-bar must have crisp 1px radius (not circular)');
  assert.equal(css.includes('.palette-dot'), false, 'legacy circular .palette-dot must not exist');
  for (const palette of ['violet', 'wisteria', 'xylia', 'yarrow', 'zinnia']) {
    assert.ok(css.includes(`.palette-bar[data-palette="${palette}"]`), `missing .palette-bar rule for ${palette}`);
  }

  const sectionBody = extractCssBlock(css, '.fragment-section');
  assert.match(sectionBody, /border:\s*0;/, '.fragment-section must have border: 0');
  assert.match(sectionBody, /border-bottom:\s*1px solid var\(--vi-border-subtle\);/, '.fragment-section must separate with a bottom hairline');

  const frameBody = extractCssBlock(css, '.fragment-frame');
  assert.match(frameBody, /border:\s*0;/, '.fragment-frame must have border: 0');
  assert.match(frameBody, /background-color:\s*var\(--vi-surface-shell\);/, '.fragment-frame must use stepped tonal surface --vi-surface-shell');

  assert.doesNotMatch(
    css,
    /\.fragment-section\.is-focused-specimen\s+\.fragment-frame\s*\{[^}]*outline:/,
    'focused specimen must not wrap .fragment-frame in a concentric outline',
  );
  assert.match(
    css,
    /\.pull-drawer\s+\.ctl-btn[\s\S]*?\{[^}]*border-color:\s*var\(--vi-border-interactive\);/,
    'drawer buttons must carry distinct border contrast against --vi-surface-elevated',
  );
});

test('preview/index.html and preview/catalog.js uphold Pull ARIA, .palette-bar, and filter chip contracts', () => {
  const html = fs.readFileSync(INDEX_HTML_PATH, 'utf-8');
  const js = fs.readFileSync(path.join(PREVIEW_DIR, 'catalog.js'), 'utf-8');

  assert.match(html, /id="toggle-palette"[\s\S]*?<span class="palette-bar"[^>]*aria-hidden="true"><\/span>/, '#toggle-palette must contain .palette-bar');
  for (const surface of ['all', 'website', 'docs', 'workspace', 'universal']) {
    assert.ok(html.includes(`data-surface-filter="${surface}"`), `missing surface filter chip: ${surface}`);
  }
  for (const facet of ['conversation', 'governance-gates', 'memory-context', 'harness-eval']) {
    assert.ok(html.includes(`data-subfacet-filter="${facet}"`), `missing workspace facet chip: ${facet}`);
  }
  assert.match(html, /class="filter-chip is-active"[^>]*data-surface-filter="all"[^>]*aria-pressed="true"/, 'initial All chip must carry is-active and aria-pressed="true"');

  assert.ok(html.includes('id="specimen-pull-backdrop"'), 'missing #specimen-pull-backdrop');
  for (const target of ['html', 'astro', 'react']) {
    assert.ok(html.includes(`data-pull-target="${target}"`), `missing Pull Drawer target tab: ${target}`);
  }
  for (const id of ['pull-copy-cli', 'pull-copy-mcp', 'pull-copy-deps', 'pull-copy-html']) {
    assert.ok(html.includes(`id="${id}"`), `missing Pull Drawer copy button: #${id}`);
  }

  assert.match(js, /ctl-btn--pull/, 'catalog.js must render .ctl-btn--pull button in specimen header');
  assert.match(js, /setAttribute\('data-pull-specimen',\s*id\)/, 'Pull button must carry data-pull-specimen');
  assert.match(js, /setAttribute\('aria-label',\s*'Pull '/, 'Pull button must declare descriptive aria-label');
  assert.match(js, /setAttribute\('aria-expanded',\s*'false'\)/, 'Pull button must initialize aria-expanded="false"');
  assert.match(js, /setAttribute\('aria-expanded',\s*'true'\)/, 'openPullDrawer must set aria-expanded="true"');
  assert.match(js, /setAttribute\('aria-controls',\s*'specimen-pull-backdrop'\)/, 'Pull button must declare aria-controls');
  assert.match(js, /classList\.toggle\('is-active',\s*isActive\)/, 'applyFilters must sync .is-active alongside aria-pressed');
});

test('.github/workflows/deploy-preview.yml builds tokens, stages preview/dist/lib/brand, stamps cache version, and uploads _site', () => {
  const wf = fs.readFileSync(path.join(ROOT, '.github', 'workflows', 'deploy-preview.yml'), 'utf-8');
  assert.match(wf, /branches:\s*\[main\]/, 'Pages workflow must trigger on push to main');
  assert.match(wf, /workflow_dispatch:/, 'Pages workflow must support manual workflow_dispatch');

  const tokensIdx = wf.indexOf('npm run tokens');
  const stageIdx = wf.indexOf('cp -R dist preview lib brand _site/');
  const stampIdx = wf.indexOf('_site/preview/index.html');
  const uploadIdx = wf.indexOf('actions/upload-pages-artifact');
  assert.ok(tokensIdx > 0, 'workflow must run npm run tokens');
  assert.ok(stageIdx > tokensIdx, 'workflow must stage dist preview lib brand _site/ after npm run tokens');
  assert.ok(stampIdx > stageIdx, 'workflow must stamp ?v= cache version onto _site/preview/index.html after staging');
  assert.ok(wf.includes('?v='), 'workflow must append ?v= query string for cache coherence');
  assert.ok(uploadIdx > stampIdx, 'workflow must upload _site after staging and cache stamping');
  assert.match(wf, /path:\s*_site/, 'upload-pages-artifact must target _site');
});

test('local /videsign/ subpath server serves preview/index.html and all linked assets with HTTP 200 and matching Content-Type', async () => {
  const html = fs.readFileSync(INDEX_HTML_PATH, 'utf-8');
  const { stylesheets, scripts } = parseHeadAssets(html);

  const server = http.createServer((req, res) => {
    const rawPath = stripQueryAndHash(req.url || '/');
    if (rawPath !== SUBPATH && !rawPath.startsWith(`${SUBPATH}/`)) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not under subpath');
      return;
    }
    let rel = rawPath.slice(SUBPATH.length).replace(/^\/+/, '');
    if (!rel || rel.endsWith('/')) rel += 'index.html';
    const candidate = path.resolve(ROOT, rel);
    if (!candidate.startsWith(path.resolve(ROOT) + path.sep) && candidate !== path.resolve(ROOT)) {
      res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Forbidden');
      return;
    }
    if (!fs.existsSync(candidate) || !fs.statSync(candidate).isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end(`Missing: ${rel}`);
      return;
    }
    const ext = path.extname(candidate).toLowerCase();
    res.writeHead(200, { 'Content-Type': CONTENT_TYPES[ext] || 'application/octet-stream' });
    fs.createReadStream(candidate).pipe(res);
  });

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, 'localhost', resolve);
  });

  try {
    const addr = server.address();
    const baseUrl = `http://localhost:${addr.port}`;

    const rootMiss = await fetchUrl(baseUrl, '/preview/index.html');
    assert.equal(rootMiss.status, 404, 'paths outside /videsign/ must 404');

    const idx = await fetchUrl(baseUrl, `${SUBPATH}/preview/index.html`);
    assert.equal(idx.status, 200);
    assert.match(idx.contentType, /^text\/html\b/i);
    assert.ok(idx.body.length > 0);

    const requiredChecks = new Map();
    for (const rel of [
      ...stylesheets,
      ...scripts,
      './catalog.css',
      './catalog.js',
      '../dist/tokens.css',
      '../dist/themes.css',
      '../dist/components.manifest.json',
      '../dist/site-blocks.css',
      '../dist/site-blocks.js',
      '../dist/pull-adapter.js',
    ]) {
      const cleanRel = stripQueryAndHash(rel);
      const urlPath = path.posix.normalize(`${SUBPATH}/preview/${cleanRel}`);
      const ext = path.extname(cleanRel).toLowerCase();
      requiredChecks.set(urlPath, ext);
    }

    const expectedTypePrefix = {
      '.css': /^text\/css\b/i,
      '.js': /^text\/javascript\b/i,
      '.json': /^application\/json\b/i,
      '.html': /^text\/html\b/i,
    };

    for (const [urlPath, ext] of requiredChecks.entries()) {
      const res = await fetchUrl(baseUrl, urlPath);
      assert.equal(res.status, 200, `expected HTTP 200 for ${urlPath}, got ${res.status}`);
      assert.ok(res.body.length > 0, `expected non-empty body for ${urlPath}`);
      if (expectedTypePrefix[ext]) {
        assert.match(res.contentType, expectedTypePrefix[ext], `unexpected Content-Type for ${urlPath}: ${res.contentType}`);
      }
    }
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('anti-slop polish enforces scroll-margin-top, high-opacity glass scrim, segmented viewport controls, sans CTAs, 44px FAQ indicators, and clean URLs/manifest', () => {
  const catalogCss = fs.readFileSync(path.join(PREVIEW_DIR, 'catalog.css'), 'utf-8');
  const siteBlocksCss = fs.readFileSync(path.join(ROOT, 'dist', 'site-blocks.css'), 'utf-8');
  const indexHtml = fs.readFileSync(INDEX_HTML_PATH, 'utf-8');
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'dist', 'components.manifest.json'), 'utf-8'));

  // 1. scroll-margin-top on specimen and tier containers
  assert.match(extractCssBlock(catalogCss, '.fragment-section'), /scroll-margin-top:/, '.fragment-section must declare scroll-margin-top');
  assert.match(extractCssBlock(catalogCss, '.tier-section'), /scroll-margin-top:/, '.tier-section must declare scroll-margin-top');

  // 2. Calibrated tactile-blur scrim (>= 82% backing + bottom hairline)
  const glassToolbar = extractCssBlock(catalogCss, ':root[data-glass="tactile-blur"] .catalog-toolbar');
  assert.ok(glassToolbar, 'missing :root[data-glass="tactile-blur"] .catalog-toolbar rule');
  const mixMatch = glassToolbar.match(/color-mix\(in oklch,\s*var\(--vi-surface-shell\)\s*(\d+)%,\s*transparent\)/);
  assert.ok(mixMatch && Number(mixMatch[1]) >= 82, 'tactile-blur toolbar backing must be >= 82% opacity');
  assert.match(glassToolbar, /border-bottom:\s*1px solid var\(--vi-border-subtle\);/, 'tactile-blur toolbar must render 1px bottom hairline');
  assert.match(glassToolbar, /backdrop-filter:\s*blur\(14px\)\s*saturate\(120%\);/, 'tactile-blur toolbar must declare blur(14px) saturate(120%)');

  // 3. Cohesive segmented viewport controls with WCAG AA inactive contrast & tabular-nums
  const vpGroup = extractCssBlock(catalogCss, '.vp-group');
  const vpBtn = extractCssBlock(catalogCss, '.vp-btn');
  assert.match(vpGroup, /border:\s*1px solid var\(--vi-border-subtle\);/, '.vp-group must render segmented track border');
  assert.match(vpGroup, /background-color:\s*var\(--vi-surface-shell\);/, '.vp-group must render recessed tonal track');
  assert.match(vpBtn, /color:\s*var\(--vi-ink-secondary\);/, 'inactive .vp-btn must use --vi-ink-secondary (ΔL >= 0.45)');
  assert.match(vpBtn, /font-variant-numeric:\s*tabular-nums;/, '.vp-btn must use tabular-nums');

  // 4. Typography discipline: sans CTAs, tabular-nums, text-wrap: pretty
  assert.ok(catalogCss.includes('font-variant-numeric: tabular-nums'), 'catalog.css must apply tabular-nums');
  assert.ok(catalogCss.includes('text-wrap: pretty'), 'catalog.css must apply text-wrap: pretty');
  assert.ok(siteBlocksCss.includes('font-variant-numeric: tabular-nums'), 'dist/site-blocks.css must apply tabular-nums');
  assert.ok(siteBlocksCss.includes('text-wrap: pretty'), 'dist/site-blocks.css must apply text-wrap: pretty');
  assert.match(
    siteBlocksCss,
    /\.vi-sb-btn,\s*\.vi-sb-tab,\s*\.vi-sb-action\s*\{[^}]*font-family:\s*var\(--vi-font-sans/,
    'public site-block CTA buttons must use var(--vi-font-sans)',
  );

  // 5. FAQ 44px minimum touch targets & exponential deceleration GPU motion
  assert.match(extractCssBlock(siteBlocksCss, '.vi-sb-faq-summary'), /min-block-size:\s*var\(--vi-sb-touch\);/, 'FAQ summary must enforce 44px minimum height');
  const faqInd = extractCssBlock(siteBlocksCss, '.vi-sb-faq-indicator');
  assert.match(faqInd, /min-block-size:\s*var\(--vi-sb-touch\);/, 'FAQ indicator must enforce 44px minimum height');
  assert.match(faqInd, /min-inline-size:\s*var\(--vi-sb-touch\);/, 'FAQ indicator must enforce 44px minimum width');
  assert.match(siteBlocksCss, /--vi-sb-ease:\s*cubic-bezier\(0\.16,\s*1,\s*0\.3,\s*1\);/, 'site-blocks must use exponential deceleration easing');
  assert.match(siteBlocksCss, /--vi-sb-dur:\s*180ms;/, 'site-blocks transition duration must be 180ms');

  // 6. Manifest & sidebar label whitespace hygiene + fail-closed lint guard
  for (const entry of manifest.components) {
    for (const key of ['id', 'title', 'category']) {
      const val = String(entry[key] || '');
      assert.equal(val, val.trim(), `manifest ${entry.id}.${key} has leading/trailing whitespace: ${JSON.stringify(val)}`);
      assert.doesNotMatch(val, /\s{2,}/, `manifest ${entry.id}.${key} has double spaces: ${JSON.stringify(val)}`);
    }
  }
  for (const m of indexHtml.matchAll(/file:\s*'([^']+)'[^\n]*label:\s*'([^']*)'/g)) {
    assert.equal(m[2], m[2].trim(), `preview/index.html label for ${m[1]} has leading/trailing whitespace`);
    assert.doesNotMatch(m[2], /\s{2,}/, `preview/index.html label for ${m[1]} has double spaces`);
  }
  const badLint = lintCatalogContract([{
    id: 'editorial-callout-band',
    file: 'preview/editorial-callout-band.html',
    title: ' Leading space title',
    category: 'public-continuity',
    subFacet: 'site-blocks',
    adr: 'ADR-027',
    stability: 'stable',
    surfaces: ['website'],
  }]);
  assert.ok(badLint.some((p) => p.includes('stray whitespace')), 'lintCatalogContract must fail closed on leading-space titles');

  // 7. Clean URL state normalization & round-tripping
  const legacyParsed = parseUrlState('?q=&sort=newest&surface=website&facet=governance-gates', '#catalog?specimen=editorial-callout-band');
  assert.equal(legacyParsed.specimen, 'editorial-callout-band');
  assert.equal(legacyParsed.surface, 'website');
  assert.equal(legacyParsed.category, 'governance-gates');
  assert.equal(legacyParsed.q, '');

  const cleaned = cleanLocationUrl(
    { pathname: '/videsign/preview/', search: '?q=&sort=newest', hash: '#catalog?specimen=editorial-callout-band' },
    serializeHashState({
      category: 'all',
      surface: 'all',
      q: '',
      legacy: false,
      specimen: 'editorial-callout-band',
      theme: 'dark',
      palette: 'violet',
      motion: 'full',
      glass: 'opaque',
    }),
  );
  assert.equal(cleaned, '/videsign/preview/#catalog?specimen=editorial-callout-band');

  const fullHash = serializeHashState({
    category: 'harness-eval',
    surface: 'workspace',
    q: 'trace',
    legacy: false,
    specimen: '',
    theme: 'light',
    palette: 'yarrow',
    motion: 'reduced',
    glass: 'tactile-blur',
  });
  assert.equal(fullHash, '#catalog?facet=harness-eval&surface=workspace&q=trace&theme=light&palette=yarrow&motion=reduced&glass=tactile-blur');
  const roundTripped = parseUrlState('', fullHash);
  assert.equal(roundTripped.category, 'harness-eval');
  assert.equal(roundTripped.surface, 'workspace');
  assert.equal(roundTripped.q, 'trace');
  assert.equal(roundTripped.theme, 'light');
  assert.equal(roundTripped.palette, 'yarrow');
  assert.equal(roundTripped.motion, 'reduced');
  assert.equal(roundTripped.glass, 'tactile-blur');
});
