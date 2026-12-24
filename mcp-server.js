#!/usr/bin/env node

/**
 * videsign MCP Server (Read-Only)
 *
 * Exposes DESIGN.md, SKILL.md, the VWXYZ canon files, and all preview/ HTML
 * fragments as read-only resources to AI agents in product repositories.
 * Fragments are auto-discovered at startup — no manual resource list to maintain.
 *
 * Tools: `resolve_token` (one token value), `style_pack` (the canon style pack),
 * `check_contrast` (WCAG ratio of two colours or tokens), `memory_field` (the ADR-018
 * memory field SVG, text equivalent and contrast report), `stage_backdrop` (the ADR-013
 * stage SVG with its contrast report), `component_catalog` (discover and fetch
 * modular Nocturne HTML components), `search_components` (compact filtered discovery
 * with workspace sub-facets and stability/surface filters), and `pull_component`
 * (single-step self-contained HTML/Astro/React bundle, ADR-029). All tools compute or read; none writes.
 */

const { Server } = require('@modelcontextprotocol/sdk/server');
const { StdioServerTransport } = require('@modelcontextprotocol/sdk/server/stdio.js');
const {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  ListResourcesRequestSchema,
  ReadResourceRequestSchema
} = require('@modelcontextprotocol/sdk/types.js');
const fs = require('fs');
const path = require('path');

// Load token data at startup for the resolve_token tool
const { parseFrontMatter } = require('./scripts/generate-tokens');
const DESIGN_CONTENT = fs.readFileSync(path.join(__dirname, 'DESIGN.md'), 'utf-8');
const TOKENS = parseFrontMatter(DESIGN_CONTENT);
const { contrastRatio, parseOpaqueColour, wcagLevels } = require('./lib/contrast');
const stage = require('./lib/stage');
const memoryField = require('./lib/memory-field');
const { COMPONENT_CATALOG } = require('./scripts/generate-standard');
const {
  CATALOG_CATEGORIES,
  CATALOG_CONSUMERS,
  PULL_TARGETS,
  STABILITY_LEVELS,
  STUDIO_ARCHETYPES,
  SURFACE_KITS,
  SURFACE_TARGETS,
  VALID_PALETTES,
  WORKSPACE_SUB_FACETS,
  DesignStudioError,
  buildDesignBrief,
  pullComponent,
  pullKit,
  scaffoldPage,
  searchComponents,
} = require('./lib/design-studio');
const BRAND_TOKENS_PATH = path.join(__dirname, 'brand', 'tokens.json');
const BRAND_TOKENS = fs.existsSync(BRAND_TOKENS_PATH)
  ? JSON.parse(fs.readFileSync(BRAND_TOKENS_PATH, 'utf-8'))
  : { 'brand-field-dark': '#121214' };

/** An opaque sRGB colour literal or a colours token path. */
function resolveColour(input) {
  const value = String(input ?? '').trim();
  const match = /^colors\.([a-z0-9-]+)$/.exec(value);
  const colour = match ? TOKENS.colors[match[1]] : value;
  if (!parseOpaqueColour(colour)) return null;
  return colour.startsWith('#') ? colour.toUpperCase() : colour;
}

const textResult = (text, isError = false) => ({ content: [{ type: 'text', text }], ...(isError ? { isError: true } : {}) });

/** Format a COMPONENT_CATALOG entry or fallback preview resource for component_catalog. */
function serializeCatalogEntry(entry, includeHtml) {
  return {
    id: entry.id,
    kind: entry.kind || (entry.id.startsWith('layout-') ? 'reference-composition' : 'object'),
    file: entry.file,
    uri: `file://${entry.file}`,
    category: entry.category,
    adr: entry.adr,
    consumers: entry.consumers,
    summary: entry.summary,
    ...(includeHtml ? { html: fs.readFileSync(path.join(__dirname, entry.file), 'utf-8') } : {}),
  };
}

// --- Resource discovery -------------------------------------------------

/** Markdown documents served alongside the preview fragments. */
const MD_RESOURCES = [
  { file: 'DESIGN.md', name: 'Design System Source of Truth', description: 'Semantic token matrix (category-role-variant-state) and negative UI boundaries.' },
  { file: 'SKILL.md', name: 'Decision Ledger and ADRs', description: 'Architectural decision records and agent generation guardrails.' },
];

