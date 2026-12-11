/* eslint-disable @typescript-eslint/no-require-imports -- The Express API uses CommonJS. */
const { createHash } = require('node:crypto');
const { readToken } = require('./curbside');

const cents = money => Number(money?.amount || 0);

function purchaseEvent(order) {
  if (!order.id || order.totalMoney?.currency !== 'USD') return null;
  const items = (order.lineItems || []).flatMap(line => {
    const quantity = Number(line.quantity);
    if (!Number.isFinite(quantity) || quantity <= 0 || line.itemType === 'GIFT_CARD') return [];
    const net = cents(line.grossSalesMoney) - cents(line.totalDiscountMoney);
    if (net < 0) return [];
    return [{
      item_id: line.catalogObjectId || 'chunki-chip-storefront',
      item_name: line.catalogObjectId ? line.name || 'Chunki Chip product' : 'Chunki Chip product',
      quantity,
      price: net / quantity / 100,
    }];
  });
  if (!items.length) return null;
  const value = Math.round(items.reduce((total, item) => total + item.quantity * item.price * 100, 0)) / 100;
  const shipping = (order.serviceCharges || [])
    .filter(charge => /shipping|shippo/i.test(charge.name || '') || / · (Nationwide Shipping|Delivery)$/.test(order.referenceId || ''))
    .reduce((total, charge) => total + cents(charge.appliedMoney || charge.amountMoney), 0);
  return {
    transaction_id: createHash('sha256').update(order.id).digest('hex'),
    currency: 'USD', value, tax: cents(order.totalTaxMoney) / 100,
    ...(shipping ? { shipping: shipping / 100 } : {}),
    items,
  };
}

function allowedOrder(order, locations) {
  const onlineReference = / · (Carry Out|Curbside Pickup|Nationwide Shipping|Delivery)$|^Holiday Platters 2026$|^Thanksgiving 2026$|^Hoodie pickup$/;
  return order && locations.some(location => location.squareLocationId === order.locationId)
    && !['CANCELED', 'DRAFT'].includes(order.state)
    && onlineReference.test(order.referenceId || '');
}

function purchaseAnalytics(square, configuredLocations) {
  return async (req, res) => {
    res.set('Cache-Control', 'no-store');
    const claims = readToken(req.body?.curbsideToken);
    const orderId = claims?.orderId || req.body?.orderId;
    if (!square || typeof orderId !== 'string' || !/^[a-z0-9_-]{18,100}$/i.test(orderId)) return res.sendStatus(404);
    try {
      const { order } = await square.orders.get({ orderId });
      if (!allowedOrder(order, configuredLocations()) || (claims && claims.locationId !== order.locationId)) {
        return res.sendStatus(404);
      }
      const ids = [...new Set((order.tenders || []).map(tender => tender.paymentId).filter(Boolean))];
      const payments = await Promise.all(ids.map(paymentId => square.payments.get({ paymentId })));
      const paid = payments.reduce((sum, { payment }) =>
        payment?.status === 'COMPLETED' && payment.orderId === order.id && payment.locationId === order.locationId &&
        payment.amountMoney?.currency === order.totalMoney?.currency
          ? sum + cents(payment.amountMoney) - cents(payment.refundedMoney)
          : sum, 0);
      if (!paid || paid < cents(order.totalMoney)) return res.sendStatus(202);
      const event = purchaseEvent(order);
      return event ? res.json(event) : res.sendStatus(404);
    } catch (error) {
      return res.sendStatus(error.statusCode === 404 ? 404 : 503);
    }
  };
}

module.exports = { purchaseAnalytics };
