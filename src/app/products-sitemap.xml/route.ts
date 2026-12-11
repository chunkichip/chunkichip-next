import { productPath } from '@/lib/catalog';
import { catalogPages, getPublicCatalog } from '@/lib/seo-catalog';
import { sitemapResponse } from '@/lib/sitemap';

export async function GET() {
  const products = await getPublicCatalog();
  if (!products) {
    return new Response('Product sitemap temporarily unavailable', {
      status: 503,
      headers: { 'Retry-After': '120', 'Cache-Control': 'no-store' },
    });
  }
  return sitemapResponse([...new Set(catalogPages(products).map(product => productPath(product.id)))]);
}
