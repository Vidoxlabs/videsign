#!/usr/bin/env node

/**
 * generate-tokens.js — Single-source token generation pipeline.
 *
 * Parses the YAML front-matter from DESIGN.md and emits consumable artifacts:
 *   dist/tailwind.config.js  — Tailwind theme mapping (semantic token classes)
 *   dist/tokens.css          — CSS custom properties (--vi-*)
 *   dist/tokens.json         — Machine-readable JSON for MCP and tooling
 *   dist/themes.css          — Product light theme mappings (ADR-012)
 *   dist/glass.css           — Crystal glass stylesheet with LITERAL declarations (ADR-006)
 *   dist/catalog.css         — Tailwind utilities compiled from the config, for preview/ only
 *   dist/chat.css            — Shared conversation canvas, composer, and workspace styles
 *   dist/standard.json|md    — Agent-readable standard (addendum §2)
 *
 * Usage:
 *   node scripts/generate-tokens.js          # write to dist/
 *   node scripts/generate-tokens.js --dry-run # print to stdout
 */

const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const { generateStandardArtifacts } = require('./generate-standard');
const { buildComponentsManifest, COMPONENT_CATALOG } = require('../lib/design-studio');

const ROOT = path.join(__dirname, '..');
const DESIGN_FILE = path.join(ROOT, 'DESIGN.md');
const DIST_DIR = path.join(ROOT, 'dist');
const CHAT_VARS = {
  canvas: ['surface-canvas', 'colors-surface-chat-canvas-base'],
  rail: ['surface-shell', 'colors-surface-chat-rail-base'],
  'composer-bg': ['surface-card', 'colors-surface-chat-composer-base'],
  'composer-hover': ['surface-elevated', 'colors-surface-chat-composer-hover-base'],
  'user-bubble': ['surface-elevated', 'colors-surface-chat-user-bubble-base'],
  'border-subtle': ['border-subtle', 'colors-border-chat-subtle-base'],
  'border-strong': ['border-interactive', 'colors-border-chat-strong-base'],
  'focus-ring': ['accent-focus', 'colors-border-chat-focus-base'],
  measure: 'size-layout-width-chat-thread-base',
  'prose-measure': 'size-layout-measure-chat-prose-base',
  'radius-composer': 'spacing-layout-radius-standard-base',
  'radius-bubble': 'spacing-layout-radius-standard-base',
};
const PLUGIN_VARS = {
  surface: ['surface-canvas', 'colors-surface-plugin-surface-base'],
  'row-hover': ['surface-elevated', 'colors-surface-plugin-row-hover-base'],
  'attention-border': 'colors-border-plugin-attention-base',
  'attention-bg': 'colors-surface-plugin-attention-bg-base',
  'badge-bg': ['surface-elevated', 'colors-surface-plugin-badge-bg-base'],
};
const GRAPH_VARS = {
  'graph-canvas': ['surface-canvas', 'colors-surface-graph-canvas-base'],
  'graph-inspector': ['surface-card', 'colors-surface-graph-inspector-base'],
  'graph-line': 'colors-border-graph-explorer-base',
  'node-entity-a': 'colors-border-entity-concept-base',
  'node-entity-b': 'colors-border-entity-memory-base',
  'node-entity-c': 'colors-border-entity-source-base',
};

// --- Minimal YAML parser (handles the flat key: "value" format in DESIGN.md) ---

function parseFrontMatter(content) {
  const match = content.match(/^---\n([\s\S]*?)\n---/);
  if (!match) throw new Error('No YAML front-matter found in DESIGN.md');
  const yaml = match[1];

  const tokens = {};
  let currentCategory = null;

  for (const line of yaml.split('\n')) {
    if (line.startsWith('#') || line.trim() === '') continue;

    // Category line: two spaces of indent, word: at start
    const catMatch = line.match(/^(\w+):$/);
    if (catMatch && !line.startsWith(' ')) {
      currentCategory = catMatch[1];
      tokens[currentCategory] = {};
      continue;
    }

    // Token line: indented key: "value"
    const tokenMatch = line.match(/^\s+(\S+):\s+"?([^"\n]+)"?$/);
    if (tokenMatch && currentCategory) {
      const [, key, value] = tokenMatch;
      tokens[currentCategory][key] = value;
    }
  }

  return tokens;
}

// --- Helpers ---

/** Split a CSS font-family token into the array form Tailwind expects. */
function familyList(value) {
  return value.split(',').map((part) => part.trim());
}

/** Pick the entries of a category whose key starts with `prefix`. */
function withPrefix(entries, prefix) {
  return Object.fromEntries(Object.entries(entries || {}).filter(([k]) => k.startsWith(prefix)));
}

/**
 * Tailwind 3 drops an opacity modifier when the color is a bare var() it cannot
 * parse. color-mix keeps the custom property, so a light-theme override of that
 * still flows through, and /opacity utilities still compile. The colour
 * is the fallback when the variable is unset. color-mix() needs Safari 16.2+,
 * Chrome 111+, or Firefox 113+.
 */
function tailwindColorValue(key, value) {
  return `color-mix(in srgb, var(--vi-colors-${key}, ${value}) calc(<alpha-value> * 100%), transparent)`;
}

// --- Emitters ---

