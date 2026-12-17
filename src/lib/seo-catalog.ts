import 'server-only';
import { cache } from 'react';
import { flavorPageId, getWeeklyFlavors, isInPersonCookieBox, isInternalPackaging, isShippingOnlyProduct, isChiptiniAssortment } from './catalog';

export type SeoProduct = {
  id: string; name: string; description: string; imageUrl: string | null; variationId: string | null;
  priceAmount: number; price: string; isBox: boolean; boxSize: string | null; shippingOnly?: boolean; thisWeekOnly?: boolean; soldOut?: boolean;
  modifierSets?: { id: string; name: string; minSelected: number; maxSelected: number; modifiers: { id: string; name: string; description?: string; imageUrl?: string | null; priceAmount: number; price: string; soldOut?: boolean; thisWeekOnly?: boolean }[] }[];
};

export const getPublicCatalog = cache(async (): Promise<SeoProduct[] | null> => {
  const origin = process.env.SEO_CATALOG_ORIGIN || (process.env.PORT
    ? `http://127.0.0.1:${process.env.PORT}`
    : process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:3001');
  try {
    const response = await fetch(new URL('/api/products', origin), {
      next: { revalidate: 120 },
      signal: AbortSignal.timeout(6000),
    });
    if (!response.ok) return null;
    const data = await response.json();
    if (!Array.isArray(data) || !data.some(p => p && typeof p.name === 'string' && isInPersonCookieBox(p))) return null;
    return data.filter(p => p && typeof p.id === 'string' && typeof p.name === 'string' && !isInternalPackaging(p) && !/catering/i.test(p.name))
      .map(p => ({ ...p, shippingOnly: isShippingOnlyProduct(p) }));
  } catch {
    return null;
  }
});

export function isPublicBox(product: SeoProduct) {
  return Boolean(product.variationId && product.boxSize && (isInPersonCookieBox(product) || product.shippingOnly));
}

export function catalogPages(products: SeoProduct[]) {
  const flavors = getWeeklyFlavors(products, true).map(flavor => ({
    ...flavor,
    id: flavorPageId(flavor.name),
    catalogId: flavor.id,
    description: flavor.description || '',
    imageUrl: flavor.imageUrl || null,
    variationId: null,
    priceAmount: flavor.priceAmount || 0,
    price: flavor.price || '',
    isBox: false,
    boxSize: null,
    shippingOnly: false,
    modifierSets: [],
  }));
  return [...products.filter(product => isPublicBox(product) || (isChiptiniAssortment(product) && product.variationId)).map(product => ({ ...product, catalogId: product.id })), ...flavors];
}

export function plainDescription(value: string) {
  return value.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/\s+/g, ' ').trim();
}
