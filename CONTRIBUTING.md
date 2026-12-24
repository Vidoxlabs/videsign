# Contributing to videsign

Thank you for contributing to the **Nocturne Museum** design system (`@vidoxlabs/videsign`).
Follow these rules so tokens, generated artifacts, and component contracts stay deterministic.

## 1. Single Source of Truth for Tokens

- All design tokens originate in `DESIGN.md` YAML front-matter using the 4-part semantic matrix:
  `category-role-variant-state`.
- Never hand-edit generated files in `dist/`. Regenerate them after any change:

```bash
npm run tokens
```

- Keep the Tailwind 3 pin (`tailwindcss` 3 and `eslint-plugin-tailwindcss` 3.18.3) until a
  coordinated migration moves the plugin, engine, and platform emitters together.

## 2. Creating or Updating Components (ADR-029)

Use the scaffold generator for new components:

```bash
npm run component:new -- --id <slug> --category <cat>
```

Every active fragment must:
- Avoid `shadow-sm` / `shadow-md` / `shadow-lg` / `shadow-xl` / `shadow-2xl` (ADR-001).
- Avoid arbitrary Tailwind bracket classes (`eslint.config.js`), inline `style="..."`, and dot-grid backgrounds.
- Maintain WCAG AA contrast (`>= 4.5:1` text, `>= 3.0:1` non-text) and `44px` minimum interactive targets.
- Keep `Xylia` never text and never alone, and avoid gradients between signature colors.
- Use `{ASSET_BASE}` for image placeholders with zero external network requests.
- Implement idempotent `init*(root) -> { destroy() }` lifecycle cleanup for any interactive JS controller.

## 3. Rules and ADRs

- Record new design rules as an ADR in `SKILL.md` and mirror the prose in `DESIGN.md`.
- If agents require machine-readable data, update `scripts/generate-standard.js` and `test/standard.test.js`.

## 4. Verification Before Opening a Pull Request

Run all checks locally and report exact results in your PR description:

```bash
npm run tokens
npm run lint
npm run canon:check
npm test
npm run consumer:test
node scripts/check-public-safety.js
```

## 5. Licensing and Trademarks

Contributions are reviewed under the current repository license terms in [LICENSE](LICENSE).
Brand marks, banners, and VWXYZ character canon materials are covered separately in
[TRADEMARKS.md](TRADEMARKS.md).
