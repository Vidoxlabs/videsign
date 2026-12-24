#!/usr/bin/env node

/**
 * lint-preview.js — static checks for preview/*.html fragments.
 *
 * `eslint-plugin-tailwindcss` only sees JavaScript, so `no-arbitrary-value`
 * never reached the fragments (verification report, finding 3). This script is
 * the gate that does. `npm run lint` runs ESLint and then this file.
 *
 * A prefixed accent fill still triggers the label checks. Unprefixed classes alone can satisfy on-accent, size and weight; a prefix never satisfies or rescues that base. Every prefixed size or weight on the fill and on a text-bearing child is still evaluated, and the label fails when any of them drops below bold xl or 2xl. Inheritance uses only the fill's unprefixed metrics. sr-only and visually-hidden children are not sized. Inline emphasis without its own size classes inherits the fill.
 *
 * Rules:
 *   - no `shadow-sm|md|lg|xl|2xl` (ADR-001 / museum hairline standard), no arbitrary Tailwind values (`w-[15px]`)
 *   - no `transition-all` (transition explicit GPU or color properties only)
 *   - no inline `style=` attribute and no `<script>` (site CSP posture, ADR-003)
 *   - no emoji (DESIGN.md imagery rule)
 *   - no text that claims verification or action authority ("verified",
 *     "signed", "authorize action") — fragments must not overclaim
 *   - no external placeholder image services (via.placeholder.com,
 *     picsum.photos, placehold.co, placekitten.com, unsplash) — use a local
 *     solid-color placeholder div (SKILL.md negative constraints)
 *   - glass scope (ADR-006): `vi-glass` / `vi-glass-shell` only on elements that
 *     are controls or overlays, never on paragraphs, list items, sections,
 *     articles or table parts; never nested in another glass element; at most
 *     three glass layers per fragment
 *   - no legacy glass utilities (`backdrop-blur-*`, `bg-white/*`) — crystal only
 *   - no `uppercase` (ADR-007: eyebrows and labels are sentence case)
 *   - no `animate-pulse|spin|bounce|ping` (decorative loops)
 *   - no raw type utilities (`font-medium|bold|semibold`, bare `tracking-*` /
 *     `leading-*`); use typography weight/tracking/leading tokens
 *   - signature colours (ADR-011, ADR-013): no Xylia text, no Xylia without the
 *     other four, and no signature colour as a gradient stop (`from-`, `via-`, `to-`)
 *   - anti-slop geometry & copy (ADR-025): no bordered pills inside `<td>`, no deep
 *     box-in-box nesting (border depth >= 4), no 3+ middle-dot chains in a text node,
 *     and expanded AI copywriting cliche ban
 */

const fs = require('fs');
const path = require('path');
const { parseFrontMatter } = require('./generate-tokens');
const { contrastRatio, parseOpaqueColour } = require('../lib/contrast');
const {
  COMPONENT_CATALOG,
  STABILITY_LEVELS,
  SURFACE_TARGETS,
  WORKSPACE_SUB_FACETS,
  analyzeComponentDependencies,
  analyzeComponentSlotsAndStates,
} = require('../lib/design-studio');

const PREVIEW_DIR = path.join(__dirname, '..', 'preview');
const TOKENS = parseFrontMatter(fs.readFileSync(path.join(__dirname, '..', 'DESIGN.md'), 'utf-8'));
const ON_ACCENT = 'text-text-content-on-accent-base';
const ACCENT_FILL = /^(?:bg-surface-accent-violet-base|bg-persona-accent-violet-base)(?:\/\d+)?$/;
const BOLD_WEIGHT = 700;
const BOLD_MIN_PX = 18.66;
const LARGE_MIN_PX = 24;
const SIZE_RULE = 'bold xl or larger, or 2xl or larger';
const RAW_WEIGHT = {
  'font-thin': 100,
  'font-extralight': 200,
  'font-light': 300,
  'font-normal': 400,
  'font-regular': 400,
  'font-medium': 500,
  'font-semibold': 600,
  'font-bold': 700,
  'font-extrabold': 800,
  'font-black': 900,
};

/** Catalog chrome and full-page layout harnesses are not component fragments. */
const CHROME_FILES = new Set(['index.html']);

const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
const EMPHASIS = new Set(['em', 'strong', 'i', 'b', 'mark']);
const GLASS_FORBIDDEN_TAGS = new Set(['p', 'section', 'article', 'li', 'ul', 'ol', 'table', 'thead', 'tbody', 'tr', 'td', 'th', 'h1', 'h2', 'h3', 'h4', 'span']);
const INTERACTIVE_TAGS = new Set(['button', 'input', 'select', 'textarea', 'a']);
const MAX_GLASS_LAYERS = 3;
const MAX_BORDER_DEPTH = 4;

function classAttributes(html) {
  const values = [];
  for (const match of html.matchAll(/\bclass\s*=\s*(?:"([^"]*)"|'([^']*)')/gi)) {
    values.push(match[1] ?? match[2] ?? '');
  }
  return values;
}

function classesOf(attrs) {
  return classAttributes(attrs).flatMap((value) => value.split(/\s+/).filter(Boolean));
}

function visibleText(html) {
  return html
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z0-9#]+;/gi, ' ');
}

const SIGNATURES = ['violet', 'wisteria', 'xylia', 'yarrow', 'zinnia'];

/**
 * Brand v1 signature-colour rules (ADR-011, ADR-013): Xylia is never text and never appears
 * without the other four, and no gradient stop carries a signature colour, so no gradient can
 * join two of them.
 */