function emitTailwindConfig(tokens) {
  const theme = {};

  for (const [category, entries] of Object.entries(tokens)) {
    for (const [key, value] of Object.entries(entries)) {
      // Each token key is already in the format: role-variant-state
      // Use the full key as the Tailwind theme name.
      if (!theme[category]) theme[category] = {};
      theme[category][key] = category === 'colors' ? tailwindColorValue(key, value) : value;
    }
  }

  const typography = theme.typography || {};

  // Build the config object with special Tailwind mappings
  const config = {
    content: ['./preview/**/*.html', './src/**/*.{js,jsx,ts,tsx,html}'],
    theme: {
      extend: {
        colors: theme.colors || {},
        fontFamily: {
          'typography-family-sans-base': familyList(typography['typography-family-sans-base']),
          'typography-family-mono-base': familyList(typography['typography-family-mono-base']),
        },
        fontSize: withPrefix(typography, 'typography-size-'),
        fontWeight: withPrefix(typography, 'typography-weight-'),
        letterSpacing: withPrefix(typography, 'typography-tracking-'),
        lineHeight: withPrefix(typography, 'typography-leading-'),
        borderRadius: withPrefix(theme.spacing, 'layout-radius-'),
        padding: {
          ...theme.spacing,
          ...theme.space,
        },
        margin: theme.space || {},
        gap: theme.space || {},
        width: theme.size || {},
        height: theme.size || {},
        transitionDuration: withPrefix(theme.transition, 'transition-duration-'),
        transitionTimingFunction: withPrefix(theme.transition, 'transition-easing-'),
      },
    },
    plugins: [],
  };

  return `/** GENERATED BY scripts/generate-tokens.js — DO NOT EDIT. */
/** Source: DESIGN.md YAML front-matter. Run \`npm run tokens\` to regenerate. */

module.exports = ${JSON.stringify(config, null, 2)};
`;
}

function emitCSS(tokens) {
  const lines = [
    '/* GENERATED BY scripts/generate-tokens.js — DO NOT EDIT. */',
    '/* Source: DESIGN.md YAML front-matter. Run `npm run tokens` to regenerate. */',
    ':root {',
  ];

  for (const [category, entries] of Object.entries(tokens)) {
    for (const [key, value] of Object.entries(entries)) {
      const cssVar = `--vi-${category}-${key}`;
      lines.push(`  ${cssVar}: ${value};`);
    }
  }

  const c = tokens.colors || {};
  const fx = tokens.effects || {};
  lines.push(
    `  --vi-surface-canvas: ${c['surface-tonal-recessed-base'] || 'oklch(0.125 0.010 275)'};`,
    `  --vi-surface-shell: ${c['surface-tonal-primary-base'] || 'oklch(0.145 0.012 275)'};`,
    `  --vi-surface-card: ${c['surface-tonal-elevated-base'] || 'oklch(0.185 0.014 275)'};`,
    `  --vi-surface-elevated: ${c['surface-tonal-floating-base'] || 'oklch(0.220 0.016 275)'};`,
    '  --vi-surface-recessed: var(--vi-surface-canvas);',
    '  --vi-surface-primary: var(--vi-surface-shell);',
    '  --vi-surface-floating: var(--vi-surface-elevated);',
    `  --vi-ink-primary: ${c['ink-text-primary-base'] || 'oklch(0.975 0.005 275)'};`,
    `  --vi-ink-secondary: ${c['ink-text-secondary-base'] || 'oklch(0.860 0.010 275)'};`,
    `  --vi-ink-muted: ${c['ink-text-muted-base'] || 'oklch(0.750 0.012 275)'};`,
    '  --vi-border-subtle: oklch(1 0 0 / 0.08);',
    `  --vi-border-interactive: ${c['border-tonal-interactive-base'] || 'oklch(0.580 0.020 275)'};`,
    `  --vi-border-strong: ${c['border-tonal-strong-base'] || 'oklch(0.700 0.022 275)'};`,
    '  --vi-accent-focus: oklch(0.66 0.220 292.7);',
    '  --vi-accent-ink: oklch(0.78 0.160 292.7);',
    '  --vi-accent-solid: oklch(0.56 0.230 292.7);',
    '  --vi-accent-on-solid: oklch(0.99 0.002 275);',
    '  --vi-accent-soft: color-mix(in oklch, var(--vi-accent-focus) 14%, transparent);',
    '  --vi-accent-border: color-mix(in oklab, var(--vi-accent-focus) 58%, var(--vi-border-interactive));',
    '  --vi-font-sans: var(--vi-typography-typography-family-sans-base);',
    '  --vi-font-mono: var(--vi-typography-typography-family-mono-base);',
    `  --vi-wash-horizon: ${fx['ambient-wash-horizon-base'] ? 'var(--vi-effects-ambient-wash-horizon-base)' : 'none'};`,
    `  --vi-wash-veil: ${fx['ambient-wash-veil-base'] ? 'var(--vi-effects-ambient-wash-veil-base)' : 'none'};`,
    '  --vi-radius-outer: 12px;',
    '  --vi-radius-inner: 8px;',
  );

  lines.push('}', '', ':root, [data-theme] {');
  const suiteVarRef = (token) => (
    Array.isArray(token) ? `var(--vi-${token[0]}, var(--vi-${token[1]}))` : `var(--vi-${token})`
  );
  for (const [name, token] of Object.entries(CHAT_VARS)) {
    lines.push(`  --vi-chat-${name}: ${suiteVarRef(token)};`);
  }
  for (const [name, token] of Object.entries(PLUGIN_VARS)) {
    lines.push('  --vi-plugin-' + name + ': ' + suiteVarRef(token) + ';');
  }
  for (const [name, token] of Object.entries(GRAPH_VARS)) {
    lines.push('  --vi-' + name + ': ' + suiteVarRef(token) + ';');
  }
  lines.push('}');
  return lines.join('\n') + '\n';
}

/**
 * dist/glass.css — the crystal material as plain CSS with literal values.
 *
 * Safari does not resolve custom properties inside `-webkit-backdrop-filter`,
 * so every backdrop declaration is written out with both the prefixed and the
 * unprefixed property (ADR-006). Class names are consumer API.
 */
