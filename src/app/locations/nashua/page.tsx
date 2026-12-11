import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Chunki Chip Nashua, NH | Coming to Somerset Plaza',
  description: 'Chunki Chip is planning a Nashua cookie shop and bakery at Somerset Plaza, 375 Amherst St, Unit 7. Visit the Milford shop for current hours and pickup.',
  alternates: { canonical: '/locations/nashua' },
};

export default function NashuaPage() {
  return <main className="soft-page min-h-[65vh] px-5 py-12 text-[#171315] md:px-12">
    <section className="soft-card mx-auto max-w-4xl bg-white p-8 md:p-12">
      <p className="text-sm font-black uppercase tracking-widest text-[#eb2327]">Coming soon</p>
      <h1 className="brand-heading mt-4 text-5xl md:text-7xl">Chunki Chip Nashua</h1>
      <p className="mt-5 max-w-2xl leading-7">We’re preparing our flagship bakery and cookie shop at Somerset Plaza in Nashua. We’ll share opening details and hours here when they’re confirmed.</p>
      <address className="mt-5 not-italic leading-7">Somerset Plaza<br/>375 Amherst St, Unit 7<br/>Nashua, NH</address>
      <p className="mt-6">For cookies and pickup today, <Link href="/locations/milford" className="font-bold underline">visit our Milford shop</Link>.</p>
    </section>
  </main>;
}
