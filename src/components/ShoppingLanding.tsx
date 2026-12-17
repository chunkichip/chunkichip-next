import CatalogImage from '@/components/CatalogImage';
import Link from 'next/link';
import { flavorPageId, getWeeklyFlavors, isPickupProduct, isSantaBucket, isChiptiniCup, productPath } from '@/lib/catalog';
import { getPublicCatalog, isPublicBox, plainDescription } from '@/lib/seo-catalog';

const pages = {
  menu: {
    heading: 'Cookie menu',
    intro: 'See this week’s fresh-baked cookies at Chunki Chip in Milford, NH. Our menu combines signature favorites with flavors that rotate weekly.',
    links: [['Build a pickup box', '/shop/cookie-boxes'], ['Order pickup or delivery', '/order'], ['Browse past flavors', '/flavor-archive']],
  },
  pickup: {
    heading: 'Build a cookie box',
    intro: 'Build a 1, 2, 4, 6 or 12-cookie box, or pick up Santa’s Chiptini™ Bucket with 24 assorted mini cookies. Available for pickup or curbside in Milford, NH.',
    links: [['Start an order', '/order'], ['See this week’s flavors', '/menu'], ['Milford hours and directions', '/locations/milford']],
  },
  shipping: {
    heading: 'Cookie boxes shipped nationwide',
    intro: 'Send fresh-baked Chunki Chip cookies from New Hampshire. Choose a curated assortment or build your own shipping box. Shipping rates appear at checkout.',
    links: [['Read the shipping policy', '/shipping'], ['Shop digital gift cards', '/gift-cards'], ['See the Milford cookie menu', '/menu']],
  },
};

export default async function ShoppingLanding({ kind }: { kind: keyof typeof pages }) {
  const { heading, intro, links } = pages[kind];
  const catalog = await getPublicCatalog();
  const products = kind === 'menu'
    ? getWeeklyFlavors(catalog || []).map(flavor => ({ ...flavor, id: flavorPageId(flavor.name) }))
    : (catalog || []).filter(product => kind === 'shipping' ? isPublicBox(product) && product.shippingOnly : isPickupProduct(product) && Boolean(product.variationId))
      .sort((a, b) => Number(a.boxSize) - Number(b.boxSize));

  return <main className="soft-page min-h-screen px-5 py-12 text-[#171315] md:px-12 md:py-16">
    <div className="mx-auto max-w-6xl">
      <h1 className="brand-heading text-5xl leading-none md:text-7xl">{heading}</h1>
      <p className="mt-5 max-w-2xl leading-8">{intro}</p>
      <nav aria-label={heading + ' links'} className="mt-6 flex flex-wrap gap-5 text-sm font-bold">
        {links.map(([name, href]) => <Link key={href} href={href} className="underline underline-offset-4">{name}</Link>)}
      </nav>
      {products.length ? <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {products.map(product => <li className="soft-card bg-white" key={product.id}>
          <Link prefetch={false} className="block h-full p-6" href={productPath(product.id)}>
            {isChiptiniCup(product) && product.imageUrl && <CatalogImage sizes="(max-width: 767px) 90vw, 480px" src={product.imageUrl} alt={product.name} width={960} height={960} loading="lazy" className="mb-5 aspect-square w-full object-contain"/>}
            {isSantaBucket(product) && <CatalogImage sizes="(max-width: 767px) 90vw, 480px" src={product.imageUrl || "/santas-chiptinis-bucket.webp"} alt="Santa’s Chiptini™ Bucket with 24 assorted mini cookies" width={960} height={960} loading="lazy" className="mb-5 aspect-square w-full object-contain"/>}
            <h2 className="brand-heading text-3xl">{product.name}</h2>
            {product.description && <p className="mt-3 text-sm leading-6">{plainDescription(product.description)}</p>}
            {kind !== 'menu' && product.price && <p className="mt-3 font-bold">{product.price}</p>}
          </Link>
        </li>)}
      </ul> : <p className="mt-10">The live selection is being refreshed. Try again shortly or call <a className="underline" href="tel:+16035548571">(603) 554-8571</a>.</p>}
    </div>
  </main>;
}
