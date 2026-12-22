# Plain HTML Integration Guide

Consume `@vidoxlabs/videsign` fragments directly in static HTML pages with zero build-step
dependencies.

## 1. Install or vendor `dist/`

```bash
npm install @vidoxlabs/videsign
```

## 2. Pull a fragment or starter kit

```bash
npx videsign pull announcement-ribbon --target html --out public/vi
npx videsign kit docs --target html --out public/vi
```

## 3. Include required stylesheets and root attributes

Include `tokens.css`, `themes.css`, and only the suite stylesheets listed by the pull output:

```html
<!DOCTYPE html>
<html lang="en" data-theme="dark" data-palette="violet" data-motion="full">
  <head>
    <link rel="stylesheet" href="./node_modules/@vidoxlabs/videsign/dist/tokens.css" />
    <link rel="stylesheet" href="./node_modules/@vidoxlabs/videsign/dist/themes.css" />
    <link rel="stylesheet" href="./node_modules/@vidoxlabs/videsign/dist/site-blocks.css" />
    <script defer src="./node_modules/@vidoxlabs/videsign/dist/site-blocks.js"></script>
  </head>
  <body>
    <!-- Paste pulled HTML fragment here -->
  </body>
</html>
```

Interactive `site-blocks` auto-initialize on `DOMContentLoaded` and expose
`ViSiteBlocks.mount(root) -> () => void` for manual mount/unmount control.

## 4. Replace `{ASSET_BASE}`

If a fragment contains `{ASSET_BASE}`, replace it at deploy time with your asset host.
Never commit hardcoded staging hosts.

## 5. Audit pulled files

```bash
npx videsign audit public/vi
```
