---
# SEMANTIC TOKEN MATRIX
# Format: category-role-variant-state
colors:
  surface-background-primary-base: "#0A0A0E"
  surface-background-secondary-base: "#12121A"
  surface-background-tertiary-base: "#1C1C24"
  surface-accent-violet-base: "#8B5CF6"
  surface-accent-violet-hover: "#6D28D9"
  surface-accent-violet-active: "#5B21B6"
# ADR-011 item 10 is Accepted 2026-10-28: CTA fills and focus rings are #8B5CF6. Hover #6D28D9 (violet-700) and active #5B21B6 (violet-800) are darker steps of #8B5CF6, Accepted 2026-10-28. Item 7 is Accepted 2026-10-28. Items 1-6, 8 and 9 stay Proposed.
  text-content-primary-base: "#FFFFFF"
  text-content-secondary-base: "#A1A1AA"
  border-separator-primary-base: "#27272A"
  text-content-on-accent-base: "#FFFFFF"
  surface-background-primary-light: "#F8F9FA"
  surface-background-secondary-light: "#FFFFFF"
  surface-background-tertiary-light: "#F1F3F5"
  text-content-primary-light: "#0F172A"
  text-content-secondary-light: "#475569"
  border-separator-primary-light: "#CBD5E1"
  border-graph-line-base: "#80808A"
  border-graph-line-light: "#64748B"
# Solid chat surfaces (ADR-016). Both themes use opaque, sRGB-gamut OKLCH.
  surface-chat-canvas-base: "oklch(0.161 0.010 285)"
  surface-chat-canvas-light: "oklch(0.972 0.005 268)"
  surface-chat-rail-base: "oklch(0.192 0.012 285)"
  surface-chat-rail-light: "oklch(0.950 0.009 270)"
  surface-chat-composer-base: "oklch(0.225 0.014 285)"
  surface-chat-composer-light: "oklch(0.985 0.004 270)"
  surface-chat-composer-hover-base: "oklch(0.266 0.018 285)"
  surface-chat-composer-hover-light: "oklch(0.938 0.012 270)"
  surface-chat-user-bubble-base: "oklch(0.251 0.017 285)"
  surface-chat-user-bubble-light: "oklch(0.920 0.018 285)"
  border-chat-subtle-base: "oklch(0.560 0.020 285)"
  border-chat-subtle-light: "oklch(0.553 0.020 274)"
  border-chat-strong-base: "oklch(0.685 0.023 285)"
  border-chat-strong-light: "oklch(0.465 0.026 274)"
  border-chat-focus-base: "oklch(0.605631 0.218915 292.717225)"
  border-chat-focus-light: "oklch(0.605631 0.218915 292.717225)"
# Solid connector management and health triage (ADR-021), in both themes.
  surface-plugin-surface-base: "oklch(0.175 0.010 285)"
  surface-plugin-surface-light: "oklch(0.980 0.004 270)"
  surface-plugin-row-hover-base: "oklch(0.258 0.014 285)"
  surface-plugin-row-hover-light: "oklch(0.938 0.012 270)"
  border-plugin-attention-base: "oklch(0.732 0.107 74)"
  border-plugin-attention-light: "oklch(0.490 0.091 74)"
  surface-plugin-attention-bg-base: "oklch(0.226 0.030 65)"
  surface-plugin-attention-bg-light: "oklch(0.955 0.028 88)"
  surface-plugin-badge-bg-base: "oklch(0.241 0.016 285)"
  surface-plugin-badge-bg-light: "oklch(0.927 0.016 277)"
# Solid spatial explorer canvas and entity categories (ADR-018).
  surface-graph-canvas-base: "oklch(0.140 0.010 265)"
  surface-graph-canvas-light: "oklch(0.965 0.006 265)"
  surface-graph-inspector-base: "oklch(0.178 0.012 265)"
  surface-graph-inspector-light: "oklch(0.990 0.002 265)"
  border-graph-explorer-base: "oklch(0.525 0.020 265)"
  border-graph-explorer-light: "oklch(0.540 0.035 260)"
  border-entity-concept-base: "oklch(0.730 0.101 165)"
  border-entity-concept-light: "oklch(0.450 0.077 165)"
  border-entity-memory-base: "oklch(0.730 0.092 323)"
  border-entity-memory-light: "oklch(0.480 0.105 320)"
  border-entity-source-base: "oklch(0.680 0.115 242)"
  border-entity-source-light: "oklch(0.455 0.104 243)"
# ADR-018 memory field link types (CR cluster, RR reasoned, LR linked, TR tree). Meaning-bearing lines: at least 3:1 on every surface of their theme, at least 15 deltaE00 from every persona, status and graph-line colour, at least 20 from each other. Never a persona colour; each code also carries a dash or marker and a text label.
  border-graph-cluster-base: "#5EEAD4"
  border-graph-cluster-light: "#0F766E"
  border-graph-reasoned-base: "#FDE047"
  border-graph-reasoned-light: "#854D0E"
  border-graph-linked-base: "#60A5FA"
  border-graph-linked-light: "#1E40AF"
  border-graph-tree-base: "#FECDD3"
  border-graph-tree-light: "#86198F"
  status-indicator-success-base: "#10B981"
  status-indicator-warning-base: "#F59E0B"
  status-indicator-error-base: "#F43F5E"
  status-indicator-info-base: "#06B6D4"
  persona-accent-violet-base: "#8B5CF6"
  persona-accent-wisteria-base: "#B4A7F2"
  persona-accent-xylia-base: "#D92B3A"
  persona-accent-yarrow-base: "#F0A020"
  persona-accent-zinnia-base: "#E13D9E"
# Recalibrated tonal surface elevation, ink, and border ramps (ADR-027 / ADR-029). Opaque sRGB-gamut OKLCH.
  surface-tonal-recessed-base: "oklch(0.125 0.010 275)"
  surface-tonal-recessed-light: "oklch(0.950 0.007 275)"
  surface-tonal-recessed-hc: "oklch(0.060 0.008 275)"
  surface-tonal-primary-base: "oklch(0.145 0.012 275)"
  surface-tonal-primary-light: "oklch(0.975 0.005 275)"
  surface-tonal-primary-hc: "oklch(0.090 0.010 275)"
  surface-tonal-elevated-base: "oklch(0.185 0.014 275)"
  surface-tonal-elevated-light: "oklch(1.000 0.000 275)"
  surface-tonal-elevated-hc: "oklch(0.120 0.012 275)"
  surface-tonal-floating-base: "oklch(0.220 0.016 275)"
  surface-tonal-floating-light: "oklch(0.920 0.009 275)"
  surface-tonal-floating-hc: "oklch(0.160 0.014 275)"
  ink-text-primary-base: "oklch(0.975 0.005 275)"
  ink-text-primary-light: "oklch(0.160 0.020 275)"
  ink-text-primary-hc: "oklch(0.990 0.002 275)"
  ink-text-secondary-base: "oklch(0.860 0.010 275)"
  ink-text-secondary-light: "oklch(0.310 0.020 275)"
  ink-text-secondary-hc: "oklch(0.900 0.008 275)"
  ink-text-muted-base: "oklch(0.750 0.012 275)"
  ink-text-muted-light: "oklch(0.410 0.020 275)"
  ink-text-muted-hc: "oklch(0.810 0.010 275)"
  border-tonal-interactive-base: "oklch(0.580 0.020 275)"
  border-tonal-interactive-light: "oklch(0.480 0.025 275)"
  border-tonal-interactive-hc: "oklch(0.740 0.020 275)"
  border-tonal-strong-base: "oklch(0.700 0.022 275)"
  border-tonal-strong-light: "oklch(0.360 0.025 275)"
  border-tonal-strong-hc: "oklch(0.880 0.018 275)"

typography:
  typography-family-sans-base: "Geist, ui-sans-serif, system-ui, sans-serif"
  typography-family-mono-base: "Geist Mono, ui-monospace, SFMono-Regular, Menlo, monospace"
  typography-weight-regular-base: "400"
  typography-weight-medium-base: "500"
  typography-weight-semibold-base: "600"
  typography-weight-bold-base: "700"
  typography-tracking-tight-base: "-0.02em"
  typography-tracking-normal-base: "0"
  typography-tracking-wide-base: "0.04em"
  typography-tracking-widest-base: "0.08em"
  typography-leading-none-base: "1"
  typography-leading-tight-base: "1.25"
  typography-leading-normal-base: "1.5"
  typography-size-xs-base: "0.75rem"
  typography-size-sm-base: "0.875rem"
  typography-size-md-base: "1rem"
  typography-size-lg-base: "1.125rem"
  typography-size-xl-base: "1.25rem"
  typography-size-2xl-base: "1.5rem"
  typography-size-3xl-base: "1.875rem"
  typography-size-4xl-base: "2.5rem"
  typography-size-5xl-base: "3.5rem"
  typography-fluid-display-base: "clamp(2rem, 1.5rem + 2vw, 3.5rem)"
  typography-fluid-h1-base: "clamp(2rem, 1.5rem + 2vw, 3.5rem)"
  typography-fluid-h2-base: "clamp(1.5rem, 1.25rem + 1vw, 2.5rem)"
  typography-fluid-h3-base: "clamp(1.25rem, 1.1rem + 0.6vw, 2rem)"
  typography-fluid-lede-base: "clamp(1rem, 0.95rem + 0.2vw, 1.25rem)"
  typography-fluid-body-base: "clamp(1rem, 0.96rem + 0.15vw, 1.0625rem)"
  typography-fluid-caption-base: "clamp(0.75rem, 0.73rem + 0.08vw, 0.8125rem)"
  typography-fluid-hero-base: "clamp(2.75rem, 6vw + 0.5rem, 5.25rem)"
  typography-fluid-chat-greeting-base: "clamp(1.5rem, 1.2rem + 1.4vw, 2.125rem)"

