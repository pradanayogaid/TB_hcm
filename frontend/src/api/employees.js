import { apiRequest } from './client';

export function getEmployees() {
  return apiRequest('/api/employees');
}

export function getEmployee(id) {
  return apiRequest(`/api/employees/${encodeURIComponent(id)}`);
}

export function createEmployee(payload) {
  return apiRequest('/api/employees', { method: 'POST', body: payload });
}

export function updateEmployee(id, payload) {
  return apiRequest(`/api/employees/${encodeURIComponent(id)}`, { method: 'PUT', body: payload });
}

export function getEmployeePositions() {
  return apiRequest('/api/positions');
}

export function getEmployeeDraft() {
  return apiRequest('/api/employees/draft');
}

export function saveEmployeeDraft(payload) {
  return apiRequest('/api/employees/draft', { method: 'PUT', body: { payload } });
}

export function deleteEmployeeDraft() {
  return apiRequest('/api/employees/draft', { method: 'DELETE' });
}

export function importEmployees(formData) {
  return apiRequest('/api/employees/import', { method: 'POST', body: formData });
}

export function getContractReminders() {
  return apiRequest('/api/contract-reminders');
}

export function mapEmployeeFromApi(r, index = 0) {
  const pos = r.position || {};
  const dept = pos.department || {};
  return {
    _id: r.id,
    id: r.code,
    name: r.name,
    email: r.email,
    phone: r.phone || '',
    gender: r.gender || '',
    birth: r.birth_date || '',
    join: r.join_date,
    type: r.employment_type,
    status: r.status,
    contractEnd: r.contract_end || '-',
    location: r.work_location || '',
    position: pos.title || '—',
    dept: dept.name || '—',
    division: dept.division?.name || '—',
    manager: r.manager?.name || '—',
    base: Number(r.base_salary) || 0,
    bank: r.bank_account || '—',
    p: (index % 6) + 1,
  };
}
