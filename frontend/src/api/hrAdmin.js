import { apiRequest } from './client';

export function getHrAdmin() {
  return apiRequest('/api/hr-admin');
}

export function saveAnnouncement(payload, id) {
  return apiRequest(
    id ? `/api/announcements/${encodeURIComponent(id)}` : '/api/announcements',
    { method: id ? 'PUT' : 'POST', body: payload }
  );
}

export function savePolicy(payload, id) {
  return apiRequest(
    id ? `/api/policies/${encodeURIComponent(id)}` : '/api/policies',
    { method: id ? 'PUT' : 'POST', body: payload }
  );
}

export function createWarning(payload) {
  return apiRequest('/api/warnings', { method: 'POST', body: payload });
}

export function revokeWarning(id) {
  return apiRequest(`/api/warnings/${encodeURIComponent(id)}/revoke`, { method: 'PUT' });
}

export function createDisciplineRecord(payload) {
  return apiRequest('/api/discipline-records', { method: 'POST', body: payload });
}
