# videsign

![CI](https://github.com/Vidoxlabs/videsign/actions/workflows/ci.yml/badge.svg)

The canonical Nocturne Museum design system for Vidoxlabs. Provides a semantic
token matrix, pure HTML preview fragments, and an MCP server for cross-repo
consumption by AI agents and product repositories.

## Structure

```
videsign/
├── DESIGN.md        Semantic token matrix (category-role-variant-state) + negative boundaries
├── SKILL.md         Architectural Decision Records (ADRs) and agent guardrails
├── AGENTS.md        Engineering governance and agent initialization protocol
├── canon/           Character canon v1: palette, vocabulary, schema, checklist
├── lib/
│   ├── contrast.js       WCAG contrast and alpha compositing, shared by tests, primitives and MCP
│   ├── dialects.js       Persona dialect token definitions and stylesheet builder (ADR-015)
│   ├── memory-field.js   Memory field constellation renderer and table builder (ADR-018)
│   ├── stage.js          Stage backdrop primitive: geometry, SVG renderer, contrast report (ADR-013)
│   ├── stage.css         Stage colour and motion from emitted tokens
│   ├── design-studio.js  Collaborative studio briefs, archetypes, manifest, and page scaffolding (ADR-023)
│   ├── pull-adapter.js   Shared HTML/Astro/React pull transformer, provenance header emitter, and JSX normalizer (ADR-029)
│   └── asset-service.js  Phase 0 read-only VI persona asset service Worker logic (ADR-022)
├── preview/         Pure, flat, semantic, state-free HTML component fragments + layout compositions
├── preview/index.html  Visual catalog (open in a browser)
├── brand/           Brand v1 masters (text-only SVG) and MANIFEST.json digests (ADR-011). Family README banner exports live in brand/repo-banners/ (ADR-026)
├── pipeline/        Persona asset pipeline: animation spec, audit records, templates, and service/ (Phase 0 Worker + D1 migrations)
├── scripts/
│   ├── generate-tokens.js        Token pipeline: DESIGN.md YAML → Tailwind config, CSS vars, JSON, themes, glass.css, catalog.css
│   ├── generate-standard.js      Agent standard: dist/standard.json and dist/standard.md (rules + ADR index)
│   ├── generate-platforms.js     dist/tokens.ts, ViTokens.swift, videsign_tokens.py, tokens.dtcg.json (ADR-014)
│   ├── generate-canon-style-pack.js  dist/canon-style-pack.json: one-call canon and style reference
│   ├── generate-stage-fragment.js    preview/stage-backdrop.html from lib/stage.js
│   ├── new-component.js          Scaffold generator for ADR-029 compliant components (`npm run component:new`)
│   ├── pull-component.js         Local CLI binary (`videsign search|pull|kit|audit`) for MCP-free pulling and audits
│   ├── lint-preview.js           Static checks for preview/ fragments and ADR-029 component contracts
│   ├── check-brand-svg.js        Brand master checks
│   ├── check-public-safety.js    Fail-closed public-safety scan (CI)
│   └── canon-tool.js             Character canon candidate validator and sidecar generator
├── test/            node --test contracts: tokens, themes, preview, standard, brand, canon, docs sync, pack, pull round-trip, MCP
├── mcp-server.js    Read-only MCP server: docs, canon, standard, style pack, manifest, fragments; tools resolve_token, style_pack, check_contrast, memory_field, stage_backdrop, component_catalog, search_components, pull_component, pull_kit, design_brief, scaffold_page
├── consumer/        Token sync toolkit plus Astro, React/Next.js, and plain HTML integration guides
├── CONTRIBUTING.md  Contributor workflow, ADR rules, and PR verification checklist
├── TRADEMARKS.md    Draft trademark and VWXYZ canon carve-out policy (pending CEO approval)
├── OPEN_SOURCE_CHECKLIST.md  Release checklist pending license and publish approval
├── assets/          Local-only design images (gitignored, never committed)
├── dist/            Generated artifacts (gitignored, run `npm run tokens` to regenerate)
├── eslint.config.js AST validation: enforces no-arbitrary-value rule
└── package.json
```

Character colors, slugs and the asset contract live in the character canon directory under `canon/`. UI accent
tokens stay in `DESIGN.md`. Persona images will be served from `{ASSET_BASE}/vi/…`
(planned, ADR-010) and are never committed (ADR-002).

## Quick start

```bash
npm install
npm run tokens     # Generate CSS, Tailwind, TypeScript, Swift, Python and DTCG tokens, the standard and the style pack
npm run mcp        # Start the MCP server on stdio
npm run lint       # Validate against no-arbitrary-value rule
npm test           # Smoke-test the MCP server, tokens, previews and canon
npm run canon:check  # Persona canon contract on its own
```

Run `npm run tokens`, then serve the repository root over HTTP and open `/preview/` for a
styled visual catalog of every component (`python3 -m http.server 8000`). Build `dist/` before
opening the catalog. The conversation specimen switches between an empty session and an active
thread. The agent workspace offers 1440px, 1024px and 390px frames, plus an isolated view.

## Consuming from a product repo

1. **Tailwind**: Import the generated config — `const videsign = require('@vidoxlabs/videsign/dist/tailwind.config.js')`
   and spread into your `tailwind.config.js` `theme.extend`. Colour utilities are
   `color-mix()` of `var(--vi-colors-<key>, <value>)`, so import `dist/tokens.css`
   with the config. The source colour is the fallback when the variable is unset.
   `color-mix()` needs Safari 16.2+, Chrome 111+, or Firefox 113+.
2. **Package exports & CSS custom properties**: `package.json` exposes clean subpath
   `exports` for `@vidoxlabs/videsign/tokens.css`, `themes.css`, `site-blocks.css`,
   `chat.css`, `components.manifest.json`, `standard.json`, `dist/*`, `consumer/*`,
   and `lib/*`. Import `dist/tokens.css` for `--vi-*` CSS variables and `dist/themes.css`
   for light/high-contrast remappings.
3. **MCP**: Run `npm run mcp` and query resources/tools from your product repo's agent.
   - `search_components` filters compact candidates across **141 modular fragments**
     (`135` modular `object` blocks and `6` optional `reference-composition` layouts)
     across **9 categories** (`ui-primitives`, `markdown-and-code`, `graphic-maps`,
     `persona-canon`, `conversation`, `agent-workspace`, `harness-contracts`,
     `public-continuity`, `design-studio`). The workspace catalog is split into
     **4 sub-facets**: `conversation`, `governance-gates`, `memory-context`, and
     `harness-eval`.
   - `pull_component` fetches a single self-contained bundle for `html`, `astro`, or
     `react` via `lib/pull-adapter.js` with provenance headers (`withProvenance`),
     required `dist/` CSS/JS dependencies, idempotent `mount(root) => () => void`
     lifecycle hooks, exact CSS custom properties used, slots/states, and ADR constraints (ADR-029).
   - `pull_kit` returns a cohesive multi-component starter kit for `website`, `docs`,
     or `workspace` with deduplicated CSS/JS imports and combined token subsets.
   - **Local CLI (`videsign` binary, no MCP required)**:
     - `npx videsign search [query] [--category ...] [--sub-facet ...] [--surface ...]`
     - `npx videsign pull <id> --target <html|astro|react> [--out <dir>]`
     - `npx videsign kit <website|docs|workspace> --target <html|astro|react> [--out <dir>]`
     - `npx videsign audit <dir>`
     - Integration guides: [consumer/astro.md](consumer/astro.md), [consumer/react.md](consumer/react.md), [consumer/html.md](consumer/html.md).
   - `component_catalog` lists or fetches fragments directly (or read
     `file://preview/<id>.html`).
   - `design_brief` (proactive Design Read, inferred `variance`/`motion`/`visualDensity`
     dials, reference contract, and ADR-025 anti-slop pre-flight checklist) and
     `scaffold_page` compile structured briefs and assemble pure HTML page scaffolds
     across 12 archetypes (`dist/components.manifest.json`, schema `videsign.components-manifest/v2`).
   `dist/standard.json` is the machine-readable rule set (glass, type, motion, stage
   backdrop, five-bar rule, graph line, chat dock, conversation surface, group conversation,
   modular components in `rules.modularComponents`, studio rules in `rules.designStudio`,
   canonical component contract in `rules.componentContract`, explorable instrument,
   accessibility) with the ADR index. Sync it into a product with the product's own
   token sync script, pinned to a videsign SHA.
   The conversation, group thread, dock and agent workspace load `dist/chat.css` after tokens.
   The catalog's `preview/chat-preview.js` demonstrates local interactions. Product integrations
   bind the same markup to their session and composer state.
   Plugin rows, the manager and the custom connector drawer share `dist/plugins.css`.
   `preview/plugins-preview.js` demonstrates fixture-only policy, health and pre-admission flows
   from the catalog, Settings and the agent workspace.
   The Memory Graph Explorer uses `dist/memory-graph-explorer.css` with tokens and glass.
   The catalog and standalone scaffold load `dist/memory-graph-explorer.js` and its
   sibling JSON fixture. The form supports entity text, `category:`, `link:`, and
   `epoch:`. Use quotes around filter values with spaces.
4. **Stage backdrop**: `const { renderStageSvg, stageContrastReport } = require('@vidoxlabs/videsign/lib/stage.js')`
   renders the ADR-013 backdrop as an SVG string (or inline `dist/stage-ambient.svg` /
   `dist/stage-hero.svg`). Import `dist/stage.css` with `dist/tokens.css`. Your pause
   control sets `data-motion="paused"` on the root element.
5. **Other platforms (ADR-014)**: use the generated output for your platform, never a hand copy.
   - TypeScript: `dist/tokens.ts` (`tokens`, `cssVar`, `token("colors.persona-accent-violet-base")`).
   - SwiftUI: add `dist/ViTokens.swift` to the target; `ViTokens.Colors.personaAccentVioletBase`,
     `ViTokens.Transition.transitionEasingStandardBase.animation(duration: …)`.
   - Python and Textual: `dist/videsign_tokens.py` (`COLORS["persona-accent-violet-base"]`, `token(…)`).
   - Design tools and converters: `dist/tokens.dtcg.json` (DTCG 2025.10).
6. **Persona dialects (ADR-015)**: on an agent surface (chat, persona console, agent panel), load
   `dist/dialects.css` and set `class="vi-agent" data-persona="xylia"`. Render the reply sections in
   that seat's `lead` order from `dist/dialects.json` (or `dialects` / `ViDialects` / `DIALECTS`
   in the TypeScript, Swift and Python outputs). Never apply a dialect to page content.
