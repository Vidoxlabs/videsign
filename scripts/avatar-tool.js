#!/usr/bin/env node
'use strict';

/**
 * avatar-tool.js: proves whether a VRM file meets the avatar format contract
 * in canon/avatar/avatar-format.json.
 *
 *   node scripts/avatar-tool.js check [--profile canon|import] [--json] <file.vrm>
 *
 * Prints one line per rule and a summary. --json prints the same result with
 * the measured values that an avatar manifest records. The canon profile
 * (the default) applies every rule. The import profile applies only the rules
 * a consumer must enforce before it loads a file it did not build.
 *
 * Exit codes: 0 every rule passed, 1 a rule failed or the file could not be
 * read, 2 the command or the contract is wrong. Offline and deterministic.
 * No number or name of the format is written here: all come from the contract.
 */

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const { Refusal } = require('./lib/avatar/glb');
const { CHECKS, LIMITS, limitCheck } = require('./lib/avatar/rules');

const ROOT = path.join(__dirname, '..');
const CONTRACT = path.join(ROOT, 'canon', 'avatar', 'avatar-format.json');
const RULE_IDS = [...Object.keys(CHECKS), ...Object.keys(LIMITS)];

/** The contract must name exactly the rules this checker implements. */
function assertContract(contract) {
  const problem = (why) => { throw new Error(`avatar format contract: ${why}`); };
  if (!contract || contract.schema !== 'vidoxlabs.avatar-format/1') problem('unknown schema');
  const ids = contract.rules.map((rule) => rule.id);
  if ([...ids].sort().join() !== [...RULE_IDS].sort().join()) problem('its rules are not the rules of this checker');
  for (const rule of contract.rules) {
    if (Boolean(rule.limit) !== Object.hasOwn(LIMITS, rule.id)) problem(`${rule.id} has the wrong kind`);
    for (const profile of rule.limit ? Object.keys(contract.profiles) : []) {
      if (!Number.isFinite(contract.limits.values[rule.limit]?.[profile])) problem(`${rule.limit} has no ${profile} limit`);
    }
  }
  return contract;
}

function loadContract(file = CONTRACT) {
  return assertContract(JSON.parse(fs.readFileSync(file, 'utf8')));
}

function loadPalette(contract) {
  return JSON.parse(fs.readFileSync(path.join(ROOT, contract.materials.outline.color_source), 'utf8'));
}

/**
 * Check the bytes of one file. bytes may be null when only the size is known,
 * which is how an oversized file is refused without being read.
 */
function checkAvatar(bytes, options = {}) {
  const contract = options.contract ? assertContract(options.contract) : loadContract();
  const profile = options.profile || 'canon';
  if (!Object.hasOwn(contract.profiles, profile)) throw new Error('unknown profile');
  const readings = { file_bytes: bytes ? bytes.length : options.size };
  const ctx = {
    bytes,
    contract,
    profile,
    readings,
    fileName: options.fileName,
    palette: options.palette || loadPalette(contract),
    limit: (key) => contract.limits.values[key][profile],
  };
  const rules = contract.rules.filter((rule) => rule.profiles.includes(profile));
  const done = new Map();
  const evaluate = (rule) => {
    if (done.has(rule.id)) return done.get(rule.id);
    const needs = rule.limit ? LIMITS[rule.id] : CHECKS[rule.id].needs;
    const blocked = needs.find((id) => evaluate(contract.rules.find((entry) => entry.id === id)).status !== 'PASS');
    const miss = rule.level === 'warn' ? 'WARN' : 'FAIL';
    let result;
    if (blocked) result = { id: rule.id, status: miss, detail: `not checked, because ${blocked} failed` };
    else {
      try {
        const check = rule.limit ? limitCheck(rule.limit) : CHECKS[rule.id].check;
        result = { id: rule.id, status: 'PASS', detail: check(ctx) };
      } catch (error) {
        // Anything unforeseen in an untrusted file is a failure, never a pass.
        result = { id: rule.id, status: miss, detail: error instanceof Refusal ? error.message : 'the content could not be read' };
      }
    }
    // Text from the file must not add lines or terminal codes to the report.
    result.detail = String(result.detail).replace(/[^\x20-\x7e]/g, '?');
    done.set(rule.id, result);
    return result;
  };
  const results = rules.map(evaluate);
  return {
    ok: results.every((result) => result.status !== 'FAIL'),
    profile,
    format_version: contract.format_version,
    sha256: bytes ? crypto.createHash('sha256').update(bytes).digest('hex') : null,
    results,
    readings,
  };
}

/** Read a regular file, but not one that is already over the size limit. */
function readAvatar(file, limit) {
  if (!fs.statSync(file).isFile()) throw new Error('not a regular file');
  const handle = fs.openSync(file, 'r');
  try {
    const { size } = fs.fstatSync(handle);
    if (size > limit) return { size, bytes: null };
    const bytes = Buffer.alloc(size);
    let at = 0;
    while (at < size) {
      const count = fs.readSync(handle, bytes, at, size - at, at);
      if (count === 0) throw new Error('the file changed while it was read');
      at += count;
    }
    return { size, bytes };
  } finally {
    fs.closeSync(handle);
  }
}

function parseArguments(args, contract) {
  const [command, ...rest] = args;
  const options = { profile: 'canon', json: false, file: null };
  if (command !== 'check') return null;
  while (rest.length > 0) {
    const word = rest.shift();
    if (word === '--json') options.json = true;
    else if (word === '--profile') options.profile = rest.shift();
    else if (word.startsWith('--') || options.file !== null) return null;
    else options.file = word;
  }
  if (options.file === null || !Object.hasOwn(contract.profiles, String(options.profile))) return null;
  return options;
}

function main() {
  let contract;
  try {
    contract = loadContract();
  } catch (error) {
    console.error(error.message);
    return 2;
  }
  const options = parseArguments(process.argv.slice(2), contract);
  if (!options) {
    console.error(`usage: avatar-tool.js check [--profile ${Object.keys(contract.profiles).join('|')}] [--json] <file.vrm>`);
    return 2;
  }
  let input;
  try {
    input = readAvatar(options.file, contract.limits.values.file_bytes[options.profile]);
  } catch (error) {
    console.error(`cannot read the file: ${error.code || error.message}`);
    return 1;
  }
  const report = checkAvatar(input.bytes, {
    contract, profile: options.profile, size: input.size, fileName: path.basename(options.file),
  });
  if (options.json) console.log(JSON.stringify(report, null, 2));
  else {
    const width = Math.max(...RULE_IDS.map((id) => id.length));
    for (const { id, status, detail } of report.results) console.log(`${status}  ${id.padEnd(width)}  ${detail}`);
    const count = (status) => report.results.filter((result) => result.status === status).length;
    console.log(`${report.ok ? 'passed' : 'failed'}: ${report.profile} profile, format ${report.format_version}, ${report.results.length} rules, ${count('FAIL')} failed, ${count('WARN')} warned`);
  }
  return report.ok ? 0 : 1;
}

module.exports = { RULE_IDS, checkAvatar, loadContract };

if (require.main === module) process.exitCode = main();
