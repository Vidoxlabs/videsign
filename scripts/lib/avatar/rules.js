'use strict';

/**
 * One check for each rule in canon/avatar/avatar-format.json. A check reads
 * its numbers and names from ctx.contract, returns a short detail when the
 * rule holds, and refuses otherwise. needs names the rules that must have
 * passed first, so no check reads data that has not been validated.
 */

const {
  UNSIGNED, extension, has, imageSize, isIndex, isObject, jsonDepth, object, objects,
  parseJson, readLayout, refuse, splitGlb, valueAt,
} = require('./glb');
const { IDENTITY, axisScale, multiply, transform, worldMatrices } = require('./pose');

const PARSED = ['container', 'json-bytes', 'json-depth'];
const show = (value) => String(JSON.stringify(value)).slice(0, 80);
const strings = (value) => Array.isArray(value) && value.every((entry) => typeof entry === 'string');
const vrmOf = (ctx) => extension(ctx.json, ctx.contract.container.vrm_extension);
const degrees = (radians) => (radians * 180) / Math.PI;
const measured = (value) => Math.round(value * 1000) / 1000;

function names(json, key) {
  if (!has(json, key)) return [];
  if (!strings(json[key])) refuse(`${key} is not a list of names`);
  return json[key];
}

function chunkVersion(holder, expected, label) {
  if (holder.specVersion !== expected) refuse(`${label} has version ${show(holder.specVersion)}, expected ${expected}`);
}

/* ---------- container and structure ---------- */

function container(ctx) {
  const expected = ctx.contract.container;
  if (ctx.fileName !== undefined && !ctx.fileName.toLowerCase().endsWith(expected.file_extension)) {
    refuse(`the file name does not end in ${expected.file_extension}`);
  }
  const { text, bin } = splitGlb(ctx.bytes, expected);
  ctx.readings.json_bytes = text.length;
  ctx.readings.json_depth = jsonDepth(text);
  if (text.length > ctx.limit('json_bytes') || ctx.readings.json_depth > ctx.limit('json_depth')) {
    return 'layout is valid, JSON not parsed';
  }
  Object.assign(ctx, parseJson(text), { bin });
  return `GLB ${expected.glb_version}, ${bin.length} bytes of binary data`;
}

function vrmVersion(ctx) {
  const expected = ctx.contract.container;
  const asset = object(ctx.json, 'asset');
  if (!asset || asset.version !== expected.gltf_version) refuse(`glTF version is not ${expected.gltf_version}`);
  if (ctx.attached.has(expected.legacy_vrm_extension) || names(ctx.json, 'extensionsUsed').includes(expected.legacy_vrm_extension)) {
    refuse('VRM 0.x data: export the source again as VRM 1.0');
  }
  const vrm = vrmOf(ctx);
  if (!vrm || !names(ctx.json, 'extensionsUsed').includes(expected.vrm_extension)) refuse(`${expected.vrm_extension} is missing or not declared`);
  chunkVersion(vrm, expected.vrm_spec_version, expected.vrm_extension);
  return `VRM ${expected.vrm_spec_version}`;
}

function selfContained(ctx) {
  if (ctx.hasUri) refuse('the file refers to outside or inline data through a uri');
  const count = objects(ctx.json, 'buffers').length;
  if (count !== 1) refuse(`${count} buffers, expected 1`);
  return 'one embedded buffer';
}

function extensions(ctx) {
  const { allowed, banned } = ctx.contract.extensions;
  const used = names(ctx.json, 'extensionsUsed');
  const required = names(ctx.json, 'extensionsRequired');
  for (const name of [...used, ...required, ...ctx.attached]) {
    if (has(banned, name)) refuse(`${name} is banned: ${banned[name]}`);
    if (ctx.profile === 'canon' && !allowed.includes(name)) refuse(`${show(name)} is not an allowed extension`);
  }
  for (const name of required) {
    if (!used.includes(name)) refuse(`${show(name)} is required but not declared as used`);
    if (!allowed.includes(name)) refuse(`${show(name)} is required and not supported`);
  }
  for (const name of ctx.attached) {
    if (!used.includes(name)) refuse(`${show(name)} is attached but not declared as used`);
  }
  return `${used.length} used, ${required.length} required`;
}

