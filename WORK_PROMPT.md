# WORK PROMPT — Extend ecommerce-poc for Restaurant Vertical

> **Histórico.** Para el piloto de la pizzería, el plan vigente es
> [`docs/piloto-pizzeria/GATES.md`](docs/piloto-pizzeria/GATES.md) (G0–G5).
> Este prompt describe el plan T1–T13 anterior.

_Quick reference for future sessions. Copy/paste to agent with access to both paths._

---

## Quick Context

**Main project:** `/home/juantaborda/Dev/ecommerce-poc/` (branch `dev` → `feature/restaurant-vertical`)
**Reference project (patterns only):** `/home/juantaborda/Dev/banking-reconciliation/`
**Stack:** Astro 7 SSR + Cloudflare (D1+R2) + Tailwind v4 + Vanilla TS + Web Components + Nano Stores. **$0/mo. No ORM. Repository Pattern.**

**Business model:** Setup $800 + Monthly $149–199/mo (Growth — **range for negotiation with Jesús David**, base $149) + Split 55/45 (prevails over Tier A/B). See `docs/pricing.md` + `docs/revenue-plan.md`.

**Confirmed decisions:**

1. Monthly: range $149–199 (not fixed $149)
2. AGENTS.md guardrail: **Current prompt = YES authorization** for real checkout (T2, T3)
3. Payment fields: **`payment_method` + `payment_reference`** (not `payment_provider`/`payment_id`)

---

## Mandatory First Step (Before Writing Code)

1. **Read 11 reference files:**
   - `AGENTS.md`, `README.md`, `docs/repository-pattern.md`, `docs/pricing.md`, `docs/revenue-plan.md`, `docs/session-summary.md`
   - `migrations/20261214_001_initial.sql`, `src/lib/db/interfaces.ts`, `src/lib/db/d1.ts`, `src/lib/cart.ts`
   - `odd/tasks/layout-tailwind-fix.md`

2. **Verify actual state vs table:**

| Component                 | Expected          | Actual (confirm) |
| ------------------------- | ----------------- | ---------------- |
| Landing `/`               | ✅ Done           |                  |
| Catalog `/shop`           | ✅ Done           |                  |
| Checkout `/checkout`      | 🔄 UI mock        |                  |
| Cart `/cart`              | ❌ 404            |                  |
| `POST /api/checkout`      | ⏳ Pending        |                  |
| Order listing + cancel    | ⏳ Pending        |                  |
| Cart Store                | ✅ Fixed          |                  |
| Tailwind v4 + layout      | ✅ Done           |                  |
| ESLint + Prettier + Husky | ✅ Done           |                  |
| Tests                     | ❌ None           |                  |
| CI/CD                     | ❌ None           |                  |
| Operator panel/admin      | ❌ Does not exist |                  |
| Kitchen/delivery states   | ❌ Do not exist   |                  |
| `payment_reference` field | ❌ Does not exist |                  |

3. **Report discrepancies** (if any) + confirm stack/commands + present gate plan with commit estimation.

4. **Wait for human OK** before T1.

---

## Gates Summary (Strict Order)

### Gate 1 — Generic Base (T1–T4)

- **T1** `src/pages/cart.astro` — dedicated cart page (Nano Stores, edit quantities, remove, checkout button)
- **T2** Real `POST /api/checkout` — validate stock, D1 batch transaction, server-side total, **fields: `payment_method`, `payment_reference`**, no server-side cart clear
- **T3** Order listing + cancel — `GET /api/orders?email=`, `PATCH /api/orders/:id/cancel` (only pending, restores stock), `/orders.astro`
- **T4** Multi-vertical seed — `scripts/seed.ts` script with clothing (6-8) + restaurant (8-12 dishes: starter/main/drink/dessert)
- **Verification:** `npm run build` + smoke `/,/shop,/cart,/checkout,/orders` 200 + manual E2E

### Gate 2 — Restaurant Layer (T5–T9)

