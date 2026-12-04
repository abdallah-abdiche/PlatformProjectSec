const API_BASE_URL = 'http://localhost:8000/api';

// Helper to get session token for guest cart persistence
export function getSessionToken() {
  let token = localStorage.getItem('cart_session_token');
  if (!token) {
    token = 'session_' + Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
    localStorage.setItem('cart_session_token', token);
  }
  return token;
}

export function getAuthToken() {
  return localStorage.getItem('auth_token');
}

export async function apiFetch(endpoint, options = {}) {
  const url = `${API_BASE_URL}${endpoint.startsWith('/') ? endpoint : '/' + endpoint}`;
  
  const headers = {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    'X-Session-Token': getSessionToken(),
    ...options.headers,
  };

  const authToken = getAuthToken();
  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  const response = await fetch(url, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    // Automatically purge expired or invalid auth tokens
    if (response.status === 401) {
      localStorage.removeItem('auth_token');
    }

    const errorMsg = data.message || data.error || `Request failed with status ${response.status}`;
    const error = new Error(errorMsg);
    error.status = response.status;
    error.errors = data.errors || null;
    throw error;
  }

  return data;
}

export async function withPythonApi(endpoint, options = {}, fallbackFn = null) {
  try {
    return await apiFetch(endpoint, options);
  } catch (error) {
    if (typeof fallbackFn === 'function' && (!error.status || error.status === 404 || error.status >= 500)) {
      return await fallbackFn();
    }
    throw error;
  }
}
