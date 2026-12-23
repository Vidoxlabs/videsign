'use strict';

/**
 * Release Workflow (npm OIDC Trusted Publishing) Contract Suite:
 *   1. Top-level deny-by-default permissions ({}), semver tag triggers,
 *      dry-run workflow_dispatch default, and non-cancelling concurrency.
 *   2. Zero static npm credentials (NPM_TOKEN, NODE_AUTH_TOKEN, secrets.)
 *      anywhere in .github/workflows/release.yml.
 *   3. Strict 3-job least-privilege isolation:
 *      - verify (contents: read) runs all 6 mandatory gates + pack + dry-run
 *      - publish (environment: npm-publish, id-token: write, contents: read)
 *      - github-release (contents: write, no id-token: write)
 *   4. package.json provenance metadata matches Vidoxlabs/videsign and public access.
 *   5. RELEASING.md documents setup steps and passes public-safety checks.
 */

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { scanPaths } = require('../scripts/check-public-safety');

const ROOT = path.join(__dirname, '..');
const WORKFLOW_PATH = path.join(ROOT, '.github', 'workflows', 'release.yml');
const RELEASING_PATH = path.join(ROOT, 'RELEASING.md');
const PACKAGE_JSON_PATH = path.join(ROOT, 'package.json');

function splitWorkflowSections(yaml) {
  const jobsHeader = yaml.match(/^jobs:\s*$/m);
  assert.ok(jobsHeader, 'release.yml must declare a top-level jobs: section');
  const top = yaml.slice(0, jobsHeader.index);
  const jobsBody = yaml.slice(jobsHeader.index + jobsHeader[0].length);

  const jobMap = {};
  const lines = jobsBody.split('\n');
  let current = null;
  for (const line of lines) {
    const m = line.match(/^  ([a-z0-9-]+):\s*$/);
    if (m) {
      current = m[1];
      jobMap[current] = [];
    } else if (current) {
      jobMap[current].push(line);
    }
  }
  const jobs = Object.fromEntries(
    Object.entries(jobMap).map(([name, blockLines]) => [name, blockLines.join('\n')]),
  );
  return { top, jobs };
}

test('release.yml enforces top-level deny-by-default permissions, semver triggers, and zero static secrets', () => {
  const yaml = fs.readFileSync(WORKFLOW_PATH, 'utf-8');
  const { top, jobs } = splitWorkflowSections(yaml);

  assert.match(top, /^permissions:\s*\{\}\s*$/m, 'top-level permissions must be {} (deny-by-default)');
  assert.ok(top.includes("'v[0-9]+.[0-9]+.[0-9]+'"), 'must trigger on stable semver tags');
  assert.ok(top.includes("'v[0-9]+.[0-9]+.[0-9]+-*'"), 'must trigger on prerelease semver tags');
  assert.match(top, /workflow_dispatch:/, 'must support manual workflow_dispatch dry-runs');
  assert.match(top, /dry_run:[\s\S]*?type:\s*boolean[\s\S]*?default:\s*true/, 'workflow_dispatch dry_run must default to true');
  assert.match(top, /concurrency:\s*\n\s+group:\s*release-\$\{\{\s*github\.ref\s*\}\}\s*\n\s+cancel-in-progress:\s*false/, 'must serialize release concurrency without cancelling active publishes');

  for (const forbidden of ['NPM_TOKEN', 'NODE_AUTH_TOKEN', 'secrets.']) {
    assert.equal(yaml.includes(forbidden), false, `release.yml must not reference ${forbidden}`);
  }

  assert.deepEqual(Object.keys(jobs).sort(), ['github-release', 'publish', 'verify']);
});

test('verify job runs all 6 mandatory gates, runtime floor checks, tag integrity, and dry-run publish', () => {
  const yaml = fs.readFileSync(WORKFLOW_PATH, 'utf-8');
  const { jobs } = splitWorkflowSections(yaml);
  const verify = jobs.verify;
  assert.ok(verify, 'missing verify job');

  assert.match(verify, /^\s+runs-on:\s*ubuntu-latest\s*$/m, 'verify must run on ubuntu-latest');
  assert.match(verify, /^\s+contents:\s*read\s*$/m, 'verify must request contents: read');
  assert.doesNotMatch(verify, /id-token:\s*write/, 'verify must not request id-token: write');
  assert.doesNotMatch(verify, /contents:\s*write/, 'verify must not request contents: write');
  assert.match(verify, /persist-credentials:\s*false/, 'verify checkout must set persist-credentials: false');
  assert.match(verify, /actions\/setup-node@v[67]/, 'verify must use actions/setup-node@v6 or later');
  assert.match(verify, /node-version:\s*'24'/, 'verify must pin Node 24');
  assert.match(verify, /package-manager-cache:\s*false/, 'verify must disable package-manager-cache');
  assert.ok(verify.includes('22, 14, 0'), 'verify must enforce Node >= 22.14.0');
  assert.ok(verify.includes('11, 5, 1'), 'verify must enforce npm >= 11.5.1');
  assert.ok(verify.includes('git merge-base --is-ancestor HEAD origin/main'), 'verify must assert tagged commit is reachable from origin/main');
  assert.ok(verify.includes('DIST_TAG="next"'), 'verify must route prereleases to dist-tag next');
  assert.ok(verify.includes('DIST_TAG="latest"'), 'verify must route stable tags to dist-tag latest');

  for (const gate of [
    'npm run tokens',
    'npm run lint',
    'npm run canon:check',
    'npm test',
    'npm run consumer:test',
    'node scripts/check-public-safety.js',
    'npm pack --pack-destination ./release-artifacts',
    'npm publish --dry-run --access public',
    'SHA256SUMS.txt',
    'actions/upload-artifact@',
  ]) {
    assert.ok(verify.includes(gate), `verify job missing required gate/step: ${gate}`);
  }
});

