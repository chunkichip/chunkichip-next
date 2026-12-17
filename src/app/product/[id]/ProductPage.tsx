'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import PreparedImage from '@/components/PreparedImage';
import CatalogImage from '@/components/CatalogImage';
import { ArrowLeft, ArrowRight, Minus, Plus } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { useCartStore } from '@/store/cart';
import { useCartUI } from '@/components/CartUIContext';
import { flavorPageId, getWeeklyFlavors, isInPersonCookieBox, isSantaBucket, isChiptiniAssortment, isShippingOnlyProduct } from '@/lib/catalog';
import ThisWeekOnlyBadge from '@/components/ThisWeekOnlyBadge';
import CookieSpinner from '@/components/CookieSpinner';
import ShippingCheckout from '@/components/ShippingCheckout';
import { DOORDASH_URL } from '@/lib/fulfillment';

type Modifier = {
  id: string;
  name: string;
  description?: string;
  imageUrl?: string | null;
  priceAmount: number;
  price: string;
  soldOut?: boolean;
};

type ModifierSet = {
  id: string;
  name: string;
  minSelected: number;
  maxSelected: number;
  modifiers: Modifier[];
};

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
  shippingOnly?: boolean;
  thisWeekOnly?: boolean;
  soldOut?: boolean;
  modifierSets?: ModifierSet[];
};

type StoreLocation = { id: string; name: string; address: string };
type OrderMethod = 'pickup' | 'curbside' | 'shipping';
type OrderStep = 'fulfillment' | 'location' | 'method' | 'size';

type Props = { initialProduct: Product; initialProducts: Product[] };
type Slot = { left: string; top: string };

const slotsBySize: Record<string, Slot[]> = {
  '1': [{ left: '51.85%', top: '57.25%' }],
  '2': [
    { left: '40.9%', top: '54.25%' },
    { left: '59.55%', top: '54.25%' },
  ],
  '4': [
    { left: '22%', top: '62%' },
    { left: '41%', top: '62%' },
    { left: '60%', top: '62%' },
    { left: '78%', top: '62%' },
  ],
  '6': [
    { left: '27%', top: '53%' },
    { left: '50%', top: '53%' },
    { left: '73%', top: '53%' },
    { left: '27%', top: '72%' },
    { left: '50%', top: '72%' },
    { left: '73%', top: '72%' },
  ],
  '12': [
    { left: '21.85%', top: '48.45%' },
    { left: '40.65%', top: '48.45%' },
    { left: '59.4%', top: '48.45%' },
    { left: '78.15%', top: '48.45%' },
    { left: '21.85%', top: '63.2%' },
    { left: '40.65%', top: '63.2%' },
    { left: '59.4%', top: '63.2%' },
    { left: '78.15%', top: '63.2%' },
    { left: '21.85%', top: '77.98%' },
    { left: '40.65%', top: '77.98%' },
    { left: '59.4%', top: '77.98%' },
    { left: '78.15%', top: '77.98%' },
  ],
};

const boxArtSizes = new Set(['1', '2', '4', '6', '12']);
const api = (path: string) => `${process.env.NEXT_PUBLIC_API_URL || ''}${path}`;
const normalize = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, '');

function formatPrice(amount: number) {
  return `$${(amount / 100).toFixed(2)}`;
}

