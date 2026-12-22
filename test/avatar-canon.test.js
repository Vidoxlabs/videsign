'use strict';

/**
 * 3D avatar canon contract (ADR-029): text only, colours equal to their sources,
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
const { deltaE00Hex } = require('../scripts/lib/ciede2000');

const ROOT = path.join(__dirname, '..');
const AVATAR = path.join(ROOT, 'canon', 'avatar');
const read = (...parts) => fs.readFileSync(path.join(ROOT, ...parts), 'utf8');

const README = read('canon', 'avatar', 'README.md');
const CHECKLIST = read('canon', 'avatar', 'reviewer-checklist.md');
const COLORS = parseFrontMatter(read('DESIGN.md')).colors;
const PALETTE = JSON.parse(read('canon', 'vwxyz', 'palette.json'));
const INK = PALETTE.shared.lineart;

/** Token value as an eight-bit sRGB hex. Some tokens are written in OKLCH. */
const hexOf = (name) => `#${parseOpaqueColour(COLORS[name])
  .map((channel) => Math.round(channel).toString(16).padStart(2, '0')).join('').toUpperCase()}`;

const BODY = [JSON.parse(read('brand', 'tokens.json'))['brand-field-light'], hexOf('surface-plugin-attention-bg-light')];
const JACKET = [hexOf('border-graph-cluster-light'), hexOf('border-entity-concept-light')];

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

test('every token reference in the avatar canon carries its current hex', () => {
  const refs = [...README.matchAll(/`\{colors\.([a-z0-9-]+)\}` `(#[0-9A-F]{6})`/g)];
  assert.ok(refs.length >= 10, `found ${refs.length} references`);
  for (const [, key, hex] of refs) assert.equal(hexOf(key), hex, key);
  assert.equal(README.match(/`shared\.lineart` `(#[0-9A-F]{6})`/)[1], INK);
  assert.equal(README.match(/`brand-field-light` `(#[0-9A-F]{6})`/)[1], BODY[0]);
});

test('the legibility table matches the computed contrast', () => {
  const fills = [...BODY, ...JACKET, hexOf('border-graph-line-base'), hexOf('border-graph-line-light')];
  for (const label of ['Dark', 'Hard']) {
    const row = README.split('\n').find((line) => line.startsWith(`| ${label}, `));
    const cells = row.split('|').slice(1, -1).map((cell) => cell.trim());
    const desktop = cells[0].match(/#[0-9A-F]{6}/)[0];
    const stated = cells.slice(1).join(', ').split(', ').map(Number);
    const actual = [INK, ...fills].map((hex) => Number(contrastRatio(hex, desktop).toFixed(2)));
    assert.deepEqual(stated, actual, label);
  }
});

test('the outline or the body clears 3:1 on every grey desktop', () => {
  let lowest = Infinity;
  for (let level = 0; level <= 255; level += 1) {
    const desktop = [level, level, level];
    for (const fill of BODY) {
      lowest = Math.min(lowest, Math.max(contrastRatio(INK, desktop), contrastRatio(fill, desktop)));
    }
  }
  assert.ok(lowest >= 3, `lowest ${lowest}`);
  assert.match(README, new RegExp(`The lowest case is ${lowest.toFixed(2).replace('.', '\\.')}\\.`));
});

test('the jacket is no persona colour and no status colour', () => {
  const personas = Object.values(PALETTE.vi).flatMap((vi) => [vi.signature, vi.secondary]);
  const status = Object.keys(COLORS).filter((key) => key.startsWith('status-indicator-')).map(hexOf);
  const closest = (hex, others) => Math.min(...others.map((other) => deltaE00Hex(hex, other))).toFixed(1);
  const stated = README.match(/colour is ΔE00 ([\d.]+) away from the lit green and ([\d.]+) from its shadow.*closest status colour is ([\d.]+) away/);
  assert.ok(stated, 'README states the distances');
  assert.deepEqual(stated.slice(1), [closest(JACKET[0], personas), closest(JACKET[1], personas), closest(JACKET[0], status)]);
  for (const distance of stated.slice(1)) assert.ok(Number(distance) >= 20, distance);
});

test('checklist ids are unique and run in order', () => {
  const ids = [...CHECKLIST.matchAll(/^\| ([A-E])(\d+) \|/gm)].map((match) => [match[1], Number(match[2])]);
  assert.ok(ids.length >= 30);
  const next = {};
  for (const [group, number] of ids) {
    next[group] = (next[group] || 0) + 1;
    assert.equal(number, next[group], `${group}${number}`);
  }
});

test('ADR-029 is recorded as proposed', () => {
  const skill = read('SKILL.md');
  const adr = skill.slice(skill.indexOf('## ADR-029:'));
  assert.match(adr, /^## ADR-029: 3D avatar canon and neutral default avatar\n\n\*\*Status\*\*: Proposed \(awaiting owner ratification\)/);
  assert.match(README, /Proposed \(awaiting owner ratification, ADR-029\)/);
});
