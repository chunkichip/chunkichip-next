const { test } = require('node:test');
const assert = require('node:assert/strict');
const { pickupDate } = require('../../src/lib/pickup-date.ts');

test('Christmas Eve evening pickup stays on December 24 across UTC midnight', () => {
  for (const at of ['2026-12-24T16:00:00.000Z', '2026-12-24T23:30:00.000Z', '2026-12-25T00:00:00.000Z']) {
    assert.equal(pickupDate(at), '2026-12-24');
  }
  assert.equal(pickupDate('2026-12-25T05:00:00.000Z'), '2026-12-25');
});
test('pickup date handles Eastern daylight saving time', () => {
  assert.equal(pickupDate('2026-07-02T03:30:00.000Z'), '2026-07-01');
  assert.equal(pickupDate('2026-07-02T04:00:00.000Z'), '2026-07-02');
});
