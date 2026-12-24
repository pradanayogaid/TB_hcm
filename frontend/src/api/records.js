import { apiRequest } from './client';

export function getRecords() {
  return apiRequest('/api/records');
}

export function uploadDocument(formData) {
  return apiRequest('/api/documents', { method: 'POST', body: formData });
}

export function updateDocumentStatus(id, status) {
  return apiRequest(`/api/documents/${encodeURIComponent(id)}`, { method: 'PUT', body: { status } });
}

export function deleteDocument(id) {
  return apiRequest(`/api/documents/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export function createContract(payload) {
  return apiRequest('/api/contracts', { method: 'POST', body: payload });
}

export function createHistory(payload) {
  return apiRequest('/api/histories', { method: 'POST', body: payload });
}

export function createProcess(payload) {
  return apiRequest('/api/processes', { method: 'POST', body: payload });
}

export function updateProcessChecklist(id, done) {
  return apiRequest(`/api/processes/${encodeURIComponent(id)}`, { method: 'PUT', body: { done } });
}

export function rescheduleProcess(id, date) {
  return apiRequest(`/api/processes/${encodeURIComponent(id)}/date`, { method: 'PUT', body: { date } });
}

export function cancelProcess(id) {
  return apiRequest(`/api/processes/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export function getPaklarings() {
  return apiRequest('/api/paklarings');
}

export function createPaklaring(payload) {
  return apiRequest('/api/paklarings', { method: 'POST', body: payload });
}

export function sendPaklaring(id, recipientEmail) {
  return apiRequest(`/api/paklarings/${encodeURIComponent(id)}/send`, {
    method: 'PUT',
    body: { recipient_email: recipientEmail },
  });
}

export function deletePaklaring(id) {
  return apiRequest(`/api/paklarings/${encodeURIComponent(id)}`, { method: 'DELETE' });
}
