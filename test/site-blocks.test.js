'use strict';

/**
 * Modular Site Canvas Objects (ADR-027) Verification Suite:
 *   1. Zero hex/rgb/hsl color literals and zero dot-grid backgrounds across
 *      lib/site-blocks.css|js and all 8 new site-blocks preview fragments.
 *   2. Exact emitted dist/site-blocks.{css,js} parity with generate-tokens.js.
 *   3. Full 5-seat VWXYZ palette coverage (violet, wisteria, xylia, yarrow, zinnia)
 *      across dark, light, and high-contrast themes + WCAG contrast verification +
 *      Shadow DOM :host() selectors + borderless stepped tonal elevation.
 *   4. Canonical 14px/10px/pill radii, @container + <=640px responsive rules,
 *      GPU-only motion, instant 0ms freeze, 44px touch targets, zero crystal glass.
 *   5. Mock-DOM runtime controller tests for all 5 interactive site-blocks widgets
 *      plus clean destroy() listener cleanup.
 */

const { test, before } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const { contrastRatio } = require('../lib/contrast');
const { initSiteBlocks, mount: mountSiteBlocks } = require('../lib/site-blocks');
const { emitSiteBlocksArtifacts } = require('../scripts/generate-tokens');
const { lintFragment } = require('../scripts/lint-preview');

const ROOT = path.join(__dirname, '..');

const SITE_BLOCK_FRAGMENTS = [
  'canvas-atmosphere-backdrop.html',
  'vwxyz-palette-switcher.html',
  'announcement-ribbon.html',
  'split-feature-showcase.html',
  'editorial-callout-band.html',
  'faq-disclosure-list.html',
  'editorial-quote-block.html',
  'resource-link-deck.html',
];

function oklchToRgb(L, C, Hdeg) {
  const h = (Hdeg * Math.PI) / 180;
  const a = C * Math.cos(h);
  const b = C * Math.sin(h);
  const l_ = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m_ = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s_ = (L - 0.0894841775 * a - 1.2914855480 * b) ** 3;
  const enc = (x) => {
    const clamped = Math.max(0, Math.min(1, x));
    return Math.round((clamped <= 0.0031308 ? 12.92 * clamped : 1.055 * (clamped ** (1 / 2.4)) - 0.055) * 255);
  };
  return [
    enc(4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_),
    enc(-1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_),
    enc(-0.0041960863 * l_ - 0.7034186147 * m_ + 1.7076147010 * s_),
  ];
}

function parseOklchL(block) {
  const map = {};
  for (const m of block.matchAll(/(--vi-sb-[a-z0-9-]+):\s*(?:var\([^,]+,\s*)?oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)/g)) {
    map[m[1]] = [Number(m[2]), Number(m[3]), Number(m[4])];
  }
  return map;
}

function makeMockEl(opts = {}) {
  const attrs = Object.assign({}, opts.attrs || {});
  const listeners = new Map();
  let focused = false;
  return {
    id: opts.id || '',
    hidden: Boolean(opts.hidden),
    open: Boolean(opts.open),
    textContent: opts.textContent || '',
    listeners,
    get isFocused() { return focused; },
    focus() { focused = true; },
    getAttribute(k) { return Object.prototype.hasOwnProperty.call(attrs, k) ? attrs[k] : null; },
    setAttribute(k, v) { attrs[k] = String(v); },
    hasAttribute(k) { return Object.prototype.hasOwnProperty.call(attrs, k); },
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type).add(fn);
    },
    removeEventListener(type, fn) {
      if (listeners.has(type)) listeners.get(type).delete(fn);
    },
    dispatch(type, extra = {}) {
      const event = Object.assign({
        type,
        defaultPrevented: false,
        preventDefault() { this.defaultPrevented = true; },
      }, extra);
      if (listeners.has(type)) {
        for (const fn of [...listeners.get(type)]) fn(event);
      }
      return event;
    },
  };
}

