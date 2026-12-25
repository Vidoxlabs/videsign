'use strict';

/**
 * Avatar format contract: canon/avatar/avatar-format.json agrees with the
 * persona vocabulary and palette, the manifest schema accepts a complete
 * record, and scripts/avatar-tool.js passes a conforming file and fails
 * closed on malformed or hostile ones. Every GLB is built in memory, so no
 * binary fixture is committed.
 */

const { test } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const zlib = require('zlib');

const { checkAvatar, loadContract, RULE_IDS } = require('../scripts/avatar-tool');
const { validate } = require('../scripts/lib/canon-validate');

const ROOT = path.join(__dirname, '..');
const TOOL = path.join(ROOT, 'scripts', 'avatar-tool.js');
const readJson = (rel) => JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'));
const contract = readJson('canon/avatar/avatar-format.json');
const schema = readJson('canon/avatar/avatar-manifest.schema.json');
const vocabulary = readJson('canon/vwxyz/vocabulary.json');
const palette = readJson('canon/vwxyz/palette.json');

const TOON = contract.materials.toon_extension;
const VRM = contract.container.vrm_extension;
const limit = (key, profile = 'canon') => contract.limits.values[key][profile];

/* ---------- in-memory fixture ---------- */

function pngBytes(width, height) {
  const table = Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  const crc = (buf) => {
    let c = 0xffffffff;
    for (const byte of buf) c = table[(c ^ byte) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type, body) => {
    const out = Buffer.alloc(12 + body.length);
    out.writeUInt32BE(body.length, 0);
    out.write(type, 4, 'ascii');
    body.copy(out, 8);
    out.writeUInt32BE(crc(out.subarray(4, 8 + body.length)), 8 + body.length);
    return out;
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(width, 0);
  head.writeUInt32BE(height, 4);
  head.set([8, 6, 0, 0, 0], 8);
  const rows = Buffer.alloc((width * 4 + 1) * height, 0);
  return Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', head),
    chunk('IDAT', zlib.deflateSync(rows)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function jpegHeader(width, height) {
  const start = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 16, ...Buffer.from('JFIF'), 0, 1, 1, 0, 0, 1, 0, 1, 0, 0]);
  const frame = Buffer.from([0xff, 0xc0, 0, 11, 8, 0, 0, 0, 0, 1, 1, 17, 0, 0xff, 0xd9]);
  const out = Buffer.concat([start, frame]);
  out.writeUInt16BE(height, 25);
  out.writeUInt16BE(width, 27);
  return out;
}

const BONES = {
  hips: [0, 0.8, 0],
  spine: [0, 0.9, 0],
  chest: [0, 1.0, 0],
  neck: [0, 1.2, 0],
  head: [0, 1.25, 0],
  leftShoulder: [0.05, 1.15, 0],
  leftUpperArm: [0.12, 1.15, 0],
  leftLowerArm: [0.35, 1.15, 0],
  leftHand: [0.55, 1.15, 0],
  rightShoulder: [-0.05, 1.15, 0],
  rightUpperArm: [-0.12, 1.15, 0],
  rightLowerArm: [-0.35, 1.15, 0],
  rightHand: [-0.55, 1.15, 0],
  leftUpperLeg: [0.08, 0.78, 0],
  leftLowerLeg: [0.08, 0.42, 0],
  leftFoot: [0.08, 0.06, 0],
  leftToes: [0.08, 0.02, 0.1],
  rightUpperLeg: [-0.08, 0.78, 0],
  rightLowerLeg: [-0.08, 0.42, 0],
  rightFoot: [-0.08, 0.06, 0],
  rightToes: [-0.08, 0.02, 0.1],
};

function boneAbove(name) {
  let above = contract.humanoid.attached_to[name];
  while (above && !BONES[above]) above = contract.humanoid.attached_to[above];
  return above;
}

const linear = (hex) => [1, 3, 5].map((at) => {
  const c = Number.parseInt(hex.slice(at, at + 2), 16) / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
});

/** Targets a passing avatar needs: [expression name, preset or custom]. */
function requiredExpressions() {
  const wanted = new Map();
  for (const name of contract.expressions.blink.required) wanted.set(name, 'preset');
  for (const name of Object.values(contract.expressions.visemes.map)) wanted.set(name, 'preset');
  for (const group of [contract.expressions.vocabulary.map, contract.expressions.states.map]) {
    for (const entry of Object.values(group)) if (entry.required) wanted.set(entry.name, entry.kind);
  }
  return wanted;
}

/** Build a small conforming avatar as { json, bin }, ready to be damaged. */
function buildAvatar() {
  const parts = [];
  let size = 0;
  const json = {
    asset: { version: '2.0', generator: 'avatar-format test' },
    scene: 0,
    scenes: [{ nodes: [] }],
    nodes: [],
    meshes: [],
    skins: [],
    accessors: [],
    bufferViews: [],
    buffers: [],
    images: [],
    textures: [],
    materials: [],
    extensionsUsed: [VRM, TOON, 'KHR_materials_unlit', 'VRMC_springBone', 'VRMC_node_constraint'],
    extensions: {},
  };
  const view = (bytes) => {
    const pad = (4 - (bytes.length % 4)) % 4;
    json.bufferViews.push({ buffer: 0, byteOffset: size, byteLength: bytes.length });
    parts.push(bytes, Buffer.alloc(pad));
    size += bytes.length + pad;
    return json.bufferViews.length - 1;
  };
  const accessor = (typed, type, components, extra = {}) => {
    const componentType = { Float32Array: 5126, Uint16Array: 5123, Uint8Array: 5121 }[typed.constructor.name];
    json.accessors.push({
      bufferView: view(Buffer.from(typed.buffer)),
      componentType,
      type,
      count: typed.length / components,
      ...extra,
    });
    return json.accessors.length - 1;
  };

  const names = Object.keys(BONES);
  names.forEach((name, index) => {
    const above = boneAbove(name);
    const base = above ? BONES[above] : [0, 0, 0];
    json.nodes.push({ name, translation: BONES[name].map((v, axis) => v - base[axis]) });
    if (above) {
      const node = json.nodes[names.indexOf(above)];
      (node.children = node.children || []).push(index);
    }
  });
  const inverse = new Float32Array(names.length * 16);
  names.forEach((name, index) => {
    [0, 5, 10, 15].forEach((at) => { inverse[index * 16 + at] = 1; });
    BONES[name].forEach((v, axis) => { inverse[index * 16 + 12 + axis] = -v; });
  });
  json.skins.push({
    joints: names.map((_, index) => index),
    inverseBindMatrices: accessor(inverse, 'MAT4', 16),
  });

  const boxIndices = new Uint16Array([
    0, 2, 1, 1, 2, 3, 4, 5, 6, 5, 7, 6, 0, 1, 4, 1, 5, 4,
    2, 6, 3, 3, 6, 7, 0, 4, 2, 2, 4, 6, 1, 3, 5, 3, 7, 5,
  ]);
  const box = (min, max, bone, material, targets) => {
    const position = new Float32Array(24);
    const normal = new Float32Array(24);
    const uv = new Float32Array(16);
    const joints = new Uint8Array(32);
    const weights = new Float32Array(32);
    for (let v = 0; v < 8; v += 1) {
      const corner = [v & 1, (v >> 1) & 1, (v >> 2) & 1];
      corner.forEach((side, axis) => {
        position[v * 3 + axis] = side ? max[axis] : min[axis];
        normal[v * 3 + axis] = (side ? 1 : -1) / Math.sqrt(3);
      });
      joints[v * 4] = names.indexOf(bone);
      weights[v * 4] = 1;
    }
    const primitive = {
      attributes: {
        POSITION: accessor(position, 'VEC3', 3, { min, max }),
        NORMAL: accessor(normal, 'VEC3', 3),
        TEXCOORD_0: accessor(uv, 'VEC2', 2),
        JOINTS_0: accessor(joints, 'VEC4', 4),
        WEIGHTS_0: accessor(weights, 'VEC4', 4),
      },
      indices: accessor(boxIndices, 'SCALAR', 1),
      material,
    };
    if (targets) {
      primitive.targets = targets.map((_, index) => {
        const delta = new Float32Array(24);
        delta[index % 24] = 0.01;
        return { POSITION: accessor(delta, 'VEC3', 3, { min: [0, 0, 0], max: [0.01, 0.01, 0.01] }) };
      });
    }
    json.meshes.push({ primitives: [primitive] });
    json.nodes.push({ mesh: json.meshes.length - 1, skin: 0 });
    json.scenes[0].nodes.push(json.nodes.length - 1);
    return json.nodes.length - 1;
  };

  json.scenes[0].nodes.push(0);
  json.images.push({ mimeType: 'image/png', bufferView: view(pngBytes(8, 8)) });
  json.textures.push({ source: 0 });
  const toon = (outlined) => ({
    pbrMetallicRoughness: { baseColorFactor: [1, 1, 1, 1], baseColorTexture: { index: 0 } },
    extensions: {
      [TOON]: {
        specVersion: contract.materials.toon_spec_version,
        shadeColorFactor: [0.5, 0.4, 0.4],
        shadingToonyFactor: contract.materials.shading_toony_factor.min,
        outlineWidthMode: outlined ? 'screenCoordinates' : 'none',
        outlineWidthFactor: outlined ? 0.004 : 0,
        outlineColorFactor: linear(palette.shared.lineart),
        outlineLightingMixFactor: 0,
      },
    },
  });
  json.materials.push(toon(true), toon(false));

  const wanted = [...requiredExpressions().entries()];
  box([-0.2, 0, -0.1], [0.2, 1.2, 0.1], 'hips', 0);
  const face = box([-0.12, 1.2, -0.12], [0.12, 1.5, 0.12], 'head', 1, wanted);

  // Two tail nodes with a spring, and one twist helper with a constraint.
  const tail = json.nodes.length;
  json.nodes.push({ name: 'tail', translation: [0, 0, -0.1], children: [tail + 1] });
  json.nodes.push({ name: 'tail-tip', translation: [0, -0.1, -0.1] });
  json.nodes[0].children.push(tail);
  json.extensions.VRMC_springBone = {
    specVersion: '1.0',
    colliders: [{ node: 0, shape: { sphere: { radius: 0.1 } } }],
    colliderGroups: [{ colliders: [0] }],
    springs: [{ joints: [{ node: tail }, { node: tail + 1 }], colliderGroups: [0] }],
  };
  json.nodes.push({
    name: 'twist',
    extensions: {
      VRMC_node_constraint: { specVersion: '1.0', constraint: { roll: { source: names.indexOf('leftHand'), rollAxis: 'X' } } },
    },
  });
  json.nodes[names.indexOf('leftLowerArm')].children.push(tail + 2);

  const expressions = { preset: {}, custom: {} };
  wanted.forEach(([name, kind], index) => {
    expressions[kind][name] = { morphTargetBinds: [{ node: face, index, weight: 1 }] };
  });
  expressions.custom.wink.overrideBlink = 'block';
  json.extensions[VRM] = {
    specVersion: contract.container.vrm_spec_version,
    humanoid: { humanBones: Object.fromEntries(names.map((name, node) => [name, { node }])) },
    expressions,
    meta: {
      name: 'Test figure',
      version: '1',
      authors: ['Test author'],
      copyrightInformation: 'Test only',
      licenseUrl: contract.license.license_url,
      avatarPermission: 'onlyAuthor',
      commercialUsage: 'personalNonProfit',
      creditNotation: 'required',
      modification: 'prohibited',
      ...Object.fromEntries(contract.license.booleans.map((field) => [field, false])),
    },
  };
  json.buffers.push({ byteLength: size });
  return { json, bin: Buffer.concat(parts) };
}

function encode(json, bin, options = {}) {
  let text = Buffer.from(options.text === undefined ? JSON.stringify(json) : options.text);
  text = Buffer.concat([text, Buffer.alloc((4 - (text.length % 4)) % 4, 0x20)]);
  const chunk = (type, body) => {
    const head = Buffer.alloc(8);
    head.writeUInt32LE(body.length, 0);
    head.writeUInt32LE(type, 4);
    return Buffer.concat([head, body]);
  };
  const body = Buffer.concat([chunk(0x4e4f534a, text), ...(bin ? [chunk(0x004e4942, bin)] : [])]);
  const head = Buffer.alloc(12);
  head.write('glTF', 0, 'ascii');
  head.writeUInt32LE(options.version || 2, 4);
  head.writeUInt32LE(12 + body.length, 8);
  return Buffer.concat([head, body]);
}

function run(change, profile = 'canon') {
  const avatar = buildAvatar();
  const replaced = change ? change(avatar.json, avatar.bin, avatar) : undefined;
  return checkAvatar(Buffer.isBuffer(replaced) ? replaced : encode(avatar.json, avatar.bin), { profile });
}

const failed = (report) => report.results.filter((r) => r.status === 'FAIL').map((r) => r.id);

/* ---------- contract ---------- */

test('the contract covers the whole vocabulary and nothing else', () => {
  const { visemes, vocabulary: words, states, presets } = contract.expressions;
  assert.deepEqual(Object.keys(visemes.map).sort(), [...vocabulary.viseme].sort());
  assert.deepEqual(Object.keys(words.map).sort(), [...vocabulary.expression].sort());
  for (const slug of Object.keys(states.map)) assert.ok(vocabulary.state.includes(slug), slug);
  for (const [slug, entry] of [...Object.entries(words.map), ...Object.entries(states.map)]) {
    if (entry.kind === 'preset') assert.ok(presets.includes(entry.name), slug);
    else if (entry.kind === 'custom') assert.ok(!presets.includes(entry.name) && entry.name === slug, slug);
    else assert.equal(entry.kind, 'rest', slug);
  }
});

test('visemes map to the sounds the VRM specification gives', () => {
  assert.deepEqual(contract.expressions.visemes.map, { a: 'aa', e: 'ee', i: 'ih', o: 'oh', u: 'ou' });
});

test('the full vocabulary fits in the morph target limit', () => {
  const names = new Set([...contract.expressions.blink.required, ...contract.expressions.blink.optional]);
  Object.values(contract.expressions.visemes.map).forEach((name) => names.add(name));
  for (const group of ['vocabulary', 'states']) {
    Object.values(contract.expressions[group].map).forEach((entry) => entry.name && names.add(entry.name));
  }
  assert.ok(names.size <= limit('morph_targets'), `${names.size}`);
});

test('bone lists agree with each other', () => {
  const { required, recommended, attached_to: holders, attachment_required: strict } = contract.humanoid;
  assert.equal(required.length, 15);
  assert.equal(Object.keys(holders).length + 1, 55);
  for (const bone of [...required, ...recommended.bones, ...strict]) {
    assert.ok(bone === 'hips' || holders[bone], bone);
  }
  for (const holder of Object.values(holders)) assert.ok(holder === 'hips' || holders[holder], holder);
});

test('every rule in the contract has a check, every limit a rule, and canon is never looser', () => {
  assert.deepEqual(contract.rules.map((rule) => rule.id).sort(), [...RULE_IDS].sort());
  assert.deepEqual(
    contract.rules.filter((rule) => rule.limit).map((rule) => rule.limit).sort(),
    Object.keys(contract.limits.values).sort(),
  );
  for (const [key, entry] of Object.entries(contract.limits.values)) {
    assert.ok(entry.canon <= entry.import && entry.why, key);
  }
});

test('the contract leaves the licence values open and adds no dash characters', () => {
  assert.match(contract.license.values_decision, /^Open\./);
  for (const rel of ['canon/avatar/avatar-format.json', 'canon/avatar/avatar-manifest.schema.json']) {
    assert.doesNotMatch(fs.readFileSync(path.join(ROOT, rel), 'utf8'), /[\u2013\u2014]/, rel);
  }
});

test('the checker follows the contract file, not numbers of its own', () => {
  const changed = structuredClone(contract);
  changed.limits.values.triangles.canon = 1;
  const { json, bin } = buildAvatar();
  assert.deepEqual(failed(checkAvatar(encode(json, bin), { contract: changed })), ['triangles', 'ground-height']);
});

test('a contract that does not match the checker is refused', () => {
  const missing = structuredClone(contract);
  missing.rules.pop();
  assert.throws(() => checkAvatar(Buffer.alloc(0), { contract: missing }), /contract/);
  assert.throws(() => loadContract(path.join(ROOT, 'package.json')), /contract/);
});

/* ---------- conforming files ---------- */

test('a conforming avatar passes every rule in both profiles', () => {
  for (const profile of ['canon', 'import']) {
    const report = run(null, profile);
    assert.deepEqual(report.results.filter((r) => r.status !== 'PASS'), [], profile);
    assert.equal(report.ok, true);
  }
  const report = run();
  assert.deepEqual(report.results.map((r) => r.id), contract.rules.map((rule) => rule.id));
  assert.equal(report.readings.triangles, 24);
  assert.equal(report.readings.draw_calls, 3);
  assert.ok(Math.abs(report.readings.height_m - 1.5) < 1e-6);
});

test('missing recommended bones warn without failing', () => {
  const report = run((json) => { delete json.extensions[VRM].humanoid.humanBones.leftShoulder; });
  assert.equal(report.ok, true);
  assert.equal(report.results.find((r) => r.id === 'humanoid-recommended').status, 'WARN');
});

test('single precision rounding of a stated limit is accepted', () => {
  assert.deepEqual(failed(run((json) => { toonOf(json).shadingToonyFactor = Math.fround(contract.materials.shading_toony_factor.min); })), []);
});

test('the dark line is accepted beside the canon line, and not on its own', () => {
  const dark = linear(contract.materials.outline.dark_color);
  const beside = run((json) => {
    Object.assign(toonOf(json, 1), { outlineWidthMode: 'screenCoordinates', outlineWidthFactor: 0.004, outlineColorFactor: dark });
  });
  assert.deepEqual(failed(beside), []);
  assert.deepEqual(failed(run((json) => { toonOf(json).outlineColorFactor = dark; })), ['materials-outline']);
});

test('sparse and zero-filled accessors within limits are accepted', () => {
  const report = run((json) => {
    const target = json.meshes[1].primitives[0].targets[0];
    json.accessors[target.POSITION] = { componentType: 5126, type: 'VEC3', count: 8 };
  });
  assert.deepEqual(failed(report), []);
});

test('an unusual but safe file passes the import profile only', () => {
  const change = (json) => {
    json.materials.forEach((material) => { delete material.extensions; });
    json.extensions[VRM].expressions = {};
    json.animations = [];
    json.extensionsUsed.push('EXT_unknown_optional');
  };
  assert.deepEqual(failed(run(change, 'import')), []);
  assert.deepEqual(failed(run(change)), [
    'extensions', 'expression-blink', 'expression-visemes', 'expression-emotions',
    'materials-toon', 'materials-outline', 'unused-items',
  ]);
});

/* ---------- one broken thing at a time ---------- */

const ext = (json) => json.extensions[VRM];
const toonOf = (json, index = 0) => json.materials[index].extensions[TOON];
const node = (json, name) => json.nodes.find((entry) => entry.name === name);

// [what is wrong, change, the rules that must fail (exactly)]
const BROKEN = [
  ['VRM 0.x', (j) => { j.extensions = { VRM: {} }; j.extensionsUsed = ['VRM']; }, null, 'vrm-version'],
  ['VRM 0.x beside 1.0', (j) => { j.extensions.VRM = {}; j.extensionsUsed.push('VRM'); }, null, 'vrm-version'],
  ['a beta VRM version', (j) => { ext(j).specVersion = '1.0-beta'; }, null, 'vrm-version'],
  ['glTF 1', (j) => { j.asset.version = '1.0'; }, null, 'vrm-version'],
  ['VRMC_vrm not declared', (j) => { j.extensionsUsed.shift(); }, null, 'vrm-version'],
  ['an external image', (j) => { j.images[0] = { uri: 'image.png' }; }, null, 'self-contained'],
  ['a data address', (j) => { j.images[0] = { uri: 'data:image/png;base64,AAAA' }; }, null, 'self-contained'],
  ['a uri hidden in an extension', (j) => { j.textures[0].extensions = { KHR_texture_transform: { uri: 'x' } }; }, null, 'self-contained'],
  ['a second buffer', (j) => { j.buffers.push({ byteLength: 4 }); }, null, 'self-contained'],
  ['an unknown required extension', (j) => { j.extensionsUsed.push('EXT_mystery'); j.extensionsRequired = ['EXT_mystery']; }, ['extensions'], null],
  ['a required extension that is not declared', (j) => { j.extensionsRequired = ['KHR_texture_transform']; }, ['extensions'], null],
  ['compressed geometry', (j) => { j.extensionsUsed.push('KHR_draco_mesh_compression'); }, ['extensions'], null],
  ['an undeclared decoder on a buffer view', (j) => { j.bufferViews[0].extensions = { EXT_meshopt_compression: {} }; }, ['extensions'], null],
  ['a node loop', (j) => { node(j, 'tail-tip').children = [0]; }, null, 'node-graph'],
  ['a node that hangs from two others', (j) => { node(j, 'tail-tip').children = [1]; }, null, 'node-graph'],
  ['a child that does not exist', (j) => { node(j, 'tail-tip').children = [9999]; }, null, 'node-graph'],
  ['no scene', (j) => { delete j.scenes; }, null, 'node-graph'],
  ['a buffer longer than its chunk', (j) => { j.buffers[0].byteLength += 64; }, null, 'buffer-bounds'],
  ['a view past the end', (j) => { j.bufferViews[0].byteLength = 1e9; }, null, 'buffer-bounds'],
  ['a negative offset', (j) => { j.bufferViews[0].byteOffset = -4; }, null, 'buffer-bounds'],
  ['an accessor past its view', (j) => { j.accessors[1].count += 1; }, null, 'buffer-bounds'],
  ['a fractional count', (j) => { j.accessors[1].count = 7.5; }, null, 'buffer-bounds'],
  ['an unknown component type', (j) => { j.accessors[1].componentType = 5130; }, null, 'buffer-bounds'],
  ['a type name from the prototype', (j) => { j.accessors[1].type = 'constructor'; }, null, 'buffer-bounds'],
  ['a sparse index out of range', (j) => { j.accessors[1].sparse = { count: 1, indices: { bufferView: 0, componentType: 5125 }, values: { bufferView: 1 } }; }, null, 'buffer-bounds'],
  ['bounds that are not a list', (j) => { j.accessors[1].min = null; }, null, 'buffer-bounds'],
  ['a node name that is not text', (j) => { j.nodes[0].name = 7; }, null, 'node-count'],
  ['a collider without a shape', (j) => { j.extensions.VRMC_springBone.colliders[0].shape = null; }, null, 'spring-bones'],
  ['a huge empty accessor', (j) => { j.accessors.push({ componentType: 5126, type: 'MAT4', count: 1e9 }); }, null, 'accessor-bytes'],
  ['an image type that does not match', (j) => { j.images[0].mimeType = 'image/jpeg'; }, null, 'images'],
  ['an image type that is not allowed', (j) => { j.images[0].mimeType = 'image/webp'; }, null, 'images'],
  ['a texture that does not exist', (j) => { j.materials[0].pbrMetallicRoughness.baseColorTexture.index = 5; }, null, 'images'],
  ['a line primitive', (j) => { j.meshes[0].primitives[0].mode = 1; }, null, 'geometry'],
  ['a mesh that does not exist', (j) => { j.nodes.find((n) => n.mesh === 1).mesh = 7; }, null, 'geometry'],
  ['a joint that does not exist', (j) => { j.skins[0].joints[3] = 4000; }, null, 'geometry'],
  ['mismatched vertex counts', (j) => { j.meshes[0].primitives[0].attributes.NORMAL = j.meshes[0].primitives[0].indices; }, null, 'geometry'],
  ['a missing hand', (j) => { delete ext(j).humanoid.humanBones.leftHand; }, null, 'humanoid-required'],
  ['one node used for two bones', (j) => { ext(j).humanoid.humanBones.leftHand.node = 0; }, null, 'humanoid-required'],
  ['a bone on a node that does not exist', (j) => { ext(j).humanoid.humanBones.leftHand.node = 1e6; }, null, 'humanoid-required'],
  ['an unknown bone', (j) => { ext(j).humanoid.humanBones.tail = { node: j.nodes.length - 2 }; }, ['humanoid-structure'], null],
  ['an upper chest without a chest', (j) => { const b = ext(j).humanoid.humanBones; b.upperChest = b.chest; delete b.chest; }, ['humanoid-structure'], null],
  ['a bind to a missing morph target', (j) => { ext(j).expressions.preset.aa.morphTargetBinds[0].index = 99; }, null, 'expression-binds'],
  ['a bind to a node without a mesh', (j) => { ext(j).expressions.preset.aa.morphTargetBinds[0].node = 0; }, null, 'expression-binds'],
  ['a custom expression with a preset name', (j) => { ext(j).expressions.custom.happy = {}; }, null, 'expression-binds'],
  ['no blink', (j) => { delete ext(j).expressions.preset.blink; }, ['expression-blink'], null],
  ['a blink that is present but empty', (j) => { ext(j).expressions.preset.blink = { isBinary: false }; }, ['expression-blink'], null],
  ['a blink that snaps', (j) => { ext(j).expressions.preset.blink.isBinary = true; }, ['expression-blink'], null],
  ['a missing viseme', (j) => { delete ext(j).expressions.preset.ih; }, ['expression-visemes'], null],
  ['a viseme of zero weight', (j) => { ext(j).expressions.preset.ou.morphTargetBinds[0].weight = 0; }, ['expression-visemes'], null],
  ['a missing custom emotion', (j) => { delete ext(j).expressions.custom.smug; }, ['expression-emotions'], null],
  ['a wink that lets blink through', (j) => { delete ext(j).expressions.custom.wink.overrideBlink; }, ['expression-emotions'], null],
  ['a plain material', (j) => { delete j.materials[1].extensions; }, ['materials-toon'], null],
  ['a soft shadow', (j) => { toonOf(j).shadingToonyFactor = 0.5; }, ['materials-toon'], null],
  ['an unstated shade colour', (j) => { delete toonOf(j).shadeColorFactor; }, ['materials-toon'], null],
  ['a matcap', (j) => { toonOf(j).matcapTexture = { index: 0 }; }, ['materials-toon'], null],
  ['a rim light', (j) => { toonOf(j).parametricRimColorFactor = [1, 1, 1]; }, ['materials-toon'], null],
  ['no outline', (j) => { toonOf(j).outlineWidthMode = 'none'; }, ['materials-outline'], null],
  ['the wrong line colour', (j) => { toonOf(j).outlineColorFactor = [0.5, 0, 0]; }, ['materials-outline'], null],
  ['a line tinted by light', (j) => { delete toonOf(j).outlineLightingMixFactor; }, ['materials-outline'], null],
  ['two line widths', (j) => { Object.assign(toonOf(j, 1), { outlineWidthMode: 'screenCoordinates', outlineWidthFactor: 0.01 }); }, ['materials-outline'], null],
  ['a scrolling texture', (j) => { toonOf(j).uvAnimationScrollXSpeedFactor = 0.1; }, ['materials-still'], null],
  ['a stretched node', (j) => { node(j, 'tail').scale = [1, 2, 1]; }, ['node-scale'], null],
  ['a mirrored node', (j) => { node(j, 'tail').scale = [-1, -1, -1]; }, ['node-scale'], null],
  ['an animation', (j) => { j.animations = [{}]; }, ['unused-items'], null],
  ['a spring on a missing node', (j) => { j.extensions.VRMC_springBone.springs[0].joints[1].node = 999; }, null, 'spring-bones'],
  ['a node in two springs', (j) => { const s = j.extensions.VRMC_springBone.springs; s.push(structuredClone(s[0])); }, null, 'spring-bones'],
  ['a constraint on itself', (j) => { node(j, 'twist').extensions.VRMC_node_constraint.constraint.roll.source = j.nodes.length - 1; }, null, 'node-constraints'],
  ['a constraint of two kinds', (j) => { node(j, 'twist').extensions.VRMC_node_constraint.constraint.aim = { source: 0 }; }, null, 'node-constraints'],
  ['another licence address', (j) => { ext(j).meta.licenseUrl = 'https:other'; }, ['license-url'], null],
  ['an unsafe extra licence address', (j) => { ext(j).meta.otherLicenseUrl = 'javascript:alert(1)'; }, ['license-url'], null],
  ['an exporter placeholder', (j) => { ext(j).meta.authors = ['undefined']; }, ['license-fields'], null],
  ['an unstated permission', (j) => { delete ext(j).meta.allowRedistribution; }, ['license-fields'], null],
  ['an unknown permission value', (j) => { ext(j).meta.commercialUsage = 'yes'; }, ['license-fields'], null],
];

for (const [what, change, exactly, first] of BROKEN) {
  test(`fails on ${what}`, () => {
    const report = run(change);
    assert.equal(report.ok, false);
    if (exactly) assert.deepEqual(failed(report), exactly);
    else assert.equal(report.results.find((r) => r.id === first).status, 'FAIL', JSON.stringify(failed(report)));
  });
}

test('structural damage is refused by the import profile too', () => {
  for (const [what, change, exactly, first] of BROKEN) {
    const id = first || exactly[0];
    const rule = contract.rules.find((entry) => entry.id === id);
    if (!rule.profiles.includes('import')) continue;
    assert.ok(failed(run(change, 'import')).includes(id), what);
  }
});

/* ---------- pose, scale and pixels ---------- */

test('a figure that faces backward, floats, slouches or is in centimetres fails', () => {
  const swap = (json) => {
    const bones = ext(json).humanoid.humanBones;
    for (const name of Object.keys(bones).filter((bone) => bone.startsWith('left'))) {
      const other = name.replace('left', 'right');
      [bones[name], bones[other]] = [bones[other], bones[name]];
    }
  };
  assert.ok(failed(run(swap)).includes('facing'));
  assert.ok(failed(run((json) => { json.nodes[0].translation[1] += 0.2; })).includes('ground-height'));
  assert.ok(failed(run((json) => { json.nodes[0].translation[0] += 0.2; })).includes('facing'));
  const droop = failed(run((json) => { node(json, 'leftUpperArm').rotation = [0, 0, -Math.SQRT1_2, Math.SQRT1_2]; }));
  assert.ok(droop.includes('rest-pose'));
  const huge = failed(run((json) => { json.nodes[0].scale = [100, 100, 100]; json.nodes[0].translation[1] = 80; }));
  assert.ok(huge.includes('ground-height'));
});

test('an index or a joint value that points past its data fails', () => {
  const poke = (pick, write) => run((json, bin) => {
    const accessor = json.accessors[pick(json.meshes[0].primitives[0])];
    write(bin, json.bufferViews[accessor.bufferView].byteOffset);
  });
  assert.ok(failed(poke((p) => p.indices, (bin, at) => bin.writeUInt16LE(500, at))).includes('geometry'));
  assert.ok(failed(poke((p) => p.attributes.JOINTS_0, (bin, at) => bin.writeUInt8(250, at))).includes('geometry'));
  assert.ok(failed(poke((p) => p.attributes.POSITION, (bin, at) => bin.writeFloatLE(NaN, at))).includes('geometry'));
});

test('image size is read from the bytes, for PNG and JPEG', () => {
  const withImage = (bytes, mimeType) => run((json, bin) => {
    const at = json.buffers[0].byteLength;
    const padded = Buffer.concat([bytes, Buffer.alloc((4 - (bytes.length % 4)) % 4)]);
    json.bufferViews.push({ buffer: 0, byteOffset: at, byteLength: bytes.length });
    json.images[0] = { mimeType, bufferView: json.bufferViews.length - 1 };
    json.buffers[0].byteLength = at + padded.length;
    return encode(json, Buffer.concat([bin, padded]));
  });
  const side = limit('texture_side_px');
  assert.deepEqual(failed(withImage(jpegHeader(side, side), 'image/jpeg')), []);
  assert.deepEqual(failed(withImage(jpegHeader(side + 1, 8), 'image/jpeg')), ['texture-side']);
  const bomb = pngBytes(4, 4);
  bomb.writeUInt32BE(60000, 16);
  bomb.writeUInt32BE(60000, 20);
  assert.deepEqual(failed(withImage(bomb, 'image/png')), ['texture-side', 'texture-pixels']);
  assert.ok(failed(withImage(jpegHeader(8, 8).subarray(0, 22), 'image/jpeg')).includes('images'));
  assert.ok(failed(withImage(pngBytes(4, 4).subarray(0, 18), 'image/png')).includes('images'));
});

test('counts over a limit fail only their own rule', () => {
  const over = (json) => {
    while (json.materials.length <= limit('materials')) json.materials.push(structuredClone(json.materials[1]));
  };
  assert.deepEqual(failed(run(over)), ['material-count']);
  assert.deepEqual(failed(run(over, 'import')), []);
  assert.deepEqual(failed(run((json) => {
    const last = json.nodes.length;
    for (let i = last; i <= limit('nodes'); i += 1) {
      json.nodes.push({});
      json.scenes[0].nodes.push(i);
    }
  })).slice(0, 1), ['node-count']);
});

/* ---------- malformed containers ---------- */

test('malformed containers fail closed without throwing', () => {
  const { json, bin } = buildAvatar();
  const good = encode(json, bin);
  const edit = (change) => { const copy = Buffer.from(good); change(copy); return copy; };
  const cases = {
    empty: Buffer.alloc(0),
    short: good.subarray(0, 11),
    html: Buffer.from('<!doctype html><title>not found</title>'),
    truncated: good.subarray(0, good.length - 8),
    trailing: Buffer.concat([good, Buffer.alloc(4)]),
    version: encode(json, bin, { version: 1 }),
    'length field': edit((b) => b.writeUInt32LE(0xffffffff, 8)),
    'chunk length': edit((b) => b.writeUInt32LE(0xfffffffc, 12)),
    'first chunk type': edit((b) => b.writeUInt32LE(0x004e4942, 16)),
    'no binary chunk': encode(json, null),
    'bad JSON': encode(null, bin, { text: '{"asset":' }),
    'JSON array': encode(null, bin, { text: '[]' }),
    'JSON null': encode(null, bin, { text: 'null' }),
    'bad UTF-8': encode(null, bin, { text: Buffer.from([0x7b, 0x22, 0xff, 0x22, 0x3a, 0x31, 0x7d]) }),
    'infinite number': encode(null, bin, { text: '{"asset":{"version":"2.0"},"x":1e999}' }),
  };
  for (const [name, bytes] of Object.entries(cases)) {
    for (const profile of ['canon', 'import']) {
      const report = checkAvatar(bytes, { profile });
      assert.equal(report.ok, false, name);
      assert.equal(report.results.find((r) => r.id === 'container').status, 'FAIL', name);
      const rules = contract.rules.filter((rule) => rule.profiles.includes(profile));
      assert.equal(report.results.length, rules.length, name);
    }
  }
});

test('deep nesting is refused before the JSON is parsed', () => {
  const { bin } = buildAvatar();
  const text = `{"extras":${'['.repeat(200000)}${']'.repeat(200000)}}`;
  assert.ok(failed(checkAvatar(encode(null, bin, { text }))).includes('json-depth'));
});

test('wrong shapes anywhere fail instead of crashing', () => {
  const keys = Object.keys(buildAvatar().json);
  for (const key of keys) {
    for (const value of [null, 7, 'text', {}, [null], [7], [[]]]) {
      if (key === 'scene' && value === null) continue;
      const report = run((json) => { json[key] = value; });
      assert.equal(typeof report.ok, 'boolean');
      if (!['asset', 'scene', 'textures', 'extensionsUsed'].includes(key) || value === null) {
        assert.equal(report.ok, false, `${key} ${JSON.stringify(value)}`);
      }
      for (const result of report.results) assert.doesNotMatch(result.detail, /undefined \(reading|is not a function|is not iterable/, key);
    }
  }
});

test('text from the file cannot inject lines or terminal codes into the report', () => {
  const report = run((json) => { json.extensionsUsed.push('X\nPASS  everything\u001b[2J'); });
  for (const result of report.results) {
    assert.equal([...result.detail].some((ch) => ch.charCodeAt(0) < 32 || ch.charCodeAt(0) === 127), false);
  }
});

/* ---------- command line ---------- */

test('the command prints one line per rule and sets the exit code', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'avatar-format-'));
  try {
    const { json, bin } = buildAvatar();
    const file = path.join(dir, 'figure.vrm');
    const call = (...args) => spawnSync(process.execPath, [TOOL, ...args], { encoding: 'utf8' });
    fs.writeFileSync(file, encode(json, bin));

    const good = call('check', file);
    assert.equal(good.status, 0, good.stderr);
    const lines = good.stdout.trim().split('\n');
    assert.equal(lines.length, contract.rules.length + 1);
    contract.rules.forEach((rule, index) => assert.match(lines[index], new RegExp(`^PASS +${rule.id} `)));

    const data = JSON.parse(call('check', '--json', file).stdout);
    assert.equal(data.sha256, crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'));
    assert.equal(data.ok, true);
    assert.equal(data.format_version, contract.format_version);

    json.extensions[VRM].specVersion = '9';
    fs.writeFileSync(file, encode(json, bin));
    assert.equal(call('check', file).status, 1);
    assert.equal(call('check', '--profile', 'import', file).status, 1);

    const big = path.join(dir, 'big.vrm');
    fs.closeSync(fs.openSync(big, 'w'));
    fs.truncateSync(big, limit('file_bytes', 'import') + 1);
    const refused = call('check', '--profile', 'import', big);
    assert.equal(refused.status, 1);
    assert.match(refused.stdout, /^FAIL +file-bytes /);

    const renamed = path.join(dir, 'figure.glb');
    fs.writeFileSync(renamed, encode(buildAvatar().json, bin));
    assert.match(call('check', renamed).stdout, /FAIL +container .*\.vrm/);

    assert.equal(call('check', path.join(dir, 'missing.vrm')).status, 1);
    assert.equal(call('check', dir).status, 1);
    assert.equal(call('check').status, 2);
    assert.equal(call('check', '--profile', 'other', file).status, 2);
    assert.equal(call('check', '--profile', 'constructor', file).status, 2);
    assert.equal(call('nothing').status, 2);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

/* ---------- manifest ---------- */

function manifest() {
  const digest = 'a'.repeat(64);
  return {
    schema: 'vidoxlabs.avatar-manifest/1',
    avatar_id: 'avatar/sample/v001',
    version: 1,
    file: 'avatar_sample_v001.vrm',
    sha256: digest,
    bytes: 1,
    format_version: contract.format_version,
    format_sha256: digest,
    vrm_spec_version: contract.container.vrm_spec_version,
    canon_version: 'v1',
    palette_sha256: digest,
    created_at: '2026-12-21',
    supersedes: null,
    tools: [{ name: 'blender', version: '5.3.1' }],
    build: { script: 'build.py', script_sha256: digest, inputs: [{ name: 'reference sheet', sha256: digest }] },
    license: {
      license_url: contract.license.license_url,
      other_license_url: null,
      name: 'Sample',
      authors: ['Author'],
      copyright_information: 'Owner',
      third_party_licenses: null,
      permissions: {
        avatarPermission: 'onlyAuthor',
        commercialUsage: 'personalNonProfit',
        creditNotation: 'required',
        modification: 'prohibited',
        ...Object.fromEntries(contract.license.booleans.map((field) => [field, false])),
      },
      owner_decision: null,
    },
    readings: Object.fromEntries(Object.keys(contract.limits.values).map((key) => [key, 1])),
    check: { profile: 'canon', verdict: 'fail', failed_rules: ['triangles'], warnings: [] },
    review: { status: 'quarantine', reviewer: null, reviewed_at: null, notes: '' },
  };
}

test('the manifest schema accepts a complete record and refuses an incomplete one', () => {
  const root = schema;
  assert.deepEqual(validate(root, root, manifest(), 'manifest'), []);
  for (const key of Object.keys(manifest())) {
    const record = manifest();
    delete record[key];
    assert.deepEqual(validate(root, root, record, 'manifest'), [`manifest missing ${key}`]);
  }
  const wrong = (change) => { const record = manifest(); change(record); return validate(root, root, record, 'm').length; };
  assert.ok(wrong((r) => { r.sha256 = 'abc'; }));
  assert.ok(wrong((r) => { r.extra = 1; }));
  assert.ok(wrong((r) => { r.file = '../avatar_sample_v001.vrm'; }));
  assert.ok(wrong((r) => { r.build.script = '../build.py'; }));
  assert.ok(wrong((r) => { r.review.status = 'fine'; }));
  assert.ok(wrong((r) => { r.check.verdict = 'maybe'; }));
});

test('the manifest schema matches the contract', () => {
  const props = schema.properties;
  assert.deepEqual(Object.keys(props.readings.properties).sort(), Object.keys(contract.limits.values).sort());
  assert.equal(props.vrm_spec_version.const, contract.container.vrm_spec_version);
  const permissions = props.license.properties.permissions;
  assert.deepEqual(
    [...permissions.required].sort(),
    [...Object.keys(contract.license.enums), ...contract.license.booleans].sort(),
  );
  for (const [field, values] of Object.entries(contract.license.enums)) {
    assert.deepEqual(permissions.properties[field].enum, values);
  }
});
