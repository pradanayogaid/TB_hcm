import { apiRequest } from './client';

export function getLeavesHcm() {
  return apiRequest('/api/leaves-hcm');
}

export function createLeave(payload) {
  return apiRequest('/api/leaves', { method: 'POST', body: payload });
}

export function decideLeave(id, status) {
  return apiRequest(`/api/leaves/${encodeURIComponent(id)}/decision`, {
    method: 'PUT',
    body: { status },
  });
}
