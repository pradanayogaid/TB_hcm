import { apiRequest } from './client';

export function getWorkforce() {
  return apiRequest('/api/workforce');
}

export function createManpowerRequest(payload) {
  return apiRequest('/api/manpower-requests', { method: 'POST', body: payload });
}

export function decideManpowerRequest(id, status) {
  return apiRequest(`/api/manpower-requests/${encodeURIComponent(id)}/decision`, {
    method: 'PUT',
    body: { status },
  });
}

export function createAssignment(payload) {
  return apiRequest('/api/assignments', { method: 'POST', body: payload });
}

export function finishAssignment(id, date) {
  return apiRequest(`/api/assignments/${encodeURIComponent(id)}/finish`, {
    method: 'PUT',
    body: { date },
  });
}

export function createEmployeeSkill(payload) {
  return apiRequest('/api/employee-skills', { method: 'POST', body: payload });
}

export function createCertificate(payload) {
  return apiRequest('/api/certificates', { method: 'POST', body: payload });
}

export function createTraining(payload) {
  return apiRequest('/api/trainings', { method: 'POST', body: payload });
}