function BoxPreview({ product, selectedModifiers, maxCookies, slots, cookieImage }: {
  product: Product; selectedModifiers: Modifier[]; maxCookies: number; slots: Slot[]; cookieImage: (option: Modifier) => string | null;
}) {
    if (!product) return null;
    const hasBrandedArt = boxArtSizes.has(product.boxSize || '');
    const cookieSize = product.boxSize === '1' ? '17%' : product.boxSize === '2' ? '14%' : product.boxSize === '12' ? '14%' : product.boxSize === '6' ? '16%' : product.boxSize === '4' ? '15%' : '17%';

    return (
      <div className="relative mx-auto aspect-square w-[68vw] max-w-full lg:w-full lg:max-w-[620px]">
        {hasBrandedArt ? (
          <PreparedImage width={1240} height={1240} sizes="(max-width: 1023px) 68vw, 620px" loading="eager"
            src={`/boxes/${product.boxSize}-box.png`}
            alt="Open Chunki Chip box"
            className="block h-full w-full object-contain drop-shadow-2xl"
          />
        ) : (
          <div className="absolute inset-0 overflow-hidden rounded-[2rem] border-[10px] border-[#d9161d] bg-gradient-to-br from-[#ff3438] to-[#c90d16] shadow-2xl">
            <div className="absolute inset-x-[6%] top-[12%] flex h-[24%] items-center justify-center border-b-[6px] border-[#b80c14] bg-[#ed1e24] text-center text-white">
              <span className="brand-heading text-[clamp(2.5rem,7vw,5.5rem)] leading-[.8]">OH, THAT’S<br/>CHUNKI™</span>
            </div>
            <div className={`absolute inset-x-[8%] bottom-[8%] top-[42%] grid items-center justify-items-center gap-2 rounded-xl border-4 border-[#b80c14] bg-[#ee2026] p-3 ${maxCookies <= 1 ? 'grid-cols-1' : 'grid-cols-2'}`} />
          </div>
        )}

        {slots.slice(0, maxCookies).map((slot, index) => {
          const option = selectedModifiers[index];
          const imageUrl = option ? cookieImage(option) : null;
          // Stable flavor/occurrence keys also preserve cookies when their slots shift.
          return (
            <div
              key={option ? `${option.id}-${selectedModifiers.slice(0, index).filter(selected => selected.id === option.id).length}` : `empty-${index}`}
              className="absolute flex -translate-x-1/2 -translate-y-1/2 items-center justify-center"
              style={{ left: slot.left, top: slot.top, width: cookieSize, aspectRatio: '1' }}
            >
              {imageUrl ? (
                <CatalogImage sizes="96px" src={imageUrl} alt={option?.name || ''} className="h-full w-full animate-[cookiePop_0.4s] rounded-full object-contain drop-shadow-[0_10px_12px_rgba(0,0,0,0.32)]" />
              ) : option ? (
                <span role="img" aria-label={option.name} className="flex h-full w-full items-center justify-center rounded-full border-2 border-white bg-[#fff7fb] text-sm font-black text-[#eb2327] shadow-lg">
                  🍪
                </span>
              ) : null}
            </div>
          );
        })}
      </div>
    );
  }

