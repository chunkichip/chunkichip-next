'use client';
import CatalogImage from '@/components/CatalogImage';
import {useEffect,useRef,useState} from 'react';
import Link from 'next/link';
import CookieSpinner from '@/components/CookieSpinner';
import {DOORDASH_URL} from '@/lib/fulfillment';
import {isPickupProduct,isSantaBucket,isShippingOnlyProduct} from '@/lib/catalog';
import type {SeoProduct} from '@/lib/seo-catalog';
import {PickupArt,DeliveryArt} from './OrderArt';
import './order.css';
type Shop={id:string;name:string;address:string};
type Step='start'|'location'|'pickup'|'delivery'|'boxes';
export default function OrderFlow(){
 const [step,setStep]=useState<Step>('start'),[shops,setShops]=useState<Shop[]>([]),[products,setProducts]=useState<SeoProduct[]>([]),[shop,setShop]=useState<Shop|null>(null),[method,setMethod]=useState<'pickup'|'curbside'|'shipping'|null>(null),[loading,setLoading]=useState(true),[error,setError]=useState(''),[attempt,setAttempt]=useState(0);
 const title=useRef<HTMLHeadingElement>(null);
 useEffect(()=>{const c=new AbortController();setLoading(true);setError('');Promise.all([fetch('/api/locations',{signal:c.signal}),fetch('/api/products',{signal:c.signal})]).then(async([a,b])=>{if(!a.ok||!b.ok)throw Error('The menu could not load. Please try again.');const [s,p]=await Promise.all([a.json(),b.json()]);if(!Array.isArray(s)||!Array.isArray(p))throw Error('The menu could not load. Please try again.');setShops(s);setProducts(p);if(s.length===1)setShop(s[0]);}).catch(e=>{if(!c.signal.aborted)setError(e.message);}).finally(()=>{if(!c.signal.aborted)setLoading(false);});return()=>c.abort();},[attempt]);
 useEffect(()=>{if(step!=='start')title.current?.focus();},[step]);
 function pickup(){setMethod(null);setStep(shops.length===1?'pickup':'location');}
 function selectMethod(value:'pickup'|'curbside'|'shipping'){setMethod(value);setStep('boxes');}
 function boxHref(p:SeoProduct){return `/product/${encodeURIComponent(p.id)}?${new URLSearchParams({method:method||'pickup',...(shop&&method!=='shipping'?{location:shop.id}:{})})}`;}
 function saveChoice(){try{localStorage.setItem('chunki-order-choice',JSON.stringify({method,locationId:method==='shipping'?'':shop?.id}));}catch{}}
 const boxes=products.filter(p=>method==='shipping'?isShippingOnlyProduct(p)&&p.isBox:isPickupProduct(p)&&Boolean(p.variationId)).sort((a,b)=>Number(b.boxSize)-Number(a.boxSize));
 const heading=step==='start'?'HOW ARE YOU GETTING CHUNKI?':step==='location'?'CHOOSE YOUR SHOP':step==='pickup'?'HOW SHOULD WE HAND IT OFF?':step==='delivery'?'COOKIES TO YOUR DOOR':'CHOOSE YOUR BOX';
 function back(){setStep(step==='boxes'?(method==='shipping'?'delivery':'pickup'):step==='pickup'&&shops.length>1?'location':'start');}
 return <main className="order-page"><div className="order-wrap">
 {step!=='start'&&<button type="button" className="order-back" onClick={back}>Back</button>}
 <p className="order-kicker">Let’s get Chunki</p><h1 ref={title} tabIndex={-1} className="order-title">{heading}</h1>
 {step!=='start'&&<div className="order-summary"><span>{step==='delivery'||method==='shipping'?'Delivery':'Pickup'}</span>{shop&&step!=='delivery'&&method!=='shipping'&&<span>{shop.name}</span>}{method&&<span>{method==='pickup'?'Carryout':method==='curbside'?'Curbside':'Nationwide shipping'}</span>}</div>}
 {error&&<div className="order-error" role="alert">{error} <button className="underline" onClick={()=>setAttempt(a=>a+1)}>Retry</button></div>}
 <div key={step} className={`order-step order-grid ${step==='start'?'':'steps'}`}>
 {step==='start'&&<><button className="order-card" onClick={pickup} disabled={loading}><PickupArt/><h2>Pickup</h2><p>Fresh cookies. Your local counter.</p></button><button className="order-card" onClick={()=>{setMethod(null);setStep('delivery');}}><DeliveryArt/><h2>Delivery</h2><p>DoorDash or nationwide shipping.</p></button></>}
 {step==='location'&&shops.map(s=><button key={s.id} className="order-card" onClick={()=>{setShop(s);setStep('pickup');}}><h2>{s.name}</h2><p>{s.address}</p></button>)}
 {step==='pickup'&&<><button className="order-card" onClick={()=>selectMethod('pickup')}><h2>Carryout</h2><p>Come inside. We’ll have your cookies ready.</p></button><button className="order-card" onClick={()=>selectMethod('curbside')}><h2>Curbside</h2><p>Park outside and check in. We’ll bring them out.</p></button></>}
 {step==='delivery'&&<><a href={DOORDASH_URL} target="_blank" rel="noopener noreferrer" className="order-card"><h2>DoorDash</h2><p>Local cookies, delivered fresh.</p><p className="order-box-price">Opens DoorDash in a new tab</p></a><button className="order-card" onClick={()=>selectMethod('shipping')}><h2>Nationwide shipping</h2><p>A box of Chunki, wherever you are.</p></button></>}
 {step==='boxes'&&!loading&&boxes.map(p=><Link key={p.id} href={boxHref(p)} onClick={saveChoice} className="order-card">{isSantaBucket(p)&&<CatalogImage sizes="(max-width: 767px) 90vw, 480px" src="/santas-chiptinis-bucket.webp" alt="Santa’s Chiptini™ Bucket" width={960} height={960} loading="lazy" className="mx-auto mb-4 aspect-square w-full max-w-64 object-contain"/>}<h2>{p.name}</h2><p>{isSantaBucket(p)?'24 Chiptinis · Fixed holiday assortment':`${p.boxSize} ${Number(p.boxSize)===1?'cookie':'cookies'}`}</p><p className="order-box-price">{p.price}</p></Link>)}
 </div>
 {loading&&<div className="mt-8 flex items-center justify-center gap-3" role="status"><CookieSpinner size={28}/>Loading the menu...</div>}
 {!loading&&!error&&((step==='boxes'&&!boxes.length)||(step==='location'&&!shops.length))&&<p className="order-error">Online ordering is temporarily unavailable. Please call <a href="tel:6035548571" className="underline">(603) 554-8571</a>.</p>}
 <nav className="order-links" aria-label="Other ways to order"><Link href="/catering">Catering</Link><Link href="/gift-cards">Gift Cards</Link></nav>
 </div></main>;
}
