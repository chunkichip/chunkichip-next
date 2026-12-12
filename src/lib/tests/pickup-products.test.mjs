import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isPickupProduct, isInPersonCookieBox, isShippingOnlyProduct, getWeeklyFlavors } from '../catalog.ts';
const bucket = { id: 'OEZGEIX2NON55DIVRQIOI6T5', name: "Santa's Chiptini Bucket ", isBox: false };
const box = { id: 'box', name: '4 Cookie Box', isBox: true, modifierSets: [{ modifiers: [{ id: 'choc', name: 'Chunki Chip' }] }] };
test('bucket is a pickup offer without becoming a box builder, shipping box, or weekly flavor', () => {
  assert.equal(isPickupProduct(bucket), true);
  assert.equal(isInPersonCookieBox(bucket), false);
  assert.equal(isShippingOnlyProduct(bucket), false);
  assert.equal(isShippingOnlyProduct({ ...bucket, description: 'A holiday gift box of mini cookies' }), false);
  assert.equal(isPickupProduct(box), true);
  assert.equal(isPickupProduct({ id: 'ship', name: 'Shipping Cookie Box', isBox: true }), false);
  assert.deepEqual(getWeeklyFlavors([box, bucket]).map(p => p.name), ['Chunki Chip']);
});
