import { apiRequest } from './client';

export function getVacancies() {
  return apiRequest('/api/recruitment-vacancies');
}

export function saveVacancy(payload, id) {
  return apiRequest(
    id ? `/api/recruitment-vacancies/${encodeURIComponent(id)}` : '/api/recruitment-vacancies',
    { method: id ? 'PUT' : 'POST', body: payload }
  );
}

export function getApplicants() {
  return apiRequest('/api/recruitment-applicants');
}

export function createApplicant(payload) {
  return apiRequest('/api/recruitment-applicants', { method: 'POST', body: payload });
}

export function updateApplicantStage(id, stage) {
  return apiRequest(`/api/recruitment-applicants/${encodeURIComponent(id)}/stage`, {
    method: 'PUT',
    body: { stage },
  });
}

export function importApplicants(formData) {
  return apiRequest('/api/recruitment-applicants/import', { method: 'POST', body: formData });
}

export function getOfferingLetters() {
  return apiRequest('/api/offering-letters');
}

export function createOfferingLetter(payload) {
  return apiRequest('/api/offering-letters', { method: 'POST', body: payload });
}

export function sendOfferingLetter(id) {
  return apiRequest(`/api/offering-letters/${encodeURIComponent(id)}/send`, { method: 'POST' });
}

export function deleteOfferingLetter(id) {
  return apiRequest(`/api/offering-letters/${encodeURIComponent(id)}`, { method: 'DELETE' });
}
