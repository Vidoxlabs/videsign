/**
 * Token contract tests for the videsign pipeline (ADR-006, ADR-007, ADR-008).
 *
 * These run against the real DESIGN.md and the real generators, so a token or
 * emitter regression fails here before any consuming repository sees it.
 */

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const {
  parseFrontMatter,
  emitCSS,
  emitThemeCSS,
  emitTailwindConfig,
  emitGlassCSS,
} = require('../scripts/generate-tokens');
const { contrastRatio, hexToRgb, parseRgba, over } = require('../lib/contrast');

const DESIGN = fs.readFileSync(path.join(__dirname, '..', 'DESIGN.md'), 'utf-8');
const TOKENS = parseFrontMatter(DESIGN);

const px = (value) => Number.parseFloat(value.replace('px', ''));
const rem = (value) => Number.parseFloat(value.replace('rem', ''));

/** Evaluate the generated Tailwind config module text without writing it to disk. */
function loadTailwindConfig() {
  const module_ = { exports: {} };
  new Function('module', emitTailwindConfig(TOKENS))(module_);
  return module_.exports;
}

// --- ADR-006: crystal glass material ------------------------------------

test('crystal glass tokens exist with the approved starting values', () => {
  const fx = TOKENS.effects;
  assert.equal(fx['glass-crystal-surface-base'], 'rgba(255, 255, 255, 0.035)');
  assert.equal(fx['glass-crystal-rim-base'], 'rgba(255, 255, 255, 0.26)');
  assert.match(fx['glass-crystal-highlight-base'], /^inset 0 1px 0 rgba\(255, 255, 255, 0\.32\)/);
  assert.match(fx['glass-crystal-sheen-base'], /^linear-gradient\(160deg, rgba\(255, 255, 255, 0\.12\), rgba\(255, 255, 255, 0\) 35%\)$/);
  assert.match(fx['glass-crystal-shadow-base'], /rgba\(0, 0, 0, 0\.3\)$/);
  assert.match(fx['glass-crystal-backdrop-base'], /^blur\(\d+px\) brightness\([\d.]+\) saturate\(\d+%\)$/);
  for (const key of ['glass-crystal-surface-hover', 'glass-crystal-rim-hover', 'glass-crystal-core-base', 'glass-crystal-solid-base']) {
    assert.ok(fx[key], `missing effects.${key}`);
  }
});

