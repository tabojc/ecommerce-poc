# Incidents and Technical Decisions

Episodic memory for the project: what broke, why, and how it was fixed — plus architectural decisions that aren't obvious from code alone.

## When to add an entry

When closing a non-obvious fix, in the same commit as the fix. Also for architectural decisions that future maintainers need to understand.

**Yes:**

- A symptom that does not point to its cause.
- A dependency, environment, or build problem.
- An architectural decision with tradeoffs (especially when deviating from a standard pattern).
- Something that will happen again and we want to recognise fast.

**No:**

- Typos, renames, formatting.
- Anything already clear from reading the diff.

## Format

```markdown
## YYYY-MM-DD — Short symptom/decision title

**Context:** What was being worked on.
**Decision/Problem:** What was decided or what went wrong.
**Rationale:** Why this choice was made (tradeoffs, constraints).
**Resolution:** What was done, and where.
**Status:** verified | applied, pending verification | detected, no fix | decided
**Pending:** What is still open, if anything.
```

Entries go at the end, in chronological order.

---

## 2026-12-07 — SQLite CHECK constraint for order status — validated in application layer

**Context:** Extending `orders` table for restaurant vertical (Gate 2, migration `003_restaurant.sql`). Canonical states include new values: `payment_review`, `in_kitchen`, `ready`, `out_for_delivery` — beyond the legacy `CHECK (status IN ('pending','paid','shipped','delivered','cancelled'))`.

**Problem:** SQLite does not support `ALTER TABLE ... ALTER COLUMN` to modify a `CHECK` constraint. Options:

- A) Recreate table with new CHECK (requires `PRAGMA foreign_keys=OFF`, copy data, drop old, rename — risky in D1 Worker environment, frictional for MVP).
- B) Relax DB-level CHECK, validate in application layer (`transitions.ts` + unit tests).

**Rationale for Option B:**

- `transitions.ts` (created in T6) already owns canonical transition logic and validation.
- Unit tests in T6, T7, T8, T9 cover every valid and invalid transition exhaustively.
- DB-level CHECK can be properly added when migrating to PostgreSQL in Phase 2 (proper `ALTER TYPE`/`ALTER TABLE` support).
- MVP timeline (8 weeks) — recreating table in D1 Worker with `PRAGMA foreign_keys=OFF` is unnecessary risk and friction.
- Debt is bounded and documented: "Add CHECK at DB level when migrating to Postgres in Phase 2."

**Resolution:**

- Migration `003_restaurant.sql` documents this decision explicitly.
- Legacy `CHECK (status IN ('pending','paid','shipped','delivered','cancelled'))` on `orders.status` remains unchanged.
- New states (`payment_review`, `in_kitchen`, `ready`, `out_for_delivery`) validated exclusively in `src/lib/orders/transitions.ts`.
- Unit tests in T6 (`transitions.ts`), T7/T8 (admin API), T9 (checkout) cover all valid/invalid transitions.
- Entry added to `docs/incidents.md` for traceability.

**Status:** decided

**Pending:** Add DB-level CHECK when migrating to PostgreSQL in Phase 2.

---

## 2026-12-07 — Migration split for checkout fields (002) vs restaurant vertical (003)

**Context:** Gate 1 (T2) needs `payment_method` and `payment_reference` columns for `POST /api/checkout`. Gate 2 (T5) adds restaurant-specific fields. Originally planned as single migration `002_restaurant.sql`.

**Problem:** T2 would have to write to columns that don't exist until Gate 2 migration runs, or use legacy column names (`payment_provider`/`payment_id`) and rename later — both unclean.

**Resolution:** Split into two migrations:

- `002_checkout_fields.sql` (Gate 1, applied in T2): adds `payment_method`, `payment_reference` to `orders`. Keeps legacy `payment_provider`/`payment_id` for backward compatibility (nullable, unused).
- `003_restaurant.sql` (Gate 2, applied in T5): adds restaurant-specific fields (`order_type`, `delivery_*`, `notes`), `delivery_zones`, `order_status_history`, documents CHECK constraint decision.

