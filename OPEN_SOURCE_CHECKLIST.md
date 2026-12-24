# Open-Source Release Checklist

Track remaining gates before publishing `@vidoxlabs/videsign` as a public open-source package.
Nothing in this document authorizes a license change, registry publish, or branch merge.

## 1. Licensing and Legal (CEO Approval Required)

- [x] **Approve MIT license transition:** Replaced `LICENSE` with MIT License text (PR #53).
- [x] **Update `package.json` license field:** Updated `"license"` to `"MIT"` in `package.json` and `package-lock.json` (PR #53).
- [x] **Confirm brand and canon carve-out:** `TRADEMARKS.md` excludes the Vidoxlabs name, mark, `brand/`, `brand/repo-banners/`, and `canon/vwxyz/` from the MIT license grant.
- [x] **Update `README.md` License section:** Aligned the public license summary with the MIT `LICENSE` and `TRADEMARKS.md` (PR #53).
- [ ] **Add contributor terms:** `CONTRIBUTING.md` is added; decide whether to include `CODE_OF_CONDUCT.md` and `SECURITY.md` before accepting external PRs.

## 2. ADR Ratification

- [ ] **Ratify ADR-027:** Confirm borderless tonal site canvas blocks, calibrated horizon/veil washes, and zero-dot background rules.
- [ ] **Ratify ADR-029:** Confirm the Canonical Component Contract, 4 workspace sub-facets (`conversation`, `governance-gates`, `memory-context`, `harness-eval`), `npm run component:new` scaffold generator, and single-step agent pull tools (`search_components`, `pull_component`).
- [ ] **Ratify ADR-030:** Confirm the 3D avatar canon, the 55,000 triangle limit, the derived shadow colours, and the `TRADEMARKS.md` entry for 3D persona figures. Choose the usage licence before any figure is released.

## 3. Package Distribution and npm Publish Workflow

- [x] **Verify `package.json` `exports`:** Every explicit subpath export resolves after `npm run tokens` (`test/docs-sync.test.js` and `test/pack.test.js` verify this).
- [x] **Add `"files"` allowlist to `package.json`:** Minimal explicit allowlist shipping `dist/`, required `lib/*.js` runtime modules, `preview/*.html` (excluding catalog-only `index.html` / `catalog.{css,js}`), `consumer/` runtime + guides (excluding `consumer/test/`), required `scripts/` entrypoints, `mcp-server.js`, `DESIGN.md`, `SKILL.md`, `README.md`, `CONTRIBUTING.md`, `TRADEMARKS.md`, and `LICENSE`.
- [x] **Add `prepack` script:** `"prepack": "npm run tokens"` ensures `dist/` is built before packing even though `dist/` is gitignored.
- [x] **Dry-run tarball inspection & size/boundary gates:** Verified via `test/pack.test.js` (`250` files, `3,862,697` bytes unpacked / `630,289` bytes `.tgz`, budgets `5 MiB` unpacked / `1.5 MiB` `.tgz`; excludes `brand/`, `canon/`, `assets/`, `test/`, `consumer/test/`, `.github/`, and binary/raster media; runs standalone `videsign` CLI smoke checks inside an extracted temp tarball).
- [x] **Draft contributor and trademark docs:** Added `CONTRIBUTING.md`, draft `TRADEMARKS.md`, and `consumer/{astro,react,html}.md` integration guides.
- [x] **Add OIDC release workflow & runbook:** Added `.github/workflows/release.yml` (least-privilege `verify` / `publish` / `github-release` jobs gated by `environment: npm-publish`, zero static tokens, Node 24, `package-manager-cache: false`), `package.json` provenance metadata (`repository`, `homepage`, `bugs`, `publishConfig.access: "public"`), `RELEASING.md`, and `test/release-workflow.test.js`.
- [ ] **Configure npm trusted publishing & `npm-publish` environment (CEO action):** Create the protected `npm-publish` GitHub Environment (required reviewer + `v*` tag rule), complete the one-time initial 2FA bootstrap publish of `@vidoxlabs/videsign`, bind `release.yml` on npmjs.com Trusted Publisher settings, and lock publishing access to "Require two-factor authentication and disallow tokens".
- [ ] **Cut initial public release tag:** Push the first approved semver tag (`v0.1.0` or target launch version) and approve `npm-publish` deployment.

## 4. Hosted Artifacts (CDN / GitHub Pages)

- [ ] **Publish `dist/` bundle:** Serve versioned `dist/tokens.css`, `dist/themes.css`, `dist/site-blocks.css`, `dist/chat.css`, `dist/components.manifest.json`, and `dist/standard.json` from a tagged release or GitHub Pages artifact.
- [ ] **Pin downstream consumers:** Record immutable commit SHAs and SHA-256 digests when updating downstream consumer repos (`vidoxlabs.dev`, docs hub, product workspaces).
- [ ] **Verify `{ASSET_BASE}` handling:** Confirm published CSS/HTML templates keep `{ASSET_BASE}` unresolved with zero hardcoded staging hosts.

## 5. Security and Public-Safety Audit

- [x] **Run `npm run safety:scan`:** Verified `node scripts/check-public-safety.js` exits `0` across all docs including `OPEN_SOURCE_CHECKLIST.md`, `CONTRIBUTING.md`, `TRADEMARKS.md`, and `consumer/{astro,react,html}.md`.
- [x] **Run `npm run consumer:test`:** Fail-closed token sync contracts pass.
- [x] **Confirm zero external network calls in `preview/`:** Verified via `test/pull-roundtrip.test.js` across all 141 pulled specimens.
- [ ] **Audit git history:** Check for any internal hosts, private paths, or unapproved assets prior to flipping visibility or tagging `v2.0.0`.
