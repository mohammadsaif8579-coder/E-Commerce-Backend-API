const API_BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3000').replace(/\/$/, '');

async function requestJson(path, options = {}) {
  const token = localStorage.getItem('auth-token');
  const headers = {
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error('The server returned an invalid response.');
  }

  if (!response.ok) {
    throw new Error(data.message || 'The request could not be completed.');
  }

  return data;
}

export function getJson(path) {
  return requestJson(path);
}

export function postJson(path, payload) {
  return requestJson(path, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: payload,
  });
}

export function putJson(path, payload) {
  return requestJson(path, { method: 'PUT', body: payload });
}

export function patchJson(path, payload) {
  return requestJson(path, { method: 'PATCH', body: payload });
}

export function deleteJson(path) {
  return requestJson(path, { method: 'DELETE' });
}
