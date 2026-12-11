import { sitemapResponse } from '@/lib/sitemap';

export function GET() {
  return sitemapResponse([
    '/', '/menu', '/order', '/shop/cookie-boxes', '/shop/shipping', '/locations/milford', '/locations/nashua',
    '/rewards', '/gift-cards', '/hoodies', '/flavor-archive', '/holiday-platters', '/catering',
    '/careers', '/press', '/reviews', '/contact', '/faq', '/allergy-notice', '/intellectual-property',
    '/privacy', '/terms', '/shipping', '/refunds',
  ]);
}
