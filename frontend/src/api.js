export const API_BASE = 'http://127.0.0.1:8000/api';

function getToken() {
  return localStorage.getItem('stockify_token');
}

async function request(path, options = {}) {
  const headers = {
    Accept: 'application/json',
    ...options.headers,
  };

  if (getToken()) {
    headers.Authorization = `Bearer ${getToken()}`;
  }

  if (options.body && !(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const result = await response.json().catch(() => ({
    success: false,
    message: 'Respons server tidak dapat diproses.',
  }));

  if (!response.ok || result.success === false) {
    const error = new Error(result.message || 'Permintaan gagal.');
    error.status = response.status;
    error.errors = result.errors || {};
    throw error;
  }

  return result;
}

export const api = {
  login: (email, password) => request('/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  }),
  logout: () => request('/logout', { method: 'POST' }),
  me: () => request('/me'),
  items: {
    list: () => request('/items'),
    create: (data) => request('/items', { method: 'POST', body: JSON.stringify(data) }),
    update: (id, data) => request(`/items/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    remove: (id) => request(`/items/${id}`, { method: 'DELETE' }),
  },
  categories: {
    list: () => request('/categories'),
    create: (data) => request('/categories', { method: 'POST', body: JSON.stringify(data) }),
    update: (id, data) => request(`/categories/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    remove: (id) => request(`/categories/${id}`, { method: 'DELETE' }),
  },
  transactions: {
    list: () => request('/stock-transactions'),
    create: (data) => request('/stock-transactions', { method: 'POST', body: JSON.stringify(data) }),
  },
  activityLogs: {
    list: () => request('/activity-logs'),
  },
};
