'use strict';

/**
 * OpenDesign-inspired Collaborative Agent Design Studio & Scaffolding Engine (ADR-023).
 * Provides:
 *   - Canonical COMPONENT_CATALOG across conversation, agent-workspace, harness-contracts,
 *     public-continuity, and design-studio categories
 *   - STUDIO_ARCHETYPES and DEFAULT_REFERENCE_CONTRACT (Keep / Change / Do not copy)
 *   - buildDesignBrief(options) for structured design briefs
 *   - scaffoldPage(options, rootDir) for composing verified Nocturne fragments into target pages
 *   - buildComponentsManifest(catalog, tokens) emitted as dist/components.manifest.json
 */

const fs = require('fs');
const path = require('path');
const {
  componentNameFromId,
  computeReactJsxDeltas: adapterComputeReactJsxDeltas,
  formatPullCliCommand,
  formatTargetComponent,
} = require('./pull-adapter');

const DEFAULT_ROOT = path.join(__dirname, '..');

const CATALOG_CATEGORIES = [
  'ui-primitives',
  'markdown-and-code',
  'graphic-maps',
  'persona-canon',
  'conversation',
  'agent-workspace',
  'harness-contracts',
  'public-continuity',
  'design-studio',
];

const CATALOG_CONSUMERS = [
  'seed',
  'capillary',
  'myosotis',
  'aestivation',
  'drosera',
  'bloom',
  'trellis',
  'docs',
  'videsign',
  'vidoxlabs.dev',
];

const WORKSPACE_SUB_FACETS = [
  'conversation',
  'governance-gates',
  'memory-context',
  'harness-eval',
];

const STABILITY_LEVELS = ['stable', 'experimental', 'legacy'];
const SURFACE_TARGETS = ['website', 'docs', 'workspace', 'universal'];
const PULL_TARGETS = ['html', 'astro', 'react'];

const SUB_FACET_BY_ID = {
  // Workspace sub-facet: conversation (14 in catalog workspace + layout-agent-workspace + persona-companion-stage)
  'conversation-surface': 'conversation',
  'chat-dock': 'conversation',
  'group-conversation': 'conversation',
  'context-attachment-tray': 'conversation',
  'session-checkpoint-card': 'conversation',
  'speaker-marker': 'conversation',
  'starter-chips': 'conversation',
  'question-bar': 'conversation',
  'receipt-ledger-row': 'conversation',
  'turn-state-chip': 'conversation',
  'voice-capture-bar': 'conversation',
  'inline-citation-popover': 'conversation',
  'session-setup-composer': 'conversation',
  'persona-console': 'conversation',
  'layout-agent-workspace': 'conversation',
  'persona-companion-stage': 'conversation',

  // Workspace sub-facet: governance-gates (16 in catalog workspace + layout-settings)
  'owner-approval-gate': 'governance-gates',
  'owner-decision-editor': 'governance-gates',
  'input-request-card': 'governance-gates',
  'cross-team-handoff': 'governance-gates',
  'policy-rule-matrix': 'governance-gates',
  'credential-activity-ledger': 'governance-gates',
  'assembly-gate-card': 'governance-gates',
  'hook-chain-inspector': 'governance-gates',
  'sandbox-scope-policy': 'governance-gates',
  'locked-panel': 'governance-gates',
  'plugin-connector-row': 'governance-gates',
  'plugins-connectors-surface': 'governance-gates',
  'custom-connector-drawer': 'governance-gates',
  'settings-quick-menu': 'governance-gates',
  'settings-surface': 'governance-gates',
  'notification-inbox-panel': 'governance-gates',
  'layout-settings': 'governance-gates',

  // Workspace sub-facet: memory-context (10)
  'skills-library-surface': 'memory-context',
  'agents-library-surface': 'memory-context',
  'projects-library-surface': 'memory-context',
  'shared-desktop-catalog': 'memory-context',
  'artifact-lineage-reader': 'memory-context',
  'agent-roster-card': 'memory-context',
  'team-memory-notes': 'memory-context',
  'context-packet-inspector': 'memory-context',
  'memory-consent-epoch': 'memory-context',
  'symbol-outline-token-map': 'memory-context',

  // Workspace sub-facet: harness-eval (20 + layout-dashboard)
  'tool-call-trace-card': 'harness-eval',
  'reasoning-trace-block': 'harness-eval',
  'run-plan-checklist': 'harness-eval',
  'usage-budget-meter': 'harness-eval',
  'telemetry-chart-card': 'harness-eval',
  'model-profile-card': 'harness-eval',
  'trace-replay-panel': 'harness-eval',
  'eval-harness-report': 'harness-eval',
  'seat-fanout-orchestrator': 'harness-eval',
  'research-flow-tracker': 'harness-eval',
  'claim-maturity-badge': 'harness-eval',
  'run-lifecycle-strip': 'harness-eval',
  'tool-registry-row': 'harness-eval',
  'provider-model-selector': 'harness-eval',
  'browser-check-runner': 'harness-eval',
  'instrument': 'harness-eval',
  'statement-proof-row': 'harness-eval',
  'trellis-probe-matrix': 'harness-eval',
  'schema-validation-repair': 'harness-eval',
  'step-graph-checkpoint': 'harness-eval',
  'layout-dashboard': 'harness-eval',

  // ADR-027 modular site canvas objects
  'canvas-atmosphere-backdrop': 'site-blocks',
  'vwxyz-palette-switcher': 'site-blocks',
  'announcement-ribbon': 'site-blocks',
  'split-feature-showcase': 'site-blocks',
  'editorial-callout-band': 'site-blocks',
  'faq-disclosure-list': 'site-blocks',
  'editorial-quote-block': 'site-blocks',
  'resource-link-deck': 'site-blocks',
};

const EXPERIMENTAL_IDS = new Set([
  'design-studio-canvas',
  'critique-thread-panel',
  'viewport-frame-set',
  'brief-contract-card',
  'guardrail-receipt-panel',
  'vi-orbital-field',
]);

function titleFromId(id) {
  const words = String(id || '').split('-').filter(Boolean);
  return words.map((word, idx) => {
    if (word === 'vwxyz') return 'VWXYZ';
    if (word === 'faq') return 'FAQ';
    if (word === 'kpi') return 'KPI';
    if (word === 'api') return 'API';
    if (word === 'toc') return 'TOC';
    if (word === 'ui') return 'UI';
    if (word === 'vi') return 'VI';
    return idx === 0 ? word.charAt(0).toUpperCase() + word.slice(1) : word;
  }).join(' ');
}

function inferSurfaces(entry) {
  const consumers = Array.isArray(entry.consumers) ? entry.consumers : [];
  const hasSite = consumers.includes('vidoxlabs.dev');
  const hasDocs = consumers.includes('docs') || consumers.includes('drosera') || entry.category === 'markdown-and-code';
  const hasWorkspace = consumers.includes('bloom') || consumers.includes('seed') || entry.category === 'agent-workspace' || entry.category === 'harness-contracts';
  const surfaces = [];
  if (hasSite) surfaces.push('website');
  if (hasDocs) surfaces.push('docs');
  if (hasWorkspace) surfaces.push('workspace');
  if (surfaces.length >= 3 || entry.category === 'ui-primitives' || consumers.includes('videsign')) {
    if (!surfaces.includes('universal')) surfaces.push('universal');
  }
  if (surfaces.length === 0) surfaces.push('universal');
  return surfaces;
}