function emitGlassCSS(tokens) {
  const fx = tokens.effects;
  const sp = tokens.spacing;
  const need = (key) => {
    if (fx[key] === undefined) throw new Error(`effects.${key} is required by emitGlassCSS`);
    return fx[key];
  };
  const surface = need('glass-crystal-surface-base');
  const surfaceHover = need('glass-crystal-surface-hover');
  const rim = need('glass-crystal-rim-base');
  const rimHover = need('glass-crystal-rim-hover');
  const highlight = need('glass-crystal-highlight-base');
  const sheen = need('glass-crystal-sheen-base');
  const shadow = need('glass-crystal-shadow-base');
  const backdrop = need('glass-crystal-backdrop-base');
  const core = need('glass-crystal-core-base');
  const solid = need('glass-crystal-solid-base');
  const focusAccent = tokens.colors['surface-accent-violet-base'];
  const shellRadius = sp['layout-radius-glass-base'];
  const bezel = sp['layout-padding-bezel-base'];
  const coreRadius = sp['layout-radius-standard-base'];
  const pillRadius = sp['layout-radius-full-base'];
  // Rim is an inset box-shadow, not a border box, so shell/bezel/core stay
  // concentric: 20px = 6px + 14px with no 1px border eating into the core.
  const rimShadow = (color) => `inset 0 0 0 1px ${color}`;

  const solidFallback = (indent) => [
    `${indent}background-color: ${solid};`,
    `${indent}background-image: none;`,
    `${indent}-webkit-backdrop-filter: none;`,
    `${indent}backdrop-filter: none;`,
    `${indent}box-shadow: ${rimShadow(rim)}, ${shadow};`,
  ].join('\n');

  // The hover rule must be restated: its specificity beats `.vi-glass`, so a
  // translucent hover fill would otherwise leak into the solid fallback.
  const fallbackRule = (indent) => [
    `${indent}.vi-glass,`,
    `${indent}.vi-glass-shell {`,
    solidFallback(`${indent}  `),
    `${indent}}`,
    `${indent}.vi-glass--control:hover,`,
    `${indent}.vi-glass--control:focus-within {`,
    `${indent}  background-color: ${solid};`,
    `${indent}  box-shadow: ${rimShadow(rimHover)}, ${shadow};`,
    `${indent}}`,
  ].join('\n');

  return [
    '/* GENERATED BY scripts/generate-tokens.js — DO NOT EDIT. */',
    '/* Source: DESIGN.md effects/spacing tokens (ADR-006). Run `npm run tokens` to regenerate. */',
    '/* Literal declarations on purpose: Safari ignores custom properties in -webkit-backdrop-filter. */',
    '',
    '.vi-glass,',
    '.vi-glass-shell {',
    `  background-color: ${surface};`,
    `  background-image: ${sheen};`,
    '  border: 0;',
    `  box-shadow: ${rimShadow(rim)}, ${highlight}, ${shadow};`,
    `  -webkit-backdrop-filter: ${backdrop};`,
    `  backdrop-filter: ${backdrop};`,
    '}',
    '',
    '.vi-glass--control:hover,',
    '.vi-glass--control:focus-within {',
    `  background-color: ${surfaceHover};`,
    `  box-shadow: ${rimShadow(rimHover)}, ${highlight}, ${shadow};`,
    '}',
    '',
    '/* Focus outlines use surface-accent-violet-base (ADR-011 item 10). */',
    '.vi-glass--control:focus-within {',
    `  outline: 2px solid ${focusAccent};`,
    '  outline-offset: 2px;',
    '}',
    '',
    '/* Double bezel: outer shell 20px, 6px padding, inner core 14px (concentric). */',
    '.vi-glass-shell {',
    `  border-radius: ${shellRadius};`,
    `  padding: ${bezel};`,
    '}',
    '',
    '.vi-glass-core {',
    `  border-radius: ${coreRadius};`,
    `  background-color: ${core};`,
    '}',
    '',
    '/* Pill shapes for island nav, question bar and persona switcher. */',
    '.vi-glass-shell--pill {',
    `  border-radius: ${pillRadius};`,
    '}',
    '',
    '.vi-glass-core--pill {',
    `  border-radius: ${pillRadius};`,
    '}',
    '',
    '/* Solid surface with the same rim wherever the blur cannot or must not render. */',
    '@media (prefers-reduced-transparency: reduce) {',
    fallbackRule('  '),
    '}',
    '',
    '@media (prefers-contrast: more) {',
    fallbackRule('  '),
    '}',
    '',
    '@media (forced-colors: active) {',
    '  .vi-glass,',
    '  .vi-glass-shell {',
    '    background-color: Canvas;',
    '    background-image: none;',
    '    -webkit-backdrop-filter: none;',
    '    backdrop-filter: none;',
    `    box-shadow: ${rimShadow('CanvasText')};`,
    '  }',
    '  .vi-glass--control:hover,',
    '  .vi-glass--control:focus-within {',
    '    background-color: Canvas;',
    `    box-shadow: ${rimShadow('Highlight')};`,
    '  }',
    '  .vi-glass--control:focus-within {',
    '    outline-color: Highlight;',
    '  }',
    '  .vi-glass-core {',
    '    background-color: Canvas;',
    '  }',
    '}',
    '',
    '@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {',
    fallbackRule('  '),
    '}',
    '',
    '/* Runtime opaque material toggle (data-glass="opaque") */',
    ':where([data-glass="opaque"]) .vi-glass,',
    ':where([data-glass="opaque"]) .vi-glass-shell {',
    solidFallback('  '),
    '}',
    ':where([data-glass="opaque"]) .vi-glass--control:hover,',
    ':where([data-glass="opaque"]) .vi-glass--control:focus-within {',
    `  background-color: ${solid};`,
    `  box-shadow: ${rimShadow(rimHover)}, ${shadow};`,
    '}',
    '',
  ].join('\n');
}

/**
 * dist/catalog.css — Tailwind utilities for preview/ fragments only.
 * Not shipped to consumers; the catalog needs it so fragments render styled.
 */
function emitCatalogCSS(outDir = DIST_DIR) {
  const cli = require.resolve('tailwindcss/lib/cli.js');
  const input = path.join(os.tmpdir(), `videsign-catalog-${process.pid}.css`);
  const output = path.join(outDir, 'catalog.css');
  const tmpOutput = path.join(outDir, `.catalog.css.${process.pid}.${Date.now()}.tmp`);
  fs.writeFileSync(input, '@tailwind base;\n@tailwind components;\n@tailwind utilities;\n', 'utf-8');
  try {
    execFileSync(
      process.execPath,
      [cli, '-c', path.join(outDir, 'tailwind.config.js'), '-i', input, '-o', tmpOutput],
      { cwd: ROOT, stdio: ['ignore', 'ignore', 'pipe'] },
    );
    fs.renameSync(tmpOutput, output);
  } finally {
    fs.rmSync(input, { force: true });
    fs.rmSync(tmpOutput, { force: true });
  }
  return output;
}