/** VWXYZ character canon. JSON resources use application/json. */
const CANON_RESOURCES = [
  {
    file: 'canon/vwxyz/README.md',
    name: 'VWXYZ character canon',
    mimeType: 'text/markdown',
    description: 'Public summary of the VWXYZ character canon v1.',
  },
  {
    file: 'canon/vwxyz/palette.json',
    name: 'VWXYZ character palette',
    mimeType: 'application/json',
    description: 'Machine source for VWXYZ character colors.',
  },
  {
    file: 'canon/vwxyz/vocabulary.json',
    name: 'VWXYZ asset vocabulary',
    mimeType: 'application/json',
    description: 'Controlled slugs for VI, type, expression, pose, viseme, state and background.',
  },
  {
    file: 'canon/vwxyz/asset-manifest.schema.json',
    name: 'VWXYZ asset manifest schema',
    mimeType: 'application/json',
    description: 'JSON Schema for the palette, a manifest entry, a generation sidecar and a request.',
  },
  {
    file: 'canon/vwxyz/reviewer-checklist.md',
    name: 'VWXYZ reviewer checklist',
    mimeType: 'text/markdown',
    description: 'Objective C1 to C13 checks for persona image review.',
  },
];

/** Canon style pack (addendum §3). Generated by scripts/generate-canon-style-pack.js
 * after `npm run tokens`. Agents pull this as a resource or via the `style_pack`
 * tool: persona accents, character canon, naming rules, motion budget,
 * negative guardrails, burned/legacy asset pointers and the
 * executable workflow — one deterministic JSON. */
const STYLE_PACK_RESOURCES = [
  {
    file: 'dist/canon-style-pack.json',
    name: 'VWXYZ canon style pack (retrieval)',
    mimeType: 'application/json',
    description: 'One-call style retrieval: persona accents, character canon palette, naming/asset-id formulas, review thresholds, negative guardrails, burned-run pointers and the canonical workflow. Cross-checked against canon sources by test.',
  },
];

/** Canon style pack for style retrieval (addendum §3). Generated after `npm run tokens`. */

