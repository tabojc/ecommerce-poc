# TODO — ecommerce-poc (histórico)

> **No vigente para el piloto de la pizzería.** La fuente de verdad es
> [`docs/piloto-pizzeria/GATES.md`](docs/piloto-pizzeria/GATES.md). Este archivo
> y su cola T1–T13 quedan como historial del producto anterior.
> Snapshot histórico: 2026-12-16 · branch `dev` · HEAD `a627dba` · next: **P0-1 (T6)**
> Estimated deliverable product: **4–6 concentrated sessions** (demo/pilot is already sellable).

## How to Resume (another session)

1. Read this file completely.
2. Confirm starting point: `npm test` (58 expected) and `npm run build`.
3. Rules and analysis context:
   - Non-negotiable rules and guardrails: `AGENTS.md`.
   - Plan specs S1–S13: `odd/tasks/restaurant-vertical.md` (read until `## Log`).
   - Analysis, gate status, and risks R1–R8: `docs/project-review-2026-12-16.md`.
   - Last session: `docs/handoff-2026-12-16.md`.
4. Take the first `- [ ]` from P0, mark `[~]` when starting and `[x]` **only with observed evidence**.
5. Persistent memory (Engram): search `odd/restaurant-vertical` or the 2026-12-16 handoff.

Legend: `[ ]` pending · `[~]` in progress · `[x]` done with evidence · `[!]` blocked.

## Done (do not repeat)