/** Contrast-verified VWXYZ Intelligence Palette accent ramps per theme. */
const VWXYZ_PALETTES = {
  violet: {
    dark: { focus: 'oklch(0.66 0.220 292.7)', ink: 'oklch(0.78 0.160 292.7)', solid: 'oklch(0.56 0.230 292.7)', onSolid: 'oklch(0.99 0.002 275)' },
    light: { focus: 'oklch(0.46 0.240 292.7)', ink: 'oklch(0.44 0.235 292.7)', solid: 'oklch(0.46 0.240 292.7)', onSolid: 'oklch(0.99 0.002 275)' },
    hc: { focus: 'oklch(0.80 0.200 292.7)', ink: 'oklch(0.86 0.150 292.7)', solid: 'oklch(0.42 0.240 292.7)', onSolid: 'oklch(0.99 0.002 275)' },
  },
  wisteria: {
    dark: { focus: 'oklch(0.74 0.130 280)', ink: 'oklch(0.82 0.105 280)', solid: 'oklch(0.74 0.125 280)', onSolid: 'oklch(0.14 0.025 275)' },
    light: { focus: 'oklch(0.47 0.175 280)', ink: 'oklch(0.43 0.180 280)', solid: 'oklch(0.45 0.185 280)', onSolid: 'oklch(0.99 0.002 275)' },
    hc: { focus: 'oklch(0.84 0.125 280)', ink: 'oklch(0.89 0.095 280)', solid: 'oklch(0.40 0.185 280)', onSolid: 'oklch(0.99 0.002 275)' },
  },
  xylia: {
    dark: { focus: 'oklch(0.64 0.215 22.5)', ink: 'oklch(0.76 0.165 22.5)', solid: 'oklch(0.54 0.215 22.5)', onSolid: 'oklch(0.99 0.002 275)' },
    light: { focus: 'oklch(0.47 0.205 22.5)', ink: 'oklch(0.44 0.205 22.5)', solid: 'oklch(0.45 0.205 22.5)', onSolid: 'oklch(0.99 0.002 275)' },
    hc: { focus: 'oklch(0.76 0.185 22.5)', ink: 'oklch(0.85 0.140 22.5)', solid: 'oklch(0.40 0.200 22.5)', onSolid: 'oklch(0.99 0.002 275)' },
  },
  yarrow: {
    dark: { focus: 'oklch(0.76 0.165 75.5)', ink: 'oklch(0.82 0.150 75.5)', solid: 'oklch(0.76 0.165 75.5)', onSolid: 'oklch(0.14 0.020 275)' },
    light: { focus: 'oklch(0.52 0.150 75.5)', ink: 'oklch(0.46 0.135 75.5)', solid: 'oklch(0.46 0.135 75.5)', onSolid: 'oklch(0.99 0.002 275)' },
    hc: { focus: 'oklch(0.86 0.155 75.5)', ink: 'oklch(0.90 0.135 75.5)', solid: 'oklch(0.40 0.125 75.5)', onSolid: 'oklch(0.99 0.002 275)' },
  },
  zinnia: {
    dark: { focus: 'oklch(0.66 0.215 343.5)', ink: 'oklch(0.78 0.165 343.5)', solid: 'oklch(0.54 0.220 343.5)', onSolid: 'oklch(0.99 0.002 275)' },
    light: { focus: 'oklch(0.47 0.210 343.5)', ink: 'oklch(0.44 0.210 343.5)', solid: 'oklch(0.45 0.210 343.5)', onSolid: 'oklch(0.99 0.002 275)' },
    hc: { focus: 'oklch(0.79 0.185 343.5)', ink: 'oklch(0.87 0.145 343.5)', solid: 'oklch(0.40 0.205 343.5)', onSolid: 'oklch(0.99 0.002 275)' },
  },
};

function emitAccentVars(ramp, softMix, remapSurfaceViolet) {
  const out = [
    `  --vi-accent-focus: ${ramp.focus};`,
    `  --vi-accent-ink: ${ramp.ink};`,
    `  --vi-accent-solid: ${ramp.solid};`,
    `  --vi-accent-on-solid: ${ramp.onSolid};`,
    `  --vi-accent-soft: color-mix(in oklch, var(--vi-accent-focus) ${softMix}, transparent);`,
    '  --vi-accent-border: color-mix(in oklab, var(--vi-accent-focus) 58%, var(--vi-border-interactive));',
    '  --vi-chat-focus-ring: var(--vi-accent-focus);',
    '  --vi-graph-focus: var(--vi-accent-focus);',
    '  --vi-colors-border-chat-focus-base: var(--vi-accent-focus);',
  ];
  if (remapSurfaceViolet) {
    out.push(
      '  --vi-colors-surface-accent-violet-base: var(--vi-accent-solid);',
      '  --vi-colors-surface-accent-violet-hover: var(--vi-accent-solid);',
      '  --vi-colors-text-content-accent-violet-base: var(--vi-accent-ink);',
      '  --vi-colors-text-content-on-accent-base: var(--vi-accent-on-solid);',
    );
  }
  return out;
}

