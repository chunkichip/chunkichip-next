'use client';

import { useEffect, useState } from 'react';

type Hours = { day: string; periods: { start: string; end: string }[] };
export type HoursLocation = { id: string; name: string; hours: Hours[] | null };
function time(value: string) {
  const [hour, minute] = value.split(':').map(Number);
  return `${hour % 12 || 12}${minute ? `:${String(minute).padStart(2, '0')}` : ''} ${hour < 12 ? 'AM' : 'PM'}`;
}
export default function StoreHours({ compact = false, initialLocations = null }: { compact?: boolean; initialLocations?: HoursLocation[] | null }) {
  const [locations, setLocations] = useState<HoursLocation[] | null>(initialLocations);
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || ''}/api/business-hours`, { signal: controller.signal, cache: 'no-store' });
        if (!response.ok) throw new Error('Hours unavailable');
        setLocations(await response.json());
      } catch { if (!controller.signal.aborted) setLocations(previous => previous || []); }
    }
    void load();
    const timer = setInterval(load, 300000);
    return () => { controller.abort(); clearInterval(timer); };
  }, []);
  const visible = locations?.filter(location => location.hours);
  return <section aria-label="Store hours" className={compact ? 'mb-8 max-w-sm' : 'mt-7 max-w-sm'}>
    <h3 className="brand-heading text-2xl">STORE HOURS</h3>
    {visible?.length ? visible.map(location => <div key={location.id} className="mt-3">
      <p className="mb-2 text-xs font-bold uppercase tracking-wider">{location.name}</p>
      <dl className="space-y-1 text-sm">{location.hours?.map(day => <div key={day.day} className="flex justify-between gap-6">
        <dt>{day.day[0] + day.day.slice(1).toLowerCase()}</dt>
        <dd className="text-right">{day.periods.length ? day.periods.map(period => `${time(period.start)} – ${time(period.end)}`).join(', ') : 'Closed'}</dd>
      </div>)}</dl>
    </div>) : <p className="mt-3 text-sm">{locations === null ? 'Loading hours…' : <>Hours are temporarily unavailable. <a className="underline" href="tel:+16035548571">Call the shop</a> for current hours.</>}</p>}
  </section>;
}
