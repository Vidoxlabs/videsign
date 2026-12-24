#!/usr/bin/env node
'use strict';

/**
 * videsign CLI — Single-command discovery, pulling, starter kits, and downstream audit (ADR-029).
 *
 * Commands:
 *   videsign search [query] [--category <cat>] [--sub-facet <facet>] [--surface <surf>] [--stability <lvl>] [--limit <n>] [--json]
 *   videsign pull <id> [--target html|astro|react] [--out <dir>] [--no-tokens] [--no-provenance] [--json]
 *   videsign kit <website|docs|workspace> [--target html|astro|react] [--palette <p>] [--out <dir>] [--no-tokens] [--no-provenance] [--json]
 *   videsign audit <dir> [--json]
 */

const fs = require('fs');
const path = require('path');
const { parseFrontMatter } = require('../scripts/generate-tokens');
const {
  COMPONENT_CATALOG,
  DesignStudioError,
  pullComponent,
  pullKit,
  searchComponents,
} = require('../lib/design-studio');
const { componentNameFromId } = require('../lib/pull-adapter');

const ROOT = path.join(__dirname, '..');

function loadTokens(rootDir = ROOT) {
  const designPath = path.join(rootDir, 'DESIGN.md');
  if (!fs.existsSync(designPath)) return {};
  return parseFrontMatter(fs.readFileSync(designPath, 'utf-8'));
}

function parseCliArgs(argv) {
  const args = Array.isArray(argv) ? argv : [];
  const command = args[0] || '';
  const positionals = [];
  const flags = {
    category: undefined,
    subFacet: undefined,
    surface: undefined,
    stability: undefined,
    limit: undefined,
    target: 'html',
    palette: 'violet',
    out: undefined,
    includeTokens: true,
    withProvenance: true,
    json: false,
  };

  for (let i = 1; i < args.length; i += 1) {
    const arg = args[i];
    if (arg === '--json') { flags.json = true; continue; }
    if (arg === '--no-tokens') { flags.includeTokens = false; continue; }
    if (arg === '--no-provenance') { flags.withProvenance = false; continue; }
    if (!arg.startsWith('--')) {
      positionals.push(arg);
      continue;
    }
    const eq = arg.indexOf('=');
    const key = eq === -1 ? arg.slice(2) : arg.slice(2, eq);
    const val = eq === -1 ? args[i + 1] : arg.slice(eq + 1);
    if (eq === -1) i += 1;

    if (key === 'category') flags.category = val;
    else if (key === 'sub-facet' || key === 'subFacet') flags.subFacet = val;
    else if (key === 'surface') flags.surface = val;
    else if (key === 'stability') flags.stability = val;
    else if (key === 'limit') flags.limit = Number(val);
    else if (key === 'target') flags.target = String(val || 'html').toLowerCase();
    else if (key === 'palette') flags.palette = String(val || 'violet').toLowerCase();
    else if (key === 'out') flags.out = val;
  }

  return { command, positionals, flags };
}

function fileExtensionForTarget(target) {
  if (target === 'astro') return '.astro';
  if (target === 'react') return '.tsx';
  return '.html';
}

function outputFileNameForComponent(id, target) {
  if (target === 'react') return `${componentNameFromId(id)}.tsx`;
  if (target === 'astro') return `${componentNameFromId(id)}.astro`;
  return `${id}.html`;
}

function buildKnownTokenSet(rootDir = ROOT) {
  const tokens = loadTokens(rootDir);
  const known = new Set([
    '--vi-surface-canvas',
    '--vi-surface-shell',
    '--vi-surface-card',
    '--vi-surface-elevated',
    '--vi-surface-recessed',
    '--vi-surface-primary',
    '--vi-surface-floating',
    '--vi-ink-primary',
    '--vi-ink-secondary',
    '--vi-ink-muted',
    '--vi-border-subtle',
    '--vi-border-interactive',
    '--vi-border-strong',
    '--vi-accent-focus',
    '--vi-accent-ink',
    '--vi-accent-solid',
    '--vi-accent-on-solid',
    '--vi-accent-soft',
    '--vi-accent-border',
    '--vi-font-sans',
    '--vi-font-mono',
    '--vi-wash-horizon',
    '--vi-wash-veil',
  ]);
  for (const [cat, entries] of Object.entries(tokens || {})) {
    for (const key of Object.keys(entries || {})) {
      known.add(`--vi-${cat}-${key}`);
    }
  }
  const distDir = path.join(rootDir, 'dist');
  if (fs.existsSync(distDir)) {
    for (const file of fs.readdirSync(distDir).filter((f) => f.endsWith('.css'))) {
      const css = fs.readFileSync(path.join(distDir, file), 'utf-8');
      for (const m of css.matchAll(/(--vi-[a-z0-9-]+)\s*:/gi)) {
        known.add(m[1]);
      }
    }
  }
  const libDir = path.join(rootDir, 'lib');
  if (fs.existsSync(libDir)) {
    for (const file of fs.readdirSync(libDir).filter((f) => f.endsWith('.css'))) {
      const css = fs.readFileSync(path.join(libDir, file), 'utf-8');
      for (const m of css.matchAll(/(--vi-[a-z0-9-]+)\s*:/gi)) {
        known.add(m[1]);
      }
    }
  }
  return known;
}