/** Theme mappings are generated here; product consumers never supply theme values. */
function emitThemeCSS(tokens) {
  // The dark (default) ramp is emitted first on purpose: [data-theme="light"]
  // and the accent selectors share specificity (0,1,0), so a light page without
  // data-palette must find the light block AFTER the dark block to win.
  const lines = [
    '/* GENERATED BY scripts/generate-tokens.js - DO NOT EDIT. */',
    ':root,',
    '[data-theme="dark"] {',
    '  color-scheme: dark;',
    ...emitAccentVars(VWXYZ_PALETTES.violet.dark, '14%', false),
    '}',
    '[data-theme="light"] {',
    '  color-scheme: light;',
  ];
  for (const [key, value] of Object.entries(tokens.colors)) {
    if (key.endsWith('-light')) lines.push(`  --vi-colors-${key.slice(0, -6)}-base: ${value};`);
  }
  lines.push(
    `  --vi-effects-glass-crystal-solid-base: ${tokens.effects['glass-crystal-solid-light']};`,
    `  --vi-effects-glass-crystal-core-base: ${tokens.effects['glass-crystal-solid-light']};`,
    `  --vi-surface-canvas: ${tokens.colors['surface-tonal-recessed-light'] || 'oklch(0.950 0.007 275)'};`,
    `  --vi-surface-shell: ${tokens.colors['surface-tonal-primary-light'] || 'oklch(0.975 0.005 275)'};`,
    `  --vi-surface-card: ${tokens.colors['surface-tonal-elevated-light'] || 'oklch(1.000 0.000 275)'};`,
    `  --vi-surface-elevated: ${tokens.colors['surface-tonal-floating-light'] || 'oklch(0.920 0.009 275)'};`,
    `  --vi-ink-primary: ${tokens.colors['ink-text-primary-light'] || 'oklch(0.160 0.020 275)'};`,
    `  --vi-ink-secondary: ${tokens.colors['ink-text-secondary-light'] || 'oklch(0.310 0.020 275)'};`,
    `  --vi-ink-muted: ${tokens.colors['ink-text-muted-light'] || 'oklch(0.410 0.020 275)'};`,
    '  --vi-border-subtle: oklch(0.16 0.02 275 / 0.14);',
    `  --vi-border-interactive: ${tokens.colors['border-tonal-interactive-light'] || 'oklch(0.480 0.025 275)'};`,
    `  --vi-border-strong: ${tokens.colors['border-tonal-strong-light'] || 'oklch(0.360 0.025 275)'};`,
    `  --vi-wash-horizon: ${tokens.effects['ambient-wash-horizon-light'] ? 'var(--vi-effects-ambient-wash-horizon-light)' : 'none'};`,
    `  --vi-wash-veil: ${tokens.effects['ambient-wash-veil-light'] ? 'var(--vi-effects-ambient-wash-veil-light)' : 'none'};`,
    ...emitAccentVars(VWXYZ_PALETTES.violet.light, '10%', false),
    '}',
    '[data-theme="high-contrast"] {',
    '  color-scheme: dark;',
    `  --vi-surface-canvas: ${tokens.colors['surface-tonal-recessed-hc'] || 'oklch(0.060 0.008 275)'};`,
    `  --vi-surface-shell: ${tokens.colors['surface-tonal-primary-hc'] || 'oklch(0.090 0.010 275)'};`,
    `  --vi-surface-card: ${tokens.colors['surface-tonal-elevated-hc'] || 'oklch(0.120 0.012 275)'};`,
    `  --vi-surface-elevated: ${tokens.colors['surface-tonal-floating-hc'] || 'oklch(0.160 0.014 275)'};`,
    `  --vi-ink-primary: ${tokens.colors['ink-text-primary-hc'] || 'oklch(0.990 0.002 275)'};`,
    `  --vi-ink-secondary: ${tokens.colors['ink-text-secondary-hc'] || 'oklch(0.900 0.008 275)'};`,
    `  --vi-ink-muted: ${tokens.colors['ink-text-muted-hc'] || 'oklch(0.810 0.010 275)'};`,
    '  --vi-border-subtle: oklch(1 0 0 / 0.28);',
    `  --vi-border-interactive: ${tokens.colors['border-tonal-interactive-hc'] || 'oklch(0.740 0.020 275)'};`,
    `  --vi-border-strong: ${tokens.colors['border-tonal-strong-hc'] || 'oklch(0.880 0.018 275)'};`,
    `  --vi-wash-horizon: ${tokens.effects['ambient-wash-horizon-base'] ? 'var(--vi-effects-ambient-wash-horizon-base)' : 'none'};`,
    `  --vi-wash-veil: ${tokens.effects['ambient-wash-veil-base'] ? 'var(--vi-effects-ambient-wash-veil-base)' : 'none'};`,
    '  --vi-accent-focus: oklch(0.80 0.200 292);',
    '  --vi-accent-ink: oklch(0.86 0.150 292.7);',
    '  --vi-accent-solid: oklch(0.42 0.240 292.7);',
    '  --vi-accent-on-solid: oklch(0.99 0.002 275);',
    '  --vi-accent-soft: color-mix(in oklch, var(--vi-accent-focus) 22%, transparent);',
    '  --vi-accent-border: color-mix(in oklab, var(--vi-accent-focus) 58%, var(--vi-border-interactive));',
    '  --vi-colors-surface-background-primary-base: var(--vi-surface-canvas);',
    '  --vi-colors-surface-background-secondary-base: var(--vi-surface-card);',
    '  --vi-colors-surface-background-tertiary-base: var(--vi-surface-elevated);',
    '  --vi-colors-text-content-primary-base: var(--vi-ink-primary);',
    '  --vi-colors-text-content-secondary-base: var(--vi-ink-secondary);',
    '  --vi-colors-border-separator-primary-base: var(--vi-border-interactive);',
    '  --vi-colors-border-graph-line-base: var(--vi-border-strong);',
    '  --vi-colors-surface-accent-violet-base: oklch(0.42 0.240 292);',
    '  --vi-colors-surface-accent-violet-hover: var(--vi-accent-solid);',
    '  --vi-colors-border-chat-focus-base: var(--vi-accent-focus);',
    '  --vi-colors-border-chat-subtle-base: var(--vi-border-subtle);',
    '  --vi-colors-border-chat-strong-base: var(--vi-border-strong);',
    '  --vi-colors-surface-chat-canvas-base: var(--vi-surface-canvas);',
    '  --vi-colors-surface-chat-rail-base: var(--vi-surface-shell);',
    '  --vi-colors-surface-chat-composer-base: var(--vi-surface-card);',
    '  --vi-colors-surface-chat-composer-hover-base: var(--vi-surface-elevated);',
    '  --vi-colors-surface-chat-user-bubble-base: var(--vi-surface-elevated);',
    '  --vi-colors-surface-plugin-surface-base: var(--vi-surface-canvas);',
    '  --vi-colors-surface-plugin-row-hover-base: var(--vi-surface-elevated);',
    '  --vi-colors-surface-plugin-badge-bg-base: var(--vi-surface-elevated);',
    '  --vi-colors-surface-plugin-attention-bg-base: oklch(0.22 0.060 74);',
    '  --vi-colors-border-plugin-attention-base: oklch(0.82 0.140 74);',
    '  --vi-colors-surface-graph-canvas-base: var(--vi-surface-canvas);',
    '  --vi-colors-surface-graph-inspector-base: var(--vi-surface-card);',
    '  --vi-colors-border-graph-explorer-base: var(--vi-border-strong);',
    '  --vi-chat-focus-ring: var(--vi-accent-focus);',
    '  --vi-graph-focus: var(--vi-accent-focus);',
    '}',
  );
  for (const [palette, themeRamps] of Object.entries(VWXYZ_PALETTES)) {
    const remap = palette !== 'violet';
    lines.push(
      `:root[data-palette="${palette}"], [data-palette="${palette}"], :root[data-theme="dark"][data-palette="${palette}"], [data-theme="dark"][data-palette="${palette}"], [data-theme="dark"] [data-palette="${palette}"] {`,
      ...emitAccentVars(themeRamps.dark, '14%', remap),
      '}',
      `:root[data-theme="light"][data-palette="${palette}"], [data-theme="light"][data-palette="${palette}"], [data-theme="light"] [data-palette="${palette}"] {`,
      ...emitAccentVars(themeRamps.light, '10%', remap),
      '}',
      `:root[data-theme="high-contrast"][data-palette="${palette}"], [data-theme="high-contrast"][data-palette="${palette}"], [data-theme="high-contrast"] [data-palette="${palette}"] {`,
      ...emitAccentVars(themeRamps.hc, '22%', remap),
      '}',
    );
  }
  lines.push(
    '[data-theme="high-contrast"] .vi-glass, [data-theme="high-contrast"] .vi-glass-shell, [data-theme="high-contrast"] .vi-glass--control:hover, [data-theme="high-contrast"] .vi-glass--control:focus-within {',
    '  background: oklch(0.12 0.012 275);',
    '  border: 0;',
    '  backdrop-filter: none;',
    '  -webkit-backdrop-filter: none;',
    '  box-shadow: inset 0 0 0 1px oklch(0.74 0.020 275);',
    '}',
    '[data-theme="high-contrast"] .vi-glass-core { background: oklch(0.09 0.010 275); }',
    '[data-theme="light"] .vi-glass, [data-theme="light"] .vi-glass-shell, [data-theme="light"] .vi-glass--control:hover, [data-theme="light"] .vi-glass--control:focus-within {',
    `  background: ${tokens.effects['glass-crystal-solid-light']};`, '  border: 0;', '  backdrop-filter: none;', '  -webkit-backdrop-filter: none;',
    `  box-shadow: inset 0 0 0 1px ${tokens.effects['glass-crystal-rim-light']};`, '}',
    `[data-theme="light"] .vi-glass-core { background: ${tokens.effects['glass-crystal-solid-light']}; }`,
    '@media (forced-colors: active) {',
    '  [data-theme] .vi-glass, [data-theme] .vi-glass-shell, [data-theme] .vi-glass-core { background: Canvas; color: CanvasText; backdrop-filter: none; -webkit-backdrop-filter: none; }', '}', '');
  return lines.join('\n');
}

