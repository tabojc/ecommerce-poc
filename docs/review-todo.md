# Review TODO — ecommerce-poc

Hallazgos verificados por lectura de código y ejecución de checks (build ✅, vitest ✅ 16/16,
`npm test` ❌ sin script, ESLint ❌ no corre). Ordenado por prioridad de corrección.

> **Actualización 2026-12-10:** los ítems marcados `[x]` se resolvieron en el commit
> `f70ab64` (`astro check` 0 errores, ESLint 0 problemas, 16/16 tests). Ver
> `docs/handoff-2026-12-10.md` para el estado completo.

## P0 — Bloqueantes funcionales (el PoC no funciona end-to-end)

- [x] **Carrito roto en SSR.** `src/lib/cart.ts:28` mantiene estado module-level sobre
      `localStorage`, pero el proyecto es `output: 'server'` (`astro.config.mjs`): en el
      servidor `getCart()` siempre devuelve `[]`.
      Afecta: `src/pages/cart.astro:5`, `src/pages/checkout.astro:5`,
      `src/pages/shop.astro:7`, `src/components/Layout.astro:2`.
      Decisión: cliente-side (islands/script) o server-side con sesión.
- [x] **`src/pages/product.astro` roto.** Usa `product` sin definirlo (sin lectura de
      `Astro.params` ni fetch), no importa `Layout`, y abre `Layout` dentro de un `<div>`.
- [x] **`cart.astro` usa `item.price` inexistente.** Líneas 64, 76, 81, 162; `CartItem`
      solo tiene `productId` y `quantity` (`src/lib/cart.ts:1`). Agregar `price`/`name`
      al item o resolver desde el producto.
- [x] **HTML malformado en `shop.astro` y `checkout.astro`.** `</Layout>` sin apertura y
      frontmatter duplicado (`--- ---`).
- [ ] **Migraciones inconsistentes.** El CHECK de `orders.status` en
      `migrations/20261214_001_initial.sql` rechaza los estados documentados en
      `migrations/20261214_003_restaurant.sql` (`payment_review`, `in_kitchen`, `ready`,
      `out_for_delivery`). Alinear CHECK o validar solo en app layer y documentarlo.

## P1 — Seguridad y datos

- [ ] **Sin auth en escritura de productos.** `POST`/`PUT`/`DELETE` en
      `src/pages/api/products/index.ts` y `[id].ts` son abiertos.
- [ ] **Fuga de `error.message` al cliente** en todos los handlers de API
      (`index.ts`, `[id].ts`, `health.ts`). Loggear interno, responder mensaje genérico.
- [x] **Moneda inconsistente.** `product.astro` y `checkout.astro` formatean USD (`en-US`),
      `ProductCard.astro` y `cart.astro` formatan ARS con `price / 100`.
- [x] **Checkout falso.** `checkout.astro` usa `on:click` (directiva Alpine ya removida) y
      un `alert`; no crea orden.

## P2 — Calidad, tooling y DX

- [x] **Scripts faltantes en `package.json`**: `test`, `lint`, `typecheck`.
- [x] **ESLint no corre**: migrar `.eslintrc.cjs` a `eslint.config.*` (flat config, ESLint 10).
- [ ] **Husky sin hooks**: no existe `.husky/`; agregar `pre-commit`/`commit-msg` si se quiere
      el gate de `AGENTS.md`.
- [x] **Instalar `@astrojs/check`** para `astro check` (validación de tipos).
- [ ] **`CartDrawer.ts`**: no está registrado en ninguna página, `remove()` es TODO vacío,
      leak de listener en `disconnectedCallback` y re-registro en cada `render()`.
- [ ] **`shop.astro:6`**: `fetch` interno sin manejo de error si `/api/products` falla.
- [ ] **`wrangler.jsonc`**: `database_id` sigue en placeholder `REPLACE_WITH_D1_DATABASE_ID`.
- [ ] **Cobertura de tests**: solo `cart.ts`; agregar tests de repositorios (D1 mockeado),
      handlers de API y transiciones de estado.

## Orden sugerido de ejecución

1. Carrito (P0 #1) porque arrastra cart/shop/checkout.
2. Páginas rotas (P0 #2–#4).
3. Migraciones (P0 #5).
4. Auth + manejo de errores (P1).
5. Tooling: scripts, ESLint flat config, `astro check`, husky (P2).
