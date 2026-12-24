export type FulfillmentProduct = {
  id?: string;
  name: string;
  description?: string;
  isBox?: boolean;
};

export type CatalogFlavor = {
  id: string;
  name: string;
  description?: string;
  imageUrl?: string | null;
  priceAmount?: number;
  price?: string;
  soldOut?: boolean;
  thisWeekOnly?: boolean;
};

export type CatalogFlavorProduct = FulfillmentProduct & {
  id: string;
  description?: string;
  imageUrl?: string | null;
  modifierSets?: { modifiers?: CatalogFlavor[] }[];
};

export function isInPersonCookieBox(product: FulfillmentProduct) {
  return /^\d+\s+cookie\s+box$/i.test(product.name.trim());
}

export function isSantaBucket(product: { id?: string }) {
  return product.id === 'OEZGEIX2NON55DIVRQIOI6T5';
}

export function isChiptiniCup(product: { id?: string }) {
  return product.id === '7K62HG3OGONJ6QWEB4XZTMIO';
}

export function isChiptiniAssortment(product: { id?: string }) {
  return isSantaBucket(product) || isChiptiniCup(product) || product.id === 'BBSPRW3G4KXSV6EBZZG2J5KX';
}

export function isPickupProduct(product: FulfillmentProduct & { id: string }) {
  return isInPersonCookieBox(product) || isChiptiniAssortment(product);
}

export function isInternalPackaging(product: FulfillmentProduct) {
  return /^extra\s+box$/i.test(product.name.trim());
}

export function isShippingOnlyProduct(product: FulfillmentProduct) {
  if (isChiptiniAssortment(product) || isInPersonCookieBox(product) || isInternalPackaging(product)) return false;
  return Boolean(product.isBox || /\bbox\b/i.test(`${product.name} ${product.description || ''}`));
}

export function getWeeklyFlavors(products: CatalogFlavorProduct[], includeSoldOut = false) {
  const cookieItems = products.filter((product) =>
    !product.isBox && !isShippingOnlyProduct(product) && !isInternalPackaging(product)
      && !/\b(chiptini|milk|drink|gift\s*card|catering)\b/i.test(product.name),
  );
  const uniqueFlavors = new Map<string, CatalogFlavor>();

  products.filter(isInPersonCookieBox).forEach((box) => {
    (box.modifierSets || []).forEach((set) => {
      (set.modifiers || []).forEach((modifier) => {
        const key = modifier.name.toLowerCase().replace(/[^a-z0-9]/g, '');
        if (!key || uniqueFlavors.has(key) || (!includeSoldOut && modifier.soldOut)) return;
        const matchingItem = cookieItems.find((item) =>
          item.name.toLowerCase().replace(/[^a-z0-9]/g, '') === key,
        );
        uniqueFlavors.set(key, {
          ...modifier,
          description: modifier.description || matchingItem?.description || 'Fresh-baked, oversized 7.2 oz cookie. Made in small batches in Milford, New Hampshire.',
          imageUrl: modifier.imageUrl || matchingItem?.imageUrl || null,
        });
      });
    });
  });

  return [...uniqueFlavors.values()];
}

export function flavorPageId(name: string) {
  return 'cookie-' + name.toLowerCase().replace(/&/g, ' and ')
    .replace(/[’'®™]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

export function productPath(id: string) {
  return '/product/' + encodeURIComponent(id);
}
