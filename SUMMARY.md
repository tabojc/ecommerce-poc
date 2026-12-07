# PROJECT SUMMARY — ecommerce-poc
*Generated: 2026-12-07 | For: External LLM / New Team Member | Source: AGENTS.md + README.md + docs/* + src/* + migrations/* + odd/tasks/layout-tailwind-fix.md*

---

## 1. PURPOSE (One-liner)
**E-commerce PoC 100% Cloudflare Free Tier ($0/mo)** — Clean, decoupled, multi-tenant architecture to demonstrate value to stakeholder (Jesús David) and serve as SaaS base (setup + monthly, no code delivery).

---

## 2. BUSINESS MODEL

| Aspect | Decision |
|--------|----------|
| **Type** | Multi-tenant SaaS (NOT white-label) |
| **Instance** | Single on Cloudflare (D1 + R2 + Astro SSR) |
| **Billing** | Setup one-time ($800) + monthly ($49–$499/mo) |
| **Target** | Entrepreneurs / small businesses (restaurant ↔ clothing configurable) |
| **Commercial Partner** | Jesús David (sales + client relationship) — split 55/45 (us/Jesús) |
| **2026 Goal** | $30k ARR SaaS + $5k consulting = $35k combined ARR |

---

## 3. MVP SCOPE (5-Day Plan — In Progress)

| Day | Objective | Status |
|-----|-----------|--------|
| D1 | Landing 5 sections + ESLint/Prettier/Husky | ✅ Done (commit `9fc02af`) |
| D2 | `POST /api/checkout` + real cart (Nano Stores + localStorage) | ⏳ Pending |
| D3 | Order listing + cancel (only `pending`) | ⏳ Pending |
| D4 | Validate "clothing" seed with same build (multi-tenant demo) | ⏳ Pending |
| D5 | Cloudflare Deploy + 5-min demo script | ⏳ Pending |

**Critical Guardrail:** Do not touch core flows (checkout/orders/payments) until explicit PO OK (Jesús David).

---

## 4. TECH STACK

| Layer | Technology | Key Decision |
|-------|------------|--------------|
| **Framework** | Astro 7 (SSR) + `@astrojs/cloudflare` | Native deploy to Workers/Pages |
| **UI** | Tailwind CSS v4 + Vanilla TS + Web Components | No React/Vue — zero runtime overhead |
| **Database** | Cloudflare D1 (SQLite) | 5 GB free tier, raw SQL + prepared statements |
| **Storage** | Cloudflare R2 (images) | 10 GB free tier, S3-compatible |
| **Cart** | Client-side: Nano Stores + localStorage | No server writes until checkout |
| **ORM** | **None** — Repository Pattern (interfaces + D1 implementations) | Testable, swappable backend |
| **TypeScript** | Strict (`type": "module"`) | Node ≥22.23.4 |
| **Lint/Format** | ESLint + Prettier + Husky (pre-commit) | ✅ Configured (commit `9fc02af`) |
| **Tests** | Vitest (planned) | ⏳ Pending — unit for `cart.ts` + repos with mock D1 |
| **CI/CD** | GitHub Actions (planned) | ⏳ Pending — build+lint+typecheck on PR |

---

## 5. ARCHITECTURE — Key Decisions

| Decision | Implication |
|----------|-------------|
| **Repository Pattern without ORM** | `src/lib/db/interfaces.ts` (contracts) + `src/lib/db/d1.ts` (D1 impl). Business logic never imports `D1Database` directly. Enables testing with mocks and PostgreSQL migration by changing only implementation. |
| **Multi-tenant by Design** | Single instance, isolation via `tenant_id` / schemas (future). No hard-coded client-specific coupling. |
| **Landing-first Priority** | Engage stakeholder first with `/` (hero + demo + SaaS pitch) before deep flows. |
| **Production-safe Error Handling** | No stack trace leaks to user. Consistent JSON responses `{status, message, error?}`. |
| **Client-side Cart Until Checkout** | Nano Stores + localStorage → `POST /api/checkout` persists order + validates stock. |
| **Soft Delete + Status Enum** | `is_active = 0` on products; orders: `pending | paid | shipped | delivered | cancelled`. Cancel only in `pending`. |
| **Real Health Check** | `/api/health` verifies D1 + R2 connectivity + counts. |

---

## 6. DATA SCHEMA (Canonical — `migrations/001_initial.sql`)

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
  payment_provider TEXT,
  payment_id TEXT,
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
    payment_provider?: string;
    payment_id?: string;
  }): Promise<Order>;
  getItemsByOrderId(orderId: number): Promise<OrderItem[]>;
}
```

**Current Implementation:** `D1ProductRepository`, `D1OrderRepository` in `src/lib/db/d1.ts` (raw SQL + prepared statements).

---

## 8. ACTUAL STATE TODAY (Branch `dev`, commit `9fc02af`)

| Component | Status | Evidence |
|-----------|--------|----------|
| **Landing (`/`)** | ✅ Done | 5 sections (hero, dish, stats, testimonials, 4-col footer) — build + dev 200 OK |
| **Catalog (`/shop`)** | ✅ Done | `GET /api/products` → `ProductCard` grid — cart drawer integrated |
| **Checkout (`/checkout`)** | ✅ UI mock | Cart summary + fake payment form + alert "payment processed" — **does not persist real order** |
| **Cart (`/cart`)** | ❌ 404 | Page doesn't exist (nav points to `/cart`) |
| **API Products** | ✅ Done | `GET /api/products` + `POST /api/products` (full CRUD) |
| **API Health** | ✅ Done | Verifies D1 + R2 → `{productsCount, r2ObjectsCount, timestamp}` |
| **API Checkout** | ⏳ Pending | `POST /api/checkout` — create `pending` order, validate stock, persist items |
| **Cart Store (Nano Stores)** | 🔄 Fixed | `src/lib/cart.ts` — fix subscription errors (commit `72ac2ae`) |
| **Tailwind v4 + Layout** | ✅ Done | `src/styles/tailwind.css` + `@theme` brand palette — fix invalid nesting (commits `25aa494`, `6ed00a3`) |
| **ESLint + Prettier + Husky** | ✅ Done | Active pre-commit hook — prevents `this.shadowRoot?.innerHTML = ...` |
| **Tests** | ❌ None | No suite yet — quick win #2: Vitest for `cart.ts` + repos with mock D1 |
| **CI/CD** | ❌ None | Quick win #3: GitHub Actions build+lint+typecheck on PR |
| **ADR + API Docs** | ❌ None | Quick win #4: document decisions (Cloudflare, Repository, white-label) |

---

## 9. TECHNICAL DEBT / KNOWN GAPS

| Item | Impact | Plan |
|------|--------|------|
| **No tests** | No regression guard | Vitest unit → `cart.ts`, `ProductRepository`, `OrderRepository` with mock D1 |
| **No CI/CD** | Merge without verification | GitHub Actions: `npm run build` + lint + typecheck on PR |
| **No ADRs** | Decisions not traced | Document: Cloudflare Free Tier, Repository without ORM, Multi-tenant |
| **No API docs** | Difficult onboarding | OpenAPI / Swagger for endpoints (`/api/products`, `/api/checkout`, `/api/health`) |
| **Page `/cart` 404** | Broken UX | Create `src/pages/cart.astro` (nav already points there) |
| **Checkout doesn't persist** | Incomplete demo | `POST /api/checkout` + order listing + cancel (G2–G3) |
| **Payment tracking** | No paid vs unpaid | G4: `payment_provider` + `payment_id` on orders |
| **Observability** | No structured logs | Sentry + structured logging + health with metrics |
| **Security** | No rate limiting | Rate limit on write endpoints + input sanitization + CORS |

---

## 10. IMMEDIATE DIRECTION (Next Actionable Steps)

| Order | Task | What It Entails |
|-------|------|-----------------|
| 1 | **Create `src/pages/cart.astro`** | Dedicated cart page (nav already links to `/cart`) |
| 2 | **`POST /api/checkout` (G2)** | Create `pending` order in D1, validate stock, persist `order_items`, clear cart |
| 3 | **Order listing + cancel (G3)** | UI to view own orders + cancel button (only `status=pending`) |
| 4 | **Multi-vertical seed** | Seed script "restaurant" + "clothing" → validate same build serves both |
| 5 | **Cloudflare Deploy** | `wrangler deploy` + custom domain + SSL + 5-min demo script |
| 6 | **Parallel Quick Wins** | Vitest unit tests → GitHub Actions CI → ADR + API docs |

---

## 11. NON-NEGOTIABLE RULES (So LLM Doesn't Propose Breaking Changes)

- **`npm run build` must pass** — 0 errors before any "done"
- **Dev smoke check** — `npm run dev` + affected route returns 200
- **Applicable tests** — must pass (or declare why none exist)
- **Report observed** — `<command>: <result>`, never assumed
- **Landing-first** — changes to `/` have priority over internal flows
- **Minimal scope** — only what's asked; no expansion without confirmation
- **No touching core flows** — checkout/orders/payments require explicit PO OK
- **Quick wins free** — ESLint/Prettier/Husky, tests, CI, ADRs, docs
- **Repository Pattern** — never import `D1Database` in components/pages; always interfaces
- **No optional chaining in assignment** — `this.shadowRoot?.innerHTML = ...` ❌ → `this.shadowRoot!.innerHTML = ...` ✅
- **Multi-tenant mindset** — design for isolation (`tenant_id` / schemas) before hard-coding client

---

## 12. KEY COMMANDS

```bash
# Setup
npm install

# Cloudflare (once)
npx wrangler d1 create ecommerce-poc
wrangler r2 create ecommerce-poc-images
wrangler d1 execute ecommerce-poc --file migrations/001_initial.sql

# Dev (background mode)
npm run dev          # or: astro dev --background
astro dev stop / status / logs

# Verification (before any "done")
npm run build        # must pass 0 errors
npm run dev          # smoke check: routes /, /shop, /checkout → 200

# Deploy
npx wrangler deploy
```

---

## 13. KEY FILES TO READ IF YOU NEED MORE

| File | Resolves |
|------|----------|
| `AGENTS.md` | Rules, 8-pillar roadmap, quick wins, gotchas, 5-day plan |
| `README.md` | Stack, purpose, structure, setup, planned functionality |
| `docs/repository-pattern.md` | Why repository without ORM, structure, rules, injection |
| `docs/pricing.md` | Cloudflare costs, Starter/Growth/Enterprise packages, revenue streams |
| `docs/revenue-plan.md` | Joint plan with Jesús David: phases, projections, split 55/45 |
| `docs/session-summary.md` | Current state, commits, verification, pending, guardrails |
| `migrations/001_initial.sql` | Canonical D1 schema (products, orders, order_items) |
| `src/lib/db/interfaces.ts` | ProductRepository, OrderRepository contracts |
| `src/lib/db/d1.ts` | D1 Implementations (raw SQL + prepared statements) |
| `src/lib/cart.ts` | Cart store (Nano Stores + localStorage) |
| `odd/tasks/layout-tailwind-fix.md` | Specs S1–S6, tasks T1–T6, log of Tailwind v4 + layout fixes |

---

## 14. ADDITIONAL CONTEXT

- **Repo:** local `/home/juantaborda/Dev/ecommerce-poc` (branch `dev` pushed to `origin/dev`)
- **Code Language:** English (TypeScript, comments, conventional commits)
- **Conversations:** Spanish (Rioplatense) or English per human initiator
- **Key Stakeholder:** Jesús David (sales, demos, closing) — us: architecture, delivery, support
- **Current Deliverable:** Functional landing demo for discovery calls (3 planned month 0–1)