# Open-Source Release Checklist

Track remaining gates before publishing `@vidoxlabs/videsign` as a public open-source package.
Nothing in this document authorizes a license change, registry publish, or branch merge.

## 1. Licensing and Legal (CEO Approval Required)

- [ ] **Approve MIT license transition:** Replace the proprietary notice in `LICENSE` with the MIT License text only after written CEO approval.
- [ ] **Update `package.json` license field:** Change `"license": "SEE LICENSE IN LICENSE"` to `"MIT"` in the same PR as the approved `LICENSE` edit.
- [ ] **Confirm brand and canon carve-out:** Decide whether `brand/` SVG masters, `brand/repo-banners/`, and `canon/vwxyz/` character identity remain under a separate trademark/canon license rather than MIT.
- [ ] **Update `README.md` License section:** Align the public license summary with the final approved `LICENSE` text.
- [ ] **Add contributor terms:** Decide whether to include `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, and `SECURITY.md` before accepting external PRs.

## 2. ADR Ratification

- [ ] **Ratify ADR-027:** Confirm borderless tonal site canvas blocks, calibrated horizon/veil washes, and zero-dot background rules.
- [ ] **Ratify ADR-029:** Confirm the Canonical Component Contract, 4 workspace sub-facets (`conversation`, `governance-gates`, `memory-context`, `harness-eval`), `npm run component:new` scaffold generator, and single-step agent pull tools (`search_components`, `pull_component`).

## 3. Package Distribution and npm Publish Workflow

- [x] **Verify `package.json` `exports`:** Every explicit subpath export resolves after `npm run tokens` (`test/docs-sync.test.js` and `test/pack.test.js` verify this).
- [x] **Add `"files"` allowlist to `package.json`:** Published tarballs restrict to `dist/`, `lib/`, `preview/`, `consumer/`, `canon/`, `brand/`, core `scripts/` entrypoints, `mcp-server.js`, `DESIGN.md`, `SKILL.md`, `README.md`, `LICENSE`, `CONTRIBUTING.md`, and `TRADEMARKS.md`.
- [x] **Add `prepack` script:** `"prepack": "npm run tokens"` ensures `dist/` is built before packing even though `dist/` is gitignored.
- [x] **Dry-run tarball inspection:** Verified via `test/pack.test.js` (`npm pack --dry-run --json`) excluding `assets/` and `test/`.
- [x] **Draft contributor and trademark docs:** Added `CONTRIBUTING.md`, draft `TRADEMARKS.md`, and `consumer/{astro,react,html}.md` integration guides.
- [ ] **Configure npm trusted publishing / provenance:** Set up a tag-gated GitHub Actions release workflow with `--provenance` and scoped `@vidoxlabs` publish permissions (pending CEO approval).

## 4. Hosted Artifacts (CDN / GitHub Pages)

- [ ] **Publish `dist/` bundle:** Serve versioned `dist/tokens.css`, `dist/themes.css`, `dist/site-blocks.css`, `dist/chat.css`, `dist/components.manifest.json`, and `dist/standard.json` from a tagged release or GitHub Pages artifact.
- [ ] **Pin downstream consumers:** Record immutable commit SHAs and SHA-256 digests when updating downstream consumer repos (`vidoxlabs.dev`, docs hub, product workspaces).
- [ ] **Verify `{ASSET_BASE}` handling:** Confirm published CSS/HTML templates keep `{ASSET_BASE}` unresolved with zero hardcoded staging hosts.

## 5. Security and Public-Safety Audit

- [x] **Run `npm run safety:scan`:** Verified `node scripts/check-public-safety.js` exits `0` across all docs including `OPEN_SOURCE_CHECKLIST.md`, `CONTRIBUTING.md`, `TRADEMARKS.md`, and `consumer/{astro,react,html}.md`.
- [x] **Run `npm run consumer:test`:** Fail-closed token sync contracts pass.
- [x] **Confirm zero external network calls in `preview/`:** Verified via `test/pull-roundtrip.test.js` across all 141 pulled specimens.
- [ ] **Audit git history:** Check for any internal hosts, private paths, or unapproved assets prior to flipping visibility or tagging `v2.0.0`.
