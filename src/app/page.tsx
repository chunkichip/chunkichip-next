import { withSocial } from '@/lib/social';
import type { Metadata } from 'next';
import HomePage from './HomePage';
import {getPublicCatalog} from '@/lib/seo-catalog';
export const revalidate=300;
const business = {
  "@context": "https://schema.org",
  "@type": [
    "LocalBusiness",
    "Bakery"
  ],
  "name": "Chunki Chip Cookies",
  "image": "https://chunkichip.com/share/home",
  "@id": "https://chunkichip.com/#milford",
  "url": "https://chunkichip.com/",
  "telephone": "+16035548571",
  "hasMap": "https://www.google.com/maps/search/?api=1&query=Chunki+Chip+Cookies%2C+183+Elm+St+Unit+8%2C+Milford+NH+03055&query_place_id=ChIJqYTlQgXL44kRrKF__H_Au4E",
  "address": {
    "@type": "PostalAddress",
    "streetAddress": "183 Elm St Unit 8",
    "addressLocality": "Milford",
    "addressRegion": "NH",
    "postalCode": "03055",
    "addressCountry": "US"
  },
  "makesOffer": [
    {
      "@type": "Offer",
      "name": "Cookie shop"
    },
    {
      "@type": "Offer",
      "name": "Bakery"
    },
    {
      "@type": "Offer",
      "name": "Dessert shop"
    }
  ],
  "geo": {
    "@type": "GeoCoordinates",
    "latitude": 42.838577199999996,
    "longitude": -71.6650161
  },
  "description": "Fresh-baked cookies in Milford, New Hampshire, with weekly flavors, cookie boxes, catering, and nationwide shipping."
};
export const metadata: Metadata = withSocial({
  title: 'Chunki Chip Cookies | Cookie Shop in Milford, NH',
  description: 'Visit Chunki Chip Cookies at 183 Elm St, Unit 8 in Milford, NH. Shop weekly cookie flavors, order pickup, explore catering, or ship a cookie box nationwide.',
  alternates: { canonical: '/' },
  openGraph: { title: 'Chunki Chip Cookies | Milford, NH', description: 'Fresh-baked cookies, weekly flavors, catering, and nationwide shipping from Milford, New Hampshire.', url: 'https://chunkichip.com/', images: [{ url: '/share/home', alt: 'Chunki Chip Cookies in Milford, NH' }], type: 'website' },
}, 'home');
export default async function Page() {
  const products=await getPublicCatalog();
  return <><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(business).replace(/</g, '\\u003c') }} /><HomePage initialProducts={products || []}/></>;
}