function nodeGraph(ctx) {
  const { json, nodes } = ctx;
  const above = new Array(nodes.length).fill(-1);
  const childrenOf = nodes.map((node, index) => {
    const children = has(node, 'children') ? node.children : [];
    if (!Array.isArray(children)) refuse(`node ${index} has bad children`);
    for (const child of children) {
      if (!isIndex(child, nodes.length)) refuse(`node ${index} names a missing child`);
      if (above[child] !== -1) refuse(`node ${child} hangs from two others`);
      above[child] = index;
    }
    return children;
  });
  const walk = (roots) => {
    const order = [...roots];
    for (let at = 0; at < order.length; at += 1) for (const child of childrenOf[order[at]]) order.push(child);
    return order;
  };
  const order = walk(nodes.map((_, index) => index).filter((index) => above[index] === -1));
  if (order.length !== nodes.length) refuse('the node tree has a loop');
  const scenes = objects(json, 'scenes');
  const active = has(json, 'scene') ? json.scene : 0;
  if (!isIndex(active, scenes.length)) refuse('there is no active scene');
  const roots = has(scenes[active], 'nodes') ? scenes[active].nodes : [];
  if (!Array.isArray(roots) || new Set(roots).size !== roots.length
    || !roots.every((root) => isIndex(root, nodes.length) && above[root] === -1)) {
    refuse('the active scene has bad root nodes');
  }
  Object.assign(ctx, { above, inScene: new Set(walk(roots)) }, worldMatrices(nodes, above, order));
  return `${nodes.length} nodes`;
}

function isAncestor(ctx, ancestor, index) {
  let at = ctx.above[index];
  while (at !== -1 && at !== ancestor) at = ctx.above[at];
  return at === ancestor;
}

function bufferBounds(ctx) {
  ctx.layout = readLayout(ctx.json, ctx.bin, ctx.limit('accessor_bytes'));
  ctx.readings.accessor_bytes = ctx.layout.decodedBytes;
  return `${ctx.layout.views.length} views, ${ctx.layout.accessors.length} accessors`;
}

/* ---------- images ---------- */

function textureIndices(material) {
  const found = [];
  const queue = [material];
  while (queue.length > 0) {
    const value = queue.pop();
    for (const key of Object.keys(value)) {
      const child = value[key];
      if (/Texture$/.test(key)) {
        if (!isObject(child)) refuse(`a material has a bad ${show(key)}`);
        found.push(child.index);
      }
      if (child !== null && typeof child === 'object' && key !== 'extras') queue.push(child);
    }
  }
  return found;
}

function images(ctx) {
  const { json, layout, contract } = ctx;
  const { encodings } = contract.textures;
  let side = 0;
  let pixels = 0;
  const sizes = objects(json, 'images').map((image, index) => {
    if (typeof image.mimeType !== 'string' || !has(encodings, image.mimeType)) {
      refuse(`image ${index} has type ${show(image.mimeType)}, allowed: ${Object.keys(encodings).join(', ')}`);
    }
    if (!isIndex(image.bufferView, layout.views.length)) refuse(`image ${index} is not embedded`);
    const view = layout.views[image.bufferView];
    const bytes = ctx.bin.subarray(view.start, view.start + view.length);
    const signature = Buffer.from(encodings[image.mimeType], 'hex');
    if (!bytes.subarray(0, signature.length).equals(signature)) refuse(`image ${index} is not really ${image.mimeType}`);
    const size = imageSize(bytes, image.mimeType);
    if (size.width < 1 || size.height < 1) refuse(`image ${index} has no pixels`);
    side = Math.max(side, size.width, size.height);
    pixels += size.width * size.height;
    return size;
  });
  const samplers = objects(json, 'samplers');
  const textures = objects(json, 'textures').map((texture, index) => {
    if (!isIndex(texture.source, sizes.length)) refuse(`texture ${index} names a missing image`);
    if (has(texture, 'sampler') && !isIndex(texture.sampler, samplers.length)) refuse(`texture ${index} names a missing sampler`);
    return texture.source;
  });
  const used = new Set();
  objects(json, 'materials').forEach((material, index) => {
    for (const texture of textureIndices(material)) {
      if (!isIndex(texture, textures.length)) refuse(`material ${index} names a missing texture`);
      used.add(textures[texture]);
    }
  });
  const vrm = vrmOf(ctx);
  const meta = vrm && object(vrm, 'meta');
  if (meta && has(meta, 'thumbnailImage')) {
    if (!isIndex(meta.thumbnailImage, sizes.length)) refuse('the thumbnail image does not exist');
    const { width, height } = sizes[meta.thumbnailImage];
    if (contract.textures.thumbnail.square && width !== height) refuse('the thumbnail image is not square');
  }
  Object.assign(ctx.readings, { texture_side_px: side, texture_pixels: pixels, textures: used.size });
  return `${sizes.length} images`;
}

/* ---------- geometry ---------- */

/** Largest value of an accessor, refusing any value that is not finite. */
function largest(ctx, index) {
  if (!ctx.largest.has(index)) {
    const accessor = ctx.layout.accessors[index];
    let max = -Infinity;
    for (let element = 0; element < accessor.count; element += 1) {
      for (let part = 0; part < accessor.components; part += 1) {
        const value = valueAt(ctx.layout, accessor, element, part);
        if (!Number.isFinite(value)) refuse(`accessor ${index} holds a value that is not a number`);
        if (value > max) max = value;
      }
    }
    ctx.largest.set(index, max);
  }
  return ctx.largest.get(index);
}

