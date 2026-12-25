'use client';

import ThisWeekOnlyBadge from '@/components/ThisWeekOnlyBadge';
import CookieSpinner from '@/components/CookieSpinner';
import ManagedText from '@/components/ManagedText';
import EmailSignup from '@/components/EmailSignup';
import FlavorHero from '@/components/FlavorHero';
import { DOORDASH_URL } from '@/lib/fulfillment';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import PreparedImage from '@/components/PreparedImage';
import CatalogImage from '@/components/CatalogImage';
import { ArrowDown, ArrowUpRight } from 'lucide-react';
import { flavorPageId, getWeeklyFlavors, isPickupProduct, isSantaBucket, isChiptiniCup, isChiptiniAssortment, isInternalPackaging, isShippingOnlyProduct } from '@/lib/catalog';

type ModifierSet = { modifiers: { id: string; name: string; priceAmount: number; price: string }[] };
type Product = {
  id: string;
  name: string;
  description: string;
  imageUrl: string | null;
  variationId: string | null;
  priceAmount: number;
  price: string;
  isBox: boolean;
  boxSize: string | null;
  modifierSets?: ModifierSet[];
  soldOut?: boolean;
};

const api = (path: string) => `${process.env.NEXT_PUBLIC_API_URL || ''}${path}`;

