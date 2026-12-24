#!/usr/bin/env node
'use strict';

/**
 * GitHub Pages Subpath Smoke Verification.
 *
 * Stages a temporary _site directory mirroring .github/workflows/deploy-preview.yml
 * (dist/, preview/, lib/, brand/, .nojekyll, and redirect index.html), serves it
 * strictly under /videsign/ on an ephemeral localhost port, and verifies that every
 * static resource, manifest, stylesheet, script, brand asset, and all 141 active
 * component fragments return HTTP 200 with zero root-absolute subpath bugs.
 */

const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const SUBPATH = '/videsign';

const CONTENT_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.md': 'text/markdown; charset=utf-8',
};

function copyDir(src, dest) {
  fs.cpSync(src, dest, { recursive: true });
}

function stageSite(siteDir, rootDir = ROOT) {
  fs.rmSync(siteDir, { recursive: true, force: true });
  fs.mkdirSync(siteDir, { recursive: true });
  for (const dir of ['dist', 'preview', 'lib', 'brand']) {
    const full = path.join(rootDir, dir);
    if (fs.existsSync(full)) {
      copyDir(full, path.join(siteDir, dir));
    }
  }
  fs.writeFileSync(path.join(siteDir, '.nojekyll'), '', 'utf-8');
  fs.writeFileSync(
    path.join(siteDir, 'index.html'),
    [
      '<!DOCTYPE html>',
      '<html lang="en">',
      '<head>',
      '  <meta charset="UTF-8" />',
      '  <meta http-equiv="refresh" content="0; url=./preview/" />',
      '  <title>Nocturne Museum: visual catalog</title>',
      '</head>',
      '<body>',
      '  <p>Redirecting to <a href="./preview/">the videsign component catalog</a>.</p>',
      "  <script>window.location.replace('./preview/');</script>",
      '</body>',
      '</html>',
      '',
    ].join('\n'),
    'utf-8',
  );
}

function createSubpathServer(siteDir) {
  return http.createServer((req, res) => {
    const rawPath = (req.url || '/').split('?')[0].split('#')[0];
    if (rawPath !== SUBPATH && !rawPath.startsWith(`${SUBPATH}/`)) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end(`Not under ${SUBPATH}: ${rawPath}`);
      return;
    }
    let rel = rawPath.slice(SUBPATH.length).replace(/^\/+/, '');
    if (!rel || rel.endsWith('/')) rel += 'index.html';
    const candidate = path.resolve(siteDir, rel);
    if (!candidate.startsWith(path.resolve(siteDir) + path.sep) && candidate !== path.resolve(siteDir)) {
      res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Forbidden');
      return;
    }
    if (!fs.existsSync(candidate) || !fs.statSync(candidate).isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end(`Missing: ${rel}`);
      return;
    }
    const ext = path.extname(candidate).toLowerCase();
    res.writeHead(200, { 'Content-Type': CONTENT_TYPES[ext] || 'application/octet-stream' });
    fs.createReadStream(candidate).pipe(res);
  });
}

function requestText(baseUrl, urlPath) {
  return new Promise((resolve, reject) => {
    const req = http.get(`${baseUrl}${urlPath}`, (res) => {
      const chunks = [];
      res.on('data', (chunk) => chunks.push(chunk));
      res.on('end', () => {
        resolve({ status: res.statusCode || 0, body: Buffer.concat(chunks).toString('utf-8') });
      });
    });
    req.on('error', reject);
  });
}

function collectPreviewRefs(previewHtml) {
  const refs = new Set();
  const rootAbsolute = [];
  const patterns = [
    /<link\b[^>]*\bhref\s*=\s*"([^"]+)"/gi,
    /<script\b[^>]*\bsrc\s*=\s*"([^"]+)"/gi,
    /<img\b[^>]*\bsrc\s*=\s*"([^"]+)"/gi,
    /<a\b[^>]*\bhref\s*=\s*"(\.\.\/dist\/[^"]+)"/gi,
  ];
  for (const re of patterns) {
    for (const m of previewHtml.matchAll(re)) {
      const val = m[1].trim();
      if (!val || val.startsWith('#') || val.startsWith('data:') || /^https?:\/\//i.test(val)) continue;
      if (/^\/(?:dist|preview|brand|lib)\//.test(val)) {
        rootAbsolute.push(val);
      }
      refs.add(val);
    }
  }
  return { refs: [...refs].sort(), rootAbsolute };
}