function attribute(ctx, holder, key, type, componentTypes, count, label) {
  const index = holder[key];
  const accessor = isIndex(index, ctx.layout.accessors.length) ? ctx.layout.accessors[index] : null;
  if (!accessor) refuse(`${label} has a missing ${show(key)}`);
  if (type && accessor.type !== type) refuse(`${label} has a ${show(key)} of the wrong type`);
  if (componentTypes && !componentTypes.includes(accessor.componentType)) refuse(`${label} has a ${show(key)} of the wrong number type`);
  if (count !== undefined && accessor.count !== count) refuse(`${label} has a ${show(key)} of the wrong length`);
  if (accessor.componentType === 5126) largest(ctx, index);
  return accessor;
}

function readPrimitive(ctx, primitive, label) {
  const attributes = object(primitive, 'attributes', `${label} attributes`);
  if (has(primitive, 'mode') && primitive.mode !== 4) refuse(`${label} is not a triangle list`);
  if (!attributes) refuse(`${label} has no attributes`);
  const position = attribute(ctx, attributes, 'POSITION', 'VEC3', [5126], undefined, label);
  const { count } = position;
  for (const key of Object.keys(attributes)) attribute(ctx, attributes, key, null, null, count, label);
  const skinned = has(attributes, 'JOINTS_0') || has(attributes, 'WEIGHTS_0');
  if (skinned) {
    attribute(ctx, attributes, 'JOINTS_0', 'VEC4', [5121, 5123], count, label);
    attribute(ctx, attributes, 'WEIGHTS_0', 'VEC4', [5126, 5121, 5123], count, label);
  }
  let corners = count;
  if (has(primitive, 'indices')) {
    corners = attribute(ctx, primitive, 'indices', 'SCALAR', [...UNSIGNED], undefined, label).count;
    if (largest(ctx, primitive.indices) >= count) refuse(`${label} has an index past its vertices`);
  }
  if (corners % 3 !== 0) refuse(`${label} has an incomplete triangle`);
  const targets = objects(primitive, 'targets', `${label} targets`);
  targets.forEach((target) => Object.keys(target).forEach((key) => attribute(ctx, target, key, 'VEC3', null, count, `${label} target`)));
  const material = has(primitive, 'material') ? primitive.material : null;
  if (material !== null && !isIndex(material, ctx.materials.length)) refuse(`${label} names a missing material`);
  return { attributes, indices: primitive.indices, corners, triangles: corners / 3, targets: targets.length, skinned, material };
}

function readSkin(ctx, skin, index) {
  const label = `skin ${index}`;
  const { joints } = skin;
  if (!Array.isArray(joints) || joints.length === 0 || new Set(joints).size !== joints.length
    || !joints.every((joint) => isIndex(joint, ctx.nodes.length))) {
    refuse(`${label} has bad joints`);
  }
  if (!has(skin, 'inverseBindMatrices')) return { joints, bind: null };
  const accessor = attribute(ctx, skin, 'inverseBindMatrices', 'MAT4', [5126], undefined, label);
  if (accessor.count < joints.length) refuse(`${label} has too few bind matrices`);
  return { joints, bind: accessor };
}

function isOutlined(ctx, material) {
  const toon = material === null ? null : extension(ctx.materials[material], ctx.contract.materials.toon_extension);
  return Boolean(toon) && ctx.contract.materials.outline.modes.includes(toon.outlineWidthMode) && toon.outlineWidthFactor > 0;
}

function geometry(ctx) {
  Object.assign(ctx, { largest: new Map(), materials: objects(ctx.json, 'materials') });
  ctx.meshes = objects(ctx.json, 'meshes').map((mesh, index) => {
    const primitives = objects(mesh, 'primitives').map((primitive, at) => readPrimitive(ctx, primitive, `mesh ${index} part ${at}`));
    if (primitives.length === 0) refuse(`mesh ${index} is empty`);
    if (primitives.some((primitive) => primitive.targets !== primitives[0].targets)) refuse(`mesh ${index} has uneven morph targets`);
    return { primitives, targets: primitives[0].targets };
  });
  ctx.skins = objects(ctx.json, 'skins').map((skin, index) => readSkin(ctx, skin, index));
  ctx.drawn = [];
  const totals = { triangles: 0, triangles_with_outlines: 0, draw_calls: 0 };
  ctx.nodes.forEach((node, index) => {
    if (!has(node, 'mesh')) {
      if (has(node, 'skin')) refuse(`node ${index} has a skin and no mesh`);
      return;
    }
    if (!isIndex(node.mesh, ctx.meshes.length)) refuse(`node ${index} names a missing mesh`);
    const mesh = ctx.meshes[node.mesh];
    let skin = null;
    if (has(node, 'skin')) {
      if (!isIndex(node.skin, ctx.skins.length)) refuse(`node ${index} names a missing skin`);
      skin = ctx.skins[node.skin];
      for (const primitive of mesh.primitives) {
        if (!primitive.skinned) refuse(`node ${index} has a skin and a mesh without joints`);
        if (largest(ctx, primitive.attributes.JOINTS_0) >= skin.joints.length) refuse(`node ${index} uses a joint past its skin`);
      }
    }
    if (!ctx.inScene.has(index)) return;
    for (const primitive of mesh.primitives) {
      const passes = isOutlined(ctx, primitive.material) ? 2 : 1;
      totals.triangles += primitive.triangles;
      totals.triangles_with_outlines += primitive.triangles * passes;
      totals.draw_calls += passes;
      ctx.drawn.push({ index, skin, primitive });
    }
  });
  if (ctx.drawn.length === 0) refuse('nothing in the scene can be drawn');
  Object.assign(ctx.readings, totals, {
    skin_joints: new Set(ctx.skins.flatMap((skin) => skin.joints)).size,
    morph_targets: ctx.meshes.reduce((most, mesh) => Math.max(most, mesh.targets), 0),
  });
  return `${ctx.meshes.length} meshes, ${totals.triangles_with_outlines} triangles drawn with outlines`;
}

