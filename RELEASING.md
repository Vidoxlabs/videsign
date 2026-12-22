# Releasing `@vidoxlabs/videsign`

Releases are automated by [.github/workflows/release.yml](.github/workflows/release.yml) using **npm Trusted Publishing (OIDC)** with automatic SLSA Build Level 3 provenance attestations. No long-lived `NPM_TOKEN` or `NODE_AUTH_TOKEN` secrets are stored in GitHub.

## Architecture and Permissions

The workflow splits responsibilities across three least-privilege jobs (top-level `permissions: {}`):

| Job | Runner | Environment | Permissions | Purpose |
| --- | --- | --- | --- | --- |
| `verify` | `ubuntu-latest` | — | `contents: read` | Asserts Node >= `22.14.0` and npm >= `11.5.1`, checks tag/version parity and `origin/main` reachability, runs all 6 quality/safety gates, builds tarball + `SHA256SUMS.txt`, and runs `npm publish --dry-run`. |
| `publish` | `ubuntu-latest` | `npm-publish` | `id-token: write`, `contents: read` | Requires manual approval before minting an OIDC token, runs clean `npm ci` + `npm run tokens`, and publishes publicly via `npm publish --access public --tag <latest|next>`. |
| `github-release` | `ubuntu-latest` | — | `contents: write` | Downloads the verified tarball and `SHA256SUMS.txt` from `verify` and creates the immutable GitHub Release via `gh release create --generate-notes --verify-tag`. |

Prerelease versions (containing `-`, such as `-alpha.0`, `-beta.0`, or `-rc.0`) automatically route to npm dist-tag `next` and mark the GitHub Release with `--prerelease`. Stable versions route to `latest`.

## Runtime Requirements

- GitHub-hosted `ubuntu-latest` runner (required for npm OIDC token exchange)
- Node.js `>= 22.14.0` (workflow pins `node-version: '24'`)
- npm CLI `>= 11.5.1` (bundled with Node 24)
- `package-manager-cache: false` (pristine `npm ci` on every release build)

## One-Time Setup

### 1. GitHub Environment (`npm-publish`)

In `Vidoxlabs/videsign` → **Settings** → **Environments**:

1. Create an environment named **`npm-publish`**.
2. Enable **Required reviewers** and add the designated release approver(s).
3. Under **Deployment branches and tags**, restrict deployments to tags matching **`v*`**.

### 2. First-Publish Bootstrap & npmjs.com Trusted Publisher

npm requires a package to exist on the registry before its Trusted Publisher settings page becomes available:

1. Perform the one-time initial bootstrap publish of `@vidoxlabs/videsign` (for example, `v0.1.0`) under 2FA.
2. In npmjs.com → `@vidoxlabs/videsign` → **Settings** → **Trusted Publisher** → **GitHub Actions**, configure:
   - **Organization:** `Vidoxlabs`
   - **Repository:** `videsign`
   - **Workflow filename:** `release.yml`
   - **Environment name:** `npm-publish`
   - **Allowed actions:** `npm publish`
3. Under **Publishing access**, select **Require two-factor authentication and disallow tokens** so only approved OIDC runs of `release.yml` can publish future versions.

## Dry-Run Verification (No Tag Required)

Before cutting a release, run the full verification and dry-run publish pipeline without publishing:

- GitHub UI: **Actions** → **Release** → **Run workflow** (branch `main`, `dry_run: true`).
- Only `verify` runs; `publish` and `github-release` are skipped automatically.

## Standard Release Flow

1. Ensure `main` is clean, synced, and CI is green.
2. Bump the version on `main` (creates the commit and matching `vX.Y.Z` tag):
   ```sh
   npm version patch   # or: minor | major | prerelease --preid=rc
   ```
3. Push the commit and tag:
   ```sh
   git push origin main --follow-tags
   ```
4. Wait for the `verify` job to pass in **Actions** → **Release**.
5. Review the pending **`npm-publish`** deployment and click **Approve** to authorize OIDC publishing.
6. After `publish` and `github-release` succeed, verify registry metadata and provenance attestations:
   ```sh
   npm view @vidoxlabs/videsign --json
   ```
   Confirm the returned object includes `dist.attestations` and the expected `dist-tags` entry (`latest` or `next`).
