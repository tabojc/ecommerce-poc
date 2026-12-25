# Feature Task — restaurant-vertical

Last updated: 2026-12-07 · repo: ecommerce-poc (local) · branch: dev → feature/restaurant-vertical

> **Histórico — reemplazado para el piloto (2026-12-24).**
> La fuente de verdad es [`docs/piloto-pizzeria/GATES.md`](../../docs/piloto-pizzeria/GATES.md).
> S1–S13 y T1–T13 se conservan como referencia histórica. En particular, S9/T9
> se reemplaza por G1 (checkout mínimo) y G3 (delivery, tasa BCV, recibo y
> comprobante).

---

## Context & Golden Rules

**Main project (where work happens):** `/home/juantaborda/Dev/ecommerce-poc/`
**Reference project (patterns only):** `/home/juantaborda/Dev/banking-reconciliation/`

**Current stack (DO NOT CHANGE):**

- Astro 7 SSR + `@astrojs/cloudflare`
- Cloudflare Workers (D1 + R2) — $0/mo infrastructure
- Tailwind CSS v4 + Vanilla TypeScript + Web Components
- Client-side cart (localStorage, `src/lib/cart.ts`)
- **No ORM** — Repository Pattern (`interfaces.ts` + `d1.ts`)
- Strict TypeScript, `type: module`, Node ≥22.23.4
- npm (not pnpm — this project uses npm)

**Golden Rule:** Do not copy code from `banking-reconciliation` (NestJS + Prisma + React + VPS). Only extract **design patterns**:

- Staging vs Truth (`ImportedTransaction` vs `Transaction`)
- Review UI with approve/reject/edit + audit notes
- TDD + gate-based workflow
- Audit trail (`order_status_history`)

---

## Business Model (source: `docs/pricing.md` + `docs/revenue-plan.md`)

| Concept                       | Value                                                                                         |
| ----------------------------- | --------------------------------------------------------------------------------------------- |
| Setup one-time (Starter)      | **$800**                                                                                      |
| Monthly (Growth — restaurant) | **$149–$199/mo** (range for negotiation with Jesús David; base $149 = Growth in `pricing.md`) |
| Split with Jesús David        | **55/45** (you 55, him 45) — prevails over intermediate Tier A/B in `revenue-plan.md`         |
| Target ARR 2026               | $30k SaaS + $5k consulting = $35k combined                                                    |

**DO NOT USE** old draft prices ($2,800–$3,800 setup). Obsolete (reference to external conversation not documented in repo).

**AGENTS.md guardrail decision:** The current prompt **is explicit authorization (YES)** to implement real functional flows (checkout, payment, cancel). No additional confirmation from Jesús David expected for Gate 1 (T2, T3).

---

## Verified Real State (prerequisite before touching code)

| Component                   | Status                      | Evidence                                                         |
| --------------------------- | --------------------------- | ---------------------------------------------------------------- |
| Landing `/`                 | ✅ Done                     | 5 sections, build + dev 200 OK                                   |
| Catalog `/shop`             | ✅ Done                     | `GET /api/products` → grid                                       |
| Checkout `/checkout`        | 🔄 UI mock                  | Does not persist real order                                      |
| Cart `/cart`                | ✅ Done                     | Page exists, 200 OK, unit + E2E tests                            |
| `POST /api/checkout`        | ⏳ Pending                  | Not implemented                                                  |
| Order listing + cancel      | ⏳ Pending                  | Not implemented                                                  |
| Cart Store                  | ✅ Done                     | localStorage store in `src/lib/cart.ts` (commit `72ac2ae`)       |
| Tailwind v4 + layout        | ✅ Done                     | Commits `25aa494`, `6ed00a3`                                     |
| ESLint + Husky + commitlint | ✅ Configured               | Pre-commit (lint+typecheck+test) + commit-msg                    |
| Tests                       | ✅ 16 unit tests + E2E spec | `src/lib/cart.test.ts`, `e2e/cart.spec.ts`                       |
| CI/CD                       | ✅ Workflow exists          | `.github/workflows/ci.yml` (first run on PR)                     |
| Operator panel / admin      | ❌ Does not exist           | —                                                                |
| Kitchen/delivery states     | ❌ Do not exist             | —                                                                |
| `payment_reference` field   | ✅ Migration exists         | `002_checkout_fields.sql`; D1 impl updated, API usage pending T2 |

