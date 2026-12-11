import type { Metadata } from 'next';
import { connection } from 'next/server';
import ShoppingLanding from '@/components/ShoppingLanding';
import { withSocial } from '@/lib/social';

export const metadata: Metadata = withSocial({
  title: 'Weekly Cookie Menu | Chunki Chip Milford, NH',
  description: 'Explore this week’s cookie flavors and signature favorites. Order a cookie box for pickup or curbside in Milford, New Hampshire.',
  alternates: { canonical: '/menu' },
}, 'menu');

export default async function Page() {
  await connection();
  return <ShoppingLanding kind="menu"/>;
}