/** Pull-first catalog of modular HTML preview fragments (ADR-021, ADR-023, ADR-027). */
const RAW_COMPONENT_CATALOG = [
  {
    id: 'conversation-surface',
    file: 'preview/conversation-surface.html',
    category: 'conversation',
    adr: 'ADR-016',
    consumers: ['vidoxlabs.dev', 'bloom'],
    summary: 'Solid conversation canvas with empty and active states, a seat switcher, first-turn starters and a floating composer.',
  },
  {
    id: 'chat-dock',
    file: 'preview/chat-dock.html',
    category: 'conversation',
    adr: 'ADR-013',
    consumers: ['vidoxlabs.dev'],
    summary: 'Solid non-modal chat dock with the shared compact composer, above a five-bar launcher.',
  },
  {
    id: 'group-conversation',
    file: 'preview/group-conversation.html',
    category: 'conversation',
    adr: 'ADR-020',
    consumers: ['bloom'],
    summary: 'Solid multi-agent thread with monogram speaker changes, expandable neutral traces, artifacts, approval and turn receipts.',
  },
  {
    id: 'speaker-marker',
    file: 'preview/speaker-marker.html',
    category: 'conversation',
    adr: 'ADR-016',
    consumers: ['vidoxlabs.dev'],
    summary: 'Five-segment canon-order speaker marker and primary-text seat name rendered only on speaker change.',
  },
  {
    id: 'receipt-ledger-row',
    file: 'preview/receipt-ledger-row.html',
    category: 'conversation',
    adr: 'ADR-020',
    consumers: ['seed', 'bloom', 'vidoxlabs.dev'],
    summary: 'Hairline-separated polite-live definition list pairing mono micro-labels with tabular-nums mono receipt values.',
  },
  {
    id: 'turn-state-chip',
    file: 'preview/turn-state-chip.html',
    category: 'conversation',
    adr: 'ADR-020',
    consumers: ['seed', 'bloom'],
    summary: 'Status-token turn-state indicators (running, stopping, finished, failed) paired with text labels inside a polite status region.',
  },
  {
    id: 'starter-chips',
    file: 'preview/starter-chips.html',
    category: 'conversation',
    adr: 'ADR-016',
    consumers: ['vidoxlabs.dev', 'bloom'],
    summary: 'Up to four 44px pill starter prompts displayed on an empty conversation from a single source.',
  },
  {
    id: 'question-bar',
    file: 'preview/question-bar.html',
    category: 'conversation',
    adr: 'ADR-006',
    consumers: ['vidoxlabs.dev', 'bloom'],
    summary: 'Crystal-glass shell-and-core pill search and question bar pairing an accessible text input with a large brand-accent submit trigger.',
  },
  {
    id: 'context-attachment-tray',
    file: 'preview/context-attachment-tray.html',
    category: 'conversation',
    adr: 'ADR-020',
    consumers: ['bloom', 'seed', 'vidoxlabs.dev'],
    summary: 'Composer-adjacent tray listing admitted files, recalled notes, and selections with tabular token budget and 44px Remove/Clear controls.',
  },
  {
    id: 'session-checkpoint-card',
    file: 'preview/session-checkpoint-card.html',
    category: 'conversation',
    adr: 'ADR-020',
    consumers: ['seed', 'bloom', 'vidoxlabs.dev'],
    summary: 'Resumable thread checkpoint anchoring the last confirmed pause and present resume event with a bounded-reference summary fence and 44px resume actions.',
  },
  {
    id: 'voice-capture-bar',
    file: 'preview/voice-capture-bar.html',
    category: 'conversation',
    adr: 'ADR-016',
    consumers: ['bloom', 'vidoxlabs.dev', 'videsign'],
    summary: 'Restrained dictation and transcript confirmation bar inside one bordered composer field with Idle/Listening/Review/Mic blocked presets, 7-bar level meter, and 44px controls.',
  },
  {
    id: 'session-setup-composer',
    file: 'preview/session-setup-composer.html',
    category: 'conversation',
    adr: 'ADR-021',
    consumers: ['bloom', 'videsign'],
    summary: 'Coding session composer with Lead head agent, jurisdiction, Model and limits (Calls 1 to 20, Token limit), sample task starters, and live validation preview.',
  },
  {
    id: 'owner-approval-gate',
    file: 'preview/owner-approval-gate.html',
    category: 'agent-workspace',
    adr: 'ADR-021',
    consumers: ['seed', 'bloom'],
    summary: 'Solid secondary card for waiting_for_owner tool requests with hairline action digest ledger, 44px action buttons and resolved receipt.',
  },
  {
    id: 'tool-call-trace-card',
    file: 'preview/tool-call-trace-card.html',
    category: 'agent-workspace',
    adr: 'ADR-021',
    consumers: ['bloom', 'seed', 'drosera'],
    summary: 'Expandable details/summary trace card for neutral tool invocations showing status dot + label, latency, JSON arguments, output receipt and Copy action.',
  },
  {
    id: 'shared-desktop-catalog',
    file: 'preview/shared-desktop-catalog.html',
    category: 'agent-workspace',
    adr: 'ADR-021',
    consumers: ['bloom'],
    summary: 'Folder-grouped shared file catalog with revision tags, 44px checkbox admission rows and Open controls.',
  },
  {
    id: 'artifact-lineage-reader',
    file: 'preview/artifact-lineage-reader.html',
    category: 'agent-workspace',
    adr: 'ADR-021',
    consumers: ['bloom'],
    summary: 'Solid secondary dialog displaying a produced artifact alongside its author, folder, revision, input files, revision links and digest.',
  },
  {
    id: 'agent-roster-card',
    file: 'preview/agent-roster-card.html',
    category: 'agent-workspace',
    adr: 'ADR-021',
    consumers: ['bloom'],
    summary: 'Active team monogram roster (head agent violet ring, specialist graph-line outlines) paired with a sidebar-ready saved persona library.',
  },
  {
    id: 'team-memory-notes',
    file: 'preview/team-memory-notes.html',
    category: 'agent-workspace',
    adr: 'ADR-021',
    consumers: ['bloom'],
    summary: 'Governed team notes panel separating confirmed Always/Relevant notes (Correct, Forget) from agent suggestions (Keep, Dismiss) and recall disclosures.',
  },
  {
    id: 'cross-team-handoff',
    file: 'preview/cross-team-handoff.html',
    category: 'agent-workspace',
    adr: 'ADR-021',
    consumers: ['bloom'],
    summary: 'Cross-team question/answer callouts marked with a violet left border and status-labelled review gate outcomes (Review approved, Changes requested).',
  },
  {
    id: 'usage-budget-meter',
    file: 'preview/usage-budget-meter.html',
    category: 'agent-workspace',
    adr: 'ADR-021',
    consumers: ['seed', 'bloom'],
    summary: 'Polite-live tabular-nums model call and token budget meter with per-actor input/output/cache breakdown and explicit unreported-token fallback.',
  },
  {
    id: 'layout-agent-workspace',
    file: 'preview/layout-agent-workspace.html',
    category: 'agent-workspace',
    adr: 'ADR-021',
    consumers: ['bloom'],
    summary: 'Agent workspace with a responsive session rail, settings menu, solid conversation canvas and collapsible run inspector.',
  },
  {
    id: 'settings-quick-menu',
    file: 'preview/settings-quick-menu.html',
    category: 'agent-workspace',
    adr: 'ADR-024',
    consumers: ['bloom', 'seed', 'vidoxlabs.dev', 'videsign'],
    summary: 'Compact crystal-glass sidebar quick-settings popover grouping usage telemetry, Dark/Light theme switcher, motion and developer receipt switches, workspace links, and All settings trigger.',
  },
  {
    id: 'settings-surface',
    file: 'preview/settings-surface.html',
    category: 'agent-workspace',
    adr: 'ADR-024',
    consumers: ['bloom', 'seed', 'vidoxlabs.dev', 'videsign'],
    summary: 'Solid two-pane Settings dialog with searchable four-group left rail, General/Export/Danger Zone, neutral model routing and tool connectors, local nodes ledger, and policy/credential/memory panes.',
  },
  {
    id: 'layout-settings',
    file: 'preview/layout-settings.html',
    category: 'agent-workspace',
    adr: 'ADR-024',
    consumers: ['bloom', 'seed', 'videsign'],
    summary: 'Full-viewport responsive Settings layout recomposing between desktop two-pane (1440px), tablet split (1024px), and mobile single-column section drill-down (390px).',
  },
  {
    id: 'plugin-connector-row',
    file: 'preview/plugin-connector-row.html',
    category: 'agent-workspace',
    adr: 'ADR-021',
    consumers: ['bloom', 'seed', 'videsign'],
    summary: 'Health-triage row with a provider binding, masked lease, per-connector permission, and expandable neutral tool scopes.',
  },
  {
    id: 'plugins-connectors-surface',
    file: 'preview/plugins-connectors-surface.html',
    category: 'agent-workspace',
    adr: 'ADR-021',
    consumers: ['bloom', 'seed', 'videsign'],
    summary: 'Solid plugin manager with ownership and category filters, default policy, pinned connection issues and an available catalog.',
  },
  {
    id: 'custom-connector-drawer',
    file: 'preview/custom-connector-drawer.html',
    category: 'agent-workspace',
    adr: 'ADR-024',
    consumers: ['bloom', 'seed', 'videsign'],
    summary: 'Solid connector form with transport, realm, lease and policy fields and a metadata-only pre-admission check.',
  },
  {
    id: 'skills-library-surface',
    file: 'preview/skills-library-surface.html',
    category: 'agent-workspace',
    adr: 'ADR-024',
    consumers: ['bloom', 'seed', 'drosera', 'videsign'],
    summary: 'Canvas-first Skills Library surface with JIT token budget header, ownership tabs, category pills, Subgrid cards, Auto-trigger vs Manual only switches, and a solid SKILL.md inspector drawer.',
  },
  {
    id: 'agents-library-surface',
    file: 'preview/agents-library-surface.html',
    category: 'agent-workspace',
    adr: 'ADR-024',
    consumers: ['bloom', 'seed', 'videsign'],
    summary: 'Agents and Routines Roster separating the five quarantined sovereign VWXYZ persona seats from on-demand specialists and scheduled routines with explicit approval posture and handoff tags.',
  },
  {
    id: 'projects-library-surface',
    file: 'preview/projects-library-surface.html',
    category: 'agent-workspace',
    adr: 'ADR-024',
    consumers: ['bloom', 'seed', 'videsign'],
    summary: 'Projects Directory and two-zone Project Detail Workspace combining hairline project rows, Threads/Sources/Activity tabs, an embedded scoped composer, immutable source budget meter, and explicit memory isolation policy.',
  },
  {
    id: 'persona-console',
    file: 'preview/persona-console.html',
    category: 'agent-workspace',
    adr: 'ADR-013',
    consumers: ['bloom', 'videsign'],
    summary: 'Sovereign persona workstation console pairing identity header, viewport, unavailable-slot evidence trail, and command bar.',
  },
  {
    id: 'layout-dashboard',
    file: 'preview/layout-dashboard.html',
    category: 'agent-workspace',
    adr: 'ADR-021',
    consumers: ['bloom', 'videsign'],
    summary: 'Full-viewport telemetry dashboard composition uniting sidebar rail, toolbar, alert banner, stat cards, and monitor status rows.',
  },
  {
    id: 'layout-graph',
    file: 'preview/layout-graph.html',
    category: 'graphic-maps',
    adr: 'ADR-018',
    consumers: ['bloom', 'videsign'],
    summary: 'Full-viewport three-column knowledge graph workstation uniting sidebar rail, node-edge canvas, and right-hand inspection panel.',
  },
  {
    id: 'telemetry-chart-card',
    file: 'preview/telemetry-chart-card.html',
    category: 'agent-workspace',
    adr: 'ADR-024',
    consumers: ['bloom', 'seed', 'vidoxlabs.dev', 'videsign'],
    summary: 'Inline SVG sparkline and 7-bucket time-series area/bar chart card using colorblind-safe OKLCH series tokens, tabular-nums axis ticks, and an accessible summary table fallback.',
  },
  {
    id: 'reasoning-trace-block',
    file: 'preview/reasoning-trace-block.html',
    category: 'agent-workspace',
    adr: 'ADR-020',
    consumers: ['bloom', 'seed', 'videsign'],
    summary: 'Collapsible deliberation trace with tabular-nums elapsed duration, ordered step bullets, token footprint, and streaming vs settled states honoring reduced-motion freeze.',
  },
  {
    id: 'inline-citation-popover',
    file: 'preview/inline-citation-popover.html',
    category: 'agent-workspace',
    adr: 'ADR-016',
    consumers: ['vidoxlabs.dev', 'bloom', 'videsign'],
    summary: 'Solid prose block with numbered inline citation chips ([1], [2], [3]) opening an anchored source receipt popover with file path, line range, evidence status, and excerpt.',
  },
  {
    id: 'input-request-card',
    file: 'preview/input-request-card.html',
    category: 'agent-workspace',
    adr: 'ADR-021',
    consumers: ['bloom', 'seed', 'videsign'],
    summary: 'Structured agent clarification prompt (waiting_for_input) with neutral specialist monogram, WAI-ARIA radiogroup choices, optional note, Submit/Use default actions, and collapsed receipt.',
  },
  {
    id: 'run-plan-checklist',
    file: 'preview/run-plan-checklist.html',
    category: 'agent-workspace',
    adr: 'ADR-021',
    consumers: ['bloom', 'seed', 'videsign'],
    summary: 'Compact live execution plan checklist with tabular-nums step ratio, All/Open filters, hairline status rows with neutral monograms, and expandable blocker receipt.',
  },
  {
    id: 'notification-inbox-panel',
    file: 'preview/notification-inbox-panel.html',
    category: 'agent-workspace',
    adr: 'ADR-021',
    consumers: ['bloom', 'seed', 'videsign'],
    summary: 'Workspace attention and triage inbox with All/Unread/Approvals tablist, polite unread counter, 44px Mark all read/Open/Mark read actions, and dashed caught-up empty state.',
  },
  {
    id: 'model-profile-card',
    file: 'preview/model-profile-card.html',
    category: 'agent-workspace',
    adr: 'ADR-021',
    consumers: ['seed', 'bloom', 'videsign'],
    summary: 'Closed five-slot PROFILE_SLOTS inspector pairing value and probed/reported/unknown provenance, separated requestedAlias vs backendModel, endpoint privacy notice, and presets.',
  },
  {
    id: 'trace-replay-panel',
    file: 'preview/trace-replay-panel.html',
    category: 'agent-workspace',
    adr: 'ADR-021',
    consumers: ['bloom', 'seed', 'videsign'],
    summary: 'Read-only append-only trace replay with Full state, Deltas, Debug, and Token deltas views, monotonic seq stepper, correlation ledger, redacted team.recall digests, and five-field usage.',
  },
  {
    id: 'eval-harness-report',
    file: 'preview/eval-harness-report.html',
    category: 'agent-workspace',
    adr: 'ADR-021',
    consumers: ['bloom', 'seed', 'videsign'],
    summary: 'Smoke eval harness summary and case table pairing six deterministic evaluators with an explicitly subordinate judge column, baseline delta, duration, and token usage.',
  },
  {
    id: 'symbol-outline-token-map',
    file: 'preview/symbol-outline-token-map.html',
    category: 'agent-workspace',
    adr: 'ADR-021',
    consumers: ['capillary', 'drosera', 'bloom', 'videsign'],
    summary: 'Deterministic context packer displaying largest-first estimate bars, JS/Markdown/JSON symbol outlines, explicit unknown fallback for binary files, budget presets, and toggles.',
  },
  {
    id: 'seat-fanout-orchestrator',
    file: 'preview/seat-fanout-orchestrator.html',
    category: 'agent-workspace',
    adr: 'ADR-021',
    consumers: ['bloom', 'seed', 'videsign'],
    summary: 'Closed five-role advisory orchestration panel pairing checkRegistryDocuments validation, max-2 parallel bounds, ordered plan-step simulation, and role inspection.',
  },
  {
    id: 'research-flow-tracker',
    file: 'preview/research-flow-tracker.html',
    category: 'agent-workspace',
    adr: 'ADR-021',
    consumers: ['bloom', 'capillary', 'aestivation', 'drosera', 'videsign'],
    summary: 'Staged research pipeline tracking explicit research.source.search thirdPartyEgress and ownerGate boundaries, Cited claims vs Uncited gaps views, and provenance inspection.',
  },
  {
    id: 'claim-maturity-badge',
    file: 'preview/claim-maturity-badge.html',
    category: 'harness-contracts',
    adr: 'ADR-021',
    consumers: ['seed', 'vidoxlabs.dev'],
    summary: 'Status-backed claim maturity badges (implemented, observed, specified, planned) paired with text labels and evidence receipts.',
  },
  {
    id: 'run-lifecycle-strip',
    file: 'preview/run-lifecycle-strip.html',
    category: 'harness-contracts',
    adr: 'ADR-021',
    consumers: ['seed', 'vidoxlabs.dev'],
    summary: 'Solid-panel readout of objective/attempt stages (draft through complete, stopping/stopped, failed) paired with a hairline receipt ledger.',
  },
  {
    id: 'tool-registry-row',
    file: 'preview/tool-registry-row.html',
    category: 'harness-contracts',
    adr: 'ADR-021',
    consumers: ['seed', 'vidoxlabs.dev', 'drosera'],
    summary: 'Neutral tool registry rows (domain.[resource.][sub.]verb) separating connector binding, effect class, realm and ownerGate pause state.',
  },
  {
    id: 'browser-check-runner',
    file: 'preview/browser-check-runner.html',
    category: 'harness-contracts',
    adr: 'ADR-023',
    consumers: ['vidoxlabs.dev', 'drosera', 'seed'],
    summary: 'Explorable client-side command and skill checker panel with presets, filter switch, live count and hairline result items.',
  },
  {
    id: 'public-repo-card',
    file: 'preview/public-repo-card.html',
    category: 'public-continuity',
    adr: 'ADR-021',
    consumers: ['vidoxlabs.dev', 'drosera'],
    summary: 'Two-column grid of solid cards for core published repositories (seed, bloom, videsign, drosera) with claim badges, contract ledgers and 44px links.',
  },
  {
    id: 'ecosystem-plane-map',
    file: 'preview/ecosystem-plane-map.html',
    category: 'public-continuity',
    adr: 'ADR-021',
    consumers: ['vidoxlabs.dev'],
    summary: 'Four-plane public ecosystem map (Surfaces, Harness, Providers, Authority stores) pairing published nouns with generalized public role terms.',
  },
  {
    id: 'comparison-matrix',
    file: 'preview/comparison-matrix.html',
    category: 'public-continuity',
    adr: 'ADR-021',
    consumers: ['vidoxlabs.dev', 'drosera'],
    summary: 'Accessible multi-column capability comparison table with semantic row headers, Supported, Planned, and Out of scope state pairs, and an observation-scope footnote.',
  },
  {
    id: 'site-header-island',
    file: 'preview/site-header-island.html',
    category: 'public-continuity',
    adr: 'ADR-023',
    consumers: ['vidoxlabs.dev'],
    summary: 'Deslopped crystal-glass island navigation pill with six bounded links, brand accent Chat trigger and responsive Menu toggle.',
  },
  {
    id: 'mobile-navigation-sheet',
    file: 'preview/mobile-navigation-sheet.html',
    category: 'public-continuity',
    adr: 'ADR-023',
    consumers: ['vidoxlabs.dev'],
    summary: 'Solid secondary mobile navigation dialog below the 768px breakpoint with six bounded routes, aria-current page state, motion pause, and footer continuity strip.',
  },
  {
    id: 'site-footer',
    file: 'preview/site-footer.html',
    category: 'public-continuity',
    adr: 'ADR-023',
    consumers: ['vidoxlabs.dev'],
    summary: 'Grouped site footer linking seed, bloom, drosera, videsign, and docs, machine feeds, disclosure copy and WCAG 2.2.2 motion pause button.',
  },
  {
    id: 'hero-billboard',
    file: 'preview/hero-billboard.html',
    category: 'public-continuity',
    adr: 'ADR-023',
    consumers: ['vidoxlabs.dev'],
    summary: 'Landing hero billboard with fluid display scale, canon five-bar rule, computed facts rail and four architecture plane cards.',
  },
  {
    id: 'bento-feature-grid',
    file: 'preview/bento-feature-grid.html',
    category: 'public-continuity',
    adr: 'ADR-023',
    consumers: ['vidoxlabs.dev'],
    summary: 'Gapless asymmetric bento grid with exact six-card cell math, tabular-nums evidence counters, and bottom-aligned 44px actions covering the public ecosystem planes.',
  },
  {
    id: 'filterable-catalog-grid',
    file: 'preview/filterable-catalog-grid.html',
    category: 'public-continuity',
    adr: 'ADR-023',
    consumers: ['vidoxlabs.dev', 'drosera'],
    summary: 'Search input, four facet selects, polite live result counter, two-column metadata cards and dashed empty-filter fallback.',
  },
  {
    id: 'client-install-switcher',
    file: 'preview/client-install-switcher.html',
    category: 'public-continuity',
    adr: 'ADR-023',
    consumers: ['vidoxlabs.dev', 'drosera'],
    summary: 'Client install selector, copyable MCP/skill instructions, unsupported-client gap notice, raw markdown links and provenance ledger.',
  },
  {
    id: 'persona-companion-stage',
    file: 'preview/persona-companion-stage.html',
    category: 'conversation',
    adr: 'ADR-023',
    consumers: ['vidoxlabs.dev', 'bloom'],
    summary: 'Five-seat Living Interface ensemble paired with canon five-segment bars, operational state buttons and hairline readout.',
  },
  {
    id: 'evidence-exhibit-figure',
    file: 'preview/evidence-exhibit-figure.html',
    category: 'public-continuity',
    adr: 'ADR-023',
    consumers: ['vidoxlabs.dev'],
    summary: 'Product exhibit card with synthetic disclosure, non-image numbered workflow steps, claim IDs and APA/BibTeX citation block.',
  },
  {
    id: 'design-studio-canvas',
    file: 'preview/design-studio-canvas.html',
    category: 'design-studio',
    adr: 'ADR-023',
    consumers: ['videsign', 'bloom', 'vidoxlabs.dev'],
    summary: 'Collaborative agent design studio workbench with structured brief, Keep/Change/Do not copy contract, viewport presets, critique pins and guardrail receipt.',
  },
  {
    id: 'critique-thread-panel',
    file: 'preview/critique-thread-panel.html',
    category: 'design-studio',
    adr: 'ADR-023',
    consumers: ['videsign', 'bloom', 'vidoxlabs.dev'],
    summary: 'Slot-anchored critique thread with Keep / Change / Do not copy classification chips, polite open/resolved state, and a critique composer.',
  },
  {
    id: 'viewport-frame-set',
    file: 'preview/viewport-frame-set.html',
    category: 'design-studio',
    adr: 'ADR-023',
    consumers: ['videsign', 'vidoxlabs.dev'],
    summary: 'The three standard studio viewports (1440px, 1024px, 390px) as labelled schematic frames recomposing the same slot stack with static tertiary bands.',
  },
  {
    id: 'brief-contract-card',
    file: 'preview/brief-contract-card.html',
    category: 'design-studio',
    adr: 'ADR-023',
    consumers: ['videsign', 'bloom', 'vidoxlabs.dev'],
    summary: 'Standalone structured brief dl (archetype, theme, density, viewport) beside the Keep / Change / Do not copy reference contract with a brief-JSON copy control.',
  },
  {
    id: 'guardrail-receipt-panel',
    file: 'preview/guardrail-receipt-panel.html',
    category: 'design-studio',
    adr: 'ADR-023',
    consumers: ['videsign', 'vidoxlabs.dev'],
    summary: 'Polite guardrail receipt pairing text contrast, graph line, glass layers, arbitrary-class and scaffold-tool bounds with export and inspection actions.',
  },
  {
    id: 'layout-public-site',
    file: 'preview/layout-public-site.html',
    category: 'public-continuity',
    adr: 'ADR-023',
    consumers: ['vidoxlabs.dev'],
    summary: 'Full-page dynamic public site composition uniting the crystal island header, hero billboard, four public repository cards and footer.',
  },
  {
    id: 'article-toc-and-meta',
    file: 'preview/article-toc-and-meta.html',
    category: 'public-continuity',
    adr: 'ADR-023',
    consumers: ['vidoxlabs.dev', 'videsign'],
    summary: 'Editorial sidebar rail pairing 44px section jump links, separated Reviewed vs Observed dates, read time, Markdown/llms.txt links, BibTeX, and Ask Violet triggers.',
  },
  {
    id: 'docs-sidebar-nav',
    file: 'preview/docs-sidebar-nav.html',
    category: 'public-continuity',
    adr: 'ADR-024',
    consumers: ['vidoxlabs.dev', 'videsign', 'drosera', 'docs'],
    summary: 'Collapsible documentation tree with sentence-case mono <details> groups, aria-current page hairline indicator, 44px rows, and external link markers.',
  },
  {
    id: 'docs-quickstart-grid',
    file: 'preview/docs-quickstart-grid.html',
    category: 'public-continuity',
    adr: 'ADR-024',
    consumers: ['vidoxlabs.dev', 'videsign', 'drosera', 'docs'],
    summary: 'Faceted documentation quickstart grid with eyebrow hairline header, Copy section link, aria-pressed category pills, polite count, and tabular completion-time footers.',
  },
  {
    id: 'docs-page-actions',
    file: 'preview/docs-page-actions.html',
    category: 'public-continuity',
    adr: 'ADR-024',
    consumers: ['vidoxlabs.dev', 'videsign', 'drosera', 'docs'],
    summary: 'Documentation right-rail utility actions pairing Copy page (.md), View raw .md, llms.txt discovery link, and Ask Violet about this page dock trigger.',
  },
  {
    id: 'layout-docs-portal',
    file: 'preview/layout-docs-portal.html',
    category: 'public-continuity',
    adr: 'ADR-024',
    consumers: ['vidoxlabs.dev', 'videsign', 'drosera', 'docs'],
    summary: 'Three-column responsive documentation portal uniting crystal-glass header island, Cmd+K palette, collapsible nav rail, Docs Hub + 72ch Article/API canvas, and scroll-spy TOC rail.',
  },
  {
    id: 'capability-ledger-panel',
    file: 'preview/capability-ledger-panel.html',
    category: 'public-continuity',
    adr: 'ADR-021',
    consumers: ['docs', 'vidoxlabs.dev', 'videsign', 'seed', 'bloom'],
    summary: 'Horizon-filterable family capability ledger separating two-field status and claim without bordered table pills, paired with a fail-closed synced-sources freshness strip.',
  },
  {
    id: 'canvas-atmosphere-backdrop',
    file: 'preview/canvas-atmosphere-backdrop.html',
    category: 'public-continuity',
    adr: 'ADR-027',
    consumers: ['vidoxlabs.dev', 'bloom', 'docs', 'videsign'],
    summary: 'Zero-dot horizon wash, directional surface veil, stepped tonal elevation, and bottom contrast scrim with interactive preset and VWXYZ palette controls.',
  },
  {
    id: 'vwxyz-palette-switcher',
    file: 'preview/vwxyz-palette-switcher.html',
    category: 'public-continuity',
    adr: 'ADR-027',
    consumers: ['videsign', 'vidoxlabs.dev', 'bloom', 'docs'],
    summary: 'Interactive five-seat VWXYZ palette picker updating semantic focus, ink, CTA fill, soft wash, and border tokens across dark, light, and high-contrast themes.',
  },
  {
    id: 'announcement-ribbon',
    file: 'preview/announcement-ribbon.html',
    category: 'public-continuity',
    adr: 'ADR-027',
    consumers: ['vidoxlabs.dev', 'docs', 'videsign'],
    summary: 'Borderless tonal announcement strip with paired status label, dismiss/restore state control, and 44px action link.',
  },
  {
    id: 'split-feature-showcase',
    file: 'preview/split-feature-showcase.html',
    category: 'public-continuity',
    adr: 'ADR-027',
    consumers: ['vidoxlabs.dev', 'docs', 'videsign'],
    summary: 'Asymmetric two-column narrative showcase pairing a tabbed schematic ledger panel with primary and secondary 44px calls to action.',
  },
  {
    id: 'editorial-callout-band',
    file: 'preview/editorial-callout-band.html',
    category: 'public-continuity',
    adr: 'ADR-027',
    consumers: ['vidoxlabs.dev', 'docs', 'videsign'],
    summary: 'Borderless elevated callout band pairing balanced display copy, tonal accent wash, and single-line primary/secondary 44px action buttons.',
  },
  {
    id: 'faq-disclosure-list',
    file: 'preview/faq-disclosure-list.html',
    category: 'public-continuity',
    adr: 'ADR-027',
    consumers: ['vidoxlabs.dev', 'docs', 'videsign'],
    summary: 'Hairline collapsible Q&A rows built on native <details> with Expand all, Collapse all, and a polite expanded count.',
  },
  {
    id: 'editorial-quote-block',
    file: 'preview/editorial-quote-block.html',
    category: 'public-continuity',
    adr: 'ADR-027',
    consumers: ['vidoxlabs.dev', 'docs', 'videsign'],
    summary: 'Pull-quote attribution surface using a subtle accent rule rather than stacked borders, monospace scope metadata, and claim attribution.',
  },
  {
    id: 'resource-link-deck',
    file: 'preview/resource-link-deck.html',
    category: 'public-continuity',
    adr: 'ADR-027',
    consumers: ['vidoxlabs.dev', 'docs', 'videsign'],
    summary: 'Borderless stepped-tonal three-up resource deck with subgrid-aligned action rows and grounded Vidoxlabs family repository links.',
  },
  {
    id: 'form-controls',
    file: 'preview/form-controls.html',
    category: 'ui-primitives',
    adr: 'ADR-024',
    consumers: ['vidoxlabs.dev', 'bloom', 'seed', 'videsign'],
    summary: 'Accessible text inputs (default, focus, error, disabled), textarea, select, checkbox, role=switch toggle, and range slider on solid surfaces.',
  },
  {
    id: 'button-variants',
    file: 'preview/button-variants.html',
    category: 'ui-primitives',
    adr: 'ADR-024',
    consumers: ['vidoxlabs.dev', 'bloom', 'seed', 'videsign'],
    summary: 'Large solid violet CTA (ADR-011), accent-bordered primary, secondary hairline, ghost, destructive, disabled, and segmented control group.',
  },
  {
    id: 'navigation-primitives',
    file: 'preview/navigation-primitives.html',
    category: 'ui-primitives',
    adr: 'ADR-024',
    consumers: ['vidoxlabs.dev', 'bloom', 'videsign'],
    summary: 'Horizontal role=tablist tabs, breadcrumb navigation, tabular-nums pagination bar, and Cmd+K command launcher.',
  },
  {
    id: 'feedback-and-empty-states',
    file: 'preview/feedback-and-empty-states.html',
    category: 'ui-primitives',
    adr: 'ADR-024',
    consumers: ['vidoxlabs.dev', 'bloom', 'seed', 'drosera'],
    summary: 'Status-paired polite banners, segmented step progress bar, and dashed zero-match empty state with reset action.',
  },
  {
    id: 'disclosure-and-modals',
    file: 'preview/disclosure-and-modals.html',
    category: 'ui-primitives',
    adr: 'ADR-024',
    consumers: ['vidoxlabs.dev', 'bloom', 'videsign'],
    summary: 'Native details/summary accordions, solid secondary confirm dialog, and contextual row menu with 44px controls.',
  },
  {
    id: 'data-table',
    file: 'preview/data-table.html',
    category: 'ui-primitives',
    adr: 'ADR-006',
    consumers: ['bloom', 'seed', 'vidoxlabs.dev'],
    summary: 'Tabular container with mono header row, tertiary surface band, and hairline separators.',
  },
  {
    id: 'command-palette-dialog',
    file: 'preview/command-palette-dialog.html',
    category: 'ui-primitives',
    adr: 'ADR-024',
    consumers: ['bloom', 'vidoxlabs.dev', 'videsign', 'seed'],
    summary: 'Solid keyboard-first command palette dialog with focus-visible search header, grouped 44px command rows, shortcut badges and hint footer.',
  },
  {
    id: 'file-dropzone-upload',
    file: 'preview/file-dropzone-upload.html',
    category: 'ui-primitives',
    adr: 'ADR-024',
    consumers: ['bloom', 'seed', 'videsign'],
    summary: 'Dashed file dropzone stating explicit MIME and byte ceilings beside a hairline attachment queue with status-dot states and 44px Remove actions.',
  },
  {
    id: 'kpi-metric-strip',
    file: 'preview/kpi-metric-strip.html',
    category: 'ui-primitives',
    adr: 'ADR-024',
    consumers: ['vidoxlabs.dev', 'bloom', 'seed'],
    summary: 'Responsive four-card KPI summary strip with tabular-nums figures, status-dot + text deltas, and explicit measurement window labels.',
  },
  {
    id: 'drawer-inspector-sheet',
    file: 'preview/drawer-inspector-sheet.html',
    category: 'ui-primitives',
    adr: 'ADR-024',
    consumers: ['bloom', 'vidoxlabs.dev', 'videsign'],
    summary: 'Solid slide-over record inspector dialog with 44px Close control, section tabs, hairline metadata dl, payload preview, and footer actions.',
  },
  {
    id: 'skeleton-row',
    file: 'preview/skeleton-row.html',
    category: 'ui-primitives',
    adr: 'ADR-008',
    consumers: ['vidoxlabs.dev', 'bloom', 'seed'],
    summary: 'Static zero-shimmer tertiary loading row matched to resolved row geometry so data arrival causes zero layout shift.',
  },
  {
    id: 'toast-notification-stack',
    file: 'preview/toast-notification-stack.html',
    category: 'ui-primitives',
    adr: 'ADR-024',
    consumers: ['vidoxlabs.dev', 'bloom', 'seed', 'videsign'],
    summary: 'Non-blocking notification stack pairing polite status and assertive alert rows with status dots, explicit labels, one recovery action, and 44px dismiss controls.',
  },
  {
    id: 'multi-step-stepper',
    file: 'preview/multi-step-stepper.html',
    category: 'ui-primitives',
    adr: 'ADR-024',
    consumers: ['vidoxlabs.dev', 'bloom', 'seed', 'videsign'],
    summary: 'Reusable setup stepper with an ordered list, tabular step numbers, Completed, In progress, Up next, and Blocked states, and >= 3:1 meaning-bearing connectors.',
  },
  {
    id: 'search-and-filter-bar',
    file: 'preview/search-and-filter-bar.html',
    category: 'ui-primitives',
    adr: 'ADR-024',
    consumers: ['vidoxlabs.dev', 'drosera', 'bloom', 'seed'],
    summary: 'Standalone search, facet, chip, and sort toolbar with visible-focus input, aria-pressed facet pills, removable filter chips, and a polite match counter.',
  },
  {
    id: 'combobox-multiselect',
    file: 'preview/combobox-multiselect.html',
    category: 'ui-primitives',
    adr: 'ADR-024',
    consumers: ['bloom', 'seed', 'vidoxlabs.dev', 'videsign'],
    summary: 'Searchable multi-select combobox with keyboard arrow navigation, removable 44px selection chips, grouped options, and empty-match recovery.',
  },
  {
    id: 'date-range-picker',
    file: 'preview/date-range-picker.html',
    category: 'ui-primitives',
    adr: 'ADR-024',
    consumers: ['bloom', 'seed', 'vidoxlabs.dev', 'videsign'],
    summary: 'Date range picker pairing preset tabs (24h, 7d, 30d, Custom), tabular-nums calendar grid with arrow-key navigation, and explicit timezone readout.',
  },
  {
    id: 'tooltip-hover-card',
    file: 'preview/tooltip-hover-card.html',
    category: 'ui-primitives',
    adr: 'ADR-024',
    consumers: ['bloom', 'vidoxlabs.dev', 'videsign'],
    summary: 'Accessible focus/hover micro-tooltips (150ms GPU reveal, role="tooltip", Esc dismiss) paired with a rich solid entity metadata hover card.',
  },
  {
    id: 'file-tree-explorer',
    file: 'preview/file-tree-explorer.html',
    category: 'ui-primitives',
    adr: 'ADR-024',
    consumers: ['bloom', 'seed', 'videsign'],
    summary: 'Keyboard-navigable WAI-ARIA treeview (role="tree" / role="treeitem") with modified/admitted/locked status pairs and tabular-nums file sizes and token counts.',
  },
  {
    id: 'resizable-split-pane',
    file: 'preview/resizable-split-pane.html',
    category: 'ui-primitives',
    adr: 'ADR-024',
    consumers: ['bloom', 'videsign'],
    summary: 'Horizontal/vertical split container with focusable role="separator" drag handle, ArrowLeft/ArrowRight keyboard stepping, and collapse snap presets.',
  },
  {
    id: 'destructive-action-guard',
    file: 'preview/destructive-action-guard.html',
    category: 'ui-primitives',
    adr: 'ADR-020',
    consumers: ['bloom', 'seed', 'videsign'],
    summary: 'Irreversible-action confirmation card listing exact blast radius plus a typed phrase confirmation input unlocking destructive submit only on exact match.',
  },
  {
    id: 'system-error-boundary',
    file: 'preview/system-error-boundary.html',
    category: 'ui-primitives',
    adr: 'ADR-024',
    consumers: ['vidoxlabs.dev', 'bloom', 'seed', 'videsign'],
    summary: 'Production 404 / 500 / Offline recovery boundary card displaying req_id, run_id, copyable diagnostic payload, and primary recovery CTA.',
  },
  {
    id: 'context-menu-popover',
    file: 'preview/context-menu-popover.html',
    category: 'ui-primitives',
    adr: 'ADR-024',
    consumers: ['bloom', 'seed', 'vidoxlabs.dev', 'videsign'],
    summary: 'WAI-ARIA dropdown and context menu with menuitem, menuitemcheckbox, menuitemradio, kbd hints, disabled reason, destructive bottom item, and roving keyboard focus.',
  },
  {
    id: 'keyboard-shortcuts-sheet',
    file: 'preview/keyboard-shortcuts-sheet.html',
    category: 'ui-primitives',
    adr: 'ADR-024',
    consumers: ['bloom', 'seed', 'vidoxlabs.dev', 'videsign'],
    summary: 'Non-modal ? keyboard shortcuts reference dialog with live quick-filter search, empty-filter reset, and two-column hairline rows across Navigation, Workspace, and Review.',
  },
  {
    id: 'avatar-group-presence',
    file: 'preview/avatar-group-presence.html',
    category: 'ui-primitives',
    adr: 'ADR-020',
    consumers: ['bloom', 'seed', 'videsign'],
    summary: 'Compact runtime monogram stack (head agent violet ring, specialist graph-line outlines), 44px +2 overflow roster popover, and Active/Running/Idle/Offline presence rows.',
  },
  {
    id: 'markdown-prose-renderer',
    file: 'preview/markdown-prose-renderer.html',
    category: 'markdown-and-code',
    adr: 'ADR-024',
    consumers: ['vidoxlabs.dev', 'bloom', 'drosera', 'videsign'],
    summary: 'Complete GFM Markdown article surface with inline code and kbd, boundary callout, tabular-nums table, checklist, code fence, and blockquote.',
  },
  {
    id: 'code-and-diff-viewer',
    file: 'preview/code-and-diff-viewer.html',
    category: 'markdown-and-code',
    adr: 'ADR-024',
    consumers: ['vidoxlabs.dev', 'bloom', 'seed', 'videsign'],
    summary: 'Multi-tab code viewer, unified +/- diff viewer pairing symbols and status text with line numbers, and CLI receipt strip.',
  },
  {
    id: 'docs-code-tabs',
    file: 'preview/docs-code-tabs.html',
    category: 'markdown-and-code',
    adr: 'ADR-024',
    consumers: ['vidoxlabs.dev', 'videsign', 'seed', 'drosera'],
    summary: 'Synced multi-language code switcher (TypeScript, Python, cURL, CLI) with height-stable panels, roving arrow-key navigation, localStorage memory, and one-click Copy receipt.',
  },
  {
    id: 'log-stream-viewer',
    file: 'preview/log-stream-viewer.html',
    category: 'markdown-and-code',
    adr: 'ADR-024',
    consumers: ['seed', 'bloom', 'drosera'],
    summary: 'Solid run-log console with a role="log" polite region, tabular-nums timestamps, status-dot severity pairs and a Pause tail toggle.',
  },
  {
    id: 'api-reference-row',
    file: 'preview/api-reference-row.html',
    category: 'markdown-and-code',
    adr: 'ADR-024',
    consumers: ['seed', 'vidoxlabs.dev', 'drosera'],
    summary: 'Endpoint reference rows pairing protocol method chips and mono paths with ADR-021 effect classes (read, write, destructive, credential).',
  },
  {
    id: 'changelog-timeline',
    file: 'preview/changelog-timeline.html',
    category: 'markdown-and-code',
    adr: 'ADR-024',
    consumers: ['vidoxlabs.dev', 'drosera', 'seed'],
    summary: 'Release-notes timeline with version chips, tabular dates, an unreleased block, and Added / Changed / Fixed / Planned hairline ledger rows.',
  },
  {
    id: 'copy-command-bar',
    file: 'preview/copy-command-bar.html',
    category: 'markdown-and-code',
    adr: 'ADR-024',
    consumers: ['vidoxlabs.dev', 'drosera', 'seed', 'bloom', 'videsign'],
    summary: 'Single-line CLI install bar with role="tablist" runner switcher (npm, pnpm, CLI), non-selectable $ prompt, Include MCP config toggle switch, and 44px Copy receipt.',
  },
  {
    id: 'systems-constellation-map',
    file: 'preview/systems-constellation-map.html',
    category: 'graphic-maps',
    adr: 'ADR-024',
    consumers: ['vidoxlabs.dev'],
    summary: 'Deslopped homepage systems constellation SVG map pairing tier filter pills, >=3:1 bowed Bezier edges, and crystal-glass evidence lens.',
  },
  {
    id: 'stage-backdrop',
    file: 'preview/stage-backdrop.html',
    category: 'graphic-maps',
    adr: 'ADR-013',
    consumers: ['vidoxlabs.dev'],
    summary: 'Five-seat ambient stage lights in canon order above a five-segment stage ring driven by lib/stage.js.',
  },
  {
    id: 'vi-orbital-field',
    file: 'preview/vi-orbital-field.html',
    category: 'graphic-maps',
    adr: 'ADR-024',
    consumers: ['vidoxlabs.dev', 'bloom', 'videsign'],
    summary: 'Zero-hex oklch() Canvas 2D orbital capsule hero background with 6-state agentic modulation, pointer repulsion wake, radial clarity scrim, and deterministic reduced-motion fallback.',
  },
  {
    id: 'memory-field',
    file: 'preview/memory-field.html',
    category: 'graphic-maps',
    adr: 'ADR-018',
    consumers: ['vidoxlabs.dev', 'bloom'],
    summary: 'Deterministic memory constellation graphic map using shape by memory class, radius by recall mass, and CR/RR/LR/TR link codes.',
  },
  {
    id: 'memory-graph-explorer',
    file: 'preview/memory-graph-explorer.html',
    category: 'graphic-maps',
    adr: 'ADR-018',
    consumers: ['videsign', 'bloom'],
    summary: 'Spatial workspace with scene search, one-hop focus, layout and minimap controls, and a solid responsive legend. The browser specimen uses a local sample dataset.',
  },
  {
    id: 'memory-pipeline',
    file: 'preview/memory-pipeline.html',
    category: 'graphic-maps',
    adr: 'ADR-018',
    consumers: ['vidoxlabs.dev'],
    summary: 'Architecture pipeline graphic map from Sources through Authority stores and Projections to Recall lanes and deletion epoch.',
  },
  {
    id: 'evidence-lens',
    file: 'preview/evidence-lens.html',
    category: 'graphic-maps',
    adr: 'ADR-006',
    consumers: ['vidoxlabs.dev'],
    summary: 'Crystal-glass evidence lens pairing focused map claims with numbered records and a dashed Not established disclosure.',
  },
  {
    id: 'coverage-grid',
    file: 'preview/coverage-grid.html',
    category: 'graphic-maps',
    adr: 'ADR-013',
    consumers: ['vidoxlabs.dev'],
    summary: 'Solid matrix mapping query terms against record kinds with filled/hollow markers and screen-reader text labels.',
  },
  {
    id: 'family-stack-diagram',
    file: 'preview/family-stack-diagram.html',
    category: 'graphic-maps',
    adr: 'ADR-024',
    consumers: ['docs', 'videsign', 'vidoxlabs.dev', 'seed', 'capillary', 'myosotis', 'aestivation', 'drosera', 'bloom', 'trellis'],
    summary: 'Interactive schematic architecture map of the nine-repo Vidoxlabs family across Composer, independent Peers, Foundation contracts, and Aside siblings with live role inspection.',
  },
  {
    id: 'persona-deliberation-stepper',
    file: 'preview/persona-deliberation-stepper.html',
    category: 'persona-canon',
    adr: 'ADR-024',
    consumers: ['vidoxlabs.dev', 'bloom'],
    summary: 'Six-stage request deliberation walkthrough across Violet, Wisteria, Xylia, Yarrow, Zinnia, and the owner ratification gate.',
  },
  {
    id: 'persona-identity-badge',
    file: 'preview/persona-identity-badge.html',
    category: 'persona-canon',
    adr: 'ADR-011',
    consumers: ['vidoxlabs.dev', 'bloom'],
    summary: 'Deterministic 24x24 inline SVG micro-badges for all five sovereign seats on dark and mono light tiles (always rendered as a set of five).',
  },
  {
    id: 'persona-dialects',
    file: 'preview/persona-dialects.html',
    category: 'persona-canon',
    adr: 'ADR-015',
    consumers: ['vidoxlabs.dev', 'bloom'],
    summary: 'One surface skeleton expressed across all five persona dialects varying tempo, density, label style, motif, and DOM lead order.',
  },
  {
    id: 'five-bar-rule',
    file: 'preview/five-bar-rule.html',
    category: 'persona-canon',
    adr: 'ADR-013',
    consumers: ['vidoxlabs.dev', 'videsign'],
    summary: 'Canon-order five-segment signature bar (Violet, Wisteria, Xylia, Yarrow, Zinnia) with hard edges and no blended gradient.',
  },
  {
    id: 'persona-switcher',
    file: 'preview/persona-switcher.html',
    category: 'persona-canon',
    adr: 'ADR-006',
    consumers: ['vidoxlabs.dev', 'bloom'],
    summary: 'Crystal-glass shell-and-core five-seat tablist with roving focus, 44px tabs, and locked persona accent dots.',
  },
  {
    id: 'instrument',
    file: 'preview/instrument.html',
    category: 'harness-contracts',
    adr: 'ADR-017',
    consumers: ['vidoxlabs.dev', 'seed'],
    summary: 'Explorable solid-panel instrument pairing an SVG state readout diagram, consequence-bound controls, and polite hairline receipt.',
  },
  {
    id: 'statement-proof-row',
    file: 'preview/statement-proof-row.html',
    category: 'harness-contracts',
    adr: 'ADR-013',
    consumers: ['vidoxlabs.dev'],
    summary: 'Numbered claim statement paired beside its proof card and observed revision metadata.',
  },
  {
    id: 'credential-activity-ledger',
    file: 'preview/credential-activity-ledger.html',
    category: 'harness-contracts',
    adr: 'ADR-021',
    consumers: ['seed', 'bloom', 'drosera'],
    summary: 'Credential-effect binding ledger with scope, masked reference, rotation and Active / Expired / Revoked state pairs; the secret value never renders.',
  },
  {
    id: 'policy-rule-matrix',
    file: 'preview/policy-rule-matrix.html',
    category: 'harness-contracts',
    adr: 'ADR-021',
    consumers: ['seed', 'bloom', 'drosera'],
    summary: 'Responsive hairline governance table mapping neutral tool patterns and effect classes to Allow, Ask owner, and Deny scope boundaries.',
  },
  {
    id: 'provider-model-selector',
    file: 'preview/provider-model-selector.html',
    category: 'harness-contracts',
    adr: 'ADR-021',
    consumers: ['seed', 'bloom'],
    summary: 'Neutral provider and model routing selector with local and remote slots, tabular context and latency readouts, and an ordered fallback chain ending in a typed hold.',
  },
  {
    id: 'locked-panel',
    file: 'preview/locked-panel.html',
    category: 'harness-contracts',
    adr: 'ADR-016',
    consumers: ['vidoxlabs.dev', 'seed', 'bloom'],
    summary: 'Fail-closed holdback surface keeping controls disabled with explicit unlock conditions and current state until gates clear.',
  },
  {
    id: 'context-packet-inspector',
    file: 'preview/context-packet-inspector.html',
    category: 'harness-contracts',
    adr: 'ADR-021',
    consumers: ['capillary', 'bloom', 'seed', 'videsign'],
    summary: 'Bounded retrieval packet inspector showing untrusted boundary framing, packet budgets, epoch guard refusal mode, and Admitted/Omitted/Unknown tabs with separate relevance and recency.',
  },
  {
    id: 'memory-consent-epoch',
    file: 'preview/memory-consent-epoch.html',
    category: 'harness-contracts',
    adr: 'ADR-021',
    consumers: ['myosotis', 'bloom', 'seed', 'videsign'],
    summary: 'Closed four-class memory inspector with sequence-ordered consent ledger, projection stamp readout, and atomic structural forget to digest-only tombstone and projection rebuild.',
  },
  {
    id: 'assembly-gate-card',
    file: 'preview/assembly-gate-card.html',
    category: 'harness-contracts',
    adr: 'ADR-021',
    consumers: ['aestivation', 'bloom', 'seed', 'videsign'],
    summary: 'Plan gate evaluator with five deterministic baseline rules, append-only verdict ledger marking reviewer non-ratification, and four interactive precedence scenarios.',
  },
  {
    id: 'hook-chain-inspector',
    file: 'preview/hook-chain-inspector.html',
    category: 'harness-contracts',
    adr: 'ADR-021',
    consumers: ['drosera', 'bloom', 'seed', 'videsign'],
    summary: 'Event-filterable pack-ordered fail-closed hooks paired with collapsible CAP-19 skill safety scan hazards and workspace-coding cookbook pack bindings.',
  },
  {
    id: 'trellis-probe-matrix',
    file: 'preview/trellis-probe-matrix.html',
    category: 'harness-contracts',
    adr: 'ADR-021',
    consumers: ['trellis', 'docs', 'vidoxlabs.dev', 'videsign'],
    summary: 'Family-wide four-point probe matrix across seed, capillary, myosotis, aestivation, drosera, and Cross-family with three rollup scenarios proving fail outranks unknown.',
  },
  {
    id: 'schema-validation-repair',
    file: 'preview/schema-validation-repair.html',
    category: 'harness-contracts',
    adr: 'ADR-021',
    consumers: ['seed', 'drosera', 'bloom', 'videsign'],
    summary: 'Typed tool I/O closed schema validator with zero-secret JSON pointer diagnostics, bounded 1-turn repair budget, and Inspect/Apply/Reset controls.',
  },
  {
    id: 'sandbox-scope-policy',
    file: 'preview/sandbox-scope-policy.html',
    category: 'harness-contracts',
    adr: 'ADR-021',
    consumers: ['seed', 'bloom', 'videsign'],
    summary: 'Workspace containment boundary with allowShell: false default switch, closed node/npm/git allowlist, banned flag checks, and interactive 4-probe verdict evaluator.',
  },
  {
    id: 'owner-decision-editor',
    file: 'preview/owner-decision-editor.html',
    category: 'harness-contracts',
    adr: 'ADR-021',
    consumers: ['seed', 'bloom', 'drosera', 'videsign'],
    summary: 'Digest-bound owner decision editor (approve, edit, respond, reject) disabling respond on credential and destructive tiers with JSON editing and rejection capture.',
  },
  {
    id: 'step-graph-checkpoint',
    file: 'preview/step-graph-checkpoint.html',
    category: 'harness-contracts',
    adr: 'ADR-021',
    consumers: ['seed', 'bloom', 'videsign'],
    summary: 'Step-graph durability selector (per-step, on-interrupt, none), checkpoint sequence frontier readout, interrupt trigger, and Resume from checkpoint control.',
  },
];