# effects: crystal glass, ambient values and the solid chat composer shadow. All values are
# literal CSS. Legacy glass-functional-* Tailwind class strings are removed.
effects:
  glass-crystal-surface-base: "rgba(255, 255, 255, 0.035)"
  glass-crystal-surface-hover: "rgba(255, 255, 255, 0.07)"
  glass-crystal-rim-base: "rgba(255, 255, 255, 0.26)"
  glass-crystal-rim-hover: "rgba(255, 255, 255, 0.4)"
  glass-crystal-highlight-base: "inset 0 1px 0 rgba(255, 255, 255, 0.32), inset 0 0 0 1px rgba(255, 255, 255, 0.03)"
  glass-crystal-sheen-base: "linear-gradient(160deg, rgba(255, 255, 255, 0.12), rgba(255, 255, 255, 0) 35%)"
  glass-crystal-shadow-base: "0 12px 30px rgba(0, 0, 0, 0.3)"
  glass-crystal-backdrop-base: "blur(14px) brightness(0.5) saturate(150%)"
  glass-crystal-core-base: "rgba(10, 10, 14, 0.85)"
  glass-crystal-solid-base: "#12121A"
  glass-crystal-solid-light: "#FFFFFF"
  glass-crystal-rim-light: "rgba(15, 23, 42, 0.24)"
  ambient-glow-violet-base: "rgba(124, 58, 237, 0.30)"
  ambient-glow-teal-base: "rgba(45, 212, 191, 0.16)"
  ambient-dots-base: "rgba(161, 161, 170, 0.14)"
  ambient-wash-horizon-base: "radial-gradient(ellipse 92% 72% at 50% -12%, color-mix(in oklch, var(--vi-accent-focus, oklch(0.66 0.220 292.7)) 24%, transparent) 0%, color-mix(in oklch, var(--vi-accent-focus, oklch(0.66 0.220 292.7)) 8%, transparent) 44%, transparent 76%)"
  ambient-wash-horizon-light: "radial-gradient(ellipse 92% 72% at 50% -12%, color-mix(in oklch, var(--vi-accent-focus, oklch(0.46 0.240 292.7)) 14%, transparent) 0%, color-mix(in oklch, var(--vi-accent-focus, oklch(0.46 0.240 292.7)) 5%, transparent) 44%, transparent 76%)"
  ambient-wash-veil-base: "linear-gradient(155deg, color-mix(in oklch, var(--vi-accent-focus, oklch(0.66 0.220 292.7)) 18%, var(--vi-surface-shell, oklch(0.145 0.012 275))) 0%, color-mix(in oklch, var(--vi-surface-card, oklch(0.185 0.014 275)) 72%, var(--vi-surface-shell, oklch(0.145 0.012 275))) 54%, var(--vi-surface-canvas, oklch(0.125 0.010 275)) 100%)"
  ambient-wash-veil-light: "linear-gradient(155deg, color-mix(in oklch, var(--vi-accent-focus, oklch(0.46 0.240 292.7)) 11%, var(--vi-surface-shell, oklch(0.975 0.005 275))) 0%, var(--vi-surface-shell, oklch(0.975 0.005 275)) 56%, var(--vi-surface-canvas, oklch(0.950 0.007 275)) 100%)"
  shadow-chat-composer-base: "0 0.75rem 2rem oklch(0.12 0.012 285 / 0.20)"

spacing:
  layout-radius-standard-base: "14px"
  layout-radius-control-base: "10px"
  layout-radius-full-base: "9999px"
  layout-radius-glass-base: "20px"
  layout-padding-small-base: "8px"
  layout-padding-medium-base: "16px"
  layout-padding-large-base: "24px"
  layout-padding-bezel-base: "6px"

size:
  action-min-default: "2.75rem"
  action-dense-default: "3rem"
  action-wide-default: "3.5rem"
  layout-width-sidebar-base: "16rem"
  layout-width-inspector-base: "20rem"
  layout-width-conversation-base: "27.5rem"
  layout-width-chat-thread-base: "48rem"
  layout-measure-chat-prose-base: "65ch"
  layout-height-chat-input-max-base: "14rem"
  layout-width-content-base: "80rem"
  icon-xs-base: "1rem"
  icon-sm-base: "1.5rem"
  icon-md-base: "2rem"
  icon-lg-base: "2.75rem"
  indicator-dot-base: "0.5rem"
  indicator-mark-base: "0.75rem"
  indicator-brand-base: "1.75rem"
  indicator-fivebar-base: "3px"

space:
  gap-dense-default: "0.25rem"
  gap-compact-default: "0.5rem"
  gap-comfortable-default: "0.75rem"
  gap-spacious-default: "1rem"
  gap-section-default: "1.25rem"
  inset-compact-default: "0.5rem"
  inset-operator-default: "0.75rem"
  layout-stack-default: "1rem"
  rhythm-1-base: "0.25rem"
  rhythm-2-base: "0.5rem"
  rhythm-3-base: "0.75rem"
  rhythm-4-base: "1rem"
  rhythm-5-base: "1.25rem"
  rhythm-6-base: "1.5rem"
  rhythm-8-base: "2rem"
  rhythm-10-base: "2.5rem"
  rhythm-12-base: "3rem"
  rhythm-16-base: "4rem"
  rhythm-20-base: "5rem"
  rhythm-24-base: "6rem"
  rhythm-page-gutter-base: "1.5rem"
  rhythm-section-y-base: "4rem"
  rhythm-macro-base: "6rem"

transition:
  transition-duration-fast-base: "150ms"
  transition-duration-normal-base: "200ms"
  transition-duration-slow-base: "300ms"
  transition-duration-entrance-base: "500ms"
  transition-duration-ambient-drift-base: "32s"
  transition-duration-ambient-pulse-base: "6s"
  transition-easing-standard-base: "cubic-bezier(0.16, 1, 0.3, 1)"
  transition-easing-spring-base: "cubic-bezier(0.32, 0.72, 0, 1)"
---

# Visual Truth Layer: Nocturne Museum

This file serves as the canonical source of truth for the **Nocturne Museum** theme. The YAML front-matter contains the deterministic design tokens that must be strictly adhered to by all code generation agents.

## Semantic Matrix Rules

All design tokens must strictly adhere to the 4-part matrix: `category-role-variant-state`.
Agents must utilize the Token Reference Syntax when binding component states (e.g., `{colors.surface-background-primary-base}`).

## Component Rules
>
> [!IMPORTANT]
>
> ### Sidebar Architecture
>
> - Sidebars are opaque secondary surfaces, not glass (ADR-006).
> - Sidebars must be rounded on the **right edge only** (`rounded-r-layout-radius-standard-base`).

> [!IMPORTANT]
>
> ### Sovereign Persona Console
>
> - The console is the standard frame for presenting the five persona seats in any consuming product.
> - Every persona retains an identical structural grid: an identity status header rendered in `{typography.typography-family-mono-base}`, a primary operational viewport, an evidence trail panel, and a command bar.
> - The shared console frame stays mounted while switching personas; internal panels morph via named view transitions with zero layout shift. The frame persists; only the addressed persona's panels change.
> - Persona differentiation uses localized persona accent tokens and micro-badges only — never layout changes, never Title Case, never decorative emoji.
> - Console controls use `{spacing.layout-radius-control-base}` radii and meet the 44px touch target floor (`{size.action-min-default}`).

