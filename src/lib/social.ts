import type { Metadata } from 'next';

// Static share cards are built with the site, not generated on customer requests.
export const sharePages: Record<string, { title: string; subtitle: string; photo?: string }> = {
  order: { title: 'HOW ARE YOU GETTING CHUNKI?', subtitle: 'Pickup. Delivery. Fresh cookies, your way.' },
  home: { title: 'GOOD COOKIES. GREAT TASTE.', subtitle: 'Fresh cookies. Weekly flavors. Milford, NH.' },
  menu: { title: 'FIND YOUR NEXT FAVORITE.', subtitle: 'Build your Chunki Chip cookie box.' },
  hoodies: { title: 'CHUNKI CHIP HOODIES', subtitle: 'XS to 3XL. Order online for Milford pickup.', photo: 'hoodie-front.webp' },
  catering: { title: 'COOKIES FOR YOUR CREW.', subtitle: 'Full-size cookies, Chiptinis and frosting dips.' },
  'gift-cards': { title: 'GIVE SOME GOOD TASTE.', subtitle: 'Chunki Chip digital gift cards.' },
  rewards: { title: 'YOUR COOKIES. YOUR PERKS.', subtitle: 'Explore Chunki Chip rewards.' },
  shipping: { title: 'CHUNKI, SHIPPED.', subtitle: 'Cookie boxes delivered nationwide.', photo: 'open-shipping-box.webp' },
  thanksgiving: { title: 'THANKSGIVING PLATTERS', subtitle: 'Holiday cookies from Chunki Chip.', photo: 'thanksgiving-platter-main.webp' },
  'flavor-archive': { title: 'THE FLAVOR ARCHIVE', subtitle: 'Past favorites. Future cravings.' },
  contact: { title: 'COME FIND US.', subtitle: '183 Elm St, Unit 8. Milford, New Hampshire.' },
  careers: { title: 'JOIN THE CHUNKI CREW.', subtitle: 'Explore careers at Chunki Chip.' },
  reviews: { title: 'WHAT COOKIE PEOPLE SAY.', subtitle: 'Chunki Chip customer reviews.' },
  press: { title: 'CHUNKI CHIP IN THE NEWS', subtitle: 'Stories, features and press inquiries.' },
  faq: { title: 'GOT COOKIE QUESTIONS?', subtitle: 'Ordering, pickup, shipping and more.' },
  'allergy-notice': { title: 'ALLERGY INFORMATION', subtitle: 'Know before you order.' },
  privacy: { title: 'PRIVACY POLICY', subtitle: 'How Chunki Chip handles your information.' },
  terms: { title: 'TERMS & CONDITIONS', subtitle: 'Information about using our website.' },
  refunds: { title: 'REFUNDS & ORDER HELP', subtitle: 'Help with your Chunki Chip order.' },
  'intellectual-property': { title: 'OUR BRAND & CREATIVE WORK', subtitle: 'Chunki Chip intellectual property information.' },
};

export function withSocial(metadata: Metadata, slug: string): Metadata {
  const card = sharePages[slug] ? slug : 'home';
  const title = typeof metadata.title === 'string' ? metadata.title : 'Chunki Chip';
  const description = metadata.description || sharePages[card].subtitle;
  const image = { url: `https://chunkichip.com/share/${card}`, width: 1200, height: 630, alt: `${title} preview` };
  const canonical = metadata.alternates?.canonical;
  const url = typeof canonical === 'string' ? new URL(canonical, 'https://chunkichip.com').href : undefined;
  return { ...metadata,
    openGraph: { ...metadata.openGraph, title, description, siteName: 'Chunki Chip', type: 'website', url: metadata.openGraph?.url || url, images: [image] },
    twitter: { card: 'summary_large_image', title, description, images: [image.url] },
  };
}
