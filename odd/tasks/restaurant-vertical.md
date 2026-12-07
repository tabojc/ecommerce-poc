# Feature Task — restaurant-vertical

Last updated: 2026-12-07 · repo: ecommerce-poc (local) · branch: dev → feature/restaurant-vertical

---

## Context & Golden Rules

**Main project (where work happens):** `/home/juantaborda/Dev/ecommerce-poc/`
**Reference project (patterns only):** `/home/juantaborda/Dev/banking-reconciliation/`

**Current stack (DO NOT CHANGE):**
- Astro 7 SSR + `@astrojs/cloudflare`
- Cloudflare Workers (D1 + R2) — $0/mo infrastructure
- Tailwind CSS v4 + Vanilla TypeScript + Web Components
- Nano Stores (cart client-side, localStorage)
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

| Concept | Value |
|---------|-------|
| Setup one-time (Starter) | **$800** |
| Monthly (Growth — restaurant) | **$149–$199/mo** (range for negotiation with Jesús David; base $149 = Growth in `pricing.md`) |
| Split with Jesús David | **55/45** (you 55, him 45) — prevails over intermediate Tier A/B in `revenue-plan.md` |
| Target ARR 2026 | $30k SaaS + $5k consulting = $35k combined |

**DO NOT USE** old draft prices ($2,800–$3,800 setup). Obsolete (reference to external conversation not documented in repo).

**AGENTS.md guardrail decision:** The current prompt **is explicit authorization (YES)** to implement real functional flows (checkout, payment, cancel). No additional confirmation from Jesús David expected for Gate 1 (T2, T3).

---

## Verified Real State (prerequisite before touching code)

| Component | Status | Evidence |
|---|---|---|
| Landing `/` | ✅ Done | 5 sections, build + dev 200 OK |
| Catalog `/shop` | ✅ Done | `GET /api/products` → grid |
| Checkout `/checkout` | 🔄 UI mock | Does not persist real order |
| Cart `/cart` | ❌ 404 | Nav points to `/cart` |
| `POST /api/checkout` | ⏳ Pending | Not implemented |
| Order listing + cancel | ⏳ Pending | Not implemented |
| Cart Store (Nano Stores) | ✅ Fixed | Commit `72ac2ae` |
| Tailwind v4 + layout | ✅ Done | Commits `25aa494`, `6ed00a3` |
| ESLint + Prettier + Husky | ✅ Done | Commit `9fc02af` |
| Tests | ❌ None | Quick win #2 pending |
| CI/CD | ❌ None | Quick win #3 pending |
| Operator panel / admin | ❌ Does not exist | — |
| Kitchen/delivery states | ❌ Do not exist | — |
| `payment_reference` field | ❌ Does not exist | — |

**Mandatory verification:** If anything doesn't match current repo, **stop and report discrepancy** before continuing.

---

## Specs (S# — numbered requirements, quoted verbatim)

### Gate 1 — Close Generic Vertical Gaps (Foundation for All)

S1. **Dedicated `/cart` page** — Reads from Nano Stores, allows editing quantities/removing items, "Go to checkout" button → `/checkout`. Client-side only.

S2. **Real `POST /api/checkout`** — Receives `{ customer_name, customer_email, customer_phone?, shipping_address?, items: [{product_id, quantity}], payment_method, payment_reference? }`. Validates stock in D1. If insufficient: `409 {error:{product_id, available}}`. If OK: D1 transaction (batch) → `INSERT orders (status='pending', payment_method, payment_reference, total server-side)`, `INSERT order_items` with snapshot price, `UPDATE products SET stock = stock - ?`. Responds `201 {order_id, total}`. Do not clear cart on server.

**Confirmed payment fields:** `payment_method` (pago_movil | zelle | cash) + `payment_reference` (required if electronic payment). Map to `orders.payment_method` and `orders.payment_reference` in schema. Do not use `payment_provider` / `payment_id` (old nomenclature in AGENTS.md G4).

S3. **Order listing + cancel** — `GET /api/orders?email=<email>` lists orders by email (no auth MVP). `PATCH /api/orders/:id/cancel` only if `status='pending'` → changes to `cancelled` + restores stock in batch. Minimal UI in `/orders.astro`: table `id, date, total, status, actions`. "Cancel" button only if `pending`.

S4. **Multi-vertical seed** — Script `scripts/seed.ts` or `.sql` that loads: clothing vertical (6–8 products, verify current seed) + restaurant vertical (8–12 dishes: `starter`, `main`, `drink`, `dessert`, prices in cents, optional R2 images). **Same build serves both**. Do not hardcode "restaurant" or "clothing" in code.

### Gate 2 — Restaurant Layer (Differentiator)

S5. **Extend D1 Schema** (`migrations/002_restaurant.sql`):
- `orders`: `order_type` (pickup/delivery), `delivery_address`, `delivery_zone_id`, `delivery_fee`, `notes`
- `order_status_history`: audit trail (banking-reconciliation pattern) with `order_id`, `from_status`, `to_status`, `note`, `actor` (customer/operator/kitchen/system), `created_at`
- `delivery_zones`: `id`, `name`, `fee`, `is_active`
- Canonical states: `pending → payment_review → paid → in_kitchen → ready → out_for_delivery → delivered | cancelled | rejected`
- Note: SQLite doesn't allow `ALTER CHECK`. Option A: new table + data migration. Option B: validate in application layer (repository). Document choice in commit.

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
- Payment method selector: `pago_movil | zelle | cash`
- If `pago_movil`/`zelle`: required `payment_reference` + optional `payment_proof_url` (R2 upload)
- If `cash`: note "Cash on delivery"
- On submit: `POST /api/checkout` with new fields (`payment_method`, `payment_reference`, `payment_proof_url?`)
- Order created with: `status='payment_review'` if electronic payment (pago_movil/zelle), `status='pending'` if cash

