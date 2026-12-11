import type { Metadata } from 'next';
import { connection } from 'next/server';
import ShoppingLanding from '@/components/ShoppingLanding';
import { withSocial } from '@/lib/social';

export const metadata: Metadata = withSocial({
  title: 'Shop Cookie Boxes for Nationwide Shipping | Chunki Chip',
  description: 'Shop curated and build-your-own Chunki Chip cookie boxes shipped nationwide from New Hampshire.',
  alternates: { canonical: '/shop/shipping' },
}, 'menu');

export default async function Page() {
  await connection();
  return <ShoppingLanding kind="shipping"/>;
}