before(() => {
  execFileSync(process.execPath, [path.join(ROOT, 'scripts', 'generate-tokens.js')], { cwd: ROOT, stdio: 'ignore' });
});

test('site-blocks assets use zero hex/rgb/hsl, zero dot grids, and match dist/ outputs', () => {
  const files = [
    path.join(ROOT, 'lib', 'site-blocks.css'),
    path.join(ROOT, 'lib', 'site-blocks.js'),
    ...SITE_BLOCK_FRAGMENTS.map((f) => path.join(ROOT, 'preview', f)),
  ];
  for (const filePath of files) {
    const src = fs.readFileSync(filePath, 'utf-8');
    const rel = path.relative(ROOT, filePath);
    assert.doesNotMatch(src, /#[0-9a-fA-F]{3,8}\b/, `${rel} must not contain hex colors`);
    assert.doesNotMatch(src, /\brgba?\(/i, `${rel} must not contain rgb()/rgba()`);
    assert.doesNotMatch(src, /\bhsla?\(/i, `${rel} must not contain hsl()/hsla()`);
    assert.doesNotMatch(src, /radial-gradient\([^)]*\d+(?:\.\d+)?px\s*,\s*transparent|\bambient-dots\b/i, `${rel} must not contain dot-grid backgrounds`);
  }

  const emitted = emitSiteBlocksArtifacts();
  assert.equal(
    fs.readFileSync(path.join(ROOT, 'dist', 'site-blocks.css'), 'utf-8'),
    emitted['site-blocks.css'],
    'dist/site-blocks.css must match lib/site-blocks.css',
  );
  assert.equal(
    fs.readFileSync(path.join(ROOT, 'dist', 'site-blocks.js'), 'utf-8'),
    emitted['site-blocks.js'],
    'dist/site-blocks.js must match lib/site-blocks.js',
  );
});

test('lib/site-blocks.css upholds OKLCH ΔL contrast floors, full VWXYZ palettes, canonical radii, GPU motion, and reduced-motion freeze', () => {
  const css = fs.readFileSync(path.join(ROOT, 'lib', 'site-blocks.css'), 'utf-8');

  for (const needle of [
    '--vi-sb-radius-card: var(--vi-spacing-layout-radius-standard-base, 0.875rem);',
    '--vi-sb-radius-control: var(--vi-spacing-layout-radius-control-base, 0.625rem);',
    '--vi-sb-radius-pill: var(--vi-spacing-layout-radius-full-base, 9999rem);',
    '--vi-sb-touch: 2.75rem;',
    '@container vi-sb-stage',
    '@media (max-width: 640px)',
    '[data-motion="reduced"] .vi-sb-scope *',
    '[data-motion="paused"] .vi-sb-scope *',
    '@media (prefers-reduced-motion: reduce)',
    'transition-duration: 0ms !important',
    'text-wrap: balance',
    'text-wrap: pretty',
  ]) {
    assert.ok(css.includes(needle), `lib/site-blocks.css missing: ${needle}`);
  }
  assert.match(css, /var\(\s*--vi-wash-horizon\b/, 'lib/site-blocks.css must consume --vi-wash-horizon');
  assert.match(css, /var\(\s*--vi-wash-veil\b/, 'lib/site-blocks.css must consume --vi-wash-veil');
  assert.match(css, /\.vi-sb-swatch\s*\{[^}]*inline-size:\s*0\.1875rem;[^}]*block-size:\s*0\.75rem;/, '.vi-sb-swatch must be a 3x12px vertical canon bar');
  assert.match(css, /\.vi-sb-meta\s*\{[^}]*font-family:\s*var\(--vi-sb-font-sans\);/, '.vi-sb-meta must use --vi-sb-font-sans');

  for (const m of css.matchAll(/transition:\s*([^;]+);/g)) {
    assert.doesNotMatch(m[1], /\b(width|height|padding|margin|backdrop-filter|all)\b/i, `non-GPU transition in site-blocks.css: ${m[1]}`);
  }

  const darkBlock = css.slice(css.indexOf('.vi-sb-scope {'), css.indexOf('/* ---------- Theme Neutral Tiers'));
  const lightBlock = css.slice(css.indexOf('[data-theme="light"]'), css.indexOf('[data-theme="high-contrast"]'));
  const hcBlock = css.slice(css.indexOf('[data-theme="high-contrast"]'), css.indexOf('/* ---------- Self-Contained VWXYZ Intelligence Palettes'));

  for (const [themeName, block] of [['dark', darkBlock], ['light', lightBlock], ['high-contrast', hcBlock]]) {
    const vars = parseOklchL(block);
    for (const tier of ['--vi-sb-canvas', '--vi-sb-surface', '--vi-sb-card', '--vi-sb-elevated']) {
      const tierL = vars[tier][0];
      const bg = oklchToRgb(...vars[tier]);
      assert.ok(Math.abs(vars['--vi-sb-ink'][0] - tierL) >= 0.75, `${themeName} --vi-sb-ink on ${tier} ΔL < 0.75`);
      assert.ok(Math.abs(vars['--vi-sb-ink-secondary'][0] - tierL) >= 0.45, `${themeName} --vi-sb-ink-secondary on ${tier} ΔL < 0.45`);
      assert.ok(Math.abs(vars['--vi-sb-ink-muted'][0] - tierL) >= 0.45, `${themeName} --vi-sb-ink-muted on ${tier} ΔL < 0.45`);
      for (const ink of ['--vi-sb-ink', '--vi-sb-ink-secondary', '--vi-sb-ink-muted']) {
        const ratio = contrastRatio(oklchToRgb(...vars[ink]), bg);
        assert.ok(ratio >= 4.5, `${themeName} ${ink} on ${tier} WCAG ratio=${ratio.toFixed(2)} < 4.5`);
      }
      assert.ok(Math.abs(vars['--vi-sb-border'][0] - tierL) >= 0.35, `${themeName} --vi-sb-border on ${tier} ΔL < 0.35`);
      assert.ok(Math.abs(vars['--vi-sb-accent'][0] - tierL) >= 0.35, `${themeName} --vi-sb-accent on ${tier} ΔL < 0.35`);
    }
  }

  for (const seat of ['violet', 'wisteria', 'xylia', 'yarrow', 'zinnia']) {
    for (const sel of [
      `.vi-sb-scope[data-palette="${seat}"]`,
      `[data-theme="light"] .vi-sb-scope[data-palette="${seat}"]`,
      `[data-theme="high-contrast"] .vi-sb-scope[data-palette="${seat}"]`,
      `:host([data-theme="light"][data-palette="${seat}"]) .vi-sb-scope`,
      `:host([data-theme="high-contrast"][data-palette="${seat}"]) .vi-sb-scope`,
    ]) {
      assert.ok(css.includes(sel), `lib/site-blocks.css missing selector: ${sel}`);
    }

    for (const [themeLabel, startMarker] of [
      ['dark', `[data-palette="${seat}"] .vi-sb-scope`],
      ['light', `[data-theme="light"][data-palette="${seat}"] .vi-sb-scope`],
      ['high-contrast', `[data-theme="high-contrast"][data-palette="${seat}"] .vi-sb-scope`],
    ]) {
      const start = css.indexOf(startMarker);
      const block = css.slice(start, css.indexOf('}', start) + 1);
      const vars = parseOklchL(block);
      assert.ok(vars['--vi-sb-accent-solid'] && vars['--vi-sb-accent-on-solid'], `${themeLabel} ${seat} missing solid/on-solid vars`);
      const ratio = contrastRatio(
        oklchToRgb(...vars['--vi-sb-accent-on-solid']),
        oklchToRgb(...vars['--vi-sb-accent-solid']),
      );
      assert.ok(ratio >= 4.5, `${themeLabel} ${seat} on-solid on solid must pass 4.5:1 (got ${ratio.toFixed(2)})`);
    }
  }
});

test('all 8 site-blocks fragments lint clean, enforce 44px controls, and avoid glass or persona leaks', () => {
  for (const file of SITE_BLOCK_FRAGMENTS) {
    const html = fs.readFileSync(path.join(ROOT, 'preview', file), 'utf-8');
    assert.deepEqual(lintFragment(file, html), [], `lint problems in preview/${file}`);
    assert.ok(html.includes('vi-sb-scope'), `${file} must scope inside vi-sb-scope`);
    if (/<(?:button|a\b)/i.test(html)) {
      assert.ok(html.includes('h-action-min-default'), `${file} must enforce 44px minimum target floor on interactive controls`);
    }
    assert.doesNotMatch(html, /\bvi-glass\b/, `${file} must stay borderless tonal surface without glass`);
    assert.doesNotMatch(html, /persona-accent-/, `${file} must avoid locked persona-accent-* tokens`);
  }
  for (const paletteHostFragment of ['vwxyz-palette-switcher.html', 'canvas-atmosphere-backdrop.html']) {
    const html = fs.readFileSync(path.join(ROOT, 'preview', paletteHostFragment), 'utf-8');
    assert.doesNotMatch(
      html,
      /class="[^"]*\bvi-sb-surface\b[^"]*"[^>]*\bdata-palette=/i,
      `${paletteHostFragment} must inherit [data-palette] instead of hardcoding data-palette on .vi-sb-surface`,
    );
  }
});

test('initSiteBlocks drives backdrop, palette picker, announcement, split showcase tabs, and FAQ controls with clean destroy()', () => {
  // 1. Backdrop host
  const stageEl = makeMockEl({ attrs: { 'data-backdrop-kind': 'horizon' } });
  const horizonBtn = makeMockEl({ attrs: { 'data-backdrop-preset': 'horizon', 'aria-pressed': 'true' } });
  const veilBtn = makeMockEl({ attrs: { 'data-backdrop-preset': 'veil', 'aria-pressed': 'false' } });
  const palXyliaBtn = makeMockEl({ attrs: { 'data-backdrop-palette': 'xylia', 'aria-pressed': 'false' } });
  const backdropStatus = makeMockEl();
  const backdropHost = {
    ...makeMockEl(),
    querySelector(sel) {
      if (sel === '[data-backdrop-stage]') return stageEl;
      if (sel === '[data-backdrop-status]') return backdropStatus;
      return null;
    },
    querySelectorAll(sel) {
      if (sel === '[data-backdrop-preset]') return [horizonBtn, veilBtn];
      if (sel === '[data-backdrop-palette]') return [palXyliaBtn];
      return [];
    },
  };

  // 2. VWXYZ Palette picker host
  const yarrowOpt = makeMockEl({ attrs: { 'data-palette-option': 'yarrow', 'aria-pressed': 'false' } });
  const palRole = makeMockEl();
  const palFocus = makeMockEl();
  const palSolid = makeMockEl();
  const palOnSolid = makeMockEl();
  const palStatus = makeMockEl();
  const paletteHost = {
    ...makeMockEl(),
    querySelector(sel) {
      if (sel === '[data-palette-role]') return palRole;
      if (sel === '[data-palette-focus]') return palFocus;
      if (sel === '[data-palette-solid]') return palSolid;
      if (sel === '[data-palette-on-solid]') return palOnSolid;
      if (sel === '[data-palette-status]') return palStatus;
      return null;
    },
    querySelectorAll(sel) {
      return sel === '[data-palette-option]' ? [yarrowOpt] : [];
    },
  };

  // 3. Announcement ribbon host
  const ribbonBar = makeMockEl({ hidden: false });
  const restoreBar = makeMockEl({ hidden: true });
  const dismissBtn = makeMockEl();
  const restoreBtn = makeMockEl();
  const announceStatus = makeMockEl();
  const announceHost = {
    ...makeMockEl(),
    querySelector(sel) {
      if (sel === '[data-announcement-bar]') return ribbonBar;
      if (sel === '[data-announcement-restore-bar]') return restoreBar;
      if (sel === '[data-announcement-dismiss]') return dismissBtn;
      if (sel === '[data-announcement-restore]') return restoreBtn;
      if (sel === '[data-announcement-status]') return announceStatus;
      return null;
    },
  };

  // 4. Split feature showcase host
  const tabList = makeMockEl();
  const tabLedger = makeMockEl({ id: 'tab-ledger', attrs: { 'data-showcase-tab': 'ledger', 'aria-selected': 'true' } });
  const tabRules = makeMockEl({ id: 'tab-rules', attrs: { 'data-showcase-tab': 'rules', 'aria-selected': 'false' } });
  const panelLedger = makeMockEl({ hidden: false, attrs: { 'data-showcase-panel': 'ledger' } });
  const panelRules = makeMockEl({ hidden: true, attrs: { 'data-showcase-panel': 'rules' } });
  const showcaseStatus = makeMockEl();
  const showcaseHost = {
    ...makeMockEl(),
    querySelector(sel) {
      if (sel === '[role="tablist"]') return tabList;
      if (sel === '[data-showcase-status]') return showcaseStatus;
      return null;
    },
    querySelectorAll(sel) {
      if (sel === '[data-showcase-tab]') return [tabLedger, tabRules];
      if (sel === '[data-showcase-panel]') return [panelLedger, panelRules];
      return [];
    },
  };

  // 5. FAQ disclosure list host
  const faq1 = makeMockEl({ open: false });
  const faq2 = makeMockEl({ open: true });
  const expandAllBtn = makeMockEl();
  const collapseAllBtn = makeMockEl();
  const faqCount = makeMockEl();
  const faqHost = {
    ...makeMockEl(),
    querySelector(sel) {
      if (sel === '[data-faq-expand-all]') return expandAllBtn;
      if (sel === '[data-faq-collapse-all]') return collapseAllBtn;
      if (sel === '[data-faq-count]') return faqCount;
      return null;
    },
    querySelectorAll(sel) {
      return sel === 'details[data-faq-item]' ? [faq1, faq2] : [];
    },
  };

  const mockRoot = {
    host: { getAttribute: (k) => (k === 'data-palette' ? 'wisteria' : null) },
    querySelectorAll(sel) {
      if (sel === '[data-vi-backdrop]') return [backdropHost];
      if (sel === '[data-vi-palette-picker]') return [paletteHost];
      if (sel === '[data-vi-announcement]') return [announceHost];
      if (sel === '[data-vi-split-showcase]') return [showcaseHost];
      if (sel === '[data-vi-faq-list]') return [faqHost];
      return [];
    },
  };

  const ctrl = initSiteBlocks(mockRoot);
  assert.equal(backdropHost.getAttribute('data-palette'), null);
  assert.equal(paletteHost.getAttribute('data-palette'), null);
  assert.match(backdropStatus.textContent, /on Wisteria palette/);
  assert.match(palStatus.textContent, /Wisteria \(data-palette="wisteria"\)/);

  // Exercise backdrop preset + palette toggles
  veilBtn.dispatch('click');
  palXyliaBtn.dispatch('click');
  assert.equal(stageEl.getAttribute('data-backdrop-kind'), 'veil');
  assert.equal(backdropHost.getAttribute('data-palette'), 'xylia');
  assert.match(backdropStatus.textContent, /Directional surface veil on Xylia palette/);

  // Exercise palette picker
  yarrowOpt.dispatch('click');
  assert.equal(paletteHost.getAttribute('data-palette'), 'yarrow');
  assert.equal(yarrowOpt.getAttribute('aria-pressed'), 'true');
  assert.match(palRole.textContent, /^Yarrow \(75\.5 deg\)/);
  assert.match(palStatus.textContent, /data-palette="yarrow"/);

  // Exercise announcement dismiss & restore
  dismissBtn.dispatch('click');
  assert.equal(ribbonBar.hidden, true);
  assert.equal(restoreBar.hidden, false);
  assert.equal(restoreBtn.isFocused, true);
  restoreBtn.dispatch('click');
  assert.equal(ribbonBar.hidden, false);
  assert.equal(dismissBtn.isFocused, true);

  // Exercise split showcase click & ArrowRight/ArrowLeft
  tabRules.dispatch('click');
  assert.equal(panelLedger.hidden, true);
  assert.equal(panelRules.hidden, false);
  assert.equal(panelRules.getAttribute('aria-labelledby'), 'tab-rules');
  tabList.dispatch('keydown', { key: 'ArrowLeft' });
  assert.equal(tabLedger.getAttribute('aria-selected'), 'true');
  assert.equal(tabLedger.isFocused, true);

  // Exercise FAQ expand/collapse & toggle sync
  assert.equal(faqCount.textContent, '1 of 2 expanded');
  expandAllBtn.dispatch('click');
  assert.equal(faq1.open, true);
  assert.equal(faqCount.textContent, '2 of 2 expanded');
  collapseAllBtn.dispatch('click');
  assert.equal(faq2.open, false);
  assert.equal(faqCount.textContent, '0 of 2 expanded');
  faq1.open = true;
  faq1.dispatch('toggle');
  assert.equal(faqCount.textContent, '1 of 2 expanded');

  // Verify clean teardown unbinds listeners & guard flags
  ctrl.destroy();
  assert.equal(backdropHost._viSbBackdropBound, false);
  assert.equal(paletteHost._viSbPaletteBound, false);
  assert.equal(announceHost._viSbAnnounceBound, false);
  assert.equal(showcaseHost._viSbShowcaseBound, false);
  assert.equal(faqHost._viSbFaqBound, false);
  assert.equal(veilBtn.listeners.get('click').size, 0);
  assert.equal(tabList.listeners.get('keydown').size, 0);

  // Calling destroy() twice must be a safe no-op
  ctrl.destroy();

  // React StrictMode & Astro View Transitions: double-init is idempotent and remount after unmount works
  const unmount1 = mountSiteBlocks(mockRoot);
  const ctrlDup = initSiteBlocks(mockRoot);
  assert.equal(veilBtn.listeners.get('click').size, 1, 'idempotent init must not double-bind listeners');
  ctrlDup.destroy();
  unmount1();
  assert.equal(veilBtn.listeners.get('click').size, 0, 'unmount must remove all listeners');
  assert.equal(faqHost._viSbFaqBound, false);

  const unmount2 = mountSiteBlocks(mockRoot);
  assert.equal(veilBtn.listeners.get('click').size, 1, 'remount after unmount must re-bind cleanly');
  unmount2();
  assert.equal(veilBtn.listeners.get('click').size, 0);

  // Direct-host matching: mount(hostEl) binds when root itself matches [data-vi-*]
  const directStage = makeMockEl({ attrs: { 'data-backdrop-kind': 'horizon' } });
  const directPreset = makeMockEl({ attrs: { 'data-backdrop-preset': 'veil', 'aria-pressed': 'false' } });
  const directHost = {
    ...makeMockEl(),
    matches: (sel) => sel === '[data-vi-backdrop]',
    querySelector: (sel) => (sel === '[data-backdrop-stage]' ? directStage : null),
    querySelectorAll: (sel) => (sel === '[data-backdrop-preset]' ? [directPreset] : []),
  };
  const directUnmount = mountSiteBlocks(directHost);
  assert.equal(directHost._viSbBackdropBound, true);
  directPreset.dispatch('click');
  assert.equal(directStage.getAttribute('data-backdrop-kind'), 'veil');
  directUnmount();
  assert.equal(directHost._viSbBackdropBound, false);
});
