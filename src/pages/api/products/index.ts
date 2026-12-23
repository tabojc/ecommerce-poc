import { env } from 'cloudflare:workers';
import { D1ProductRepository } from '../../../lib/db/d1';
import { jsonResponse, requireProductWriteAuth } from '../../../lib/auth';

export async function GET() {
  try {
    const repo = new D1ProductRepository(env.DB);
    const products = await repo.getAll();

    return jsonResponse({ products }, 200);
  } catch (error) {
    return jsonResponse({ status: 'error', message: 'Failed to fetch products' }, 500);
  }
}

export async function POST(request: Request) {
  // Auth check for product creation
  const authError = requireProductWriteAuth(request);
  if (authError) return authError;

  try {
    const body = (await request.json()) as {
      name: string;
      description?: string;
      price: number;
      stock?: number;
      image_url?: string;
      image_r2_key?: string;
      category?: string;
    };

    const { name, description, price, stock, image_url, image_r2_key, category } = body;

    if (!name || price === undefined) {
      return jsonResponse({ status: 'error', message: 'name and price are required' }, 400);
    }

    const repo = new D1ProductRepository(env.DB);
    const product = await repo.create({
      name,
      description: description ?? null,
      price,
      stock: stock ?? 0,
      image_url: image_url ?? null,
      image_r2_key: image_r2_key ?? null,
      category: category ?? null,
    });

    return jsonResponse({ status: 'ok', product }, 201);
  } catch (error) {
    return jsonResponse({ status: 'error', message: 'Failed to create product' }, 500);
  }
}
