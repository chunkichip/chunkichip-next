import type { Metadata } from 'next';
import Link from 'next/link';
import StoreHours from '@/components/StoreHours';
import { MilfordSchema, milfordDirections } from '@/components/MilfordSchema';
import { DOORDASH_URL } from '@/lib/fulfillment';

export const metadata: Metadata = {
  title: 'Chunki Chip Cookie Shop in Milford, NH',
  description: 'Visit Chunki Chip Cookies at 183 Elm St, Unit 8, Milford, NH 03055. Check hours, get directions, or order pickup, curbside or DoorDash delivery.',
  alternates: { canonical: '/locations/milford' },
};

export default function MilfordPage() {
  return <main className="soft-page min-h-[65vh] px-5 py-12 text-[#171315] md:px-12">
    <MilfordSchema/>
    <section className="soft-card mx-auto max-w-4xl bg-white p-8 md:p-12">
      <h1 className="brand-heading text-5xl md:text-7xl">Chunki Chip Milford</h1>
      <p className="mt-5 leading-7">Visit our Milford cookie shop for fresh-baked cookies, rotating weekly flavors and build-your-own boxes.</p>
      <address className="mt-5 not-italic leading-7">183 Elm St, Unit 8<br/>Milford, NH 03055<br/><a href="tel:+16035548571">(603) 554-8571</a></address>
      <StoreHours/>
      <nav aria-label="Milford shop links" className="mt-7 flex flex-wrap gap-5 text-sm font-bold underline">
        <a href={milfordDirections}>Directions</a><Link href="/menu">Cookie menu</Link><Link href="/order">Order pickup or curbside</Link><a href={DOORDASH_URL}>Order on DoorDash</a>
      </nav>
    </section>
  </main>;
}
