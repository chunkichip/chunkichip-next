import { NextRequest } from 'next/server';
import { productPath } from '@/lib/catalog';
import { catalogPages, getPublicCatalog } from '@/lib/seo-catalog';

export async function GET(request: NextRequest, { params }: { params: Promise<{ legacyId: string }> }) {
  const { legacyId } = await params;
  if (!/^[A-Z2-7]{24}$/.test(legacyId)) return new Response('Product not found', { status: 404 });
  const products = await getPublicCatalog();
  if (!products) return new Response('Catalog temporarily unavailable', {
    status: 503, headers: { 'Retry-After': '120', 'Cache-Control': 'no-store' },
  });
  const product = catalogPages(products).find(item => item.catalogId === legacyId);
  if (!product) return new Response('Product not found', { status: 404 });
  return new Response(null, {
    status: 308, headers: { Location: productPath(product.id) + request.nextUrl.search },
  });
}