test('publish job enforces npm-publish environment, OIDC-only permissions, and Node 24 setup', () => {
  const yaml = fs.readFileSync(WORKFLOW_PATH, 'utf-8');
  const { jobs } = splitWorkflowSections(yaml);
  const publish = jobs.publish;
  assert.ok(publish, 'missing publish job');

  assert.match(publish, /^\s+needs:\s*verify\s*$/m, 'publish must depend on verify');
  assert.match(publish, /if:\s*github\.event_name == 'push' && github\.ref_type == 'tag'/, 'publish must run only on pushed tags');
  assert.match(publish, /^\s+runs-on:\s*ubuntu-latest\s*$/m, 'publish must run on GitHub-hosted ubuntu-latest for OIDC');
  assert.match(publish, /^\s+environment:\s*npm-publish\s*$/m, 'publish must target protected npm-publish environment');
  assert.match(publish, /^\s+id-token:\s*write\s*$/m, 'publish must request id-token: write');
  assert.match(publish, /^\s+contents:\s*read\s*$/m, 'publish must request contents: read');
  assert.doesNotMatch(publish, /contents:\s*write/, 'publish must not request contents: write');
  assert.match(publish, /persist-credentials:\s*false/, 'publish checkout must set persist-credentials: false');
  assert.match(publish, /actions\/setup-node@v[67]/, 'publish must use actions/setup-node@v6 or later');
  assert.match(publish, /node-version:\s*'24'/, 'publish must pin Node 24');
  assert.match(publish, /registry-url:\s*'https:\/\/registry\.npmjs\.org'/, 'publish must configure npmjs registry-url');
  assert.match(publish, /package-manager-cache:\s*false/, 'publish must disable package-manager-cache');
  assert.ok(publish.includes('11, 5, 1'), 'publish must assert npm >= 11.5.1');
  assert.ok(publish.includes('npm ci'), 'publish must run clean npm ci');
  assert.ok(publish.includes('npm run tokens'), 'publish must regenerate dist artifacts via npm run tokens');
  assert.ok(
    publish.includes('npm publish --access public --tag "${{ needs.verify.outputs.dist_tag }}"'),
    'publish must publish publicly with dynamic dist_tag output',
  );
});

test('github-release job isolates contents: write and creates verified release assets', () => {
  const yaml = fs.readFileSync(WORKFLOW_PATH, 'utf-8');
  const { jobs } = splitWorkflowSections(yaml);
  const rel = jobs['github-release'];
  assert.ok(rel, 'missing github-release job');

  assert.match(rel, /^\s+needs:\s*\[verify,\s*publish\]\s*$/m, 'github-release must wait for verify and publish');
  assert.match(rel, /if:\s*github\.event_name == 'push' && github\.ref_type == 'tag'/, 'github-release must run only on pushed tags');
  assert.match(rel, /^\s+runs-on:\s*ubuntu-latest\s*$/m, 'github-release must run on ubuntu-latest');
  assert.match(rel, /^\s+contents:\s*write\s*$/m, 'github-release must request contents: write');
  assert.doesNotMatch(rel, /id-token:\s*write/, 'github-release must not request id-token: write');
  assert.match(rel, /actions\/download-artifact@/, 'github-release must download release-artifacts');
  assert.match(rel, /GH_TOKEN:\s*\$\{\{\s*github\.token\s*\}\}/, 'github-release must use github.token');
  assert.ok(rel.includes('gh release create'), 'github-release must run gh release create');
  assert.ok(rel.includes('--generate-notes'), 'github-release must pass --generate-notes');
  assert.ok(rel.includes('--verify-tag'), 'github-release must pass --verify-tag');
  assert.ok(rel.includes('--prerelease'), 'github-release must handle --prerelease');
  assert.ok(rel.includes('SHA256SUMS.txt'), 'github-release must attach SHA256SUMS.txt');
});

test('package.json provenance metadata and RELEASING.md satisfy npm OIDC and public-safety contracts', () => {
  const pkg = JSON.parse(fs.readFileSync(PACKAGE_JSON_PATH, 'utf-8'));
  assert.equal(pkg.name, '@vidoxlabs/videsign');
  assert.equal(pkg.repository && pkg.repository.type, 'git');
  assert.equal(pkg.repository && pkg.repository.url, 'https://github.com/Vidoxlabs/videsign.git');
  assert.ok(typeof pkg.homepage === 'string' && pkg.homepage.length > 0, 'package.json must define homepage');
  assert.ok(pkg.bugs && typeof pkg.bugs.url === 'string' && pkg.bugs.url.length > 0, 'package.json must define bugs.url');
  assert.equal(pkg.publishConfig && pkg.publishConfig.access, 'public');

  assert.ok(fs.existsSync(RELEASING_PATH), 'RELEASING.md must exist');
  const releasing = fs.readFileSync(RELEASING_PATH, 'utf-8');
  for (const term of ['npm-publish', 'release.yml', 'Vidoxlabs', 'videsign', 'dist.attestations']) {
    assert.ok(releasing.includes(term), `RELEASING.md missing required term: ${term}`);
  }

  assert.deepEqual(
    scanPaths(['RELEASING.md', '.github/workflows/release.yml'], ROOT),
    { ok: true, hits: [] },
  );
});
