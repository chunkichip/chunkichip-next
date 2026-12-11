import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Page Not Found | Chunki Chip',
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return (
    <main className="flex min-h-[75svh] items-center justify-center bg-[#ffccef] px-5 py-16 text-center text-[#eb2327] md:py-20">
      <section aria-labelledby="not-found-heading" className="w-full max-w-3xl">
        <p className="text-xs font-bold uppercase tracking-[0.25em]">Chunki Chip · Page not found</p>
        <p aria-hidden="true" className="brand-heading mt-6 text-[clamp(8rem,32vw,19rem)] leading-none">404</p>
        <h1 id="not-found-heading" className="brand-heading mt-3 text-5xl sm:text-7xl">This page got snacked.</h1>
        <p className="mx-auto mt-6 max-w-md text-base leading-7 text-black sm:text-lg">
          Looks like this page is missing. The cookies are right this way.
        </p>
        <div className="mx-auto mt-8 flex max-w-md flex-col justify-center gap-3 sm:flex-row">
          <Link href="/order" className="inline-flex min-h-14 items-center justify-center rounded-full bg-[#eb2327] px-8 py-4 text-sm font-bold uppercase tracking-wide text-white hover:bg-black focus-visible:outline-black">
            Order cookies
          </Link>
          <Link href="/menu" className="inline-flex min-h-14 items-center justify-center rounded-full border-2 border-[#eb2327] px-8 py-4 text-sm font-bold uppercase tracking-wide hover:bg-white focus-visible:outline-black">
            See the menu
          </Link>
        </div>
        <Link href="/" className="mt-7 inline-flex min-h-11 items-center text-sm font-bold text-black underline underline-offset-4 focus-visible:outline-black">
          Back to home
        </Link>
      </section>
    </main>
  );
}
