import { apiRequest } from './client';

export function getTimesheetsHcm() {
  return apiRequest('/api/timesheets-hcm');
}

export function createTimesheet(payload) {
  return apiRequest('/api/timesheets', { method: 'POST', body: payload });
}

export function decideTimesheet(id, status) {
  return apiRequest(`/api/timesheets/${encodeURIComponent(id)}/decision`, {
    method: 'PUT',
    body: { status },
  });
}

export function createOvertime(payload) {
  return apiRequest('/api/overtimes', { method: 'POST', body: payload });
}

export function decideOvertime(id, status) {
  return apiRequest(`/api/overtimes/${encodeURIComponent(id)}/decision`, {
    method: 'PUT',
    body: { status },
  });
}

export function getOvertimeRecap() {
  return apiRequest('/api/overtime/recap');
}

export function syncPendingHcm(payload) {
  return apiRequest('/api/hcm-sync/pending', { method: 'POST', body: payload });
}