/* ---------- humanoid and pose ---------- */

function humanoidRequired(ctx) {
  const humanoid = object(vrmOf(ctx), 'humanoid');
  const bones = humanoid && object(humanoid, 'humanBones');
  if (!bones) refuse('there is no humanoid');
  ctx.bones = new Map();
  const taken = new Set();
  for (const name of Object.keys(bones)) {
    const bone = object(bones, name);
    if (!isIndex(bone.node, ctx.nodes.length) || !ctx.inScene.has(bone.node)) refuse(`${show(name)} is not on a node in the scene`);
    if (taken.has(bone.node)) refuse(`${show(name)} shares its node with another bone`);
    taken.add(bone.node);
    ctx.bones.set(name, bone.node);
  }
  const missing = ctx.contract.humanoid.required.filter((name) => !ctx.bones.has(name));
  if (missing.length > 0) refuse(`missing ${missing.join(', ')}`);
  return `${ctx.bones.size} bones assigned`;
}

function humanoidStructure(ctx) {
  const { attached_to: holders, attachment_required: strict } = ctx.contract.humanoid;
  for (const [name, node] of ctx.bones) {
    if (name === 'hips') continue;
    if (!has(holders, name)) refuse(`${show(name)} is not a VRM 1.0 bone`);
    let holder = holders[name];
    if (strict.includes(name) && !ctx.bones.has(holder)) refuse(`${name} needs ${holder}`);
    while (!ctx.bones.has(holder)) holder = holders[holder];
    if (!isAncestor(ctx, ctx.bones.get(holder), node)) refuse(`${name} does not hang from ${holder}`);
  }
  return 'names and order match';
}

function humanoidRecommended(ctx) {
  const { bones } = ctx.contract.humanoid.recommended;
  const missing = bones.filter((name) => !ctx.bones.has(name));
  if (missing.length > 0) refuse(`missing ${missing.join(', ')}`);
  return bones.join(', ');
}

const place = (ctx, bone) => ctx.world[ctx.bones.get(bone)].slice(12, 15);

function nodeScale(ctx) {
  const { scale_ratio: ratio } = ctx.contract.space.tolerances;
  ctx.local.forEach((matrix, index) => {
    const { lengths, mirrored } = axisScale(matrix);
    const longest = Math.max(...lengths);
    if (mirrored || !(Math.min(...lengths) > 0)) refuse(`node ${index} is mirrored or flat`);
    if (longest - Math.min(...lengths) > ratio * longest) refuse(`node ${index} is stretched`);
  });
  return 'uniform';
}

function facing(ctx) {
  const { center_m: tolerance } = ctx.contract.space.tolerances;
  for (const part of ['UpperArm', 'UpperLeg']) {
    if (!(place(ctx, `left${part}`)[0] > place(ctx, `right${part}`)[0])) refuse('the left side is not on +X, so the figure faces backward');
  }
  for (const side of ['left', 'right']) {
    if (ctx.bones.has(`${side}Toes`) && !(place(ctx, `${side}Toes`)[2] > place(ctx, `${side}Foot`)[2])) refuse(`the ${side} toes do not point to +Z`);
  }
  const [x] = place(ctx, 'hips');
  if (Math.abs(x) > tolerance) refuse(`the hips are ${measured(x)} m off centre`);
  return 'faces +Z';
}