**Status:** decided

**Pending:** Future `004_cleanup.sql` post-MVP to drop legacy `payment_provider`/`payment_id` after all data migrated.

---

## 2026-12-22 — Order status CHECK expanded in migration 004

**Context:** Migration `003_restaurant.sql` introduced restaurant statuses (`payment_review`, `in_kitchen`, `ready`, `out_for_delivery`, `rejected`) and declared them validated only in the application layer.

**Problem:** The legacy `CHECK (status IN ('pending','paid','shipped','delivered','cancelled'))` from `001_initial.sql` remained on `orders.status`. SQLite rejected writes with any new status even when `transitions.ts` allowed the transition. Application-layer validation cannot bypass a database CHECK constraint.

**Rationale:** D1 enforces foreign keys during migrations and does not permit `PRAGMA foreign_keys = OFF`, so a naive `DROP TABLE orders` would cascade-delete the child tables. The rebuild preserves child data explicitly.

**Resolution:**

- `migrations/20261222_004_orders_status_check.sql` rebuilds `orders` with the full canonical status list.
- Dependent rows (`order_items`, `order_status_history`) are copied to backup tables, the child tables are dropped before the parent, and both are recreated and repopulated afterward.
- Orders indexes and the `updated_at` trigger are recreated.
- `scripts/validate-migrations.ts` now applies migrations 001-004 under foreign-key enforcement, asserts data preservation, accepts `in_kitchen`, and rejects an unknown status.

**Status:** verified — `npm run validate:migrations` passes.

**Pending:** none.

---

## 2026-12-23 — E2E webServer failure: Playwright + Astro dev

**Context:** CI run #11 (`npm run test:e2e`) exited early: `Error: Process from config.webServer exited early.`

**Problem:** The `webServer.command` in `playwright.config.ts` was set to `astro dev --background`. That mode launches the Astro dev server **and then exits**, so Playwright detected the process termination before the browser could reach `http://localhost:4321`. The same symptom appeared locally when no server was already running.

**Resolution:**

- Edit `playwright.config.ts`: changed `command: 'astro dev --background'` → `command: 'astro dev'`.
- Rebuilt and re-tested locally; then pushed commit `2218013` and ran the full CI e2e run again — now **5/5 passing**.

**Recommendation:** For any Playwright + Astro setup, prefer the foreground `astro dev` (or ensure a server is already up via `astro dev --background` on an existing one) so the webServer process stays alive for the duration of the test runner.

**Status:** verified — CI e2e job passes.

---

## 2026-12-24 — Checkout insertaba en una columna inexistente (T9)

**Context:** El commit `227f2d4` implementó el checkout de restaurante con
delivery, efectivo, `payment_review`, comprobante y datos de cliente fijos.

**Problem:** El `INSERT` de `D1OrderRepository.checkout` incluía
`payment_proof_url`, pero ninguna migración 001–004 crea esa columna. Contra
SQLite/D1 real, todo `POST /api/checkout` fallaba con
`table orders has no column named payment_proof_url`. Los tests usaban un mock
de D1 que no valida esquema, por lo que la suite seguía en verde.

**Resolution:**

- Se reapuntó el checkout al alcance G1: orden siempre `pending`, solo Pago
  Móvil/Transferencia, `customer_name`, `customer_phone`, `customer_email`,
  `payment_reference` obligatoria, sin delivery, efectivo, `payment_review`,
  notas ni comprobante.
- El `INSERT` usa solo columnas existentes.
- Se agregó `src/lib/db/checkout.integration.test.ts`, que aplica las
  migraciones 001–004 en SQLite real (`node:sqlite`) y ejecuta el checkout del
  repositorio.
- Se agregaron tests de API y E2E del formulario real, incluyendo errores y
  confirmación.

**Status:** verified — `npm test` 115/115, E2E 7/7, build/typecheck/lint OK.

**Pending:** Cuando G3 agregue comprobante de pago, la columna y su migración
deben ir juntas y cubrirse con el test de integración.

---
