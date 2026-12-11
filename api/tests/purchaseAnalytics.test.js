/* eslint-disable @typescript-eslint/no-require-imports -- The Express API uses CommonJS. */
const test = require('node:test');
const assert = require('node:assert/strict');
const { purchaseAnalytics } = require('../purchaseAnalytics');

test('purchase tracking requires paid Square orders and returns merchandise value without buyer details', async () => {
  const money = amount => ({ amount: BigInt(amount), currency: 'USD' });
  const order = {
    id: 'ABCDEF1234567890abcdef', locationId: 'MILFORD', referenceId: 'Milford · Carry Out', state: 'OPEN',
    tenders: [{ paymentId: 'one' }, { paymentId: 'two' }, { paymentId: 'one' }],
    totalMoney: money(1800), totalTaxMoney: money(200), ticketName: 'Private buyer name',
    lineItems: [{ name: '4 Cookie Box', catalogObjectId: 'box', quantity: '2', grossSalesMoney: money(2000), totalDiscountMoney: money(400) }],
  };
  const payment = { status: 'COMPLETED', orderId: order.id, locationId: order.locationId, amountMoney: money(900) };
  const handler = purchaseAnalytics({
    orders: { get: async () => ({ order }) },
    payments: { get: async () => ({ payment }) },
  }, () => [{ squareLocationId: 'MILFORD' }]);
  async function submit(orderId) {
    const res = { set() {}, sendStatus(status) { this.status = status; }, json(body) { this.body = body; } };
    await handler({ body: { orderId } }, res);
    return res;
  }
  const confirmed = (await submit(order.id)).body;
  assert.equal(confirmed.value, 16);
  assert.equal(confirmed.tax, 2);
  assert.deepEqual(confirmed.items, [{ item_id: 'box', item_name: '4 Cookie Box', quantity: 2, price: 8 }]);
  assert.equal(confirmed.transaction_id, (await submit(order.id)).body.transaction_id);
  assert.ok(!JSON.stringify(confirmed).includes('Private buyer'));
  payment.status = 'APPROVED';
  assert.equal((await submit(order.id)).status, 202);
  order.referenceId = 'DoorDash';
  assert.equal((await submit(order.id)).status, 404);
  assert.equal((await submit('forged')).status, 404);
});
