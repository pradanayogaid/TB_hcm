import { apiRequest } from './client';

export function getAccounts() {
  return apiRequest('/api/accounts');
}

export function createAccount(payload) {
  return apiRequest('/api/accounts', { method: 'POST', body: payload });
}

export function updateAccount(id, payload) {
  return apiRequest(`/api/accounts/${encodeURIComponent(id)}`, { method: 'PUT', body: payload });
}

export function disableAccount(id) {
  return apiRequest(`/api/accounts/${encodeURIComponent(id)}/disable`, { method: 'POST', body: {} });
}

export function activateAccount(id) {
  return apiRequest(`/api/accounts/${encodeURIComponent(id)}/activate`, { method: 'POST', body: {} });
}