function restPose(ctx) {
  const { arm_degrees: armLimit, leg_degrees: legLimit } = ctx.contract.space.tolerances;
  const angle = (from, to, axis) => {
    const a = place(ctx, from);
    const step = place(ctx, to).map((v, at) => v - a[at]);
    const length = Math.hypot(...step);
    if (!(length > 0)) refuse(`${from} and ${to} are in the same place`);
    const cosine = step.reduce((sum, v, at) => sum + v * axis[at], 0) / length;
    return degrees(Math.acos(Math.min(1, Math.max(-1, cosine))));
  };
  const worst = { arm: 0, leg: 0 };
  for (const [side, x] of [['left', 1], ['right', -1]]) {
    for (const [from, to] of [['UpperArm', 'LowerArm'], ['LowerArm', 'Hand']]) {
      worst.arm = Math.max(worst.arm, angle(side + from, side + to, [x, 0, 0]));
    }
    worst.leg = Math.max(worst.leg, angle(`${side}UpperLeg`, `${side}Foot`, [0, -1, 0]));
  }
  const detail = `arms within ${measured(worst.arm)} degrees, legs within ${measured(worst.leg)}`;
  if (worst.arm > armLimit || worst.leg > legLimit) refuse(`${detail}, allowed ${armLimit} and ${legLimit}`);
  return detail;
}

/** World matrix times inverse bind matrix, for each joint of a skin. */
function skinMatrices(ctx, { joints, bind }) {
  return joints.map((joint, slot) => {
    const inverse = bind ? IDENTITY.map((_, part) => valueAt(ctx.layout, bind, slot, part)) : IDENTITY;
    return multiply(ctx.world[joint], inverse);
  });
}

/** Lowest and highest drawn vertex in the rest pose, morph targets at 0. */
function heightRange(ctx) {
  const { layout } = ctx;
  let low = Infinity;
  let high = -Infinity;
  for (const { index, skin, primitive } of ctx.drawn) {
    const at = (name) => layout.accessors[primitive.attributes[name]];
    const position = at('POSITION');
    const matrices = skin ? skinMatrices(ctx, skin) : null;
    const indices = primitive.indices === undefined ? null : layout.accessors[primitive.indices];
    for (let corner = 0; corner < primitive.corners; corner += 1) {
      const vertex = indices ? valueAt(layout, indices, corner, 0) : corner;
      const point = [0, 1, 2].map((part) => valueAt(layout, position, vertex, part));
      let y = 0;
      if (skin) {
        let total = 0;
        for (let slot = 0; slot < 4; slot += 1) {
          const weight = valueAt(layout, at('WEIGHTS_0'), vertex, slot);
          if (weight === 0) continue;
          total += weight;
          y += weight * transform(matrices[valueAt(layout, at('JOINTS_0'), vertex, slot)], point)[1];
        }
        if (!(total > 0)) refuse(`node ${index} has a vertex that follows no joint`);
        y /= total;
      } else [, y] = transform(ctx.world[index], point);
      low = Math.min(low, y);
      high = Math.max(high, y);
    }
  }
  return { low, high };
}

function groundHeight(ctx) {
  const { tolerances, height_m: range } = ctx.contract.space;
  const { low, high } = heightRange(ctx);
  const height = high - low;
  Object.assign(ctx.readings, { height_m: measured(height), ground_m: measured(low) });
  if (!(Math.abs(low) <= tolerances.ground_m)) refuse(`the lowest point is at ${measured(low)} m`);
  if (!(height >= range.min && height <= range.max)) refuse(`${measured(height)} m tall, allowed ${range.min} to ${range.max}`);
  return `${measured(height)} m tall`;
}

/* ---------- expressions ---------- */

function readExpression(ctx, expression, label) {
  const list = (key) => objects(expression, key, `${label} ${key}`);
  let bound = false;
  for (const bind of list('morphTargetBinds')) {
    const node = isIndex(bind.node, ctx.nodes.length) ? ctx.nodes[bind.node] : null;
    if (!node || !has(node, 'mesh')) refuse(`${label} is bound to a node without a mesh`);
    if (!isIndex(bind.index, ctx.meshes[node.mesh].targets)) refuse(`${label} is bound to a missing morph target`);
    if (!(typeof bind.weight === 'number' && bind.weight >= 0 && bind.weight <= 1)) refuse(`${label} has a bad weight`);
    if (bind.weight > 0) bound = true;
  }
  for (const key of ['materialColorBinds', 'textureTransformBinds']) {
    for (const bind of list(key)) {
      if (!isIndex(bind.material, ctx.materials.length)) refuse(`${label} is bound to a missing material`);
      if (key === 'materialColorBinds' && !(Array.isArray(bind.targetValue) && bind.targetValue.length === 4
        && bind.targetValue.every((v) => typeof v === 'number'))) refuse(`${label} has a bad colour`);
      bound = true;
    }
  }
  for (const key of ['overrideBlink', 'overrideLookAt', 'overrideMouth']) {
    if (has(expression, key) && !ctx.contract.expressions.overrides.includes(expression[key])) refuse(`${label} has a bad ${key}`);
  }
  if (has(expression, 'isBinary') && typeof expression.isBinary !== 'boolean') refuse(`${label} has a bad isBinary`);
  return { bound, binary: expression.isBinary === true, overrideBlink: expression.overrideBlink || 'none' };
}

