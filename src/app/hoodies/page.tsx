import { withSocial } from '@/lib/social';
import type { Metadata } from 'next';
import HoodieOrder from './HoodieOrder';
import catalog from '@/lib/hoodie-catalog.json';
export const metadata: Metadata = withSocial({ title: 'Chunki Chip Hoodies | Milford Pickup', description: 'Shop the black Chunki Chip logo hoodie in XS–3XL. Milford pickup in 1–7 days; we will contact you when it is ready.', alternates: { canonical: 'https://chunkichip.com/hoodies' } }, 'hoodies');
export default async function Page({ searchParams }: { searchParams: Promise<{ size?: string | string[] }> }) {
  const { size } = await searchParams;
  const initialSize = typeof size === 'string' && Object.hasOwn(catalog.prices, size) ? size : '';
  const url = 'https://chunkichip.com/hoodies';
  const schema = {
    '@context': 'https://schema.org', '@type': 'ProductGroup',
    name: 'Chunki Chip Hoodie', description: 'Black Chunki Chip logo hoodie. Milford pickup in 1–7 days; wait until we contact you that it is ready.',
    url, productGroupID: 'chunki-chip-hoodie', variesBy: ['https://schema.org/size'],
    brand: { '@type': 'Brand', name: 'Chunki Chip' }, color: 'Black',
    image: 'https://chunkichip.com/hoodie-front.webp',
    hasVariant: Object.entries(catalog.prices).map(([size, price]) => ({
      '@type': 'Product', name: `Chunki Chip Hoodie · ${size}`, sku: `chunki-chip-hoodie-${size}`, size,
      image: 'https://chunkichip.com/hoodie-front.webp',
      offers: { '@type': 'Offer', url: `${url}?size=${encodeURIComponent(size)}`, price: (price / 100).toFixed(2), priceCurrency: 'USD', itemCondition: 'https://schema.org/NewCondition' },
    })),
  };
  return <><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }}/><HoodieOrder key={initialSize} initialSize={initialSize}/></>;
}
