import { sitemapResponse } from '@/lib/sitemap';

export function GET() {
  return sitemapResponse(['/pages-sitemap.xml', '/products-sitemap.xml'], true);
}
