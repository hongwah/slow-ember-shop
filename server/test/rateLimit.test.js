import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRateLimiter } from '../src/middleware/rateLimit.js';

// A tiny stand-in for Express's response object.
function fakeResponse() {
  return {
    statusCode: 200,
    headers: {},
    body: null,
    set(name, value) {
      this.headers[name] = value;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
    },
  };
}

test('requests over the limit get status 429', () => {
  const limit = createRateLimiter({ windowMs: 60_000, max: 2, message: 'Slow down' });
  const req = { ip: '1.2.3.4' };
  let passed = 0;

  for (let i = 0; i < 3; i += 1) {
    const res = fakeResponse();
    limit(req, res, () => {
      passed += 1;
    });
    if (i === 2) {
      assert.equal(res.statusCode, 429);
      assert.deepEqual(res.body, { error: 'Slow down' });
      assert.ok(Number(res.headers['Retry-After']) > 0);
    }
  }

  assert.equal(passed, 2);
});

test('each IP address has its own count', () => {
  const limit = createRateLimiter({ windowMs: 60_000, max: 1, message: 'Slow down' });
  let passed = 0;
  const next = () => {
    passed += 1;
  };

  limit({ ip: '1.1.1.1' }, fakeResponse(), next);
  limit({ ip: '2.2.2.2' }, fakeResponse(), next);

  assert.equal(passed, 2);
});