const COMPONENT_CATALOG = RAW_COMPONENT_CATALOG.map((entry) => ({
  ...entry,
  id: String(entry.id || '').trim().replace(/\s{2,}/g, ' '),
  title: String(entry.title || titleFromId(entry.id)).trim().replace(/\s{2,}/g, ' '),
  category: String(entry.category || '').trim().replace(/\s{2,}/g, ' '),
  subFacet: entry.subFacet || SUB_FACET_BY_ID[entry.id] || entry.category,
  stability: entry.stability || (EXPERIMENTAL_IDS.has(entry.id) ? 'experimental' : 'stable'),
  surfaces: Array.isArray(entry.surfaces) ? [...entry.surfaces] : inferSurfaces(entry),
  kind: entry.id.startsWith('layout-') ? 'reference-composition' : 'object',
}));

/** Ordered page/app archetypes for brief compilation and page scaffolding. */
const STUDIO_ARCHETYPES = {
  'public-site-landing': [
    'site-header-island',
    'mobile-navigation-sheet',
    'hero-billboard',
    'bento-feature-grid',
    'systems-constellation-map',
    'public-repo-card',
    'ecosystem-plane-map',
    'filterable-catalog-grid',
    'site-footer',
  ],
  'repository-showcase': [
    'site-header-island',
    'canvas-atmosphere-backdrop',
    'announcement-ribbon',
    'split-feature-showcase',
    'public-repo-card',
    'comparison-matrix',
    'family-stack-diagram',
    'capability-ledger-panel',
    'trellis-probe-matrix',
    'systems-constellation-map',
    'run-lifecycle-strip',
    'code-and-diff-viewer',
    'api-reference-row',
    'changelog-timeline',
    'tool-registry-row',
    'evidence-exhibit-figure',
    'resource-link-deck',
    'site-footer',
  ],
  'tool-and-skill-catalog': [
    'site-header-island',
    'announcement-ribbon',
    'filterable-catalog-grid',
    'client-install-switcher',
    'copy-command-bar',
    'tool-registry-row',
    'hook-chain-inspector',
    'symbol-outline-token-map',
    'sandbox-scope-policy',
    'combobox-multiselect',
    'tooltip-hover-card',
    'context-menu-popover',
    'faq-disclosure-list',
    'site-footer',
  ],
  'interactive-check-lab': [
    'site-header-island',
    'browser-check-runner',
    'instrument',
    'claim-maturity-badge',
    'policy-rule-matrix',
    'schema-validation-repair',
    'sandbox-scope-policy',
    'trellis-probe-matrix',
    'assembly-gate-card',
    'eval-harness-report',
    'receipt-ledger-row',
    'site-footer',
  ],
  'research-library-article': [
    'site-header-island',
    'article-toc-and-meta',
    'markdown-prose-renderer',
    'editorial-quote-block',
    'editorial-callout-band',
    'claim-maturity-badge',
    'statement-proof-row',
    'evidence-exhibit-figure',
    'receipt-ledger-row',
    'resource-link-deck',
    'site-footer',
  ],
  'docs-portal': [
    'layout-docs-portal',
    'docs-sidebar-nav',
    'docs-quickstart-grid',
    'docs-code-tabs',
    'copy-command-bar',
    'docs-page-actions',
    'markdown-prose-renderer',
    'inline-citation-popover',
    'tooltip-hover-card',
    'article-toc-and-meta',
    'capability-ledger-panel',
    'family-stack-diagram',
    'api-reference-row',
    'command-palette-dialog',
    'keyboard-shortcuts-sheet',
    'system-error-boundary',
    'mobile-navigation-sheet',
  ],
  'persona-companion-showcase': [
    'site-header-island',
    'persona-switcher',
    'persona-companion-stage',
    'persona-deliberation-stepper',
    'conversation-surface',
    'speaker-marker',
    'site-footer',
  ],
  'agent-harness-workstation': [
    'layout-agent-workspace',
    'session-setup-composer',
    'group-conversation',
    'voice-capture-bar',
    'session-checkpoint-card',
    'context-attachment-tray',
    'context-packet-inspector',
    'symbol-outline-token-map',
    'memory-consent-epoch',
    'owner-approval-gate',
    'owner-decision-editor',
    'assembly-gate-card',
    'input-request-card',
    'run-plan-checklist',
    'seat-fanout-orchestrator',
    'research-flow-tracker',
    'step-graph-checkpoint',
    'notification-inbox-panel',
    'hook-chain-inspector',
    'schema-validation-repair',
    'sandbox-scope-policy',
    'tool-call-trace-card',
    'trace-replay-panel',
    'eval-harness-report',
    'shared-desktop-catalog',
    'file-tree-explorer',
    'resizable-split-pane',
    'artifact-lineage-reader',
    'agent-roster-card',
    'avatar-group-presence',
    'team-memory-notes',
    'cross-team-handoff',
    'usage-budget-meter',
    'telemetry-chart-card',
    'reasoning-trace-block',
    'inline-citation-popover',
    'provider-model-selector',
    'model-profile-card',
    'log-stream-viewer',
    'policy-rule-matrix',
    'credential-activity-ledger',
    'context-menu-popover',
    'keyboard-shortcuts-sheet',
  ],
  'settings-workspace': [
    'layout-settings',
    'settings-quick-menu',
    'settings-surface',
    'provider-model-selector',
    'model-profile-card',
    'policy-rule-matrix',
    'credential-activity-ledger',
    'usage-budget-meter',
    'date-range-picker',
    'notification-inbox-panel',
    'keyboard-shortcuts-sheet',
    'destructive-action-guard',
    'system-error-boundary',
  ],
  'workspace-library': [
    'skills-library-surface',
    'agents-library-surface',
    'projects-library-surface',
    'layout-agent-workspace',
    'filterable-catalog-grid',
    'drawer-inspector-sheet',
  ],
  'collaborative-design-studio': [
    'site-header-island',
    'canvas-atmosphere-backdrop',
    'vwxyz-palette-switcher',
    'brief-contract-card',
    'viewport-frame-set',
    'critique-thread-panel',
    'guardrail-receipt-panel',
    'hero-billboard',
    'public-repo-card',
    'site-footer',
  ],
  'ui-primitives-kitchen-sink': [
    'form-controls',
    'button-variants',
    'navigation-primitives',
    'command-palette-dialog',
    'context-menu-popover',
    'keyboard-shortcuts-sheet',
    'avatar-group-presence',
    'file-dropzone-upload',
    'kpi-metric-strip',
    'drawer-inspector-sheet',
    'feedback-and-empty-states',
    'toast-notification-stack',
    'multi-step-stepper',
    'search-and-filter-bar',
    'combobox-multiselect',
    'date-range-picker',
    'tooltip-hover-card',
    'file-tree-explorer',
    'resizable-split-pane',
    'destructive-action-guard',
    'system-error-boundary',
    'disclosure-and-modals',
    'skeleton-row',
    'markdown-prose-renderer',
    'code-and-diff-viewer',
    'copy-command-bar',
    'log-stream-viewer',
    'api-reference-row',
    'changelog-timeline',
    'data-table',
  ],
};