function expressionBinds(ctx) {
  const { presets } = ctx.contract.expressions;
  const all = object(vrmOf(ctx), 'expressions') || {};
  ctx.expressions = { preset: new Map(), custom: new Map() };
  for (const kind of ['preset', 'custom']) {
    const group = object(all, kind) || {};
    for (const name of Object.keys(group)) {
      if (presets.includes(name) !== (kind === 'preset')) refuse(`${show(name)} is in the wrong expression group`);
      ctx.expressions[kind].set(name, readExpression(ctx, object(group, name), show(name)));
    }
  }
  const bound = ['preset', 'custom'].flatMap((kind) => [...ctx.expressions[kind]].filter(([, entry]) => entry.bound).map(([name]) => name));
  ctx.readings.expressions = bound.sort();
  return `${bound.length} bound expressions`;
}

/** Refuse unless every [kind, name] is present and changes something. */
function requireExpressions(ctx, wanted, continuous) {
  const problems = [];
  for (const [kind, name] of wanted) {
    const entry = ctx.expressions[kind].get(name);
    if (!entry) problems.push(`${name} is missing`);
    else if (!entry.bound) problems.push(`${name} is empty`);
    else if (continuous && entry.binary) problems.push(`${name} is on or off only`);
  }
  if (problems.length > 0) refuse(problems.join(', '));
  return wanted.map(([, name]) => name).join(', ');
}

function expressionEmotions(ctx) {
  const { vocabulary, states } = ctx.contract.expressions;
  const entries = [...Object.values(vocabulary.map), ...Object.values(states.map)].filter((entry) => entry.required);
  const wanted = new Map(entries.map((entry) => [entry.name, entry.kind]));
  const detail = requireExpressions(ctx, [...wanted].map(([name, kind]) => [kind, name]), false);
  for (const entry of entries) {
    if (entry.overrideBlink && ctx.expressions[entry.kind].get(entry.name).overrideBlink !== entry.overrideBlink) {
      refuse(`${entry.name} must set overrideBlink to ${entry.overrideBlink}`);
    }
  }
  return detail;
}

/* ---------- materials ---------- */

const toonMaterials = (ctx) => ctx.materials
  .map((material, index) => ({ material, index, toon: extension(material, ctx.contract.materials.toon_extension) }));

function materialsToon(ctx) {
  const rules = ctx.contract.materials;
  if (ctx.drawn.some(({ primitive }) => primitive.material === null)) refuse('a surface has no material');
  let count = 0;
  for (const { material, index, toon } of toonMaterials(ctx)) {
    const label = `material ${index}`;
    if (!toon) {
      if (!rules.alternatives.extensions.some((name) => extension(material, name))) refuse(`${label} is neither toon nor unlit`);
      continue;
    }
    count += 1;
    chunkVersion(toon, rules.toon_spec_version, label);
    for (const field of rules.explicit_fields.fields) if (!has(toon, field)) refuse(`${label} does not state ${field}`);
    const { min, max, tolerance } = rules.shading_toony_factor;
    const factor = toon.shadingToonyFactor;
    if (!(typeof factor === 'number' && factor >= min - tolerance && factor <= max + tolerance)) refuse(`${label} has shadingToonyFactor ${show(factor)}, allowed ${min} to ${max}`);
    for (const field of rules.banned_textures.material) if (has(material, field)) refuse(`${label} uses ${field}`);
    for (const field of rules.banned_textures.toon) if (has(toon, field)) refuse(`${label} uses ${field}`);
    if (has(toon, rules.rim.field) && show(toon[rules.rim.field]) !== show(rules.rim.value)) refuse(`${label} has a rim light`);
  }
  return `${count} toon, ${ctx.materials.length - count} unlit`;
}

function toSrgbByte(value) {
  const encoded = value <= 0.0031308 ? value * 12.92 : 1.055 * value ** (1 / 2.4) - 0.055;
  return Math.round(encoded * 255);
}

