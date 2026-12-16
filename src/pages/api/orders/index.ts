import { env } from 'cloudflare:workers';
import { D1OrderRepository } from '../../../lib/db/d1';

function json(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

export async function GET({ url }: { url: URL }) {
  const email = url.searchParams.get('email');
  if (!email) {
    return json({ status: 'error', message: 'email query param is required' }, 400);
  }

  try {
    const repo = new D1OrderRepository(env.DB);
    const orders = await repo.listByEmail(email);
    return json({ orders }, 200);
  } catch (error) {
    console.error('Failed to list orders', error);
    return json({ status: 'error', message: 'Failed to fetch orders' }, 500);
  }
}