/** Keep / Change / Do not copy reference contract for rebuilding vidoxlabs.dev cleanly. */
const DEFAULT_REFERENCE_CONTRACT = {
  keep: [
    'Nocturne Museum dark canvas (#0A0A0E primary, #12121A secondary, #1C1C24 tertiary) and #27272A hairline separators',
    'Geist + Geist Mono typography in sentence case with tabular-nums figures and balanced headlines (text-balance)',
    'Crystal glass (vi-glass-shell + vi-glass-core) capped at 3 layers per viewport on navigation/overlays only',
    'Minimum 44px (2.75rem) interactive targets, 4.5:1 text contrast floor, and 3:1 non-text graph-line floor',
    'Full VWXYZ accent palette tokens (--vi-accent-*) across dark, light, and high-contrast themes via data-palette',
    'Status indicators always paired with visible text labels; five VWXYZ signature colours rendered together only',
    'WCAG 2.2.2 visible Pause background motion control in footer, reduced-motion stillness, and smooth token transitions',
    'Keyboard focus visibility (focus-within/focus-visible violet borders), min-h-dvh viewport stability, and skip-to-content navigation',
  ],
  change: [
    'Replace legacy static Astro pages and retired internal infrastructure references with dynamic modular components',
    'Use calm zero-dot atmosphere backdrops and borderless stepped tonal elevation (canvas/shell/card/elevated) instead of dot grids and stacked static card borders',
    'Center site navigation and architecture copy on the nine published family repositories (seed, capillary, myosotis, aestivation, drosera, bloom, trellis, docs, videsign)',
    'Use the four generalized planes (Surfaces, Harness, Providers, Authority stores) and explicit claim maturity badges',
    'Hold navigation at six top-level links plus Chat trigger until the storefront is launched',
    'Apply Tufte data-ink clarity, Miller cognitive chunking (<= 7 items per group), non-wrapping CTAs (whitespace-nowrap), and bottom-aligned grid actions',
  ],
  doNotCopy: [
    'Retired internal container names, hostnames, private endpoints, or internal-only lexicon',
    'Dot-matrix radial/repeating backgrounds, unaligned card CTA rows, or cramped mobile controls (< 44px)',
    'Arbitrary Tailwind brackets (w-[...]), raw weight utilities (font-semibold/bold), uppercase transforms, or 32px radii',
    'Colour-only status dots, Xylia crimson text, persona accents on non-persona agents, or shadow-sm dropshadows',
    'Unbacked claims or prohibited authority copy inside chrome (including overclaiming labels)',
    'Em-dashes or en-dashes in UI copy, AI copywriting cliches, h-screen (100vh), bare outline-none focus removal, or nested box-in-box clutter',
  ],
};