/**
 * Stage backdrop primitive (ADR-013 item 1): the stylesheet as shipped, and one rendered SVG per
 * variant, so a static consumer can inline the markup without running the renderer.
 */
function emitStageArtifacts() {
  const { renderStageSvg, STAGE_VARIANT_OPACITY } = require('../lib/stage');
  const outputs = { 'stage.css': fs.readFileSync(path.join(__dirname, '..', 'lib', 'stage.css'), 'utf-8') };
  for (const variant of Object.keys(STAGE_VARIANT_OPACITY)) {
    outputs[`stage-${variant}.svg`] = `${renderStageSvg({ variant })}\n`;
  }
  return outputs;
}

/** Persona dialects (ADR-015): the agent-surface stylesheet and the resolved values. */
function emitDialectArtifacts(tokens) {
  const { emitDialectCss, resolveDialects } = require('../lib/dialects');
  const { classify } = require('./lib/token-values');
  return {
    'dialects.css': emitDialectCss(),
    'dialects.json': `${JSON.stringify(resolveDialects(tokens, classify), null, 2)}\n`,
  };
}

/**
 * Memory field primitive (ADR-018): the stylesheet as shipped and one rendered sample of each
 * figure, so a static consumer can inspect the markup without running the renderer.
 */
function emitMemoryFieldArtifacts() {
  const mf = require('../lib/memory-field');
  const layout = mf.layoutMemoryField(mf.sampleMemoryField(), { seed: 5 });
  return {
    'memory-field.css': fs.readFileSync(path.join(__dirname, '..', 'lib', 'memory-field.css'), 'utf-8'),
    'memory-field-sample.svg': `${mf.renderMemoryFieldSvg(layout, { title: 'Memory field sample' })}\n`,
    'memory-pipeline-sample.svg': `${mf.renderMemoryPipelineSvg(mf.SAMPLE_PIPELINE, { title: 'Memory pipeline sample' })}\n`,
  };
}

/**
 * Orbital chromatic capsule field primitive: zero-hex oklch() stylesheet plus browser-ready
 * ES modules stripped natively from the TypeScript engine and Web Component sources.
 */
function emitOrbitalFieldArtifacts() {
  const { stripTypeScriptTypes } = require('module');
  const engineTs = fs.readFileSync(path.join(__dirname, '..', 'lib', 'orbital-field-engine.ts'), 'utf-8');
  const componentTs = fs.readFileSync(path.join(__dirname, '..', 'lib', 'vi-orbital-field.ts'), 'utf-8');
  const engineJs = stripTypeScriptTypes(engineTs, { mode: 'strip' });
  const componentJs = stripTypeScriptTypes(componentTs, { mode: 'strip' })
    .replace(/\.\/orbital-field-engine\.ts/g, './orbital-field-engine.js');
  return {
    'vi-orbital-hero.css': fs.readFileSync(path.join(__dirname, '..', 'lib', 'vi-orbital-hero.css'), 'utf-8'),
    'orbital-field-engine.js': engineJs,
    'vi-orbital-field.js': componentJs,
  };
}

