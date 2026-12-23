import { env } from 'cloudflare:workers';
import { D1ProductRepository } from '../../../lib/db/d1';
import { jsonResponse, requireProductWriteAuth } from '../../../lib/auth';

export async function GET({ params }: { params: { id: string } }) {
  try {
    const id = Number(params.id);
    if (Number.isNaN(id)) {
      return jsonResponse({ status: 'error', message: 'Invalid product id' }, 400);
    }

    const repo = new D1ProductRepository(env.DB);
    const product = await repo.getById(id);

    if (!product) {
      return jsonResponse({ status: 'error', message: 'Product not found' }, 404);
    }

    return jsonResponse({ product }, 200);
  } catch (error) {
    return jsonResponse({ status: 'error', message: 'Failed to fetch product' }, 500);
  }
}

export async function PUT({ params, request }: { params: { id: string }; request: Request }) {
  // Auth check for product update
  const authError = requireProductWriteAuth(request);
  if (authError) return authError;

  try {
    const id = Number(params.id);
    if (Number.isNaN(id)) {
      return jsonResponse({ status: 'error', message: 'Invalid product id' }, 400);
    }

    const body = (await request.json()) as {
      name?: string;
      description?: string | null;
      price?: number;
      stock?: number;
      image_url?: string | null;
      image_r2_key?: string | null;
      category?: string | null;
      is_active?: number;
    };

    const repo = new D1ProductRepository(env.DB);
    const product = await repo.update(id, {
      name: body.name,
      description: body.description,
      price: body.price,
      stock: body.stock,
      image_url: body.image_url,
      image_r2_key: body.image_r2_key,
      category: body.category,
      is_active: body.is_active,
    });

    if (!product) {
      return jsonResponse({ status: 'error', message: 'Product not found' }, 404);
    }

    return jsonResponse({ status: 'ok', product }, 200);
  } catch (error) {
    return jsonResponse({ status: 'error', message: 'Failed to update product' }, 500);
  }
}

export async function DELETE({ params, request }: { params: { id: string }; request: Request }) {
  // Auth check for product deletion
  const authError = requireProductWriteAuth(request);
  if (authError) return authError;

  try {
    const id = Number(params.id);
    if (Number.isNaN(id)) {
      return jsonResponse({ status: 'error', message: 'Invalid product id' }, 400);
    }

    const repo = new D1ProductRepository(env.DB);
    const product = await repo.delete(id);

    if (!product) {
      return jsonResponse({ status: 'error', message: 'Product not found' }, 404);
    }

    return jsonResponse({ status: 'ok', message: 'Product deactivated' }, 200);
  } catch (error) {
    return jsonResponse({ status: 'error', message: 'Failed to delete product' }, 500);
  }
}