/**
 * Proactive Design Craft, Visual Hierarchy, and Anti-Slop Protocol (ADR-025).
 * Harmonizes visual-hierarchy-scaffolding, design-taste-frontend, redesign-existing-projects,
 * high-end-visual-design, gpt-taste, image-to-code, and full-output-enforcement under Nocturne ADRs.
 */
const ARCHETYPE_DIALS = {
  'public-site-landing': { variance: 7, motion: 5, visualDensity: 3 },
  'repository-showcase': { variance: 6, motion: 4, visualDensity: 4 },
  'tool-and-skill-catalog': { variance: 5, motion: 3, visualDensity: 5 },
  'interactive-check-lab': { variance: 4, motion: 4, visualDensity: 5 },
  'research-library-article': { variance: 5, motion: 3, visualDensity: 3 },
  'docs-portal': { variance: 5, motion: 3, visualDensity: 5 },
  'persona-companion-showcase': { variance: 7, motion: 6, visualDensity: 3 },
  'agent-harness-workstation': { variance: 3, motion: 3, visualDensity: 7 },
  'settings-workspace': { variance: 4, motion: 3, visualDensity: 6 },
  'workspace-library': { variance: 5, motion: 3, visualDensity: 6 },
  'collaborative-design-studio': { variance: 5, motion: 4, visualDensity: 5 },
  'ui-primitives-kitchen-sink': { variance: 4, motion: 3, visualDensity: 5 },
};

const DENSITY_TO_SCALE = {
  spacious: 3,
  balanced: 5,
  compact: 7,
};

const PROACTIVE_DESIGN_PROTOCOL = {
  adr: 'ADR-025',
  status: 'Proposed',
  workflow: [
    'Declare a one-line Design Read (surface kind, audience, Nocturne archetype, and dials) before authoring code.',
    'Audit existing components via component_catalog first (Scan -> Diagnose -> Fix) so agents extend rather than duplicate.',
    'Enforce visual hierarchy: F-pattern top-left focal status/actions, Miller <= 7 entities per section/group, Tufte data-ink restraint (avoid nested box-in-box clutter), and Gestalt container proximity.',
    'Complete every interactive state cycle: default, hover (token transition), active tactile response, visible keyboard focus, loading (static skeleton-row), empty, and inline error.',
    'Deliver unabridged, runnable output with zero placeholder stubs (no // ..., TODO, or abbreviated middle sections) and pass all pre-flight checks.',
  ],
  hierarchyRules: {
    maxEntitiesPerGroup: 7,
    eyebrowCapRule: 'At most 1 micro-label eyebrow per 3 page sections; never numbered eyebrows (01 / INDEX, Stage 1).',
    heroLineCap: 2,
    heroSubcopyMaxWords: 20,
    maxMiddleDotsPerLine: 1,
    proseMaxMeasure: '65ch (max-w-prose)',
    bentoGridRule: 'Exact N-item cell count with grid-flow-dense and zero empty void cells.',
  },
  antiSlopBans: [
    'Zero em-dashes or en-dashes in visible UI text',
    'Zero AI copywriting cliches (Elevate, Seamless, Unleash, Next-Gen, Game-changer, Delve, Tapestry, Supercharge, Revolutionize, Effortlessly, Cutting-edge, Synergy, Holistic, John Doe, Jane Smith, Acme Corp, Lorem Ipsum)',
    'Zero bare outline-none without an explicit focus-within or focus-visible indicator',
    'Zero raw h-screen or min-h-screen (use min-h-dvh / h-dvh for mobile viewport stability)',
    'Zero external placeholder image services (via.placeholder.com, picsum.photos, placehold.co, placekitten.com, unsplash); use local solid-color placeholder divs',
    'Zero wrapping single-action CTA buttons on desktop (use whitespace-nowrap and concise 1-3 word labels)',
    'Zero duplicate CTA intents on the same view, zero bordered pill-soup inside <td>, zero >= 3 middle-dot chains in one text node, and zero >= 4 nested rounded border stacks',
  ],
  preFlightChecklist: [
    'One-line Design Read and explicit variance / motion / visualDensity dials declared',
    'Zero em-dashes or en-dashes and zero AI copywriting cliches in visible text',
    'Every interactive control meets 44px floor, has smooth token transition, non-wrapping CTA label, and visible keyboard focus',
    'Headlines use text-balance (hero <= 2 lines, subcopy <= 20 words) and body prose constrains width',
    'Page shells use min-h-dvh + overflow-x-hidden, include a skip-to-content link, and collapse cleanly below 768px',
    'Sections stay <= 7 functional entities (sub-grouped above 7) with bottom-aligned card-grid actions and zero empty bento voids',
    'All loading, empty, and inline error states present; zero placeholder stubs or truncated code',
    'Tokens regenerated and all lint, test, canon, and public-safety gates verified with exit 0',
  ],
};

function inferDials(archetype, density, overrides = {}) {
  const base = ARCHETYPE_DIALS[archetype] || { variance: 5, motion: 4, visualDensity: 5 };
  const visualDensity = DENSITY_TO_SCALE[density] || base.visualDensity;
  const variance = overrides.variance !== undefined ? Number(overrides.variance) : base.variance;
  const motion = overrides.motion !== undefined ? Number(overrides.motion) : base.motion;
  for (const [label, value] of [['variance', variance], ['motion', motion]]) {
    if (!Number.isInteger(value) || value < 1 || value > 10) {
      throw new DesignStudioError('INVALID_DIAL', `Invalid ${label} dial "${overrides[label]}". Expected integer 1 to 10.`);
    }
  }
  return { variance, motion, visualDensity };
}

class DesignStudioError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'DesignStudioError';
    this.code = code;
  }
}

const VALID_THEMES = new Set(['dark', 'light', 'high-contrast']);
const VALID_PALETTES = new Set(['violet', 'wisteria', 'xylia', 'yarrow', 'zinnia']);
const VALID_DENSITIES = new Set(['compact', 'balanced', 'spacious']);
const VALID_FRAMEWORKS = new Set(['html', 'react', 'nextjs', 'svelte', 'astro', 'vanilla']);
const VALID_VIEWPORTS = new Set(['1440px', '1024px', '390px']);

function mergeContractList(base, extra) {
  if (!Array.isArray(extra) || extra.length === 0) return [...base];
  const merged = [...base];
  for (const item of extra) {
    const clean = String(item || '').trim();
    if (clean && !merged.includes(clean)) merged.push(clean);
  }
  return merged;
}