/**
 * Modern documentation portal layout and renderer: zero-hex oklch() container-query stylesheet
 * plus CSP-safe vanilla JS progressive-enhancement controller.
 */
function emitDocsPortalArtifacts() {
  return {
    'docs-portal.css': fs.readFileSync(path.join(__dirname, '..', 'lib', 'docs-portal.css'), 'utf-8'),
    'docs-portal.js': fs.readFileSync(path.join(__dirname, '..', 'lib', 'docs-portal.js'), 'utf-8'),
  };
}

/**
 * Modernized Settings architecture: zero-hex oklch() container-query stylesheet plus
 * CSP-safe vanilla JS progressive-enhancement controller.
 */
function emitSettingsSurfaceArtifacts() {
  return {
    'settings-surface.css': fs.readFileSync(path.join(__dirname, '..', 'lib', 'settings-surface.css'), 'utf-8'),
    'settings-surface.js': fs.readFileSync(path.join(__dirname, '..', 'lib', 'settings-surface.js'), 'utf-8'),
  };
}

/**
 * Modernized Skills, Agents, and Projects Library surfaces: zero-hex oklch() container-query
 * stylesheet plus CSP-safe vanilla JS progressive-enhancement controller.
 */
function emitLibrarySurfaceArtifacts() {
  return {
    'library-surface.css': fs.readFileSync(path.join(__dirname, '..', 'lib', 'library-surface.css'), 'utf-8'),
    'library-surface.js': fs.readFileSync(path.join(__dirname, '..', 'lib', 'library-surface.js'), 'utf-8'),
  };
}

/**
 * Responsive specimen layouts: zero-hex oklch() CSS Subgrid and @container layout utilities
 * for viewport-frame-set, brief-contract-card, data-table, bento-feature-grid, and hero/KPI grids.
 */
function emitSpecimenLayoutArtifacts() {
  return {
    'specimen-layouts.css': fs.readFileSync(path.join(__dirname, '..', 'lib', 'specimen-layouts.css'), 'utf-8'),
  };
}

/**
 * Core production components: zero-hex oklch() stylesheet + CSP-safe vanilla JS controller
 * for combobox, date-range-picker, tooltip/hover-card, file-tree, resizable split pane,
 * telemetry chart, reasoning trace, inline citation popover, destructive guard, and error boundary.
 */
function emitCoreComponentArtifacts() {
  return {
    'core-components.css': fs.readFileSync(path.join(__dirname, '..', 'lib', 'core-components.css'), 'utf-8'),
    'core-components.js': fs.readFileSync(path.join(__dirname, '..', 'lib', 'core-components.js'), 'utf-8'),
  };
}

/**
 * Extended UI primitives and command bar: zero-hex oklch() stylesheet + CSP-safe vanilla JS
 * controller for context-menu-popover, keyboard-shortcuts-sheet, avatar-group-presence, and copy-command-bar.
 */
function emitExtendedPrimitivesArtifacts() {
  return {
    'extended-primitives.css': fs.readFileSync(path.join(__dirname, '..', 'lib', 'extended-primitives.css'), 'utf-8'),
    'extended-primitives.js': fs.readFileSync(path.join(__dirname, '..', 'lib', 'extended-primitives.js'), 'utf-8'),
  };
}

/**
 * Workspace and conversation components: zero-hex oklch() stylesheet + CSP-safe vanilla JS
 * controller for voice-capture-bar, input-request-card, run-plan-checklist, and notification-inbox-panel.
 */
function emitWorkspaceComponentsArtifacts() {
  return {
    'workspace-components.css': fs.readFileSync(path.join(__dirname, '..', 'lib', 'workspace-components.css'), 'utf-8'),
    'workspace-components.js': fs.readFileSync(path.join(__dirname, '..', 'lib', 'workspace-components.js'), 'utf-8'),
  };
}

/**
 * Family contract inspector components (Capillary, Myosotis, Aestivation, Drosera, Trellis):
 * zero-hex oklch() stylesheet + CSP-safe vanilla JS controller.
 */
function emitFamilyContractsArtifacts() {
  return {
    'family-contracts.css': fs.readFileSync(path.join(__dirname, '..', 'lib', 'family-contracts.css'), 'utf-8'),
    'family-contracts.js': fs.readFileSync(path.join(__dirname, '..', 'lib', 'family-contracts.js'), 'utf-8'),
  };
}

/**
 * Family workbench surface components (Seed model profile, Bloom trace/eval, Docs ledger/stack):
 * zero-hex oklch() stylesheet + CSP-safe vanilla JS controller.
 */
function emitFamilySurfacesArtifacts() {
  return {
    'family-surfaces.css': fs.readFileSync(path.join(__dirname, '..', 'lib', 'family-surfaces.css'), 'utf-8'),
    'family-surfaces.js': fs.readFileSync(path.join(__dirname, '..', 'lib', 'family-surfaces.js'), 'utf-8'),
  };
}

/**
 * Harness runtime components (CAP-03 schema repair, CAP-17 sandbox policy, CAP-06 owner decision, CAP-12 step graph):
 * zero-hex oklch() stylesheet + CSP-safe vanilla JS controller.
 */
function emitHarnessRuntimeArtifacts() {
  return {
    'harness-runtime.css': fs.readFileSync(path.join(__dirname, '..', 'lib', 'harness-runtime.css'), 'utf-8'),
    'harness-runtime.js': fs.readFileSync(path.join(__dirname, '..', 'lib', 'harness-runtime.js'), 'utf-8'),
  };
}

/**
 * Bloom and Capillary workflow components (session setup composer, symbol-outline token map, seat fanout, research flow):
 * zero-hex oklch() stylesheet + CSP-safe vanilla JS controller.
 */
function emitBloomWorkflowsArtifacts() {
  return {
    'bloom-workflows.css': fs.readFileSync(path.join(__dirname, '..', 'lib', 'bloom-workflows.css'), 'utf-8'),
    'bloom-workflows.js': fs.readFileSync(path.join(__dirname, '..', 'lib', 'bloom-workflows.js'), 'utf-8'),
  };
}

