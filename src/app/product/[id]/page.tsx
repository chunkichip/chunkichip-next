import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import { cache } from 'react';
import { isSantaBucket, productPath } from '@/lib/catalog';
import { catalogPages, getPublicCatalog, plainDescription } from '@/lib/seo-catalog';
import ProductPage from './ProductPage';

export const dynamic = 'force-dynamic';
type Props = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };
const site = 'https://chunkichip.com';

const resolveProduct = cache(async (id: string) => {
  const products = await getPublicCatalog();
  if (!products) throw new Error('Storefront catalog temporarily unavailable.');
  const product = catalogPages(products).find(item => item.id === id || item.catalogId === id);
  if (!product) notFound();
  return { product, products };
});

function descriptionFor(product: Awaited<ReturnType<typeof resolveProduct>>['product']) {
  return plainDescription(product.description) || (product.isBox
    ? product.shippingOnly
      ? `Shop the ${product.name} from Chunki Chip. Fresh-baked cookies shipped nationwide from New Hampshire.`
      : `Choose ${product.boxSize} fresh-baked cookies for your ${product.name}. Order for pickup or curbside in Milford, NH.`
    : `Explore ${product.name}, a fresh-baked cookie from Chunki Chip in Milford, NH.`);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { product } = await resolveProduct((await params).id);
  const title = `${product.name} | Chunki Chip`;
  const description = descriptionFor(product).slice(0, 165);
  const path = productPath(product.id);
  const image = product.imageUrl || '/share/menu';
  return {
    title, description, alternates: { canonical: path },
    openGraph: { title, description, url: site + path, type: 'website', images: [{ url: image, alt: product.name }] },
    twitter: { card: 'summary_large_image', title, description, images: [image] },
  };
}

export default async function Page({ params, searchParams }: Props) {
  const { id } = await params;
  const { product, products } = await resolveProduct(id);
  const path = productPath(product.id);
  if (product.id !== id) {
    const query = new URLSearchParams();
    for (const [key, values] of Object.entries(await searchParams)) {
      for (const value of [values].flat()) if (value !== undefined) query.append(key, value);
    }
    permanentRedirect(query.size ? `${path}?${query}` : path);
  }
  const breadcrumb = {
    '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Chunki Chip', item: site + '/' },
      { '@type': 'ListItem', position: 2, name: product.shippingOnly ? 'Shipped cookie boxes' : isSantaBucket(product) ? 'Cookie boxes' : 'Cookie menu', item: site + (product.shippingOnly ? '/shop/shipping' : isSantaBucket(product) ? '/shop/cookie-boxes' : '/menu') },
      { '@type': 'ListItem', position: 3, name: product.name, item: site + path },
    ],
  };
  const productSchema = product.variationId && (product.isBox || product.shippingOnly || isSantaBucket(product)) && product.imageUrl && product.priceAmount > 0 ? {
    '@context': 'https://schema.org', '@type': 'Product', name: product.name,
    description: descriptionFor(product), image: new URL(product.imageUrl, site).href, sku: product.id,
    brand: { '@type': 'Brand', name: 'Chunki Chip' },
    offers: { '@type': 'Offer', url: site + path, price: (product.priceAmount / 100).toFixed(2), priceCurrency: 'USD',
      ...(typeof product.soldOut === 'boolean' ? { availability: `https://schema.org/${product.soldOut ? 'OutOfStock' : 'InStock'}` } : {}),
    },
  } : null;
  const schema = [breadcrumb, ...(productSchema ? [productSchema] : [])];
  return <><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }} /><ProductPage key={product.id} initialProduct={product} initialProducts={products}/></>;
}