function resolveCatalogMap(catalog = COMPONENT_CATALOG) {
  return new Map(catalog.map((entry) => [entry.id, entry]));
}

function resolveSlots(options, catalog = COMPONENT_CATALOG) {
  const map = resolveCatalogMap(catalog);
  const archetype = options && options.archetype ? String(options.archetype).trim() : 'public-site-landing';
  if (options && Array.isArray(options.components) && options.components.length > 0) {
    const slots = [];
    for (const rawId of options.components) {
      const id = String(rawId || '').trim().replace(/^file:\/\//, '').replace(/^preview\//, '').replace(/\.html$/, '');
      const entry = map.get(id);
      if (!entry) {
        throw new DesignStudioError('UNKNOWN_COMPONENT', `Unknown component id "${rawId}". Available: ${catalog.map((c) => c.id).join(', ')}`);
      }
      slots.push(entry);
    }
    return { archetype: Object.prototype.hasOwnProperty.call(STUDIO_ARCHETYPES, archetype) ? archetype : 'custom', slots };
  }
  if (!Object.prototype.hasOwnProperty.call(STUDIO_ARCHETYPES, archetype)) {
    throw new DesignStudioError('UNKNOWN_ARCHETYPE', `Unknown archetype "${archetype}". Available: ${Object.keys(STUDIO_ARCHETYPES).join(', ')}`);
  }
  return {
    archetype,
    slots: STUDIO_ARCHETYPES[archetype].map((id) => map.get(id)).filter(Boolean),
  };
}

function stylesheetsForSlots(slotHtmlList, theme, palette) {
  const combined = slotHtmlList.join('\n');
  const sheets = ['dist/tokens.css', 'dist/catalog.css'];
  if (theme === 'light' || theme === 'high-contrast' || (palette && palette !== 'violet')) {
    sheets.push('dist/themes.css');
  }
  if (/vi-glass/.test(combined)) sheets.push('dist/glass.css');
  if (/stage__/.test(combined) || /class="stage/.test(combined)) sheets.push('dist/stage.css');
  if (/vi-mf/.test(combined)) sheets.push('dist/memory-field.css');
  if (/\bvi-graph-explorer\b/.test(combined)) sheets.push('dist/memory-graph-explorer.css');
  if (/vi-agent/.test(combined)) sheets.push('dist/dialects.css');
  if (/vi-orbital/.test(combined)) sheets.push('dist/vi-orbital-hero.css');
  if (/vi-docs-/.test(combined)) sheets.push('dist/docs-portal.css');
  if (/\bvi-chat-(?:stage|dock|preview)\b/.test(combined)) sheets.push('dist/chat.css');
  if (/vi-settings-/.test(combined)) sheets.push('dist/settings-surface.css');
  if (/\b(?:vi-plugins-stage|data-plugin-(?:embed|launch))\b/.test(combined)) sheets.push('dist/plugins.css');
  if (/vi-library-|vi-project-/.test(combined)) sheets.push('dist/library-surface.css');
  if (/vi-(?:specimen-cq|stage-flush|heading-fluid|heading-display|viewport-|brief-|data-table|bento-|kpi-grid|hero-|ledger|inline-status|tactile-btn)/.test(combined)) sheets.push('dist/specimen-layouts.css');
  if (/vi-(?:core-|chart-|combo-|cal-|date-|tip-|tree-|split-|trace-|cite-|danger-|err-)/.test(combined)) sheets.push('dist/core-components.css');
  if (/vi-ext-/.test(combined)) sheets.push('dist/extended-primitives.css');
  if (/vi-ws-/.test(combined)) sheets.push('dist/workspace-components.css');
  if (/vi-fc-/.test(combined)) sheets.push('dist/family-contracts.css');
  if (/vi-fs-/.test(combined)) sheets.push('dist/family-surfaces.css');
  if (/vi-hr-/.test(combined)) sheets.push('dist/harness-runtime.css');
  if (/vi-bw-/.test(combined)) sheets.push('dist/bloom-workflows.css');
  if (/vi-sb-/.test(combined)) sheets.push('dist/site-blocks.css');
  return sheets;
}

function frameworkIntegrationNotes(framework, theme, palette) {
  const activePalette = palette || 'violet';
  const themeNote = theme === 'dark'
    ? 'Keep Nocturne dark polarity as default (data-theme="dark") on <html>.'
    : `Set data-theme="${theme}" on <html> and import dist/themes.css alongside dist/tokens.css.`;
  const paletteNote = activePalette === 'violet'
    ? 'Default VWXYZ accent palette is data-palette="violet"; switch data-palette across violet, wisteria, xylia, yarrow, and zinnia with dist/themes.css (or site-blocks.css) to remap --vi-accent-* semantics.'
    : `Set data-palette="${activePalette}" on <html> and import dist/themes.css so all semantic accent vars (--vi-accent-*) remap across the surface.`;
  const notes = [
    'Resolve @vidoxlabs/videsign via pinned git SHA or workspace dependency; sync dist/tokens.json, dist/tokens.ts, and dist/standard.json with a project sync script.',
    'Replace {ASSET_BASE} at build or runtime with the public asset CDN base (never commit internal endpoints).',
    themeNote,
    paletteNote,
    'Prefer borderless stepped tonal elevation (canvas -> shell -> card -> elevated) and calm zero-dot backdrops (horizon/veil/tonal/scrim) over stacked static borders.',
  ];
  if (framework === 'react' || framework === 'nextjs') {
    notes.push('Import typed tokens from dist/tokens.ts (`tokens`, `cssVar`, `token()`) and spread dist/tailwind.config.js into tailwind.config.');
    notes.push('Convert flat HTML fragments per slot into typed TSX view components without introducing runtime CSS-in-JS or arbitrary Tailwind values.');
  } else if (framework === 'svelte') {
    notes.push('Import dist/tokens.css and dist/glass.css in the root +layout.svelte and split each `<!-- slot: <id> -->` block into a Svelte component.');
  } else if (framework === 'astro') {
    notes.push('Wrap slots in semantic `.astro` partials and load client interactivity via external CSP-safe module scripts (no inline <script> or style=).');
  } else {
    notes.push('Serve dist/tokens.css, dist/glass.css, and dist/tailwind.config.js outputs directly from static or edge worker routes with strict CSP.');
  }
  return notes;
}

/**
 * Compile a structured OpenDesign-inspired Design Brief + Keep/Change/Do not copy Reference Contract.
 */
function buildDesignBrief(options = {}, catalog = COMPONENT_CATALOG) {
  const theme = options.theme ? String(options.theme).trim() : 'dark';
  if (!VALID_THEMES.has(theme)) {
    throw new DesignStudioError('INVALID_THEME', `Invalid theme "${theme}". Expected dark, light, or high-contrast.`);
  }
  const palette = options.palette ? String(options.palette).trim() : 'violet';
  if (!VALID_PALETTES.has(palette)) {
    throw new DesignStudioError('INVALID_PALETTE', `Invalid palette "${palette}". Expected one of ${[...VALID_PALETTES].join(', ')}.`);
  }
  const density = options.density ? String(options.density).trim() : 'balanced';
  if (!VALID_DENSITIES.has(density)) {
    throw new DesignStudioError('INVALID_DENSITY', `Invalid density "${density}". Expected compact, balanced, or spacious.`);
  }
  const viewport = options.viewport ? String(options.viewport).trim() : '1440px';
  if (!VALID_VIEWPORTS.has(viewport)) {
    throw new DesignStudioError('INVALID_VIEWPORT', `Invalid viewport "${viewport}". Expected 1440px, 1024px, or 390px.`);
  }
  const framework = options.framework ? String(options.framework).trim() : 'react';
  if (!VALID_FRAMEWORKS.has(framework)) {
    throw new DesignStudioError('INVALID_FRAMEWORK', `Invalid framework "${framework}". Expected one of ${[...VALID_FRAMEWORKS].join(', ')}.`);
  }

  const resolved = resolveSlots(options, catalog);
  const dials = inferDials(resolved.archetype, density, options);
  const title = options.title ? String(options.title).trim() : `Vidoxlabs - ${resolved.archetype}`;
  const audience = options.audience ? String(options.audience).trim() : 'Developers, maintainers, and agent-system reviewers';
  const designRead = `Reading this as: ${resolved.archetype} for ${audience}, on Nocturne ${theme} (${palette} palette, ${density} density; variance ${dials.variance}/10, motion ${dials.motion}/10, visualDensity ${dials.visualDensity}/10) targeting ${framework} at ${viewport}.`;

  return {
    schemaVersion: 'videsign.design-brief/v1',
    adr: 'ADR-023',
    title,
    designRead,
    archetype: resolved.archetype,
    theme,
    palette,
    density,
    dials,
    viewport,
    framework,
    audience,
    tokensSource: 'DESIGN.md',
    standardSource: 'dist/standard.json',
    platformOutputs: {
      tokensCss: 'dist/tokens.css',
      themesCss: 'dist/themes.css',
      glassCss: 'dist/glass.css',
      siteBlocksCss: 'dist/site-blocks.css',
      chatCss: 'dist/chat.css',
      pluginsCss: 'dist/plugins.css',
      memoryGraphCss: 'dist/memory-graph-explorer.css',
      tailwindConfig: 'dist/tailwind.config.js',
      typescript: 'dist/tokens.ts',
      manifest: 'dist/components.manifest.json',
    },
    guardrails: {
      maxGlassLayersPerViewport: 3,
      minTouchTarget: '2.75rem (44px)',
      textContrastFloor: 4.5,
      nonTextContrastFloor: 3.0,
      navMaxLinksBeforeStorefront: 6,
      maxEntitiesPerGroup: PROACTIVE_DESIGN_PROTOCOL.hierarchyRules.maxEntitiesPerGroup,
      sentenceCaseOnly: true,
      banArbitraryTailwindValues: true,
      banEmDash: true,
      banRawViewportHeight: true,
      banPlaceholderImageServices: true,
      requireVisibleFocus: true,
      banDotGridBackgrounds: true,
    },
    preFlightChecklist: [...PROACTIVE_DESIGN_PROTOCOL.preFlightChecklist],
    referenceContract: {
      keep: mergeContractList(DEFAULT_REFERENCE_CONTRACT.keep, options.keep),
      change: mergeContractList(DEFAULT_REFERENCE_CONTRACT.change, options.change),
      doNotCopy: mergeContractList(DEFAULT_REFERENCE_CONTRACT.doNotCopy, options.doNotCopy),
    },
    slots: resolved.slots.map((entry, index) => ({
      slot: index + 1,
      id: entry.id,
      kind: entry.kind,
      file: entry.file,
      uri: `file://${entry.file}`,
      category: entry.category,
      adr: entry.adr,
      consumers: entry.consumers,
      summary: entry.summary,
    })),
    integrationNotes: frameworkIntegrationNotes(framework, theme, palette),
  };
}

/**
 * Assemble an ordered set of verified Nocturne fragments into a multi-slot HTML scaffold.
 */
function scaffoldPage(options = {}, rootDir = DEFAULT_ROOT, catalog = COMPONENT_CATALOG) {
  const brief = buildDesignBrief(options, catalog);
  const wrapDocument = options.wrapDocument !== false;
  const slotHtmlList = [];
  const slotSections = [];

  for (const slot of brief.slots) {
    const absPath = path.join(rootDir, slot.file);
    if (!fs.existsSync(absPath)) {
      throw new DesignStudioError('MISSING_FRAGMENT', `Fragment file "${slot.file}" does not exist on disk.`);
    }
    const rawHtml = fs.readFileSync(absPath, 'utf-8').trim();
    slotHtmlList.push(rawHtml);
    slotSections.push(`<!-- slot:${slot.slot}:${slot.id} (${slot.adr}) -->\n${rawHtml}\n<!-- /slot:${slot.id} -->`);
  }

  const stylesheets = stylesheetsForSlots(slotHtmlList, brief.theme, brief.palette);
  const usesMemoryGraph = stylesheets.includes('dist/memory-graph-explorer.css');
  const bodyContent = slotSections.join('\n\n');
  const html = wrapDocument
    ? [
        '<!DOCTYPE html>',
        `<html lang="en" data-theme="${brief.theme}" data-palette="${brief.palette}">`,
        '<head>',
        '  <meta charset="UTF-8" />',
        '  <meta name="viewport" content="width=device-width, initial-scale=1.0" />',
        `  <title>${escapeHtml(brief.title)}</title>`,
        ...stylesheets.map((href) => `  <link rel="stylesheet" href="${href}" />`),
        ...(usesMemoryGraph ? ['  <script src="dist/memory-graph-explorer.js" defer></script>'] : []),
        '</head>',
        '<body class="min-h-dvh overflow-x-hidden bg-surface-background-primary-base text-text-content-primary-base font-typography-family-sans-base">',
        bodyContent,
        '</body>',
        '</html>',
        '',
      ].join('\n')
    : bodyContent;

  return {
    schemaVersion: 'videsign.page-scaffold/v1',
    adr: 'ADR-023',
    title: brief.title,
    designRead: brief.designRead,
    archetype: brief.archetype,
    theme: brief.theme,
    palette: brief.palette,
    density: brief.density,
    dials: brief.dials,
    framework: brief.framework,
    stylesheets,
    platformTokens: brief.platformOutputs,
    referenceContract: brief.referenceContract,
    preFlightChecklist: brief.preFlightChecklist,
    slots: brief.slots,
    integrationNotes: usesMemoryGraph
      ? [...brief.integrationNotes, 'Load dist/memory-graph-explorer.js for the sample. Serve dist/memory-graph-explorer.json beside it.']
      : brief.integrationNotes,
    html,
  };
}

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const JS_SUITE_HOOKS = [
  { test: /vi-docs-/, js: 'dist/docs-portal.js', initHook: 'ViDocsPortal.initDocsPortal(root) -> { destroy() }' },
  { test: /vi-settings-/, js: 'dist/settings-surface.js', initHook: 'ViSettingsSurface.initSettingsSurface(root) -> { destroy() }' },
  { test: /vi-library-|vi-project-/, js: 'dist/library-surface.js', initHook: 'ViLibrarySurface.initLibrarySurface(root) -> { destroy() }' },
  { test: /vi-(?:core-|chart-|combo-|cal-|date-|tip-|tree-|split-|trace-|cite-|danger-|err-)/, js: 'dist/core-components.js', initHook: 'ViCoreComponents.initCoreComponents(root) -> { destroy() }' },
  { test: /vi-ext-/, js: 'dist/extended-primitives.js', initHook: 'ViExtendedPrimitives.initExtendedPrimitives(root) -> { destroy() }' },
  { test: /vi-ws-/, js: 'dist/workspace-components.js', initHook: 'ViWorkspaceComponents.initWorkspaceComponents(root) -> { destroy() }' },
  { test: /vi-fc-/, js: 'dist/family-contracts.js', initHook: 'ViFamilyContracts.initFamilyContracts(root) -> { destroy() }' },
  { test: /vi-fs-/, js: 'dist/family-surfaces.js', initHook: 'ViFamilySurfaces.initFamilySurfaces(root) -> { destroy() }' },
  { test: /vi-hr-/, js: 'dist/harness-runtime.js', initHook: 'ViHarnessRuntime.initHarnessRuntime(root) -> { destroy() }' },
  { test: /vi-bw-/, js: 'dist/bloom-workflows.js', initHook: 'ViBloomWorkflows.initBloomWorkflows(root) -> { destroy() }' },
  { test: /vi-sb-/, js: 'dist/site-blocks.js', initHook: 'ViSiteBlocks.initSiteBlocks(root) -> { destroy() }' },
  { test: /<vi-orbital-field\b/, js: 'dist/vi-orbital-field.js', initHook: 'customElements.define("vi-orbital-field", ViOrbitalField) (disconnectedCallback cleanup)' },
  { test: /\bdata-graph-explorer\b/, js: 'dist/memory-graph-explorer.js', initHook: 'Auto-initializes on [data-graph-explorer] with sibling dist/memory-graph-explorer.json' },
  { test: /\bvi-chat-(?:stage|dock|preview)\b/, js: 'preview/chat-preview.js', initHook: 'ViChatPreview.initChatPreview(root) -> { destroy() } (fixture controller; bind state in product)' },
  { test: /\b(?:vi-plugins-stage|data-plugin-(?:embed|launch))\b/, js: 'preview/plugins-preview.js', initHook: 'ViPluginsPreview.initPluginsPreview(root) -> { destroy() } (fixture controller; bind state in product)' },
];

const TOKEN_PREFIX_MAP = [
  ['bg-surface-', '--vi-colors-surface-'],
  ['text-text-', '--vi-colors-text-'],
  ['border-border-', '--vi-colors-border-'],
  ['border-surface-', '--vi-colors-surface-'],
  ['bg-persona-', '--vi-colors-persona-'],
  ['text-persona-', '--vi-colors-persona-'],
  ['bg-status-', '--vi-colors-status-'],
  ['text-status-', '--vi-colors-status-'],
  ['font-typography-', '--vi-typography-typography-'],
  ['text-typography-', '--vi-typography-typography-'],
  ['tracking-typography-', '--vi-typography-typography-'],
  ['leading-typography-', '--vi-typography-typography-'],
  ['rounded-layout-', '--vi-spacing-layout-'],
  ['p-layout-', '--vi-spacing-layout-'],
  ['px-layout-', '--vi-spacing-layout-'],
  ['py-layout-', '--vi-spacing-layout-'],
  ['gap-gap-', '--vi-space-gap-'],
  ['h-action-', '--vi-size-action-'],
  ['w-action-', '--vi-size-action-'],
  ['w-layout-', '--vi-size-layout-'],
  ['h-indicator-', '--vi-size-indicator-'],
  ['w-indicator-', '--vi-size-indicator-'],
  ['duration-transition-', '--vi-transition-transition-'],
  ['ease-transition-', '--vi-transition-transition-'],
];

const JSX_ATTR_RULES = [
  ['class', 'className'],
  ['for', 'htmlFor'],
  ['tabindex', 'tabIndex'],
  ['readonly', 'readOnly'],
  ['colspan', 'colSpan'],
  ['rowspan', 'rowSpan'],
  ['maxlength', 'maxLength'],
  ['autocomplete', 'autoComplete'],
  ['stroke-width', 'strokeWidth'],
  ['stroke-linecap', 'strokeLinecap'],
  ['stroke-linejoin', 'strokeLinejoin'],
  ['stroke-dasharray', 'strokeDasharray'],
  ['fill-opacity', 'fillOpacity'],
  ['fill-rule', 'fillRule'],
  ['clip-rule', 'clipRule'],
  ['viewbox', 'viewBox'],
];

function extractTokensUsed(html) {
  const src = String(html || '');
  const found = new Set();
  for (const m of src.matchAll(/--vi-[a-z0-9-]+/gi)) {
    found.add(m[0]);
  }
  let usesTailwind = false;
  for (const m of src.matchAll(/\bclass\s*=\s*"([^"]*)"/gi)) {
    for (const rawCls of m[1].split(/\s+/).filter(Boolean)) {
      const base = rawCls.includes(':') ? rawCls.slice(rawCls.lastIndexOf(':') + 1) : rawCls;
      for (const [prefix, varPrefix] of TOKEN_PREFIX_MAP) {
        if (base.startsWith(prefix)) {
          found.add(`${varPrefix}${base.slice(prefix.length)}`);
          usesTailwind = true;
          break;
        }
      }
      if (base.startsWith('vi-glass')) {
        found.add('--vi-effects-glass-crystal-surface-base');
        found.add('--vi-effects-glass-crystal-rim-base');
        found.add('--vi-effects-glass-crystal-core-base');
      }
    }
  }
  if (/vi-sb-/.test(src)) {
    found.add('--vi-surface-canvas');
    found.add('--vi-surface-shell');
    found.add('--vi-surface-card');
    found.add('--vi-surface-elevated');
    found.add('--vi-ink-primary');
    found.add('--vi-ink-secondary');
    found.add('--vi-ink-muted');
    found.add('--vi-accent-focus');
    found.add('--vi-accent-solid');
    found.add('--vi-accent-on-solid');
    if (/data-backdrop-kind="(?:horizon|veil)"/.test(src)) {
      found.add('--vi-wash-horizon');
      found.add('--vi-wash-veil');
    }
  }
  return { tokensUsed: [...found].sort(), usesTailwind };
}

function analyzeComponentDependencies(html) {
  const src = String(html || '');
  const css = new Set(['dist/tokens.css', 'dist/themes.css']);
  const js = [];
  const initHooks = [];

  for (const sheet of stylesheetsForSlots([src], 'dark', 'violet')) {
    if (sheet === 'dist/catalog.css') continue;
    css.add(sheet);
  }
  for (const rule of JS_SUITE_HOOKS) {
    if (rule.test.test(src)) {
      js.push(rule.js);
      initHooks.push(rule.initHook);
    }
  }
  const { tokensUsed, usesTailwind } = extractTokensUsed(src);
  if (usesTailwind) css.add('dist/tailwind.config.js');
  return {
    css: [...css],
    js: [...new Set(js)],
    initHook: initHooks.length ? initHooks.join('; ') : null,
    tokensUsed,
    usesTailwind,
  };
}

function analyzeComponentSlotsAndStates(html) {
  const bare = String(html || '').replace(/<!--[\s\S]*?-->/g, '');
  const rootMatch = bare.match(/<([a-z][a-z0-9-]*)\b/i);
  const rootTag = rootMatch ? rootMatch[1].toLowerCase() : 'div';
  const landmarks = new Set();
  for (const m of bare.matchAll(/<(header|nav|main|aside|footer|section|article|dialog|form|table)\b/gi)) {
    landmarks.add(m[1].toLowerCase());
  }
  for (const m of bare.matchAll(/\brole="([^"]+)"/gi)) {
    landmarks.add(`role=${m[1]}`);
  }
  const dataHooks = new Set();
  for (const m of bare.matchAll(/\b(data-(?:vi-[a-z0-9-]+|[a-z0-9-]+))/gi)) {
    const attr = m[1].toLowerCase();
    if (attr !== 'data-theme' && attr !== 'data-palette' && attr !== 'data-motion' && attr !== 'data-glass') {
      dataHooks.add(attr);
    }
  }
  const ariaStates = new Set();
  for (const m of bare.matchAll(/\b(aria-(?:pressed|selected|checked|expanded|current|live|modal|disabled|invalid|hidden))\b/gi)) {
    ariaStates.add(m[1].toLowerCase());
  }
  return {
    slots: {
      rootTag,
      landmarks: [...landmarks].sort(),
      dataHooks: [...dataHooks].sort().slice(0, 16),
    },
    states: {
      dataAttributes: ['data-palette', 'data-motion', 'data-theme'],
      ariaStates: [...ariaStates].sort(),
      responsiveConstraints: ['320px', '768px', '1024px'],
    },
  };
}