function materialsOutline(ctx) {
  const rules = ctx.contract.materials.outline;
  const line = rules.color_path.reduce((value, key) => value[key], ctx.palette);
  const matches = (color, hex) => Array.isArray(color) && color.length === 3 && color.every((v, at) => typeof v === 'number'
    && Math.abs(toSrgbByte(v) - Number.parseInt(hex.slice(1 + 2 * at, 3 + 2 * at), 16)) <= rules.color_tolerance_8bit);
  const outlined = toonMaterials(ctx).filter(({ index }) => isOutlined(ctx, index));
  if (outlined.length < rules.min_outlined_materials) refuse('no material has an outline');
  for (const { index, toon } of outlined) {
    const label = `material ${index}`;
    const color = toon.outlineColorFactor;
    if (!matches(color, line) && !matches(color, rules.dark_color)) {
      refuse(`${label} uses neither the canon line colour ${line} nor the dark line ${rules.dark_color}`);
    }
    if (toon.outlineLightingMixFactor !== rules.lighting_mix) refuse(`${label} lets light tint the line`);
    if (rules.uniform && (toon.outlineWidthMode !== outlined[0].toon.outlineWidthMode
      || toon.outlineWidthFactor !== outlined[0].toon.outlineWidthFactor)) refuse('outlines differ in mode or width');
  }
  if (!outlined.some(({ toon }) => matches(toon.outlineColorFactor, line))) refuse(`no outline uses the canon line colour ${line}`);
  return `${outlined.length} outlined, ${outlined[0].toon.outlineWidthMode}`;
}

function materialsStill(ctx) {
  const { fields, value } = ctx.contract.materials.uv_animation;
  for (const { index, toon } of toonMaterials(ctx)) {
    for (const field of fields) if (toon && has(toon, field) && toon[field] !== value) refuse(`material ${index} sets ${field}`);
  }
  return 'still';
}

/* ---------- motion ---------- */

function springBones(ctx) {
  const rules = ctx.contract.motion.spring_bones;
  const spring = extension(ctx.json, rules.extension);
  Object.assign(ctx.readings, { spring_joints: 0, spring_colliders: 0 });
  if (!spring) return 'none';
  chunkVersion(spring, rules.spec_version, rules.extension);
  const onNode = (entry, label) => {
    if (!isIndex(entry.node, ctx.nodes.length)) refuse(`${label} is on a missing node`);
    return entry.node;
  };
  const within = (holder, key, length, label) => {
    const list = has(holder, key) ? holder[key] : [];
    if (!Array.isArray(list) || !list.every((entry) => isIndex(entry, length))) refuse(`${label} has bad ${key}`);
  };
  const colliders = objects(spring, 'colliders');
  colliders.forEach((collider, index) => {
    onNode(collider, `collider ${index}`);
    if (!object(collider, 'shape')) refuse(`collider ${index} has no shape`);
  });
  const groups = objects(spring, 'colliderGroups');
  groups.forEach((group, index) => within(group, 'colliders', colliders.length, `collider group ${index}`));
  const taken = new Set();
  const springs = objects(spring, 'springs');
  springs.forEach((chain, index) => {
    const label = `spring ${index}`;
    within(chain, 'colliderGroups', groups.length, label);
    if (has(chain, 'center') && !isIndex(chain.center, ctx.nodes.length)) refuse(`${label} has a missing center`);
    let previous = -1;
    for (const joint of objects(chain, 'joints', `${label} joints`)) {
      const node = onNode(joint, label);
      if (taken.has(node)) refuse(`node ${node} is in two spring positions`);
      if (previous !== -1 && !isAncestor(ctx, previous, node)) refuse(`${label} is not in order from root to tip`);
      taken.add(node);
      previous = node;
    }
  });
  Object.assign(ctx.readings, { spring_joints: taken.size, spring_colliders: colliders.length });
  return `${springs.length} chains`;
}

function nodeConstraints(ctx) {
  const rules = ctx.contract.motion.constraints;
  const sources = new Map();
  ctx.nodes.forEach((node, index) => {
    const holder = extension(node, rules.extension);
    if (!holder) return;
    const label = `the constraint on node ${index}`;
    chunkVersion(holder, rules.spec_version, label);
    const constraint = object(holder, 'constraint');
    const kinds = rules.kinds.filter((kind) => constraint && has(constraint, kind));
    if (kinds.length !== 1) refuse(`${label} needs exactly one of ${rules.kinds.join(', ')}`);
    const { source } = object(constraint, kinds[0]);
    if (!isIndex(source, ctx.nodes.length)) refuse(`${label} has a missing source`);
    sources.set(index, source);
  });
  const settled = new Set();
  for (const start of sources.keys()) {
    const seen = new Set();
    for (let at = start; sources.has(at) && !settled.has(at); at = sources.get(at)) {
      if (seen.has(at)) refuse('constraints form a loop');
      seen.add(at);
    }
    seen.forEach((node) => settled.add(node));
  }
  ctx.readings.constraints = sources.size;
  return sources.size === 0 ? 'none' : 'valid';
}

function unusedItems(ctx) {
  const found = ctx.contract.unused_items.keys.filter((key) => has(ctx.json, key));
  if (found.length > 0) refuse(`the file has ${found.join(' and ')}`);
  return 'none';
}

/* ---------- licence ---------- */

function licenseUrl(ctx) {
  const meta = object(vrmOf(ctx), 'meta');
  const expected = ctx.contract.license.license_url;
  if (!meta || meta.licenseUrl !== expected) refuse(`licenseUrl is not ${expected}`);
  for (const field of ctx.contract.safety.url_fields_https_only) {
    if (has(meta, field) && !(typeof meta[field] === 'string' && /^https:\/\/[^\s]+$/.test(meta[field]))) refuse(`${field} is not an https address`);
  }
  return expected;
}

