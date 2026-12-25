'use strict';

/**
 * 3D avatar canon contract (ADR-030): text only, colours equal to their sources,
 * and the legibility figures in the README stay true. File-format rules live with
 * canon/avatar/avatar-format.json and its own test.
 */

const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');

const { contrastRatio, parseOpaqueColour } = require('../lib/contrast');
const { parseFrontMatter } = require('../scripts/generate-tokens');

const ROOT = path.join(__dirname, '..');
const AVATAR = path.join(ROOT, 'canon', 'avatar');
const read = (...parts) => fs.readFileSync(path.join(ROOT, ...parts), 'utf8');

const README = read('canon', 'avatar', 'README.md');
const CHECKLIST = read('canon', 'avatar', 'reviewer-checklist.md');
const COLORS = parseFrontMatter(read('DESIGN.md')).colors;
const PALETTE = JSON.parse(read('canon', 'vwxyz', 'palette.json'));
const INK = PALETTE.shared.lineart;

const FORMAT = JSON.parse(read('canon', 'avatar', 'avatar-format.json'));
const NAMES = Object.keys(PALETTE.vi);
const SKIN = PALETTE.shared.skin;
/** Lit tone of black cloth on the 3D figures. Its shadow is the palette blazer. */
const CLOTH = '#232126';

/** Token value as an eight-bit sRGB hex. Some tokens are written in OKLCH. */
const hexOf = (name) => `#${parseOpaqueColour(COLORS[name])
  .map((channel) => Math.round(channel).toString(16).padStart(2, '0')).join('').toUpperCase()}`;

/** The shadow rule of README section 2: scale lightness and chroma and turn the hue in OKLCH. */
function shadowOf(hex, lightness, chroma, turn) {
  const [r, g, b] = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = lightness * (0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s);
  const a0 = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const b0 = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  const C = chroma * Math.hypot(a0, b0);
  const H = Math.atan2(b0, a0) + (turn * Math.PI) / 180;
  const A = C * Math.cos(H);
  const B = C * Math.sin(H);
  const l3 = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
  const m3 = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
  const s3 = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
  return `#${[
    4.0767416621 * l3 - 3.3077115913 * m3 + 0.2309699292 * s3,
    -1.2684380046 * l3 + 2.6097574011 * m3 - 0.3413193965 * s3,
    -0.0041960863 * l3 - 0.7034186147 * m3 + 1.707614701 * s3,
  ].map((v) => Math.min(1, Math.max(0, v)))
    .map((v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055))
    .map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('').toUpperCase()}`;
}
const shade = (hex) => shadowOf(hex, 0.84, 1, 0);
const SKIN_SHADE = shadowOf(SKIN, 0.86, 1.8, -14);

test('canon/avatar holds text files only', () => {
  for (const entry of fs.readdirSync(AVATAR, { withFileTypes: true })) {
    assert.ok(entry.isFile(), `${entry.name} is not a plain file`);
    assert.match(entry.name, /\.(md|json)$/);
    assert.doesNotMatch(fs.readFileSync(path.join(AVATAR, entry.name), 'utf8'), /;base64,/);
  }
});

test('git ignores built avatars and Blender files', () => {
  for (const ext of ['vrm', 'glb', 'gltf', 'blend', 'blend1']) {
    execFileSync('git', ['check-ignore', '-q', `canon/avatar/sample.${ext}`], { cwd: ROOT });
  }
});

test('every token reference and line colour carries its current hex', () => {
  const refs = [...README.matchAll(/`\{colors\.([a-z0-9-]+)\}` `(#[0-9A-F]{6})`/g)];
  assert.equal(refs.length, 3);
  for (const [, key, hex] of refs) assert.equal(hexOf(key), hex, key);
  assert.equal(README.match(/Uniform line `(#[0-9A-F]{6})`/)[1], INK);
});

test('the shadow table holds palette colours and follows its written rule', () => {
  const rows = new Map([...README.matchAll(/^\| ([^|]+) \| `(#[0-9A-F]{6})` \| `(#[0-9A-F]{6})` \|$/gm)]
    .map(([, part, lit, shadow]) => [part, [lit, shadow]]));
  const title = (name) => name[0].toUpperCase() + name.slice(1);
  const expected = new Map([
    ['Skin', [SKIN, SKIN_SHADE]],
    ['Shirt', [PALETTE.shared.shirt, shade(PALETTE.shared.shirt)]],
    ['Black cloth', [CLOTH, PALETTE.shared.blazer]],
    ...NAMES.map((name) => [`Hair, ${title(name)}`, [PALETTE.vi[name].hair, shade(PALETTE.vi[name].hair)]]),
  ]);
  assert.deepEqual(rows, expected);
});

test('the README names the dark line the format allows, and it is darker than the cloth shadow', () => {
  const dark = FORMAT.materials.outline.dark_color;
  assert.ok(README.includes(`the line is \`${dark}\``));
  const onWhite = (hex) => contrastRatio(hex, '#FFFFFF');
  assert.ok(onWhite(INK) < onWhite(PALETTE.shared.blazer) && onWhite(PALETTE.shared.blazer) < onWhite(dark));
});

