# E-commerce PoC — Cloudflare Free Tier

Proof of Concept 100% on Cloudflare ($0/month).

## Stack

- **Framework:** Astro (SSR, `@astrojs/cloudflare`)
- **UI:** Tailwind CSS + Vanilla TypeScript + Web Components
- **Database:** Cloudflare D1 (SQLite)
- **Storage:** Cloudflare R2 (product images)
- **Cart:** Client-side (`localStorage` + custom store in `src/lib/cart.ts`)
- **TypeScript:** Strict
- **ORM:** None (raw SQL with prepared statements)
- **Architecture:** Repository pattern (interfaces + implementations)

## Purpose

Demonstrate a clean and decoupled e-commerce that:

- Runs on the free Cloudflare tier
- Is easy to swap backends (D1 → PostgreSQL, R2 → S3)
- Is testable (mock injection in unit tests)
- Has robust error handling in production (no stack trace leaks to the user)

## Documentation

- [Repository pattern](docs/repository-pattern.md)
- [Pricing & Monetization](docs/pricing.md)
- [Joint Revenue Plan (with Jesús David)](docs/revenue-plan.md)

## Project Structure

```
src/
├── lib/
│   ├── db/
│   │   ├── interfaces.ts   → Contracts (ProductRepository, OrderRepository)
│   │   └── d1.ts           → Implementations with Cloudflare D1
│   ├── storage/
│   │   ├── interfaces.ts   → ImageStorage contract
│   │   └── r2.ts           → Implementation with R2
│   ├── cart.ts             → Cart state (localStorage)
│   └── cart.test.ts        → Cart unit tests (Vitest)
├── pages/
│   ├── api/
│   │   ├── health.ts          → Health check (D1 + R2)
│   │   ├── checkout.ts        → POST /api/checkout (order + items + stock in one D1 batch)
│   │   ├── orders/
│   │   │   ├── index.ts       → GET /api/orders?email=
│   │   │   └── [id]/
│   │   │       └── cancel.ts  → PATCH /api/orders/:id/cancel (only pending, restock)
│   │   └── products/
│   │       ├── index.ts       → Product listing and creation
│   │       └── [id].ts        → Product detail, update, and soft delete
│   ├── index.astro         → Landing
│   ├── shop.astro          → Catalog page
│   ├── product.astro       → Product detail page
│   ├── checkout.astro      → Checkout page (client-side summary; real form in G1-T3 of the pilot plan)
│   ├── orders.astro        → Customer orders (search by email + cancel)
│   └── cart.astro          → Cart page
└── components/             → Astro components
    ├── ProductCard.astro
    └── Layout.astro
```

## Planned Features

- [x] Health check endpoint (`/api/health`)
- [x] Product listing (`GET /api/products`)
- [x] Product detail (`GET /api/products/:id`)
- [x] Client-side cart (localStorage)
- [x] Checkout endpoint (`POST /api/checkout`) — stock validation, D1 batch, server-side total, 409 `{product_id, available}`
- [x] Order listing and cancellation (`GET /api/orders?email=`, `PATCH /api/orders/:id/cancel`, `/orders`) — cancel only `pending` and restock
- [x] SSR pages (index, shop, product, cart, checkout, orders)
- [ ] Web Components (product-card, cart-drawer, cart-icon) — product-card and layout ready; cart-drawer not mounted
- [x] Production-safe error handling in APIs (JSON `{status, message, error?}`)

## Quick Setup

```bash
# Install dependencies
npm install

# Configure Cloudflare
npx wrangler d1 create ecommerce-poc
wrangler r2 bucket create ecommerce-poc-images
wrangler d1 execute ecommerce-poc --file migrations/20261214_001_initial.sql

# Seed the demo catalog (clothing + restaurant, idempotent)
wrangler d1 execute ecommerce-poc --local --file scripts/seed.sql

# Run
npm run dev
```

## Health Check

```bash
curl http://localhost:4321/api/health
```

## About This PoC

This repository demonstrates a complete and professional e-commerce architecture on the free Cloudflare tier, with a repository pattern to facilitate future changes and error control without exposing technical details to the end user.
