import { request } from './api.js';

export async function getVacancies() {
  const rows = await request('/vacancies');
  return Array.isArray(rows) ? rows : [];
}
export const getAccount = () => request('/me', { authenticated: true });
export const getApplications = () => request('/applications/mine', { authenticated: true });
export const profileComplete = user => {
  const profile = user?.profile || {};
  return ['phone', 'dob', 'city', 'edu', 'school', 'major', 'exp'].every(key => String(profile[key] || '').trim())
    && Boolean(profile.has_cv);
};
export async function submitApplication(code) {
  return request('/applications', {
    method: 'POST', authenticated: true, body: { vacancy_code: code },
  });
}
