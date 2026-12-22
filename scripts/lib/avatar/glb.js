'use strict';

/**
 * Reads the parts of a GLB file the avatar checker needs. The input is
 * untrusted: every length is checked before it is used, and anything
 * unexpected throws a Refusal with a plain reason.
 */

class Refusal extends Error {}

function refuse(reason) {
  throw new Refusal(reason);
}

const has = (object, key) => Object.prototype.hasOwnProperty.call(object, key);
const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const isIndex = (value, length) => Number.isInteger(value) && value >= 0 && value < length;

/** An optional array of objects at key, or a refusal. A name must be text, because loaders edit it. */
function objects(holder, key, label = key) {
  if (!has(holder, key)) return [];
  const value = holder[key];
  if (!Array.isArray(value) || !value.every(isObject)) refuse(`${label} is not a list of objects`);
  if (value.some((entry) => has(entry, 'name') && typeof entry.name !== 'string')) refuse(`${label} has a name that is not text`);
  return value;
}

/** An optional object at key, or a refusal. */
function object(holder, key, label = key) {
  if (!has(holder, key)) return null;
  if (!isObject(holder[key])) refuse(`${label} is not an object`);
  return holder[key];
}

const extension = (holder, name) => {
  const all = object(holder, 'extensions');
  return all ? object(all, name) : null;
};

/* ---------- container ---------- */

const JSON_CHUNK = 0x4e4f534a;
const BIN_CHUNK = 0x004e4942;

/** Split a GLB into its JSON text bytes and binary chunk. */
function splitGlb(bytes, { glb_magic: magic, glb_version: version }) {
  if (bytes.length < 20) refuse('too short to be a GLB file');
  if (bytes.toString('latin1', 0, 4) !== magic) refuse('not a GLB file: wrong magic');
  if (bytes.readUInt32LE(4) !== version) refuse(`GLB version ${bytes.readUInt32LE(4)}, expected ${version}`);
  if (bytes.readUInt32LE(8) !== bytes.length) refuse('declared length does not match the file');
  const chunks = [];
  for (let at = 12; at < bytes.length;) {
    if (chunks.length === 2) refuse('more than two chunks');
    if (at + 8 > bytes.length) refuse('truncated chunk header');
    const length = bytes.readUInt32LE(at);
    if (length % 4 !== 0) refuse('chunk length is not a multiple of 4');
    if (length > bytes.length - at - 8) refuse('chunk runs past the end of the file');
    chunks.push({ type: bytes.readUInt32LE(at + 4), data: bytes.subarray(at + 8, at + 8 + length) });
    at += 8 + length;
  }
  if (chunks[0].type !== JSON_CHUNK) refuse('the first chunk is not JSON');
  if (chunks.length < 2 || chunks[1].type !== BIN_CHUNK) refuse('the second chunk is not binary data');
  return { text: chunks[0].data, bin: chunks[1].data };
}

/** Deepest bracket nesting in JSON text, found without parsing it. */
function jsonDepth(text) {
  let depth = 0;
  let deepest = 0;
  let quoted = false;
  for (let at = 0; at < text.length; at += 1) {
    const byte = text[at];
    if (quoted) {
      if (byte === 0x5c) at += 1;
      else if (byte === 0x22) quoted = false;
    } else if (byte === 0x22) quoted = true;
    else if (byte === 0x7b || byte === 0x5b) deepest = Math.max(deepest, depth += 1);
    else if (byte === 0x7d || byte === 0x5d) depth -= 1;
  }
  return deepest;
}

/**
 * Parse the JSON chunk. Also collects, from the whole tree, whether any uri
 * key exists and every extension name that is attached to something.
 */