> [!IMPORTANT]
>
> ### Persona identity accents
>
> - Persona identity accents are locked and equal the canon signatures (ratified 2026-11-03, ADR-010 §2 + ADR-011 item 9). Violet is always `{colors.persona-accent-violet-base}` (#8B5CF6), Wisteria is always `{colors.persona-accent-wisteria-base}` (#B4A7F2), Xylia is always `{colors.persona-accent-xylia-base}` (#D92B3A), Yarrow is always `{colors.persona-accent-yarrow-base}` (#F0A020), and Zinnia is always `{colors.persona-accent-zinnia-base}` (#E13D9E). The retired UI-only teal/rose/lavender persona values are gone from the matrix.
> - The matrix now equals the canon signatures in force (ratified 2026-11-03). Status error `#F43F5E` and status warning `#F59E0B` remain status tokens with their own roles — neither shares a hex with a persona accent anymore, so a shared-hex collision no longer exists.
> - Persona accents are identity markers only. They never substitute for status indicators; status semantics always use status tokens. Since the 2026-11-03 re-sync no persona accent shares a hex with a status token (warning `#F59E0B`, error `#F43F5E` keep their exclusive role tokens).
> - The legacy UI-only persona values (`#A78BFA`, `#2DD4BF`, `#F59E0B`-as-persona, `#F43F5E`-as-persona) are being retired from every consumer as the three product overlays retire at their next token sync.
> - ADR-011 item 10 is Accepted 2026-10-28: CTA fills and focus rings are #8B5CF6 (`{colors.surface-accent-violet-base}`). Items 1-6, 8 and 9 stay Proposed. Hover #6D28D9 (violet-700) and active #5B21B6 (violet-800) are darker steps of #8B5CF6, Accepted 2026-10-28. Item 7 is Accepted 2026-10-28: white on #8B5CF6 is 4.23:1. CTA labels are large: bold xl or larger, or 2xl or larger. No normal-size label of any colour on `#8B5CF6`. `{effects.ambient-glow-violet-base}` stays `rgba(124, 58, 237, 0.30)`.
> - **Accent text lives on the primary surface only.** Measured: Violet `{colors.persona-accent-violet-base}` is 4.67:1 on `{colors.surface-background-primary-base}` but 4.40:1 on secondary and 4.00:1 on tertiary, so it fails AA as small text on both. On secondary and tertiary surfaces a persona accent appears only as a non-text indicator (dot, bar, ring, 3:1). Wisteria, Xylia, Yarrow and Zinnia pass 4.5:1 on all three surfaces (Zinnia on tertiary is marginal at 4.61:1).
> - Never invent persona hex values locally. New persona states (hover, active) or any new persona color must be added to the `colors` matrix in this file first, then referenced.

> [!IMPORTANT]
>
> ### Persona character assets
>
> - Character art for the five seats follows ADR-010. Character colors come from the character canon palette. The `colors` matrix in this file is unchanged.
> - Persona images are never stored in the repository (ADR-002). They will be served at `{ASSET_BASE}/vi/{vi}/{type}/{file}` (planned, ADR-010).
> - Every persona image has alt text naming the seat and the expression or pose, for example `alt="seat name, confused"`.
> - **Consolidated Phase 0 asset service (ADR-022).** The read-only Cloudflare Worker (`pipeline/service/worker.js`, `lib/asset-service.js`, `pipeline/service/wrangler.toml`) and D1 SQL migrations (`pipeline/service/migrations/0001_init.sql` through `0004_auth_fail_windows.sql`) serve `GET /healthz`, `GET /v1/assets`, `GET /v1/assets/:id`, `GET /v1/assets/:vi/:type/:slot/latest` (`302` redirect with `Cache-Control: public, max-age=300`), and `OPTIONS` preflight for visible statuses (`published`, `superseded`, `needs-regen`, `legacy`; hiding `withdrawn` and `deleted`). It pins `ASSET_BASE` to `https://assets.vidoxlabs.dev` (fail-closed `503`), enforces exact `https:` `CORS_ORIGINS` allow-listing with `Vary: Origin` (omitted on `/v1/admin`, `/v1/review`, `/v1/candidates`), throttles `Authorization` attempts across two HMAC-SHA256 buckets (`ip` `/24` or `/64` and 8-character `credential` prefix; 10/min and 100/hr; 2-hour trigger purge), and redacts headers, query secrets, and client addresses from logs.

> [!IMPORTANT]
>
> ### Hero billboard scale (ADR-005)
>
> - `typography-fluid-hero-base` (max 5.25rem, emitted `--vi-typography-typography-fluid-hero-base`) is the sanctioned primary-landing-hero scale — one usage per page, page title only.
> - The 3.5rem ceiling stays binding for `fluid-display`, `fluid-h1`–`fluid-h3` and static `4xl`/`5xl`. Section headings, cards, and prose never consume the hero token.

> [!IMPORTANT]
>
> ### Stage backdrop (ADR-013)
>
> - Render it with `lib/stage.js` (`renderStageSvg({ variant })`) and style it with `dist/stage.css`. Never redraw the arc, the ring or the planes by hand, and never change a layer's alpha outside the module's table.
> - The `ambient` variant sits behind reading text at 0.26 (0.16 below 768px). `stageContrastReport` proves every layer keeps secondary text at 4.5:1 over the page field, broad glows counted twice; `maxSafeStageOpacity` gives the ceiling. Opaque surfaces cover the stage, so text on a card never meets it.
> - The `hero` variant is full strength. Copy over it sits on a scrim of the field colour at 72% (`STAGE_TEXT_SCRIM`).
> - It is decorative (`aria-hidden="true"`), carries no inline style, stops under `prefers-reduced-motion`, under `data-motion="paused"` on the root element, and is not painted under `forced-colors: active`.
> - **Reactive stage (ADR-019).** Three depth planes (far: the five persona veils; mid: sky, arc and lights; near: the floor and ring) follow the pointer through `--stage-pointer-x` and `--stage-pointer-y` (each -1..1, eased by the product, set on any ancestor); nearer planes move further (`STAGE_DEPTH`). Behind long pages the ambient floor sinks and the veils rise with the scroll where scroll timelines exist. `data-active-persona` on the root grows that seat's veil and light and steps the other veils back. Reactive motion only moves, spreads or lowers a layer; it never raises an alpha above `STAGE_ALPHA`. Under reduced motion the planes hold still and nothing transitions; under the pause control the product stops writing the pointer pair.
> - Reference: `preview/stage-backdrop.html` (generated by `npm run stage:fragment`).

> [!IMPORTANT]
>
> ### Persona dialects (ADR-015)
>
> - Agent surfaces only: put `vi-agent` and `data-persona="<seat>"` on the surface and load `dist/dialects.css`. A surface with no seat speaks the first seat's dialect. Never apply a dialect to page content.
> - A dialect sets tempo, density, label type, a decorative motif (`vi-agent__motif`, `aria-hidden`, no text on it) and the order a reply leads with. Every value is an existing token; see `lib/dialects.js` and the table in SKILL.md ADR-015.
> - Render sections in the seat's lead order in the DOM. Never reorder with CSS `order`.
> - On a conversation surface (ADR-016) the dialect adds no chrome: do not place `vi-agent__motif` there. The motif is for agent panels and persona consoles.
> - Seat names and text keep the text tokens. The crimson seat's motif is the monochrome graph line; the crimson itself stays in the five-segment marker.
> - Reference: `preview/persona-dialects.html` (generated by `npm run dialects:fragment`).

> [!IMPORTANT]
>
> ### Five-bar rule (ADR-013)
>
> - Five hard segments, one signature colour each, in canon order: Violet, Wisteria, Xylia, Yarrow, Zinnia. Height `{size.indicator-fivebar-base}` (3px).
> - Each segment is its own fill. Never a blended gradient, never fewer than five segments, never a reordered set.
> - Used under the wordmark or a hero headline, along the top of bezelled fact panels, and along the foot of the chat launcher. Decorative: `aria-hidden="true"`.
> - On family repository banners, the five-bar may sit on a `#121214` chip when the field is `#F7F7F5`, so Wisteria and Yarrow meet the 3:1 graphics floor. The bars keep the same origin in light and dark.
> - Reference: `preview/five-bar-rule.html`.

> [!IMPORTANT]
>
> ### Chat dock (ADR-013)
>
> - A launcher fixed bottom right opens a non-modal dialog (`role="dialog"`, `aria-modal="false"`, labelled by its title). Escape closes it and returns focus to the launcher.
> - The launcher is at least `{size.action-min-default}`, carries a label, and shows a tracked brand file or the five seat dots, never a drawn or approximated mark. A five-bar rule runs along its foot.
> - The non-modal dialog (`aria-modal="false"`) uses a solid canvas. The floating launcher may use crystal glass. Inside the dialog are the five-seat switcher, a labelled `role="log"` with `aria-live="polite"` and `aria-relevant="additions"`, the shared compact composer, and a one-line disclosure. Escape closes the dock and restores launcher focus.
> - Seat names stay in `{colors.text-content-primary-base}`. Seat colours mark dots, rings and bars only. A seat's message carries a five-segment marker with that seat lit, so no seat colour appears alone.
> - The log follows new messages only while the reader is at the bottom; it never scrolls a reader away from what they are reading.
> - Reference: `preview/chat-dock.html`.

> [!IMPORTANT]
>
> ### Conversation surface (ADR-016)
>
> The standard for every Vidoxlabs AI chat: the chat dock, a full-page chat and native product panels.
>
> - **Chrome budget.** At rest the surface shows one header row, the conversation, one composer field and one disclosure line. Anything else appears when asked for, or when it becomes true.
> - **Header.** One utility row holds the active seat crest and name, the seat switcher, and close where applicable. A docked surface is bounded by `{size.layout-width-conversation-base}`. The switcher opens a solid popover.
> - **Seat dots.** Five dots in canon order, each a button with `aria-pressed` and the seat's name as its accessible name. Each hit area is at least `{size.action-min-default}` in both dimensions. The pressed seat carries a ring in its own colour. The switcher prints no names.
> - **Messages.** A guide's reply is unboxed prose on `--vi-chat-canvas`, at most `--vi-chat-prose-measure` (65ch). The visitor's turn is the only bubble, on `--vi-chat-user-bubble`, aligned to the end.
> - **Speaker marker.** The five-segment marker and seat name head a reply only when the speaker changes, and on the first reply.
> - **Message actions.** Shown on hover and on keyboard focus; on the latest reply where hover is unavailable.
> - **Provenance by exception.** A reply is labelled only when it leaves the default path.
> - **Starters and follow-ups.** At most four starters on an empty conversation, from one source; they leave after the first turn. At most three follow-up chips, on the latest reply only.
> - **Composer.** One solid floating field holds optional admitted context pills with a tabular token budget, a labelled textarea that grows between 3rem and 14rem, and the action bar. Its hairline rim turns violet on focus. The action bar keeps attach, recipient, reasoning, neutral model slot and send together. Enter sends, Shift+Enter adds a line, a leading slash opens skills, and Escape dismisses a popover. Send becomes Stop during streaming.
> - **Disclosure.** One line at rest; the detail expands in place. Where typed text is sent to a service, the full statement stands until the visitor's first turn, then rests at one line.
> - **States.** Idle, composing, thinking, streaming, settled, failed. Thinking is the five-segment pulse; no spinner, no skeleton bubble.
> - **Motion.** Opens on `{transition.transition-duration-slow-base}` with `{transition.transition-easing-spring-base}`; a turn enters on `{transition.transition-duration-normal-base}`; sprites cross-fade. The thinking pulse is the only loop.
> - **Responsive layout.** `.vi-chat-stage` is the named inline-size container. Under 40rem, the composer actions become icon-first. At 64rem, the canvas increases turn spacing. Empty sessions center the greeting, shared composer and starter strip; active sessions scroll the thread above the docked composer. `--vi-chat-measure` caps the thread and composer at 48rem. The solid dark and light OKLCH palette comes from the token matrix.
> - Reference: `preview/conversation-surface.html` (empty and active) and `preview/chat-dock.html` (compact). Import `dist/chat.css` after the tokens.

> [!IMPORTANT]
>
> ### Group conversation surface (ADR-020)
>
> Extends ADR-016 for agent-harness group threads (a coordinating head agent plus dynamic, runtime-created specialists).
>
> - **Persona accent ban.** The five persona signature tokens (`{colors.persona-accent-violet-base}` through `{colors.persona-accent-zinnia-base}`) belong exclusively to the five persona seats and are never reused for dynamic, non-persona agents or specialist roles.
> - **Deterministic monogram identity.** Every runtime agent is identified by a deterministic one- or two-letter monogram in `{typography.typography-family-mono-base}` inside a circular badge (`{spacing.layout-radius-full-base}`) with a neutral fill (`{colors.surface-background-tertiary-base}` or `{colors.surface-background-secondary-base}`) and a `{colors.border-graph-line-base}` outline (at least 3:1). The coordinating head agent reserves a `{colors.surface-accent-violet-base}` ring (at least 3:1 non-text indicator).
> - **Mono role micro-labels.** Each agent's role sits beside its name as a sentence-case micro-label in `{typography.typography-family-mono-base}` (`{typography.typography-size-xs-base}`, `{typography.typography-tracking-wide-base}`, `{colors.text-content-secondary-base}`), never uppercase-transformed.
> - **Speaker rhythm.** The monogram badge, agent name and role micro-label head a turn only when the speaker changes, and on the first agent turn. Visitor turns are aligned to the end on `--vi-chat-user-bubble`. Agent Markdown sits on `--vi-chat-canvas`, at most 65ch.
> - **Receipt-ledger rows.** One expandable trace summarizes tool call count, elapsed time and handoff above a reply. Neutral IDs follow `domain.resource.verb` in hairline-separated rows. Completed turns carry a text-labelled state, tabular token and budget readouts, and copy or retry controls where applicable.
> - **Artifact and file cards.** Shared files and produced artifacts render on solid `--vi-chat-composer-bg`, with the standard radius, a hairline rim, the filename, short digest and author. Owner approval uses the same elevated surface. Inline preview panes, nested code viewers and drop shadows are banned in the stream.
> - **Turn-state grammar.** States pair a status token with a text label: `running` (`{colors.status-indicator-info-base}`), `stopping` (`{colors.status-indicator-warning-base}`), `finished` (`{colors.status-indicator-success-base}`) and `failed` (`{colors.status-indicator-error-base}`, one plain sentence with one retry control). A thinking pulse is the only loop (static under reduced motion); spinners and skeleton bubbles are banned.
> - **Message actions.** Copy and per-turn commands appear on hover and keyboard focus inside the message (`{size.action-min-default}` hit target), or on the latest reply where hover is unavailable.
> - Reference: `preview/group-conversation.html`.

> [!IMPORTANT]
>
> ### Agent workspace, harness contracts and public-repository components (ADR-021)
>
> Extends ADR-016, ADR-017 and ADR-020 for multi-agent workspaces (`bloom`), Seed harness contracts (`seed`), and public ecosystem continuity (`vidoxlabs.dev`, `drosera`).
>
> - **Three-column workstation.** Multi-agent workspaces place a session rail and a run inspector on `--vi-chat-rail` around one `--vi-chat-canvas`. The rail holds Chat / Workspace, New session, session search, Context, Pinned, Projects and Recents. Below 64rem both panels become off-canvas sheets. The inspector starts closed for new sessions and holds Team, Shared desktop, Notes and Usage. Mobile sheets close on Escape and restore focus.
> - **Owner approval gates and artifact lineage.** The chat specimen renders effectful run pauses (`waiting_for_owner`) on `--vi-chat-composer-bg` with a warning dot and text, a hairline-separated `<dl>` for tool ID, effect, scope and action digest, and `{size.action-min-default}` actions (Allow once, Always allow, Reject). An acted-on gate collapses to a receipt. Shared files show revision tags and open into a solid lineage dialog.
> - **Team roster, governed notes and cross-team handoffs.** Active members follow ADR-020 monograms (head agent with `{colors.surface-accent-violet-base}` ring; specialists with `{colors.border-graph-line-base}` outline) paired with generalized role hints (`Coordinator`, `Model-backed specialist`, `Deterministic checker`). Recruitable saved personas stay in a sidebar section. Cross-team questions and answers carry a `{colors.surface-accent-violet-base}` left border (`border-l-2`), and review holds mark `Review approved` (`{colors.status-indicator-success-base}`) and `Changes requested` (`{colors.status-indicator-warning-base}`). Confirmed notes (`Always used` or `Used when relevant`, `Correct`, `Forget`) remain visually distinct from unconfirmed agent suggestions (`Suggested by agents`, `Keep`, `Dismiss`), with recall disclosures (`{actor} · {used} of {considered} notes used`) and polite-live `tabular-nums` usage meters.
> - **Harness contracts and neutral tool registry.** Run lifecycles (`draft`, `ready`, `running`, `waiting_for_owner`, `settling`, `complete`, `stopping`, `stopped`, `failed`) and neutral tool registry rows (`domain.[resource.][sub.]verb`, `effect`: `read | write | destructive | credential`) follow ADR-017 solid-panel readout and hairline `<dl>` receipt rules with zero vendor names inside tool IDs. The credential activity ledger (`preview/credential-activity-ledger.html`) renders credential-effect bindings as hairline rows carrying scope, a masked reference, rotation, and Active / Expired / Revoked state pairs with a destructive 44px Revoke — the secret value never renders. The policy rule matrix (`preview/policy-rule-matrix.html`) maps neutral tool patterns and effect classes to `Allow`, `Ask owner`, and `Deny` scope boundaries, while `preview/tool-call-trace-card.html` exposes expandable `<details>` invocation traces and `preview/context-attachment-tray.html` surfaces explicitly admitted turn context items and token budgets.
> - **Public-repository continuity and claim maturity.** Public pages (`vidoxlabs.dev`) replace internal infrastructure references with the nine published family repository nouns (`seed`, `capillary`, `myosotis`, `aestivation`, `drosera`, `bloom`, `trellis`, `docs`, `videsign`), the four generalized planes (`Surfaces`, `Harness`, `Providers`, `Authority stores`), and the four status-backed claim maturity badges (`implemented`, `observed`, `specified`, `planned`), never using retired internal terms or colour-only badges.
> - **Pull-first component catalog.** Consuming agents discover and retrieve these fragments via the `component_catalog` MCP tool, `file://preview/<id>.html` MCP resources, and `rules.modularComponents` in `dist/standard.json` rather than inventing bespoke markup.
> - **Plugins and connectors.** A solid manager groups Needs attention above Connected and separates Installed, Custom and Catalog. The named `vi-plugins-stage` container aligns rows at 48rem and keeps controls at the 44px floor. Provider identities stay in bindings. Tool scopes list neutral IDs, effects and effective policy. Show only the masked lease suffix. A custom connector can be saved after a pre-admission result for the current fields. The catalog uses deterministic sample results and the same specimen in Settings and the agent workspace.
> - Reference: `preview/owner-approval-gate.html`, `preview/tool-call-trace-card.html`, `preview/context-attachment-tray.html`, `preview/shared-desktop-catalog.html`, `preview/artifact-lineage-reader.html`, `preview/agent-roster-card.html`, `preview/team-memory-notes.html`, `preview/cross-team-handoff.html`, `preview/usage-budget-meter.html`, `preview/layout-agent-workspace.html`, `preview/claim-maturity-badge.html`, `preview/run-lifecycle-strip.html`, `preview/tool-registry-row.html`, `preview/credential-activity-ledger.html`, `preview/policy-rule-matrix.html`, `preview/locked-panel.html`, `preview/public-repo-card.html`, and `preview/ecosystem-plane-map.html`.

> [!IMPORTANT]
>
> ### Public-site component suite and collaborative design studio (ADR-023)
>
> Extends ADR-016, ADR-017 and ADR-021 for rebuilding public web surfaces dynamically and collaborating with design agents in an OpenDesign-inspired workflow (`lib/design-studio.js`).
>
> - **Deslopped public-site modules.** Public website chrome, catalogs, checks, exhibits, and companion stages live as pure token fragments: `preview/site-header-island.html` (one glass shell+core pill, six bounded nav links before storefront launch plus Chat trigger), `preview/site-footer.html` (public-repo navigation + WCAG 2.2.2 motion pause toggle), `preview/hero-billboard.html` (`{typography.typography-fluid-hero-base}` + five-bar rule + facts rail + four architecture planes), `preview/filterable-catalog-grid.html`, `preview/client-install-switcher.html`, `preview/browser-check-runner.html`, `preview/persona-companion-stage.html`, `preview/evidence-exhibit-figure.html`, `preview/article-toc-and-meta.html` (editorial jump rail separating `Reviewed` vs `Observed` dates), and `preview/layout-public-site.html`.
> - **Structured briefs and Keep / Change / Do not copy contracts.** The collaborative studio canvas (`preview/design-studio-canvas.html`) and `buildDesignBrief` enforce explicit keep, change, and do-not-copy boundaries across twelve archetypes (`public-site-landing`, `repository-showcase`, `tool-and-skill-catalog`, `interactive-check-lab`, `research-library-article`, `docs-portal`, `persona-companion-showcase`, `agent-harness-workstation`, `settings-workspace`, `workspace-library`, `collaborative-design-studio`, `ui-primitives-kitchen-sink`) and three standard viewports (`1440px`, `1024px`, `390px`).
> - **Studio collaboration modules.** `preview/critique-thread-panel.html` (slot-anchored critique entries with Keep / Change / Do not copy classification chips, a polite open/resolved counter, and a critique composer), `preview/viewport-frame-set.html` (the three standard viewports as labelled schematic frames recomposing the same slot stack), `preview/brief-contract-card.html` (the structured brief dl beside the Keep / Change / Do not copy reference contract with a brief-JSON copy control), and `preview/guardrail-receipt-panel.html` (a polite receipt pairing text contrast, graph line, glass layers, arbitrary-class and scaffold-tool bounds with export and inspection actions) decompose the canvas for focused critique rounds.
> - **MCP scaffolding and manifest.** `npm run tokens` writes `dist/components.manifest.json`, and `mcp-server.js` exposes `design_brief`, `scaffold_page`, and `component_catalog` so target repos (`vidoxlabs.dev`, `seed`, `bloom`, `drosera`, `capillary`, `myosotis`, `aestivation`, `trellis`, `docs`) pull verified multi-slot scaffolds with exact stylesheets and token entrypoints rather than inventing layouts.

> [!IMPORTANT]
>
> ### Base UI primitives, markdown rendering, homepage graphic maps and chibi standardization (ADR-024)
>
> Extends ADR-010, ADR-011, ADR-013, ADR-018, ADR-021 and ADR-023 so consuming repos never invent unstyled primitives, prose/diff views, architecture constellations, or uncanonical persona art.
>
> - **Standardized chibi companions.** `preview/persona-companion-stage.html` pairs each seat's 463x798 runtime chibi set (`{ASSET_BASE}/vi/{vi}/chibi/{vi}_chibi_{slot}_v{NNN}.png`: `violet` `v005`, `wisteria`/`xylia`/`yarrow`/`zinnia` `v003`; slots `neutral`, `thinking`, `alert`, `success`, `happy`) with its 24x24 canonical SVG badge, canon color hex, setting, and full five-segment bar, alongside the six-stage walkthrough in `preview/persona-deliberation-stepper.html`.
> - **Homepage graphic maps and lenses.** `preview/systems-constellation-map.html` provides the deterministic `640x420` SVG architecture constellation (`{colors.border-graph-line-base}` curves, active `{colors.surface-accent-violet-base}` selection, verification boundary legend, and `vi-glass-shell` Evidence Lens), catalogued alongside `stage-backdrop.html`, `vi-orbital-field.html` (`lib/orbital-field-engine.ts`, `lib/vi-orbital-hero.css`, `lib/vi-orbital-field.ts` zero-hex `oklch()` Canvas 2D orbital capsule field with 6-state agentic modulation), `memory-field.html`, `memory-pipeline.html`, `evidence-lens.html`, and `coverage-grid.html`.
> - **Markdown and code/diff surfaces.** `preview/markdown-prose-renderer.html` and `preview/code-and-diff-viewer.html` standardize GFM prose, callouts (`Note`, `Warning`, `Scope boundary`), heading `#` copy anchors with `scroll-margin-block-start`, checklists, sticky-first-column `tabular-nums` tables, synced code blocks, `Prev / Next` pagination, and accessible `+`/`-` unified diffs on solid surfaces. `preview/docs-code-tabs.html`, `preview/docs-sidebar-nav.html`, `preview/docs-quickstart-grid.html`, `preview/docs-page-actions.html`, and `preview/layout-docs-portal.html` (backed by zero-hex `oklch()` `lib/docs-portal.css` and progressive vanilla controller `lib/docs-portal.js`) standardize the three-column documentation portal archetype (`docs-portal`) across `1440px`, `1024px`, and `390px`. `preview/log-stream-viewer.html` standardizes the live run-log console (a `role="log"` polite region with tabular-nums timestamps, status-dot severity always paired with a text label, and a Pause tail toggle), `preview/api-reference-row.html` standardizes endpoint reference rows pairing protocol method chips and mono paths with the ADR-021 effect classes (`read`, `write`, `destructive`, `credential`), and `preview/changelog-timeline.html` standardizes release notes with version chips, tabular dates, an unreleased block, and Added / Changed / Fixed / Planned hairline ledger rows.
> - **Complete UI primitives.** `preview/form-controls.html`, `preview/button-variants.html`, `preview/navigation-primitives.html`, `preview/feedback-and-empty-states.html`, `preview/disclosure-and-modals.html`, `preview/data-table.html`, `preview/command-palette-dialog.html`, `preview/file-dropzone-upload.html`, `preview/kpi-metric-strip.html`, `preview/drawer-inspector-sheet.html`, and `preview/skeleton-row.html` expand `COMPONENT_CATALOG` in `lib/design-studio.js` to 93 components across 9 categories (`ui-primitives`, `markdown-and-code`, `graphic-maps`, `persona-canon`, `conversation`, `agent-workspace`, `harness-contracts`, `public-continuity`, `design-studio`), alongside promoted canonical surfaces `preview/persona-switcher.html`, `preview/question-bar.html`, and `preview/locked-panel.html`, the modernized Settings suite (`preview/settings-quick-menu.html`, `preview/settings-surface.html`, `preview/layout-settings.html`, backed by zero-hex `oklch()` `lib/settings-surface.css` and `lib/settings-surface.js`, plus the `Settings` rail footer trigger in `preview/layout-agent-workspace.html`), and the modernized Skills, Agents, and Projects Library family (`preview/skills-library-surface.html`, `preview/agents-library-surface.html`, `preview/projects-library-surface.html`, backed by zero-hex `oklch()` `lib/library-surface.css` and `lib/library-surface.js`, plus the `Library` navigation group in `preview/layout-agent-workspace.html`). The 2026-11-22 modularity and cross-surface continuity amendment adds `preview/toast-notification-stack.html` (polite status plus assertive alert rows on solid surfaces), `preview/multi-step-stepper.html` (neutral workflow stepper with Completed, In progress, Up next, and Blocked states over >= 3:1 connectors), `preview/search-and-filter-bar.html` (standalone search, facet, chip, and sort toolbar), `preview/mobile-navigation-sheet.html` (solid secondary mobile drawer counterpart to the header island), `preview/bento-feature-grid.html` (gapless asymmetric six-card bento with exact cell math), `preview/comparison-matrix.html` (Supported, Planned, and Out of scope comparison table), `preview/session-checkpoint-card.html` (bounded-reference resume anchor), and `preview/provider-model-selector.html` (neutral local and remote routing slots with an ordered fallback chain), without adding a category. Subsequent core component additions (`preview/combobox-multiselect.html`, `preview/date-range-picker.html`, `preview/tooltip-hover-card.html`, `preview/file-tree-explorer.html`, `preview/resizable-split-pane.html`, `preview/telemetry-chart-card.html`, `preview/reasoning-trace-block.html`, `preview/inline-citation-popover.html`, `preview/destructive-action-guard.html`, `preview/system-error-boundary.html`, backed by `lib/core-components.css` and `lib/core-components.js`) lifted the catalog to 103 components. The 2026-11-24 amendment lifts `COMPONENT_CATALOG` from 103 to 111 components across the same 9 categories (zero new category) by adding four extended primitives and command bar modules (`preview/context-menu-popover.html`, `preview/keyboard-shortcuts-sheet.html`, `preview/avatar-group-presence.html`, `preview/copy-command-bar.html`, backed by zero-hex `oklch()` `lib/extended-primitives.css` and `lib/extended-primitives.js`) and four conversation and agent-workspace modules (`preview/voice-capture-bar.html`, `preview/input-request-card.html`, `preview/run-plan-checklist.html`, `preview/notification-inbox-panel.html`, backed by zero-hex `oklch()` `lib/workspace-components.css` and `lib/workspace-components.js`). A follow-up 2026-11-24 family contracts and surfaces amendment lifts `COMPONENT_CATALOG` from 111 to 121 components across the same 9 categories and aligns preview specimens with the nine-repo family (`seed`, `capillary`, `myosotis`, `aestivation`, `drosera`, `bloom`, `trellis`, `docs`, `videsign`): adding five contract inspector panels (`preview/context-packet-inspector.html`, `preview/memory-consent-epoch.html`, `preview/assembly-gate-card.html`, `preview/hook-chain-inspector.html`, `preview/trellis-probe-matrix.html`, backed by zero-hex `oklch()` `lib/family-contracts.css` and `lib/family-contracts.js`) and five family surface panels (`preview/model-profile-card.html`, `preview/trace-replay-panel.html`, `preview/eval-harness-report.html`, `preview/capability-ledger-panel.html`, `preview/family-stack-diagram.html`, backed by zero-hex `oklch()` `lib/family-surfaces.css` and `lib/family-surfaces.js`). A third 2026-11-24 harness runtime and Bloom workflows amendment lifts `COMPONENT_CATALOG` from 121 to 129 components across the existing 9 categories, unifies canonical 14px/10px radii (`0.875rem`/`0.625rem`/`9999rem`) and `text-wrap: balance`/`pretty` across modular CSS suites, and adds four harness runtime modules (`preview/schema-validation-repair.html`, `preview/sandbox-scope-policy.html`, `preview/owner-decision-editor.html`, `preview/step-graph-checkpoint.html`, backed by zero-hex `oklch()` `lib/harness-runtime.css` and `lib/harness-runtime.js`) plus four Bloom and Capillary workflow modules (`preview/session-setup-composer.html`, `preview/symbol-outline-token-map.html`, `preview/seat-fanout-orchestrator.html`, `preview/research-flow-tracker.html`, backed by zero-hex `oklch()` `lib/bloom-workflows.css` and `lib/bloom-workflows.js`). Consolidating the modernized chat surface (`lib/chat.css`), plugin/connector management (`lib/plugins.css`, `preview/plugin-connector-row.html`, `preview/plugins-connectors-surface.html`, `preview/custom-connector-drawer.html`), and memory graph explorer (`lib/memory-graph-explorer.css`, `lib/memory-graph-explorer.js`, `preview/memory-graph-explorer.html`) alongside ADR-027's eight site canvas objects brings `COMPONENT_CATALOG` to 141 components across the same 9 categories.

> [!IMPORTANT]
>
> ### Proactive design craft, visual hierarchy and anti-slop gate (ADR-025)
>
> Extends ADR-001, ADR-003, ADR-007, ADR-008, ADR-023 and ADR-024 so every agent designing with `videsign` infers context proactively, scaffolds clean visual hierarchy, and eliminates AI UI slop without relaxing Nocturne token discipline.
>
> - **Design Read and Three Dials.** Before editing or scaffolding, agents declare a one-line `designRead` (surface kind, audience, Nocturne archetype, theme, framework, viewport) and three dials (`variance`, `motion`, `visualDensity`, emitted by `design_brief` and `buildDesignBrief`), auditing `component_catalog` first (`Scan -> Diagnose -> Fix`).
> - **Visual hierarchy scaffolding.** Keep every section or grid at or under `7` functional entities (Miller's Law; sub-group above 7), anchor global status and high-frequency controls top-left (F-pattern), eliminate nested box-in-box clutter (Tufte data-ink ratio), balance display headlines (`text-balance`, hero `<= 2` lines and `<= 20` subcopy words), cap prose at `65ch` (`max-w-prose`), restrain eyebrows (`<= ceil(sections / 3)`, never numbered `01 / INDEX` or `Stage 1:` prefixes), and keep bento grids gapless (`grid-flow-dense`).
> - **Mechanical anti-slop checks (`scripts/lint-preview.js`).** Fragments ban visible em-dashes and en-dashes, AI copywriting cliches (`Elevate`, `Seamless`, `Unleash`, `Next-Gen`, `Game-changer`, `Delve`, `Tapestry`, `Supercharge`, `Revolutionize`, `Effortlessly`, `Cutting-edge`, `Synergy`, `Holistic`, `John Doe`, `Jane Smith`, `Acme Corp`, `Lorem Ipsum`), bordered `rounded-layout-radius-full-base` pill-soup inside `<td>` (use borderless inline dot+text `.vi-inline-status`), deep box-in-box nesting (non-interactive rounded bordered containers nested `>= 4` levels deep), middle-dot chains (`>= 3` middle dots in one visible text node; use structured `.vi-ledger` / `.vi-ledger-row` grids or comma-separated values), `shadow-sm/md/lg/xl/2xl` drop shadows, `transition-all`, decorative `animate-pulse/spin/bounce/ping` loops, numbered meta-eyebrow prefixes (`01 · ...` or `Stage 1:`), raw `h-screen` / `min-h-screen` (use `h-dvh` / `min-h-dvh` + `overflow-x-hidden`), bare `outline-none` without a visible `focus-within:` / `focus-visible:` / `focus:border-` or `.vi-glass--control` focus ring, and external placeholder image services (`via.placeholder.com`, `picsum.photos`, `placehold.co`, `placekitten.com`, `unsplash.com`; use local solid-color placeholder divs).
> - **Interactive and full-output completeness.** Action buttons carry smooth token transitions (`transition-colors duration-transition-duration-fast-base ease-transition-easing-standard-base`) and `whitespace-nowrap`, full-page layouts include skip-to-content navigation, card grids bottom-align CTAs, and every view ships loading (`skeleton-row`), empty, and inline error states with zero truncated stubs.

> [!IMPORTANT]
>
> ### Full VWXYZ palette, tonal elevation, zero-dot backdrops, and site canvas objects (ADR-027)
>
> Extends ADR-011, ADR-012, ADR-013, ADR-023, ADR-024, and ADR-025 so every modular component adapts across all five VWXYZ seats (`violet`, `wisteria`, `xylia`, `yarrow`, `zinnia`) and all three themes (`dark`, `light`, `high-contrast`), eliminates dotted backgrounds and stacked static borders in favor of stepped tonal elevation, and adds modular site canvas objects ready for composition.
>
> - **Full VWXYZ palette axis (`data-palette`).** Consuming apps and specimens switch accent semantics via `data-palette="violet|wisteria|xylia|yarrow|zinnia"` across `dark`, `light`, and `high-contrast` polarity using semantic CSS variables (`--vi-accent-focus`, `--vi-accent-ink`, `--vi-accent-solid`, `--vi-accent-on-solid`, `--vi-accent-soft`, `--vi-accent-border`), while keeping all-five-together persona canon badges (`canon/vwxyz/`) unchanged and CTA readability verified per seat/theme pair.
> - **Borderless stepped tonal elevation and aligned controls.** Static cards, metadata chips, and controls separate surfaces through stepped luminance tiers (`--vi-surface-canvas` -> `--vi-surface-shell` -> `--vi-surface-card` -> `--vi-surface-elevated`) rather than stacked static enclosure borders, while keeping interactive hover/focus rings, dashed dropzones/empty states, explicit high-contrast boundaries, balanced horizontal CTA alignment (`.vi-btn-row`, `.vi-btn-align`), and wrapped mobile toolbar controls below `640px`.
> - **Site-block CTA exception (pending ratification with ADR-027).** Inside `lib/site-blocks.css` objects, primary action buttons are compact `12px` mono weight-600 labels on the per-seat `--vi-accent-solid` fill (dark Violet `oklch(0.56 0.230 292.7)`, darker than the ratified `#8B5CF6` CTA fill), verified at 4.5:1 per seat and theme by `test/site-blocks.test.js`; this small-label, per-seat-solid convention is an ADR-027 exception to the ADR-011 item 10 large-label rule and stays scoped to site canvas objects.
> - **Zero-dot calm backgrounds (`lintBackgroundPatterns()`).** Radial and repeating-radial dot matrices (`ambient-dots`, circular dotted `background-image` grids) are strictly banned on preview fragments and page backdrops; replace them with calm gradient washes and surface depth (`horizon`, `veil`, `tonal`, `scrim`).
> - **Modular site canvas objects (`lib/site-blocks.css`, `lib/site-blocks.js`).** Lifts `COMPONENT_CATALOG` from 129 to 137 components across the existing 9 categories by adding `preview/canvas-atmosphere-backdrop.html`, `preview/vwxyz-palette-switcher.html`, `preview/announcement-ribbon.html`, `preview/split-feature-showcase.html`, `preview/editorial-callout-band.html`, `preview/faq-disclosure-list.html`, `preview/editorial-quote-block.html`, and `preview/resource-link-deck.html`, while tagging every catalog entry with `kind: "object"` (modular blocks) vs optional `kind: "reference-composition"` (`layout-*` multi-slot examples).

> [!IMPORTANT]
>
> ### Canonical component contract and agent pulling (ADR-029)
>
> Extends ADR-021, ADR-023, ADR-024, ADR-025, and ADR-027 to make `videsign` a production-grade, open-source-ready component library for single-step AI-agent pulling and cross-repository consumption (`vidoxlabs.dev`, `docs`, product workspaces, and standalone HTML).
>
> - **Recalibrated dark tonal elevation, ink contrast, and calm washes.** Four stepped OKLCH surface tiers live in YAML front-matter across dark (`-base`), light (`-light`), and high-contrast (`-hc`): `surface-tonal-recessed-base` (`oklch(0.125 0.010 275)`), `surface-tonal-primary-base` (`oklch(0.145 0.012 275)`), `surface-tonal-elevated-base` (`oklch(0.185 0.014 275)`), and `surface-tonal-floating-base` (`oklch(0.220 0.016 275)`). Lifted ink tokens (`ink-text-primary-*`, `ink-text-secondary-*`, `ink-text-muted-*`) clear WCAG AA (`>= 4.5:1`) and OKLCH ΔL floors across all four tiers in Dark, Light, and High-Contrast themes verified via `lib/contrast.js`. Calibrated zero-dot atmospheric washes emit `--vi-wash-horizon` (`ambient-wash-horizon-*`) and `--vi-wash-veil` (`ambient-wash-veil-*`).
> - **Canonical component contract.** Every active entry in `COMPONENT_CATALOG` and `dist/components.manifest.json` declares `id`, `title`, `category`, `subFacet`, `adr`, `stability` (`stable` | `experimental` | `legacy`), `surfaces` (`website` | `docs` | `workspace` | `universal`), `dependencies` (`css`, `js`, `initHook`, `tokensUsed`), `slots` (`rootTag`, `landmarks`, `dataHooks`), and `states` (`dataAttributes` including `data-palette`, `data-motion`, `data-theme`, `ariaStates`, and `responsiveConstraints`: `320px`, `768px`, `1024px`).
> - **Workspace sub-facets.** The 60-item catalog workspace group splits cleanly into four sub-facets: `conversation`, `governance-gates`, `memory-context`, and `harness-eval`.
> - **Catalog hygiene and VWXYZ identity bars.** Preview catalog specimens remove triple-nested outer borders in favor of stepped tonal surfaces and bottom hairlines, demote specimen chrome titles to compact monospace breadcrumbs (`category / specimen-id · ADR-XXX`), render descriptive subtitles and catalog copy in `--vi-font-sans` (reserving `--vi-font-mono` for tokens, filenames, ADRs, breadcrumbs, and pull URIs), and replace circular palette selector dots with `3x12px` vertical canon identity bars so palette controls never collide with status dots (ADR-011).
> - **Single-step agent pulling and scaffold generator.** `dist/components.manifest.json` ships a `pull` object (`mcpUri`, `fragmentPath`, `cssDeps`, `jsDeps`, `initHook`, `tokensUsed`, `targetHints`) on every specimen. `mcp-server.js` exposes `search_components` (compact filtered discovery) and `pull_component` (self-contained HTML/Astro/React bundle with resolved tokens, imports, JS teardown hooks, and ADR constraints). New components scaffold via `npm run component:new -- --id <slug> --category <cat>`. `scripts/lint-preview.js` enforces ARIA contracts, valid token references, WCAG contrast via `lib/contrast.js`, redundant nested frame detection, and complete catalog metadata.

> [!IMPORTANT]
>
> ### Explorable instrument (ADR-017)
>
> The standard for interactive panels inside articles and proofs.
>
> - **Every control has a consequence.** Operating a control changes the readout or the diagram, or the control is removed.
> - **Claim and task.** One line says what the instrument shows; one line says what to try.
> - **Anatomy.** One solid panel on `{colors.surface-background-secondary-base}`: a diagram that reads out state, the controls, and a receipt. Never glass.
> - **Controls.** A boolean is a switch row with the whole row as the hit area at `{size.action-min-default}`. A number is a labelled range with its value in tabular mono figures. A choice among presets is one segmented control. No bordered fieldset and no default checkbox.
> - **Diagram as readout.** Lines use `{colors.border-graph-line-base}`. The current state is the accent outline; a blocked state uses `{colors.status-indicator-error-base}` with a text label. Labels never overlap an edge or another label.
> - **Receipt as ledger.** Hairline-separated rows of a mono micro-label and a value, in a polite live region.
> - **Synthetic by statement.** An instrument that runs on fixtures says so once.
> - **Seat colours.** Only where the five seats appear together, as a dot, ring or bar.
> - Reference: `preview/instrument.html`.

> [!IMPORTANT]
>
> ### Memory field (ADR-018)
>
> The standard for memory constellations and memory pipelines (Memorix, CRS). Rendered by `lib/memory-field.js` and styled by `lib/memory-field.css`; never redrawn by hand in a product.
>
> - **Link codes.** CR cluster (correlation: semantic similarity or a shared concept), RR reasoned (inferred by synthesis, unconfirmed), LR linked (an explicit pointer), TR tree (lineage or sequence). Each code has its own `border-graph-*` token, a second cue (CR solid with width by count, RR long dash, LR dotted, TR solid with an arrowhead) and a text label.
> - **Edge states.** Rest edges are the ambient web: curved, low opacity, `aria-hidden`. Lit edges (the focus or a recall result) are straight, at full token colour, and carry the meaning. Dim edges sit at 20%.
> - **Nodes.** A neutral fill with a `{colors.border-graph-line-base}` outline. Memory class is the outline shape: organizational solid, consented personal a ring with a centre dot, active-thread a double ring, unconfirmed a dashed ring. Mass is three radius steps; recency is three opacity bands on the mark only, never on the label. A lit node takes the accent ring.
> - **Motion.** Entrance draw-in, recall pulse, Forget retraction, ambient drift and pipeline flow. Transform and opacity only; every motion is static under reduced motion and under the pause control.
> - **Budget.** At most 300 nodes and 3,000 edges; beyond that the renderer refuses and the product samples or aggregates.
> - **Text equivalent.** Every field ships its link list (`renderMemoryFieldTable`) beside the figure.
> - **Accessible views (ADR-019).** Where nodes are not links, render the field with `summary: true`: one image whose description (`describeMemoryField`) states the counts and what a recall or Forget reaches. Named groups always carry a role. More contrast drops the recency fade and the rest web; forced colours paint every line and mark in system colours, codes kept apart by dash and arrowhead.
> - Reference: `preview/memory-field.html` and `preview/memory-pipeline.html`.
> - **Memory graph explorer.** The workspace uses solid `--vi-graph-canvas` and `--vi-graph-inspector` surfaces. Labelled hexagons, circles and diamonds distinguish concepts, memory chunks and source records using `--vi-node-entity-a/b/c`. The ledger reports memory class. Functional outlines, relationship marks and `--vi-graph-line` reach at least 3:1 against the adjacent surface. Only search, the tool rail and the minimap use crystal glass.
> - The explorer docks the legend at 52rem and above. Narrow layouts open a solid bottom drawer with Escape and focus restoration. Every action has a 2.75rem target. The six query states share one canvas and fixed-size counters. Search failure keeps the last scene and provides a typed message and Retry. Reference `preview/memory-graph-explorer.html`.

## Continuous Interaction Standards

Consuming products present sovereign personas and evidence inside static-edge constraints (static builds, zero runtime bindings, strict CSP `script-src 'self'`). Continuity therefore comes from browser-native primitives, never client-framework hydration.

- **Motion vocabulary**: durations come only from `{transition.transition-duration-fast-base}` (150ms), `{transition.transition-duration-normal-base}` (200ms), `{transition.transition-duration-slow-base}` (300ms) and, for entrances only, `{transition.transition-duration-entrance-base}` (500ms: scroll reveals, opening the lens, highlighting the field). Easing is `{transition.transition-easing-standard-base}` by default and `{transition.transition-easing-spring-base}` for lens and sheet motion. Animated properties are `transform` and `opacity` only; blur is never animated. Zero bounce: neither easing overshoots (ADR-008). Ambient loops are the one exception to the interaction durations: the stage backdrop drifts on `{transition.transition-duration-ambient-drift-base}` (32s) and breathes on `{transition.transition-duration-ambient-pulse-base}` (6s), transform and opacity only, and every product ships a visible pause control for them (WCAG 2.2.2, ADR-013).
- **View transitions**: document-level navigation cross-fades via the View Transitions API with a 200ms fade (`{transition.transition-easing-standard-base}`). Non-supporting browsers perform an instant swap. Shared shell elements (header, navigation) persist across navigation.
- **Scroll-driven motion**: editorial surfaces reveal via `animation-timeline: view()` (entry 10% to cover 30%), opacity and `transform` only, zero JavaScript. Unsupported browsers see the completed static layout.
- **Discrete panel transitions**: drawers, filters, and metadata panels animate entry and exit with `@starting-style` and `transition-behavior: allow-discrete` instead of JavaScript style manipulation. Unsupported browsers snap instantly.
- **Top-layer navigation**: mobile and contextual menus use the HTML Popover API (`popover` attribute) for native top-layer, light-dismiss, and Escape handling — never z-index stacking hacks.
- **Reduced motion obedience**: every motion declaration sits under the consuming product's global `prefers-reduced-motion: reduce` override — view-transition animations none, scroll timelines inert, discrete transitions instant.
- **Fail-closed states**: on network or schema failure, panels never display speculative, simulated, or cached numbers. Affected panels transition to an explicit fail-closed state that locks interactive controls and displays the failure receipt directly. Loading skeletons use `{colors.surface-background-tertiary-base}` geometry matched to the resolved layout so data arrival causes zero layout shift.
- **Script posture**: continuity motion is pure CSS; behavioral scripts in consuming products are external, CSP-safe, and idempotent (see SKILL.md ADR-003).

## Crystal glass (ADR-006)

Crystal glass is the one sanctioned glass material for public product surfaces. It is near-clear, with a bright rim and a top highlight; it dims and softens what is behind it instead of tinting it milky. Tokens: `{effects.glass-crystal-surface-base}`, `{effects.glass-crystal-rim-base}`, `{effects.glass-crystal-highlight-base}`, `{effects.glass-crystal-sheen-base}`, `{effects.glass-crystal-shadow-base}`, `{effects.glass-crystal-backdrop-base}`, `{effects.glass-crystal-core-base}`, and the solid fallback `{effects.glass-crystal-solid-base}`. The generator emits them as `--vi-effects-*` custom properties and as a generated `dist/glass.css` with literal values, because Safari does not resolve custom properties inside `-webkit-backdrop-filter`.

- **Scope.** Glass marks controls and lenses: the floating island navigation, overlays and popovers outside chat, the question bar, the persona switcher outside chat, the evidence lens over a field, and the floating chat dock launcher (ADR-013). The chat canvas, composer, popovers, cards, rails and dialogs are solid.
- **Limits.** At most three glass layers per viewport. Never glass on glass (the lens core is a scrim, not a second blur). Never backdrop blur on scrolling containers. Never animate or transition the blur.
- **Double bezel.** Glass shells use the outer radius `{spacing.layout-radius-glass-base}` (20px), `{spacing.layout-padding-bezel-base}` (6px) padding, and an inner core at `{spacing.layout-radius-standard-base}` (14px): 20 = 6 + 14, concentric. The rim is an inset box-shadow (not a border box) so the arithmetic holds. Pill shapes use `vi-glass-shell--pill` / `vi-glass-core--pill` so plain-CSS consumers get the full radius without relying on a later Tailwind utility.
- **Composition.** Clear glass floats over the field, imagery and the ambient layer, never directly over body copy. The page background is the stage backdrop (ADR-013). The glow tokens (`{effects.ambient-glow-violet-base}`, `{effects.ambient-glow-teal-base}`) and the dot token (`{effects.ambient-dots-base}`) stay for existing consumers; the dot grid is retired for new page backgrounds. A headline may pass beneath the island while scrolling.
- **Legibility floor.** Text on glass reaches 4.5:1 against the worst backdrop it can pass over, verified by pixel-sampling screenshots, not by the prettiest state. Reading text in the lens sits on the core scrim, which clears 4.5:1 over a fully white backdrop even if the engine does not render the backdrop filter at all (analytic bound in `test/tokens.test.js`).
- **Text-bearing controls are shell + core.** Any glass control that carries text and can pass over bright imagery (the island navigation, the question bar, the persona switcher) is a `vi-glass-shell` around a `vi-glass-core`, not a single `vi-glass` layer. `brightness(0.5)` turns white into mid grey, so one translucent layer cannot reach 4.5:1 over a white screenshot; the core scrim can. A single `vi-glass` layer is reserved for glass that carries no text.
- **Ambient field.** Whatever ambient layer a product paints sits behind free page text as well as behind glass, so its peak values are bounded by the legibility floor. For the legacy glows and dots, secondary text clears 4.5:1 over the strongest glow with a dot on top (analytic bound in `test/tokens.test.js`). For the stage backdrop, the consuming product computes the bound from its own layer alphas (ADR-013 item 1).
- **Fallbacks.** Under `prefers-reduced-transparency: reduce`, `prefers-contrast: more`, `forced-colors: active`, or when `backdrop-filter` (prefixed or not) is unsupported, the same shapes render as the solid surface with the same rim. Refraction (SVG displacement) is out of scope.
- **Type.** Eyebrows and labels use `{typography.typography-family-mono-base}` in sentence case with `{typography.typography-tracking-wide-base}` (or widest for micro-labels). Never the Tailwind `uppercase` utility.

## Spacing rhythm (ADR-009)

All page spacing resolves to the 4px rhythm under `{space.rhythm-*-base}` plus the named page roles `{space.rhythm-page-gutter-base}`, `{space.rhythm-section-y-base}` and `{space.rhythm-macro-base}`. Existing gap/inset tokens remain aliases of the same scale. Consumers must not invent rem lengths outside this set.

## Negative Boundaries (Strict AI Guardrails)

To prevent "AI drift" and the generation of generic or hallucinated UI elements, agents MUST abide by the following constraints:

> [!WARNING]
>
> ### 1. Typography Guardrails
>
> - **Enforce Sentence case**: Use sentence case for all default interactions and labels (e.g., "Submit your form"). Eyebrows and labels are Geist Mono in sentence case with a tracking token — never `text-transform: uppercase` or the Tailwind `uppercase` utility.
> - **Ban overclaim copy**: Preview and fixture copy must not use the words `verified`, `signed`, or the phrase `Authorize action` — those are reserved for real evidence claims, not chrome.
> - **BAN Title Case**: The generation of Title Case text is comprehensively banned across all UI components.
> - **Family Rules**: Use `{typography.typography-family-mono-base}` (Geist Mono) for nav, labels, and status. Use `{typography.typography-family-sans-base}` (Geist) for section titles and descriptions (ADR-007).
> - **Weight, tracking, leading**: use only the typography weight/tracking/leading tokens (`font-typography-weight-*`, `tracking-typography-tracking-*`, `leading-typography-leading-*`). Ban raw `font-medium` / `font-bold` / `tracking-*` / `leading-*`.

> [!CAUTION]
>
> ### 2. Imagery & Icons
>
> - **BAN Emojis**: Explicitly forbid the use of decorative emojis anywhere in the markup.
> - **Asset Storage Rule**: Absolutely no binary assets (PNG, JPG, SVG, video) may be stored in the repository, with one proposed exception: text-only `brand/**/*.svg` masters at or under 8 KB (ADR-011, awaiting ratification). All other assets must be referenced via the `{ASSET_BASE}` placeholder (e.g. `<img src="{ASSET_BASE}/brand/brand_mark_header_v008.svg" />`). `cube.png` paths are deprecated. Consuming repos resolve `{ASSET_BASE}` at build time to their CDN endpoint.

> [!IMPORTANT]
>
> ### 3. Geometry & Elevation
>
> - **Strict Radius**: Command the agent to build using a strict flat `14px` layout (`--r-lg`). For small controls/inputs, use `10px` (`layout-radius-control-base`). Glass shells alone use `20px` (`layout-radius-glass-base`) around a `14px` core with `6px` bezel padding (ADR-006, ADR-008).
> - **BAN 32px Radii**: Explicitly and aggressively forbid the use of the standard `32px` web radii that LLMs frequently hallucinate.

> [!CAUTION]
>
> ### 4. Glassmorphism Application
>
> - **One material.** Crystal glass (ADR-006) is the only glass. On chat surfaces it is reserved for the floating dock launcher or an evidence lens. Sidebars, cards, section containers, paragraphs and chat dialogs stay solid.
> - **BAN Legacy Semi-transparent**: Ban legacy `backdrop-blur-*` / `bg-white/*` glass class strings and any other milky overlay. Never glass on glass; at most three glass layers per viewport; never backdrop blur on scrolling containers.

> [!CAUTION]
>
> ### 5. Code Validation
>
> - **BAN Arbitrary Tailwind Values**: Never generate Tailwind arbitrary values (e.g., `w-[15px]`). Always use semantic tokens mapped in the design system.

## Permitted Tailwind Utilities

The following structural Tailwind utilities are permitted alongside semantic tokens. They are
layout or interaction primitives and do not require individual tokens:

| Category     | Permitted utilities                          | Notes                                |
| ------------ | -------------------------------------------- | ------------------------------------ |
| Flexbox      | `flex`, `flex-col`, `flex-row`, `flex-1`, `items-*`, `justify-*`, `shrink-0` | Layout primitives, not visual tokens |
| Display      | `block`, `inline`, `inline-flex`, `inline-block`, `grid`, `grid-flow-dense`, `place-items-*`, `hidden`, `relative`, `absolute`, `sr-only` | Structural, not visual               |
| Overflow     | `overflow-hidden`, `overflow-y-auto`, `overflow-x-auto`, `overflow-x-hidden` | Behavioral, not visual; page shells pair `overflow-x-hidden` with `min-h-dvh` (ADR-025) |
| Opacity      | `opacity-20`, `opacity-40`, `opacity-50`, `opacity-80`, `opacity-100` | Modifier on semantic color tokens    |
| Z-index      | `z-10`, `z-20`, `z-30`                        | Stacking order                       |
| Last-child   | `last:border-b-0`, `last:pb-0`               | Structural selectors                 |
| Group        | `group`, `group-hover:*`                     | Interaction composition              |
| Stretch      | `w-full`, `h-full`, `h-dvh`, `min-h-dvh`, `w-screen`, `min-w-0`, `h-auto` | Fill / viewport chrome; `dvh` units for mobile viewport stability, raw `h-screen` / `min-h-screen` are banned (ADR-025) |
| Aspect       | `aspect-video`                               | Media and backdrop frames (stage backdrop) |
| Borders      | `border`, `border-t`, `border-b`, `border-r`, `border-l`, `border-l-2`, `border-l-4`, `border-2`, `border-dashed`, `border-collapse` | Presence only; colour/radius stay tokens |
| Transforms   | `transform`, `-translate-x-1/2`, `-translate-y-1/2`, `top-*`, `left-*`, `origin-left`, `truncate`, `underline`, `tabular-nums`, `cursor-not-allowed`, `outline-none`, `bg-transparent` | Field canvas and a11y helpers; `outline-none` always pairs with a visible `focus-within:` / `focus-visible:` indicator (ADR-025) |
| Text shape   | `text-balance`, `text-pretty`, `whitespace-nowrap`, `break-words`, `max-w-prose` | ADR-025 headline balance, non-wrapping CTAs, overflow safety, and 65ch prose measure |

All spacing, sizing, color, typography weight/tracking/leading, radius, and transition
values must use semantic tokens. Raw utilities like `gap-2`, `w-64`, `text-sm`,
`font-medium`, `tracking-wide`, `leading-tight`, `duration-200`, `uppercase`,
`backdrop-blur-*` and `bg-white/*` are banned. Use token equivalents
(`gap-gap-compact-default`, `w-indicator-dot-base`, `font-typography-weight-medium-base`,
`tracking-typography-tracking-wide-base`, `duration-transition-duration-normal-base`).

## Accessibility Guardrails

> [!IMPORTANT]
>
> ### Minimum touch targets
>
> Interactive elements must meet a minimum 44px touch target (`{size.action-min-default}` = 2.75rem).
> This is non-negotiable for buttons, nav items, toolbar controls, and any click/tap target.

> [!IMPORTANT]
>
> ### Image accessibility
>
> All `<img>` elements using `{ASSET_BASE}` must include descriptive `alt` text.
> Decorative images use `alt=""`. Never omit the attribute.

> [!IMPORTANT]
>
> ### Color contrast
>
> Measured WCAG ratios (relative luminance, 2026-10-05). The palette is built for AA, but not every pair passes:
>
> | Foreground | on primary `#0A0A0E` | on secondary `#12121A` | on tertiary `#1C1C24` |
> | --- | --- | --- | --- |
> | `{colors.text-content-primary-base}` `#FFFFFF` | 19.76:1 | 18.63:1 | 16.92:1 |
> | `{colors.text-content-secondary-base}` `#A1A1AA` | 7.71:1 | 7.27:1 | 6.60:1 |
> | Persona Violet `#8B5CF6` | 4.67:1 (AA text) | **4.40:1 (indicator only ≥3:1)** | **4.00:1 (indicator only ≥3:1)** |
> | Persona Wisteria `#B4A7F2` | 9.18:1 | 8.65:1 | 7.86:1 (AA text on all three dark surfaces; indicator only on the light theme) |
> | Persona Xylia `#D92B3A` | **4.10:1 (never text — 4.5 fails)** | **3.87:1 (indicator only ≥3:1)** | **3.51:1 (indicator only ≥3:1)** |
> | Persona Yarrow `#F0A020` | 9.18:1 | 8.65:1 | 7.86:1 (AA text on all three dark surfaces; indicator only on the light theme) |
> | Persona Zinnia `#E13D9E` | 5.05:1 (AA text) | 4.76:1 (AA text) | **4.32:1 (indicator only ≥3:1)** |
> | Brand accent `#8B5CF6` (CTA fill and focus; same hex as persona violet) | 4.67:1 | **4.40:1 (fails AA text)** | **4.00:1 (fails AA text)** |
> | White on brand accent fill | 4.23:1 (fails 4.5:1 for normal text; hover 7.10:1, active 8.98:1) | | |
>
> - Secondary text on tertiary is 6.60:1; the earlier warning that it drops below AA was wrong.
> - Per the measured table above: Violet persona-accent text stays on the primary surface; on secondary and tertiary it is an indicator only. Xylia is never text on any surface and never appears alone. Zinnia drops to indicator-only on tertiary surfaces.
> - Text on crystal glass is measured over the worst backdrop in the catalog, not from these static pairs (see Crystal glass).

> [!IMPORTANT]
>
> ### Non-text contrast (WCAG 1.4.11, ADR-013)
>
> Lines and outlines that carry meaning in diagrams (edges, node outlines, axes, map links) need 3:1 against their surface. The hairline separator does not reach it, so it is for layout separators only. Measured (2026-11-06):
>
> | Line | on primary | on secondary | on tertiary |
> | --- | --- | --- | --- |
> | `{colors.border-graph-line-base}` `#80808A` (dark) | 5.06:1 | 4.77:1 | 4.33:1 |
> | `{colors.border-separator-primary-base}` `#27272A` (hairline) | **1.33:1 (separators only)** | **1.25:1** | **1.14:1** |
> | `{colors.border-graph-line-light}` `#64748B` (light theme) | 4.51:1 | 4.76:1 | 4.28:1 |
> | `{colors.border-separator-primary-light}` `#CBD5E1` (light hairline) | **1.41:1 (separators only)** | **1.48:1** | **1.33:1** |
>
> Memory field link tokens (ADR-018), measured 2026-11-18:
>
> | Link | Dark value: primary / secondary / tertiary | Light value: primary / secondary / tertiary |
> | --- | --- | --- |
> | CR `{colors.border-graph-cluster-base}` / `-light` | `#5EEAD4` 13.36 / 12.59 / 11.44 | `#0F766E` 5.19 / 5.47 / 4.92 |
> | RR `{colors.border-graph-reasoned-base}` / `-light` | `#FDE047` 14.99 / 14.13 / 12.84 | `#854D0E` 6.50 / 6.85 / 6.16 |
> | LR `{colors.border-graph-linked-base}` / `-light` | `#60A5FA` 7.77 / 7.33 / 6.66 | `#1E40AF` 8.27 / 8.72 / 7.84 |
> | TR `{colors.border-graph-tree-base}` / `-light` | `#FECDD3` 14.01 / 13.21 / 12.00 | `#86198F` 7.81 / 8.24 / 7.41 |
>
> An SVG that contains links is `role="group"` with a label, not `role="img"`, which hides its links from assistive technology.

> [!IMPORTANT]
>
> ### Motion that loops (WCAG 2.2.2, ADR-013)
>
> Motion that starts on its own, lasts more than five seconds and runs beside content (the stage backdrop, any ambient loop) needs a visible control that pauses it. The control is a real button with `aria-pressed`, it stops every loop on the page, and it holds for the visit. `prefers-reduced-motion: reduce` stops the same loops without the control.
