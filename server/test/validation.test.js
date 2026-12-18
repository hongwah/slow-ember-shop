import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  validateOrderInput,
  validateLoginInput,
  validateStatusInput,
  parsePositiveInt,
  isValidSlug,
} from '../src/lib/validation.js';
import { formatOrderNumber } from '../src/lib/format.js';

const validCustomer = {
  name: '  Ali Bin Abu  ',
  email: '  Ali@Example.COM ',
  phone: '+60 12-345 6789',
  address: '12 Jalan Contoh, 68000 Ampang, Selangor',
};

test('a valid order is accepted and cleaned', () => {
  const { value, errors } = validateOrderInput({
    customer: validCustomer,
    items: [{ productId: 1, quantity: 2 }],
  });

  assert.equal(errors, null);
  assert.equal(value.customer.name, 'Ali Bin Abu');
  assert.equal(value.customer.email, 'ali@example.com');
  assert.deepEqual(value.items, [{ productId: 1, quantity: 2 }]);
});

test('repeated products are combined into one line', () => {
  const { value } = validateOrderInput({
    customer: validCustomer,
    items: [
      { productId: 3, quantity: 1 },
      { productId: 3, quantity: 2 },
      { productId: 1, quantity: 1 },
    ],
  });

  assert.deepEqual(value.items, [
    { productId: 3, quantity: 3 },
    { productId: 1, quantity: 1 },
  ]);
});

test('bad customer details are reported per field', () => {
  const { value, errors } = validateOrderInput({
    customer: { name: 'A', email: 'not-an-email', phone: 'abc', address: 'short' },
    items: [{ productId: 1, quantity: 1 }],
  });

  assert.equal(value, null);
  assert.deepEqual(Object.keys(errors).sort(), ['address', 'email', 'name', 'phone']);
});

test('an empty cart is rejected', () => {
  const { errors } = validateOrderInput({ customer: validCustomer, items: [] });
  assert.equal(errors.items, 'Your cart is empty.');
});

test('quantities must be whole numbers of at least 1', () => {
  for (const quantity of [0, -1, 1.5, '2a', null]) {
    const { errors } = validateOrderInput({ customer: validCustomer, items: [{ productId: 1, quantity }] });
    assert.ok(errors?.items, `quantity ${quantity} should be rejected`);
  }
});

test('more than 20 bags of one coffee is rejected, even when split across lines', () => {
  const { errors } = validateOrderInput({
    customer: validCustomer,
    items: [
      { productId: 1, quantity: 15 },
      { productId: 1, quantity: 6 },
    ],
  });
  assert.match(errors.items, /at most 20/);
});

test('a missing or broken body does not crash the validator', () => {
  for (const body of [undefined, null, 'text', 42, []]) {
    const { errors } = validateOrderInput(body);
    assert.ok(errors);
  }
});

test('login input: email is cleaned, password is kept as typed', () => {
  const { value, errors } = validateLoginInput({ email: ' Admin@Example.com ', password: ' secret pass ' });
  assert.equal(errors, null);
  assert.equal(value.email, 'admin@example.com');
  assert.equal(value.password, ' secret pass ');
});

test('login input: empty and very long passwords are rejected', () => {
  assert.ok(validateLoginInput({ email: 'a@b.co', password: '' }).errors.password);
  assert.ok(validateLoginInput({ email: 'a@b.co', password: 'x'.repeat(73) }).errors.password);
});

test('status must be one of the known values', () => {
  assert.deepEqual(validateStatusInput({ status: 'shipped' }).value, { status: 'shipped' });
  assert.ok(validateStatusInput({ status: 'lost' }).errors.status);
});

test('parsePositiveInt only accepts whole positive numbers', () => {
  assert.equal(parsePositiveInt('42'), 42);
  assert.equal(parsePositiveInt(7), 7);
  for (const value of ['0', '-3', '1.5', '1e3', 'abc', '', null, undefined]) {
    assert.equal(parsePositiveInt(value), null, `${value} should be rejected`);
  }
});

test('isValidSlug only accepts lowercase letters, numbers and dashes', () => {
  assert.equal(isValidSlug('morning-mist'), true);
  assert.equal(isValidSlug("x' OR 1=1 --"), false);
  assert.equal(isValidSlug(''), false);
});

test('formatOrderNumber pads the id', () => {
  assert.equal(formatOrderNumber(42), 'SE-00042');
  assert.equal(formatOrderNumber(123456), 'SE-123456');
});
