import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadConfig } from '../src/config.js';

const SECRET = 'a'.repeat(48);

test('loadConfig reads the settings it needs', () => {
  const config = loadConfig({
    DATABASE_URL: 'postgres://localhost/test',
    JWT_SECRET: SECRET,
    PORT: '4000',
    CLIENT_ORIGIN: 'http://localhost:5173/, https://shop.example.com',
  });

  assert.equal(config.port, 4000);
  assert.deepEqual(config.clientOrigins, ['http://localhost:5173', 'https://shop.example.com']);
  assert.equal(config.isProduction, false);
});

test('loadConfig stops when required values are missing', () => {
  assert.throws(() => loadConfig({}), /DATABASE_URL, JWT_SECRET/);
});

test('loadConfig refuses a short JWT secret', () => {
  assert.throws(
    () => loadConfig({ DATABASE_URL: 'postgres://localhost/test', JWT_SECRET: 'too-short' }),
    /at least 32 characters/
  );
});

test('loadConfig falls back to port 3000', () => {
  const config = loadConfig({ DATABASE_URL: 'postgres://localhost/test', JWT_SECRET: SECRET, PORT: 'abc' });
  assert.equal(config.port, 3000);
});