/** Generated agent standard (addendum §2). Served from dist/ after `npm run tokens`. */
const STANDARD_RESOURCES = [
  {
    file: 'dist/standard.json',
    name: 'Agent Standard (JSON)',
    mimeType: 'application/json',
    description: 'Deterministic digest of tokens, visual rules and ADR index for consuming agents.',
  },
  {
    file: 'dist/standard.md',
    name: 'Agent Standard (Markdown)',
    mimeType: 'text/markdown',
    description: 'Human-readable agent standard generated alongside standard.json.',
  },
  // Platform token outputs (ADR-014): one per Vidoxlabs platform, all from DESIGN.md.
  { file: 'dist/tokens.ts', name: 'Tokens for TypeScript', mimeType: 'text/plain', description: 'Typed raw values, CSS variable names and a token() lookup for web apps.' },
  { file: 'dist/ViTokens.swift', name: 'Tokens for SwiftUI', mimeType: 'text/plain', description: 'Colours, points, seconds and easing curves for Apple platforms.' },
  { file: 'dist/videsign_tokens.py', name: 'Tokens for Python', mimeType: 'text/plain', description: 'Read-only mappings for Textual and other Python UIs.' },
  { file: 'dist/dialects.css', name: 'Persona dialects (CSS)', mimeType: 'text/css', description: 'Agent-surface dialects for the five seats (ADR-015): .vi-agent[data-persona].' },
  { file: 'dist/dialects.json', name: 'Persona dialects (resolved)', mimeType: 'application/json', description: 'Each seat\'s tempo, density, label type, motif and lead order, resolved to seconds and points.' },
  { file: 'dist/tokens.dtcg.json', name: 'Tokens in DTCG 2025.10 format', mimeType: 'application/json', description: 'W3C Design Tokens Community Group format for design tools and converters.' },
  { file: 'dist/components.manifest.json', name: 'Component Studio Manifest', mimeType: 'application/json', description: 'Deterministic index of modular components, page archetypes, reference contract rules, and token entrypoints (ADR-023).' },
  { file: 'dist/chat.css', name: 'Chat and agent workspace', mimeType: 'text/css', description: 'Container-query chat canvas, shared floating composer and agent workspace (ADR-016, ADR-020, ADR-021).' },
  { file: 'dist/plugins.css', name: 'Plugins and connectors', mimeType: 'text/css', description: 'Shared solid connector rows, management surface and custom connector drawer (ADR-021, ADR-024).' },
  { file: 'dist/site-blocks.css', name: 'Site canvas blocks (CSS)', mimeType: 'text/css', description: 'Borderless tonal site canvas blocks with VWXYZ palette accents and calibrated horizon/veil washes (ADR-027, ADR-029).' },
  { file: 'dist/site-blocks.js', name: 'Site canvas blocks (JS)', mimeType: 'text/javascript', description: 'Progressive-enhancement controller for site canvas blocks (ADR-027).' },
  { file: 'dist/pull-adapter.js', name: 'Deterministic pull adapter (JS)', mimeType: 'text/javascript', description: 'Shared HTML/Astro/React pull transformer, provenance header emitter, and JSX attribute normalizer (ADR-029).' },
  { file: 'dist/memory-graph-explorer.css', name: 'Memory graph explorer styles', mimeType: 'text/css', description: 'Solid graph workspace, category shapes and responsive legend drawer (ADR-018).' },
  { file: 'dist/memory-graph-explorer.js', name: 'Memory graph explorer controller', mimeType: 'text/javascript', description: 'Browser-only catalog interactions for the local graph fixture (ADR-018).' },
  { file: 'dist/memory-graph-explorer.json', name: 'Memory graph explorer fixture', mimeType: 'application/json', description: 'Sample memory entities and relationships with three deterministic layouts (ADR-018).' },
];

/** Title-case a kebab-case filename into a human-readable resource name. */
function kebabToTitle(name) {
  return name
    .replace(/\.html$/, '')
    .split('-')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

/** Discover all .html files in preview/ and build resource descriptors. */
function discoverPreviewFragments() {
  const previewDir = path.join(__dirname, 'preview');
  const files = fs
    .readdirSync(previewDir)
    .filter((f) => f.endsWith('.html'))
    .sort();

  return files.map((file) => ({
    uri: `file://preview/${file}`,
    name: `${kebabToTitle(file)} Fragment`,
    mimeType: 'text/html',
    description: `Pure HTML fragment for ${kebabToTitle(file).toLowerCase()}.`,
    file,
  }));
}

/** Build the complete resource list: markdown docs + canon + standard + preview fragments. */
function buildResourceList() {
  const mdResources = MD_RESOURCES.map((r) => ({
    uri: `file://${r.file}`,
    name: r.name,
    mimeType: 'text/markdown',
    description: r.description,
    file: r.file,
  }));

  const canonResources = CANON_RESOURCES
    .filter((r) => fs.existsSync(path.join(__dirname, r.file)))
    .map((r) => ({
      uri: `file://${r.file}`,
      name: r.name,
      mimeType: r.mimeType,
      description: r.description,
      file: r.file,
    }));

  const standardResources = STANDARD_RESOURCES
    .filter((r) => fs.existsSync(path.join(__dirname, r.file)))
    .map((r) => ({
      uri: `file://${r.file}`,
      name: r.name,
      mimeType: r.mimeType,
      description: r.description,
      file: r.file,
    }));

  const stylePackResources = STYLE_PACK_RESOURCES
    .filter((r) => fs.existsSync(path.join(__dirname, r.file)))
    .map((r) => ({
      uri: `file://${r.file}`,
      name: r.name,
      mimeType: r.mimeType,
      description: r.description,
      file: r.file,
    }));

   const previewResources = discoverPreviewFragments();

  return [...mdResources, ...canonResources, ...standardResources, ...stylePackResources, ...previewResources];
}

// --- Server setup -------------------------------------------------------

const RESOURCES = buildResourceList();

const server = new Server({
  name: 'videsign-mcp-server',
  version: '1.0.0',
}, {
  capabilities: {
    resources: {},
    tools: {},
  },
});

// --- List Resources -----------------------------------------------------

server.setRequestHandler(ListResourcesRequestSchema, async () => {
  return {
    resources: RESOURCES.map(({ uri, name, mimeType, description }) => ({
      uri,
      name,
      mimeType,
      description,
    })),
  };
});

// --- Read Resource ------------------------------------------------------

server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
  const { uri } = request.params;
  const resource = RESOURCES.find((r) => r.uri === uri);
  if (!resource) {
    throw new Error('Resource not found');
  }

  let filePath;
  let mimeType;

  if (resource.uri.startsWith('file://preview/')) {
    filePath = path.join(__dirname, 'preview', resource.file);
    mimeType = 'text/html';
  } else {
    filePath = path.join(__dirname, resource.file);
    mimeType = resource.mimeType || 'text/markdown';
  }

  const content = fs.readFileSync(filePath, 'utf-8');

  return {
    contents: [{
      uri,
      mimeType,
      text: content,
    }],
  };
});

