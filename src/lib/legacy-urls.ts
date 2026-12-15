const shipping = '/shop/shipping';

const legacyPages: Record<string, string> = {
  '/product/cookie-chunki-chip': '/product/cookie-chocolate-chip',
  '/s/gift-cards': '/gift-cards',
  '/s/order': '/order',
  '/jobs': '/careers',
  '/donation-requests': '/contact',
};

const legacyCategories: Record<string, string> = {
  'online-ordering': '/order',
  catering: '/catering',
  'nationwide-shipping': shipping,
  'cookie-boxes-shipped': shipping,
  'gift-boxes': shipping,
  shipping,
  boxes: '/shop/cookie-boxes',
  'chunki-chip': '/menu',
  cookies: '/menu',
  all: '/menu',
};

// Square item IDs may have been reused for mystery flavors. Only map IDs with
// a confirmed, current equivalent, and match the public flavor by name.
const archivedFlavors: Record<string, string> = {
  'red-velvet-oreo-cookie-mystery-/WIBCQCGQBSE44GYUIZSEFJTE': 'cookie-red-velvet-oreo',
  's-mores-cookie-mystery-/WIBCQCGQBSE44GYUIZSEFJTE': 'cookie-smores',
  'strawberry-cheesecake-mystery-/H7FRULVDKKPOLJPV3Z2N7TC5': 'cookie-strawberry-cheesecake',
};

const legacyItems: Record<string, string> = {
  '12-cookies/V5QSMJHPYXAUQFU6YO3B53AW': 'V5QSMJHPYXAUQFU6YO3B53AW',
  'gourmet-cookie-12-pack/5OX2RU5LKKQJW2ZAAI7PYT5U': 'QVSQ63S5RNV2R345L7Y56R4M',
  IAP5P7DHKRIHVYQS2JY3UG4C: 'cookie-hersheys-brownie',
  YKWXKPWU4GKJXKW4SOOI4XGB: 'IK2OHHCEADXTF77352SDUIIU',
  L4P4BGG3IAU3STH7YYXKNY4W: 'cookie-chocolate-chip',
  PYCAM26QUPV4AIH244LRUWZJ: 'cookie-cookies-and-cream',
  '2BOYQUCCDGBAHP4XZ3HGL7JM': 'cookie-golden-oreo-birthday-cake',
};

export function legacyPath(pathname: string) {
  if (Object.hasOwn(legacyPages, pathname)) return legacyPages[pathname];
  const segments = pathname.slice(1).split('/');
  const [section, slug, id] = segments;
  if (section === 'shop' && segments.length === 3 && Object.hasOwn(legacyCategories, slug)) {
    return legacyCategories[slug];
  }
  if (section !== 'product' || segments.length < 2 || segments.length > 3) return null;
  if (id && ['chiptinis-catering', 'full-size-cookie-catering', 'crowd-pleaser-24-cookies-'].includes(slug)) {
    return '/catering';
  }
  const productId = id || slug;
  // This ID was used for both Peanut Butter Cup and Peanut Butter Chip.
  if (productId === 'HXWPQ7GLJNEKQS6GIOTYNWWG') {
    return slug === 'peanut-butter-cup-cookie' ? '/product/cookie-peanut-butter-cup' : null;
  }
  const originalPath = `${slug}/${id}`;
  if (id && Object.hasOwn(archivedFlavors, originalPath)) return '/flavor-archive#' + archivedFlavors[originalPath];
  if (id && Object.hasOwn(legacyItems, originalPath)) return '/product/' + legacyItems[originalPath];
  if (Object.hasOwn(legacyItems, productId)) return '/product/' + legacyItems[productId];

  return null;
}

export const squareParameters = ['si', 'cs', 'cst', 'cp', 'sa', 'sbp', 'q', 'category_id'];