function signatureColourProblems(bare) {
  const problems = [];
  const classes = classesOf(bare);
  const used = new Set();
  for (const cls of classes) {
    const base = cls.slice(cls.lastIndexOf(':') + 1);
    const hit = base.match(/persona-accent-(violet|wisteria|xylia|yarrow|zinnia)-/);
    if (!hit) continue;
    used.add(hit[1]);
    if (/^text-persona-accent-xylia-/.test(base)) problems.push(`Xylia as text "${cls}" (Xylia is never text)`);
    if (/^(from|via|to)-persona-accent-/.test(base)) problems.push(`signature colour in a gradient stop "${cls}"`);
  }
  if (used.has('xylia')) {
    const missing = SIGNATURES.filter((name) => !used.has(name));
    if (missing.length > 0) problems.push(`Xylia appears without ${missing.join(', ')} (Xylia never appears alone)`);
  }
  return problems;
}

/** Returns a list of human-readable problems for one fragment. */
function lintFragment(name, html) {
  const problems = [];
  const bare = html.replace(/<!--[\s\S]*?-->/g, '');
  const isChrome = CHROME_FILES.has(name);

  if (/shadow-sm/.test(bare)) problems.push('shadow-sm violates ADR-001');
  if (/\bshadow-2xl\b/.test(bare)) problems.push('shadow-2xl drop shadow banned on dark museum surfaces (use 1px hairline border)');

  for (const value of classAttributes(bare)) {
    for (const cls of value.split(/\s+/)) {
      if (!cls) continue;
      const util = utilityOf(cls);
      if (/^shadow-(?:md|lg|xl)$/.test(util)) {
        problems.push(`${cls} drop shadow banned on dark museum surfaces (use 1px hairline border)`);
      }
      if (util === 'transition-all') {
        problems.push('transition-all banned (transition explicit GPU or color properties only)');
      }
      if (cls.includes('[') && !cls.includes('ASSET_BASE')) problems.push(`arbitrary Tailwind value "${cls}"`);
      if (/^backdrop-blur(-|$)/.test(cls)) problems.push(`legacy glass utility "${cls}"`);
      if (/^bg-white(\/|$)/.test(cls)) problems.push(`legacy glass utility "${cls}"`);
      if (cls === 'uppercase') problems.push('uppercase (use sentence case, ADR-007)');
      if (/^animate-(?:pulse|spin|bounce|ping)$/.test(util)) problems.push(`${cls} (decorative loop)`);
      if (/^(?:min-)?h-screen$/.test(cls)) problems.push(`raw viewport height "${cls}" (use min-h-dvh / h-dvh for mobile stability, ADR-025)`);
      if (/^font-(medium|semibold|bold)$/.test(cls)) {
        problems.push(`raw type utility "${cls}" (use font-typography-weight-*)`);
      }
      if (/^tracking-(tighter|tight|normal|wide|wider|widest)$/.test(cls)) {
        problems.push(`raw type utility "${cls}" (use tracking-typography-tracking-*)`);
      }
      if (/^leading-(none|tight|snug|normal|relaxed|loose)$/.test(cls)) {
        problems.push(`raw type utility "${cls}" (use leading-typography-leading-*)`);
      }
    }
  }

  if (!isChrome) {
    if (/\sstyle\s*=/.test(bare)) problems.push('inline style attribute');
    if (/<script[\s>]/i.test(bare)) problems.push('<script> element');
    if (/<style[\s>]/i.test(bare)) problems.push('<style> element');
    if (/\boutline-none\b/.test(bare) && !/\b(vi-glass--control|focus-within:|focus-visible:|focus:border-)/.test(bare)) {
      problems.push('bare outline-none without visible focus-within / focus-visible / glass-control indicator (WCAG 2.4.7, ADR-025)');
    }
  }

  if (/\p{Extended_Pictographic}/u.test(bare)) problems.push('emoji');

  const text = visibleText(html);
  if (!isChrome && /[—–]/.test(text)) {
    problems.push('em-dash or en-dash in visible UI copy (use punctuation, hyphen, or layout separation, ADR-025)');
  }
  const clicheMatch = !isChrome && text.match(/\b(elevate|seamless|unleash|next-gen|game-changer|delve|tapestry|supercharge|revolutionize|effortlessly|cutting-edge|synergy|holistic|john doe|jane smith|acme corp|lorem ipsum)\b/i);
  if (clicheMatch) {
    problems.push(`AI copywriting cliche "${clicheMatch[0]}" (use plain functional copy, ADR-025)`);
  }
  for (const [re, label] of [[/\bverified\b/i, '"verified"'], [/\bsigned\b/i, '"signed"'], [/authorize action/i, '"Authorize action"']]) {
    if (re.test(text)) problems.push(`overclaiming text ${label}`);
  }
  const placeholderMatch = bare.match(/\b(?:via\.placeholder\.com|picsum\.photos|placehold\.co|placekitten\.com|unsplash\.com)\b/i);
  if (placeholderMatch) {
    problems.push(`external placeholder image service "${placeholderMatch[0]}" (use a local solid-color placeholder div, SKILL.md negative constraints)`);
  }

  if (!isChrome) {
    for (const rawNode of bare.split(/<[^>]+>/)) {
      const normalized = rawNode
        .replace(/&middot;|&#183;|&#xb7;/gi, '·')
        .replace(/·{4,}/g, '')
        .trim();
      const dotCount = (normalized.match(/·/g) || []).length;
      if (dotCount >= 3) {
        problems.push(`middle-dot chain (${dotCount} middle dots in one visible text node; split into structured spans or commas)`);
      }
    }
  }

  // Glass scope, table-cell pill-soup, and border-nesting depth: walk tags with a small stack.
  const tags = [...bare.matchAll(/<(\/?)([a-zA-Z][a-zA-Z0-9-]*)([^>]*)>/g)];
  const stack = [];
  let layers = 0;
  let maxBorderDepth = 0;
  let tdPillCount = 0;
  for (const m of tags) {
    const [, closing, rawTag, attrs] = m;
    const tag = rawTag.toLowerCase();
    if (closing) {
      for (let i = stack.length - 1; i >= 0; i -= 1) {
        if (stack[i].tag === tag) { stack.length = i; break; }
      }
      continue;
    }
    const classes = classesOf(attrs);
    const isGlass = classes.includes('vi-glass') || classes.includes('vi-glass-shell');
    if (isGlass) {
      layers += 1;
      if (GLASS_FORBIDDEN_TAGS.has(tag)) problems.push(`glass on <${tag}> (glass marks controls and lenses, never content)`);
      if (stack.some((s) => s.glass)) problems.push(`glass nested in glass on <${tag}>`);
    }
    const hasBorder = hasBorderUtility(classes);
    let isBorderedBox = false;
    if (!isChrome) {
      if (stack.some((s) => s.tag === 'td') && classes.includes('rounded-layout-radius-full-base') && hasBorder) {
        const selfClosing = /\/\s*$/.test(attrs) || VOID.has(tag);
        const inner = selfClosing ? '' : bare.slice(m.index + m[0].length, closeIndex(bare, tags, m));
        const isEmptyIndicatorDot = /\baria-hidden\s*=\s*(?:"true"|'true')/i.test(attrs)
          && classes.some((cls) => /^w-indicator-(?:dot|mark)-base$/.test(utilityOf(cls)))
          && !elementText(inner);
        if (!isEmptyIndicatorDot) tdPillCount += 1;
      }
      isBorderedBox = !INTERACTIVE_TAGS.has(tag)
        && hasBorder
        && classes.some((cls) => utilityOf(cls).startsWith('rounded-'));
      if (isBorderedBox) {
        const depth = stack.filter((s) => s.borderedBox).length + 1;
        if (depth > maxBorderDepth) maxBorderDepth = depth;
      }
      if ((tag === 'span' || tag === 'p') && !stack.some((s) => s.tag === 'code' || s.tag === 'pre' || s.tag === 'ol')) {
        const selfClosing = /\/\s*$/.test(attrs);
        if (!selfClosing) {
          const inner = bare
            .slice(m.index + m[0].length, closeIndex(bare, tags, m))
            .replace(/<(code|pre)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ');
          const labelText = elementText(inner.replace(/&middot;|&#183;|&#xb7;/gi, '·'));
          if (/^(?:0[1-9]\s*[·/-]\s*[A-Za-z]|Stage\s+[0-9]+\s*[:/-])/.test(labelText)) {
            problems.push(`numbered meta-eyebrow "${labelText}" inside <${tag}> (use plain label or <ol>)`);
          }
        }
      }
    }
    if (!VOID.has(tag) && !/\/\s*$/.test(attrs)) stack.push({ tag, glass: isGlass, borderedBox: isBorderedBox });
  }
  if (layers > MAX_GLASS_LAYERS) problems.push(`${layers} glass layers (max ${MAX_GLASS_LAYERS})`);
  if (!isChrome && tdPillCount > 0) {
    problems.push(`pill-soup inside <td> (${tdPillCount} bordered rounded-full element(s); use borderless inline status)`);
  }
  if (!isChrome && maxBorderDepth >= MAX_BORDER_DEPTH) {
    problems.push(`deep box-in-box nesting (border depth ${maxBorderDepth} >= ${MAX_BORDER_DEPTH}; flatten nested rounded borders)`);
  }

  problems.push(...accentLabelProblems(html));
  problems.push(...signatureColourProblems(bare));
  if (!isChrome) {
    problems.push(...contractCommentProblems(html));
    problems.push(...tokenReferenceProblems(bare));
    problems.push(...ariaContractProblems(bare));
    problems.push(...redundantNestedFrameProblems(bare));
  }

  return problems;
}

/** Validate optional `<!-- @videsign-contract { ... } -->` header metadata (ADR-029). */
function contractCommentProblems(html) {
  const problems = [];
  const match = String(html || '').match(/<!--\s*@videsign-contract\s+([\s\S]*?)-->/);
  if (!match) return problems;
  let parsed;
  try {
    parsed = JSON.parse(match[1].trim());
  } catch (err) {
    problems.push(`invalid @videsign-contract JSON header: ${err.message}`);
    return problems;
  }
  for (const key of ['id', 'category', 'adr', 'stability', 'surfaces']) {
    if (!parsed || parsed[key] === undefined || parsed[key] === null || parsed[key] === '') {
      problems.push(`@videsign-contract missing required field "${key}"`);
    }
  }
  if (parsed && parsed.stability && !STABILITY_LEVELS.includes(parsed.stability)) {
    problems.push(`@videsign-contract invalid stability "${parsed.stability}"`);
  }
  if (parsed && Array.isArray(parsed.surfaces)) {
    for (const s of parsed.surfaces) {
      if (!SURFACE_TARGETS.includes(s)) {
        problems.push(`@videsign-contract invalid surface "${s}"`);
      }
    }
  }
  return problems;
}

/** Verify every direct `--vi-<category>-<key>` reference exists in DESIGN.md (ADR-029). */
function tokenReferenceProblems(bare) {
  const problems = [];
  const re = /--vi-(colors|typography|effects|spacing|size|space|transition)-([a-z0-9-]+)/gi;
  let m;
  while ((m = re.exec(bare)) !== null) {
    const [, category, key] = m;
    if (!TOKENS[category] || !Object.prototype.hasOwnProperty.call(TOKENS[category], key)) {
      problems.push(`unknown token reference "${m[0]}" (not defined in DESIGN.md ${category})`);
    }
  }
  return problems;
}

/** Enforce baseline ARIA roles and accessible names on active component markup (ADR-029). */
function ariaContractProblems(bare) {
  const problems = [];
  const live = bare.replace(/<template\b[^>]*>[\s\S]*?<\/template>/gi, '');

  for (const m of live.matchAll(/<img\b([^>]*)>/gi)) {
    if (!/\balt\s*=/i.test(m[1])) {
      problems.push('<img> missing required alt attribute (WCAG 1.1.1, ADR-029)');
    }
  }
  if (/\brole\s*=\s*"tablist"/i.test(live)) {
    if (!/\brole\s*=\s*"tab"/i.test(live)) {
      problems.push('role="tablist" missing role="tab" child (WAI-ARIA, ADR-029)');
    } else if (!/\baria-selected\s*=/i.test(live)) {
      problems.push('role="tab" missing aria-selected state (WAI-ARIA, ADR-029)');
    }
  }
  for (const m of live.matchAll(/<[a-z0-9-]+\b[^>]*\brole\s*=\s*"switch"[^>]*>/gi)) {
    if (!/\baria-checked\s*=/i.test(m[0])) {
      problems.push('role="switch" missing aria-checked state (WAI-ARIA, ADR-029)');
    }
  }
  for (const m of live.matchAll(/<[a-z0-9-]+\b[^>]*\brole\s*=\s*"dialog"[^>]*>/gi)) {
    if (!/\baria-label(?:ledby)?\s*=/i.test(m[0])) {
      problems.push('role="dialog" missing aria-label or aria-labelledby (WAI-ARIA, ADR-029)');
    }
  }
  for (const m of live.matchAll(/<[a-z0-9-]+\b[^>]*\brole\s*=\s*"log"[^>]*>/gi)) {
    if (!/\baria-label(?:ledby)?\s*=/i.test(m[0])) {
      problems.push('role="log" missing aria-label or aria-labelledby (WAI-ARIA, ADR-029)');
    }
  }
  for (const m of live.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/gi)) {
    const attrs = m[1];
    const inner = m[2];
    if (/\bhidden\b/i.test(attrs) || /\baria-hidden\s*=\s*"true"/i.test(attrs)) continue;
    const text = elementText(inner);
    if (!text && !/\b(?:aria-label|aria-labelledby|title)\s*=/i.test(attrs)) {
      problems.push('unlabeled <button> (provide visible text or aria-label, ADR-029)');
    }
  }
  return problems;
}

/** Detect redundant single-child rounded bordered wrapper inside another rounded bordered wrapper (ADR-029). */
function redundantNestedFrameProblems(bare) {
  const problems = [];
  const tags = [...bare.matchAll(/<(\/?)([a-zA-Z][a-zA-Z0-9-]*)([^>]*)>/g)];
  const stack = [];
  let lastIndex = 0;
  for (const open of tags) {
    const gap = bare.slice(lastIndex, open.index);
    if (stack.length > 0 && gap.replace(/&[a-z0-9#]+;/gi, ' ').trim().length > 0) {
      stack[stack.length - 1].hasDirectText = true;
    }
    lastIndex = open.index + open[0].length;
    const [, closing, rawTag, attrs] = open;
    const tag = rawTag.toLowerCase();
    if (closing) {
      for (let i = stack.length - 1; i >= 0; i -= 1) {
        if (stack[i].tag === tag) {
          const popped = stack[i];
          stack.length = i;
          if (popped.isFrame && !popped.hasDirectText && popped.directChildCount === 1 && popped.soleChildIsFrame) {
            problems.push(`redundant nested bordered frame (<${popped.tag}> wraps only another rounded bordered <${popped.soleChildTag}>; flatten outer wrapper, ADR-029)`);
          }
          break;
        }
      }
      continue;
    }
    const classes = classesOf(attrs);
    const isFrame = !INTERACTIVE_TAGS.has(tag)
      && tag !== 'form'
      && tag !== 'fieldset'
      && !classes.includes('vi-glass')
      && !classes.includes('vi-glass-shell')
      && hasBorderUtility(classes)
      && classes.some((cls) => utilityOf(cls).startsWith('rounded-'));
    const parent = stack[stack.length - 1];
    if (parent && parent.isFrame) {
      parent.directChildCount += 1;
      parent.soleChildIsFrame = parent.directChildCount === 1 && isFrame;
      parent.soleChildTag = tag;
    }
    if (!VOID.has(tag) && !/\/\s*$/.test(attrs)) {
      stack.push({ tag, isFrame, hasDirectText: false, directChildCount: 0, soleChildIsFrame: false, soleChildTag: '' });
    }
  }
  return problems;
}

function stripImportant(token) {
  if (token.startsWith('!')) return token.slice(1);
  if (token.endsWith('!')) return token.slice(0, -1);
  return token;
}

function utilityOf(cls) {
  const colon = cls.lastIndexOf(':');
  const utility = colon === -1 ? cls : cls.slice(colon + 1);
  return stripImportant(utility);
}

function hasBorderUtility(classes) {
  return classes.some((cls) => /^border(?:-(?:2|4))?$/.test(utilityOf(cls)));
}

/** Unprefixed classes only. Variant prefixes never count as base metrics. */
function baseClasses(classList) {
  return classList.filter((cls) => !cls.includes(':'));
}

function isAccentFillClass(cls) {
  const parts = cls.split(':').map(stripImportant).filter(Boolean);
  const utility = parts.pop();
  return Boolean(utility && ACCENT_FILL.test(utility));
}

function tokenPx(key) {
  const value = TOKENS.typography[key];
  if (typeof value !== 'string') return null;
  if (value.endsWith('rem')) return Number.parseFloat(value) * 16;
  if (value.endsWith('px')) return Number.parseFloat(value);
  return null;
}

function sizeStep(cls) {
  const utility = utilityOf(cls);
  const raw = utility.match(/^text-(xs|sm|base|lg|xl|2xl|3xl|4xl|5xl)$/);
  if (raw) {
    const name = raw[1] === 'base' ? 'md' : raw[1];
    const px = tokenPx(`typography-size-${name}-base`);
    return px === null ? null : { cls, name, px };
  }
  const token = utility.match(/^text-typography-size-(xs|sm|md|lg|xl|2xl|3xl|4xl|5xl)-base$/);
  if (token) {
    const px = tokenPx(`typography-size-${token[1]}-base`);
    return px === null ? null : { cls, name: token[1], px };
  }
  const arbitrary = utility.match(/^text-\[(\d+(?:\.\d+)?)px\]$/);
  if (arbitrary) return { cls, name: `${arbitrary[1]}px`, px: Number(arbitrary[1]) };
  return null;
}

function weightOf(cls) {
  const utility = utilityOf(cls);
  if (Object.prototype.hasOwnProperty.call(RAW_WEIGHT, utility)) return RAW_WEIGHT[utility];
  if (!utility.startsWith('font-typography-weight-')) return null;
  const value = TOKENS.typography[utility.slice('font-'.length)];
  return value === undefined ? null : Number(value);
}

function elementText(inner) {
  return inner
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z0-9#]+;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function measureLabel(classList, defaults) {
  const base = baseClasses(classList);
  const sizes = base.map(sizeStep).filter(Boolean);
  if (defaults && sizes.length === 0) {
    const baseSize = sizeStep('text-base');
    if (baseSize) sizes.push(baseSize);
  }
  const weights = base.map(weightOf).filter((value) => value !== null);
  if (defaults && weights.length === 0) weights.push(RAW_WEIGHT['font-normal']);
  const size = sizes.length ? sizes.reduce((min, item) => (item.px < min.px ? item : min)) : null;
  const weight = weights.length ? Math.min(...weights) : RAW_WEIGHT['font-normal'];
  const boldLarge = size !== null && weight >= BOLD_WEIGHT && size.px >= BOLD_MIN_PX;
  const anyLarge = size !== null && size.px >= LARGE_MIN_PX;
  return { large: Boolean(boldLarge || anyLarge), size, weight };
}

function closeIndex(source, tags, open) {
  const tag = open[2].toLowerCase();
  let depth = 1;
  for (const next of tags) {
    if (next.index <= open.index) continue;
    if (next[2].toLowerCase() !== tag) continue;
    if (next[1]) {
      depth -= 1;
      if (depth === 0) return next.index;
    } else if (!VOID.has(tag) && !/\/\s*$/.test(next[3])) {
      depth += 1;
    }
  }
  return source.length;
}

/** Class lists of descendants that contain text. An empty child contributes nothing. */
function textBearingElements(html) {
  const tags = [...html.matchAll(/<(\/?)([a-zA-Z][a-zA-Z0-9-]*)([^>]*)>/g)];
  const found = [];
  for (const open of tags) {
    if (open[1]) continue;
    const tag = open[2].toLowerCase();
    const attrs = open[3];
    const selfClosing = /\/\s*$/.test(attrs);
    if ((VOID.has(tag) && tag !== 'input') || (selfClosing && tag !== 'input')) continue;
    if (tag === 'input') {
      const value = (attrs.match(/\bvalue\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/i) || []).slice(1).find((part) => part !== undefined) || '';
      if (!value.trim()) continue;
      found.push({ tag, classes: classesOf(attrs) });
      continue;
    }
    const content = html.slice(open.index + open[0].length, closeIndex(html, tags, open));
    if (!elementText(content)) continue;
    found.push({ tag, classes: classesOf(attrs) });
  }
  return found;
}

/** Text nodes of the element itself. Whitespace and entities do not count. */
function hasDirectNonWhitespaceText(html) {
  const re = /<\/?([a-zA-Z][a-zA-Z0-9-]*)\b[^>]*\/?>|[^<]+/g;
  let depth = 0;
  let direct = '';
  for (const match of html.matchAll(re)) {
    const token = match[0];
    if (!token.startsWith('<')) {
      if (depth === 0) direct += token;
      continue;
    }
    const closing = token.startsWith('</');
    const name = (token.match(/<\/?([a-zA-Z][a-zA-Z0-9-]*)/) || [])[1] || '';
    const selfClosing = /\/\s*>$/.test(token);
    if (closing) depth = Math.max(0, depth - 1);
    else if (!selfClosing && !VOID.has(name.toLowerCase())) depth += 1;
  }
  return direct.replace(/&[a-z0-9#]+;/gi, ' ').trim().length > 0;
}

function labelDetail(measure) {
  return measure.size ? `${measure.size.cls} is ${measure.size.name} at weight ${measure.weight}` : 'has no xl or 2xl size';
}

function meetsLarge(size, weight) {
  if (!size) return false;
  return (weight >= BOLD_WEIGHT && size.px >= BOLD_MIN_PX) || size.px >= LARGE_MIN_PX;
}

function skippedMetrics(classes) {
  return classes.some((cls) => {
    const utility = utilityOf(cls);
    return utility === 'sr-only' || utility === 'visually-hidden';
  });
}

function declaresMetrics(classes) {
  return baseClasses(classes).some((cls) => sizeStep(cls) || weightOf(cls) !== null);
}

/** Prefixed sizes and weights layered on the unprefixed metrics. A drop below the label rule fails. */
function downgradeDetails(classList, inherited) {
  const found = [];
  for (const cls of classList) {
    if (!cls.includes(':')) continue;
    const size = sizeStep(cls);
    const weight = weightOf(cls);
    if (!size && weight === null) continue;
    const nextSize = size || inherited.size;
    const nextWeight = weight !== null ? weight : inherited.weight;
    if (meetsLarge(nextSize, nextWeight)) continue;
    const shown = size || nextSize;
    found.push(shown ? `${cls} is ${shown.name} at weight ${nextWeight}` : `${cls} drops below the label rule`);
  }
  return found;
}

/** A descendant that declares an unprefixed size or weight must still meet the rule. Missing classes inherit the fill's unprefixed metrics. */
function descendantConstraint(classList, inherited) {
  const base = baseClasses(classList);
  const sizes = base.map(sizeStep).filter(Boolean);
  const weights = base.map(weightOf).filter((value) => value !== null);
  if (sizes.length === 0 && weights.length === 0) return null;
  const size = sizes.length ? sizes.reduce((min, item) => (item.px < min.px ? item : min)) : inherited.size;
  const weight = weights.length ? Math.min(...weights) : inherited.weight;
  const boldLarge = size !== null && weight >= BOLD_WEIGHT && size.px >= BOLD_MIN_PX;
  const anyLarge = size !== null && size.px >= LARGE_MIN_PX;
  if (boldLarge || anyLarge) return null;
  const shown = sizes.length ? sizes.reduce((min, item) => (item.px < min.px ? item : min)) : size;
  return shown ? `${shown.cls} is ${shown.name} at weight ${weight}` : 'has no xl or 2xl size';
}

/** Solid accent labels are bold xl (or larger) or 2xl (or larger), on the on-accent token. */
function accentLabelProblems(html) {
  const problems = [];
  const bare = html.replace(/<!--[\s\S]*?-->/g, '');
  const tags = [...bare.matchAll(/<(\/?)([a-zA-Z][a-zA-Z0-9-]*)([^>]*)>/g)];
  for (const open of tags) {
    if (open[1]) continue;
    const tag = open[2].toLowerCase();
    const attrs = open[3];
    const classes = classesOf(attrs);
    if (!classes.some(isAccentFillClass)) continue;
    const isInput = tag === 'input';
    if ((VOID.has(tag) && !isInput) || (/\/\s*$/.test(attrs) && !isInput)) continue;
    const closeAt = closeIndex(bare, tags, open);
    const inputValue = isInput
      ? (attrs.match(/\bvalue\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/i) || []).slice(1).find((part) => part !== undefined) || ''
      : '';
    const inner = isInput ? '' : bare.slice(open.index + open[0].length, closeAt);
    if (!(isInput ? inputValue.trim() : elementText(inner))) continue;
    // Unprefixed size and weight must hold on the fill element itself.
    // A child never supplies that base. Direct text also requires every text-bearing descendant to meet it.
    const direct = isInput ? inputValue.trim().length > 0 : hasDirectNonWhitespaceText(inner);
    const descendants = isInput ? [] : textBearingElements(inner);
    const fillBase = measureLabel(classes, true);
    if (!fillBase.large) problems.push(`accent label ${labelDetail(fillBase)}; needs ${SIZE_RULE}`);
    for (const drop of downgradeDetails(classes, fillBase)) {
      problems.push(`accent label ${drop}; needs ${SIZE_RULE}`);
    }
    const inherited = fillBase;
    for (const desc of descendants) {
      if (skippedMetrics(desc.classes)) continue;
      for (const drop of downgradeDetails(desc.classes, inherited)) {
        problems.push(`accent label ${drop}; needs ${SIZE_RULE}`);
      }
      if (direct) {
        if (EMPHASIS.has(desc.tag) && !declaresMetrics(desc.classes)) continue;
        const descBase = measureLabel(desc.classes, true);
        if (!descBase.large) problems.push(`accent label ${labelDetail(descBase)}; needs ${SIZE_RULE}`);
      } else {
        const detail = descendantConstraint(desc.classes, inherited);
        if (detail) problems.push(`accent label ${detail}; needs ${SIZE_RULE}`);
      }
    }
    const ownOnAccent = baseClasses(classes).some((cls) => utilityOf(cls) === ON_ACCENT);
    if (!ownOnAccent) problems.push(`accent label must use ${ON_ACCENT}`);
  }
  return problems;
}

/**
 * Programmatic OKLCH lightness-delta (ΔL = |L_fg - L_surface|) contrast gate across
 * dark, light, and high-contrast themes on all 4 surface elevation tiers.
 */
function parseOklchLMap(block) {
  const map = {};
  for (const m of block.matchAll(/(--vi-[a-z0-9-]+):\s*oklch\(\s*([\d.]+)\s+[\d.]+\s+[\d.]+(?:\s*\/\s*[\d.]+)?\s*\)/g)) {
    map[m[1]] = Number(m[2]);
  }
  return map;
}

function parseOklchRawMap(block) {
  const map = {};
  for (const m of block.matchAll(/(--vi-[a-z0-9-]+):\s*(oklch\(\s*[\d.]+\s+[\d.]+\s+[\d.]+(?:\s*\/\s*[\d.]+)?\s*\))/g)) {
    map[m[1]] = m[2];
  }
  return map;
}

function lintOklchContrastFloors(catalogCssPath = path.join(PREVIEW_DIR, 'catalog.css')) {
  const problems = [];
  if (!fs.existsSync(catalogCssPath)) return problems;
  const css = fs.readFileSync(catalogCssPath, 'utf-8');
  const suites = [
    { name: 'dark', re: /:root,\s*:root\[data-theme="dark"\]\s*\{([\s\S]*?)\}/ },
    { name: 'light', re: /:root\[data-theme="light"\]\s*\{([\s\S]*?)\}/ },
    { name: 'high-contrast', re: /:root\[data-theme="high-contrast"\]\s*\{([\s\S]*?)\}/ },
  ];
  const tiers = ['--vi-surface-canvas', '--vi-surface-shell', '--vi-surface-card', '--vi-surface-elevated'];
  const checks = [
    { vars: ['--vi-ink-primary'], floor: 0.75, wcag: 4.5, label: 'primary text' },
    { vars: ['--vi-ink-secondary', '--vi-ink-muted'], floor: 0.45, wcag: 4.5, label: 'secondary/muted text' },
    { vars: ['--vi-border-interactive', '--vi-border-strong', '--vi-accent-focus'], floor: 0.35, wcag: 3.0, label: 'interactive border/focus' },
  ];
  for (const suite of suites) {
    const match = css.match(suite.re);
    if (!match) {
      problems.push(`preview/catalog.css: missing ${suite.name} theme token block`);
      continue;
    }
    const vars = parseOklchLMap(match[1]);
    const rawVars = parseOklchRawMap(match[1]);
    for (const tier of tiers) {
      if (vars[tier] === undefined) {
        problems.push(`preview/catalog.css (${suite.name}): missing elevation tier ${tier}`);
        continue;
      }
      for (const check of checks) {
        for (const fg of check.vars) {
          if (vars[fg] === undefined) {
            problems.push(`preview/catalog.css (${suite.name}): missing ${fg}`);
            continue;
          }
          const dl = Math.abs(vars[fg] - vars[tier]);
          if (dl + 1e-9 < check.floor) {
            problems.push(`preview/catalog.css (${suite.name}): ${fg} on ${tier} has ΔL=${dl.toFixed(3)} < ${check.floor} (${check.label})`);
          }
          const fgVal = rawVars[fg];
          const bgVal = rawVars[tier];
          if (fgVal && bgVal && parseOpaqueColour(fgVal) && parseOpaqueColour(bgVal)) {
            const ratio = contrastRatio(fgVal, bgVal);
            if (ratio + 1e-9 < check.wcag) {
              problems.push(`preview/catalog.css (${suite.name}): ${fg} on ${tier} WCAG ratio ${ratio.toFixed(2)}:1 < ${check.wcag}:1 (${check.label})`);
            }
          }
        }
      }
    }
  }
  return problems;
}

/** Verify DESIGN.md tonal elevation & ink tokens pass WCAG AA via lib/contrast.js across Dark, Light, and High-Contrast (ADR-029). */
function lintDesignTokenContrast(tokens = TOKENS) {
  const problems = [];
  const c = tokens.colors || {};
  const surfaces = ['recessed', 'primary', 'elevated', 'floating'];
  const inks = ['primary', 'secondary', 'muted'];
  const borders = ['interactive', 'strong'];
  for (const suffix of ['base', 'light', 'hc']) {
    for (const surf of surfaces) {
      const bgKey = `surface-tonal-${surf}-${suffix}`;
      const bg = c[bgKey];
      if (!bg) {
        problems.push(`DESIGN.md missing tonal surface token ${bgKey}`);
        continue;
      }
      if (!parseOpaqueColour(bg)) {
        problems.push(`DESIGN.md tonal surface token ${bgKey} is out of sRGB gamut: ${bg}`);
        continue;
      }
      for (const ink of inks) {
        const fgKey = `ink-text-${ink}-${suffix}`;
        const fg = c[fgKey];
        if (!fg) {
          problems.push(`DESIGN.md missing tonal ink token ${fgKey}`);
          continue;
        }
        if (!parseOpaqueColour(fg)) {
          problems.push(`DESIGN.md tonal ink token ${fgKey} is out of sRGB gamut: ${fg}`);
          continue;
        }
        const ratio = contrastRatio(fg, bg);
        if (ratio < 4.5) {
          problems.push(`DESIGN.md ${fgKey} on ${bgKey} contrast ${ratio.toFixed(2)}:1 < 4.5:1 (WCAG AA)`);
        }
      }
      for (const border of borders) {
        const bKey = `border-tonal-${border}-${suffix}`;
        const bVal = c[bKey];
        if (!bVal || !parseOpaqueColour(bVal)) continue;
        const ratio = contrastRatio(bVal, bg);
        if (ratio < 3.0) {
          problems.push(`DESIGN.md ${bKey} on ${bgKey} contrast ${ratio.toFixed(2)}:1 < 3.0:1 (WCAG 1.4.11)`);
        }
      }
    }
  }
  return problems;
}

/** Validate every active catalog entry obeys the ADR-029 Canonical Component Contract. */
function lintCatalogContract(catalog = COMPONENT_CATALOG) {
  const problems = [];
  const wsCats = new Set(['conversation', 'agent-workspace', 'harness-contracts']);
  for (const entry of catalog) {
    const abs = path.join(__dirname, '..', entry.file);
    if (!fs.existsSync(abs)) {
      problems.push(`catalog contract: missing file ${entry.file} for ${entry.id}`);
      continue;
    }
    for (const key of ['id', 'title', 'category', 'subFacet', 'adr', 'stability', 'surfaces']) {
      if (!entry[key] || (Array.isArray(entry[key]) && entry[key].length === 0)) {
        problems.push(`catalog contract: ${entry.id} missing required field "${key}"`);
      }
    }
    for (const textKey of ['id', 'title', 'category']) {
      const val = String(entry[textKey] || '');
      if (/^\s|\s$/.test(val) || /\s{2,}/.test(val)) {
        problems.push(`catalog contract: ${entry.id} field "${textKey}" has stray whitespace (${JSON.stringify(val)})`);
      }
    }
    if (!STABILITY_LEVELS.includes(entry.stability)) {
      problems.push(`catalog contract: ${entry.id} invalid stability "${entry.stability}"`);
    }
    if (wsCats.has(entry.category) && !WORKSPACE_SUB_FACETS.includes(entry.subFacet)) {
      problems.push(`catalog contract: ${entry.id} workspace subFacet "${entry.subFacet}" must be one of ${WORKSPACE_SUB_FACETS.join(', ')}`);
    }
    const html = fs.readFileSync(abs, 'utf-8');
    const deps = analyzeComponentDependencies(html);
    const { slots, states } = analyzeComponentSlotsAndStates(html);
    if (!deps.css.includes('dist/tokens.css')) {
      problems.push(`catalog contract: ${entry.id} missing dist/tokens.css dependency`);
    }
    if (!slots.rootTag) {
      problems.push(`catalog contract: ${entry.id} missing root element slot`);
    }
    if (!states.dataAttributes.includes('data-palette') || !states.dataAttributes.includes('data-motion') || !states.dataAttributes.includes('data-theme')) {
      problems.push(`catalog contract: ${entry.id} missing required data attributes`);
    }
    for (const vp of ['320px', '768px', '1024px']) {
      if (!states.responsiveConstraints.includes(vp)) {
        problems.push(`catalog contract: ${entry.id} missing responsive constraint ${vp}`);
      }
    }
  }
  if (catalog === COMPONENT_CATALOG) {
    const indexPath = path.join(PREVIEW_DIR, 'index.html');
    if (fs.existsSync(indexPath)) {
      const indexHtml = fs.readFileSync(indexPath, 'utf-8');
      for (const m of indexHtml.matchAll(/file:\s*'([^']+)'[^\n]*label:\s*'([^']*)'/g)) {
        const [, fileName, label] = m;
        if (/^\s|\s$/.test(label) || /\s{2,}/.test(label)) {
          problems.push(`catalog index: ${fileName} label has stray whitespace (${JSON.stringify(label)})`);
        }
      }
    }
  }
  return problems;
}

const LIB_DIR = path.join(__dirname, '..', 'lib');
const DOT_GRID_PATTERN = /radial-gradient\([^)]*\d+(?:\.\d+)?px\s*,\s*transparent|\bambient-dots\b/i;

function lintBackgroundPatterns() {
  const problems = [];
  const candidates = [];

  for (const file of fs.readdirSync(PREVIEW_DIR).filter((f) => f.endsWith('.html')).sort()) {
    candidates.push({ rel: `preview/${file}`, filePath: path.join(PREVIEW_DIR, file), commentRe: /<!--[\s\S]*?-->/g });
  }
  const catalogCss = path.join(PREVIEW_DIR, 'catalog.css');
  if (fs.existsSync(catalogCss)) {
    candidates.push({ rel: 'preview/catalog.css', filePath: catalogCss, commentRe: /\/\*[\s\S]*?\*\//g });
  }
  if (fs.existsSync(LIB_DIR)) {
    for (const file of fs.readdirSync(LIB_DIR).filter((f) => f.endsWith('.css')).sort()) {
      candidates.push({ rel: `lib/${file}`, filePath: path.join(LIB_DIR, file), commentRe: /\/\*[\s\S]*?\*\//g });
    }
  }

  for (const { rel, filePath, commentRe } of candidates) {
    const stripped = fs.readFileSync(filePath, 'utf-8').replace(commentRe, '');
    const match = stripped.match(DOT_GRID_PATTERN);
    if (match) {
      problems.push(`${rel}: dot-grid background pattern "${match[0]}" banned (calm atmospheric surfaces only)`);
    }
  }
  return problems;
}

function lintAll() {
  const failures = [];
  for (const file of fs.readdirSync(PREVIEW_DIR).filter((f) => f.endsWith('.html')).sort()) {
    const problems = lintFragment(file, fs.readFileSync(path.join(PREVIEW_DIR, file), 'utf-8'));
    for (const p of problems) failures.push(`preview/${file}: ${p}`);
  }
  failures.push(...lintOklchContrastFloors());
  failures.push(...lintDesignTokenContrast());
  failures.push(...lintBackgroundPatterns());
  failures.push(...lintCatalogContract());
  return failures;
}

if (require.main === module) {
  const failures = lintAll();
  if (failures.length) {
    process.stderr.write(`${failures.join('\n')}\n`);
    process.stderr.write(`\n${failures.length} fragment/contrast problem(s).\n`);
    process.exit(1);
  }
  process.stdout.write('preview fragments, ADR-029 contracts, and WCAG/OKLCH contrast floors clean\n');
}

module.exports = {
  lintFragment,
  lintAll,
  accentLabelProblems,
  lintOklchContrastFloors,
  lintDesignTokenContrast,
  lintCatalogContract,
  lintBackgroundPatterns,
  contractCommentProblems,
  tokenReferenceProblems,
  ariaContractProblems,
  redundantNestedFrameProblems,
};