// --- List Tools ---------------------------------------------------------

server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: 'resolve_token',
        description: 'Resolve a single design token by its full path (e.g., "colors.surface-background-primary-base"). Returns the raw value. Use this instead of reading the entire DESIGN.md when you only need one token.',
        inputSchema: {
          type: 'object',
          properties: {
            path: {
              type: 'string',
              description: 'The token path in dot notation: category.key (e.g., "colors.surface-background-primary-base")',
            },
          },
          required: ['path'],
        },
      },
      {
        name: 'check_contrast',
        description: 'WCAG 2 contrast ratio between two opaque sRGB colours: hex, in-gamut OKLCH or a colors.<key> token path. Reports AA text (4.5:1), large text (3:1) and non-text (3:1).',
        inputSchema: {
          type: 'object',
          properties: {
            foreground: { type: 'string', description: 'Text or mark colour: hex, OKLCH or colors.<key>.' },
            background: { type: 'string', description: 'Surface colour: hex, OKLCH or colors.<key>.' },
          },
          required: ['foreground', 'background'],
        },
      },
      {
        name: 'stage_backdrop',
        description: 'Renders the ADR-013 stage backdrop SVG (lib/stage.js) for a variant and reports, per painted layer, the worst secondary-text contrast over the page field (system primary surface and brand dark field). Style it with dist/stage.css. Use opacity to test a product-specific ambient strength and scrim for hero copy.',
        inputSchema: {
          type: 'object',
          properties: {
            variant: { type: 'string', enum: Object.keys(stage.STAGE_VARIANT_OPACITY), description: 'ambient (behind reading text) or hero (behind a scrim).' },
            opacity: { type: 'number', minimum: 0, maximum: 1, description: 'Override the variant opacity.' },
            scrim: { type: 'number', minimum: 0, maximum: 1, description: 'Share of the field mixed back over the stage behind text (hero copy uses STAGE_TEXT_SCRIM).' },
            includeSvg: { type: 'boolean', description: 'Include the SVG markup (default true).' },
          },
        },
      },
      {
        name: 'memory_field',
        description: 'Lays out and renders the ADR-018 memory field (lib/memory-field.js): a deterministic constellation SVG, its text equivalent and the lit-link contrast report for a theme. Pass your own nodes and edges, or omit data for the synthetic sample. Style it with dist/memory-field.css. Over-budget or invalid data returns a typed error.',
        inputSchema: {
          type: 'object',
          properties: {
            data: { type: 'object', description: '{ nodes: [{ id, label, class, group?, href?, recallCount?, lastRecalledAt?, band? }], edges: [{ source, target, code: CR|RR|LR|TR, count? }], synthetic? }' },
            seed: { type: 'integer', description: 'Layout seed (default 1).' },
            width: { type: 'number', description: 'View width (default 960).' },
            height: { type: 'number', description: 'View height (default 600).' },
            now: { type: 'string', description: 'ISO time that recency bands are measured from; without it nodes are fresh.' },
            theme: { type: 'string', enum: ['base', 'light'], description: 'Theme for the contrast report (default base).' },
            includeSvg: { type: 'boolean', description: 'Include the SVG and text equivalent (default true).' },
          },
        },
      },
      {
        name: 'style_pack',
        description: 'Returns the canon style pack (single deterministic JSON): persona accents, character canon palette + signals via canon/vwxyz/palette.json, naming/asset-id/review-threshold rules, motion budget, negative guardrails, burned-run pointers and the executable workflow. Use this for one-call style retrieval instead of reading multiple canon files.',
        inputSchema: { type: 'object', properties: {} },
      },
      {
        name: 'component_catalog',
        description: `Discover and fetch modular Nocturne HTML components by id, category (${CATALOG_CATEGORIES.join(', ')}) or target consumer (${CATALOG_CONSUMERS.join(', ')}). Pass "name" to retrieve one component with its pure HTML fragment.`,
        inputSchema: {
          type: 'object',
          properties: {
            name: { type: 'string', description: 'Optional component id (e.g., "owner-approval-gate").' },
            category: { type: 'string', enum: CATALOG_CATEGORIES, description: 'Optional category filter when listing components.' },
            consumer: { type: 'string', enum: CATALOG_CONSUMERS, description: 'Optional target consumer filter when listing components.' },
            kind: { type: 'string', enum: ['object', 'reference-composition'], description: 'Optional component kind filter ("object" for modular building blocks or "reference-composition" for optional layout examples).' },
            includeHtml: { type: 'boolean', description: 'Include raw HTML fragment markup (default true when "name" is supplied, false when listing).' },
          },
        },
      },
      {
        name: 'search_components',
        description: `Compact, token-efficient component discovery (ADR-029). Filter by query text, category (${CATALOG_CATEGORIES.join(', ')}), workspace subFacet (${WORKSPACE_SUB_FACETS.join(', ')}), surface (${SURFACE_TARGETS.join(', ')}), or stability (${STABILITY_LEVELS.join(', ')}). Returns bounded candidates without dumping the entire catalog.`,
        inputSchema: {
          type: 'object',
          properties: {
            query: { type: 'string', description: 'Optional case-insensitive search text matched against id, title, category, subFacet, ADR, and summary.' },
            category: { type: 'string', enum: CATALOG_CATEGORIES, description: 'Optional top-level category filter.' },
            subFacet: { type: 'string', description: `Optional sub-facet filter (workspace sub-facets: ${WORKSPACE_SUB_FACETS.join(', ')}).` },
            surface: { type: 'string', enum: SURFACE_TARGETS, description: 'Optional target surface filter ("universal" entries match any surface).' },
            stability: { type: 'string', enum: STABILITY_LEVELS, description: 'Optional stability tier filter (defaults to active entries; pass "legacy" to inspect legacy fragments).' },
            limit: { type: 'integer', minimum: 1, maximum: 50, description: 'Maximum results to return (default 20, max 50).' },
          },
        },
      },
      {
        name: 'pull_component',
        description: 'Single-step deterministic component pull (ADR-029). Returns a self-contained bundle with target-adapted markup (html, astro, or react), required dist/ stylesheet and JS imports, init/destroy teardown hook, exact CSS custom properties used, slots/states, and ADR constraints.',
        inputSchema: {
          type: 'object',
          properties: {
            id: { type: 'string', description: 'Component id (e.g., "owner-approval-gate" or "file://preview/owner-approval-gate.html").' },
            target: { type: 'string', enum: PULL_TARGETS, description: 'Output markup target (default "html").' },
            includeTokens: { type: 'boolean', description: 'Include resolved CSS custom properties for tokens used by the fragment (default true).' },
            withProvenance: { type: 'boolean', description: 'Include structured @videsign-provenance header comment in emitted markup (default true).' },
          },
          required: ['id'],
        },
      },
      {
        name: 'pull_kit',
        description: `Pull a cohesive multi-component starter kit for a target surface (${Object.keys(SURFACE_KITS).join(', ')}) with deduplicated CSS/JS imports, combined token subset, provenance headers, and ordered slot layout notes (ADR-029).`,
        inputSchema: {
          type: 'object',
          properties: {
            surface: { type: 'string', enum: Object.keys(SURFACE_KITS), description: 'Starter kit surface ("website", "docs", or "workspace").' },
            target: { type: 'string', enum: PULL_TARGETS, description: 'Output component target (default "html").' },
            palette: { type: 'string', enum: [...VALID_PALETTES], description: 'VWXYZ palette key (default "violet").' },
            includeTokens: { type: 'boolean', description: 'Include combined resolved token subset (default true).' },
            withProvenance: { type: 'boolean', description: 'Include @videsign-provenance headers in every component (default true).' },
          },
          required: ['surface'],
        },
      },
      {
        name: 'design_brief',
        description: 'Compile a proactive Nocturne design brief with one-line Design Read, inferred variance/motion/density dials, Keep / Change / Do not copy reference contract, visual hierarchy and anti-slop pre-flight checklist, and ordered component slots.',
        inputSchema: {
          type: 'object',
          properties: {
            archetype: { type: 'string', enum: Object.keys(STUDIO_ARCHETYPES), description: 'Target page or app archetype (default "public-site-landing").' },
            components: { type: 'array', items: { type: 'string' }, description: 'Optional explicit ordered list of COMPONENT_CATALOG IDs overriding the archetype slot stack.' },
            theme: { type: 'string', enum: ['dark', 'light', 'high-contrast'], description: 'Target polarity (default "dark").' },
            palette: { type: 'string', enum: ['violet', 'wisteria', 'xylia', 'yarrow', 'zinnia'], description: 'Optional VWXYZ palette key (default "violet").' },
            density: { type: 'string', enum: ['compact', 'balanced', 'spacious'], description: 'Layout density (default "balanced").' },
            variance: { type: 'integer', minimum: 1, maximum: 10, description: 'Optional layout variance dial (1=symmetric, 10=asymmetric); inferred from archetype when omitted.' },
            motion: { type: 'integer', minimum: 1, maximum: 10, description: 'Optional motion intensity dial (1=static, 10=choreographed CSS/native); inferred from archetype when omitted.' },
            framework: { type: 'string', enum: ['html', 'react', 'nextjs', 'svelte', 'astro', 'vanilla'], description: 'Target framework for integration instructions (default "react").' },
            viewport: { type: 'string', enum: ['1440px', '1024px', '390px'], description: 'Primary studio viewport preset (default "1440px").' },
            title: { type: 'string', description: 'Optional human-readable document title.' },
            keep: { type: 'array', items: { type: 'string' }, description: 'Additional Keep boundaries merged into the reference contract.' },
            change: { type: 'array', items: { type: 'string' }, description: 'Additional Change directives merged into the reference contract.' },
            doNotCopy: { type: 'array', items: { type: 'string' }, description: 'Additional Do-not-copy prohibitions merged into the reference contract.' },
          },
        },
      },
      {
        name: 'scaffold_page',
        description: 'Compose a multi-slot Nocturne page or workstation HTML scaffold directly from verified COMPONENT_CATALOG fragments alongside required stylesheets, platform token outputs, and framework porting instructions.',
        inputSchema: {
          type: 'object',
          properties: {
            archetype: { type: 'string', enum: Object.keys(STUDIO_ARCHETYPES), description: 'Preset page archetype (default "public-site-landing").' },
            components: { type: 'array', items: { type: 'string' }, description: 'Optional explicit ordered list of COMPONENT_CATALOG IDs.' },
            theme: { type: 'string', enum: ['dark', 'light', 'high-contrast'], description: 'Target polarity (default "dark").' },
            palette: { type: 'string', enum: ['violet', 'wisteria', 'xylia', 'yarrow', 'zinnia'], description: 'Optional VWXYZ palette key (default "violet").' },
            framework: { type: 'string', enum: ['html', 'react', 'nextjs', 'svelte', 'astro', 'vanilla'], description: 'Target framework for integration notes (default "react").' },
            title: { type: 'string', description: 'Page <title> (default derived from archetype).' },
            wrapDocument: { type: 'boolean', description: 'Wrap assembled slots in a full <!DOCTYPE html> shell with stylesheet links (default true).' },
          },
        },
      },
    ],
  };
});

