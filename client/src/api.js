// Every call to the back end goes through this file.
// In development VITE_API_URL is empty, so requests go to /api on the same
// address and Vite forwards them to Express (see vite.config.js).
const BASE_URL = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');

export class ApiError extends Error {
  constructor(message, status, details) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

async function request(path, { method = 'GET', body, token, signal } = {}) {
  const headers = {};
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    });
  } catch (error) {
    if (error.name === 'AbortError') {
      throw error;
    }
    throw new ApiError('Cannot reach the server. Please check that it is running and try again.', 0);
  }

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(data?.error ?? `Request failed (${response.status}).`, response.status, data?.details);
  }
  return data;
}

export const api = {
  getProducts(roast, signal) {
    const query = roast && roast !== 'all' ? `?roast=${encodeURIComponent(roast)}` : '';
    return request(`/api/products${query}`, { signal });
  },

  createOrder(order) {
    return request('/api/orders', { method: 'POST', body: order });
  },

  login(email, password) {
    return request('/api/auth/login', { method: 'POST', body: { email, password } });
  },

  getAdminSummary(token, signal) {
    return request('/api/admin/summary', { token, signal });
  },

  getAdminOrders(token, status, signal) {
    const query = status && status !== 'all' ? `?status=${encodeURIComponent(status)}` : '';
    return request(`/api/admin/orders${query}`, { token, signal });
  },

  updateOrderStatus(token, orderId, status) {
    return request(`/api/admin/orders/${orderId}/status`, { method: 'PATCH', token, body: { status } });
  },
};
