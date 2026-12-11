import type { Metadata } from 'next';
import { connection } from 'next/server';
import ShoppingLanding from '@/components/ShoppingLanding';
import { withSocial } from '@/lib/social';

export const metadata: Metadata = withSocial({
  title: 'Build a Cookie Box for Milford Pickup | Chunki Chip',
  description: 'Mix and match fresh-baked cookies in 1, 2, 4, 6 or 12-cookie boxes. Order pickup or curbside from Chunki Chip in Milford, NH.',
  alternates: { canonical: '/shop/cookie-boxes' },
}, 'menu');

export default async function Page() {
  await connection();
  return <ShoppingLanding kind="pickup"/>;
}
