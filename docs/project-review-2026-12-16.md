# Project Review & Prioritized Backlog — 2026-12-16

Complements `docs/handoff-2026-12-16.md`. Branch `dev` · HEAD `a627dba` · clean working tree (except untracked handoff).

## Evidence

| Command                       | Result                            | Source                       |
| ----------------------------- | --------------------------------- | ---------------------------- |
| `npm test`                    | 58/58 passing (5 files)           | Observed this session        |
| `npm run lint`                | clean                             | `docs/handoff-2026-12-16.md` |
| `npm run typecheck`           | 0 errors, 0 warnings, 4 hints     | `docs/handoff-2026-12-16.md` |
| `npm run build`               | OK                                | `docs/handoff-2026-12-16.md` |
| `npm run test:e2e`            | 5/5                               | `docs/handoff-2026-12-16.md` |
| `npm run validate:migrations` | migrations apply, schema asserted | `docs/handoff-2026-12-16.md` |

## Executive Summary

The PoC is **demo-ready today**: landing, catalog, client-side cart, real checkout with stock validation and server-side totals, orders with email search and cancellation that restores stock, multi-vertical seed, and validated migrations. The technical foundation (repository pattern, multi-tenant, production-safe errors, TDD) is solid and aligned with the goal of a SaaS on Cloudflare Free Tier.

What's missing isn't "more features": it's **closing the sales circuit** (auth, operator panel, real checkout UI, deploy) and **hardening the edges** before putting this in the hands of a paying customer.

## Gate Status

| Gate                          | Scope                                                                    | Status                                                                                      |
| ----------------------------- | ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------- |
| **Gate 1** — generic base     | cart, real checkout, orders + cancellation, multi-vertical seed          | Nearly closed: T1–T5 merged (#1–#5). Missing smoke matrix + manual E2E cart→checkout→cancel |
| **Gate 2** — restaurant layer | status history, operator panel, admin API with auth, restaurant checkout | Pending: T6–T9                                                                              |
| **Gate 3** — quality & deploy | full flow E2E, deploy, demo script                                       | Pending: T10–T13                                                                            |

## Strengths

- Decoupled architecture: repository interfaces, no ORM, swappable D1/R2.
- Multi-tenant by design (isolation via `tenant_id`/schemas before coupling to a client).
- Production-safe error handling in new APIs (JSON `{status, message, error?}`, no stack traces).
- Real TDD: 58 unit/integration tests + 5 E2E, pre-commit hooks and commitlint active.
- Versioned migrations validated by script.
- Business guardrail respected: no touching core flows without explicit PO OK.

## Risks & Open Debt

| #   | Risk                                                                        | Impact                                                  |
| --- | --------------------------------------------------------------------------- | ------------------------------------------------------- |
| R1  | Write and admin APIs without auth (`POST/PUT/DELETE /api/products`, orders) | Anyone can alter a client's catalog or orders           |
| R2  | `error.message` leak in legacy handlers (`products`, `health`)              | Exposes internal details to end users                   |
| R3  | Incomplete repository pattern: product writes use `env.DB` directly         | Breaks decoupling and testability guarantees            |
| R4  | Mock checkout UI: button is an alert, no real form                          | Purchase flow cannot be completed from UI               |
| R5  | No operator panel                                                           | Client cannot manage orders: product is not operational |
| R6  | `wrangler.jsonc` with `REPLACE_WITH_D1_DATABASE_ID`                         | No real deploy possible                                 |
| R7  | No rate limiting or input validation (Zod) on boundaries                    | Endpoints open to abuse and invalid data                |
| R8  | `SUMMARY.md` outdated (mixes old states and commits)                        | Confuses anyone picking up the project                  |

## When Can We Sell?

Two distinct answers — don't mix them:

1. **Sell the demo / close a pilot: NOW.** The PoC is enough for discovery calls and for an early client to accept a pilot at launch pricing.
2. **Sell as a deliverable product (setup + monthly): NOT YET.** Today a client would get a system where anyone can edit their products and they can't dispatch orders. That's not a code issue — it's a reputation issue.

**Estimate for sellable product:** Gate 1 remaining ≈ 1 session · Gate 2 ≈ 2–3 sessions · Gate 3 ≈ 1–2 sessions → **4–6 concentrated work sessions**. Before starting Gate 2, explicit PO OK on scope is needed.

## Prioritized Backlog

### P0 — Blocks delivering to a paying client

| ID   | Item                                                                                                                                   | Why                                              | Depends on |
| ---- | -------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ | ---------- |
| P0-1 | **T6**: extend `OrderRepository` (`updateStatus` + history, `getStatusHistory`, `listByStatus`) and create `transitions.ts` with tests | Data layer and rules for operator panel          | —          |
| P0-2 | **T8**: admin API (`GET /api/admin/orders`, `PATCH /api/admin/orders/:id/status` with auth and 422)                                    | No order operations without this                 | P0-1       |
| P0-3 | **T7**: operator panel `/admin/orders` (auth `ADMIN_PASSWORD`, vanilla TS UI)                                                          | Client needs to view and move orders             | P0-1, P0-2 |
| P0-4 | **Auth on existing APIs**: protect product writes and order surface                                                                    | Closes R1: anyone alters client data today       | —          |
| P0-5 | **T9**: real checkout UI (client form + submit to endpoint) and restaurant checkout                                                    | Closes R4: purchase flow incomplete from UI      | P0-4       |
| P0-6 | **Gate 1 closure**: smoke matrix (`/,/shop,/cart,/checkout,/orders` → 200) + manual E2E cart→checkout→cancel                           | Observed evidence before continuing              | P0-5       |
| P0-7 | **Real deploy**: final D1 id, migrations 001–003 + seed, health check in prod                                                          | Closes R6. Requires explicit human authorization | P0-6       |

### P1 — Before charging a real client (quality/security)

| ID   | Item                                                                                                           | Why                                   |
| ---- | -------------------------------------------------------------------------------------------------------------- | ------------------------------------- |
| P1-1 | Rate limiting on write endpoints + Zod input validation on boundaries                                          | Closes R7                             |
| P1-2 | Fix `error.message` leak in legacy handlers                                                                    | Closes R2                             |
| P1-3 | Complete repository pattern on product writes                                                                  | Closes R3                             |
| P1-4 | **T10**: full flow E2E (client→operator→kitchen→delivery→delivered) + coverage audit                           | Proves complete flow works            |
| P1-5 | **T13**: `docs/demo-script.md` (5-min demo script)                                                             | Repeatable demo for discovery calls   |
| P1-6 | Reconcile payment tracking (G4): reflect `payment_method`/`payment_reference` in UI and organize legacy fields | Closes gap between schema and product |
| P1-7 | Prune/update `SUMMARY.md`                                                                                      | Closes R8                             |

### P2 — Maturity (after selling or in parallel if time permits)

| ID   | Item                                                                             |
| ---- | -------------------------------------------------------------------------------- |
| P2-1 | Observability: structured logs + Sentry/error tracking + health with metrics     |
| P2-2 | API docs (OpenAPI) + formal ADRs for key decisions                               |
| P2-3 | Prettier config + ESLint complexity rules                                        |
| P2-4 | Optimize test environment (Vitest hint: `pool: 'vmThreads'` or `isolate: false`) |
| P2-5 | Feature flags + D1/R2 setup automation                                           |

## Recommended Next Action

P0-1 (**T6**): extend `OrderRepository` and create `transitions.ts` with tests. It's the direct dependency for P0-2 and P0-3, and can be done without deploy or Gate 2 scope OK.
