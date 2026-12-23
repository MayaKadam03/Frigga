const API_BASE = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');
const TOKEN_KEY = 'applytrack_token';

export class ApiClientError extends Error {
  constructor(message, status, errors = null) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.errors = errors;
  }
}

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

async function request(path, { method = 'GET', body, headers = {}, auth = true } = {}) {
  const token = auth ? getStoredToken() : null;
  const requestHeaders = { ...headers };

  if (body !== undefined) {
    requestHeaders['Content-Type'] = 'application/json';
  }
  if (token) {
    requestHeaders.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      headers: requestHeaders,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiClientError('Cannot reach the server. Check that the API is running.', 0);
  }

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await response.json() : await response.text();

  if (!response.ok) {
    const message =
      (typeof data === 'object' && data?.message) || `Request failed with status ${response.status}`;
    const errors = typeof data === 'object' ? data?.errors || null : null;
    throw new ApiClientError(message, response.status, errors);
  }

  return typeof data === 'object' ? data.data : data;
}

export const api = {
  auth: {
    register: (payload) => request('/auth/register', { method: 'POST', body: payload, auth: false }),
    login: (payload) => request('/auth/login', { method: 'POST', body: payload, auth: false }),
    me: () => request('/auth/me'),
    updateProfile: (payload) => request('/auth/me', { method: 'PATCH', body: payload }),
  },
  applications: {
    list: (params = {}) => {
      const qs = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          qs.set(key, String(value));
        }
      });
      const suffix = qs.toString() ? `?${qs.toString()}` : '';
      return request(`/applications${suffix}`);
    },
    get: (id) => request(`/applications/${id}`),
    create: (payload) => request('/applications', { method: 'POST', body: payload }),
    update: (id, payload) => request(`/applications/${id}`, { method: 'PATCH', body: payload }),
    updateStatus: (id, status, note = '') =>
      request(`/applications/${id}/status`, { method: 'PATCH', body: { status, note } }),
    remove: (id) => request(`/applications/${id}`, { method: 'DELETE' }),
    addInterview: (id, payload) =>
      request(`/applications/${id}/interviews`, { method: 'POST', body: payload }),
    updateInterview: (id, interviewId, payload) =>
      request(`/applications/${id}/interviews/${interviewId}`, { method: 'PATCH', body: payload }),
    removeInterview: (id, interviewId) =>
      request(`/applications/${id}/interviews/${interviewId}`, { method: 'DELETE' }),
    analytics: () => request('/applications/analytics/summary'),
    exportCsv: async () => {
      const token = getStoredToken();
      const response = await fetch(`${API_BASE}/applications/export/csv`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!response.ok) {
        throw new ApiClientError('Failed to export CSV file', response.status);
      }
      return response.blob();
    },
  },
};
