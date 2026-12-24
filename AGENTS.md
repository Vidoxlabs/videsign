<!-- Managed file. Propose changes by pull request; they are carried into the shared templates. hash: 830b40f7c2504203 -->

# Engineering Governance Layer

This file governs the engineering, operations, and deployment layer for the `videsign` repository
and interacting agents.

## Repository Architecture

The `videsign` repository is the canonical source of truth for the **Nocturne Museum**
design system — the shared visual language for all Vidoxlabs products and applications.

- **DESIGN.md**: The Visual Truth Layer. Read this file to understand the semantic token
  matrix (`category-role-variant-state`) and negative UI boundaries.
- **SKILL.md**: The Decision Ledger. Read this file immediately upon initialization to
  understand architectural constraints (ADRs) and negative generation guardrails.
- **preview/**: Pure, flat, semantic, state-free HTML fragments for every component.
  Agents inspect these to capture clean structural snippets instead of hallucinating
  framework-specific state logic. `preview/index.html` renders a visual catalog of
  all fragments. Layout compositions are in `preview/layout-*.html`.
- **scripts/generate-tokens.js**: Token generation pipeline. Parses `DESIGN.md` YAML
  front-matter and emits `dist/tailwind.config.js`, `dist/tokens.css`,
  `dist/tokens.json`, `dist/themes.css` (product light theme mappings under
  `[data-theme="light"]`, ADR-012), `dist/chat.css` (solid chat canvas, composer and responsive
  workspace, ADR-016/020/021), `dist/plugins.css` (solid plugin and connector components,
  ADR-021/024), `dist/glass.css` (crystal glass with literal Safari-safe
  declarations, ADR-006) and `dist/catalog.css` (Tailwind utilities for the preview
  catalog only). Run `npm run tokens` to regenerate.
- **scripts/lint-preview.js**: Static checks for `preview/*.html` (arbitrary values,
  `shadow-sm`, inline style or script, emoji, overclaiming text, glass scope, nesting and
  layer limit, signature-colour rules, ADR-025 anti-slop rules (em/en-dash ban,
  expanded AI copywriting cliches, `<td>` pill-soup ban, box-in-box border depth >= 4,
  `middle-dot chains >= 3`, bare `outline-none`, raw `h-screen`/`min-h-screen`, external
  placeholder image URLs, and OKLCH ΔL contrast floors), ADR-027 `lintBackgroundPatterns()`
  zero-dot background checks, plus ADR-029 contract checks (required ARIA roles, valid
  `--vi-*` token references, WCAG contrast via `lib/contrast.js`, redundant nested frame
  checks, and catalog contract). `npm run lint` runs ESLint and then this script.
- **scripts/generate-standard.js**: Emits `dist/standard.json` and `dist/standard.md`, the
  machine-readable rule set (glass, typography, geometry, motion and ambient loops, stage
  backdrop, five-bar rule, graph line, chat dock, conversation surface, explorable instrument, memory field, accessibility) plus the ADR index and the
  SHA-256 of `DESIGN.md` and `SKILL.md`. Product repos sync this file; keep it in parity
  with the prose (`test/standard.test.js`).
- **scripts/generate-platforms.js**: Emits the native token outputs (ADR-014): `dist/tokens.ts`,
  `dist/ViTokens.swift`, `dist/videsign_tokens.py` and `dist/tokens.dtcg.json`. Values are read
  once by `scripts/lib/token-values.js`; CSS-only values are listed, never approximated.
- **lib/**: Shared JavaScript primitives. `lib/contrast.js` is the one WCAG contrast and
  compositing implementation (tests, primitives and MCP use it; do not re-implement it).
  `lib/chat.css` supplies the shared chat stage, composer and workspace layout.
  `lib/stage.js` and `lib/stage.css` are the stage backdrop primitive (ADR-013; reactive planes ADR-019): geometry, SVG
  renderer and contrast report. After changing `lib/stage.js`, run `npm run stage:fragment`.
  `lib/dialects.js` defines the persona dialects (ADR-015) as token references; it generates
  `dist/dialects.css` and `dist/dialects.json`. After changing it, run `npm run dialects:fragment`.
  `lib/memory-field.js` and `lib/memory-field.css` are the memory field primitive (ADR-018):
  deterministic constellation layout, SVG, text equivalent, link contrast report and the memory
  pipeline figure. After changing `lib/memory-field.js`, run `npm run memory-field:fragment`.
  `lib/asset-service.js` implements the consolidated Phase 0 read-only persona asset Worker logic (ADR-022).
  `lib/specimen-layouts.css`, `lib/core-components.css|js`, `lib/extended-primitives.css|js`, `lib/workspace-components.css|js`, `lib/family-contracts.css|js`, `lib/family-surfaces.css|js`, `lib/harness-runtime.css|js`, `lib/bloom-workflows.css|js`, and `lib/site-blocks.css|js` provide zero-hex `oklch()` container-query layouts, core UI controls, extended UI primitives, workspace/conversation controllers, family contract/workbench surfaces, runtime/workflow controllers, and borderless tonal site canvas blocks with VWXYZ `data-palette` accents and unified 14px/10px canonical radii.
  `lib/design-studio.js` owns the 141-component catalog (135 modular `object` blocks + 6 optional `reference-composition` layouts), 4 workspace sub-facets (`conversation`, `governance-gates`, `memory-context`, `harness-eval`), 12 archetypes, `palette` (`violet|wisteria|xylia|yarrow|zinnia`) and `high-contrast` support, proactive Design Read + 3-dial (`variance`, `motion`, `visualDensity`) brief compiler, anti-slop pre-flight checklist, reference contract, `dist/components.manifest.json` (`videsign.components-manifest/v2` with per-item `pull` descriptors), `searchComponents`, `pullComponent`, `pullKit` (`SURFACE_KITS`), and multi-slot page scaffolder (ADR-023, ADR-024, ADR-025, ADR-027, ADR-029).
  `lib/pull-adapter.js` is the shared HTML/Astro/React deterministic pull transformer, provenance header emitter, text-brace escaper, and JSX attribute normalizer used by MCP, CLI (`scripts/pull-component.js`, bin `videsign`), and the Catalog Pull Drawer.
- **pipeline/**: Persona asset pipeline (`animation/`, `audit/`, `templates/`) and `pipeline/service/` (`worker.js`, `wrangler.toml`, `migrations/` D1 SQL schema + SHA-256 `manifest.json`, `README.md`) consolidated from `vi-assets` under ADR-022.
- **mcp-server.js**: The MCP server that exposes this design system to product
  repositories for cross-repo token and fragment fetching. Tools: `resolve_token` (one token
  value), `style_pack`, `check_contrast` (WCAG ratio of two colours or tokens),
  `memory_field` (memory field SVG, text equivalent and contrast report),
  `stage_backdrop` (stage SVG plus its contrast report),
  `component_catalog` (discover and retrieve modular `preview/` components by ID, category, consumer, or `kind`),
  `search_components` (compact filtered discovery with `subFacet`, `surface`, `stability`, and bounded `limit`, ADR-029),
  `pull_component` (single-step self-contained `html`/`astro`/`react` bundle with provenance headers, CSS/JS deps, idempotent `mount(root) => () => void` hooks, tokens used, and ADR constraints, ADR-029),
  `pull_kit` (cohesive `website`/`docs`/`workspace` starter bundles with deduplicated imports and ordered slot layout notes, ADR-029),
  `design_brief` (compile structured design briefs + Keep/Change/Do not copy reference contracts with theme and `palette`), and
  `scaffold_page` (assemble multi-slot Nocturne page scaffolds with required stylesheets, `data-palette`, and framework notes).
- **assets/**: Local-only design images (gitignored). See `assets/README.md` for the
  naming convention. Raster binaries are not committed. Text-only SVG under `brand/`
  is a proposed exception (ADR-011, awaiting ratification). Two folders carry committed
  rasters, each by its own decision: `brand/repo-banners/` (ADR-026) and
  `canon/vwxyz/chibi/` (ADR-028, reference candidates only).
- **canon/vwxyz/**: Persona character canon. Never invent character colors. Published images will be served from the asset service (planned, ADR-010); `canon/vwxyz/chibi/` holds committed chibi reference candidates (ADR-028).
- **canon/avatar/**: 3D avatar canon for the five personas (ADR-030, Proposed). `README.md` sets how the
  figures look and behave, `reviewer-checklist.md` holds the yes or no render checks, and
  `avatar-format.json` is the single source for budgets, bones and expression names. Colours come from
  `canon/vwxyz/palette.json`. Never commit a `.vrm`, `.glb`, `.gltf` or `.blend` file, or a render of one.
- **dist/**: Generated artifacts (gitignored). Produced by `npm run tokens`. Consuming
  repos import `dist/tailwind.config.js` together with `dist/tokens.css`. Colour
  utilities are `color-mix()` of `var(--vi-colors-<key>, <hex>)`: `tokens.css`
  supplies the variable, and the hex is the fallback when that variable is unset.
  `color-mix()` needs Safari 16.2+, Chrome 111+, or Firefox 113+. `dist/themes.css`
  is an explicit opt-in that remaps those variables for the product light theme.
- **brand/**: Brand v1 mark C masters (text-only SVG, ADR-011). See `brand/README.md`
  and `brand/MANIFEST.json`. Do not redraw the mark.
- **consumer/**: The token sync that product repositories run to turn published artifacts
  into their own tracked stylesheets, plus its pinned sources and contract test. Moved here
  from the site repository so the canon owns its own consumption path. `SITE_ROOT` resolves
  to `consumer/`. Fail-closed by contract: it refuses a missing source, a missing SHA, an
  out-of-ceiling fluid token, a wrong hero size, and glass without literal backdrop
  declarations. The pinned sources are at videsign `eb9a67d` and are 30 commits stale; do
  not treat them as the pin a rebuild should ship. See `consumer/README.md`.

## AI Agent Initialization, Ephemeral Data & Cross-Repo Fetching

**All ephemeral and volatile data must utilize tool calls for simplicity and contextual relativity.** When an AI agent initializes in this or any product repository that consumes this design system, it MUST resolve current token definitions, historical ADRs, and fragments via tool calls rather than static assumptions:

1. **Development Intelligence**: Invoke `vidox-dev-intel` (`context.brief`, `context.assemble`) before substantial planning or token changes.
2. **Query MCP Server**: Query the `videsign` MCP server (`npm run mcp`, tool `resolve_token`) to fetch the latest unified specifications.
3. **Fetch Tokens**: Read the YAML front-matter from `DESIGN.md` via MCP to understand the available `category-role-variant-state` tokens.
4. **Inspect Fragments**: Use the `preview/` HTML fragments exposed via MCP to capture clean structural snippets instead of hallucinating framework-specific state logic.

## Approved CLI Commands

Within the `videsign` repository, agents are restricted to the following commands:

- `npm run lint`: Executes ESLint and then `scripts/lint-preview.js`, which checks the
  preview fragments (ESLint alone never saw them).
- `npm run mcp`: Starts the local MCP server for cross-repo communication.
- `npm run tokens`: Parses `DESIGN.md` and regenerates `dist/tailwind.config.js`,
  `dist/tokens.css`, `dist/tokens.json`, `dist/themes.css`, `dist/glass.css`, `dist/chat.css`,
  `dist/plugins.css`, `dist/catalog.css`, `dist/standard.json`, `dist/standard.md`, `dist/stage.css`,
  `dist/stage-ambient.svg`, `dist/stage-hero.svg`, `dist/memory-field.css`,
  `dist/memory-field-sample.svg`, `dist/memory-pipeline-sample.svg`, `dist/tokens.ts`,
  `dist/ViTokens.swift`, `dist/videsign_tokens.py`, `dist/tokens.dtcg.json`, `dist/dialects.css`,
  `dist/dialects.json`, `dist/specimen-layouts.css`, `dist/core-components.css`, `dist/core-components.js`, `dist/extended-primitives.css`, `dist/extended-primitives.js`, `dist/workspace-components.css`, `dist/workspace-components.js`, `dist/family-contracts.css`, `dist/family-contracts.js`, `dist/family-surfaces.css`, `dist/family-surfaces.js`, `dist/harness-runtime.css`, `dist/harness-runtime.js`, `dist/bloom-workflows.css`, `dist/bloom-workflows.js`, `dist/site-blocks.css`, `dist/site-blocks.js`, `dist/components.manifest.json` and `dist/canon-style-pack.json`. Run this after modifying tokens in `DESIGN.md` or rules in `SKILL.md`.
- `npm test`: Runs `node --test test/*.test.js`: the MCP stdio smoke test
  (`test/mcp-server.test.js`), the token contract (`test/tokens.test.js`),
  the theme contract (`test/themes.test.js`), the preview fragment contract
  (`test/preview.test.js`), the brand contract (`test/brand.test.js`),
  the agent standard contract (`test/standard.test.js`), the persona canon
  contract (`test/persona-canon.test.js`), the canon tool contract
  (`test/canon-tool.test.js`), the pipeline pack contract (`test/pipeline-packs.test.js`),
  the asset service contract (`test/asset-service.test.js`),
  the collaborative design studio contract (`test/design-studio.test.js`),
  the stage primitive contract (`test/stage.test.js`), the memory field contract
  (`test/memory-field.test.js`), the platform token contract (`test/platforms.test.js`),
  the persona dialect contract (`test/dialects.test.js`), the avatar canon contract
  (`test/avatar-canon.test.js`), the avatar format contract (`test/avatar-format.test.js`).
  Run this after changing `mcp-server.js`, `DESIGN.md` tokens, `canon/vwxyz/`, `canon/avatar/`, `brand/`, or any fragment.
- `npm run component:new -- --id <slug> --category <cat>`: Scaffolds an ADR-029 compliant
  fragment in `preview/`, registers it in `lib/design-studio.js` and `preview/index.html`, and
  creates a contract test stub under `test/`.
- `npm run canon:check`: Runs the persona canon contract on its own.
- `node scripts/avatar-tool.js`: Checks a built avatar file against `canon/avatar/avatar-format.json`.
  Usage is in the file header. Run it on every local avatar build before review (ADR-030).
- `npm run stage:fragment`: Regenerates `preview/stage-backdrop.html` from `lib/stage.js`.
- `npm run memory-field:fragment`: Regenerates `preview/memory-field.html` and
  `preview/memory-pipeline.html` from `lib/memory-field.js`.
- `npm run dialects:fragment`: Regenerates `preview/persona-dialects.html` from `lib/dialects.js`.
- `npm run safety:scan`: Runs the public-safety scan on canon, docs, previews, workflows, the MCP
  server, scripts, shared primitives, tests and the asset pipeline. It does not require a secret.
- `npm run consumer:sync`: Runs the consumer token sync from `consumer/`. Requires
  `--source`, `--glass` and `--sha`; see `consumer/README.md`.
- `npm run consumer:test`: Runs the consumer contract test,
  `node --test consumer/test/*.test.mjs`. Prove the fail-closed behaviours after any change
  to the sync or its pinned sources.

## `{ASSET_BASE}` resolution

The `{ASSET_BASE}` placeholder appears in `DESIGN.md`, `SKILL.md`, and preview fragments.
It is a build-time variable that consuming repos resolve to their CDN endpoint. This
repository does not define the value — each product repo sets it in its environment:

- **Vite**: `import.meta.env.VITE_ASSET_BASE` or a define plugin replacement
- **Next.js**: `next.config.js` env or `process.env.ASSET_BASE`
- **Static HTML**: string replacement at deploy time

Never hardcode a URL in place of `{ASSET_BASE}`. Always use the placeholder.

## Token Matrix Format

All design tokens follow the 4-part semantic matrix: `category-role-variant-state`.

| Part       | Examples                                   | Description                         |
| ---------- | ------------------------------------------ | ----------------------------------- |
| category   | `colors`, `typography`, `effects`, `spacing` | Token domain                        |
| role       | `surface-background`, `text-content`, `status-indicator` | Functional role within the category |
| variant    | `primary`, `secondary`, `violet`, `success` | Specific variant of the role        |
| state      | `base`, `hover`, `active`                  | Interaction state. `light` is a theme suffix, not an interaction state. |

`light` is the product-theme suffix. It is not a `hover` or `active` state. `dist/themes.css` maps each light colour onto the matching `base` variable.

Agents bind tokens using the reference syntax: `{colors.surface-background-primary-base}`.
Never invent tokens outside this matrix. If a needed value is missing, add it to
`DESIGN.md` first, then reference it.

## AST Validation Pipeline

Agents must never introduce arbitrary UI values (e.g., `w-[15px]`, `text-[#FF0000]`). The
`tailwindcss/no-arbitrary-value` ESLint rule strictly enforces the use of explicitly defined design
tokens from the semantic matrix. Any generated code must pass `npm run lint`.

The pipeline is pinned to `tailwindcss` 3 until a coordinated migration moves `tailwindcss`,
`eslint-plugin-tailwindcss`, and the platform generators together (see `README.md`
`## Contributing`).

## Brand rules for agents

The `DESIGN.md` persona-accent matrix equals the canon signatures (ratified 2026-11-03; ADR-011 item 9 + ADR-010 §2): Violet `#8B5CF6`, Wisteria `#B4A7F2`, Xylia `#D92B3A`, Yarrow `#F0A020`, Zinnia `#E13D9E`. Field tiles stay `#121214` and `#F7F7F5`. Status error `#F43F5E` and status warning `#F59E0B` keep their own role tokens (no shared-hex collisions remain).

Character canon stays in `canon/vwxyz/`. Do not invent a persona hex. Anyone adding a new persona state adds it to the `DESIGN.md` matrix first and the canon test asserts accent-equality, so a drift fails `npm test`.

Do not draw or approximate the mark. Reference a file in `brand/` by family and version (`brand_{asset}_{variant}_v{NNN}.{ext}`). On a lockup, `horizontal-dark`, `horizontal-light`, and `stacked-dark` name the field. On a mark, `mono-dark` and `mono-light` name the ink. On a wordmark, `dark` and `light` name the ink. `on-dark` and `on-light` would name the field. Shipped masters keep the brand-index filenames. Versions are not reused.

Full colour is for the dark field. Do not place the full-colour mark on the light field `#F7F7F5`.

ADR-011 item 10 is Accepted 2026-10-28: CTA fills and focus rings are #8B5CF6 (`{colors.surface-accent-violet-base}`). Item 7 is Accepted 2026-10-28. Items 1-6, 8 and 9 stay Proposed. Hover #6D28D9 (violet-700) and active #5B21B6 (violet-800) are darker steps of #8B5CF6, Accepted 2026-10-28. Focus rings use #8B5CF6. Item 7 is Accepted 2026-10-28: white on #8B5CF6 is 4.23:1. CTA labels are large: bold xl or larger, or 2xl or larger. No normal-size label of any colour on that violet. `{effects.ambient-glow-violet-base}` stays `rgba(124, 58, 237, 0.30)`. `{effects.ambient-glow-teal-base}` stays the default glow.

Xylia is never text and never appears alone. Do not build a gradient between the five signature colours. Text-safe Xylia and text-safe Zinnia are pending. Do not define them.

Still being retired for brand artwork: `#7226FA`, `#A78BFA`, teal `#2DD4BF` and rose `#F43F5E` as persona colours, the V-shield mark, the chevron favicon, `cube.png` paths, and Inter. Status error `#F43F5E` and status warning `#F59E0B` keep their tokens as status only.

Promoted masters live at the path `design_system/brand/`. Cite that path by name only.
