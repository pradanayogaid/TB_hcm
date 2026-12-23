export const $ = selector => document.querySelector(selector);
export const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]);
export const formatDate = value => {
  if (!value) return '-';
  const date = new Date(String(value).slice(0, 10) + 'T00:00:00');
  return Number.isNaN(date.getTime()) ? '-' : new Intl.DateTimeFormat('id-ID', {
    day: 'numeric', month: 'long', year: 'numeric',
  }).format(date);
};
export function message(element, text, kind = 'er') {
  element.className = 'msg show ' + kind;
  element.textContent = text;
}
export const lines = value => Array.isArray(value) ? value : String(value || '').split(/\r?\n/).map(s => s.trim()).filter(Boolean);