export default function ProductPage({ initialProduct, initialProducts }: Props) {
  const searchParams = useSearchParams();
  const [product, setProduct] = useState<Product | null>(initialProduct);
  const [allProducts, setAllProducts] = useState<Product[]>(initialProducts);
  const [locations, setLocations] = useState<StoreLocation[]>([]);
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [added, setAdded] = useState(false);
  const addedToCart = useRef(false);
  const { openCart } = useCartUI();
  const [error, setError] = useState('');
  const [orderStep, setOrderStep] = useState<OrderStep | null>(null);
  const [fulfillmentChoice, setFulfillmentChoice] = useState<'pickup' | 'delivery' | null>(null);
  const [selectedLocationId, setSelectedLocationId] = useState('');
  const [selectedMethod, setSelectedMethod] = useState<OrderMethod | null>(null);
  const [selectedSizeId, setSelectedSizeId] = useState('');
  const [startingCheckout, setStartingCheckout] = useState(false);
  const [orderError, setOrderError] = useState('');
  const [shippingCheckoutItems, setShippingCheckoutItems] = useState<{
    variationId: string | null;
    name: string;
    quantity: number;
    shippingOnly?: boolean;
    selectedFlavors: { id: string; name: string }[];
  }[] | null>(null);
  const addItem = useCartStore((state) => state.addItem);
  const bucketInCart = useCartStore((state) => state.items.some(item => item.productId === product?.id));

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const id = initialProduct.id;
        const [response, locationResponse] = await Promise.all([
          fetch(api('/api/products')),
          fetch(api('/api/locations')),
        ]);
        if (!response.ok) throw new Error('The menu is temporarily unavailable.');
        const products = await response.json();
        const locationData = locationResponse.ok ? await locationResponse.json() : [];
        if (!active) return;

        const catalog = Array.isArray(products)
          ? (products as Product[]).map((item) => ({ ...item, shippingOnly: isShippingOnlyProduct(item) }))
          : [];
        setAllProducts(catalog);
        const flavor = getWeeklyFlavors(catalog, true).find((item) => flavorPageId(item.name) === id);
        const currentProduct = catalog.find((item) => item.id === id) || (flavor ? {
          id,
          thisWeekOnly: flavor.thisWeekOnly,
          soldOut: flavor.soldOut,
          name: flavor.name,
          description: flavor.description || '',
          imageUrl: flavor.imageUrl || null,
          variationId: null,
          priceAmount: flavor.priceAmount || 0,
          price: flavor.price || '',
          isBox: false,
          boxSize: null,
          shippingOnly: false,
          modifierSets: [],
        } : null);
        setProduct(currentProduct);
        if (!currentProduct) setError('This product is no longer on the current menu.');
        setLocations(Array.isArray(locationData) ? locationData : []);
      } catch (loadError) {
        if (active) setError(loadError instanceof Error ? loadError.message : 'Could not load this box.');
      }
    }

    load();
    return () => { active = false; };
  }, [initialProduct]);

  useEffect(() => {
    addedToCart.current = false;
    setAdded(false);
    setQuantities({});
  }, [product?.id]);

  const options = useMemo(
    () => product?.modifierSets?.flatMap((set) => set.modifiers) || [],
    [product],
  );
  useEffect(() => {
    if (!product?.isBox || !options.length) return;
    const flavorId = searchParams.get('flavor');
    const preselectedFlavor = options.find((option) => option.id === flavorId && !option.soldOut);
    if (!preselectedFlavor) return;
    setQuantities((previous) => Object.keys(previous).length ? previous : { [preselectedFlavor.id]: 1 });
  }, [options, product?.isBox, searchParams]);
  const cookieProducts = useMemo(
    () => allProducts.filter((item) => !item.isBox),
    [allProducts],
  );
  const selectedCount = Object.values(quantities).reduce((sum, quantity) => sum + quantity, 0);
  const maxCookies = Number(product?.boxSize || product?.modifierSets?.[0]?.maxSelected || 0);
  const slots = product ? (slotsBySize[product.boxSize || ''] || []) : [];
  const selectedModifiers = options.flatMap((option) =>
    Array.from({ length: quantities[option.id] || 0 }, () => option),
  );
  const selectedCost = selectedModifiers.reduce((sum, option) => sum + (Number(option.priceAmount) || 0), 0);
  const totalPrice = (Number(product?.priceAmount) || 0) + selectedCost;
  const numberedBoxes = useMemo(
    () => allProducts
      .filter(isInPersonCookieBox)
      .sort((a, b) => Number(b.boxSize || 0) - Number(a.boxSize || 0)),
    [allProducts],
  );
  const shippingBoxes = useMemo(
    () => allProducts
      .filter(isShippingOnlyProduct)
      .filter((box) => Boolean(box.variationId) && boxArtSizes.has(String(box.boxSize || '')))
      .sort((a, b) => Number(b.boxSize || 0) - Number(a.boxSize || 0)),
    [allProducts],
  );
  const flavorBoxChoices = useMemo(() => {
    if (!product) return [];
    const availableBoxes = selectedMethod === 'shipping' ? shippingBoxes : numberedBoxes;
    return availableBoxes.flatMap((box) => {
      const boxModifiers = (box.modifierSets || []).flatMap((set) => set.modifiers);
      const flavor = boxModifiers.find((modifier) => normalize(modifier.name) === normalize(product.name))
        || boxModifiers.find((modifier) => normalize(modifier.name).startsWith(normalize(product.name)) || normalize(product.name).startsWith(normalize(modifier.name)));
      return flavor ? [{ box, flavor }] : [];
    });
  }, [numberedBoxes, product, selectedMethod, shippingBoxes]);

  function goBackInOrder() {
    setOrderError('');
    if (orderStep === 'size') setOrderStep('method');
    else if (orderStep === 'method') setOrderStep('location');
    else if (orderStep === 'location') setOrderStep('fulfillment');
    else setOrderStep(null);
  }

  async function continueToSquareCheckout() {
    if (!product || !selectedMethod || !selectedLocationId || !selectedSizeId) return;
    const selection = flavorBoxChoices.find(({ box }) => box.id === selectedSizeId);
    if (!selection) {
      setOrderError('This flavor is not available in that box size right now.');
      return;
    }

    const query = new URLSearchParams({ flavor: selection.flavor.id });
    setStartingCheckout(true);
    window.location.assign(`/product/${encodeURIComponent(selection.box.id)}?${query.toString()}`);
  }

  function increase(option: Modifier) {
    if (selectedCount >= maxCookies) return;
    setQuantities((previous) => ({ ...previous, [option.id]: (previous[option.id] || 0) + 1 }));
    addedToCart.current = false;
    setAdded(false);
  }

  function decrease(option: Modifier) {
    if (!quantities[option.id]) return;
    setQuantities((previous) => ({ ...previous, [option.id]: Math.max((previous[option.id] || 0) - 1, 0) }));
    setAdded(false);
  }

  function resetBoxBuilder() {
    addedToCart.current = false;
    setAdded(false);
    setQuantities({});
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function addCurrentProductToCart() {
    if (!product || product.soldOut || (options.length > 0 && maxCookies > 0 && selectedCount !== maxCookies)) return;
    if (addedToCart.current) { openCart(resetBoxBuilder); return; }
    addedToCart.current = true;

    addItem({
      productId: product.id,
      variationId: product.variationId,
      name: product.name,
      priceAmount: totalPrice,
      price: formatPrice(totalPrice),
      imageUrl: product.imageUrl,
      isBox: product.isBox,
      boxSize: product.boxSize,
      shippingOnly: Boolean(product.shippingOnly),
      selectedFlavors: selectedModifiers.map((option) => ({
        id: option.id,
        name: option.name,
        imageUrl: cookieImage(option),
      })),
    });

    setAdded(true);
    openCart(resetBoxBuilder);
  }

  function cookieImage(option: Modifier) {
    return option.imageUrl || cookieProducts.find((cookie) => normalize(cookie.name) === normalize(option.name))?.imageUrl || null;
  }


  if (error && !product) {
    return <main className="soft-page min-h-screen px-5 py-20 text-center"><p className="font-semibold">{error}</p><Link href="/#boxes" className="mt-6 inline-flex items-center gap-2 font-black uppercase text-[#eb2327]"><ArrowLeft size={16}/> Back to boxes</Link></main>;
  }

  if (!product) {
    return <main className="soft-page flex min-h-[calc(100svh-88px)] items-center justify-center px-5 py-20 text-center"><div className="flex flex-col items-center gap-4"><CookieSpinner size={64}/><p className="font-black uppercase tracking-[.2em]">Loading your box…</p></div></main>;
  }

  if (isChiptiniAssortment(product)) {
    return <main className="soft-page min-h-screen px-5 pb-24 pt-8 text-[#171315] md:px-10">
      <div className="mx-auto max-w-6xl">
        <Link href="/#boxes" className="inline-flex min-h-11 items-center gap-2 text-xs font-black uppercase tracking-[.16em]"><ArrowLeft size={16}/> Back to boxes</Link>
        <div className="soft-card mt-6 grid bg-white md:grid-cols-2">
          <div className="flex items-center justify-center p-6"><CatalogImage sizes="(max-width: 767px) 90vw, 480px" src={isSantaBucket(product) ? "/santas-chiptinis-bucket.webp" : product.imageUrl || "/santas-chiptinis-bucket.webp"} width={960} height={960} alt={product.name} className="aspect-square w-full object-contain"/></div>
          <div className="flex flex-col justify-center p-6 md:p-10">
            <p className="text-xs font-black uppercase tracking-[.2em] text-[#eb2327]">{isSantaBucket(product) ? '24' : '10'} Chiptinis · Holiday assortment</p>
            <h1 className="brand-heading mt-4 text-5xl sm:text-6xl">{product.name.trim()}</h1>
            <p className="mt-5 whitespace-pre-line text-base leading-7">{product.description}</p>
            <p className="mt-6 text-2xl font-black">{product.price}</p>
            <p className="mt-2 text-sm leading-6">Order for carryout or curbside with your regular cookie boxes. Choose an available pickup time at checkout.</p>
            <button type="button" disabled={product.soldOut || !product.variationId} onClick={() => { if (!bucketInCart) addedToCart.current = false; addCurrentProductToCart(); }} className="soft-action mt-7 inline-flex min-h-14 items-center justify-center gap-3 px-7 py-4 text-sm font-black uppercase tracking-wide text-white disabled:opacity-50">{product.soldOut ? 'Sold out' : bucketInCart ? 'View cart' : 'Add to bag'}<ArrowRight size={18}/></button>
            <p className="mt-3 text-sm">Adjust the quantity in your bag.</p>
          </div>
        </div>
      </div>
    </main>;
  }

  if (!product.isBox || (product.shippingOnly && options.length === 0)) {
    return (
      <main className="soft-page min-h-screen px-5 pb-16 pt-8 text-[#171315] md:px-10">
        <div className="mx-auto max-w-6xl">
          <Link href={product.shippingOnly ? "/shop/shipping" : "/menu"} className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-[.16em]"><ArrowLeft size={16}/> {product.shippingOnly ? "Back to shipping boxes" : "Back to weekly flavors"}</Link>
          <div className="soft-card mt-8 grid bg-white md:grid-cols-2">
            <div className="soft-inset flex min-h-[360px] items-center justify-center bg-white p-7 md:min-h-[560px]">{product.imageUrl ? <CatalogImage sizes="(max-width: 767px) 85vw, 470px" fetchPriority="high" loading="eager" src={product.imageUrl} alt={product.name} className="max-h-[500px] w-full object-contain"/> : <span className="text-8xl" aria-hidden="true">🍪</span>}</div>
            <div className="flex flex-col justify-center p-6 md:p-12"><p className="text-xs font-black uppercase tracking-[.22em] text-[#eb2327]">{product.shippingOnly ? "Nationwide shipping" : "This week’s flavor"}</p><div className="mt-4">{product.thisWeekOnly && <ThisWeekOnlyBadge />}</div><h1 className="brand-heading text-6xl md:text-8xl">{product.name}</h1><p className="mt-5 text-lg leading-7">{product.description || 'A fresh-baked Chunki Chip favorite.'}</p><p className="mt-6 text-xs font-black uppercase tracking-[.16em]">{product.shippingOnly ? `${product.price} · Nationwide shipping` : `Starting at ${numberedBoxes[numberedBoxes.length - 1]?.price || product.price} · Choose pickup or delivery`}</p><button disabled={product.soldOut} onClick={() => { if (product.shippingOnly) { addCurrentProductToCart(); return; } setOrderError(''); setSelectedSizeId(''); setSelectedMethod(null); setSelectedLocationId(''); setFulfillmentChoice(null); setOrderStep('fulfillment'); }} className="soft-action mt-7 inline-flex min-h-14 items-center justify-center gap-3 px-7 py-4 text-sm font-black uppercase tracking-wide text-white transition disabled:opacity-50">{product.soldOut ? "Sold out" : product.shippingOnly ? (added ? "View cart" : "Add shipping box") : "Order now"} <ArrowRight size={18}/></button></div>
          </div>
        </div>

        {orderStep && (
          <div className="fixed inset-0 z-[100] flex items-end justify-center bg-black/60 p-0 backdrop-blur-sm sm:items-center sm:p-5" role="dialog" aria-modal="true" aria-labelledby="order-flow-title">
            <div className="soft-card max-h-[94vh] w-full max-w-2xl overflow-y-auto bg-white p-5 sm:p-8">
              <div className="flex items-start justify-between gap-4 border-b border-black/10 pb-5">
                <div><p className="text-xs font-black uppercase tracking-[.2em] text-[#eb2327]">{product.name} · Step {orderStep === 'fulfillment' ? '1' : orderStep === 'location' ? '2' : orderStep === 'method' ? '3' : '4'} of 4</p><h2 id="order-flow-title" className="brand-heading mt-2 text-4xl leading-none sm:text-5xl">{orderStep === 'fulfillment' ? 'PICKUP OR DELIVERY?' : orderStep === 'location' ? 'CHOOSE A LOCATION' : orderStep === 'method' ? fulfillmentChoice === 'pickup' ? 'HOW SHOULD WE HAND IT OFF?' : 'DELIVERY' : 'CHOOSE YOUR BOX SIZE'}</h2></div>
                <button type="button" onClick={() => { setOrderStep(null); setOrderError(''); }} aria-label="Close ordering" className="soft-inset flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-2xl">×</button>
              </div>

              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                {orderStep === 'fulfillment' && <>
                  <button type="button" onClick={() => { setFulfillmentChoice('pickup'); setOrderStep('location'); }} className="soft-card soft-link-card min-h-32 bg-white p-5 text-left transition"><span className="text-xs font-black uppercase tracking-[.15em] text-[#eb2327]">Pick up fresh</span><span className="brand-heading mt-3 block text-3xl">PICKUP</span><span className="mt-2 block text-sm">Choose a shop, then curbside or carry out.</span></button>
                  <button type="button" onClick={() => { setFulfillmentChoice('delivery'); setOrderStep('location'); }} className="soft-card soft-link-card min-h-32 bg-white p-5 text-left transition"><span className="text-xs font-black uppercase tracking-[.15em] text-[#eb2327]">Delivered to you</span><span className="brand-heading mt-3 block text-3xl">DELIVERY</span><span className="mt-2 block text-sm">Choose local delivery with DoorDash or nationwide shipping.</span></button>
                </>}

                {orderStep === 'location' && (locations.length ? locations.map((location) => <button type="button" key={location.id} onClick={() => { setSelectedLocationId(location.id); setOrderStep('method'); }} className={`soft-card soft-link-card min-h-28 p-5 text-left transition ${selectedLocationId === location.id ? 'bg-[#ffccef]' : 'bg-white'}`}><span className="text-xs font-black uppercase tracking-[.15em] text-[#eb2327]">Chunki Chip</span><span className="brand-heading mt-2 block text-3xl">{location.name}</span><span className="mt-1 block text-sm">{location.address}</span></button>) : <p className="soft-card bg-white p-5 text-sm font-semibold sm:col-span-2">Online ordering is not available right now. Please contact the shop.</p>)}

                {orderStep === 'method' && (fulfillmentChoice === 'pickup' ? <>
                  <button type="button" onClick={() => { setSelectedMethod('curbside'); setOrderStep('size'); }} className="soft-card soft-link-card min-h-32 bg-white p-5 text-left transition"><span className="text-xs font-black uppercase tracking-[.15em] text-[#eb2327]">We’ll bring it out</span><span className="brand-heading mt-3 block text-3xl">CURBSIDE</span><span className="mt-2 block text-sm">Park outside and let us know when you arrive.</span></button>
                  <button type="button" onClick={() => { setSelectedMethod('pickup'); setOrderStep('size'); }} className="soft-card soft-link-card min-h-32 bg-white p-5 text-left transition"><span className="text-xs font-black uppercase tracking-[.15em] text-[#eb2327]">Come inside</span><span className="brand-heading mt-3 block text-3xl">CARRY OUT</span><span className="mt-2 block text-sm">Pick up your order at the counter.</span></button>
                </> : <>
                  <a href={DOORDASH_URL} target="_blank" rel="noopener noreferrer" className="soft-card soft-link-card min-h-32 bg-white p-5 text-left transition"><span className="text-xs font-black uppercase tracking-[.15em] text-[#eb2327]">Local delivery</span><span className="brand-heading mt-3 block text-3xl">DELIVER WITH DOORDASH ↗</span><span className="mt-2 block text-sm">Order local delivery on DoorDash. Opens in a new tab, where you’ll choose your cookies and check delivery availability.</span></a>
                  <button type="button" onClick={() => { setSelectedMethod('shipping'); setSelectedSizeId(''); setOrderStep('size'); }} className="soft-card soft-link-card min-h-32 bg-white p-5 text-left transition"><span className="text-xs font-black uppercase tracking-[.15em] text-[#eb2327]">Live carrier rates</span><span className="brand-heading mt-3 block text-3xl">NATIONWIDE SHIPPING</span><span className="mt-2 block text-sm">Choose a shipping box, enter its destination, compare carrier rates, then pay securely through Square.</span></button></>)}

                {orderStep === 'size' && (flavorBoxChoices.length ? flavorBoxChoices.map(({ box }) => <button type="button" key={box.id} onClick={() => setSelectedSizeId(box.id)} className={`flex soft-card soft-link-card min-h-24 items-center justify-between p-5 text-left transition ${selectedSizeId === box.id ? 'bg-[#ffccef] shadow-[4px_4px_0_#eb2327]' : 'bg-white'}`}><span><span className="brand-heading block text-3xl">{box.name}</span><span className="mt-1 block text-xs font-black uppercase tracking-[.12em]">{box.boxSize} {Number(box.boxSize) === 1 ? 'cookie' : 'cookies'} · {selectedMethod === 'shipping' ? 'Shipping' : selectedMethod === 'curbside' ? 'Curbside' : 'Carry out'}</span></span><span className="text-lg font-black">{box.price}</span></button>) : <p className="soft-card bg-white p-5 text-sm font-semibold sm:col-span-2">{selectedMethod === 'shipping' ? 'No shipping box with this flavor is currently available.' : 'No numbered cookie boxes are currently available with this flavor.'}</p>)}
              </div>

              {orderError && <p role="alert" className="soft-card mt-5 bg-white p-4 text-sm font-bold">{orderError}</p>}
              {orderStep === 'size' && <button type="button" disabled={!selectedSizeId || startingCheckout} onClick={continueToSquareCheckout} className="soft-action mt-5 flex min-h-14 w-full items-center justify-center gap-2 px-5 py-4 text-sm font-black uppercase tracking-wide text-white transition disabled:cursor-not-allowed disabled:opacity-40">{startingCheckout ? <><CookieSpinner size={24}/> Opening your box…</> : <>Continue to build your box <ArrowRight size={18}/></>}</button>}
              {orderStep !== 'fulfillment' && <button type="button" onClick={goBackInOrder} className="mt-4 inline-flex items-center gap-2 text-xs font-black uppercase tracking-[.15em]"><ArrowLeft size={15}/> Back</button>}
            </div>
          </div>
        )}
        {shippingCheckoutItems && <ShippingCheckout items={shippingCheckoutItems} locationId={selectedLocationId} onClose={() => setShippingCheckoutItems(null)} />}
      </main>
    );
  }

  return (
    <main className="soft-page min-h-screen px-4 pb-32 pt-5 text-[#171315] md:px-8 md:pb-16">
      <style>{`@keyframes cookiePop { 0% { transform: scale(.4) rotate(-14deg); opacity: 0; } 75% { transform: scale(1.08) rotate(3deg); opacity: 1; } 100% { transform: scale(1) rotate(0); opacity: 1; } }`}</style>
      <div className="mx-auto max-w-[1440px]">
        <Link href={product.shippingOnly ? '/#shipping-boxes' : '/#boxes'} className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-[.16em] transition hover:text-[#eb2327]"><ArrowLeft size={16}/> {product.shippingOnly ? 'Shipping boxes' : 'Pickup box sizes'}</Link>

        <section className="mt-5 grid gap-5 lg:grid-cols-[1.05fr_.95fr] lg:items-start">
          <div className="sticky top-[72px] z-30 pb-2 lg:top-[104px] lg:pb-0">
            <div className="soft-card overflow-hidden bg-white p-2 md:p-6">
              <div className="mb-1 flex items-center justify-between text-[10px] font-black uppercase tracking-[.18em] md:mb-2 md:text-xs"><span>{product.shippingOnly ? 'Shipping box preview' : 'Live box preview'}</span><span>{selectedCount} / {maxCookies} picked</span></div>
              <div className="soft-inset overflow-hidden rounded-xl"><BoxPreview product={product} selectedModifiers={selectedModifiers} maxCookies={maxCookies} slots={slots} cookieImage={cookieImage}/></div>
              <div className="mt-1 flex items-center justify-between border-t border-black/10 pt-2 text-[10px] font-black uppercase tracking-[.12em] md:mt-3 md:pt-3 md:text-xs"><span>{product.name}</span><span>{formatPrice(totalPrice)}</span></div>
            </div>
            <p className="mt-1 hidden text-[10px] font-semibold uppercase tracking-[.12em] text-black/65 md:mt-3 md:block md:text-xs">Your selection appears in the box as you build.</p>
          </div>

          <div className="soft-card bg-white p-4 md:p-7">
            <div className="flex items-start justify-between gap-4 border-b border-black/10 pb-5">
              <div><p className="text-xs font-black uppercase tracking-[.2em] text-[#eb2327]">{product.shippingOnly ? 'Build a shipping box' : 'Build your box'}</p><h1 className="brand-heading mt-2 text-5xl leading-[.88] md:text-7xl">{product.name}</h1><p className="mt-4 max-w-lg text-sm leading-6">{product.shippingOnly ? 'Choose your cookies. This box ships nationwide.' : 'Choose your cookies. This box is available for pickup or curbside.'}</p></div>
              <span className="shrink-0 bg-[#eb2327] px-3 py-2 text-sm font-black text-white md:px-4 md:text-base">{product.price}</span>
            </div>

            {product.soldOut && <p role="status" className="mt-5 font-bold text-[#eb2327]">Sold out. Please check back for availability.</p>}
            <div className="mt-5 flex items-center justify-between"><h2 className="brand-heading text-3xl md:text-4xl">Pick your flavors</h2><span className="text-xs font-black uppercase tracking-[.12em]">{selectedCount} / {maxCookies}</span></div>
            <div className="soft-inset mt-3 h-2 rounded-full"><div className="h-full bg-[#eb2327] transition-[width] duration-300" style={{ width: `${maxCookies ? Math.min(100, (selectedCount / maxCookies) * 100) : 0}%` }}/></div>

            {options.length ? (
              <div className="mt-4 grid max-h-[540px] gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
                {options.map((option) => {
                  const quantity = quantities[option.id] || 0;
                  const imageUrl = cookieImage(option);
                  return (
                    <article key={option.id} className={`soft-card grid grid-cols-[70px_1fr] items-center gap-3 p-2 transition ${option.soldOut ? 'bg-black/[.03] opacity-55' : quantity ? 'bg-[#ffccef]' : 'bg-white'}`}>
                      <div className="soft-inset flex h-[70px] w-[70px] items-center justify-center overflow-hidden rounded-full">{imageUrl ? <CatalogImage sizes="96px" src={imageUrl} alt="" className="h-full w-full object-contain p-1"/> : <span className="text-3xl" aria-hidden="true">🍪</span>}</div>
                      <div className="min-w-0"><h3 className="line-clamp-2 text-sm font-black leading-tight">{option.name}</h3>{option.description?.trim() && <p className="mt-1 line-clamp-3 text-xs leading-5 text-black/65">{option.description}</p>}{(option.soldOut || Number(option.priceAmount)>0) && <p className="mt-1 text-xs font-semibold">{option.soldOut ? 'Sold out' : option.price || formatPrice(option.priceAmount)}</p>}<div className="mt-2 flex items-center gap-2"><button type="button" onClick={() => decrease(option)} disabled={!quantity || option.soldOut} aria-label={`Remove one ${option.name}`} className="soft-inset flex h-8 w-8 items-center justify-center rounded-full disabled:opacity-30"><Minus size={15}/></button><span className="min-w-5 text-center text-sm font-black" aria-live="polite">{quantity}</span><button type="button" onClick={() => increase(option)} disabled={option.soldOut || selectedCount >= maxCookies} aria-label={`Add one ${option.name}`} className="soft-inset flex h-8 w-8 items-center justify-center rounded-full disabled:opacity-30"><Plus size={15}/></button></div></div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <p className="soft-inset mt-4 rounded-xl border border-dashed border-black/15 p-5 text-sm font-medium">Flavor choices are temporarily unavailable for this box. Please check back soon.</p>
            )}

            <div className="mt-5 flex items-center justify-between gap-4 border-t border-black/10 pt-4">
              <div><p className="text-xs font-black uppercase tracking-[.12em]">Box total</p><p className="brand-heading mt-1 text-4xl">{formatPrice(totalPrice)}</p></div>
              <button type="button" onClick={addCurrentProductToCart} disabled={product.soldOut || (maxCookies > 0 && selectedCount !== maxCookies) || options.length === 0} className={`soft-action hidden min-h-14 flex-1 px-4 py-4 text-sm font-black uppercase tracking-wide text-white transition disabled:cursor-not-allowed disabled:opacity-35 md:flex md:flex-none md:min-w-[220px] ${added ? 'bg-[#eb2327]' : ''}`}>
                {product.soldOut ? 'Sold out' : added ? 'View cart' : selectedCount === maxCookies ? product.shippingOnly ? 'Add shipping box' : 'Add box to bag' : `Add ${Math.max(maxCookies - selectedCount, 0)} more`}
              </button>
            </div>
          </div>
        </section>
      </div>
      <div className="soft-nav fixed inset-x-0 bottom-0 z-50 bg-white p-3 md:hidden">
        <div className="mx-auto flex max-w-lg items-center justify-between gap-3">
          <div className="min-w-0"><p className="text-[10px] font-black uppercase tracking-[.12em]">{selectedCount} / {maxCookies} · {formatPrice(totalPrice)}</p><p className="truncate text-xs font-semibold">{product.name}</p></div>
          <button type="button" onClick={addCurrentProductToCart} disabled={product.soldOut || (maxCookies > 0 && selectedCount !== maxCookies) || options.length === 0} className={`soft-action min-h-12 shrink-0 px-4 text-xs font-black uppercase tracking-wide text-white disabled:cursor-not-allowed disabled:opacity-35 ${added ? 'bg-[#eb2327]' : ''}`}>
            {product.soldOut ? 'Sold out' : added ? 'View cart' : selectedCount === maxCookies ? product.shippingOnly ? 'Ship box' : 'Add box' : `Pick ${Math.max(maxCookies - selectedCount, 0)} more`}
          </button>
        </div>
      </div>
    </main>
  );
}
