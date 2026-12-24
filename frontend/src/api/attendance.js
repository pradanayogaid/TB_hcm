import { apiRequest } from './client';

export function getAttendance(month) {
  const query = month ? `?month=${encodeURIComponent(month)}` : '';
  return apiRequest(`/api/attendance${query}`);
}

export function getAnnualAttendance(year) {
  return apiRequest(`/api/attendance/annual?year=${encodeURIComponent(year)}`);
}

export function clockAttendance(payload = {}) {
  return apiRequest('/api/attendance/clock', { method: 'POST', body: payload });
}

export function saveShift(payload, id) {
  return apiRequest(id ? `/api/shifts/${encodeURIComponent(id)}` : '/api/shifts', {
    method: id ? 'PUT' : 'POST',
    body: payload,
  });
}

export function assignShift(payload) {
  return apiRequest('/api/shift-assign', { method: 'POST', body: payload });
}

export function saveLocation(payload, id) {
  return apiRequest(id ? `/api/locations/${encodeURIComponent(id)}` : '/api/locations', {
    method: id ? 'PUT' : 'POST',
    body: payload,
  });
}

export function createLocationRequest(payload) {
  return apiRequest('/api/location-requests', { method: 'POST', body: payload });
}

export function decideLocationRequest(id, payload) {
  return apiRequest(`/api/location-requests/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: payload,
  });
}

export function createCorrection(payload) {
  return apiRequest('/api/corrections', { method: 'POST', body: payload });
}

export function decideCorrection(id, status) {
  return apiRequest(`/api/corrections/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: { status },
  });
}

export function updateCorrectionReason(id, reason) {
  return apiRequest(`/api/corrections/${encodeURIComponent(id)}/reason`, {
    method: 'PUT',
    body: { reason },
  });
}

export function deleteAttendance(id) {
  return apiRequest(`/api/attendances/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export function deleteLocation(id) {
  return apiRequest(`/api/locations/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export function deleteCorrection(id) {
  return apiRequest(`/api/corrections/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export function savePayrollInput(payload) {
  return apiRequest('/api/attendance/payroll-inputs', { method: 'PUT', body: payload });
}
