# Repository Pattern for E-commerce PoC

## Why we use repositories without an ORM

In this PoC, **we do not use an ORM** (Drizzle, Prisma, etc.) and, instead, **implement the repository pattern**.

### Key benefits

1. **Data source abstraction**: Our business logic only depends on interfaces, not on Cloudflare D1.
2. **Testability**: We can inject mocks in unit tests.
3. **Easy backend swap**: If the client requests a migration to PostgreSQL, we only change the implementation.
4. **Full SQL control**: We use prepared statements from SQLite/D1 without an extra layer.

---

## Current structure

```
src/lib/db/
├── interfaces.ts   → Contracts (ProductRepository, OrderRepository)
└── d1.ts           → Implementations with D1
```

### interfaces.ts (Contracts)

```typescript
export interface ProductRepository {
  getAll(): Promise<Product[]>;
  getById(id: number): Promise<Product | null>;
  getByCategory(category: string): Promise<Product[]>;
}

export interface OrderRepository {
  create(data: {...}): Promise<Order>;
  getItemsByOrderId(orderId: number): Promise<OrderItem[]>;
}
```

### d1.ts (Cloudflare D1 implementations)

```typescript
export class D1ProductRepository implements ProductRepository {
  constructor(private db: D1Database) {}
  // ... methods using this.db.prepare(...).bind(...)
}

export class D1OrderRepository implements OrderRepository {
  constructor(private db: D1Database) {}
  // ... methods using this.db.prepare(...).bind(...)
}
```

---

## How injection works

In API endpoints, we use a helper to obtain repositories from the Cloudflare environment:

```typescript
import { env } from 'cloudflare:workers';
import { D1ProductRepository, D1OrderRepository } from '@/lib/db/d1';

const productRepo = new D1ProductRepository(env.DB);
const orderRepo = new D1OrderRepository(env.DB);
```

This keeps the code clean and allows testing with mocks.

---

## Rules to maintain this pattern

1. **Never** import `D1Database` in components or pages directly.
2. **Always** use interfaces to access data.
3. If a complex query is needed, implement it inside the corresponding repository.
4. If the backend changes, only the implementation is changed.

---

## Low-acopling rule (medium term)

The repository pattern exists, but in the implementation there is a slight dependency on Cloudflare:

- The classes `D1ProductRepository` / `D1OrderRepository` receive `D1Database` in the constructor (concrete type).
- Endpoints import `env` from `cloudflare:workers` and pass `env.DB` to the repository.

To achieve **lower acopling**, a generic data source interface is defined, so that:

1. **Domain interfaces** (`ProductRepository`, `OrderRepository`) are already defined — only the implementations need to depend on a data source interface, not on `D1Database`.
2. **A `Db` interface** is defined with the minimal methods used by the implementations (`prepare/bind`, `batch`, etc.).
3. **Cloudflare implementations** (`D1ProductRepository`, `D1OrderRepository`) implement `Db` (and thereby the repository interface) using their own D1 adaptation.
4. **Endpoints** instantiate the repository without importing `cloudflare:workers`; they use a factory that returns the repo according to the environment.

Concrete steps:

- [ ] Add `interface Db { ... }` to `src/lib/db/interfaces.ts`.
- [ ] Modify `src/lib/db/d1.ts` so repositories take `Db` in the constructor, not `D1Database`.
- [ ] Create an adapter in `src/lib/db/index.ts` that returns a repo according to an environment flag (D1 today, future PostgreSQL/MySQL).

**Benefits**: the backend can change without touching business logic; tests continue injecting mocks via the interface. **Current cost**: not yet done; the code is ready for the change when the project requires migration.