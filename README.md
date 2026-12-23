# E-commerce PoC — Cloudflare Free Tier

Un Proof of Concept de e-commerce 100% en Cloudflare ($0/mes).

## Stack

- **Framework:** Astro (SSR, `@astrojs/cloudflare`)
- **UI:** Tailwind CSS + Vanilla TypeScript + Web Components
- **Database:** Cloudflare D1 (SQLite)
- **Storage:** Cloudflare R2 (imágenes de productos)
- **Cart:** Client-side (`localStorage` + custom store en `src/lib/cart.ts`)
- **TypeScript:** Estricto
- **ORM:** No (raw SQL con prepared statements)
- **Arquitectura:** Patrón Repositorio (interfaces + implementaciones)

## Propósito

Demostrar una arquitectura limpia y desacoplada para un e-commerce que:

- Corre en el tier gratuito de Cloudflare
- Es fácil de intercambiar backends (D1 → PostgreSQL, R2 → S3)
- Es testable (inyección de mocks en tests unitarios)
- Tiene control de errores robusto en producción (sin leaks de stack trace al usuario)

## Documentación

- [Patrón Repositorio](docs/repository-pattern.md)
- [Precios & Monetización](docs/pricing.md)
- [Plan de Ingresos Conjunto (con Jesús David)](docs/revenue-plan.md)

## Estructura del Proyecto

```
src/
├── lib/
│   ├── db/
│   │   ├── interfaces.ts   → Contratos (ProductRepository, OrderRepository)
│   │   └── d1.ts           → Implementaciones con Cloudflare D1
│   ├── storage/
│   │   ├── interfaces.ts   → Contrato ImageStorage
│   │   └── r2.ts           → Implementación con R2
│   ├── cart.ts             → Estado del carrito (localStorage)
│   └── cart.test.ts        → Tests unitarios del carrito (Vitest)
├── pages/
│   ├── api/
│   │   ├── health.ts          → Health check (D1 + R2)
│   │   ├── checkout.ts        → POST /api/checkout (orden + items + stock en un batch D1)
│   │   ├── orders/
│   │   │   ├── index.ts       → GET /api/orders?email=
│   │   │   └── [id]/
│   │   │       └── cancel.ts  → PATCH /api/orders/:id/cancel (solo pending, repone stock)
│   │   └── products/
│   │       ├── index.ts       → Listado y creación de productos
│   │       └── [id].ts        → Detalle, actualización y soft delete
│   ├── index.astro         → Landing
│   ├── shop.astro          → Página catálogo
│   ├── product.astro       → Página detalle producto
│   ├── checkout.astro      → Página checkout (resumen client-side; formulario real en T9)
│   ├── orders.astro        → Órdenes del cliente (buscar por email + cancelar)
│   └── cart.astro          → Página carrito
└── components/             → Componentes Astro
    ├── ProductCard.astro
    └── Layout.astro
```

## Funcionalidades Planificadas

- [x] Health check endpoint (`/api/health`)
- [x] Listado de productos (`GET /api/products`)
- [x] Detalle de producto (`GET /api/products/:id`)
- [x] Carrito client-side (localStorage)
- [x] Checkout endpoint (`POST /api/checkout`) — valida stock, batch D1, total server-side, 409 `{product_id, available}`
- [x] Listado y cancelación de órdenes (`GET /api/orders?email=`, `PATCH /api/orders/:id/cancel`, `/orders`) — cancelar solo `pending` y repone stock
- [x] Páginas SSR (index, shop, product, cart, checkout, orders)
- [ ] Web Components (product-card, cart-drawer, cart-icon) — product-card y layout listos; cart-drawer sin montar
- [x] Manejo de errores production-safe en APIs (JSON `{status, message, error?}`)

````

## Setup Rápido

```bash
# Instalar dependencias
npm install

# Configurar Cloudflare
npx wrangler d1 create ecommerce-poc
wrangler r2 bucket create ecommerce-poc-images
wrangler d1 execute ecommerce-poc --file migrations/20261214_001_initial.sql

# Seed del catálogo demo (clothing + restaurant, idempotente)
wrangler d1 execute ecommerce-poc --local --file scripts/seed.sql

# Ejecutar
npm run dev
````

## Health Check

```bash
curl http://localhost:4321/api/health
```

## Acerca de este PoC

Este repositorio demuestra una arquitectura completa y profesional para un e-commerce en el tier gratuito de Cloudflare, con patrón repositorio para facilitar cambios futuros y control de errores sin mostrar detalles técnicos al usuario final.
