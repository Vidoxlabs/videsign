'use strict';

/** Column-major 4x4 matrices, as glTF stores them, and the rest pose of a node tree. */

const { has, refuse } = require('./glb');

const IDENTITY = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];

function multiply(a, b) {
  const out = new Array(16);
  for (let column = 0; column < 4; column += 1) {
    for (let row = 0; row < 4; row += 1) {
      let sum = 0;
      for (let k = 0; k < 4; k += 1) sum += a[k * 4 + row] * b[column * 4 + k];
      out[column * 4 + row] = sum;
    }
  }
  return out;
}

function transform(m, [x, y, z]) {
  return [0, 1, 2].map((row) => m[row] * x + m[4 + row] * y + m[8 + row] * z + m[12 + row]);
}

function vector(node, key, length, fallback) {
  if (!has(node, key)) return fallback;
  const value = node[key];
  if (!Array.isArray(value) || value.length !== length || !value.every((v) => typeof v === 'number')) {
    refuse(`a node has a bad ${key}`);
  }
  return value;
}

function localMatrix(node) {
  if (has(node, 'matrix')) {
    if (['translation', 'rotation', 'scale'].some((key) => has(node, key))) refuse('a node has both a matrix and separate transforms');
    return vector(node, 'matrix', 16);
  }
  const t = vector(node, 'translation', 3, [0, 0, 0]);
  const s = vector(node, 'scale', 3, [1, 1, 1]);
  const q = vector(node, 'rotation', 4, [0, 0, 0, 1]);
  const norm = Math.hypot(...q);
  if (Math.abs(norm - 1) > 0.01) refuse('a node rotation is not a unit quaternion');
  const [x, y, z, w] = q.map((v) => v / norm);
  return [
    (1 - 2 * (y * y + z * z)) * s[0], 2 * (x * y + z * w) * s[0], 2 * (x * z - y * w) * s[0], 0,
    2 * (x * y - z * w) * s[1], (1 - 2 * (x * x + z * z)) * s[1], 2 * (y * z + x * w) * s[1], 0,
    2 * (x * z + y * w) * s[2], 2 * (y * z - x * w) * s[2], (1 - 2 * (x * x + y * y)) * s[2], 0,
    t[0], t[1], t[2], 1,
  ];
}

/** Lengths of the three axes of a local matrix, and whether it mirrors. */
function axisScale(m) {
  const [a, b, c] = [0, 4, 8].map((at) => [m[at], m[at + 1], m[at + 2]]);
  const determinant = a[0] * (b[1] * c[2] - b[2] * c[1])
    - a[1] * (b[0] * c[2] - b[2] * c[0])
    + a[2] * (b[0] * c[1] - b[1] * c[0]);
  return { lengths: [a, b, c].map((axis) => Math.hypot(...axis)), mirrored: !(determinant > 0) };
}

/** World matrices for every node. above gives the node each one hangs from, or -1, and order lists that node first. */
function worldMatrices(nodes, above, order) {
  const local = nodes.map(localMatrix);
  const world = new Array(nodes.length);
  for (const index of order) {
    world[index] = above[index] === -1 ? local[index] : multiply(world[above[index]], local[index]);
  }
  return { local, world };
}

module.exports = { IDENTITY, axisScale, multiply, transform, worldMatrices };
