import { API_BASE_URL } from './config.js';
import { getToken } from './session.js';

export async function request(path, { method = 'GET', body, authenticated = false, responseType = 'json' } = {}) {
  const headers = { Accept: responseType === 'text' ? 'text/html' : 'application/json' };
  if (authenticated) {
    const token = getToken();
    if (!token) throw new Error('Silakan masuk terlebih dahulu.');
    headers.Authorization = 'Bearer ' + token;
  }
  const isForm = body instanceof FormData;
  if (body && !isForm) headers['Content-Type'] = 'application/json';
  const response = await fetch(API_BASE_URL + path, {
    method, headers, credentials: 'omit',
    body: body ? (isForm ? body : JSON.stringify(body)) : undefined,
  });
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    const error = new Error(Object.values(data.errors || {}).flat()[0] || data.message || 'Permintaan gagal (' + response.status + ').');
    error.status = response.status;
    throw error;
  }
  if (response.status === 204) return {};
  return responseType === 'text' ? response.text() : response.json();
}
