import { apiRequest } from './client';

export function getMe() {
  return apiRequest('/api/me');
}

export function login(email, password) {
  return apiRequest('/api/login', {
    method: 'POST',
    body: { email: String(email || '').trim(), password },
  });
}

export function logout() {
  return apiRequest('/api/logout', { method: 'POST' });
}