**Mandatory verification:** If anything doesn't match current repo, **stop and report discrepancy** before continuing.

---

## Specs (S# — numbered requirements, quoted verbatim)

### Gate 1 — Close Generic Vertical Gaps (Foundation for All)

S1. **Dedicated `/cart` page** — Reads from the client-side cart store (localStorage), allows editing quantities/removing items, "Go to checkout" button → `/checkout`. Client-side only.

S2. **Real `POST /api/checkout`** — Receives `{ customer_name, customer_email, customer_phone?, shipping_address?, items: [{product_id, quantity}], payment_method, payment_reference? }`. Validates stock in D1. If insufficient: `409 {error:{product_id, available}}`. If OK: D1 transaction (batch) → `INSERT orders (status='pending', payment_method, payment_reference, total server-side)`, `INSERT order_items` with snapshot price, `UPDATE products SET stock = stock - ?`. Responds `201 {order_id, total}`. Do not clear cart on server.

**Confirmed payment fields:** `payment_method` (pago_movil | zelle | transfer | tarjeta_debito | tarjeta_credito | cash) + `payment_reference` (required if electronic payment: `pago_movil`, `zelle`, `transfer`). For `transfer`, `payment_reference` is required (e.g., bank account number / transfer reference). Tarjeta methods (`tarjeta_debito`, `tarjeta_credito`) are treated as cash (status='pending') and the card type is noted in `orders.notes`. Map to `orders.payment_method` and `orders.payment_reference` in schema. Do not use `payment_provider` / `payment_id` (old nomenclature in AGENTS.md G4).

**Migration:** `migrations/20261214_002_checkout_fields.sql` (created in T2) adds these columns. Legacy `payment_provider`/`payment_id` kept for backward compat.

S3. **Order listing + cancel** — `GET /api/orders?email=<email>` lists orders by email (no auth MVP). `PATCH /api/orders/:id/cancel` only if `status='pending'` → changes to `cancelled` + restores stock in batch. Minimal UI in `/orders.astro`: table `id, date, total, status, actions`. "Cancel" button only if `pending`.

S4. **Multi-vertical seed** — Script `scripts/seed.ts` or `.sql` that loads: clothing vertical (6–8 products, verify current seed) + restaurant vertical (8–12 dishes: `starter`, `main`, `drink`, `dessert`, prices in cents, optional R2 images). **Same build serves both**. Do not hardcode "restaurant" or "clothing" in code.

### Gate 2 — Restaurant Layer (Differentiator)

S5. **Extend D1 Schema** (`migrations/20261214_003_restaurant.sql`):

- `orders`: `order_type` (pickup/delivery), `delivery_address`, `delivery_zone_id`, `delivery_fee`, `notes`
- `order_status_history`: audit trail (banking-reconciliation pattern) with `order_id`, `from_status`, `to_status`, `note`, `actor` (customer/operator/kitchen/system), `created_at`
- `delivery_zones`: `id`, `name`, `fee`, `is_active`
- Canonical states: `pending → payment_review → paid → in_kitchen → ready → out_for_delivery → delivered | cancelled | rejected`
- **CHECK constraint decision:** SQLite doesn't support `ALTER CHECK`. Option B chosen: validate in application layer (`transitions.ts`) + unit tests. DB CHECK on `orders.status` remains legacy. New states validated in app layer only. Documented in migration and `docs/incidents.md`.

S6. **Extend OrderRepository** (interfaces + D1 impl):

- `updateStatus(orderId, toStatus, actor, note?)`: transaction `UPDATE orders SET status=?` + `INSERT order_status_history`
- `getStatusHistory(orderId)`: read history
- `listByStatus(status)`: for operator panel
- **Never** state change without history entry.

S7. **Operator Panel `/admin/orders`**:

- Protected (MVP: simple password via `ADMIN_PASSWORD` env var, httpOnly cookie)
- Table grouped by state: `payment_review` (default), `paid`, `in_kitchen`, `ready`, `out_for_delivery`
- Per order: id, customer, phone, total, payment method, reference, items, notes
- Actions (each calls `PATCH /api/admin/orders/:id/status`):
  - `payment_review → paid` ("Approve payment")
  - `payment_review → rejected` ("Reject payment", requires note)
  - `paid → in_kitchen` ("Send to kitchen")
  - `in_kitchen → ready` ("Ready")
  - `ready → out_for_delivery` or `ready → delivered` (per `order_type`)
  - `out_for_delivery → delivered`
- Order history view (modal/expandable) reading `order_status_history`
- Pattern: review UI banking-reconciliation style (approve/reject/edit + audit) but in Vanilla TS + Web Components

S8. **Admin API**:

- `GET /api/admin/orders?status=<status>` → list by state (admin cookie)
- `PATCH /api/admin/orders/:id/status` → body `{to_status, note?}`. Validates allowed transition (map in `src/lib/orders/transitions.ts`). Invalid: `422 {error:{from, to}}`. All write to history with `actor='operator'`.

S9. **Restaurant Checkout** (extend UI):

- Detect vertical by product categories or tenant/config flag
- Toggle "Delivery / Pickup"
- If Delivery: zone selector (`delivery_zones`), adds `delivery_fee`
- Payment method selector: `pago_movil | zelle | transfer | tarjeta_debito | tarjeta_credito | cash`
- If `pago_movil`/`zelle`: required `payment_reference` + optional `payment_proof_url` (R2 upload)
- If `transfer`: required `payment_reference` (e.g., bank transfer reference number)
- If `tarjeta_debito`/`tarjeta_credito`: note the card type in `orders.notes` (e.g., "Tarjeta Visa ending in 1234"); status='pending' (treated as cash)
- If `cash`: note "Cash on delivery"
- On submit: `POST /api/checkout` with new fields (`payment_method`, `payment_reference`, `payment_proof_url?`)
- Order created with: `status='payment_review'` if electronic payment (pago_movil/zelle/transfer), `status='pending'` if cash (tarjeta or efectivo)

**Confirmed payment fields:** `payment_method` + `payment_reference` (see S2). The `payment_proof_url` field stored in `orders.notes` as JSON or dedicated field in future migration.

### Gate 3 — Quality & Deploy

S10. **E2E Integration Test + Coverage Audit** (Vitest):

- Full flow: customer → operator → kitchen → delivery → delivered
- Coverage report ≥80% on modified modules
- Unit tests already written in each task (T1–T9), not here

S11. **CI/CD (GitHub Actions)** — `.github/workflows/ci.yml` on PR to `dev` and `main`:

- `npm ci` → `npm run build` → `npm run lint` → `npm run typecheck` (add script if missing) → `npm test`
- Fail PR if any step fails

S12. **Cloudflare Deploy**:

- `npx wrangler deploy`
- Apply `migrations/20261214_001_initial.sql` + `migrations/20261214_002_checkout_fields.sql` + `migrations/20261214_003_restaurant.sql` to production D1
- Run restaurant seed in production
- Verify `/api/health` returns correct counts
- Custom domain + SSL if applicable
- Document demo URL in `docs/session-summary.md`

S13. **5-min Demo Script** (`docs/demo-script.md`):

- 0:00–1:00 Landing + restaurant catalog
- 1:00–2:00 Customer builds order, delivery checkout, pago_movil + reference
- 2:00–3:00 Operator approves payment in `/admin/orders`
- 3:00–4:00 Kitchen marks ready, delivery en route, delivered
- 4:00–5:00 Audit history + commercial close ($800 + $149–199/mo, split 55/45, no commission vs Yummy/PedidosYa)

---

## Tasks (T# — one line per task, ID, linked S#, route, commit, **tests written in same commit**)