test('the solid fallback surface is opaque', () => {
  assert.match(TOKENS.effects['glass-crystal-solid-base'], /^#[0-9A-Fa-f]{6}$/);
});

test('glass shell, bezel and core radii are concentric (20 = 6 + 14)', () => {
  const sp = TOKENS.spacing;
  assert.equal(sp['layout-radius-glass-base'], '20px');
  assert.equal(sp['layout-padding-bezel-base'], '6px');
  assert.equal(px(sp['layout-radius-glass-base']) - px(sp['layout-padding-bezel-base']), px(sp['layout-radius-standard-base']));
});

test('32px radii stay banned: no radius token reaches 32px', () => {
  for (const [key, value] of Object.entries(TOKENS.spacing)) {
    if (key.startsWith('layout-radius-') && key !== 'layout-radius-full-base') {
      assert.ok(px(value) < 32, `${key} = ${value}`);
    }
  }
});

test('effects hold only crystal, ambient and solid chat elevation values', () => {
  for (const key of Object.keys(TOKENS.effects)) {
    assert.ok(
      key.startsWith('glass-crystal-') || key.startsWith('ambient-') || key === 'shadow-chat-composer-base',
      `unexpected effects.${key}`,
    );
  }
  assert.equal(Object.keys(TOKENS.effects).some((k) => k.startsWith('glass-functional-')), false);
});

test('Tailwind config has no hardcoded backdropBlur scale', () => {
  const { theme } = loadTailwindConfig();
  assert.equal(theme.extend.backdropBlur, undefined);
});

test('tokens.css emits every effect under canonical names', () => {
  const css = emitCSS(TOKENS);
  for (const key of Object.keys(TOKENS.effects)) {
    assert.ok(css.includes(`--vi-effects-${key}:`), `missing --vi-effects-${key}`);
  }
});

test('chat surfaces clear text and control contrast in both themes', () => {
  const css = emitCSS(TOKENS);
  for (const name of ['canvas', 'rail', 'composer-bg', 'composer-hover', 'user-bubble', 'border-subtle',
    'border-strong', 'focus-ring', 'measure', 'prose-measure', 'radius-composer', 'radius-bubble']) {
    assert.ok(css.includes(`--vi-chat-${name}: var(`), name);
  }
  for (const state of ['base', 'light']) {
    const surfaces = ['canvas', 'rail', 'composer', 'composer-hover', 'user-bubble'];
    for (const surface of surfaces) {
      const background = TOKENS.colors[`surface-chat-${surface}-${state}`];
      assert.match(background, /^oklch\(/);
      for (const text of ['primary', 'secondary']) {
        assert.ok(contrastRatio(TOKENS.colors[`text-content-${text}-${state}`], background) >= 4.5, `${text} on ${surface} (${state})`);
      }
      for (const border of ['subtle', 'strong', 'focus']) {
        assert.ok(contrastRatio(TOKENS.colors[`border-chat-${border}-${state}`], background) >= 3, `${border} on ${surface} (${state})`);
      }
    }
  }
});

test('connector triage surfaces and borders meet both theme contrast floors', () => {
  const css = emitCSS(TOKENS);
  for (const name of ['surface', 'row-hover', 'attention-border', 'attention-bg', 'badge-bg']) {
    assert.ok(css.includes('--vi-plugin-' + name + ': var('), name);
  }
  for (const theme of ['base', 'light']) {
    const palette = TOKENS.colors;
    for (const surface of ['surface', 'row-hover', 'attention-bg', 'badge-bg']) {
      const background = palette['surface-plugin-' + surface + '-' + theme];
      assert.match(background, /^oklch\(/);
      for (const text of ['primary', 'secondary']) {
        assert.ok(contrastRatio(palette['text-content-' + text + '-' + theme], background) >= 4.5, text + ' on ' + surface + ' ' + theme);
      }
      for (const border of ['border-plugin-attention-', 'border-chat-subtle-', 'border-chat-focus-']) {
        assert.ok(contrastRatio(palette[border + theme], background) >= 3, border + ' on ' + surface + ' ' + theme);
      }
    }
  }
});

// --- ADR-007: typography -------------------------------------------------

test('Geist and Geist Mono are the sans and mono families', () => {
  assert.match(TOKENS.typography['typography-family-sans-base'], /^Geist,/);
  assert.match(TOKENS.typography['typography-family-mono-base'], /^Geist Mono,/);
  assert.doesNotMatch(DESIGN.split('---')[1], /Inter|JetBrains/);
});

test('the Tailwind fontFamily map is derived from the tokens, not hardcoded', () => {
  const { theme } = loadTailwindConfig();
  const sans = theme.extend.fontFamily['typography-family-sans-base'];
  const mono = theme.extend.fontFamily['typography-family-mono-base'];
  assert.equal(sans[0], 'Geist');
  assert.equal(mono[0], 'Geist Mono');
  assert.deepEqual(sans, TOKENS.typography['typography-family-sans-base'].split(',').map((s) => s.trim()));
});

test('only fluid-hero exceeds the 3.5rem ceiling (ADR-005)', () => {
  for (const [key, value] of Object.entries(TOKENS.typography)) {
    if (!key.startsWith('typography-fluid-')) continue;
    const maxima = [...value.matchAll(/(\d+(?:\.\d+)?)rem/g)].map((m) => Number(m[1]));
    const peak = Math.max(...maxima);
    if (key === 'typography-fluid-hero-base') {
      assert.equal(peak, 5.25);
    } else {
      assert.ok(peak <= 3.5, `${key} peaks at ${peak}rem`);
    }
  }
});

// --- ADR-008: motion -----------------------------------------------------

test('motion tokens: standard and spring easings, 500ms entrance', () => {
  const t = TOKENS.transition;
  assert.equal(t['transition-easing-standard-base'], 'cubic-bezier(0.16, 1, 0.3, 1)');
  assert.equal(t['transition-easing-spring-base'], 'cubic-bezier(0.32, 0.72, 0, 1)');
  assert.equal(t['transition-duration-entrance-base'], '500ms');
  assert.equal(t['transition-duration-fast-base'], '150ms');
  assert.equal(t['transition-duration-normal-base'], '200ms');
  assert.equal(t['transition-duration-slow-base'], '300ms');
});

test('easings never overshoot (zero bounce): control-point y stays within 0..1', () => {
  for (const key of ['transition-easing-standard-base', 'transition-easing-spring-base']) {
    const [, y1, , y2] = TOKENS.transition[key].match(/cubic-bezier\(([^)]+)\)/)[1].split(',').map(Number);
    assert.ok(y1 >= 0 && y1 <= 1 && y2 >= 0 && y2 <= 1, `${key} overshoots`);
  }
});

test('Tailwind config splits durations and easings instead of mixing them', () => {
  const { theme } = loadTailwindConfig();
  const durations = Object.keys(theme.extend.transitionDuration);
  const easings = Object.keys(theme.extend.transitionTimingFunction);
  assert.ok(durations.length >= 4 && durations.every((k) => k.startsWith('transition-duration-')), durations.join());
  assert.ok(easings.length === 2 && easings.every((k) => k.startsWith('transition-easing-')), easings.join());
});

// --- ADR-006: generated glass stylesheet --------------------------------

const GLASS = emitGlassCSS(TOKENS);

test('glass.css has literal backdrop declarations with both prefixes (Safari)', () => {
  const backdrop = TOKENS.effects['glass-crystal-backdrop-base'];
  assert.ok(GLASS.includes(`backdrop-filter: ${backdrop};`), 'unprefixed literal missing');
  assert.ok(GLASS.includes(`-webkit-backdrop-filter: ${backdrop};`), 'prefixed literal missing');
  const decls = GLASS.split('\n').filter((l) => /backdrop-filter/.test(l));
  assert.ok(decls.length > 0);
  for (const line of decls) assert.doesNotMatch(line, /var\(/, `custom property inside backdrop-filter: ${line.trim()}`);
});

test('glass.css never transitions the backdrop filter', () => {
  assert.doesNotMatch(GLASS, /transition[^;]*backdrop/);
});

test('glass.css ships the solid fallback for every degraded environment', () => {
  const solid = TOKENS.effects['glass-crystal-solid-base'];
  const blocks = [
    '@media (prefers-reduced-transparency: reduce)',
    '@media (prefers-contrast: more)',
    '@media (forced-colors: active)',
    '@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px)))',
  ];
  for (const opener of blocks) {
    const at = GLASS.indexOf(opener);
    assert.ok(at >= 0, `missing ${opener}`);
    const block = GLASS.slice(at, GLASS.indexOf('\n}\n', at));
    assert.match(block, /backdrop-filter: none;/, `${opener} must drop the blur`);
    assert.match(block, /-webkit-backdrop-filter: none;/, `${opener} must drop the prefixed blur`);
    if (!opener.includes('forced-colors')) {
      assert.ok(block.includes(solid), `${opener} must paint the solid surface ${solid}`);
    } else {
      assert.match(block, /Canvas/);
    }
  }
});

test('control hover never leaks a translucent fill into a solid fallback', () => {
  const solid = TOKENS.effects['glass-crystal-solid-base'];
  for (const opener of ['@media (prefers-reduced-transparency: reduce)', '@media (prefers-contrast: more)', '@supports not (']) {
    const at = GLASS.indexOf(opener);
    const block = GLASS.slice(at, GLASS.indexOf('\n}\n', at));
    assert.match(block, new RegExp(`\\.vi-glass--control:hover,[^}]*background-color: ${solid};`, 's'), opener);
  }
});

test('glass shell and core use the radius and bezel tokens', () => {
  assert.match(GLASS, /\.vi-glass-shell \{[^}]*border-radius: 20px;[^}]*padding: 6px;/s);
  assert.match(GLASS, /\.vi-glass-core \{[^}]*border-radius: 14px;/s);
});

test('glass.css ships pill radius variants for plain-CSS consumers', () => {
  assert.match(GLASS, /\.vi-glass-shell--pill \{[^}]*border-radius: 9999px;/s);
  assert.match(GLASS, /\.vi-glass-core--pill \{[^}]*border-radius: 9999px;/s);
});

test('focus ring clears 3:1 on the dark base surfaces', () => {
  const ring = TOKENS.colors['surface-accent-violet-base'];
  assert.equal(ring, '#8B5CF6');
  for (const key of ['surface-background-primary-base', 'surface-background-secondary-base', 'surface-background-tertiary-base']) {
    const value = contrastRatio(ring, TOKENS.colors[key]);
    assert.ok(value >= 3, `${key} ${value.toFixed(2)}`);
  }
  assert.ok(contrastRatio('#52525B', TOKENS.colors['surface-background-primary-base']) < 3);
});

test('literal #7C3AED is absent from tokens, CSS and docs', () => {
  const root = path.join(__dirname, '..');
  const hex = '#7C3AED';
  const hits = (text) => text.split('\n').filter((line) => line.includes(hex));
  const prohibition = (line) => /never use #7C3AED for CTA fills, hover\/active states or focus rings/i.test(line);
  const historical = execFileSync('git', ['show', 'f48a2ad:SKILL.md'], { cwd: root, encoding: 'utf8' });
  assert.ok(hits(historical).some((line) => !prohibition(line)));
  const css = emitCSS(TOKENS) + emitGlassCSS(TOKENS);
  assert.equal(css.includes(hex), false);
  assert.match(css, /rgba\(124, 58, 237, 0\.30\)/);
  for (const rel of ['DESIGN.md', 'SKILL.md', 'AGENTS.md', 'README.md', 'brand/README.md', 'scripts/generate-tokens.js', 'scripts/generate-standard.js']) {
    const leftover = hits(fs.readFileSync(path.join(root, rel), 'utf-8')).filter((line) => !prohibition(line));
    assert.deepEqual(leftover, [], rel);
  }
});

test('hover equals #6D28D9', () => {
  assert.equal(TOKENS.colors['surface-accent-violet-hover'], '#6D28D9');
});

test('active equals #5B21B6', () => {
  assert.equal(TOKENS.colors['surface-accent-violet-active'], '#5B21B6');
});

test('white on hover is at least 4.5:1', () => {
  const onAccent = TOKENS.colors['text-content-on-accent-base'];
  assert.ok(contrastRatio(onAccent, TOKENS.colors['surface-accent-violet-hover']) >= 4.5);
});

test('white on active is at least 4.5:1', () => {
  const onAccent = TOKENS.colors['text-content-on-accent-base'];
  assert.ok(contrastRatio(onAccent, TOKENS.colors['surface-accent-violet-active']) >= 4.5);
});

test('focus ring clears 3:1 on light surfaces', () => {
  const ring = TOKENS.colors['surface-accent-violet-base'];
  assert.equal(ring, '#8B5CF6');
  for (const key of ['surface-background-primary-light', 'surface-background-secondary-light', 'surface-background-tertiary-light']) {
    const surface = TOKENS.colors[key];
    const value = contrastRatio(ring, surface);
    assert.ok(value >= 3, `${key} ${value.toFixed(2)}`);
  }
});

test('no #6B46C1 outside allowed history', () => {
  const retiredHover = ['#6B', '46C1'].join('');
  const root = path.join(__dirname, '..');
  const files = ['DESIGN.md', 'SKILL.md', 'AGENTS.md', 'README.md', 'brand/README.md', 'scripts/generate-tokens.js', 'scripts/generate-standard.js'];
  for (const name of fs.readdirSync(path.join(root, 'preview'))) {
    if (name.endsWith('.html')) files.push(path.join('preview', name));
  }
  for (const rel of files) {
    assert.equal(fs.readFileSync(path.join(root, rel), 'utf-8').includes(retiredHover), false, rel);
  }
});

test('CTA fill and focus outline are #8B5CF6 and the violet glow stays put', () => {
  assert.equal(TOKENS.colors['surface-accent-violet-base'], '#8B5CF6');
  const css = emitGlassCSS(TOKENS);
  assert.match(css, /outline: 2px solid #8B5CF6;/);
  assert.equal(css.includes('outline: 2px solid #6D28D9'), false);
  assert.equal(TOKENS.effects['ambient-glow-violet-base'], 'rgba(124, 58, 237, 0.30)');
});

test('generated dist has no retired hover hex', () => {
  const os = require('os');
  const root = path.join(__dirname, '..');
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'videsign-tokens-'));
  try {
    execFileSync(process.execPath, [path.join(root, 'scripts', 'generate-tokens.js'), '--out-dir', tmpDir], {
      cwd: root,
      stdio: 'ignore',
    });
    const retiredHover = ['#6B', '46C1'].join('');
    for (const name of fs.readdirSync(tmpDir)) {
      const text = fs.readFileSync(path.join(tmpDir, name), 'utf-8');
      assert.equal(text.includes(retiredHover), false, name);
    }
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('ambient violet glow stays the measured main value', () => {
  assert.equal(TOKENS.effects['ambient-glow-violet-base'], 'rgba(124, 58, 237, 0.30)');
  assert.equal(TOKENS.effects['ambient-glow-teal-base'], 'rgba(45, 212, 191, 0.16)');
  assert.equal(Object.hasOwn(TOKENS.effects, 'ambient-glow-wisteria-base'), false);
});

test('glass.css draws the rim as an inset shadow (no border box) so radii stay concentric', () => {
  const rim = TOKENS.effects['glass-crystal-rim-base'];
  assert.ok(GLASS.includes('border: 0;'));
  assert.ok(GLASS.includes(`inset 0 0 0 1px ${rim}`));
  const fallback = GLASS.slice(GLASS.indexOf('@media (prefers-reduced-transparency: reduce)'));
  assert.ok(fallback.includes(rim), 'fallbacks must keep the rim colour');
});

test('core text clears 4.5:1 over a pure-white backdrop with NO backdrop filter (analytic worst case)', () => {
  // Engine-independent bound: the shell normally dims what is behind it (brightness()), but a
  // headless or older engine may not render the filter, so the core scrim alone must carry the
  // contrast over a fully white backdrop. (Measured: Playwright WebKit and Firefox did not apply
  // brightness() to a backdrop in this repo's checks.)
  const [r, g, b, a] = parseRgba(TOKENS.effects['glass-crystal-core-base']);
  const backdrop = over([r, g, b], a, [255, 255, 255]);
  const ratio = (fg) => contrastRatio(fg, backdrop);
  const secondary = TOKENS.colors['text-content-secondary-base'];
  assert.ok(ratio(secondary) >= 4.5, `secondary text ${ratio(secondary).toFixed(2)}:1`);
  assert.ok(ratio(TOKENS.colors['text-content-primary-base']) >= 4.5);
});

test('free text clears 4.5:1 over the strongest ambient glow with a dot on top (analytic worst case)', () => {
  // The ambient layer sits behind free page text. Peak glow alpha is at the gradient centre; a dot
  // can land under a glyph, so composite glow, then dot, over the page surface.
  const coat = (value, under) => {
    const [r, g, b, a] = parseRgba(value);
    return over([r, g, b], a, under);
  };
  const surface = hexToRgb(TOKENS.colors['surface-background-primary-base']);
  for (const glow of ['ambient-glow-violet-base', 'ambient-glow-teal-base']) {
    const backdrop = coat(TOKENS.effects['ambient-dots-base'], coat(TOKENS.effects[glow], surface));
    for (const text of ['text-content-primary-base', 'text-content-secondary-base']) {
      const ratio = contrastRatio(TOKENS.colors[text], backdrop);
      assert.ok(ratio >= 4.5, `${text} over ${glow} + dot is ${ratio.toFixed(2)}:1`);
    }
  }
});

// --- Determinism ---------------------------------------------------------

test('generators are deterministic', () => {
  assert.equal(emitCSS(TOKENS), emitCSS(parseFrontMatter(DESIGN)));
  assert.equal(emitGlassCSS(TOKENS), emitGlassCSS(parseFrontMatter(DESIGN)));
  assert.equal(emitTailwindConfig(TOKENS), emitTailwindConfig(parseFrontMatter(DESIGN)));
});

// --- ADR-013: graph line, five-bar rule, ambient loops ------------------

test('graph lines clear 3:1 on every surface; the hairline stays a separator (WCAG 1.4.11)', () => {
  const pairs = [
    ['border-graph-line-base', ['surface-background-primary-base', 'surface-background-secondary-base', 'surface-background-tertiary-base']],
    ['border-graph-line-light', ['surface-background-primary-light', 'surface-background-secondary-light', 'surface-background-tertiary-light']],
  ];
  for (const [line, surfaces] of pairs) {
    for (const surface of surfaces) {
      const value = contrastRatio(TOKENS.colors[line], TOKENS.colors[surface]);
      assert.ok(value >= 3, `${line} on ${surface} is ${value.toFixed(2)}:1`);
    }
  }
  // The separator is a hairline on purpose; if it ever reaches 3:1 the two roles should merge.
  assert.ok(contrastRatio(TOKENS.colors['border-separator-primary-base'], TOKENS.colors['surface-background-primary-base']) < 3);
  assert.notEqual(TOKENS.colors['border-graph-line-base'], TOKENS.colors['border-separator-primary-base']);
});

test('the five-bar rule height is a pixel token', () => {
  assert.equal(TOKENS.size['indicator-fivebar-base'], '3px');
});

test('ambient loop durations are seconds-long and separate from interaction durations (ADR-013)', () => {
  const seconds = (v) => (v.endsWith('ms') ? Number.parseFloat(v) / 1000 : Number.parseFloat(v.replace('s', '')));
  const drift = TOKENS.transition['transition-duration-ambient-drift-base'];
  const pulse = TOKENS.transition['transition-duration-ambient-pulse-base'];
  assert.match(drift, /^\d+s$/);
  assert.match(pulse, /^\d+s$/);
  // Longer than five seconds is what makes WCAG 2.2.2 apply, so the pause control is required.
  assert.ok(seconds(drift) > 5 && seconds(pulse) > 5);
  const interaction = ['fast', 'normal', 'slow', 'entrance'].map((k) => seconds(TOKENS.transition[`transition-duration-${k}-base`]));
  assert.ok(Math.max(...interaction) < seconds(pulse));
});

test('the measured non-text contrast table in DESIGN.md matches the tokens', () => {
  const table = DESIGN.slice(DESIGN.indexOf('### Non-text contrast'), DESIGN.indexOf('### Motion that loops'));
  const surfaces = {
    base: ['surface-background-primary-base', 'surface-background-secondary-base', 'surface-background-tertiary-base'],
    light: ['surface-background-primary-light', 'surface-background-secondary-light', 'surface-background-tertiary-light'],
  };
  const rows = [...table.matchAll(/^> \| `\{colors\.([a-z-]+)\}` `(#[0-9A-F]{6})`[^|]*\|(.+)$/gm)];
  assert.equal(rows.length, 4);
  for (const [, key, hexValue, rest] of rows) {
    assert.equal(TOKENS.colors[key], hexValue, key);
    const measured = [...rest.matchAll(/(\d+\.\d{2}):1/g)].map((m) => m[1]);
    const expected = surfaces[key.endsWith('-light') ? 'light' : 'base'].map((s) => contrastRatio(hexValue, TOKENS.colors[s]).toFixed(2));
    assert.deepEqual(measured, expected, key);
  }
});

test('recalibrated tonal surfaces, inks, borders, and horizon/veil washes pass WCAG AA and emit cleanly (ADR-029)', () => {
  const tiers = ['recessed', 'primary', 'elevated', 'floating'];
  for (const suffix of ['base', 'light', 'hc']) {
    for (const tier of tiers) {
      const bg = TOKENS.colors[`surface-tonal-${tier}-${suffix}`];
      assert.match(bg, /^oklch\(/, `missing surface-tonal-${tier}-${suffix}`);
      for (const ink of ['primary', 'secondary', 'muted']) {
        const fg = TOKENS.colors[`ink-text-${ink}-${suffix}`];
        const ratio = contrastRatio(fg, bg);
        assert.ok(ratio >= 4.5, `ink-text-${ink}-${suffix} on surface-tonal-${tier}-${suffix} ratio=${ratio.toFixed(2)} < 4.5`);
      }
      for (const border of ['interactive', 'strong']) {
        const fg = TOKENS.colors[`border-tonal-${border}-${suffix}`];
        const ratio = contrastRatio(fg, bg);
        assert.ok(ratio >= 3.0, `border-tonal-${border}-${suffix} on surface-tonal-${tier}-${suffix} ratio=${ratio.toFixed(2)} < 3.0`);
      }
    }
  }
  const css = emitCSS(TOKENS);
  const themesCss = emitThemeCSS(TOKENS);
  for (const key of ['ambient-wash-horizon-base', 'ambient-wash-horizon-light', 'ambient-wash-veil-base', 'ambient-wash-veil-light']) {
    const val = TOKENS.effects[key];
    assert.ok(val, `missing effects.${key}`);
    assert.doesNotMatch(val, /radial-gradient\([^)]*\d+(?:\.\d+)?px\s*,\s*transparent|\bambient-dots\b/i, `${key} must not contain dot-grid`);
  }
  assert.ok(css.includes('--vi-wash-horizon:'), 'dist/tokens.css must emit --vi-wash-horizon');
  assert.ok(css.includes('--vi-wash-veil:'), 'dist/tokens.css must emit --vi-wash-veil');
  assert.ok(themesCss.includes('--vi-wash-horizon:'), 'dist/themes.css must emit --vi-wash-horizon');
  assert.ok(themesCss.includes('--vi-wash-veil:'), 'dist/themes.css must emit --vi-wash-veil');
});
