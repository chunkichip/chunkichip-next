'use client';
import { pickupDate } from '@/lib/pickup-date';
import { useEffect, useRef, useState, type FormEvent } from 'react';
type Package = { key: string; name: string; price: number; size: number; flavors: string[] };
type Menu = { open: boolean; packages: Package[]; slots: string[] };
const field = 'soft-inset mt-2 min-h-12 w-full rounded-2xl bg-white px-4 py-3 font-normal';
const money = (cents: number) => `$${cents / 100}`;
const dateLabel = (date: string) => new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', weekday: 'short', month: 'short', day: 'numeric' }).format(new Date(`${date}T12:00:00-05:00`));
export default function PlatterOrder() {
 const [menu, setMenu] = useState<Menu | null>(null), [error, setError] = useState(''), [busy, setBusy] = useState(false);
 const [key, setKey] = useState('mini'), [counts, setCounts] = useState<Record<string, number>>({ 'Chocolate Chip': 16 });
 const [miniFlavors, setMiniFlavors] = useState(['Chocolate Chip']), [date, setDate] = useState(''), [pickupAt, setPickupAt] = useState('');
 const attempt = useRef<{ fingerprint: string; id: string } | null>(null);
 async function loadMenu() {
  const response = await fetch('/api/holiday/menu', { cache: 'no-store' });
  if (!response.ok) throw new Error('Could not load platters. Please refresh or call the shop.');
  const data: Menu = await response.json(); setMenu(data); return data;
 }
 useEffect(() => {
  let active = true;
  const load = () => { fetch('/api/holiday/menu', { cache: 'no-store' }).then(async r => { if (!r.ok) throw new Error('Could not load platters. Please refresh.'); return r.json(); }).then(data => { if (active) setMenu(data); }).catch(e => { if (active) setError(e.message); }); };
  load(); const timer = setInterval(load, 60000); return () => { active = false; clearInterval(timer); };
 }, []);
 const pack = menu?.packages.find(p => p.key === key);
 const flavors = key === 'mini' ? Object.fromEntries(miniFlavors.map(name => [name, 60 / miniFlavors.length])) : counts;
 const count = Object.values(flavors).reduce((a, b) => a + b, 0);
 const dates = [...new Set(menu?.slots.map(pickupDate) || [])];
 const validPickup = Boolean(menu?.slots.includes(pickupAt));
 async function submit(e: FormEvent<HTMLFormElement>) {
  e.preventDefault(); if (busy) return; const form = new FormData(e.currentTarget); setBusy(true); setError('');
  try {
   const fresh = await loadMenu(); if (!fresh.slots.includes(pickupAt)) { setPickupAt(''); throw new Error('That pickup time is no longer available. Please choose another.'); }
   const payload = { packageKey: key, flavors, pickupAt, name: form.get('name'), email: form.get('email'), phone: form.get('phone') };
   const fingerprint = JSON.stringify(payload);
   if (attempt.current?.fingerprint !== fingerprint) attempt.current = { fingerprint, id: crypto.randomUUID() };
   const response = await fetch('/api/holiday/checkout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...payload, attemptId: attempt.current.id }) });
   const data = await response.json(); if (!response.ok || !data.url) throw new Error(data.error || 'Could not open checkout.'); window.location.assign(data.url);
  } catch (e) { setError(e instanceof Error ? e.message : 'Please try again.'); setBusy(false); }
 }
 return <section id="order" className="soft-card bg-white p-6 sm:p-9" aria-labelledby="platter-order-heading">
  <h2 id="platter-order-heading" className="brand-heading text-4xl sm:text-5xl">BUILD YOUR PLATTER.</h2>
  {error && <p role="alert" className="mt-5 rounded-xl border-2 border-[#eb2327] p-4 font-bold">{error}</p>}
  {!menu ? <p className="mt-5" role="status">Loading platters…</p> : !menu.open ? <p className="mt-5 font-bold">Holiday platter ordering is closed. Thank you!</p> : <form onSubmit={submit} className="mt-6 space-y-6">
   <fieldset disabled={busy}><legend className="font-bold">Choose your platter</legend><div className="mt-3 grid gap-3 sm:grid-cols-2">{[...menu.packages].sort((a, b) => Number(b.key === 'mini') - Number(a.key === 'mini')).map(p => <label key={p.key} className={`soft-inset cursor-pointer rounded-2xl p-4 ${key === p.key ? 'ring-2 ring-[#eb2327]' : ''}`}><input type="radio" name="package" checked={key === p.key} onChange={() => setKey(p.key)} className="mr-2 accent-[#eb2327]"/>{p.name}<strong className="mt-2 block text-xl">{money(p.price)}</strong></label>)}</div></fieldset>
   {pack && <fieldset disabled={busy}><legend className="font-bold">Choose your flavors</legend>{key === 'full' ? <><p className="mt-2 text-sm">Choose 16 cookies in groups of four.</p><div className="mt-4 space-y-3">{pack.flavors.map(name => <div key={name} className="soft-inset flex items-center justify-between gap-3 rounded-2xl p-4"><span className="font-bold">{name}</span><div className="flex items-center gap-3"><button type="button" aria-label={`Remove four ${name}`} disabled={!counts[name]} onClick={() => setCounts({ ...counts, [name]: (counts[name] || 0) - 4 })} className="h-10 w-10 rounded-full bg-white font-black disabled:opacity-30">−</button><span className="w-6 text-center font-bold">{counts[name] || 0}</span><button type="button" aria-label={`Add four ${name}`} disabled={count >= 16} onClick={() => setCounts({ ...counts, [name]: (counts[name] || 0) + 4 })} className="h-10 w-10 rounded-full bg-white font-black disabled:opacity-30">+</button></div></div>)}</div><p aria-live="polite" className="mt-3 font-bold">{count} / 16 selected</p></> : <><p className="mt-2 text-sm">Choose one, two, or all three flavors. We’ll split your 60 Chiptinis evenly.</p><div className="mt-4 space-y-3">{pack.flavors.map(name => <label key={name} className="soft-inset flex items-center gap-3 rounded-2xl p-4 font-bold"><input type="checkbox" checked={miniFlavors.includes(name)} onChange={() => setMiniFlavors(miniFlavors.includes(name) ? miniFlavors.filter(f => f !== name) : [...miniFlavors, name])} className="h-5 w-5 accent-[#eb2327]"/>{name}{miniFlavors.includes(name) && <span className="ml-auto">{60 / miniFlavors.length}</span>}</label>)}</div></>}</fieldset>}
   <fieldset disabled={busy} className="space-y-4"><legend className="mb-3 font-bold">Milford pickup</legend>
    <p className="text-sm leading-6">Order before 5 PM Eastern for next-day pickup, when open. After 5 PM, allow an extra day. Pickups available through December 24.</p>
    <label className="block font-bold">Pickup date<select required className={field} value={date} onChange={e => { setDate(e.target.value); setPickupAt(''); }}><option value="">Choose a date</option>{dates.map(d => <option key={d} value={d}>{dateLabel(d)}</option>)}</select></label>
    <label className="block font-bold">Pickup time<select required className={field} value={validPickup ? pickupAt : ''} onChange={e => setPickupAt(e.target.value)}><option value="">Choose a time</option>{menu.slots.filter(at => date && pickupDate(at) === date).map(at => <option key={at} value={at}>{new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hour: 'numeric', minute: '2-digit' }).format(new Date(at))}</option>)}</select></label>
    <label className="block font-bold">Name for pickup<input required name="name" autoComplete="name" maxLength={100} className={field}/></label><label className="block font-bold">Email for your receipt<input required type="email" name="email" autoComplete="email" maxLength={254} className={field}/></label><label className="block font-bold">Mobile number<input required type="tel" name="phone" autoComplete="tel" maxLength={25} className={field}/></label>
   </fieldset>
   <div className="border-t border-black/10 pt-5"><p className="brand-heading text-4xl">{pack && money(pack.price)} <span className="font-sans text-sm">+ applicable tax</span></p><p className="mt-3 text-sm leading-6">Holiday platter with a red ribbon and Happy Holidays sticker. Pickup at 183 Elm St, Unit 8, Milford.</p><button disabled={busy || !pack || count !== pack.size || !validPickup} className="soft-action mt-5 min-h-14 w-full rounded-full px-6 py-4 font-black uppercase text-white disabled:opacity-40">{busy ? 'Opening checkout…' : `Order platter · ${pack ? money(pack.price) : ''}`}</button><p className="mt-3 text-xs">Pay securely through Square. <a href="/allergy-notice" className="underline">Allergy information</a></p></div>
  </form>}
 </section>;
}