function computeReactJsxDeltas(html) {
  return adapterComputeReactJsxDeltas(html);
}

function transformHtmlToTarget(html, target, deps, entry, options = {}) {
  const raw = String(html || '').trim();
  const mode = target === 'astro' || target === 'react' ? target : 'html';
  return formatTargetComponent({
    entry: entry || { id: 'component', adr: 'ADR-029' },
    rawHtml: raw,
    deps: deps || { css: ['dist/tokens.css', 'dist/themes.css'], js: [] },
    slots: options.slots || {},
    states: options.states || {},
    target: mode,
    withProvenance: options.withProvenance !== false,
    manifestVersion: options.manifestVersion || 'videsign.components-manifest/v2',
  });
}

function buildPullDescriptor(entry, html, deps) {
  const jsxDeltas = computeReactJsxDeltas(html);
  const cssDeps = deps.css.filter((d) => d.endsWith('.css'));
  return {
    mcpUri: `file://${entry.file}`,
    fragmentPath: entry.file,
    cssDeps,
    jsDeps: deps.js,
    initHook: deps.initHook,
    tokensUsed: deps.tokensUsed,
    targetHints: {
      html: {
        imports: cssDeps.map((d) => `@vidoxlabs/videsign/${d}`),
        scripts: deps.js.map((d) => `@vidoxlabs/videsign/${d}`),
        rootAttributes: ['data-theme', 'data-palette', 'data-motion'],
      },
      astro: {
        frontmatterImports: cssDeps.map((d) => `import '@vidoxlabs/videsign/${d}';`),
        clientScripts: deps.js.map((d) => `import '@vidoxlabs/videsign/${d}';`),
        note: 'Use external module scripts; avoid inline script logic and inline style=.',
      },
      react: {
        imports: cssDeps.map((d) => `import '@vidoxlabs/videsign/${d}';`),
        jsxDeltas,
        lifecycleHook: deps.initHook ? `Initialize in useEffect and call destroy() on unmount: ${deps.initHook}` : 'Pure markup; no imperative lifecycle hook required.',
      },
    },
  };
}

function resolveTokenValues(tokensUsed, tokens = {}) {
  const flat = {};
  for (const [category, entries] of Object.entries(tokens || {})) {
    for (const [key, value] of Object.entries(entries || {})) {
      flat[`--vi-${category}-${key}`] = value;
    }
  }
  const c = (tokens && tokens.colors) || {};
  const fx = (tokens && tokens.effects) || {};
  const semanticDefaults = {
    '--vi-surface-canvas': c['surface-tonal-recessed-base'] || 'oklch(0.125 0.010 275)',
    '--vi-surface-shell': c['surface-tonal-primary-base'] || 'oklch(0.145 0.012 275)',
    '--vi-surface-card': c['surface-tonal-elevated-base'] || 'oklch(0.185 0.014 275)',
    '--vi-surface-elevated': c['surface-tonal-floating-base'] || 'oklch(0.220 0.016 275)',
    '--vi-ink-primary': c['ink-text-primary-base'] || 'oklch(0.975 0.005 275)',
    '--vi-ink-secondary': c['ink-text-secondary-base'] || 'oklch(0.860 0.010 275)',
    '--vi-ink-muted': c['ink-text-muted-base'] || 'oklch(0.750 0.012 275)',
    '--vi-border-interactive': c['border-tonal-interactive-base'] || 'oklch(0.580 0.020 275)',
    '--vi-border-strong': c['border-tonal-strong-base'] || 'oklch(0.700 0.022 275)',
    '--vi-accent-focus': 'oklch(0.66 0.220 292.7)',
    '--vi-accent-ink': 'oklch(0.78 0.160 292.7)',
    '--vi-accent-solid': 'oklch(0.56 0.230 292.7)',
    '--vi-accent-on-solid': 'oklch(0.99 0.002 275)',
    '--vi-wash-horizon': fx['ambient-wash-horizon-base'] || 'none',
    '--vi-wash-veil': fx['ambient-wash-veil-base'] || 'none',
  };
  const resolved = {};
  for (const name of tokensUsed || []) {
    if (Object.prototype.hasOwnProperty.call(flat, name)) resolved[name] = flat[name];
    else if (Object.prototype.hasOwnProperty.call(semanticDefaults, name)) resolved[name] = semanticDefaults[name];
  }
  return resolved;
}

function adrConstraintsForEntry(entry, html) {
  const rules = [
    'No shadow-sm/md/lg/xl/2xl drop shadows (ADR-001) and no arbitrary Tailwind values (eslint.config.js).',
    'Minimum 44px (2.75rem) interactive targets and >= 4.5:1 text / >= 3:1 non-text contrast.',
    'Sentence case only; zero emoji, zero em/en-dashes in UI copy, zero dot-grid backgrounds (ADR-025, ADR-027).',
    'Replace {ASSET_BASE} at build/runtime; zero external network requests in static markup (ADR-002).',
  ];
  if (/vi-glass/.test(html || '')) {
    rules.push('Crystal glass limited to <= 3 layers per viewport, never glass-on-glass, shell+core for text-bearing controls (ADR-006).');
  }
  if (/persona-accent-/.test(html || '')) {
    rules.push('Xylia is never text and never appears alone; never blend gradients between the five signature colors (ADR-011, ADR-013).');
  }
  if (entry && entry.adr) {
    rules.push(`Primary specification: ${entry.adr} in SKILL.md and dist/standard.json.`);
  }
  return rules;
}

function searchComponents(options = {}, catalog = COMPONENT_CATALOG, rootDir = DEFAULT_ROOT) {
  const query = options.query ? String(options.query).trim().toLowerCase() : '';
  const category = options.category ? String(options.category).trim() : '';
  const subFacet = options.subFacet ? String(options.subFacet).trim() : '';
  const surface = options.surface ? String(options.surface).trim() : '';
  const stability = options.stability ? String(options.stability).trim() : '';
  const rawLimit = options.limit === undefined ? 20 : Number(options.limit);

  if (category && !CATALOG_CATEGORIES.includes(category)) {
    throw new DesignStudioError('INVALID_CATEGORY', `Invalid category "${category}". Expected one of ${CATALOG_CATEGORIES.join(', ')}.`);
  }
  if (surface && !SURFACE_TARGETS.includes(surface)) {
    throw new DesignStudioError('INVALID_SURFACE', `Invalid surface "${surface}". Expected one of ${SURFACE_TARGETS.join(', ')}.`);
  }
  if (stability && !STABILITY_LEVELS.includes(stability)) {
    throw new DesignStudioError('INVALID_STABILITY', `Invalid stability "${stability}". Expected one of ${STABILITY_LEVELS.join(', ')}.`);
  }
  if (!Number.isInteger(rawLimit) || rawLimit < 1 || rawLimit > 50) {
    throw new DesignStudioError('INVALID_LIMIT', `Invalid limit "${options.limit}". Expected integer 1 to 50.`);
  }

  let pool = catalog.map((entry) => ({
    id: entry.id,
    title: entry.title || titleFromId(entry.id),
    category: entry.category,
    subFacet: entry.subFacet || SUB_FACET_BY_ID[entry.id] || entry.category,
    adr: entry.adr,
    stability: entry.stability || 'stable',
    surfaces: entry.surfaces || inferSurfaces(entry),
    kind: entry.kind,
    uri: `file://${entry.file}`,
    summary: entry.summary,
  }));

  if (stability === 'legacy') {
    const activeFiles = new Set(catalog.map((c) => path.basename(c.file)));
    const previewDir = path.join(rootDir, 'preview');
    pool = fs.existsSync(previewDir)
      ? fs.readdirSync(previewDir)
          .filter((f) => f.endsWith('.html') && f !== 'index.html' && !activeFiles.has(f))
          .sort()
          .map((file) => {
            const id = file.replace(/\.html$/, '');
            return {
              id,
              title: titleFromId(id),
              category: 'legacy',
              subFacet: 'legacy',
              adr: 'Canon',
              stability: 'legacy',
              surfaces: ['universal'],
              kind: 'object',
              uri: `file://preview/${file}`,
              summary: `Legacy reference fragment for ${titleFromId(id).toLowerCase()}.`,
            };
          })
      : [];
  }

  if (category) pool = pool.filter((c) => c.category === category);
  if (subFacet) pool = pool.filter((c) => c.subFacet === subFacet);
  if (surface) pool = pool.filter((c) => c.surfaces.includes(surface) || c.surfaces.includes('universal'));
  if (stability && stability !== 'legacy') pool = pool.filter((c) => c.stability === stability);
  if (query) {
    pool = pool.filter((c) => `${c.id} ${c.title} ${c.category} ${c.subFacet} ${c.adr} ${c.summary}`.toLowerCase().includes(query));
  }

  const results = pool.slice(0, rawLimit);
  return {
    totalMatches: pool.length,
    returned: results.length,
    truncated: pool.length > results.length,
    filters: { query: query || null, category: category || null, subFacet: subFacet || null, surface: surface || null, stability: stability || null },
    workspaceSubFacets: [...WORKSPACE_SUB_FACETS],
    results,
  };
}