export default function HomePage({initialProducts=[]}:{initialProducts?:Product[]}) {
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [loading, setLoading] = useState(initialProducts.length===0);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch(api('/api/products'))
      .then(async (response) => {
        if (!response.ok) throw new Error('Menu is temporarily unavailable. Please try again shortly.');
        return response.json();
      })
      .then((data: Product[]) => setProducts(Array.isArray(data) ? data : []))
      .catch((loadError: Error) => initialProducts.length || setError(loadError.message))
      .finally(() => setLoading(false));
  }, [initialProducts.length]);

  const inPersonBoxes = products
    .filter(isPickupProduct)
    .sort((a, b) => Number(b.name.match(/^\d+/)?.[0] || 0) - Number(a.name.match(/^\d+/)?.[0] || 0));
  const shippingBoxes = products.filter((product) => isShippingOnlyProduct(product) && !isInternalPackaging(product))
    .sort((a, b) => Number(b.boxSize || 0) - Number(a.boxSize || 0));
  const cookies = getWeeklyFlavors(products).map((flavor) => ({
    ...flavor,
    price: inPersonBoxes.filter(p => !isChiptiniAssortment(p)).at(-1)?.price || flavor.price || '',
  }));

  const featuredBucket = products.find(product => isSantaBucket(product) && product.variationId && !product.soldOut);

  const giftBucket = products.find(product => product.id === 'BBSPRW3G4KXSV6EBZZG2J5KX' && product.variationId && !product.soldOut);

  return (
    <main className="soft-page min-h-screen overflow-hidden text-[#171315]">
      {Date.now() < Date.parse('2026-12-29T00:00:00-05:00') && <section aria-labelledby="christmas-break-heading" className="bg-[#eb2327] px-5 py-12 text-center text-white md:px-12 md:py-16">
        <p className="text-xs font-black uppercase tracking-[.2em] text-[#ffccef]">A little holiday break</p>
        <h1 id="christmas-break-heading" className="brand-heading mx-auto mt-3 max-w-5xl text-5xl leading-tight md:text-7xl">CLOSED FOR CHRISTMAS BREAK</h1>
        <p className="mx-auto mt-5 max-w-2xl text-xl font-bold md:text-2xl">We reopen December 30 with normal business hours.</p>
        <p className="mt-3 text-sm md:text-base">Thank you for a sweet holiday season. See you soon!</p>
      </section>}
      <FlavorHero flavors={cookies} featuredSlide={featuredBucket ? {
        id: featuredBucket.id,
        name: 'Santa’s Chiptini™ Bucket',
        imageUrl: featuredBucket.imageUrl || '/santas-chiptinis-bucket.webp',
        description: '24 Chiptinis. Chocolate chip, Christmas M&M’s, and sprinkled sugar in a reusable holiday bucket.',
        href: `/product/${encodeURIComponent(featuredBucket.id)}`,
        actionLabel: 'Shop the bucket',
        eyebrow: 'FEATURED HOLIDAY FAVORITE',
        artLabel: '24 CHIPTINIS. ALL THE CHEER.',
        priceLabel: featuredBucket.price,
        kind: 'product',
      } : undefined}/>
      {Date.now() < Date.parse('2026-12-24T17:00:00-05:00') && <section className="mx-auto max-w-[1400px] px-5 pt-10 md:px-12"><Link href="/holiday-platters" className="soft-card soft-link-card grid gap-6 bg-white p-5 md:grid-cols-2 md:items-center md:gap-10 md:p-8"><img src="/holiday-platter-chiptinis-20261217.webp" width={960} height={960} alt="Holiday cookie platter tied with a red ribbon" className="aspect-square h-auto w-full object-contain" loading="lazy"/><div><p className="text-xs font-black uppercase tracking-[.2em] text-[#eb2327]">Holiday platters</p><h2 className="brand-heading mt-3 text-4xl md:text-6xl">BRING THE GOOD COOKIES.</h2><p className="mt-3 leading-7">16 full-size cookies for $65 or 60 Chiptinis for $55. Choose your flavors.</p><p className="mt-2 text-sm font-bold">Milford pickup through December 24</p><p className="mt-2 text-sm">Order before 5 PM for next-day pickup, when open.</p><span className="soft-action mt-5 inline-flex rounded-full px-6 py-3 text-sm font-black uppercase text-white">Order your platter →</span></div></Link></section>}

      {featuredBucket && <section aria-labelledby="bucket-feature-heading" className="mx-auto max-w-[1400px] px-5 pt-10 md:px-12">
        <Link href={`/product/${encodeURIComponent(featuredBucket.id)}`} className="soft-card soft-link-card grid gap-6 bg-white p-5 md:grid-cols-2 md:items-center md:gap-10 md:p-8">
          <CatalogImage src={featuredBucket.imageUrl || "/santas-chiptinis-bucket.webp"} width={960} height={960} sizes="(max-width: 767px) 90vw, 600px" alt="Santa’s Chiptini™ Bucket with 24 assorted mini cookies" loading="lazy" className="aspect-square h-auto w-full object-contain"/>
          <div>
            <p className="text-xs font-black uppercase tracking-[.2em] text-[#eb2327]">A little bucket of holiday cheer</p>
            <h2 id="bucket-feature-heading" className="brand-heading mt-3 text-4xl md:text-6xl">{featuredBucket.name}</h2>
            <p className="mt-4 text-lg font-black text-[#eb2327]">24 Chiptinis · {featuredBucket.price}</p>
            <p className="mt-3 leading-7">8 chocolate chip, 8 Christmas M&M’s, and 8 sprinkled sugar Chiptinis in a reusable candy cane bucket. Ready for gifting, sharing, or leaving out for Santa.</p>
            <p className="mt-3 text-sm font-bold">Available for regular carryout or curbside pickup.</p>
            <span className="soft-action mt-5 inline-flex min-h-12 items-center rounded-full px-6 py-3 text-sm font-black uppercase text-white">Shop the bucket →</span>
          </div>
        </Link>
      </section>}


      {giftBucket && <section aria-labelledby="gift-bucket-heading" className="mx-auto max-w-[1400px] px-5 pt-10 md:px-12">
        <Link href={`/product/${encodeURIComponent(giftBucket.id)}`} className="soft-card soft-link-card grid gap-6 bg-white p-5 md:grid-cols-2 md:items-center md:gap-10 md:p-8">
          <CatalogImage src={giftBucket.imageUrl || ''} width={960} height={960} sizes="(max-width: 767px) 90vw, 600px" alt="Chiptini™ Gift Bucket with 15 assorted mini cookies" loading="lazy" className="aspect-square h-auto w-full object-contain"/>
          <div>
            <p className="text-xs font-black uppercase tracking-[.2em] text-[#eb2327]">Little bucket. Big holiday cheer.</p>
            <h2 id="gift-bucket-heading" className="brand-heading mt-3 text-4xl md:text-6xl">Chiptini™ Gift Bucket</h2>
            <p className="mt-4 text-lg font-black text-[#eb2327]">15 assorted Chiptinis · {giftBucket.price}</p>
            <p className="mt-3 leading-7">The sweetest last-minute gift. A festive bucket filled with 15 assorted Chiptinis, perfect for stocking stuffers, teachers, coworkers, neighbors, and a little holiday thank-you.</p>
            <p className="mt-3 text-sm font-bold">Available for regular carryout or curbside pickup.</p>
            <span className="soft-action mt-5 inline-flex min-h-12 items-center rounded-full px-6 py-3 text-sm font-black uppercase text-white">Shop the gift bucket →</span>
          </div>
        </Link>
      </section>}

      <section id="menu" className="mx-auto max-w-[1400px] px-5 py-14 md:px-12 md:py-20">
        {error && <div role="alert" className="mt-8 border-2 border-[#eb2327] bg-white p-5 font-semibold">{error}<p className="mt-1 text-sm font-normal"><ManagedText id="8024259a33ae162674f8cede" fallback={"Please call the shop or try again later."} /></p></div>}
        {loading && <div className="flex flex-col items-center gap-4 py-14 text-center font-black uppercase tracking-widest"><CookieSpinner size={64}/><p><ManagedText id="5dda26ff5d79e8c670546ba2" fallback={"Loading today’s cookies…"} /></p></div>}

        {!loading && !error && <>
          <div id="single-cookies" className="scroll-mt-24">
            <div className="mb-5 flex flex-col gap-2 pb-4 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-xs font-black uppercase tracking-[.2em] text-[#eb2327]"><ManagedText id="253cea0d7154655d82eba1f0" fallback={"Fresh from the oven"} /></p><h2 className="brand-heading text-5xl md:text-7xl"><ManagedText id="92c27f51df20da216165f7fb" fallback={"WEEKLY FLAVORS"} /></h2></div><span className="text-xs font-black uppercase tracking-widest"><ManagedText id="caf7883b50661113262282ae" fallback={"Tap a flavor to order"} /></span></div>
            {cookies.length === 0 ? <p className="border-2 border-dashed border-black p-8 text-center"><ManagedText id="9108f920b83978d739b79707" fallback={"This week’s flavors are being refreshed. Check back soon."} /></p> : <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{cookies.map((product, index) => <Link href={`/product/${encodeURIComponent(flavorPageId(product.name))}`} key={product.id} className="group soft-card soft-link-card grid bg-white transition focus-visible:outline-[#eb2327]"><div className={`soft-inset flex min-h-[250px] items-center justify-center ${index % 3 === 1 ? 'bg-[#fff7fb]' : index % 3 === 2 ? 'bg-[#fff7fb]' : 'bg-[#f8fafc]'}`}>{product.imageUrl ? <CatalogImage sizes="(max-width: 639px) 90vw, (max-width: 1023px) 45vw, 25vw" src={product.imageUrl} alt={product.name} className="h-56 w-full object-contain p-5 transition duration-300 group-hover:scale-105"/> : <span className="text-7xl">🍪</span>}</div><div className="flex flex-col justify-between p-5"><div>{product.thisWeekOnly && <ThisWeekOnlyBadge />}<h4 className="brand-heading text-3xl leading-tight md:text-4xl">{product.name}</h4><p className="mt-3 text-sm leading-6 text-black/75">{product.description || 'A fresh-baked Chunki Chip favorite.'}</p></div><span className="mt-5 flex items-center justify-between border-t border-black pt-3 text-sm font-black uppercase"><span>{product.price}</span><span className="flex items-center gap-2"><ManagedText id="f66984fcab7692a68b971de6" fallback={"Order now"} /><ArrowUpRight size={17}/></span></span></div></Link>)}</div>}
            <Link href="/menu" className="mt-6 mr-5 inline-block text-sm font-bold underline underline-offset-4">View the cookie menu →</Link><a href="/flavor-archive" className="mt-6 inline-block text-sm font-bold underline underline-offset-4">Explore past flavors and vote for a comeback →</a>
          </div>

          {inPersonBoxes.length > 0 && (
            <div id="boxes" className="mt-10 scroll-mt-24">
              <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                <div><p className="text-xs font-black uppercase tracking-[.2em] text-[#eb2327]"><ManagedText id="74554fec77f3b8b9c8ddf072" fallback={"In-store pickup or curbside"} /></p><h3 className="brand-heading mt-2 text-4xl md:text-5xl"><ManagedText id="b5d5876195733b7e19ed5223" fallback={"BUILD A BOX"} /></h3></div>
                <span className="text-xs font-black uppercase tracking-widest"><ManagedText id="624e7ab4cfb853dcd9faa8c7" fallback={"Cookie boxes & Chiptinis"} /></span>
              </div>
              <div className="grid gap-5 lg:grid-cols-3">
                {inPersonBoxes.map((product) => (
                  <Link key={product.id} href={`/product/${encodeURIComponent(product.id)}`} className="group soft-card soft-link-card flex min-h-[360px] flex-col bg-white text-left transition focus-visible:outline-[#eb2327]">
                    <div className="soft-inset flex min-h-[225px] items-center justify-center p-4">
                      {isSantaBucket(product) ? <CatalogImage sizes="(max-width: 767px) 90vw, 480px" src={product.imageUrl || "/santas-chiptinis-bucket.webp"} width={960} height={960} alt="Santa’s Chiptini™ Bucket with 24 assorted mini cookies" loading="lazy" className="h-52 w-full object-contain transition duration-300 group-hover:scale-[1.03]"/> : isChiptiniCup(product) && product.imageUrl ? <CatalogImage sizes="(max-width: 767px) 90vw, 480px" src={product.imageUrl} width={960} height={960} alt={product.name} loading="lazy" className="h-52 w-full object-contain transition duration-300 group-hover:scale-[1.03]"/> : product.boxSize ? <PreparedImage width={600} height={600} sizes="(max-width: 639px) 90vw, (max-width: 1023px) 45vw, 25vw" src={`/boxes/${product.boxSize}-box.png`} alt={`Open ${product.name}`} className="h-52 w-full object-contain transition duration-300 group-hover:scale-[1.03]"/> : <span className="text-7xl">🍪</span>}
                    </div>
                    <div className="flex flex-1 flex-col justify-between p-5">
                      <div><span className="text-xs font-black uppercase tracking-[.18em] text-[#eb2327]">{isSantaBucket(product) ? '24 Chiptinis' : isChiptiniCup(product) ? '10 Chiptinis' : <>{product.boxSize} <ManagedText id="0a60ff7eb1cccc7aaeb83a7c" fallback={"cookies"} /></>}</span><h4 className="brand-heading mt-3 text-4xl">{product.name}</h4></div>
                      <span className="mt-5 flex items-center justify-between border-t border-black/10 pt-3 text-sm font-bold"><span>{product.price}</span><span className="flex items-center gap-1 uppercase">{isChiptiniAssortment(product) ? 'Order' : <ManagedText id="ec173a4485b4ef70ed930e37" fallback={"Build"} />}<ArrowUpRight size={16}/></span></span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {shippingBoxes.length > 0 && (
            <div id="shipping-boxes" className="mt-14 scroll-mt-24">
              <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                <div><p className="text-xs font-black uppercase tracking-[.2em] text-[#eb2327]"><ManagedText id="4ccde6a4147831bbb410ad27" fallback={"Nationwide shipping only"} /></p><h3 className="brand-heading mt-2 text-4xl md:text-5xl"><ManagedText id="10e93d28138192bb0d1e62ff" fallback={"SHIP A BOX"} /></h3></div>
                <span className="text-xs font-black uppercase tracking-widest"><ManagedText id="98ffde69a7bf4bd617bf1637" fallback={"Packed for the trip"} /></span>
              </div>
              <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
                <figure className="soft-card overflow-hidden bg-white">
                  <PreparedImage
                    src="/open-shipping-box.webp"
                    alt="A customer holding an open pink Chunki Chip shipping box filled with individually wrapped cookies"
                    width={1536}
                    height={861}
                    sizes="(max-width: 1023px) 100vw, (max-width: 1400px) 42vw, 540px"
                    className="h-auto w-full"
                  />
                  <figcaption className="px-5 py-4 text-sm font-bold">A look inside your shipping box</figcaption>
                </figure>
                <div className="grid gap-4 sm:grid-cols-2">
                {shippingBoxes.map((product, index) => {
                  const hasBuilder = product.isBox && Boolean(product.modifierSets?.some((set) => set.modifiers.length));
                  return (
                    <Link key={product.id} href={`/product/${encodeURIComponent(product.id)}`} className="group soft-card soft-link-card grid grid-cols-[38%_1fr] bg-white transition">
                      <div className={`soft-inset flex min-h-[175px] items-center justify-center ${index % 3 === 1 ? 'bg-[#fff7fb]' : index % 3 === 2 ? 'bg-[#fff7fb]' : 'bg-[#f8fafc]'}`}>
                        {product.imageUrl ? <CatalogImage sizes="(max-width: 639px) 90vw, (max-width: 1023px) 45vw, 25vw" src={product.imageUrl} alt={product.name} className="h-36 w-full object-contain p-2"/> : <span className="text-6xl">🍪</span>}
                      </div>
                      <div className="flex min-w-0 flex-col justify-between p-4">
                        <div><span className="text-[10px] font-black uppercase tracking-[.15em] text-[#eb2327]"><ManagedText id="29a24597a2f7573af0e50fdf" fallback={"Shipping only"} /></span><h4 className="brand-heading mt-2 text-2xl leading-tight">{product.name}</h4><p className="mt-2 line-clamp-3 text-xs leading-relaxed text-black/70">{product.description}</p></div>
                        <span className="mt-4 flex items-center justify-between border-t border-black pt-3 text-sm font-bold"><span>{product.price}</span><span className="flex items-center gap-1 uppercase">{hasBuilder ? 'Build' : 'View'} <ArrowUpRight size={16}/></span></span>
                      </div>
                    </Link>
                  );
                })}
                </div>
              </div>
            </div>
          )}
        </>}

        <div className="mt-14 grid gap-4 md:grid-cols-3">
          <a href={DOORDASH_URL} target="_blank" rel="noopener noreferrer" className="soft-card soft-link-card bg-white p-6 text-[#171315]"><span className="text-xs font-black uppercase tracking-widest"><ManagedText id="cb836b4142385ea2a4e9b37f" fallback={"Local delivery"} /></span><h3 className="brand-heading mt-4 text-4xl"><ManagedText id="38988d673f3eb19aae2bf64c" fallback={"DOORDASH"} /></h3><span className="mt-4 inline-block text-sm font-bold underline underline-offset-4"><ManagedText id="dc7fd8a7fa95bc28664ecfcd" fallback={"Deliver with DoorDash ↗"} /></span></a>
          <a href="#shipping-boxes" className="soft-card soft-link-card bg-white p-6"><span className="text-xs font-black uppercase tracking-widest"><ManagedText id="50748828737ef84ee2d13eda" fallback={"Send Chunki nationwide"} /></span><h3 className="brand-heading mt-4 text-4xl"><ManagedText id="911ab123f14b11910c02bb4c" fallback={"SHIPPING BOXES"} /></h3><span className="mt-4 inline-block text-sm font-bold underline underline-offset-4"><ManagedText id="af47eec9789f205077fb8c8c" fallback={"Choose a box ↗"} /></span></a>
          <a href="#locations" className="soft-card soft-link-card bg-white p-6"><span className="text-xs font-black uppercase tracking-widest"><ManagedText id="c1be65c52ec0d8243d9be214" fallback={"Find a cookie"} /></span><h3 className="brand-heading mt-4 text-4xl"><ManagedText id="4f800e08a7920bb64f820b8c" fallback={"COME BY"} /></h3><span className="mt-4 inline-block text-sm font-bold underline underline-offset-4"><ManagedText id="a20b47ec085868092ff866a1" fallback={"Hours & locations ↗"} /></span></a>
        </div>
      </section>

      <section className="mx-auto max-w-[1400px] px-5 py-10 md:px-12"><Link href="/hoodies" className="soft-card soft-link-card grid gap-6 bg-white p-6 md:grid-cols-2 md:items-center md:p-10"><img src="/hoodie-front.webp" alt="Black Chunki Chip logo hoodie" width={1000} height={1000} loading="lazy" className="mx-auto aspect-square w-full max-w-md object-contain"/><div><p className="text-sm font-black uppercase tracking-[.2em] text-[#eb2327]">Chunki Chip merch</p><h2 className="brand-heading mt-3 text-5xl md:text-6xl">WEAR YOUR GOOD TASTE.</h2><p className="mt-5 text-lg">The Chunki Chip hoodie. XS–3XL.</p><p className="mt-2 font-bold">XS–XL $39.99 · 2XL–3XL $49.99</p><p className="mt-3 leading-7">Milford pickup in 1–7 days. Wait until we contact you that it’s ready.</p><span className="soft-action mt-6 inline-flex min-h-12 items-center rounded-full px-7 font-bold text-white">Shop hoodies →</span></div></Link></section>

      <section id="locations" className="px-5 py-12 md:px-12"><div className="soft-hero mx-auto grid max-w-[1400px] gap-8 bg-white p-7 text-[#171315] md:grid-cols-2 md:p-10"><div><p className="text-xs font-black uppercase tracking-[.22em] text-[#eb2327]"><ManagedText id="35414ee8b9b4e84f018a5471" fallback={"Find us"} /></p><h2 className="brand-heading mt-3 text-5xl md:text-6xl"><ManagedText id="b0c63753920c290b10df9331" fallback={"MILFORD, NEW HAMPSHIRE"} /></h2><p className="mt-4 max-w-lg text-sm leading-6 text-black/65"><ManagedText id="36184cf30651869f99fc68ec" fallback={"Fresh baked in Milford. Find current hours and directions on Google, or order local delivery through DoorDash."} /></p><address className="mt-4 text-sm not-italic leading-7">Chunki Chip Cookies<br/>183 Elm St, Unit 8<br/>Milford, NH 03055<br/><a href="tel:+16035548571" className="font-bold underline">(603) 554-8571</a></address><a className="mt-5 inline-block text-sm font-bold underline underline-offset-4" href="https://www.google.com/maps/search/?api=1&query=Chunki+Chip+Cookies%2C+183+Elm+St+Unit+8%2C+Milford+NH+03055&query_place_id=ChIJqYTlQgXL44kRrKF__H_Au4E"><ManagedText id="f2a8b5067b750fae442765bf" fallback={"Directions ↗"} /></a></div><div className="border-t border-black/10 pt-5 md:border-l md:border-t-0 md:pl-8 md:pt-0"><p className="text-xs font-black uppercase tracking-[.22em] text-[#eb2327]"><ManagedText id="1469b3ac2e21a9c78c8a2ba5" fallback={"Next stop"} /></p><h3 className="brand-heading mt-3 text-4xl"><ManagedText id="75cbd2d2857c69522cc18f88" fallback={"SOMERSET PLAZA"} /><br/><ManagedText id="e581cc838b24674f6e372b97" fallback={"NASHUA"} /></h3><p className="mt-4 text-sm text-black/65"><ManagedText id="e5f1e81ef0858c7e60f4f71c" fallback={"Coming soon. The second cookie counter is on the way."} /></p></div></div></section>
      <section id="rewards" className="mx-auto max-w-[1400px] scroll-mt-24 px-5 py-12 md:px-12"><h2 className="brand-heading text-5xl"><ManagedText id="rewards-heading" fallback="REWARDS" /></h2><p className="mt-4 text-sm leading-7"><ManagedText id="rewards-description" fallback="Join Chunki Chip Rewards, check your points, and explore your next reward." /></p><a href="/rewards" className="soft-action mt-6 inline-flex min-h-12 items-center justify-center px-6 py-3 font-bold text-white">Join or check rewards</a></section>
      <EmailSignup />
    </main>
  );
}