7. **Assets**: Use the `{ASSET_BASE}` placeholder in all image URLs. Resolve it at build time
   to your CDN endpoint.

## Token matrix

All design tokens follow the 4-part semantic matrix: `category-role-variant-state`.

Example: `{colors.surface-background-primary-base}` resolves to `#0A0A0E`.

See `DESIGN.md` for the full token definitions and negative boundaries. See
`SKILL.md` for architectural constraints and `AGENTS.md` for the agent
initialization protocol.

## Contributing

1. Modify tokens in `DESIGN.md` YAML front-matter (the single source of truth).
2. Scaffold new components with `npm run component:new -- --id <slug> --category <cat>` (ADR-029).
3. Run `npm run tokens` to regenerate `dist/` artifacts.
4. Run `npm run lint` to validate against the `no-arbitrary-value` rule and ADR-029 fragment contracts.
5. Verify preview fragments: no `shadow-sm` (ADR-001), no arbitrary Tailwind
   values, no deprecated asset placeholder references, and the signature-colour
   rules (Xylia never text or alone, no gradient between signature colours).
6. A new rule goes into `SKILL.md` as an ADR and into `DESIGN.md` prose; if agents need
   it as data, add it to `scripts/generate-standard.js` and to `test/standard.test.js`.
7. Run `npm test` and review [OPEN_SOURCE_CHECKLIST.md](OPEN_SOURCE_CHECKLIST.md) before public release. CI runs these checks on every push and pull request.

**Tailwind 3 pin:** The pipeline is pinned to `tailwindcss` 3 until a coordinated migration moves `tailwindcss`, `eslint-plugin-tailwindcss`, and the platform generators together (evidence: the isolated Tailwind 4 engine bump fails 35 of 277 tests across platform outputs, fragment lint, and standard determinism, and the isolated plugin bump has merged and reverted three times). Dependabot bumps for these two packages should be closed as part of that migration, not dripped.

See `AGENTS.md` for the full agent initialization protocol and `SKILL.md` for
architectural decision records.

## Brand

The brand v1 set (mark C), the favicon, lockups, and wordmarks are documented in [brand/README.md](brand/README.md). Full colour is for the dark field. On a lockup, `-dark` and `-light` name the field. On a mark or a wordmark, they name the ink. File digests are in `brand/MANIFEST.json`. Promoted masters use the path `design_system/brand/`. Family repository banners and social cards live in [brand/repo-banners/](brand/repo-banners/). That folder is a narrow exception to the raster ban (ADR-026).

## License

Copyright (c) 2026 Vidoxlabs LLC. All rights reserved. See [LICENSE](LICENSE)
for the full terms of use. This repository is proprietary — no copying, cloning,
modification, distribution, or commercial use without written permission.
