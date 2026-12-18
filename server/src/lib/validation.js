// Pure functions that check request data before it reaches the database.
// Each validator returns { value, errors }: `value` is the cleaned data,
// `errors` is null when everything is fine, or an object of field -> message.

export const ROAST_GROUPS = ['light', 'medium', 'dark'];
export const ORDER_STATUSES = ['pending', 'preparing', 'shipped', 'completed', 'cancelled'];

export const MAX_QUANTITY_PER_ITEM = 20;
export const MAX_ITEMS_PER_ORDER = 20;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^\+?[0-9][0-9\s-]{6,19}$/;
const SLUG_PATTERN = /^[a-z0-9-]{1,60}$/;

function cleanText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function finish(value, errors) {
  return Object.keys(errors).length > 0 ? { value: null, errors } : { value, errors: null };
}

export function parsePositiveInt(value) {
  const text = String(value ?? '').trim();
  if (!/^[0-9]+$/.test(text)) {
    return null;
  }
  const number = Number(text);
  return Number.isSafeInteger(number) && number > 0 ? number : null;
}

export function isValidSlug(value) {
  return typeof value === 'string' && SLUG_PATTERN.test(value);
}

export function validateOrderInput(body) {
  const errors = {};
  const input = isPlainObject(body) ? body : {};
  const customerInput = isPlainObject(input.customer) ? input.customer : {};

  const customer = {
    name: cleanText(customerInput.name),
    email: cleanText(customerInput.email).toLowerCase(),
    phone: cleanText(customerInput.phone),
    address: cleanText(customerInput.address),
  };

  if (customer.name.length < 2 || customer.name.length > 80) {
    errors.name = 'Please enter your name (2 to 80 characters).';
  }
  if (customer.email.length > 120 || !EMAIL_PATTERN.test(customer.email)) {
    errors.email = 'Please enter a valid email address.';
  }
  if (!PHONE_PATTERN.test(customer.phone)) {
    errors.phone = 'Please enter a valid phone number.';
  }
  if (customer.address.length < 10 || customer.address.length > 300) {
    errors.address = 'Please enter a delivery address (10 to 300 characters).';
  }

  const itemsInput = Array.isArray(input.items) ? input.items : [];
  if (itemsInput.length === 0) {
    errors.items = 'Your cart is empty.';
  } else if (itemsInput.length > MAX_ITEMS_PER_ORDER) {
    errors.items = `An order can have at most ${MAX_ITEMS_PER_ORDER} different items.`;
  }

  // Combine repeated products into one line, so { p1 x1 } + { p1 x2 } becomes { p1 x3 }.
  const quantities = new Map();
  if (!errors.items) {
    for (const item of itemsInput) {
      const productId = parsePositiveInt(isPlainObject(item) ? item.productId : null);
      const quantity = parsePositiveInt(isPlainObject(item) ? item.quantity : null);
      if (productId === null || quantity === null) {
        errors.items = 'Each item needs a valid product and a quantity of at least 1.';
        break;
      }
      quantities.set(productId, (quantities.get(productId) ?? 0) + quantity);
    }
  }

  if (!errors.items) {
    for (const quantity of quantities.values()) {
      if (quantity > MAX_QUANTITY_PER_ITEM) {
        errors.items = `You can order at most ${MAX_QUANTITY_PER_ITEM} bags of each coffee.`;
        break;
      }
    }
  }

  const items = [...quantities].map(([productId, quantity]) => ({ productId, quantity }));
  return finish({ customer, items }, errors);
}

export function validateLoginInput(body) {
  const errors = {};
  const input = isPlainObject(body) ? body : {};
  const email = cleanText(input.email).toLowerCase();
  // Passwords are not trimmed: spaces can be part of a password.
  const password = typeof input.password === 'string' ? input.password : '';

  if (!email || email.length > 120) {
    errors.email = 'Please enter your email.';
  }
  // bcrypt only uses the first 72 bytes, and a very long input could be used to slow the server down.
  if (!password || password.length > 72) {
    errors.password = 'Please enter your password.';
  }

  return finish({ email, password }, errors);
}

export function validateStatusInput(body) {
  const input = isPlainObject(body) ? body : {};
  const status = cleanText(input.status);
  if (!ORDER_STATUSES.includes(status)) {
    return finish(null, { status: `Status must be one of: ${ORDER_STATUSES.join(', ')}.` });
  }
  return finish({ status }, {});
}
