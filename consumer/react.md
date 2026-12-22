# React and Next.js Integration Guide

Consume `@vidoxlabs/videsign` components as typed `.tsx` modules with normalized JSX attributes,
parsed style objects, escaped text braces, and StrictMode-safe `useEffect` mount/teardown hooks.

## 1. Install

```bash
npm install @vidoxlabs/videsign
```

## 2. Pull a component or starter kit

```bash
npx videsign pull owner-approval-gate --target react --out src/components/vi
npx videsign kit workspace --target react --palette wisteria --out src/components/vi
```

Every pulled `.tsx` file includes:
- A JSDoc provenance header (`@videsign-provenance`).
- Exact CSS and JS module imports from `@vidoxlabs/videsign/dist/*`.
- A typed `export interface <ComponentName>Props` accepting `theme`, `palette`, `motion`, `className`, and `children`.
- Normalized JSX (`className`, `htmlFor`, `tabIndex`, `readOnly`, camelCase SVG attributes, `defaultChecked`, self-closed void tags, escaped literal `{`/`}` in text nodes).
- For interactive modules, a `useEffect` hook calling the idempotent controller initializer and returning its `destroy()` cleanup for React 18/19 StrictMode.

## 3. Next.js App Router note

Add `'use client';` at the top of pulled `.tsx` components that use `useEffect` and `useRef`.
Load global token stylesheets once in `app/layout.tsx`:

```tsx
import '@vidoxlabs/videsign/dist/tokens.css';
import '@vidoxlabs/videsign/dist/themes.css';
```

## 4. Audit pulled files

```bash
npx videsign audit src/components/vi
```
