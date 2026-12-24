import { apiRequest } from './client';

export function getSalary(periodId) {
  const query = periodId ? `?period=${encodeURIComponent(periodId)}` : '';
  return apiRequest(`/api/salary${query}`);
}

export function getPayrollItem(itemId) {
  return apiRequest(`/api/payroll-items/${encodeURIComponent(itemId)}`);
}

export function getMyPayslips() {
  return apiRequest('/api/my-payslips');
}

export function createPayrollPeriod(payload) {
  return apiRequest('/api/payroll-periods', { method: 'POST', body: payload });
}

export function calculatePayrollPeriod(periodId) {
  return apiRequest(`/api/payroll-periods/${encodeURIComponent(periodId)}/calculate`, { method: 'POST' });
}

export function createPayrollBatch(periodId) {
  return apiRequest(`/api/payroll-periods/${encodeURIComponent(periodId)}/batch`, { method: 'POST' });
}

export function confirmPayrollPayments(periodId, payload) {
  return apiRequest(`/api/payroll-periods/${encodeURIComponent(periodId)}/payments`, {
    method: 'POST',
    body: payload,
  });
}

export function getPayrollBatches() {
  return apiRequest('/api/payroll-batches');
}

export function decidePayrollBatch(batchId, approve = true) {
  return apiRequest(`/api/payroll-batches/${encodeURIComponent(batchId)}/decision`, {
    method: 'PUT',
    body: { approve },
  });
}

export function postPayrollBatchMock(batchId) {
  return apiRequest(`/api/payroll-batches/${encodeURIComponent(batchId)}/post-mock`, { method: 'POST' });
}

export function getSalaryAdjustments() {
  return apiRequest('/api/salary-adjustments');
}

export function createSalaryAdjustment(payload) {
  return apiRequest('/api/salary-adjustments', { method: 'POST', body: payload });
}

export function decideSalaryAdjustment(adjustmentId, status) {
  return apiRequest(`/api/salary-adjustments/${encodeURIComponent(adjustmentId)}/decision`, {
    method: 'PUT',
    body: { status },
  });
}

export function getPayrollSettings() {
  return apiRequest('/api/payroll-settings');
}

export function updatePayrollSettings(settings) {
  return apiRequest('/api/payroll-settings', { method: 'PUT', body: { settings } });
}

export function updateBpjsMembership(employeeId, bpjsTkMember) {
  return apiRequest(`/api/employees/${encodeURIComponent(employeeId)}/bpjs-membership`, {
    method: 'PUT',
    body: { bpjs_tk_member: bpjsTkMember },
  });
}
