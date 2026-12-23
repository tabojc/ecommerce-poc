import { describe, it, expect, beforeEach, vi } from 'vitest';
import { createDbMock, type QueryResult } from '../../test/d1-mock';
import { env } from '../../test/cloudflare-workers';

import { GET as listProducts, POST as createProduct } from '../../pages/api/products/index';
import {
  GET as getProduct,
  PUT as updateProduct,
  DELETE as deleteProduct,
} from '../../pages/api/products/[id]';

function useDb(handler?: (sql: string, params: unknown[]) => QueryResult) {
  const mock = createDbMock(handler);
  env.DB = mock.db;
  return mock;
}

function makeRequest(
  overrides: { method?: string; body?: unknown; headers?: Record<string, string> } = {}
) {
  return new Request('http://localhost/api/products', {
    method: overrides.method || 'GET',
    body: overrides.body ? JSON.stringify(overrides.body) : undefined,
    headers: {
      'Content-Type': 'application/json',
      ...overrides.headers,
    },
  });
}

const productRow = {
  id: 1,
  name: 'Remera',
  description: null,
  price: 1000,
  stock: 5,
  image_url: null,
  image_r2_key: null,
  category: 'clothing',
  is_active: 1,
  created_at: '2026-12-01 00:00:00',
  updated_at: '2026-12-01 00:00:00',
};

describe('GET /api/products', () => {
  beforeEach(() => {
    useDb();
  });

  it('returns 200 with the product list', async () => {
    useDb(() => ({ results: [productRow] }));

    const res = await listProducts();

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ products: [productRow] });
  });
});

describe('GET /api/products/:id', () => {
  beforeEach(() => {
    useDb();
  });

  it('returns 400 for a non-numeric id', async () => {
    const res = await getProduct({ params: { id: 'abc' } });

    expect(res.status).toBe(400);
  });

  it('returns 404 when the product does not exist', async () => {
    useDb(() => ({ first: undefined }));

    const res = await getProduct({ params: { id: '999' } });

    expect(res.status).toBe(404);
  });

  it('returns 200 with the product when it exists', async () => {
    const { calls } = useDb(() => ({ first: productRow }));

    const res = await getProduct({ params: { id: '1' } });

    expect(calls[0].params).toEqual([1]);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ product: productRow });
  });
});

describe('PUT /api/products/:id', () => {
  beforeEach(() => {
    useDb();
  });

  it('returns 401 without Authorization header', async () => {
    const res = await updateProduct({
      params: { id: '1' },
      request: makeRequest({ method: 'PUT', body: { name: 'X' } }),
    });

    expect(res.status).toBe(401);
  });

  it('returns 400 for a non-numeric id', async () => {
    const res = await updateProduct({
      params: { id: 'abc' },
      request: makeRequest({
        method: 'PUT',
        body: { name: 'X' },
        headers: { Authorization: 'Bearer test-secret' },
      }),
    });

    expect(res.status).toBe(400);
  });

  it('returns 404 when the product does not exist', async () => {
    useDb(() => ({ first: undefined }));

    const res = await updateProduct({
      params: { id: '999' },
      request: makeRequest({
        method: 'PUT',
        body: { name: 'X' },
        headers: { Authorization: 'Bearer test-secret' },
      }),
    });

    expect(res.status).toBe(404);
  });

  it('updates only provided fields and returns the fresh row', async () => {
    const updated = { ...productRow, name: 'Remera nueva' };
    const selects = [productRow, updated];
    const { calls } = useDb((sql) => (sql.includes('UPDATE') ? {} : { first: selects.shift() }));

    const res = await updateProduct({
      params: { id: '1' },
      request: makeRequest({
        method: 'PUT',
        body: { name: 'Remera nueva' },
        headers: { Authorization: 'Bearer test-secret' },
      }),
    });

    const update = calls.find((c) => c.sql.includes('UPDATE products'));
    expect(update?.params).toEqual([
      'Remera nueva',
      productRow.description,
      productRow.price,
      productRow.stock,
      productRow.image_url,
      productRow.image_r2_key,
      productRow.category,
      productRow.is_active,
      1,
    ]);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: 'ok', product: updated });
  });
});

describe('DELETE /api/products/:id', () => {
  beforeEach(() => {
    useDb();
  });

  it('returns 401 without Authorization header', async () => {
    const res = await deleteProduct({
      params: { id: '1' },
      request: makeRequest({ method: 'DELETE' }),
    });

    expect(res.status).toBe(401);
  });

  it('returns 404 when the product does not exist', async () => {
    useDb(() => ({ first: undefined }));

    const res = await deleteProduct({
      params: { id: '999' },
      request: makeRequest({ method: 'DELETE', headers: { Authorization: 'Bearer test-secret' } }),
    });

    expect(res.status).toBe(404);
  });

  it('soft deletes the product (is_active = 0) and returns 200', async () => {
    const { calls } = useDb(() => ({ first: productRow }));

    const res = await deleteProduct({
      params: { id: '1' },
      request: makeRequest({ method: 'DELETE', headers: { Authorization: 'Bearer test-secret' } }),
    });

    const update = calls.find((c) => c.sql.includes('UPDATE products'));
    expect(update?.sql).toContain('is_active = 0');
    expect(update?.params).toEqual([1]);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: 'ok', message: 'Product deactivated' });
  });
});

describe('POST /api/products', () => {
  beforeEach(() => {
    useDb();
  });

  it('returns 401 without Authorization header', async () => {
    const res = await createProduct(
      makeRequest({ method: 'POST', body: { name: 'Remera', price: 1000 } })
    );

    expect(res.status).toBe(401);
  });

  it('returns 400 when name or price is missing', async () => {
    const res = await createProduct(
      makeRequest({
        method: 'POST',
        body: { name: 'Remera' },
        headers: { Authorization: 'Bearer test-secret' },
      })
    );

    expect(res.status).toBe(400);
  });

  it('returns 201 and inserts the product', async () => {
    const { calls } = useDb(() => ({ first: productRow }));

    const res = await createProduct(
      makeRequest({
        method: 'POST',
        body: { name: 'Remera', price: 1000, stock: 5, category: 'clothing' },
        headers: { Authorization: 'Bearer test-secret' },
      })
    );

    expect(calls[0].sql).toContain('INSERT INTO products');
    expect(calls[0].params).toEqual(['Remera', null, 1000, 5, null, null, 'clothing']);
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({ status: 'ok', product: productRow });
  });
});
