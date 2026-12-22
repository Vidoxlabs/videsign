# Astro Integration Guide

Consume `@vidoxlabs/videsign` components in Astro with typed props, slot wiring, deduplicated
stylesheets, and View Transitions lifecycle cleanup (`astro:page-load` / `astro:before-swap`).

## 1. Install

```bash
npm install @vidoxlabs/videsign
```

## 2. Pull a single component or surface kit

```bash
npx videsign pull canvas-atmosphere-backdrop --target astro --out src/components/vi
npx videsign kit website --target astro --palette violet --out src/components/vi
```

Every pulled `.astro` file includes:
- A provenance header (`@videsign-provenance`) referencing the component ID, ADR, and manifest version.
- Required `@vidoxlabs/videsign/dist/*.css` frontmatter imports.
- A typed `export interface Props` for `theme`, `palette`, `motion`, and `class`.
- A `<slot />` boundary for downstream content composition.
- When the specimen has interactive JS, an idempotent `mount(root) => () => void` script bound to `astro:page-load` and cleaned up on `astro:before-swap`.

## 3. Root HTML attributes

Set theme, palette, and motion polarity on `<html>` (or per-section wrapper):

```astro
<html lang="en" data-theme="dark" data-palette="violet" data-motion="full">
  <body>
    <slot />
  </body>
</html>
```

## 4. Audit pulled files

```bash
npx videsign audit src/components/vi
```
