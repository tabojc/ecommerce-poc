# PROJECT SUMMARY — ecommerce-poc

> **Histórico.** Para el piloto de la pizzería, el plan vigente es
> [`docs/piloto-pizzeria/GATES.md`](docs/piloto-pizzeria/GATES.md) (G0–G5).
> Este resumen describe el plan T1–T13 anterior.

_Generated: 2026-12-07 | For: External LLM / New Team Member | Source: AGENTS.md + README.md + docs/_ + src/* + migrations/* + odd/tasks/layout-tailwind-fix.md + VERIFICATION 2026-12-07 + INCONSISTENCY RESOLUTIONS*

---

## 1. PURPOSE (One-liner)

**E-commerce PoC 100% Cloudflare Free Tier ($0/mo)** — Clean, decoupled, multi-tenant architecture to demonstrate value to stakeholder (Jesús David) and serve as SaaS base (setup + monthly, no code delivery).

---

## 2. BUSINESS MODEL

| Aspect                 | Decision                                                              |
| ---------------------- | --------------------------------------------------------------------- |
| **Type**               | Multi-tenant SaaS (NOT white-label)                                   |
| **Instance**           | Single on Cloudflare (D1 + R2 + Astro SSR)                            |
| **Billing**            | Setup one-time ($800) + monthly ($49–$499/mo)                         |
| **Target**             | Entrepreneurs / small businesses (restaurant ↔ clothing configurable) |
| **Commercial Partner** | Jesús David (sales + client relationship) — split 55/45 (us/Jesús)    |
| **2026 Goal**          | $30k ARR SaaS + $5k consulting = $35k combined ARR                    |

---

## 3. MVP SCOPE (Gate-Based Plan — In Progress)

| Gate       | Objective                                                                                                                   | Status                    |
| ---------- | --------------------------------------------------------------------------------------------------------------------------- | ------------------------- |
| **Gate 1** | Generic base: `/cart`, real `POST /api/checkout` (+ migration 002), order listing + cancel, multi-vertical seed             | ⏳ Ready to start (T1–T4) |
| **Gate 2** | Restaurant layer: migration 003, OrderRepository extensions, operator panel `/admin/orders`, admin API, restaurant checkout | ⏳ Pending Gate 1         |
| **Gate 3** | Quality & deploy: E2E integration test + coverage audit, CI/CD GitHub Actions, Cloudflare deploy, demo script               | ⏳ Pending Gate 2         |

**Critical Guardrail (AGENTS.md):** Do not touch core flows (checkout/orders/payments) until explicit PO OK (Jesús David). **Exception:** Current prompt = explicit authorization for Gate 1.

---

## 4. TECH STACK

| Layer           | Technology                                                      | Key Decision                                                                                |
| --------------- | --------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| **Framework**   | Astro 7 (SSR) + `@astrojs/cloudflare`                           | Native deploy to Workers/Pages                                                              |
| **UI**          | Tailwind CSS v4 + Vanilla TS + Web Components                   | No React/Vue — zero runtime overhead                                                        |
| **Database**    | Cloudflare D1 (SQLite)                                          | 5 GB free tier, raw SQL + prepared statements                                               |
| **Storage**     | Cloudflare R2 (images)                                          | 10 GB free tier, S3-compatible                                                              |
| **Cart**        | Client-side: localStorage + custom store                        | No server writes until checkout                                                             |
| **ORM**         | **None** — Repository Pattern (interfaces + D1 implementations) | Testable, swappable backend                                                                 |
| **TypeScript**  | Strict (`type": "module"`)                                      | Node ≥22.23.4                                                                               |
| **Lint/Format** | ESLint + Husky (pre-commit) + commitlint                        | ✅ Hooks activos (lint+typecheck+test, Conventional Commits); Prettier instalado sin config |
| **Tests**       | Vitest (configured, 16 tests)                                   | ✅ 16 tests passing (cart.test.ts) — TDD required per task                                  |
| **CI/CD**       | GitHub Actions (planned)                                        | ⏳ Pending — build+lint+typecheck+test on PR                                                |

---

## 5. ARCHITECTURE — Key Decisions

| Decision                            | Implication                                                                                                                                                                                                     |
| ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Repository Pattern without ORM**  | `src/lib/db/interfaces.ts` (contracts) + `src/lib/db/d1.ts` (D1 impl). Business logic never imports `D1Database` directly. Enables testing with mocks and PostgreSQL migration by changing only implementation. |
| **Multi-tenant by Design**          | Single instance, isolation via `tenant_id` / schemas (future). No hard-coded client-specific coupling.                                                                                                          |
| **Landing-first Priority**          | Engage stakeholder first with `/` (hero + demo + SaaS pitch) before deep flows.                                                                                                                                 |
| **Production-safe Error Handling**  | No stack trace leaks to user. Consistent JSON responses `{status, message, error?}`.                                                                                                                            |
| **Client-side Cart Until Checkout** | localStorage + store propio → `POST /api/checkout` persists order + validates stock.                                                                                                                            |
| **Soft Delete + Status Enum**       | `is_active = 0` on products; orders: `pending                                                                                                                                                                   | paid | shipped | delivered | cancelled`. Cancel only in `pending`. |
| **Real Health Check**               | `/api/health` verifies D1 + R2 connectivity + counts.                                                                                                                                                           |

---

## 6. DATA SCHEMA (Canonical — `migrations/20261214_001_initial.sql`)

```sql
products (
  id INTEGER PK,
  name TEXT NOT NULL,
  description TEXT,
  price INTEGER NOT NULL CHECK (price >= 0),
  stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  image_url TEXT,
  image_r2_key TEXT,
  category TEXT,
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0,1)),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
)

orders (
  id INTEGER PK,
  customer_name TEXT NOT NULL,
  customer_email TEXT NOT NULL,
  customer_phone TEXT,
  shipping_address TEXT,
  total INTEGER NOT NULL CHECK (total >= 0),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','paid','shipped','delivered','cancelled')),
  payment_provider TEXT,      -- LEGACY: deprecated, kept for backward compat
  payment_id TEXT,            -- LEGACY: deprecated, kept for backward compat
  payment_method TEXT,        -- NEW (002_checkout_fields.sql): 'pago_movil' | 'zelle' | 'cash'
  payment_reference TEXT,     -- NEW (002_checkout_fields.sql): last 4-6 digits of bank ref
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
)

order_items (
  id INTEGER PK,
  order_id INTEGER NOT NULL FK→orders(id) ON DELETE CASCADE,
  product_id INTEGER NOT NULL FK→products(id),
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  price INTEGER NOT NULL CHECK (price >= 0)
)

-- Indexes: idx_products_category, idx_products_active, idx_orders_status, idx_orders_created, idx_order_items_order, idx_order_items_product
-- Triggers: auto-update updated_at on products and orders
```

**Migration 002_checkout_fields.sql (Gate 1):** Adds `payment_method`, `payment_reference` + indexes. Legacy `payment_provider`/`payment_id` kept for backward compat.

**Migration 003_restaurant.sql (Gate 2):** Adds `order_type`, `delivery_*`, `notes`, `delivery_zones`, `order_status_history`. Documents CHECK constraint decision (app-layer validation).

---

## 7. REPOSITORY CONTRACTS (Interfaces)

```typescript
// src/lib/db/interfaces.ts
interface ProductRepository {
  getAll(): Promise<Product[]>;
  getById(id: number): Promise<Product | null>;
  getByCategory(category: string): Promise<Product[]>;
}

interface OrderRepository {
  create(data: {
    customer_name: string;
    customer_email: string;
    customer_phone?: string;
    shipping_address?: string;
    total: number;
    status?: string;
    payment_method?: string; // NEW
    payment_reference?: string; // NEW
    payment_provider?: string; // LEGACY
    payment_id?: string; // LEGACY
  }): Promise<Order>;
  getItemsByOrderId(orderId: number): Promise<OrderItem[]>;
  // Extended in Gate 2 (T6):
  updateStatus(orderId: number, toStatus: string, actor: string, note?: string): Promise<Order>;
  getStatusHistory(orderId: number): Promise<OrderStatusHistory[]>;
  listByStatus(status: string): Promise<Order[]>;
}
```

**Current Implementation:** `D1ProductRepository`, `D1OrderRepository` in `src/lib/db/d1.ts` (raw SQL + prepared statements).

---

## 8. ACTUAL STATE TODAY (Branch `dev`, commit `646f0d5` — re-verified 2026-12-15)

| Component                       | Status                                                                   | Evidence                                                                                                                             |
| ------------------------------- | ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| **Landing (`/`)**               | ✅ Done                                                                  | 5 sections — `npm run build` ✅ + `npm run dev` → **200 OK**                                                                         |
| **Catalog (`/shop`)**           | ✅ Done                                                                  | `GET /api/products` → grid — **200 OK**                                                                                              |
| **Checkout (`/checkout`)**      | 🔄 UI mock                                                               | Cart summary + fake payment form — **200 OK** (no persistence)                                                                       |
| **Cart (`/cart`)**              | ✅ Done                                                                  | `src/pages/cart.astro` exists, serves 200 OK; localStorage cart store works in drawer/shop (commit `72ac2ae`)                        |
| **API Products**                | ✅ Done                                                                  | `GET /api/products` + `POST /api/products` (full CRUD)                                                                               |
| **API Health**                  | ✅ Done                                                                  | Verifies D1 + R2 → `{productsCount, r2ObjectsCount, timestamp}`                                                                      |
| **API Checkout**                | ⏳ Pending                                                               | `POST /api/checkout` — not implemented                                                                                               |
| **Cart Store**                  | ✅ Done                                                                  | `src/lib/cart.ts` — localStorage + custom store, works in drawer/shop (commit `72ac2ae`)                                             |
| **Tailwind v4 + Layout**        | ✅ Done                                                                  | Build passes, invalid nesting fixed (commits `25aa494`, `6ed00a3`)                                                                   |
| **ESLint + Husky + commitlint** | ✅ Done                                                                  | pre-commit (lint+typecheck+test) + commit-msg (Conventional Commits) — Prettier sin config                                           |
| **Tests**                       | ✅ 34 unit/integration + 2 E2E                                           | Vitest: cart 16, D1 repos 7, API products 11; Playwright 2; coverage enforced (80/70/80/80)                                          |
| **CI/CD**                       | ✅ Workflow                                                              | `.github/workflows/ci.yml` — build+lint+typecheck+coverage y e2e en PR (pendiente primer run en GitHub)                              |
| **ADR + API Docs**              | 🔄 Partial                                                               | ADRs emerging (docs/repository-pattern.md, docs/incidents.md); API docs pending                                                      |
| **Operator Panel**              | ❌ None                                                                  | Not implemented (Gate 2, T7)                                                                                                         |
| **Kitchen/Delivery States**     | ❌ None                                                                  | Not implemented (Gate 2)                                                                                                             |
| **Payment Fields**              | ⏳ Gate 1 adds `payment_method`/`payment_reference` (legacy fields kept) | Schema has legacy `payment_provider`/`payment_id`; migration `002_checkout_fields.sql` adds new fields; implementation needs updates |

---

## 9. VERIFICATION RESULTS (2026-12-07)

```bash
npm run build                    # ✅ 0 errors (2.5s)
npm run dev (smoke check)        # ✅ /, /shop, /checkout → 200 OK
                                  # ✅ /cart → 200 OK (page exists, cart store works in drawer/shop)
```

**Confirmed Discrepancies vs. Prior Documentation:**

1. `/cart` was previously reported as 404 — but `src/pages/cart.astro` exists and serves 200 OK (verified via dev server)
2. Schema `orders` uses legacy `payment_provider`/`payment_id` — **002_checkout_fields.sql adds `payment_method`/`payment_reference` in Gate 1** (implementation not yet updated)
3. Tests now exist (16 in `src/lib/cart.test.ts`) — CI/CD, operator panel, kitchen/delivery states still pending

---

## 10. GATE PLAN (Restaurant Vertical) — CORRECTED

### Gate 1 — Generic Base (T1–T4) — ~5-7 commits

| Task   | Description                                                                                                                                                                      | Est. Commits | Tests (Same Commit)                                                                              |
| ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ | ------------------------------------------------------------------------------------------------ |
| **T1** | `src/pages/cart.astro` — cart page (edit qty, remove, checkout btn)                                                                                                              | 1-2          | `cart.ts`: add/remove/update/clear/persist                                                       |
| **T2** | Real `POST /api/checkout` + `migrations/20261214_002_checkout_fields.sql` — validate stock, D1 batch transaction, server-side total, fields `payment_method`/`payment_reference` | 2-3          | `OrderRepository.create`: stock insufficient→409, stock OK→order+items+stock↓, total server-side |
| **T3** | Order listing + cancel — `GET /api/orders?email=`, `PATCH /api/orders/:id/cancel` (only pending, restores stock), `/orders.astro`                                                | 2-3          | cancel: only pending, restores stock, order in cancelled with history                            |
| **T4** | Multi-vertical seed — `scripts/seed.ts` with clothing (6-8) + restaurant (8-12 dishes: starter/main/drink/dessert)                                                               | 1            | (seed verified manually)                                                                         |

**Verification Gate 1:** Explicit smoke check matrix (see below) + manual E2E cart→checkout→cancel

---

### Gate 2 — Restaurant Layer (T5–T9) — ~8-12 commits

| Task   | Description                                                                                  | Est. Commits | Tests (Same Commit)                                                           |
| ------ | -------------------------------------------------------------------------------------------- | ------------ | ----------------------------------------------------------------------------- |
| **T5** | Migration `migrations/20261214_003_restaurant.sql` (restaurant schema + audit trail + zones) | 1-2          | (smoke: schema applies, tables exist)                                         |
| **T6** | Extend `OrderRepository` (interfaces + d1.ts + `transitions.ts`)                             | 2-3          | `updateStatus` writes history, `listByStatus`, `transitions.ts` valid/invalid |
| **T7** | Operator panel `/admin/orders` (ADMIN_PASSWORD auth, Vanilla TS UI, review UI)               | 2-3          | (UI tested manually)                                                          |
| **T8** | Admin API (`GET /api/admin/orders`, `PATCH /api/admin/orders/:id/status` + 422 validation)   | 1-2          | PATCH `/status`: invalid→422, valid→200+history                               |
| **T9** | Restaurant checkout (UI extended + vertical detection)                                       | 2            | `payment_review` for electronic, `pending` for cash, `delivery_fee` added     |

**Verification Gate 2:** `npm run build` + smoke + full E2E client→operator→kitchen→delivered + history + stock OK

---

### Gate 3 — Quality & Deploy (T10–T13) — ~4-6 commits

| Task    | Description                                                                                                     | Est. Commits | Tests                          |
| ------- | --------------------------------------------------------------------------------------------------------------- | ------------ | ------------------------------ |
| **T10** | **E2E integration test + coverage audit** (full flow client→operator→kitchen→delivery→delivered, coverage ≥80%) | 2            | E2E test file, coverage report |
| **T11** | CI/CD GitHub Actions — `.github/workflows/ci.yml` (build+lint+typecheck+test on PR)                             | 1            | (CI runs on PR)                |
| **T12** | Cloudflare Deploy — **requires human auth** — wrangler deploy + migrations 001+002+003 + seed + health          | 1            | (deploy verified manually)     |
| **T13** | `docs/demo-script.md` 5-min script                                                                              | 1            | (script reviewed)              |

**Verification Gate 3:** `npm run build && npm run lint && npm test` + deploy OK + demo E2E without errors

---

**Total Estimated: ~17-25 atomic work-unit commits (~400 lines each)**

---

## 11. INCONSISTENCY RESOLUTIONS (2026-12-07)

| #     | Inconsistency                                                  | Resolution                                                                                                             | Documented In                                                        |
| ----- | -------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| **1** | T2 needs `payment_method` but migration in Gate 2              | **Split migrations**: `002_checkout_fields.sql` (Gate 1, applied in T2) + `003_restaurant.sql` (Gate 2, applied in T5) | `odd/tasks/restaurant-vertical.md`, `docs/incidents.md`, migrations/ |
| **2** | TDD mandatory but tests in Gate 3                              | **Unit tests per task (T1–T9)**, T10 becomes **E2E + coverage audit**                                                  | `AGENTS.md`, `odd/tasks/restaurant-vertical.md`                      |
| **3** | SQLite CHECK constraint can't be ALTERed                       | **App-layer validation** in `transitions.ts` + unit tests; DB CHECK stays legacy                                       | `migrations/20261214_003_restaurant.sql`, `docs/incidents.md`        |
| **4** | Smoke check `/orders` created in T3 but listed as pre-existing | **Explicit route×task smoke matrix** — each route tagged with creating task                                            | `odd/tasks/restaurant-vertical.md`, `docs/session-summary.md`        |

---

## 12. TECHNICAL DEBT / KNOWN GAPS

| Item                               | Impact                            | Plan                                                                                              |
| ---------------------------------- | --------------------------------- | ------------------------------------------------------------------------------------------------- |
| **Tests: partial (16 cart tests)** | No regression guard for new code  | TDD: unit tests per task (T1–T9), E2E in Gate 3                                                   |
| **No CI/CD**                       | Merge without verification        | GitHub Actions: `npm run build` + lint + typecheck + test on PR (T11)                             |
| **No ADRs**                        | Decisions not traced              | Document: Cloudflare Free Tier, Repository without ORM, Multi-tenant, CHECK constraint decision   |
| **No API docs**                    | Difficult onboarding              | OpenAPI / Swagger for endpoints (`/api/products`, `/api/checkout`, `/api/health`, `/api/admin/*`) |
| **Page `/cart` exists**            | Cart page available               | Verify `src/pages/cart.astro` serves 200 OK                                                       |
| **Checkout doesn't persist**       | Incomplete demo                   | `POST /api/checkout` + order listing + cancel — **T2, T3**                                        |
| **Payment fields implementation**  | D1 implementation not yet updated | Update `D1OrderRepository.create()` to store `payment_method`/`payment_reference` (T2)            |
| **CHECK constraint in app layer**  | No DB guarantee for new states    | Documented in `docs/incidents.md`; add DB CHECK when migrating to Postgres Phase 2                |
| **Observability**                  | No structured logs                | Sentry + structured logging + health with metrics                                                 |
| **Security**                       | No rate limiting                  | Rate limit on write endpoints + input sanitization + CORS                                         |

---

## 13. NON-NEGOTIABLE RULES (So LLM Doesn't Propose Breaking Changes)

- **`npm run build` must pass** — 0 errors before any "done"
- **Dev smoke check** — `npm run dev` + affected route returns 200
- **Applicable tests** — must pass (or declare why none exist)
- **Report observed** — `<command>: <result>`, never assumed
- **Landing-first** — changes to `/` have priority over internal flows
- **Minimal scope** — only what's asked; no expansion without confirmation
- **No touching core flows** — checkout/orders/payments require explicit PO OK (current prompt = auth for Gate 1)
- **Quick wins free** — ESLint/Prettier/Husky, tests, CI, ADRs, docs
- **Repository Pattern** — never import `D1Database` in components/pages; always interfaces
- **No optional chaining in assignment** — `this.shadowRoot?.innerHTML = ...` ❌ → `this.shadowRoot!.innerHTML = ...` ✅
- **Multi-tenant mindset** — design for isolation (`tenant_id` / schemas) before hard-coding client
- **TDD Mandatory** — RED → GREEN → REFACTOR for ALL new behavior. Unit tests in SAME commit as implementation. No "tests later" gate.
- **No remote ops** — deploy/SSH requires explicit human authorization

---

## 14. KEY COMMANDS

```bash
# Setup
npm install

# Cloudflare (once)
npx wrangler d1 create ecommerce-poc
wrangler r2 bucket create ecommerce-poc-images
wrangler d1 execute ecommerce-poc --file migrations/20261214_001_initial.sql

# Dev (background mode)
npm run dev          # or: astro dev --background
astro dev stop / status / logs

# Verification (before any "done")
npm run build        # must pass 0 errors
npm run dev          # smoke check: routes per gate matrix

# Deploy (human authorization required)
npx wrangler deploy
```

---

## 15. KEY FILES TO READ IF YOU NEED MORE

| File                                          | Resolves                                                                |
| --------------------------------------------- | ----------------------------------------------------------------------- |
| `AGENTS.md`                                   | Rules, 8-pillar roadmap, quick wins, gotchas, TDD requirement           |
| `README.md`                                   | Stack, purpose, structure, setup, planned functionality                 |
| `docs/repository-pattern.md`                  | Why repository without ORM, structure, rules, injection                 |
| `docs/pricing.md`                             | Cloudflare costs, Starter/Growth/Enterprise packages, revenue streams   |
| `docs/revenue-plan.md`                        | Joint plan with Jesús David: phases, projections, split 55/45           |
| `docs/session-summary.md`                     | Current state, commits, verification, pending, guardrails, smoke matrix |
| `docs/incidents.md`                           | CHECK constraint decision, migration split decision                     |
| `migrations/20261214_001_initial.sql`         | Canonical D1 schema (products, orders, order_items)                     |
| `migrations/20261214_002_checkout_fields.sql` | Payment fields for Gate 1 checkout                                      |
| `migrations/20261214_003_restaurant.sql`      | Restaurant vertical schema + audit trail                                |
| `src/lib/db/interfaces.ts`                    | ProductRepository, OrderRepository contracts                            |
| `src/lib/db/d1.ts`                            | D1 Implementations (raw SQL + prepared statements)                      |
| `src/lib/cart.ts`                             | Cart store (localStorage)                                               |
| `odd/tasks/layout-tailwind-fix.md`            | Specs S1–S6, tasks T1–T6, log of Tailwind v4 + layout fixes             |
| `odd/tasks/restaurant-vertical.md`            | Specs S1–S13, Tasks T1–T13, full gate plan, smoke matrix                |

---

## 16. ADDITIONAL CONTEXT

- **Repo:** local `/home/juantaborda/Dev/ecommerce-poc` (branch `dev` pushed to `origin/dev`)
- **Code Language:** English (TypeScript, comments, conventional commits)
- **Conversations:** Spanish (Rioplatense) or English per human initiator
- **Key Stakeholder:** Jesús David (sales, demos, closing) — us: architecture, delivery, support
- **Current Deliverable:** Functional landing demo for discovery calls (3 planned month 0–1)
- **Next Action:** **T2: real `POST /api/checkout`** (T1 `/cart` page completed and covered by unit + E2E tests)