- **T5** `migrations/002_restaurant.sql` — order_type, delivery_zones, order_status_history (audit trail), canonical states
- **T6** Extend OrderRepository — updateStatus+history, getStatusHistory, listByStatus, transitions.ts (transition map)
- **T7** Operator panel `/admin/orders` — simple ADMIN_PASSWORD auth, table by state, actions approve/reject/send to kitchen/ready/deliver, expandable history
- **T8** Admin API — `GET /api/admin/orders?status=`, `PATCH /api/admin/orders/:id/status` + 422 validation
- **T9** Restaurant checkout — toggle delivery/pickup, zones, pago_movil/zelle/cash, **`payment_method` + `payment_reference`** (+ proof_url R2), status payment_review/pending
- **Verification:** `npm run build` + smoke + full E2E client→operator→kitchen→delivered + history + stock OK

### Gate 3 — Quality + Deploy (T10–T13)

- **T10** Vitest tests — cart.ts, OrderRepository (mock D1), transitions.ts — minimum 1 test/rule
- **T11** CI/CD GitHub Actions — `.github/workflows/ci.yml` (build+lint+typecheck+test on PR)
- **T12** Cloudflare Deploy — **requires human authorization** — wrangler deploy + migrations 001+002 + seed + health
- **T13** `docs/demo-script.md` — 5-min script (landing→client→operator→kitchen→audit→commercial close)
- **Verification:** `npm run build && npm run lint && npm test` + deploy OK + demo E2E without errors

---

## Hard Guardrails (NON-NEGOTIABLE)

- ❌ Do not copy code from banking-reconciliation (only patterns: staging vs truth, review UI, audit trail, TDD, gates)
- ❌ No NestJS/Prisma/React/VPS/PostgreSQL
- ❌ No matching engine (visual verification by operator in MVP)
- ❌ No banking OCR
- ❌ No ORM (respect Repository interfaces.ts + d1.ts)
- ❌ Do not import D1Database in components/pages
- ❌ Do not touch core flows without previous gate verified
- ❌ Do not hardcode "restaurant" in code (data + config only)
- ❌ No `this.shadowRoot?.innerHTML = ...` → `this.shadowRoot!.innerHTML = ...`
- ❌ No old prices ($2,800–3,800) → use `docs/pricing.md`
- ❌ No "done" without: `npm run build` + smoke 200 + green tests
- ❌ No remote operations (deploy, SSH) without explicit authorization
- ❌ **Do not use `payment_provider` / `payment_id`** → use `payment_method` + `payment_reference`
- ❌ **Do not wait for additional Jesús David OK** for Gate 1 — current prompt = authorization

---

## Key Commands

```bash
# Dev
npm run dev              # or: astro dev --background
astro dev stop / status / logs

# Verification (before any "done")
npm run build            # 0 errors
npm run dev              # smoke: affected routes 200
npm run lint             # if exists
npm test                 # if exists (Vitest)

# Deploy (only with authorization)
npx wrangler deploy
```

---

## Complete Reference Files

| File                               | Contains                                                                       |
| ---------------------------------- | ------------------------------------------------------------------------------ |
| `odd/tasks/restaurant-vertical.md` | Specs S1–S13, Tasks T1–T13, Log, verification commands, full guardrails        |
| `docs/session-summary.md`          | Current state, gate plan, key files, next step                                 |
| `SUMMARY.md`                       | Full context for external LLM (purpose, architecture, state, direction, rules) |
| `AGENTS.md`                        | Rules, 8-pillar roadmap, quick wins, gotchas                                   |
| `docs/pricing.md`                  | SaaS pricing model (source of truth)                                           |
| `docs/revenue-plan.md`             | Plan with Jesús David, split 55/45                                             |

---

## Minimal Prompt for New Session

> "We're working in `/home/juantaborda/Dev/ecommerce-poc/` (branch `feature/restaurant-vertical`). Read `odd/tasks/restaurant-vertical.md` and `docs/session-summary.md`. Verify actual state vs table. Report discrepancies. Confirm which gate/task we're on. Wait for my OK before continuing."

---

_Generated: 2026-12-07 | Based on full work prompt documented in `odd/tasks/restaurant-vertical.md`_
