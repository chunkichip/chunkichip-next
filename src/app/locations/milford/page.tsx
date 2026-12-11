import type { Metadata } from 'next';
import Link from 'next/link';
import StoreHours, { type HoursLocation } from '@/components/StoreHours';
import { connection } from 'next/server';
import { MilfordSchema, milfordDirections } from '@/components/MilfordSchema';
import { DOORDASH_URL } from '@/lib/fulfillment';

export const metadata: Metadata = {
  title: 'Chunki Chip Cookie Shop in Milford, NH',
  description: 'Visit Chunki Chip Cookies at 183 Elm St, Unit 8, Milford, NH 03055. Check hours, get directions, or order pickup, curbside or DoorDash delivery.',
  alternates: { canonical: '/locations/milford' },
};

const regularHours: HoursLocation[] = [{
  id: 'milford', name: 'Milford', hours: [
    { day: 'MONDAY', periods: [] },
    { day: 'TUESDAY', periods: [] },
    { day: 'WEDNESDAY', periods: [{ start: '11:00', end: '17:00' }] },
    { day: 'THURSDAY', periods: [{ start: '11:00', end: '19:00' }] },
    { day: 'FRIDAY', periods: [{ start: '11:00', end: '19:00' }] },
    { day: 'SATURDAY', periods: [{ start: '11:00', end: '19:00' }] },
    { day: 'SUNDAY', periods: [{ start: '11:00', end: '17:00' }] },
  ],
}];

export default async function MilfordPage() {
  await connection();
  let hours = regularHours;
  try {
    const origin = process.env.SEO_CATALOG_ORIGIN || `http://127.0.0.1:${process.env.PORT || 3001}`;
    const response = await fetch(new URL('/api/business-hours', origin), {
      cache: 'no-store', signal: AbortSignal.timeout(4000),
    });
    if (response.ok) {
      const data: HoursLocation[] = await response.json();
      const milford = Array.isArray(data) && data.filter(location => location.id === 'milford' && location.hours?.length);
      if (milford && milford.length) hours = milford;
    }
  } catch { /* Regular shop hours remain available when Square cannot respond. */ }
  return <main className="soft-page min-h-[65vh] px-5 py-12 text-[#171315] md:px-12">
    <MilfordSchema/>
    <section className="soft-card mx-auto max-w-4xl bg-white p-8 md:p-12">
      <h1 className="brand-heading text-5xl md:text-7xl">Chunki Chip Milford</h1>
      <p className="mt-5 leading-7">Visit our Milford cookie shop for fresh-baked cookies, rotating weekly flavors and build-your-own boxes.</p>
      <address className="mt-5 not-italic leading-7">183 Elm St, Unit 8<br/>Milford, NH 03055<br/><a href="tel:+16035548571">(603) 554-8571</a></address>
      <StoreHours initialLocations={hours}/><p className="mt-3 text-xs leading-6">Hours shown are our regular shop hours. Call for holiday changes.</p>
      <div className="mt-8 grid gap-6 sm:grid-cols-2">
        <section><h2 className="brand-heading text-3xl">Cookies baked in Milford</h2>
          <p className="mt-3 text-sm leading-7">Our oversized cookies weigh 7.2 oz before baking. Choose signature favorites and weekly rotating flavors, then mix them into a box of 1, 2, 4, 6 or 12 cookies. See the current menu for available flavors and prices.</p>
        </section>
        <section><h2 className="brand-heading text-3xl">Plan your pickup</h2>
          <p className="mt-3 text-sm leading-7">Order online and choose an available pickup time. Select carry out to collect your box inside, or curbside to check in when you park outside. Local delivery is available through DoorDash.</p>
        </section>
        <section><h2 className="brand-heading text-3xl">Cookies for a group</h2>
          <p className="mt-3 text-sm leading-7">Planning a celebration, office treat or family gathering? Explore full-size cookie catering and Chiptinis with frosting dips. Catering pickup requires at least 48 hours’ notice.</p>
          <Link className="mt-3 inline-block font-bold underline" href="/catering">View catering choices</Link>
        </section>
        <section><h2 className="brand-heading text-3xl">Before ordering</h2>
          <p className="mt-3 text-sm leading-7">Flavors rotate weekly and availability can change. Read our allergy notice and contact the shop about food allergies before ordering. Shipping boxes are available separately for nationwide orders.</p>
          <div className="mt-3 flex gap-5 font-bold underline"><Link href="/allergy-notice">Allergy information</Link><Link href="/shop/shipping">Ship cookies</Link></div>
        </section>
      </div>
      <nav aria-label="Milford shop links" className="mt-7 flex flex-wrap gap-5 text-sm font-bold underline">
        <a href={milfordDirections}>Directions</a><Link href="/menu">Cookie menu</Link><Link href="/order">Order pickup or curbside</Link><a href={DOORDASH_URL}>Order on DoorDash</a>
      </nav>
    </section>
  </main>;
}
