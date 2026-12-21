import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startOrderCleanup } from '../src/orderCleanup.js';

const quietLogger = { log() {}, error() {} };

test('order cleanup deletes old orders right away', async () => {
  const calls = [];
  const pool = { query: async (sql, params) => { calls.push({ sql, params }); return { rowCount: 2 }; } };

  const stop = startOrderCleanup({ pool, days: 7, logger: quietLogger });
  await new Promise((resolve) => setImmediate(resolve));
  stop();

  assert.equal(calls.length, 1);
  assert.match(calls[0].sql, /DELETE FROM orders/);
  assert.deepEqual(calls[0].params, [7]);
});

test('order cleanup does nothing when it is turned off', () => {
  let called = false;
  const pool = { query: async () => { called = true; return { rowCount: 0 }; } };

  const stop = startOrderCleanup({ pool, days: 0, logger: quietLogger });
  stop();

  assert.equal(called, false);
});

test('a failed cleanup is logged, not thrown', async () => {
  const errors = [];
  const pool = { query: async () => { throw new Error('connection lost'); } };

  const stop = startOrderCleanup({ pool, days: 7, logger: { log() {}, error: (message) => errors.push(message) } });
  await new Promise((resolve) => setImmediate(resolve));
  stop();

  assert.equal(errors.length, 1);
  assert.match(errors[0], /connection lost/);
});
