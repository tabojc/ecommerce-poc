# layout-tailwind-fix

## Objective

Integrate Tailwind CSS v4 and fix invalid HTML nesting in the ecommerce PoC project.

## Branch

`dev`

## Delivery Strategy

Local work-unit commits only; no push until user decides. Build and dev smoke checks are run inline before committing.

## Test Runner

```bash
npm run build && npx astro dev --port 4321 > /tmp/astro-dev.log 2>&1 & sleep 12 curl -s -o /dev/null -w "%{http_code}" http://localhost:4321/ && echo "" pkill -f "astro dev" 2>/dev/null
```

## Specs

S1: Remove conflicting Tailwind v3 config files (`tailwind.config.cjs`, `postcss.config.mjs`).
S2: Create global Tailwind CSS file `src/styles/tailwind.css` using `@import "tailwindcss"` and custom brand palette via `@theme`.
S3: Add import of tailwind.css to `src/components/Layout.astro`.
S4: Remove outer `<div class="container mx-auto px-4 py-8">` wrapper around `<Layout>` in `src/pages/index.astro`.
S5: Fix `/pages/shop.astro` invalid URL for API fetch and destructure API response.
S6: Fix `/pages/checkout.astro` invalid container div wrapping Layout.
S6: Fix cart store to avoid nanostores subscription errors.
S6: Fix cart usage in pages/components.

## Tasks

T1: Delete `tailwind.config.cjs` and `postcss.config.mjs`.
T2: Create `src/styles/tailwind.css`.
T3: Edit `src/components/Layout.astro` → add `import '../styles/tailwind.css';`.
T4: Edit `src/pages/index.astro` → remove line `<div class="container mx-auto px-4 py-8">\n  <Layout>`.
T5: Stage and commit all changes.
T6: Fix `/pages/checkout.astro` and `/pages/shop.astro` invalid container div wrapping Layout.

## Log

L1: User asked to validate layout and documentation of Tailwind. Found that Tailwind was not integrated (no CSS import), used v3 config files incompatible with Vite plugin, and had an invalid HTML structure wrapping Layout in a container div.
L2: 2026-11-26 — Commit `25aa494` created on `dev` with message `fix(css): integrate tailwind v4 and fix layout nesting`. Build and dev smoke check passed (HTTP 200).
L3: 2026-11-26 — Commit `6ed00a3` fixed invalid container div in shop and checkout pages.
L4: 2026-11-26 — Commit `72ac2ae` fixed cart store (nanostores subscription errors) and shop API fetch (invalid URL + response destructuring). All routes `/`, `/shop`, `/checkout` return 200.
