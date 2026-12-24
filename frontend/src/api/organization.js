import { apiRequest } from './client';

export function getOrganization() {
  return apiRequest('/api/organization');
}

export function saveDepartment(payload, id) {
  return apiRequest(id ? `/api/departments/${encodeURIComponent(id)}` : '/api/departments', {
    method: id ? 'PUT' : 'POST',
    body: payload,
  });
}

export function savePosition(payload, id) {
  return apiRequest(id ? `/api/positions/${encodeURIComponent(id)}` : '/api/positions', {
    method: id ? 'PUT' : 'POST',
    body: payload,
  });
}

export function saveJobDescription(id, payload) {
  return apiRequest(`/api/positions/${encodeURIComponent(id)}/jobdesc`, {
    method: 'PUT',
    body: payload,
  });
}

export function saveApprovalFlow(id, payload) {
  return apiRequest(`/api/approval-flows/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: payload,
  });
}
