const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const router = require('../businessHours');
test('hours retain split shifts and overnight periods, with missing days closed', () => {
  const hours = router.publicHours({ businessHours: { periods: [
    { dayOfWeek: 'FRIDAY', startLocalTime: '18:00:00', endLocalTime: '02:00:00' },
    { dayOfWeek: 'FRIDAY', startLocalTime: '11:00:00', endLocalTime: '15:00:00' },
  ] } });
  assert.equal(hours.length, 7);
  assert.deepEqual(hours[0].periods, []);
  assert.deepEqual(hours[4].periods, [{ start: '11:00:00', end: '15:00:00' }, { start: '18:00:00', end: '02:00:00' }]);
  assert.equal(router.publicHours({}), null);
});
test('public endpoint reads Square, caches requests, and excludes private location data', async t => {
  let calls = 0;
  const app = express();
  app.use(router({ square: { locations: { get: async () => { calls++; return { location: { status: 'ACTIVE', phoneNumber: 'private', businessHours: { periods: [{ dayOfWeek: 'MONDAY', startLocalTime: '11:00:00', endLocalTime: '17:00:00' }] } } }; } } }, configuredLocations: () => [{ id: 'milford', name: 'Milford', squareLocationId: 'private-id' }] }));
  const server = app.listen(0);
  t.after(() => server.close());
  const url = `http://127.0.0.1:${server.address().port}`;
  const response = await fetch(url);
  const data = await response.json();
  assert.equal(response.status, 200);
  assert.equal(data[0].hours[0].periods[0].start, '11:00:00');
  assert.ok(!JSON.stringify(data).includes('private'));
  await fetch(url);
  assert.equal(calls, 1);
});