async function verifyPagesSubpath(rootDir = ROOT) {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'videsign-pages-'));
  const siteDir = path.join(tmpDir, '_site');
  const server = createSubpathServer(siteDir);
  const failures = [];
  const checked = [];

  try {
    stageSite(siteDir, rootDir);
    await new Promise((resolve, reject) => {
      server.once('error', reject);
      server.listen(0, 'localhost', resolve);
    });
    const addr = server.address();
    const baseUrl = `http://localhost:${addr.port}`;

    const checkUrl = async (urlPath) => {
      const res = await requestText(baseUrl, urlPath);
      checked.push({ urlPath, status: res.status });
      if (res.status !== 200) {
        failures.push(`HTTP ${res.status} for ${urlPath}`);
      }
      return res;
    };

    const rootIdx = await checkUrl(`${SUBPATH}/index.html`);
    if (!rootIdx.body.includes('./preview/')) {
      failures.push(`${SUBPATH}/index.html missing ./preview/ redirect`);
    }

    const previewIdx = await checkUrl(`${SUBPATH}/preview/index.html`);
    const { refs, rootAbsolute } = collectPreviewRefs(previewIdx.body);
    for (const bad of rootAbsolute) {
      failures.push(`Root-absolute URL in preview/index.html breaks subpath hosting: ${bad}`);
    }

    const previewBase = new URL(`http://pages.invalid${SUBPATH}/preview/index.html`);
    const toFetch = new Set(refs.map((r) => new URL(r, previewBase).pathname));
    for (const mustHave of [
      `${SUBPATH}/dist/tokens.css`,
      `${SUBPATH}/dist/themes.css`,
      `${SUBPATH}/dist/catalog.css`,
      `${SUBPATH}/dist/site-blocks.css`,
      `${SUBPATH}/dist/site-blocks.js`,
      `${SUBPATH}/dist/pull-adapter.js`,
      `${SUBPATH}/dist/components.manifest.json`,
      `${SUBPATH}/dist/standard.json`,
      `${SUBPATH}/dist/memory-graph-explorer.json`,
      `${SUBPATH}/preview/catalog.js`,
      `${SUBPATH}/preview/catalog.css`,
    ]) {
      toFetch.add(mustHave);
    }

    const manifestRes = await checkUrl(`${SUBPATH}/dist/components.manifest.json`);
    if (manifestRes.status === 200) {
      const manifest = JSON.parse(manifestRes.body);
      for (const comp of manifest.components || []) {
        toFetch.add(`${SUBPATH}/${comp.file}`);
      }
    }

    for (const urlPath of [...toFetch].sort()) {
      if (urlPath === `${SUBPATH}/dist/components.manifest.json`) continue;
      await checkUrl(urlPath);
    }

    // Confirm requests outside /videsign/ are NOT served (proves subpath isolation)
    const outside = await requestText(baseUrl, '/preview/index.html');
    if (outside.status !== 404) {
      failures.push(`Expected 404 outside ${SUBPATH}, got ${outside.status}`);
    }

    return { ok: failures.length === 0, checkedCount: checked.length, failures };
  } finally {
    await new Promise((resolve) => server.close(() => resolve()));
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

async function main() {
  const result = await verifyPagesSubpath(ROOT);
  if (!result.ok) {
    for (const f of result.failures) process.stderr.write(`FAIL: ${f}\n`);
    process.stderr.write(`Pages subpath smoke test failed (${result.failures.length} failure(s)).\n`);
    process.exit(1);
  }
  process.stdout.write(`Pages subpath smoke test passed: ${result.checkedCount} URLs returned HTTP 200 under ${SUBPATH}/preview/\n`);
}

if (require.main === module) {
  main().catch((err) => {
    process.stderr.write(`Error: ${err.message}\n`);
    process.exit(1);
  });
}

module.exports = {
  SUBPATH,
  collectPreviewRefs,
  stageSite,
  verifyPagesSubpath,
};
