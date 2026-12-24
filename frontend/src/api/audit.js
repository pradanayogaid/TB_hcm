import { apiRequest } from './client';

export function getAuditLogs() {
  return apiRequest('/api/audit-logs');
}