function licenseFields(ctx) {
  const rules = ctx.contract.license;
  const meta = object(vrmOf(ctx), 'meta') || {};
  const real = (value) => typeof value === 'string' && value.trim() !== '' && !rules.placeholders.includes(value.trim().toLowerCase());
  const problems = [
    ...rules.required_text.fields.filter((field) => !real(meta[field])),
    ...rules.required_lists.filter((field) => !(Array.isArray(meta[field]) && meta[field].length > 0 && meta[field].every(real))),
    ...Object.keys(rules.enums).filter((field) => !rules.enums[field].includes(meta[field])),
    ...rules.booleans.filter((field) => typeof meta[field] !== 'boolean'),
  ];
  if (problems.length > 0) refuse(`missing or not valid: ${problems.join(', ')}`);
  const permissions = [...Object.keys(rules.enums), ...rules.booleans];
  ctx.readings.license = Object.fromEntries(permissions.map((field) => [field, meta[field]]));
  return permissions.map((field) => `${field}=${meta[field]}`).join(' ');
}

/* ---------- registry ---------- */

const CHECKS = {
  container: { needs: ['file-bytes'], check: container },
  'vrm-version': { needs: PARSED, check: vrmVersion },
  'self-contained': { needs: PARSED, check: selfContained },
  extensions: { needs: PARSED, check: extensions },
  'node-graph': { needs: ['node-count'], check: nodeGraph },
  'buffer-bounds': { needs: ['self-contained'], check: bufferBounds },
  images: { needs: ['buffer-bounds'], check: images },
  geometry: { needs: ['node-graph', 'accessor-bytes'], check: geometry },
  'humanoid-required': { needs: ['vrm-version', 'node-graph'], check: humanoidRequired },
  'humanoid-structure': { needs: ['humanoid-required'], check: humanoidStructure },
  'humanoid-recommended': { needs: ['humanoid-required'], check: humanoidRecommended },
  'expression-binds': { needs: ['vrm-version', 'geometry'], check: expressionBinds },
  'expression-blink': {
    needs: ['expression-binds'],
    check: (ctx) => requireExpressions(ctx, ctx.contract.expressions.blink.required.map((name) => ['preset', name]), true),
  },
  'expression-visemes': {
    needs: ['expression-binds'],
    check: (ctx) => requireExpressions(ctx, Object.values(ctx.contract.expressions.visemes.map).map((name) => ['preset', name]), true),
  },
  'expression-emotions': { needs: ['expression-binds'], check: expressionEmotions },
  'materials-toon': { needs: ['geometry'], check: materialsToon },
  'materials-outline': { needs: ['geometry'], check: materialsOutline },
  'materials-still': { needs: ['geometry'], check: materialsStill },
  'node-scale': { needs: ['node-graph'], check: nodeScale },
  facing: { needs: ['humanoid-required'], check: facing },
  'rest-pose': { needs: ['humanoid-required'], check: restPose },
  'ground-height': { needs: ['geometry', 'triangles'], check: groundHeight },
  'unused-items': { needs: PARSED, check: unusedItems },
  'spring-bones': { needs: ['node-graph'], check: springBones },
  'node-constraints': { needs: ['node-graph'], check: nodeConstraints },
  'license-url': { needs: ['vrm-version'], check: licenseUrl },
  'license-fields': { needs: ['vrm-version'], check: licenseFields },
};

/** Limit rules only compare a reading with the contract. from is the rule that takes it. */
const LIMITS = {
  'file-bytes': [],
  'json-bytes': ['container'],
  'json-depth': ['container'],
  'node-count': PARSED,
  'accessor-bytes': ['buffer-bounds'],
  'texture-side': ['images'],
  'texture-pixels': ['images'],
  'texture-count': ['images'],
  triangles: ['geometry'],
  'draw-calls': ['geometry'],
  'material-count': PARSED,
  'skin-joints': ['geometry'],
  'morph-targets': ['geometry'],
  'spring-joints': ['spring-bones'],
  'spring-colliders': ['spring-bones'],
  'constraint-count': ['node-constraints'],
};

function limitCheck(key) {
  return (ctx) => {
    if (key === 'nodes') {
      ctx.nodes = objects(ctx.json, 'nodes');
      ctx.readings.nodes = ctx.nodes.length;
    }
    if (key === 'materials') ctx.readings.materials = objects(ctx.json, 'materials').length;
    const value = ctx.readings[key];
    const most = ctx.limit(key);
    if (!(Number.isFinite(value) && value <= most)) refuse(`${value}, limit ${most}`);
    return `${value} of ${most}`;
  };
}

module.exports = { CHECKS, LIMITS, limitCheck };