const SURFACE_KITS = {
  website: [
    'site-header-island',
    'canvas-atmosphere-backdrop',
    'hero-billboard',
    'split-feature-showcase',
    'bento-feature-grid',
    'site-footer',
  ],
  docs: [
    'site-header-island',
    'docs-sidebar-nav',
    'article-toc-and-meta',
    'markdown-prose-renderer',
    'docs-code-tabs',
    'docs-page-actions',
    'site-footer',
  ],
  workspace: [
    'conversation-surface',
    'owner-approval-gate',
    'tool-call-trace-card',
    'context-packet-inspector',
    'run-lifecycle-strip',
    'usage-budget-meter',
  ],
};

function renderCssTokensBlock(tokenValues) {
  const entries = Object.entries(tokenValues || {});
  if (!entries.length) return '';
  return [
    ':root {',
    ...entries.map(([name, val]) => `  ${name}: ${val};`),
    '}',
  ].join('\n');
}

function buildSharedImportsSnippet(cssDeps, jsDeps, target, palette) {
  const pkg = (rel) => `@vidoxlabs/videsign/${rel}`;
  const lines = [];
  if (target === 'html') {
    for (const d of cssDeps) lines.push(`<link rel="stylesheet" href="${pkg(d)}" />`);
    for (const d of jsDeps) {
      if (d.startsWith('dist/')) lines.push(`<script defer src="${pkg(d)}"></script>`);
      else lines.push(`<!-- Fixture controller reference: ${d} -->`);
    }
    lines.push(`<!-- Set root attributes: <html lang="en" data-theme="dark" data-palette="${palette}" data-motion="full"> -->`);
    return lines.join('\n');
  }
  for (const d of cssDeps) lines.push(`import '${pkg(d)}';`);
  for (const d of jsDeps) {
    if (d.startsWith('dist/')) lines.push(`import '${pkg(d)}';`);
    else lines.push(`// Fixture controller reference: ${d}`);
  }
  return lines.join('\n');
}

function pullComponent(options = {}, tokens = {}, rootDir = DEFAULT_ROOT, catalog = COMPONENT_CATALOG) {
  const rawId = options && options.id ? String(options.id).trim() : '';
  if (!rawId) {
    throw new DesignStudioError('MISSING_ID', 'Component "id" is required for pull_component.');
  }
  const target = options && options.target ? String(options.target).trim().toLowerCase() : 'html';
  if (!PULL_TARGETS.includes(target)) {
    throw new DesignStudioError('INVALID_TARGET', `Invalid target "${target}". Expected one of ${PULL_TARGETS.join(', ')}.`);
  }
  const includeTokens = options.includeTokens !== false;
  const withProvenance = options.withProvenance !== false;
  const id = rawId.replace(/^file:\/\//, '').replace(/^preview\//, '').replace(/\.html$/, '');

  const catalogEntry = catalog.find((c) => c.id === id);
  const relFile = catalogEntry ? catalogEntry.file : `preview/${id}.html`;
  const absFile = path.join(rootDir, relFile);
  if (!fs.existsSync(absFile)) {
    throw new DesignStudioError('UNKNOWN_COMPONENT', `Component "${rawId}" not found. Use search_components to discover valid IDs.`);
  }

  const entry = catalogEntry || {
    id,
    title: titleFromId(id),
    file: relFile,
    category: 'legacy',
    subFacet: 'legacy',
    adr: 'Canon',
    stability: 'legacy',
    surfaces: ['universal'],
    kind: 'object',
    consumers: ['videsign'],
    summary: `Legacy reference fragment for ${titleFromId(id).toLowerCase()}.`,
  };

  const rawHtml = fs.readFileSync(absFile, 'utf-8').trim();
  const deps = analyzeComponentDependencies(rawHtml);
  const { slots, states } = analyzeComponentSlotsAndStates(rawHtml);
  const pull = buildPullDescriptor(entry, rawHtml, deps);
  const markup = formatTargetComponent({
    entry,
    rawHtml,
    deps,
    slots,
    states,
    target,
    withProvenance,
    manifestVersion: 'videsign.components-manifest/v2',
  });
  const tokenValues = includeTokens ? resolveTokenValues(pull.tokensUsed, tokens) : null;
  const cssTokensBlock = includeTokens ? renderCssTokensBlock(tokenValues) : '';

  return {
    schemaVersion: 'videsign.pull-bundle/v1',
    id: entry.id,
    title: entry.title || titleFromId(entry.id),
    category: entry.category,
    subFacet: entry.subFacet || SUB_FACET_BY_ID[entry.id] || entry.category,
    adr: entry.adr,
    stability: entry.stability || 'stable',
    surfaces: entry.surfaces || inferSurfaces(entry),
    target,
    withProvenance,
    cliCommand: formatPullCliCommand(entry.id, target),
    mcpUri: pull.mcpUri,
    fragmentPath: pull.fragmentPath,
    packageImports: {
      css: pull.cssDeps.map((d) => `@vidoxlabs/videsign/${d}`),
      js: pull.jsDeps.map((d) => `@vidoxlabs/videsign/${d}`),
      tailwindConfig: deps.usesTailwind ? '@vidoxlabs/videsign/dist/tailwind.config.js' : null,
    },
    cssDeps: pull.cssDeps,
    jsDeps: pull.jsDeps,
    initHook: pull.initHook,
    lifecycle: {
      idempotent: true,
      pattern: 'mount(root) => () => void',
      initHook: pull.initHook,
    },
    markup,
    html: rawHtml,
    ...(includeTokens ? { tokensUsed: pull.tokensUsed, tokenValues, cssTokensBlock } : { tokensUsed: pull.tokensUsed }),
    slots,
    states,
    targetHints: pull.targetHints,
    adrConstraints: adrConstraintsForEntry(entry, rawHtml),
  };
}

function pullKit(options = {}, tokens = {}, rootDir = DEFAULT_ROOT, catalog = COMPONENT_CATALOG) {
  const surface = options && options.surface ? String(options.surface).trim().toLowerCase() : '';
  if (!Object.prototype.hasOwnProperty.call(SURFACE_KITS, surface)) {
    throw new DesignStudioError('INVALID_SURFACE', `Invalid kit surface "${surface}". Expected one of ${Object.keys(SURFACE_KITS).join(', ')}.`);
  }
  const target = options && options.target ? String(options.target).trim().toLowerCase() : 'html';
  if (!PULL_TARGETS.includes(target)) {
    throw new DesignStudioError('INVALID_TARGET', `Invalid target "${target}". Expected one of ${PULL_TARGETS.join(', ')}.`);
  }
  const palette = options && options.palette ? String(options.palette).trim().toLowerCase() : 'violet';
  if (!VALID_PALETTES.has(palette)) {
    throw new DesignStudioError('INVALID_PALETTE', `Invalid palette "${palette}". Expected one of ${[...VALID_PALETTES].join(', ')}.`);
  }
  const includeTokens = options.includeTokens !== false;
  const withProvenance = options.withProvenance !== false;

  const ids = SURFACE_KITS[surface];
  const cssSet = new Set();
  const jsSet = new Set();
  const tokensUsedSet = new Set();
  const mergedTokenValues = {};
  const constraintsSet = new Set();
  const components = [];
  const slotLayoutNotes = [
    `Set data-theme="dark|light|high-contrast", data-palette="${palette}", and data-motion="full|reduced|paused" on the root element.`,
  ];

  ids.forEach((id, idx) => {
    const bundle = pullComponent({ id, target, includeTokens, withProvenance }, tokens, rootDir, catalog);
    bundle.cssDeps.forEach((d) => cssSet.add(d));
    bundle.jsDeps.forEach((d) => jsSet.add(d));
    bundle.tokensUsed.forEach((t) => tokensUsedSet.add(t));
    if (bundle.tokenValues) Object.assign(mergedTokenValues, bundle.tokenValues);
    bundle.adrConstraints.forEach((r) => constraintsSet.add(r));
    const ext = target === 'astro' ? '.astro' : (target === 'react' ? '.tsx' : '.html');
    const fileName = target === 'html' ? `${bundle.id}${ext}` : `${componentNameFromId(bundle.id)}${ext}`;
    components.push({
      id: bundle.id,
      title: bundle.title,
      fileName,
      adr: bundle.adr,
      initHook: bundle.initHook,
      slots: bundle.slots,
      states: bundle.states,
      markup: bundle.markup,
    });
    slotLayoutNotes.push(`Slot ${idx + 1}: ${bundle.id} (<${bundle.slots.rootTag}>, ${bundle.adr})${bundle.initHook ? ` — lifecycle: ${bundle.initHook}` : ''}`);
  });

  const cssDeps = [...cssSet];
  const jsDeps = [...jsSet];
  const tokensUsed = [...tokensUsedSet].sort();
  const sharedImportsSnippet = buildSharedImportsSnippet(cssDeps, jsDeps, target, palette);
  const cssTokensBlock = includeTokens ? renderCssTokensBlock(mergedTokenValues) : '';

  return {
    schemaVersion: 'videsign.pull-kit/v1',
    surface,
    target,
    palette,
    withProvenance,
    cliCommand: `npx videsign kit ${surface} --target ${target} --palette ${palette}`,
    cssDeps,
    jsDeps,
    packageImports: {
      css: cssDeps.map((d) => `@vidoxlabs/videsign/${d}`),
      js: jsDeps.map((d) => `@vidoxlabs/videsign/${d}`),
    },
    sharedImportsSnippet,
    ...(includeTokens ? { tokensUsed, tokenValues: mergedTokenValues, cssTokensBlock } : { tokensUsed }),
    adrConstraints: [...constraintsSet],
    slotLayoutNotes,
    components,
  };
}

/**
 * Deterministic dist/components.manifest.json inspired by OpenDesign's project manifest (ADR-023, ADR-029).
 */
function buildComponentsManifest(catalog = COMPONENT_CATALOG, tokens = {}, rootDir = DEFAULT_ROOT) {
  return {
    schemaVersion: 'videsign.components-manifest/v2',
    canonicalProvenance: 'Vidoxlabs/videsign',
    files: {
      design: 'DESIGN.md',
      ledger: 'SKILL.md',
      standardJson: 'dist/standard.json',
      standardMarkdown: 'dist/standard.md',
      tokensCss: 'dist/tokens.css',
      themesCss: 'dist/themes.css',
      glassCss: 'dist/glass.css',
      siteBlocksCss: 'dist/site-blocks.css',
      siteBlocksJs: 'dist/site-blocks.js',
      chatCss: 'dist/chat.css',
      pluginsCss: 'dist/plugins.css',
      tailwindConfig: 'dist/tailwind.config.js',
      typescriptTokens: 'dist/tokens.ts',
      memoryGraphCss: 'dist/memory-graph-explorer.css',
    },
    categories: [...CATALOG_CATEGORIES],
    workspaceSubFacets: [...WORKSPACE_SUB_FACETS],
    stabilityLevels: [...STABILITY_LEVELS],
    surfaces: [...SURFACE_TARGETS],
    consumers: [...CATALOG_CONSUMERS],
    viewports: ['1440px', '1024px', '390px'],
    archetypes: Object.fromEntries(
      Object.entries(STUDIO_ARCHETYPES).map(([name, ids]) => [name, [...ids]]),
    ),
    referenceContract: DEFAULT_REFERENCE_CONTRACT,
    proactiveProtocol: PROACTIVE_DESIGN_PROTOCOL,
    tokenCounts: Object.fromEntries(
      Object.entries(tokens).map(([cat, entries]) => [cat, Object.keys(entries || {}).length]),
    ),
    componentCount: catalog.length,
    components: catalog.map((entry) => {
      const absFile = path.join(rootDir, entry.file);
      const html = fs.existsSync(absFile) ? fs.readFileSync(absFile, 'utf-8') : '';
      const deps = analyzeComponentDependencies(html);
      const { slots, states } = analyzeComponentSlotsAndStates(html);
      const pull = buildPullDescriptor(entry, html, deps);
      return {
        id: entry.id,
        title: entry.title || titleFromId(entry.id),
        kind: entry.kind,
        file: entry.file,
        uri: `file://${entry.file}`,
        category: entry.category,
        subFacet: entry.subFacet || SUB_FACET_BY_ID[entry.id] || entry.category,
        adr: entry.adr,
        stability: entry.stability || 'stable',
        surfaces: Array.isArray(entry.surfaces) ? [...entry.surfaces] : inferSurfaces(entry),
        consumers: [...entry.consumers],
        summary: entry.summary,
        dependencies: {
          css: deps.css.filter((d) => d.endsWith('.css')),
          js: deps.js,
          initHook: deps.initHook,
          tokensUsed: deps.tokensUsed,
          usesTailwind: deps.usesTailwind,
        },
        slots,
        states,
        pull,
      };
    }),
  };
}

module.exports = {
  ARCHETYPE_DIALS,
  CATALOG_CATEGORIES,
  CATALOG_CONSUMERS,
  COMPONENT_CATALOG,
  DEFAULT_REFERENCE_CONTRACT,
  DesignStudioError,
  PROACTIVE_DESIGN_PROTOCOL,
  PULL_TARGETS,
  STABILITY_LEVELS,
  STUDIO_ARCHETYPES,
  SURFACE_KITS,
  SURFACE_TARGETS,
  VALID_PALETTES,
  VALID_THEMES,
  WORKSPACE_SUB_FACETS,
  analyzeComponentDependencies,
  analyzeComponentSlotsAndStates,
  buildComponentsManifest,
  buildDesignBrief,
  computeReactJsxDeltas,
  inferDials,
  pullComponent,
  pullKit,
  scaffoldPage,
  searchComponents,
  stylesheetsForSlots,
  transformHtmlToTarget,
};