function parseJson(text) {
  let json;
  try {
    json = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(text));
  } catch {
    refuse('the JSON chunk is not valid UTF-8 JSON');
  }
  if (!isObject(json)) refuse('the JSON chunk is not an object');
  let hasUri = false;
  const attached = new Set();
  const queue = [json];
  while (queue.length > 0) {
    const value = queue.pop();
    for (const key of Object.keys(value)) {
      const child = value[key];
      if (typeof child === 'number' && !Number.isFinite(child)) refuse('a number is out of range');
      if (Array.isArray(value)) {
        if (child !== null && typeof child === 'object') queue.push(child);
        continue;
      }
      if (key === 'uri') hasUri = true;
      if (key === 'extensions' && isObject(child)) Object.keys(child).forEach((name) => attached.add(name));
      if (child !== null && typeof child === 'object') queue.push(child);
    }
  }
  return { json, hasUri, attached };
}

/* ---------- buffer views and accessors ---------- */

const COMPONENTS = new Map([
  [5120, { size: 1, read: 'readInt8' }],
  [5121, { size: 1, read: 'readUInt8' }],
  [5122, { size: 2, read: 'readInt16LE' }],
  [5123, { size: 2, read: 'readUInt16LE' }],
  [5125, { size: 4, read: 'readUInt32LE' }],
  [5126, { size: 4, read: 'readFloatLE' }],
]);
const UNSIGNED = new Set([5121, 5123, 5125]);
const TYPES = new Map([['SCALAR', 1], ['VEC2', 2], ['VEC3', 3], ['VEC4', 4], ['MAT4', 16]]);

function offsetOf(holder, label) {
  const value = has(holder, 'byteOffset') ? holder.byteOffset : 0;
  if (!Number.isSafeInteger(value) || value < 0) refuse(`${label} has a bad byteOffset`);
  return value;
}

/** Check that count elements at an offset inside a view fit, and locate them. */
function span(views, holder, component, components, count, label) {
  if (!isIndex(holder.bufferView, views.length)) refuse(`${label} names a missing buffer view`);
  const view = views[holder.bufferView];
  const offset = offsetOf(holder, label);
  const size = component.size * components;
  const stride = view.stride || size;
  if (stride < size) refuse(`${label} is wider than its stride`);
  if ((view.start + offset) % component.size !== 0) refuse(`${label} is not aligned`);
  if (offset + stride * (count - 1) + size > view.length) refuse(`${label} runs past its buffer view`);
  return { start: view.start + offset, stride };
}

/**
 * Validate every view and accessor against the binary chunk. Sparse data is
 * only read when the decoded total is within mostBytes, because many
 * accessors can share one large sparse view.
 */
function readLayout(json, bin, mostBytes) {
  const [buffer] = objects(json, 'buffers');
  if (!buffer || !Number.isSafeInteger(buffer.byteLength) || buffer.byteLength < 1) refuse('the buffer has a bad byteLength');
  if (buffer.byteLength > bin.length || bin.length - buffer.byteLength > 3) {
    refuse('the buffer length does not match the binary chunk');
  }
  const views = objects(json, 'bufferViews').map((view, index) => {
    const label = `buffer view ${index}`;
    if (view.buffer !== 0) refuse(`${label} names a missing buffer`);
    const start = offsetOf(view, label);
    const length = view.byteLength;
    if (!Number.isSafeInteger(length) || length < 1) refuse(`${label} has a bad byteLength`);
    if (start + length > buffer.byteLength) refuse(`${label} runs past the buffer`);
    const stride = has(view, 'byteStride') ? view.byteStride : 0;
    if (has(view, 'byteStride') && !(Number.isInteger(stride) && stride >= 4 && stride <= 252 && stride % 4 === 0)) {
      refuse(`${label} has a bad byteStride`);
    }
    return { start, length, stride };
  });
  let decodedBytes = 0;
  const accessors = objects(json, 'accessors').map((accessor, index) => {
    const label = `accessor ${index}`;
    const component = COMPONENTS.get(accessor.componentType);
    const components = TYPES.get(accessor.type);
    const { count } = accessor;
    if (!component) refuse(`${label} has an unknown component type`);
    if (!components) refuse(`${label} has an unsupported type`);
    if (!Number.isSafeInteger(count) || count < 1) refuse(`${label} has a bad count`);
    for (const key of ['min', 'max']) {
      if (has(accessor, key) && !(Array.isArray(accessor[key]) && accessor[key].length === components
        && accessor[key].every((value) => typeof value === 'number'))) refuse(`${label} has a bad ${key}`);
    }
    const out = { count, component, componentType: accessor.componentType, components, type: accessor.type };
    if (has(accessor, 'bufferView')) out.data = span(views, accessor, component, components, count, label);
    decodedBytes += count * components * component.size;
    return out;
  });
  if (decodedBytes <= mostBytes) {
    objects(json, 'accessors').forEach((accessor, index) => {
      const label = `accessor ${index}`;
      const sparse = object(accessor, 'sparse', `${label} sparse`);
      if (sparse) accessors[index].sparse = readSparse(views, bin, sparse, accessors[index], label);
    });
  }
  return { views, accessors, decodedBytes, bin };
}

