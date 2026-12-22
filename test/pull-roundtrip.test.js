'use strict';

/**
 * 141-Specimen Pull Round-Trip Contract Suite (ADR-029):
 *   1. Every active entry in dist/components.manifest.json converts cleanly to
 *      html, astro, and react via lib/pull-adapter.js and pullComponent().
 *   2. Provenance headers, dependency file existence, normalized JSX attributes,
 *      Astro Props + <slot />, and zero external http(s) asset loads hold across
 *      every single specimen.
 *   3. pullKit() deduplicates shared CSS/JS imports across website/docs/workspace.
 *   4. scripts/pull-component.js CLI supports search, pull --out, kit --out, and audit.
 */

const { test, before } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const { parseFrontMatter } = require('../scripts/generate-tokens');
const { SURFACE_KITS, pullComponent, pullKit } = require('../lib/design-studio');
const { componentNameFromId, parseInlineStyleToJsx, convertHtmlToJsxMarkup } = require('../lib/pull-adapter');
const { runCli } = require('../scripts/pull-component');

const ROOT = path.join(__dirname, '..');
let TOKENS;
let MANIFEST;

const FORBIDDEN_JSX_ATTR_RE = /\s(?:class|for|tabindex|readonly|colspan|rowspan|maxlength|autocomplete|autocapitalize|autofocus|spellcheck|novalidate|popovertarget|stroke-width|stroke-linecap|stroke-linejoin|stroke-dasharray|stroke-opacity|fill-opacity|fill-rule|clip-rule|stop-opacity|marker-end|text-anchor|viewbox)=/;