| Task      | Delivery                                                                                            | Evidence                                                                      |
| --------- | --------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| T1 · S1   | `/cart` page (edit qty, remove, go to checkout)                                                     | `src/pages/cart.astro` + 16 `cart.ts` tests                                   |
| T2 · S2   | Real `POST /api/checkout` (stock, server-side total, D1 batch) + migration 002                      | `070920c` (PR #2)                                                             |
| T3 · S3   | `GET /api/orders?email=`, `PATCH /api/orders/:id/cancel` (pending only, restores stock) + `/orders` | `cb3f83e` (PR #3)                                                             |
| T4 · S4   | Idempotent multi-vertical seed (clothing 6 + restaurant 10)                                         | `120b902` (PR #4)                                                             |
| T5 · S5   | Migration 003 validated + `validate:migrations`                                                     | `a627dba` (PR #5)                                                             |
| T11 · S11 | CI GitHub Actions (build + lint + typecheck + coverage, e2e on PR)                                  | `.github/workflows/ci.yml` — need to confirm first green run on GitHub (P1-8) |
| —         | Current verification                                                                                | `npm test` 58/58 (5 files) · `npm run test:e2e` 5/5 · lint/typecheck/build OK |

## P0 — Blocks delivering to a paying client

- [x] **P0-1 · T6** — Extend `OrderRepository` (`updateStatus` + history, `getStatusHistory`, `listByStatus`) and create `transitions.ts`
  - Spec: `odd/tasks/restaurant-vertical.md` (T6 · S6) · Depends on: —
  - Done when: `updateStatus` writes history · `listByStatus` · `transitions.ts` validates valid/invalid transitions with tests.
  - **Evidence**: `src/lib/db/transitions.ts` + `src/lib/db/transitions.test.ts` (15 tests) · `D1OrderRepository` implements `updateStatus`/`getStatusHistory`/`listByStatus` (11 new tests) · `npm test`: 84/84 passing · `npm run build`: OK · `npm run lint`: 0 errors

- [x] **P0-2 · T8** — Admin API: `GET /api/admin/orders`, `PATCH /api/admin/orders/:id/status` (auth + 422)
  - Spec: T8 · S8 · Depends on: P0-1
  - Done when: `PATCH /status` invalid → 422 · valid → 200 + history.
  - **Evidence**: `src/pages/api/admin/orders/index.ts` + `src/pages/api/admin/orders/[id]/status.ts` + `src/lib/api/admin-orders.test.ts` (21 tests) · `npm test`: 105/105 passing · `npm run build`: OK · `npm run lint`: 0 errors · `npm run typecheck`: 0 errors

- [ ] **P0-3 · T7** — Operator panel `/admin/orders` (auth `ADMIN_PASSWORD`, vanilla TS UI)
  - Spec: T7 · S7 · Depends on: P0-1, P0-2
  - Done when: list orders by status, move status, view history · manual smoke 200 OK.

- [x] **P0-4 · Auth on existing APIs** (R1) — Protect product writes (`POST/PUT/DELETE /api/products`) and review order surface
  - Depends on: —
  - Done when: no credentials → 401 · with credentials → current behavior intact (with regression tests).
  - **Evidence**: `src/lib/auth.ts` + updated handlers (`index.ts`, `[id].ts`) + tests (`products.test.ts`: 10 auth tests) · `npm test`: 108/108 passing · `npm run build`: OK

- [ ] **P0-5 · T9** — Real checkout UI (client form + `payment_method` + submit to endpoint) and restaurant checkout
  - Spec: T9 · S9 (R4) · Depends on: P0-4
  - Done when: from `/checkout` a real order is created and visible in `/orders?email=` · `payment_review` for electronic payments, `pending` for cash, `delivery_fee` when applicable.
  - **Reemplazado en el piloto:** ver `docs/piloto-pizzeria/GATES.md` (G1-T2/G1-T3 y G3). No usar esta tarea como cola del piloto.

- [ ] **P0-6 · Gate 1 closure** — Smoke matrix + manual E2E
  - Depends on: P0-5
  - Done when: `/,/shop,/cart,/checkout,/orders` → 200 · manual cart→checkout→cancellation flow verified.

- [ ] **P0-7 · T12** — Real deploy: final D1 id in `wrangler.jsonc`, migrations 001–003 + seed, deploy, health check in production
  - Spec: T12 · S12 (R6) · Depends on: P0-6 · **[!] requires explicit human authorization**
  - Done when: `/api/health` in production responds with D1 + R2 connected.

## P1 — Before charging a real client

- [ ] **P1-1 · Harden edges** (R7) — Rate limiting on writes + Zod input validation on API boundaries.
- [ ] **P1-2 · `error.message` leak** (R2) — Legacy handlers (`products`, `health`) with production-safe responses.
- [x] **P1-3 · Complete repository pattern** (R3) — Product writes via `ProductRepository` (CRUD in interface), no direct `env.DB` in handlers.
  - **Evidence**: `ProductRepository` extended with `create`/`update`/`delete` in `interfaces.ts` + `D1ProductRepository` implemented in `d1.ts` · Product handlers use repo · 0 occurrences of `env.DB.prepare` in handlers
- [ ] **P1-4 · T10** — Full flow E2E (client→operator→kitchen→delivery→delivered) + coverage audit (≥80%).
- [ ] **P1-9 · Testing triangle** — Integration tests against local D1 + stable E2E (fix playwright webServer / `astro dev --background`).
- [ ] **P1-5 · T13** — `docs/demo-script.md` (5-minute demo script).
- [ ] **P1-6 · Payment tracking (G4)** — Reflect `payment_method`/`payment_reference` in UI and organize legacy `payment_provider`/`payment_id` fields.
- [ ] **P1-7 · Prune `SUMMARY.md`** (R8) — Remove old states and commits that contradict current repo.
- [ ] **P1-8 · First green CI run on GitHub** — Confirm T11 workflow running on a real PR.

## P2 — Maturity (after selling or in parallel if time permits)

- [ ] **P2-1** Observability: structured logs + Sentry/error tracking + health with metrics.
- [ ] **P2-2** API docs (OpenAPI) + formal ADRs for key decisions.
- [ ] **P2-3** Prettier config + ESLint complexity rules.
- [ ] **P2-4** Optimize test environment (Vitest hint: `pool: 'vmThreads'` or `isolate: false`).
- [ ] **P2-5** Feature flags + D1/R2 setup automation.

## Business Gates (AGENTS.md) — actual status

| Gate                         | Status                                                      |
| ---------------------------- | ----------------------------------------------------------- |
| G1 landing all-in-one        | ✅ Done                                                     |
| G2 `POST /api/checkout`      | ✅ Done (T2, PR #2)                                         |
| G3 Orders + cancel           | ✅ Done (T3, PR #3)                                         |
| G4 Real payments             | 🔄 Partial: columns in schema; UI and reconciliation → P1-6 |
| G5 Soft delete + `cancelled` | ✅ Done                                                     |

> Note: the "Checkout Flow — Planned Gates" section in `AGENTS.md` is outdated (G2/G3 show as pending). For the pizza pilot the source of truth is `docs/piloto-pizzeria/GATES.md`; this TODO is historical.