**Confirmed payment fields:** `payment_method` + `payment_reference` (see S2). The `payment_proof_url` field stored in `orders.notes` as JSON or dedicated field in future migration.

### Gate 3 — Quality & Deploy

S10. **Tests (Vitest)**:
- `src/lib/cart.ts`: add, remove, update, clear, localStorage persistence
- `D1OrderRepository`: create, updateStatus (verifies history), listByStatus, cancel (verifies stock restoration) — mock D1Database
- `transitions.ts`: every valid and invalid transition
- Minimum 1 test per business rule

S11. **CI/CD (GitHub Actions)** — `.github/workflows/ci.yml` on PR to `dev` and `main`:
- `npm ci` → `npm run build` → `npm run lint` → `npm run typecheck` (add script if missing) → `npm test`
- Fail PR if any step fails

S12. **Cloudflare Deploy**:
- `npx wrangler deploy`
- Apply `migrations/001_initial.sql` + `migrations/002_restaurant.sql` to production D1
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

## Tasks (T# — one line per task, ID, linked S#, route, commit)

| ID | S# | Description | Route | Commit |
|---|---|---|---|---|
| T1 | S1 | Create `src/pages/cart.astro` | inline | — |
| T2 | S2 | Implement real `POST /api/checkout` | inline | — |
| T3 | S3 | Order listing + cancel (`GET /api/orders`, `PATCH /api/orders/:id/cancel`, `/orders.astro`) | inline | — |
| T4 | S4 | Multi-vertical seed (`scripts/seed.ts` + restaurant data) | inline | — |
| **Gate 1 Verification** | — | `npm run build` + smoke `/,/shop,/cart,/checkout,/orders` 200 + manual E2E cart→checkout→cancel | — | — |
| T5 | S5 | Migration `migrations/002_restaurant.sql` (schema + audit trail + zones) | inline | — |
| T6 | S6 | Extend `OrderRepository` (interfaces + d1.ts + transitions.ts) | inline | — |
| T7 | S7 | Operator panel `/admin/orders` (UI + Web Components) | inline | — |
| T8 | S8 | Admin API (`GET /api/admin/orders`, `PATCH /api/admin/orders/:id/status`) | inline | — |
| T9 | S9 | Restaurant checkout (extended UI + vertical detection) | inline | — |
| **Gate 2 Verification** | — | `npm run build` + smoke + manual E2E: client→operator→kitchen→delivered + full history + stock OK | — | — |
| T10 | S10 | Vitest tests (cart, OrderRepository, transitions) | inline | — |
| T11 | S11 | CI/CD GitHub Actions (`.github/workflows/ci.yml`) | inline | — |
| T12 | S12 | Cloudflare Deploy + migrations + seed + health check | **requires human authorization** | — |
| T13 | S13 | `docs/demo-script.md` 5-min script | inline | — |
| **Gate 3 Verification** | — | `npm run build && npm run lint && npm test` + successful deploy + demo script E2E without errors | — | — |

---

## Log

L1. [2026-12-07] Work prompt received: Extend ecommerce-poc for restaurant vertical. Model: setup $800 + monthly $149–199/mo (Growth), split 55/45. Gates 1-3 defined. Stack: Astro + Cloudflare + D1 + Vanilla TS + Repository. No code copy from banking-reconciliation, patterns only.

L2. [2026-12-07] **Mandatory first step pending**: Read 11 reference files (Prompt Section 2), verify actual state vs table, report discrepancies, confirm stack/commands, present gate plan with commit estimation. Wait for human OK before T1.

---

## Reported Discrepancies (filled in L2 after verification)

| File/Component | Expected (prompt) | Actual (repo) | Action |
|---|---|---|---|

---

## Verification Commands per Gate

### Gate 1
```bash
npm run build                    # 0 errors
npm run dev                      # smoke: /, /shop, /cart, /checkout, /orders → 200
# Manual: add to cart → checkout → order in D1 → cancel → stock restored
```

### Gate 2
```bash
npm run build
npm run dev
# Manual E2E:
# 1. Customer: dishes → delivery checkout → pago_movil + ref → payment_review
# 2. Operator: /admin/orders → approves → in_kitchen → ready → out_for_delivery → delivered
# 3. Verify order_status_history: all transitions with actor + timestamp
# 4. Verify stock deducted on create + restored if rejected/cancelled
```

### Gate 3
```bash
npm run build && npm run lint && npm test
# Successful deploy (human authorization)
# Demo URL responds 200
# Demo script 5 min executed end-to-end without errors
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

---

## Expected Final Deliverables

- `feature/restaurant-vertical` branch with atomic commits per gate
- `migrations/002_restaurant.sql` applied locally
- `/cart`, real `/checkout`, `/orders`, `/admin/orders` functional
- `docs/session-summary.md` updated with actual state + executed commands
- `docs/demo-script.md` with 5-min script
- `.github/workflows/ci.yml` working
- Final report: what was done, what was verified (commands + outputs), what remains pending, discrepancies