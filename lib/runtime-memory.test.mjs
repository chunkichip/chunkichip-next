import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { singleFlight, imageRequestGate } from './runtime-memory.js';

function response() {
  const res = new EventEmitter();
  res.status = code => { res.statusCode = code; return res; };
  res.set = () => res;
  res.end = () => res.emit('finish');
  return res;
}

test('concurrent catalog reads share work, then refresh after completion and failure', async () => {
  let calls = 0;
  const read = singleFlight(async () => { calls++; if (calls === 2) throw Error('Square unavailable'); return calls; });
  assert.deepEqual(await Promise.all([read('items'), read('items')]), [1, 1]);
  await assert.rejects(read('items'));
  assert.equal(await read('items'), 3);
});

test('different catalog queries remain independent', async () => {
  const read = singleFlight(async value => value);
  assert.deepEqual(await Promise.all([read('items', 1), read('modifiers', 2)]), [1, 2]);
});

test('image work is serial and excess queue entries fall back without caching', () => {
  const gate = imageRequestGate({ maxQueued: 1 });
  const a = response(), b = response(), c = response();
  const started = [];
  gate({}, a, () => started.push('a'));
  gate({}, b, () => started.push('b'));
  gate({}, c, () => started.push('c'));
  assert.deepEqual(started, ['a']);
  assert.equal(c.statusCode, 503);
  a.emit('finish');
  assert.deepEqual(started, ['a', 'b']);
  a.emit('close'); // Must not release the next job a second time.
  b.emit('finish');
});

test('disconnected queued requests are removed; active disconnect releases slot', () => {
  const gate = imageRequestGate();
  const a = response(), b = response(), c = response();
  const started = [];
  gate({}, a, () => started.push('a'));
  gate({}, b, () => started.push('b'));
  b.emit('close');
  gate({}, c, () => started.push('c'));
  a.emit('close');
  assert.deepEqual(started, ['a', 'c']);
  c.emit('finish');
});

test('queued image requests time out and do not run later', async () => {
  const gate = imageRequestGate({ waitMs: 5 });
  const a = response(), b = response();
  gate({}, a, () => {});
  gate({}, b, () => assert.fail('expired request ran'));
  await new Promise(resolve => setTimeout(resolve, 15));
  assert.equal(b.statusCode, 503);
  a.emit('finish');
});