function emitSiteBlocksArtifacts() {
  const cssPath = path.join(__dirname, '..', 'lib', 'site-blocks.css');
  const jsPath = path.join(__dirname, '..', 'lib', 'site-blocks.js');
  const artifacts = {};
  if (fs.existsSync(cssPath)) artifacts['site-blocks.css'] = fs.readFileSync(cssPath, 'utf-8');
  if (fs.existsSync(jsPath)) artifacts['site-blocks.js'] = fs.readFileSync(jsPath, 'utf-8');
  return artifacts;
}

function emitPullAdapterArtifact() {
  const adapterPath = path.join(__dirname, '..', 'lib', 'pull-adapter.js');
  return fs.existsSync(adapterPath)
    ? { 'pull-adapter.js': fs.readFileSync(adapterPath, 'utf-8') }
    : {};
}

function emitJSON(tokens) {
  return JSON.stringify(tokens, null, 2) + '\n';
}

// --- Main ---

function resolveOutDir(args) {
  for (let i = 0; i < args.length; i += 1) {
    if (args[i] === '--out-dir' && args[i + 1]) return path.resolve(args[i + 1]);
    if (args[i].startsWith('--out-dir=')) return path.resolve(args[i].slice('--out-dir='.length));
  }
  if (process.env.VIDESIGN_OUT_DIR) return path.resolve(process.env.VIDESIGN_OUT_DIR);
  return DIST_DIR;
}

function writeAtomic(filePath, content) {
  const tmpPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  try {
    fs.writeFileSync(tmpPath, content, 'utf-8');
    fs.renameSync(tmpPath, filePath);
  } finally {
    if (fs.existsSync(tmpPath)) fs.rmSync(tmpPath, { force: true });
  }
}

function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes('--dry-run');
  const outDir = resolveOutDir(args);
  const isDefaultDist = path.resolve(outDir) === path.resolve(DIST_DIR);

  const content = fs.readFileSync(DESIGN_FILE, 'utf-8');
  const tokens = parseFrontMatter(content);

  const standardArtifacts = generateStandardArtifacts(tokens);
  const outputs = {
    'tailwind.config.js': emitTailwindConfig(tokens),
    'tokens.css': emitCSS(tokens),
    'themes.css': emitThemeCSS(tokens),
    'tokens.json': emitJSON(tokens),
    'glass.css': emitGlassCSS(tokens),
    'chat.css': fs.readFileSync(path.join(ROOT, 'lib', 'chat.css'), 'utf-8'),
    'plugins.css': fs.readFileSync(path.join(ROOT, 'lib', 'plugins.css'), 'utf-8'),
    'memory-graph-explorer.css': fs.readFileSync(path.join(ROOT, 'lib', 'memory-graph-explorer.css'), 'utf-8'),
    'memory-graph-explorer.js': fs.readFileSync(path.join(ROOT, 'lib', 'memory-graph-explorer-client.js'), 'utf-8'),
    'memory-graph-explorer.json': JSON.stringify(require('../lib/memory-graph-explorer').buildExplorerFixture()) + '\n',
    'standard.json': standardArtifacts['standard.json'],
    'standard.md': standardArtifacts['standard.md'],
    'components.manifest.json': `${JSON.stringify(buildComponentsManifest(COMPONENT_CATALOG, tokens), null, 2)}\n`,
    ...emitStageArtifacts(),
    ...require('./generate-platforms').emitPlatformArtifacts(tokens),
    ...emitDialectArtifacts(tokens),
    ...emitMemoryFieldArtifacts(),
    ...emitOrbitalFieldArtifacts(),
    ...emitDocsPortalArtifacts(),
    ...emitSettingsSurfaceArtifacts(),
    ...emitLibrarySurfaceArtifacts(),
    ...emitSpecimenLayoutArtifacts(),
    ...emitCoreComponentArtifacts(),
    ...emitExtendedPrimitivesArtifacts(),
    ...emitWorkspaceComponentsArtifacts(),
    ...emitFamilyContractsArtifacts(),
    ...emitFamilySurfacesArtifacts(),
    ...emitHarnessRuntimeArtifacts(),
    ...emitBloomWorkflowsArtifacts(),
    ...emitSiteBlocksArtifacts(),
    ...emitPullAdapterArtifact(),
  };

  if (dryRun) {
    for (const [file, content] of Object.entries(outputs)) {
      process.stdout.write(`\n=== dist/${file} ===\n`);
      process.stdout.write(content);
    }
    return;
  }

  if (!fs.existsSync(outDir)) {
    fs.mkdirSync(outDir, { recursive: true });
  }

  for (const [file, content] of Object.entries(outputs)) {
    const filePath = path.join(outDir, file);
    writeAtomic(filePath, content);
    process.stdout.write(`wrote dist/${file}\n`);
  }

  emitCatalogCSS(outDir);
  process.stdout.write('wrote dist/catalog.css\n');

  if (isDefaultDist) {
    const { syncFixtureMetrics } = require('./sync-fixture-metrics');
    const syncedFixtures = syncFixtureMetrics(ROOT, COMPONENT_CATALOG.length);
    if (syncedFixtures.length) {
      process.stdout.write(`synced manifest metrics in ${syncedFixtures.length} preview fragment(s)\n`);
    }
  }
}

if (require.main === module) {
  main();
}

module.exports = {
  parseFrontMatter,
  emitTailwindConfig,
  emitCSS,
  emitJSON,
  emitThemeCSS,
  emitGlassCSS,
  emitCatalogCSS,
  emitStageArtifacts,
  emitDialectArtifacts,
  emitMemoryFieldArtifacts,
  emitOrbitalFieldArtifacts,
  emitDocsPortalArtifacts,
  emitSettingsSurfaceArtifacts,
  emitLibrarySurfaceArtifacts,
  emitSpecimenLayoutArtifacts,
  emitCoreComponentArtifacts,
  emitExtendedPrimitivesArtifacts,
  emitWorkspaceComponentsArtifacts,
  emitFamilyContractsArtifacts,
  emitFamilySurfacesArtifacts,
  emitHarnessRuntimeArtifacts,
  emitBloomWorkflowsArtifacts,
  emitSiteBlocksArtifacts,
};