function openingTagSlice(markup) {
  const start = markup.indexOf('return (');
  const body = start === -1 ? markup : markup.slice(start);
  const tags = [];
  for (const m of body.matchAll(/<([a-zA-Z][a-zA-Z0-9:.-]*)\b((?:[^>"']|"[^"]*"|'[^']*')*)>/g)) {
    tags.push(m[0]);
  }
  return tags;
}

before(() => {
  execFileSync(process.execPath, [path.join(ROOT, 'scripts', 'generate-tokens.js')], {
    cwd: ROOT,
    stdio: 'ignore',
  });
  TOKENS = parseFrontMatter(fs.readFileSync(path.join(ROOT, 'DESIGN.md'), 'utf-8'));
  MANIFEST = JSON.parse(fs.readFileSync(path.join(ROOT, 'dist', 'components.manifest.json'), 'utf-8'));
});

function assertDepExists(dep, contextLabel) {
  const abs = path.join(ROOT, dep);
  if (fs.existsSync(abs)) return;
  // test/themes.test.js briefly unlinks and regenerates dist/themes.css during parallel runs.
  if (dep === 'dist/themes.css') {
    const deadline = Date.now() + 2500;
    const waitBuf = new Int32Array(new SharedArrayBuffer(4));
    while (Date.now() < deadline) {
      Atomics.wait(waitBuf, 0, 0, 25);
      if (fs.existsSync(abs)) return;
    }
  }
  assert.fail(`${contextLabel} missing declared dep ${dep}`);
}

test('all 141 active specimens round-trip cleanly to html, astro, and react', () => {
  assert.equal(MANIFEST.componentCount, 141);

  for (const entry of MANIFEST.components) {
    const id = entry.id;
    const pascal = componentNameFromId(id);

    for (const target of ['html', 'astro', 'react']) {
      const bundle = pullComponent(
        { id, target, includeTokens: true, withProvenance: true },
        TOKENS,
        ROOT,
      );
      assert.ok(bundle.markup && bundle.markup.trim().length > 0, `${id} (${target}) produced empty markup`);
      assert.match(bundle.markup, /@videsign-provenance/, `${id} (${target}) missing provenance header`);
      assert.ok(bundle.markup.includes(`id="${id}"`), `${id} (${target}) provenance missing id`);
      assert.ok(bundle.markup.includes(`adr="${entry.adr}"`), `${id} (${target}) provenance missing ADR`);
      assert.equal(bundle.cliCommand, `npx videsign pull ${id} --target ${target}`);
      assert.equal(bundle.lifecycle.idempotent, true);

      for (const dep of [...bundle.cssDeps, ...bundle.jsDeps]) {
        assertDepExists(dep, `${id} (${target})`);
      }

      // Zero external http(s) asset loads
      assert.doesNotMatch(
        bundle.markup,
        /<(?:img|script|iframe|source|video|audio|embed)\b[^>]*\b(?:src|srcset)\s*=\s*["']https?:\/\//i,
        `${id} (${target}) contains external asset src`,
      );
      assert.doesNotMatch(
        bundle.markup,
        /<link\b[^>]*\bhref\s*=\s*["']https?:\/\//i,
        `${id} (${target}) contains external stylesheet link`,
      );
      assert.doesNotMatch(
        bundle.markup,
        /url\(\s*["']?https?:\/\//i,
        `${id} (${target}) contains external CSS url()`,
      );

      if (target === 'astro') {
        assert.match(bundle.markup, /^---/, `${id} astro must start with frontmatter fence`);
        assert.match(bundle.markup, /export interface Props/, `${id} astro missing typed Props`);
        assert.match(bundle.markup, /<slot\s*\/>/, `${id} astro missing <slot />`);
      }

      if (target === 'react') {
        assert.ok(bundle.markup.includes(`export function ${pascal}(`), `${id} react missing export function ${pascal}`);
        assert.ok(bundle.markup.includes(`export interface ${pascal}Props`), `${id} react missing Props interface`);
        assert.doesNotMatch(bundle.markup, /<!--/, `${id} react leaked raw HTML comment`);
        for (const tag of openingTagSlice(bundle.markup)) {
          assert.doesNotMatch(tag, FORBIDDEN_JSX_ATTR_RE, `${id} react leaked raw HTML/SVG attr in: ${tag}`);
          assert.doesNotMatch(tag, /\sstyle\s*=\s*["']/, `${id} react leaked string style attr in: ${tag}`);
        }
      }
    }
  }
});

test('pull-adapter converts inline styles, boolean checked, and text-node braces accurately', () => {
  assert.equal(parseInlineStyleToJsx('max-width: 320px; --vi-gap: 8px;'), "{{ maxWidth: '320px', '--vi-gap': '8px' }}");
  const jsx = convertHtmlToJsxMarkup(
    '<div style="background-color: transparent; z-index: 2"><input type="checkbox" checked><pre>{"ok":true}</pre></div>',
    { injectStateProps: false },
  );
  assert.ok(jsx.includes("style={{ backgroundColor: 'transparent', zIndex: '2' }}"));
  assert.ok(jsx.includes('defaultChecked />'));
  assert.ok(jsx.includes("{'{'}\"ok\":true{'}'}"));
});

test('pullKit deduplicates CSS/JS imports across website, docs, and workspace starter kits', () => {
  for (const surface of Object.keys(SURFACE_KITS)) {
    for (const target of ['html', 'astro', 'react']) {
      const kit = pullKit({ surface, target, palette: 'wisteria', includeTokens: true, withProvenance: true }, TOKENS, ROOT);
      assert.equal(kit.schemaVersion, 'videsign.pull-kit/v1');
      assert.equal(kit.surface, surface);
      assert.equal(kit.target, target);
      assert.equal(kit.palette, 'wisteria');
      assert.equal(kit.components.length, SURFACE_KITS[surface].length);
      assert.equal(kit.cssDeps.length, new Set(kit.cssDeps).size, `${surface}/${target} duplicate cssDeps`);
      assert.equal(kit.jsDeps.length, new Set(kit.jsDeps).size, `${surface}/${target} duplicate jsDeps`);
      assert.ok(kit.cssTokensBlock.includes(':root {'));
      assert.ok(kit.slotLayoutNotes.length >= kit.components.length + 1);
      for (const comp of kit.components) {
        assert.match(comp.markup, /@videsign-provenance/);
      }
    }
  }
});

test('videsign CLI handles search, pull --out, kit --out, and audit cleanly', () => {
  const searchRes = runCli(['search', 'approval', '--sub-facet', 'governance-gates', '--json'], ROOT);
  assert.equal(searchRes.exitCode, 0, searchRes.stderr);
  const parsedSearch = JSON.parse(searchRes.stdout);
  assert.ok(parsedSearch.results.some((r) => r.id === 'owner-approval-gate'));

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'videsign-cli-'));
  try {
    const pullOut = path.join(tmpDir, 'single');
    const pullRes = runCli(['pull', 'canvas-atmosphere-backdrop', '--target', 'astro', '--out', pullOut], ROOT);
    assert.equal(pullRes.exitCode, 0, pullRes.stderr);
    assert.ok(fs.existsSync(path.join(pullOut, 'CanvasAtmosphereBackdrop.astro')));
    assert.ok(fs.existsSync(path.join(pullOut, 'canvas-atmosphere-backdrop.tokens.css')));

    const kitOut = path.join(tmpDir, 'kit');
    const kitRes = runCli(['kit', 'website', '--target', 'react', '--palette', 'yarrow', '--out', kitOut], ROOT);
    assert.equal(kitRes.exitCode, 0, kitRes.stderr);
    assert.ok(fs.existsSync(path.join(kitOut, 'HeroBillboard.tsx')));
    assert.ok(fs.existsSync(path.join(kitOut, 'imports.txt')));
    assert.ok(fs.existsSync(path.join(kitOut, 'kit.manifest.json')));

    const cleanAudit = runCli(['audit', kitOut], ROOT);
    assert.equal(cleanAudit.exitCode, 0, cleanAudit.stderr);

    // Inject ADR violations and verify audit fails closed
    fs.writeFileSync(
      path.join(kitOut, 'BadComponent.tsx'),
      '<div className="shadow-sm w-[15px] min-h-screen" style="color: red" data-x="--vi-colors-fake-token">Bad — dash</div>\n',
      'utf-8',
    );
    const badAudit = runCli(['audit', kitOut, '--json'], ROOT);
    assert.equal(badAudit.exitCode, 1);
    const badReport = JSON.parse(badAudit.stdout);
    const rules = new Set(badReport.findings.map((f) => f.rule));
    assert.ok(rules.has('ADR-001'));
    assert.ok(rules.has('no-arbitrary-value'));
    assert.ok(rules.has('ADR-025'));
    assert.ok(rules.has('ADR-029'));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
