import { withSocial } from '@/lib/social';
import type { Metadata } from 'next';
import HomePage from './HomePage';
import {getPublicCatalog} from '@/lib/seo-catalog';
import { connection } from 'next/server';
import { MilfordSchema } from '@/components/MilfordSchema';
export const metadata: Metadata = withSocial({
  title: 'Chunki Chip Cookies | Cookie Shop in Milford, NH',
  description: 'Visit Chunki Chip Cookies at 183 Elm St, Unit 8 in Milford, NH. Shop weekly cookie flavors, order pickup, explore catering, or ship a cookie box nationwide.',
  alternates: { canonical: '/' },
  openGraph: { title: 'Chunki Chip Cookies | Milford, NH', description: 'Fresh-baked cookies, weekly flavors, catering, and nationwide shipping from Milford, New Hampshire.', url: 'https://chunkichip.com/', images: [{ url: '/share/home', alt: 'Chunki Chip Cookies in Milford, NH' }], type: 'website' },
}, 'home');
export default async function Page() {
  await connection();
  const products = await getPublicCatalog();
  return <><MilfordSchema/><HomePage initialProducts={products || []}/></>;
}