test('the legibility table matches the computed contrast', () => {
  const { shirt } = PALETTE.shared;
  const colours = [INK, SKIN, SKIN_SHADE, shirt, CLOTH,
    ...NAMES.map((name) => PALETTE.vi[name].hair), ...NAMES.map((name) => PALETTE.vi[name].trim)];
  for (const label of ['Light', 'Dark', 'Hard']) {
    const row = README.split('\n').find((line) => line.startsWith(`| ${label}, `));
    const cells = row.split('|').slice(1, -1).map((cell) => cell.trim());
    const desktop = cells[0].match(/#[0-9A-F]{6}/)[0];
    const stated = cells.slice(1).join(', ').split(', ').map(Number);
    assert.deepEqual(stated, colours.map((hex) => Number(contrastRatio(hex, desktop).toFixed(2))), label);
  }
});

test('the line or the lit skin clears 3:1 on every grey desktop', () => {
  let lowest = Infinity;
  for (let level = 0; level <= 255; level += 1) {
    const desktop = [level, level, level];
    lowest = Math.min(lowest, Math.max(contrastRatio(INK, desktop), contrastRatio(SKIN, desktop)));
  }
  assert.ok(lowest >= 3, `lowest ${lowest}`);
  assert.match(README, new RegExp(`The lowest case is ${lowest.toFixed(2).replace('.', '\\.')}\\.`));
});

test('the README lists every expression the format requires, and only known names', () => {
  const section = README.slice(README.indexOf('## 3. Expressions'), README.indexOf('## 4.'));
  const listed = [...section.matchAll(/^\| (?:Emotions|Eyes|Speech) \| (.+) \|$/gm)]
    .flatMap(([, cell]) => [...cell.matchAll(/`([A-Za-z]+)`/g)].map((match) => match[1]));
  const { vocabulary, states, visemes, blink, controls } = FORMAT.expressions;
  const entries = [...Object.values(vocabulary.map), ...Object.values(states.map)].filter((entry) => entry.name);
  const speech = Object.values(visemes.map);
  const known = new Set([...entries.map((entry) => entry.name), ...speech, ...blink.required, ...blink.optional]);
  assert.equal(new Set(listed).size, 22);
  assert.equal(listed.length, 22);
  for (const name of listed) assert.ok(known.has(name), name);
  for (const name of [...entries.filter((entry) => entry.required).map((entry) => entry.name), ...speech, ...blink.required]) {
    assert.ok(listed.includes(name), `${name} is required and not listed`);
  }
  for (const name of Object.keys(controls.map)) assert.ok(section.includes(`\`${name}\``), name);
});

test('the measured figures fit the canon limits', () => {
  const rows = README.split('\n').filter((line) => /^\| \w+ \| [\d.]+ MB \|/.test(line))
    .map((line) => line.split('|').slice(2, -1).map((cell) => Number(cell.replace(/[ ,MB]/g, ''))));
  assert.equal(rows.length, NAMES.length);
  const { file_bytes: bytes, triangles, draw_calls: draws, spring_joints: springs } = FORMAT.limits.values;
  for (const [megabytes, counted, drawn, calls, joints] of rows) {
    assert.ok(megabytes * 1e6 <= bytes.canon && counted <= triangles.canon && counted < drawn);
    assert.ok(calls <= draws.canon && joints <= springs.canon);
  }
});

test('checklist ids are unique and run in order', () => {
  const ids = [...CHECKLIST.matchAll(/^\| ([A-E])(\d+) \|/gm)].map((match) => [match[1], Number(match[2])]);
  assert.ok(ids.length >= 25);
  const next = {};
  for (const [group, number] of ids) {
    next[group] = (next[group] || 0) + 1;
    assert.equal(number, next[group], `${group}${number}`);
  }
});

test('ADR-030 is recorded as proposed', () => {
  const skill = read('SKILL.md');
  const adr = skill.slice(skill.indexOf('## ADR-030:'));
  assert.match(adr, /^## ADR-030: 3D avatar canon for the five personas\n\n\*\*Status\*\*: Proposed \(awaiting owner ratification\)/);
  assert.match(README, /Proposed \(awaiting owner ratification, ADR-030\)/);
});

test('the character canon, the generation pack and the figures agree on proportions and dress', () => {
  const canon = read('canon', 'vwxyz', 'README.md');
  const pack = JSON.parse(read('pipeline', 'templates', 'generation-pack.json'));
  const range = /(\d\.\d) to (\d\.\d) heads tall/;
  const [, low, high] = canon.match(new RegExp(`Chibi proportions \\| About ${range.source}`));
  const heads = NAMES.map((name) => {
    const row = README.match(new RegExp(`^\\| ${name} \\|.*\\| (\\d\\.\\d) \\|$`, 'im'));
    assert.ok(row, name);
    return Number(row[1]);
  });
  assert.equal(Math.min(...heads), Number(low));
  assert.equal(Math.max(...heads), Number(high));
  assert.deepEqual(pack.family_constants.proportions_chibi.match(range).slice(1), [low, high]);

  for (const place of ['front edge', 'hem']) {
    assert.match(canon, new RegExp(`signature piping on [^.]*\\b${place}\\b`), place);
    assert.match(pack.family_constants.blazer, new RegExp(`piping on [^;]*\\b${place}\\b`), place);
  }
  assert.match(canon, /\| Xylia \| Black pleated skirt, above the knee \|/);
  assert.equal(pack.vis.xylia.lower_body.lower_body, 'Black pleated skirt, above the knee');
});