function collectAuditableFiles(dirPath) {
  const out = [];
  const exts = new Set(['.html', '.astro', '.tsx', '.jsx', '.css']);
  function walk(cur) {
    const stat = fs.statSync(cur);
    if (stat.isFile()) {
      if (exts.has(path.extname(cur).toLowerCase())) out.push(cur);
      return;
    }
    for (const entry of fs.readdirSync(cur, { withFileTypes: true })) {
      if (entry.name === 'node_modules' || entry.name === '.git' || entry.name === 'dist') continue;
      const full = path.join(cur, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.isFile() && exts.has(path.extname(entry.name).toLowerCase())) out.push(full);
    }
  }
  walk(dirPath);
  return out.sort();
}

function auditFileContent(relPath, content, knownTokens) {
  const findings = [];
  const isCss = relPath.endsWith('.css');
  const bare = isCss
    ? content.replace(/\/\*[\s\S]*?\*\//g, '')
    : content
        .replace(/<!--[\s\S]*?-->/g, '')
        .replace(/\{\/\*[\s\S]*?\*\/\}/g, '');

  // ADR-001: drop-shadow utilities banned
  const shadowMatch = bare.match(/\bshadow-(?:sm|md|lg|xl|2xl)\b/);
  if (shadowMatch) {
    findings.push({ file: relPath, rule: 'ADR-001', message: `Forbidden drop-shadow utility "${shadowMatch[0]}".` });
  }

  // eslint.config.js: arbitrary Tailwind bracket values banned
  if (!isCss) {
    const arbMatch = bare.match(/\b(?:w|h|min-w|min-h|max-w|max-h|p|px|py|pt|pb|pl|pr|m|mx|my|mt|mb|ml|mr|gap|text|bg|border|rounded|leading|tracking)-\[[^\]]+\]/);
    if (arbMatch) {
      findings.push({ file: relPath, rule: 'no-arbitrary-value', message: `Arbitrary Tailwind value "${arbMatch[0]}".` });
    }
    // Inline style="..." attribute banned (allow JSX style={{ ... }} only if converted)
    if (/\sstyle\s*=\s*["']/.test(bare)) {
      findings.push({ file: relPath, rule: 'ADR-029', message: 'Inline style="..." attribute found; use semantic classes or tokens.' });
    }
    // Raw viewport heights banned
    const vhMatch = bare.match(/\b(?:min-h-screen|h-screen)\b/);
    if (vhMatch) {
      findings.push({ file: relPath, rule: 'ADR-025', message: `Raw viewport height "${vhMatch[0]}"; use min-h-dvh.` });
    }
    // External asset loads banned
    const extSrc = bare.match(/<(?:img|script|iframe|source|video|audio|embed)\b[^>]*\b(?:src|srcset)\s*=\s*["']https?:\/\/[^"']+/i)
      || bare.match(/<link\b[^>]*\bhref\s*=\s*["']https?:\/\/[^"']+/i);
    if (extSrc) {
      findings.push({ file: relPath, rule: 'ADR-002', message: 'External http(s) asset load detected; use {ASSET_BASE} or local package imports.' });
    }
    // Em/en-dash ban in rendered text nodes (ignore code comments / URLs)
    const textOnly = bare
      .replace(/^---[\s\S]*?---/, '')
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/<[^>]+>/g, ' ');
    if (/[\u2013\u2014]/.test(textOnly)) {
      findings.push({ file: relPath, rule: 'ADR-025', message: 'Em-dash or en-dash found in UI copy.' });
    }
  } else if (/url\(\s*["']?https?:\/\//i.test(bare)) {
    findings.push({ file: relPath, rule: 'ADR-002', message: 'External http(s) url() asset load in CSS.' });
  }

  // ADR-027: dot-grid background patterns banned
  if (/radial-gradient\([^)]*\d+(?:\.\d+)?px\s*,\s*transparent|\bambient-dots\b/i.test(bare)) {
    findings.push({ file: relPath, rule: 'ADR-027', message: 'Dot-grid background pattern banned; use calm tonal washes.' });
  }

  // ADR-029: stale/unknown --vi-* token references
  for (const m of bare.matchAll(/\b(?:--vi-(?:colors|typography|spacing|space|size|transition|effects)-[a-z0-9-]+)\b/gi)) {
    if (!knownTokens.has(m[0])) {
      findings.push({ file: relPath, rule: 'ADR-029', message: `Unknown or stale token reference "${m[0]}".` });
    }
  }

  return findings;
}

function auditDirectory(targetDir, rootDir = ROOT) {
  const absDir = path.resolve(targetDir);
  if (!fs.existsSync(absDir)) {
    throw new DesignStudioError('MISSING_DIR', `Audit directory not found: ${targetDir}`);
  }
  const knownTokens = buildKnownTokenSet(rootDir);
  const files = collectAuditableFiles(absDir);
  const findings = [];
  for (const full of files) {
    const rel = path.relative(absDir, full) || path.basename(full);
    const content = fs.readFileSync(full, 'utf-8');
    findings.push(...auditFileContent(rel, content, knownTokens));
  }
  return {
    ok: findings.length === 0,
    directory: targetDir,
    filesScanned: files.length,
    findingCount: findings.length,
    findings,
  };
}

function writeOutFile(outDir, fileName, content) {
  fs.mkdirSync(outDir, { recursive: true });
  const dest = path.join(outDir, fileName);
  fs.writeFileSync(dest, content, 'utf-8');
  return dest;
}

function usageText() {
  return [
    'Usage:',
    '  videsign search [query] [--category <cat>] [--sub-facet <facet>] [--surface <surf>] [--stability <lvl>] [--limit <n>] [--json]',
    '  videsign pull <id> [--target html|astro|react] [--out <dir>] [--no-tokens] [--no-provenance] [--json]',
    '  videsign kit <website|docs|workspace> [--target html|astro|react] [--palette <p>] [--out <dir>] [--no-tokens] [--no-provenance] [--json]',
    '  videsign audit <dir> [--json]',
  ].join('\n');
}

function runCli(argv, rootDir = ROOT) {
  const { command, positionals, flags } = parseCliArgs(argv);
  const tokens = loadTokens(rootDir);

  if (!command || command === 'help' || command === '--help' || command === '-h') {
    return { exitCode: 0, stdout: `${usageText()}\n`, stderr: '' };
  }

  try {
    if (command === 'search') {
      const res = searchComponents({
        query: positionals.join(' ') || undefined,
        category: flags.category,
        subFacet: flags.subFacet,
        surface: flags.surface,
        stability: flags.stability,
        limit: flags.limit,
      }, COMPONENT_CATALOG, rootDir);
      if (flags.json) {
        return { exitCode: 0, stdout: `${JSON.stringify(res, null, 2)}\n`, stderr: '' };
      }
      const lines = [`Matched ${res.totalMatches} specimen(s) (showing ${res.returned}):`];
      for (const item of res.results) {
        lines.push(`  ${item.id}  [${item.category} / ${item.subFacet} · ${item.adr}]  ${item.summary}`);
      }
      return { exitCode: 0, stdout: `${lines.join('\n')}\n`, stderr: '' };
    }

    if (command === 'pull') {
      const id = positionals[0];
      if (!id) {
        return { exitCode: 1, stdout: '', stderr: `Error: missing component <id>.\n${usageText()}\n` };
      }
      const bundle = pullComponent({
        id,
        target: flags.target,
        includeTokens: flags.includeTokens,
        withProvenance: flags.withProvenance,
      }, tokens, rootDir, COMPONENT_CATALOG);

      const written = [];
      if (flags.out) {
        const outDir = path.resolve(flags.out);
        const fileName = outputFileNameForComponent(bundle.id, bundle.target);
        written.push(writeOutFile(outDir, fileName, `${bundle.markup}\n`));
        if (bundle.cssTokensBlock) {
          written.push(writeOutFile(outDir, `${bundle.id}.tokens.css`, `${bundle.cssTokensBlock}\n`));
        }
      }

      if (flags.json) {
        return { exitCode: 0, stdout: `${JSON.stringify({ ...bundle, writtenFiles: written }, null, 2)}\n`, stderr: '' };
      }
      if (written.length > 0) {
        return {
          exitCode: 0,
          stdout: [
            `Pulled "${bundle.id}" (${bundle.target}) -> ${written.join(', ')}`,
            `CSS deps: ${bundle.cssDeps.join(', ')}`,
            `JS deps: ${bundle.jsDeps.length ? bundle.jsDeps.join(', ') : 'none'}`,
            bundle.initHook ? `Lifecycle: ${bundle.initHook}` : 'Lifecycle: pure markup',
          ].join('\n') + '\n',
          stderr: '',
        };
      }
      return { exitCode: 0, stdout: `${bundle.markup}\n`, stderr: '' };
    }

    if (command === 'kit') {
      const surface = positionals[0];
      if (!surface) {
        return { exitCode: 1, stdout: '', stderr: `Error: missing kit <website|docs|workspace>.\n${usageText()}\n` };
      }
      const kit = pullKit({
        surface,
        target: flags.target,
        palette: flags.palette,
        includeTokens: flags.includeTokens,
        withProvenance: flags.withProvenance,
      }, tokens, rootDir, COMPONENT_CATALOG);

      const written = [];
      if (flags.out) {
        const outDir = path.resolve(flags.out);
        for (const comp of kit.components) {
          written.push(writeOutFile(outDir, comp.fileName, `${comp.markup}\n`));
        }
        written.push(writeOutFile(outDir, 'imports.txt', `${kit.sharedImportsSnippet}\n`));
        if (kit.cssTokensBlock) {
          written.push(writeOutFile(outDir, `${kit.surface}.tokens.css`, `${kit.cssTokensBlock}\n`));
        }
        written.push(writeOutFile(outDir, 'kit.manifest.json', `${JSON.stringify({
          schemaVersion: kit.schemaVersion,
          surface: kit.surface,
          target: kit.target,
          palette: kit.palette,
          cssDeps: kit.cssDeps,
          jsDeps: kit.jsDeps,
          components: kit.components.map((c) => ({ id: c.id, fileName: c.fileName, adr: c.adr, initHook: c.initHook })),
          slotLayoutNotes: kit.slotLayoutNotes,
        }, null, 2)}\n`));
      }

      if (flags.json) {
        return { exitCode: 0, stdout: `${JSON.stringify({ ...kit, writtenFiles: written }, null, 2)}\n`, stderr: '' };
      }
      const lines = [
        `Kit "${kit.surface}" (${kit.target}, palette: ${kit.palette}) — ${kit.components.length} components`,
        `Shared CSS deps (${kit.cssDeps.length}): ${kit.cssDeps.join(', ')}`,
        `Shared JS deps (${kit.jsDeps.length}): ${kit.jsDeps.length ? kit.jsDeps.join(', ') : 'none'}`,
      ];
      if (written.length > 0) {
        lines.push(`Wrote ${written.length} file(s) to ${path.resolve(flags.out)}`);
      } else {
        lines.push('');
        lines.push('Shared imports:');
        lines.push(kit.sharedImportsSnippet);
        lines.push('');
        lines.push('Ordered components:');
        for (const comp of kit.components) {
          lines.push(`  - ${comp.id} -> ${comp.fileName} (${comp.adr})`);
        }
      }
      return { exitCode: 0, stdout: `${lines.join('\n')}\n`, stderr: '' };
    }

    if (command === 'audit') {
      const targetDir = positionals[0] || '.';
      const report = auditDirectory(targetDir, rootDir);
      if (flags.json) {
        return { exitCode: report.ok ? 0 : 1, stdout: `${JSON.stringify(report, null, 2)}\n`, stderr: '' };
      }
      if (report.ok) {
        return {
          exitCode: 0,
          stdout: `Audit clean: scanned ${report.filesScanned} file(s) in ${targetDir} (0 violations).\n`,
          stderr: '',
        };
      }
      const lines = [`Audit found ${report.findingCount} violation(s) across ${report.filesScanned} file(s):`];
      for (const f of report.findings) {
        lines.push(`  ${f.file} [${f.rule}]: ${f.message}`);
      }
      return { exitCode: 1, stdout: '', stderr: `${lines.join('\n')}\n` };
    }

    return { exitCode: 1, stdout: '', stderr: `Error: unknown command "${command}".\n${usageText()}\n` };
  } catch (err) {
    if (err instanceof DesignStudioError) {
      return { exitCode: 1, stdout: '', stderr: `Error [${err.code}]: ${err.message}\n` };
    }
    throw err;
  }
}

function main() {
  const result = runCli(process.argv.slice(2), ROOT);
  if (result.stdout) process.stdout.write(result.stdout);
  if (result.stderr) process.stderr.write(result.stderr);
  process.exit(result.exitCode);
}

if (require.main === module) {
  main();
}

module.exports = {
  auditDirectory,
  auditFileContent,
  buildKnownTokenSet,
  fileExtensionForTarget,
  parseCliArgs,
  runCli,
};