| ID                      | S#  | Description                                                                                                     | Route                            | Commit          | Tests (same commit)                                                                                                               |
| ----------------------- | --- | --------------------------------------------------------------------------------------------------------------- | -------------------------------- | --------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| T1                      | S1  | Create `src/pages/cart.astro`                                                                                   | inline                           | —               | `cart.ts`: add/remove/update/clear/persist                                                                                        |
| T2                      | S2  | Implement real `POST /api/checkout` + `migrations/20261214_002_checkout_fields.sql`                             | inline                           | 070920c (PR #2) | `OrderRepository.create`: stock insufficient→409, stock OK→order+items+stock↓, total server-side — ✅ observed                    |
| T3                      | S3  | Order listing + cancel (`GET /api/orders`, `PATCH /api/orders/:id/cancel`, `/orders.astro`)                     | inline                           | cb3f83e (PR #3) | cancel: only pending, restores stock, order in cancelled with history — ✅ observed (history entry → T6, table is Gate 2)         |
| T4                      | S4  | Multi-vertical seed (`scripts/seed.ts` + restaurant data)                                                       | inline                           | 120b902 (PR #4) | (seed verified manually) — ✅ local D1: 19 products (clothing 6, starter 2, main 4, drink 2, dessert 2), idempotent on second run |
| **Gate 1 Verification** | —   | `npm run build` + smoke `/,/shop,/cart,/checkout,/orders` 200 + manual E2E cart→checkout→cancel                 | —                                | —               |
| T5                      | S5  | Migration `migrations/20261214_003_restaurant.sql` (restaurant schema + audit trail + zones)                    | inline                           | uncommitted     | (smoke: schema applies, tables exist) — ✅ `validate-migrations` passes; local D1 migrated (tables, columns, indexes verified)    |
| T6                      | S6  | Extend `OrderRepository` (interfaces + d1.ts + `transitions.ts`)                                                | inline                           | —               | `updateStatus` writes history, `listByStatus`, `transitions.ts` valid/invalid                                                     |
| T7                      | S7  | Operator panel `/admin/orders` (UI + Web Components, ADMIN_PASSWORD auth)                                       | inline                           | —               | (UI tested manually)                                                                                                              |
| T8                      | S8  | Admin API (`GET /api/admin/orders`, `PATCH /api/admin/orders/:id/status` + 422 validation)                      | inline                           | —               | PATCH `/status`: invalid→422, valid→200+history                                                                                   |
| T9                      | S9  | Restaurant checkout (UI extended + vertical detection)                                                          | inline                           | —               | `payment_review` for electronic, `pending` for cash, `delivery_fee` added                                                         |
| **Gate 2 Verification** | —   | `npm run build` + smoke + manual E2E: client→operator→kitchen→delivered + full history + stock OK               | —                                | —               |
| T10                     | S10 | **E2E integration test + coverage audit** (full flow client→operator→kitchen→delivery→delivered, coverage ≥80%) | inline                           | —               | E2E test file, coverage report                                                                                                    |
| T11                     | S11 | CI/CD GitHub Actions (`.github/workflows/ci.yml`)                                                               | inline                           | —               | (CI runs on PR)                                                                                                                   |
| T12                     | S12 | Cloudflare Deploy + migrations + seed + health check                                                            | **requires human authorization** | —               | (deploy verified manually)                                                                                                        |
| T13                     | S13 | `docs/demo-script.md` 5-min script                                                                              | inline                           | —               | (script reviewed)                                                                                                                 |
| **Gate 3 Verification** | —   | `npm run build && npm run lint && npm test` + successful deploy + demo script E2E without errors                | —                                | —               |

---

## Log

L1. [2026-12-07] Work prompt received: Extend ecommerce-poc for restaurant vertical. Model: setup $800 + monthly $149–199/mo (Growth), split 55/45. Gates 1-3 defined. Stack: Astro + Cloudflare + D1 + Vanilla TS + Repository. No code copy from banking-reconciliation, patterns only.

L2. [2026-12-07] **Mandatory first step completed**: Read 11 reference files, verified actual state vs table, reported discrepancies, confirmed stack/commands, presented gate plan with commit estimation.

L3. [2026-12-07] **Inconsistencies resolved**: (1) Split migrations 002_checkout_fields.sql (Gate 1) / 003_restaurant.sql (Gate 2). (2) TDD mandatory — unit tests moved to each task, T10 becomes E2E + coverage audit. (3) SQLite CHECK constraint — validated in app layer (transitions.ts), documented in migration + incidents. (4) Smoke checks — explicit route×task table.

L4. [2026-12-07] **Human OK received** — proceeding to T1.

L5. [2026-12-15] **T2 completed (uncommitted)**: real `POST /api/checkout` (`src/pages/api/checkout.ts`) + checkout SSR fix (`checkout.astro` now renders cart summary client-side). RED observed first: `repo.checkout is not a function` (4 tests) and e2e `#checkout-items` not found. GREEN: `npm test` 48/48 (4 files), `npm run lint` clean, `npm run typecheck` 0 errors (4 hints), `npm run build` OK, `npm run test:e2e` 3/3. New files: `src/pages/api/checkout.ts`, `src/lib/api/checkout.test.ts`, `e2e/checkout.spec.ts`; `src/test/d1-mock.ts` gained `batch` support. Stock validation + server-side total + one D1 batch transaction (order, items, stock) in `D1OrderRepository.checkout`. Checkout form UI (customer fields) remains T9; the checkout button is still the mock alert.

L6. [2026-12-15] **T3 completed (uncommitted)**: `GET /api/orders?email=` (`src/pages/api/orders/index.ts`), `PATCH /api/orders/:id/cancel` (`src/pages/api/orders/[id]/cancel.ts`), `/orders.astro` (email search, table id/date/total/status/actions, cancel only for pending). Repo: `OrderRepository.listByEmail` + `cancel` (guarded `pending`-only, stock restored in one batch with a pending-status guard against double-restock, `OrderNotCancellableError`). RED observed first: 4 failing repo/API tests + e2e `#email-input` missing. GREEN: `npm test` 58/58 (5 files), `npm run lint` clean, `npm run typecheck` 0 errors (4 hints), `npm run build` OK, `npm run test:e2e` 5/5. New files: `src/pages/api/orders/index.ts`, `src/pages/api/orders/[id]/cancel.ts`, `src/pages/orders.astro`, `src/lib/api/orders.test.ts`, `e2e/orders.spec.ts`. Status history entry is deferred to T6 (table comes from migration 003, Gate 2).

L7. [2026-12-15] **T4 completed (uncommitted)**: `scripts/seed.sql` (idempotent via `INSERT ... SELECT ... WHERE NOT EXISTS` by product name) with clothing (6) + restaurant (10: starter 2, main 4, drink 2, dessert 2) products, prices in cents. Verified on local D1 with `npx wrangler d1 execute ecommerce-poc --local --file scripts/seed.sql` twice: total 19 products (3 pre-existing + 16 new), counts unchanged on the second run. No application code hardcodes a vertical; categories are plain data. README setup now documents the seed command.

L8. [2026-12-15] **T5 completed**: migration `003_restaurant.sql` validated end-to-end with `scripts/validate-migrations.ts` (all 3 migrations apply to a fresh SQLite DB; expected tables, orders columns and indexes asserted). The local D1 dev database was behind (001 only): applied `002_checkout_fields.sql` + `003_restaurant.sql` with `wrangler d1 execute --local` and verified orders now has `payment_method`, `payment_reference`, restaurant columns, plus `delivery_zones` and `order_status_history` tables with their indexes. No schema file changes were needed: 003 already existed and is correct. Added npm script `validate:migrations`.

L9. [2026-12-23] Payment methods expanded: Added `transfer`, `tarjeta_debito`, `tarjeta_credito` as accepted `payment_method` values per S2/S9. Electronic methods (`pago_movil`, `zelle`, `transfer`) require `payment_reference`; tarjeta methods treated as cash (status='pending') with card type recorded in `orders.notes`. Frontend UI updated in T9 to include new selector options. Backend validation in `src/pages/api/checkout.ts` updated to accept new method values.

## Reported Discrepancies (filled after verification)

| File/Component                       | Expected (prompt)   | Actual (repo)                                                    | Action                                            |
| ------------------------------------ | ------------------- | ---------------------------------------------------------------- | ------------------------------------------------- |
| `/cart`                              | ❌ 404              | ✅ Exists (200 OK, tested)                                       | T1 completed                                      |
| `POST /api/checkout`                 | ⏳ Pending          | ✅ Implemented (201/409, batch transaction)                      | T2 completed                                      |
| `payment_method`/`payment_reference` | Required by T2      | Missing (legacy `payment_provider`/`payment_id` only)            | T2 + migration 002_checkout_fields.sql            |
| `orders.status` CHECK                | Supports new states | Legacy only ('pending','paid','shipped','delivered','cancelled') | 003_restaurant.sql documents app-layer validation |

---

## Verification Commands per Gate (Explicit Route × Task Table)

### Gate 1 Smoke Check Matrix

| Route                          | Type | Created by                   | Expected after Task                           |
| ------------------------------ | ---- | ---------------------------- | --------------------------------------------- |
| `/`                            | Page | Existing                     | 200 (pre-existing)                            |
| `/shop`                        | Page | Existing                     | 200 (pre-existing)                            |
| `/checkout`                    | Page | Existing (mock → real in T2) | 200                                           |
| `/cart`                        | Page | **T1**                       | **200 post-T1**                               |
| `/orders`                      | Page | **T3**                       | **200 post-T3**                               |
| `GET /api/products`            | API  | Existing                     | 200                                           |
| `POST /api/checkout`           | API  | **T2**                       | **201 valid payload, 409 insufficient stock** |
| `GET /api/orders?email=`       | API  | **T3**                       | **200 post-T3**                               |
| `PATCH /api/orders/:id/cancel` | API  | **T3**                       | **200 if pending, 422 if not**                |

**Gate 1 Complete Criteria:** All rows above return expected codes + manual E2E cart→checkout→cancel works.

### Gate 2 Smoke Check Matrix

| Route                                | Type       | Created by | Expected after Task                                                           |
| ------------------------------------ | ---------- | ---------- | ----------------------------------------------------------------------------- |
| `/admin/orders`                      | Page       | **T7**     | **200 post-T7** (auth required)                                               |
| `GET /api/admin/orders?status=`      | API        | **T8**     | **200 post-T8** (auth required)                                               |
| `PATCH /api/admin/orders/:id/status` | API        | **T8**     | **200 valid transition, 422 invalid**                                         |
| Restaurant checkout flow             | Page + API | **T9**     | Creates `payment_review` (electronic: `pago_movil`, `zelle`, `transfer`) / `pending` (cash: `tarjeta_debito`, `tarjeta_credito`, `cash`), adds `delivery_fee` |

**Gate 2 Complete Criteria:** All rows above + manual E2E client→operator→kitchen→delivered + history + stock OK.

### Gate 3 Verification

```bash
npm run build && npm run lint && npm test
# Successful deploy (human authorization)
# Demo URL responds 200
# Demo script 5 min executed end-to-end without errors
# Coverage report ≥80% on modified modules
```

---

## Hard Guardrails (NON-NEGOTIABLE)

- ❌ Do not copy code from `banking-reconciliation` (different stack)
- ❌ Do not introduce NestJS, Prisma, React, VPS, PostgreSQL
- ❌ Do not port matching engine (visual verification by operator in MVP)
- ❌ Do not port banking OCR (not applicable)
- ❌ Do not add ORM (respect Repository Pattern)
- ❌ Do not import `D1Database` in components/pages
- ❌ Do not touch core flows without previous gate verified
- ❌ Do not hardcode "restaurant" in code (data + config only)
- ❌ No `this.shadowRoot?.innerHTML = ...` → `this.shadowRoot!.innerHTML = ...`
- ❌ No old prices ($2,800–3,800) → use `docs/pricing.md`
- ❌ No "done" without: `npm run build` + smoke 200 + green tests
- ❌ No remote operations (deploy, SSH) without explicit authorization
- ❌ **Do not use `payment_provider` / `payment_id`** → use `payment_method` + `payment_reference`
- ❌ **Do not wait for additional Jesús David OK** for Gate 1 — current prompt = authorization
- ❌ **TDD Mandatory** — RED→GREEN→REFACTOR for ALL new behavior. Unit tests in SAME commit as implementation. No "tests later" gate.

---

## Expected Final Deliverables

- `feature/restaurant-vertical` branch with atomic commits per gate
- `migrations/20261214_002_checkout_fields.sql` + `migrations/20261214_003_restaurant.sql` applied locally
- `/cart`, real `/checkout`, `/orders`, `/admin/orders` functional
- `docs/session-summary.md` updated with actual state + executed commands
- `docs/demo-script.md` with 5-min script
- `docs/incidents.md` updated (CHECK constraint decision + any other)
- `.github/workflows/ci.yml` working
- Final report: what was done, what was verified (commands + outputs), what remains pending, discrepancies