// --- Call Tool ----------------------------------------------------------

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;
  if (name === 'check_contrast') {
    const foreground = resolveColour(args?.foreground);
    const background = resolveColour(args?.background);
    if (!foreground || !background) {
      return textResult('Error: "foreground" and "background" must each be an opaque sRGB colour or a colors.<key> token.', true);
    }
    const ratio = contrastRatio(foreground, background);
    return textResult(JSON.stringify({ foreground, background, ratio: Math.round(ratio * 100) / 100, aa: wcagLevels(ratio) }, null, 2));
  }
  if (name === 'stage_backdrop') {
    const variant = args?.variant ?? 'ambient';
    if (!(variant in stage.STAGE_VARIANT_OPACITY)) {
      return textResult(`Error: variant must be one of ${Object.keys(stage.STAGE_VARIANT_OPACITY).join(', ')}.`, true);
    }
    for (const key of ['opacity', 'scrim']) {
      const value = args?.[key];
      if (value !== undefined && !(typeof value === 'number' && value >= 0 && value <= 1)) {
        return textResult(`Error: "${key}" must be a number from 0 to 1.`, true);
      }
    }
    const opacity = args?.opacity ?? stage.STAGE_VARIANT_OPACITY[variant];
    const scrim = args?.scrim ?? 0;
    const palette = stage.stagePaletteFromTokens(TOKENS, { extraFields: [BRAND_TOKENS['brand-field-dark']] });
    const report = stage.stageContrastReport({ palette, opacity, scrim });
    const body = {
      variant,
      report,
      maxSafeOpacity: stage.maxSafeStageOpacity({ palette, scrim }),
      stylesheet: 'dist/stage.css',
      ...(args?.includeSvg === false ? {} : { svg: stage.renderStageSvg({ variant, opacity }) }),
    };
    // A failing report is a valid answer (the caller asked "would this pass?"), not a tool error.
    return textResult(JSON.stringify(body, null, 2));
  }
  if (name === 'memory_field') {
    try {
      const data = args?.data ?? memoryField.sampleMemoryField();
      const layout = memoryField.layoutMemoryField(data, {
        seed: args?.seed ?? 1,
        width: args?.width,
        height: args?.height,
        now: args?.now ?? null,
      });
      const body = {
        nodes: layout.nodes.length,
        edges: layout.edges.length,
        synthetic: layout.synthetic,
        report: memoryField.memoryFieldContrastReport(TOKENS, { theme: args?.theme ?? 'base' }),
        stylesheet: 'dist/memory-field.css',
        ...(args?.includeSvg === false
          ? {}
          : { svg: memoryField.renderMemoryFieldSvg(layout), table: memoryField.renderMemoryFieldTable(layout) }),
      };
      return textResult(JSON.stringify(body, null, 2));
    } catch (err) {
      if (err instanceof memoryField.MemoryFieldError) return textResult(`Error: ${err.message}`, true);
      throw err;
    }
  }
  if (name === 'style_pack') {
    const packPath = path.join(__dirname, 'dist', 'canon-style-pack.json');
    if (!fs.existsSync(packPath)) {
      return {
        content: [{ type: 'text', text: 'Error: generate the canon style pack first (`npm run tokens`).' }],
        isError: true,
      };
    }
    return {
      content: [{ type: 'text', text: fs.readFileSync(packPath, 'utf-8') }],
    };
  }
  if (name === 'component_catalog') {
    if (args?.name !== undefined && args?.name !== null) {
      const normalized = String(args.name).trim().replace(/^file:\/\//, '').replace(/^preview\//, '').replace(/\.html$/, '');
      const catalogEntry = COMPONENT_CATALOG.find((c) => c.id === normalized);
      const resource = RESOURCES.find((r) => r.uri === `file://preview/${normalized}.html`);
      if (!catalogEntry && !resource) {
        return textResult(
          `Error: component "${args.name}" not found. Available catalog IDs: ${COMPONENT_CATALOG.map((c) => c.id).join(', ')}`,
          true,
        );
      }
      const resolved = catalogEntry || {
        id: normalized,
        file: `preview/${resource.file}`,
        category: null,
        adr: null,
        consumers: [],
        summary: resource.description,
      };
      return textResult(JSON.stringify(serializeCatalogEntry(resolved, args?.includeHtml !== false), null, 2));
    }
    let matches = COMPONENT_CATALOG;
    if (args?.category) {
      matches = matches.filter((c) => c.category === args.category);
    }
    if (args?.consumer) {
      matches = matches.filter((c) => c.consumers.includes(args.consumer));
    }
    if (args?.kind) {
      matches = matches.filter((c) => c.kind === args.kind);
    }
    const items = matches.map((entry) => serializeCatalogEntry(entry, args?.includeHtml === true));
    return textResult(JSON.stringify({
      count: items.length,
      categories: CATALOG_CATEGORIES,
      components: items,
    }, null, 2));
  }
  if (name === 'search_components') {
    try {
      const result = searchComponents(args || {}, COMPONENT_CATALOG, __dirname);
      return textResult(JSON.stringify(result, null, 2));
    } catch (err) {
      if (err instanceof DesignStudioError) return textResult(`Error [${err.code}]: ${err.message}`, true);
      throw err;
    }
  }
  if (name === 'pull_component') {
    try {
      const bundle = pullComponent(args || {}, TOKENS, __dirname, COMPONENT_CATALOG);
      return textResult(JSON.stringify(bundle, null, 2));
    } catch (err) {
      if (err instanceof DesignStudioError) return textResult(`Error [${err.code}]: ${err.message}`, true);
      throw err;
    }
  }
  if (name === 'pull_kit') {
    try {
      const kit = pullKit(args || {}, TOKENS, __dirname, COMPONENT_CATALOG);
      return textResult(JSON.stringify(kit, null, 2));
    } catch (err) {
      if (err instanceof DesignStudioError) return textResult(`Error [${err.code}]: ${err.message}`, true);
      throw err;
    }
  }
  if (name === 'design_brief') {
    try {
      const brief = buildDesignBrief(args || {}, COMPONENT_CATALOG);
      return textResult(JSON.stringify(brief, null, 2));
    } catch (err) {
      if (err instanceof DesignStudioError) return textResult(`Error [${err.code}]: ${err.message}`, true);
      throw err;
    }
  }
  if (name === 'scaffold_page') {
    try {
      const scaffold = scaffoldPage(args || {}, __dirname, COMPONENT_CATALOG);
      return textResult(JSON.stringify(scaffold, null, 2));
    } catch (err) {
      if (err instanceof DesignStudioError) return textResult(`Error [${err.code}]: ${err.message}`, true);
      throw err;
    }
  }
  if (name === 'resolve_token') {
    const tokenPath = args?.path;
    if (!tokenPath) {
      return {
        content: [{ type: 'text', text: 'Error: "path" argument is required.' }],
        isError: true,
      };
    }

    const parts = tokenPath.split('.');
    if (parts.length < 2) {
      return {
        content: [{ type: 'text', text: `Error: path must be in "category.key" format (got "${tokenPath}").` }],
        isError: true,
      };
    }

    const [category, ...keyParts] = parts;
    const key = keyParts.join('.');
    const categoryTokens = TOKENS[category];

    if (!categoryTokens) {
      return {
        content: [{ type: 'text', text: `Error: category "${category}" not found. Available: ${Object.keys(TOKENS).join(', ')}.` }],
        isError: true,
      };
    }

    const value = categoryTokens[key];
    if (value === undefined) {
      const availableKeys = Object.keys(categoryTokens).join(', ');
      return {
        content: [{ type: 'text', text: `Error: token "${key}" not found in "${category}". Available: ${availableKeys}.` }],
        isError: true,
      };
    }

    return {
      content: [{ type: 'text', text: `${tokenPath} = ${value}` }],
    };
  }

  return {
    content: [{ type: 'text', text: `Error: unknown tool "${name}".` }],
    isError: true,
  };
});

// --- Transport ----------------------------------------------------------

const transport = new StdioServerTransport();
server.connect(transport).then(() => {
  console.error(`videsign MCP Server running on stdio (${RESOURCES.length} resources)`);
}).catch(console.error);