function readSparse(views, bin, sparse, accessor, label) {
  const indices = object(sparse, 'indices', `${label} sparse indices`);
  const values = object(sparse, 'values', `${label} sparse values`);
  const { count } = sparse;
  if (!indices || !values) refuse(`${label} has incomplete sparse data`);
  if (!Number.isSafeInteger(count) || count < 1 || count > accessor.count) refuse(`${label} has a bad sparse count`);
  if (!UNSIGNED.has(indices.componentType)) refuse(`${label} has a bad sparse index type`);
  const component = COMPONENTS.get(indices.componentType);
  const at = span(views, indices, component, 1, count, `${label} sparse indices`);
  const data = span(views, values, accessor.component, accessor.components, count, `${label} sparse values`);
  const slots = new Map();
  let last = -1;
  for (let i = 0; i < count; i += 1) {
    const slot = bin[component.read](at.start + i * at.stride);
    if (slot <= last || slot >= accessor.count) refuse(`${label} has a sparse index out of order or range`);
    slots.set(slot, i);
    last = slot;
  }
  return { slots, data };
}

/** One component of one element, with sparse overrides applied. */
function valueAt(layout, accessor, element, component) {
  let source = accessor.data;
  let index = element;
  if (accessor.sparse && accessor.sparse.slots.has(element)) {
    source = accessor.sparse.data;
    index = accessor.sparse.slots.get(element);
  }
  if (!source) return 0;
  const { size, read } = accessor.component;
  return layout.bin[read](source.start + index * source.stride + component * size);
}

/* ---------- images ---------- */

/** Width and height of a PNG or JPEG, from its header bytes. */
function imageSize(bytes, mimeType) {
  if (mimeType === 'image/png') {
    if (bytes.length < 33 || bytes.readUInt32BE(8) !== 13 || bytes.toString('latin1', 12, 16) !== 'IHDR') {
      refuse('a PNG has no valid header');
    }
    return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
  }
  if (mimeType === 'image/jpeg') {
    let at = 2;
    while (at + 4 <= bytes.length && bytes[at] === 0xff) {
      const marker = bytes[at + 1];
      if (marker === 0xff) {
        at += 1;
        continue;
      }
      const isFrame = marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker);
      if (isFrame) {
        if (at + 9 > bytes.length) break;
        return { width: bytes.readUInt16BE(at + 7), height: bytes.readUInt16BE(at + 5) };
      }
      const length = bytes.readUInt16BE(at + 2);
      if (length < 2 || marker === 0xda || marker === 0xd9) break;
      at += 2 + length;
    }
    refuse('a JPEG has no valid frame header');
  }
  return refuse('no reader for this image type');
}

module.exports = {
  Refusal, UNSIGNED, extension, has, imageSize, isIndex, isObject, jsonDepth, object, objects,
  parseJson, readLayout, refuse, splitGlb, valueAt,
};
