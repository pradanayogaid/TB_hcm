/* TekBer ERP â€” Human Capital Management MVP Â· Presentasi Offline
   Seluruh data adalah SIMULASI. Tidak ada koneksi jaringan, database, atau data pribadi nyata. */
'use strict';

/* ------------------------------------------------------------------ utils */
const FMT = n => 'Rp ' + Math.round(Number(n) || 0).toLocaleString('id-ID');
const NUM = n => (Number(n) || 0).toLocaleString('id-ID');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clean = s => String(s).replace(/<[^>]*>/g, ' ');
const short = n => {
  n = Number(n) || 0;
  if (Math.abs(n) >= 1e9) return 'Rp ' + (n / 1e9).toLocaleString('id-ID', { maximumFractionDigits: 2 }) + ' M';
  if (Math.abs(n) >= 1e6) return 'Rp ' + (n / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' Jt';
  return FMT(n);
};
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const MONTHS_FULL = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const TODAY = '2026-12-07'; // fixed presentation scenario; not live attendance
const KEY = 'tekber_hcm_offline_demo_v2';
const THEME_KEY = 'tekber_hcm_theme';
const SIDEBAR_KEY = 'tekber_hcm_sidebar';

function fmtDate(iso) {
  if (!iso || iso === '-') return '-';
  const [y, m, d] = String(iso).split('-');
  if (!y || !m || !d) return iso;
  return `${+d} ${MONTHS[+m - 1]} ${y}`;
}

function fmtDateTime(value) {
  if (!value || value === '-') return '-';
  const match = String(value).match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/);
  if (!match) return fmtDate(value);
  return `${+match[3]} ${MONTHS[+match[2] - 1]} ${match[1]} Â· ${match[4]}:${match[5]}`;
}
function daysLeft(iso) {
  if (!iso || iso === '-') return null;
  const a = Date.parse(TODAY + 'T00:00:00Z');
  const b = Date.parse(iso + 'T00:00:00Z');
  if (isNaN(b)) return null;
  return Math.round((b - a) / 86400000);
}

// HCM-11: hitung sisa kontrak berdasarkan tanggal lokal perangkat.
function contractReminderDaysLeft(iso) {
  if (!iso || iso === '-') return null;
  const match = String(iso).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;

  const now = new Date();
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const end = Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));

  if (isNaN(end) || new Date(end).toISOString().slice(0, 10) !== iso) return null;
  return Math.round((end - today) / 86400000);
}
function initials(name) {
  return String(name || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0] ? w[0].toUpperCase() : '').join('');
}
function daysInclusive(a, b) {
  const s = Date.parse(a + 'T00:00:00Z'), e = Date.parse(b + 'T00:00:00Z');
  if (isNaN(s) || isNaN(e) || e < s) return 1;
  return Math.round((e - s) / 86400000) + 1;
}

/* ------------------------------------------------------------------ icons */
const ICONS = {
  layout: '<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  'user-plus': '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" y1="8" x2="19" y2="14"/><line x1="22" y1="11" x2="16" y2="11"/>',
  'user-minus': '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="22" y1="11" x2="16" y2="11"/>',
  building: '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4"/><path d="M8 6h.01M16 6h.01M12 6h.01M12 10h.01M12 14h.01M16 10h.01M16 14h.01M8 10h.01M8 14h.01"/>',
  sitemap: '<rect x="9" y="2" width="6" height="5" rx="1"/><rect x="2" y="17" width="6" height="5" rx="1"/><rect x="16" y="17" width="6" height="5" rx="1"/><path d="M12 7v4M5 17v-2a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v2"/>',
  clock: '<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/>',
  timer: '<line x1="10" y1="2" x2="14" y2="2"/><line x1="12" y1="14" x2="15" y2="11"/><circle cx="12" cy="14" r="8"/>',
  calendar: '<rect x="3" y="4" width="18" height="17" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>',
  clipboard: '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><line x1="8" y1="11" x2="16" y2="11"/><line x1="8" y1="15" x2="14" y2="15"/>',
  file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>',
  folder: '<path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  history: '<path d="M3 12a9 9 0 1 0 3-6.7"/><polyline points="3 4 3 9 8 9"/><polyline points="12 8 12 12 15 14"/>',
  briefcase: '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>',
  wallet: '<path d="M21 12V7H5a2 2 0 0 1 0-4h14v4"/><path d="M3 5v14a2 2 0 0 0 2 2h16v-5"/><path d="M18 12a2 2 0 0 0 0 4h4v-4z"/>',
  banknote: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 12h.01M18 12h.01"/>',
  chart: '<line x1="6" y1="20" x2="6" y2="15"/><line x1="12" y1="20" x2="12" y2="9"/><line x1="18" y1="20" x2="18" y2="4"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
  search: '<circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.5" y2="16.5"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 8 12 3 17 8"/><line x1="12" y1="3" x2="12" y2="15"/>',
  printer: '<polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
  'file-pdf': '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><path d="M7 17v-4h1.5a1.25 1.25 0 0 1 0 2.5H7M12 17v-4h1a2 2 0 0 1 0 4h-1M17 17v-4h3M17 15h2"/>',
  plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
  check: '<polyline points="20 6 9 17 4 12"/>',
  x: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
  alert: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
  megaphone: '<path d="m3 11 18-7v16L3 13z"/><path d="M11 13v6a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2v-5"/>',
  globe: '<circle cx="12" cy="12" r="9"/><line x1="3" y1="12" x2="21" y2="12"/><path d="M12 3a15 15 0 0 1 0 18 15 15 0 0 1 0-18z"/>',
  'map-pin': '<path d="M21 10c0 7-9 12-9 12s-9-5-9-12a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  list: '<line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/>',
  layers: '<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>',
  calculator: '<rect x="4" y="2" width="16" height="20" rx="2"/><line x1="8" y1="6" x2="16" y2="6"/><line x1="8" y1="11" x2="8" y2="11"/><line x1="12" y1="11" x2="12" y2="11"/><line x1="16" y1="11" x2="16" y2="11"/><line x1="8" y1="15" x2="8" y2="15"/><line x1="12" y1="15" x2="12" y2="15"/><line x1="16" y1="15" x2="16" y2="15"/><line x1="8" y1="19" x2="8" y2="19"/><line x1="12" y1="19" x2="12" y2="19"/><line x1="16" y1="19" x2="16" y2="19"/>',
  sliders: '<line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/>',
  'git-branch': '<line x1="6" y1="3" x2="6" y2="15"/><circle cx="18" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M18 9a9 9 0 0 1-9 9"/>',
  menu: '<line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/>',
  'more-vertical': '<circle cx="12" cy="5" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="12" cy="19" r="1"/>',
  bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/>',
  moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>',
  'chevron-left': '<polyline points="15 18 9 12 15 6"/>',
  'chevron-right': '<polyline points="9 18 15 12 9 6"/>',
  'chevron-down': '<polyline points="6 9 12 15 18 9"/>',
  'arrow-right': '<line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>',
  'arrow-left': '<line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>',
  award: '<circle cx="12" cy="8" r="6"/><path d="M8.2 13.5 7 22l5-3 5 3-1.2-8.5"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.6l-1-1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8z"/>',
  coffee: '<path d="M18 8h1a4 4 0 0 1 0 8h-1"/><path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4z"/><line x1="6" y1="1" x2="6" y2="4"/><line x1="10" y1="1" x2="10" y2="4"/><line x1="14" y1="1" x2="14" y2="4"/>',
  lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  key: '<circle cx="7.5" cy="15.5" r="4.5"/><path d="m11 12 9-9M17 6l3 3M14 9l2 2"/>',
  gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v9h14v-9M12 8v13"/><path d="M12 8H8a2.5 2.5 0 1 1 0-5c2 0 4 5 4 5zM12 8h4a2.5 2.5 0 1 0 0-5c-2 0-4 5-4 5z"/>',
  graduation: '<path d="m2 9 10-5 10 5-10 5z"/><path d="M6 11v5c3 2 9 2 12 0v-5"/><line x1="22" y1="9" x2="22" y2="14"/>',
  refresh: '<polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.5 9a9 9 0 0 1 14.9-3.4L23 10M1 14l4.6 4.4A9 9 0 0 0 20.5 15"/>',
  filter: '<polygon points="22 3 2 3 10 12.5 10 19 14 21 14 12.5 22 3"/>',
  sparkles: '<path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M19 15l.9 2.3L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.7z"/>',
  mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><polyline points="22 6 12 13 2 6"/>',
  'mail-plus': '<rect x="2" y="4" width="20" height="16" rx="2"/><polyline points="22 6 12 13 2 6"/><path d="M18 14v6M15 17h6"/>',
  whatsapp: '<path d="M476.9 161.1C435 119.1 379.2 96 319.9 96C197.5 96 97.9 195.6 97.9 318C97.9 357.1 108.1 395.3 127.5 429L96 544L213.7 513.1C246.1 530.8 282.6 540.1 319.8 540.1L319.9 540.1C442.2 540.1 544 440.5 544 318.1C544 258.8 518.8 203.1 476.9 161.1zM319.9 502.7C286.7 502.7 254.2 493.8 225.9 477L219.2 473L149.4 491.3L168 423.2L163.6 416.2C145.1 386.8 135.4 352.9 135.4 318C135.4 216.3 218.2 133.5 320 133.5C369.3 133.5 415.6 152.7 450.4 187.6C485.2 222.5 506.6 268.8 506.5 318.1C506.5 419.9 421.6 502.7 319.9 502.7zM421.1 364.5C415.6 361.7 388.3 348.3 383.2 346.5C378.1 344.6 374.4 343.7 370.7 349.3C367 354.9 356.4 367.3 353.1 371.1C349.9 374.8 346.6 375.3 341.1 372.5C308.5 356.2 287.1 343.4 265.6 306.5C259.9 296.7 271.3 297.4 281.9 276.2C283.7 272.5 282.8 269.3 281.4 266.5C280 263.7 268.9 236.4 264.3 225.3C259.8 214.5 255.2 216 251.8 215.8C248.6 215.6 244.9 215.6 241.2 215.6C237.5 215.6 231.5 217 226.4 222.5C221.3 228.1 207 241.5 207 268.8C207 296.1 226.9 322.5 229.6 326.2C232.4 329.9 268.7 385.9 324.4 410C359.6 425.2 373.4 426.5 391 423.9C401.7 422.3 423.8 410.5 428.4 397.5C433 384.5 433 373.4 431.6 371.1C430.3 368.6 426.6 367.2 421.1 364.5z"/>' ,
  phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 2 .7 2.9a2 2 0 0 1-.4 2.1L8.1 9.9a16 16 0 0 0 6 6l1.2-1.3a2 2 0 0 1 2.1-.4c.9.3 1.9.6 2.9.7a2 2 0 0 1 1.7 2z"/>',
  external: '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M21 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  info: '<circle cx="12" cy="12" r="9"/><line x1="12" y1="11" x2="12" y2="16"/><line x1="12" y1="8" x2="12.01" y2="8"/>',
  dot: '<circle cx="12" cy="12" r="3"/>'
};
function iconSvg(name) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">${ICONS[name] || ICONS.dot}</svg>`;
}
function icon(name) { return `<span class="ico">${iconSvg(name)}</span>`; }

/* ------------------------------------------------------------------- data */
const defaultData = {
  employees: [
    { id: 'EMP-001', name: 'Andi Pratama', position: 'Site Engineer', dept: 'Project', division: 'Engineering', email: 'andi.pratama@example.invalid', phone: 'DEMO-PHONE', join: '2022-03-14', type: 'Tetap', status: 'Aktif', contractEnd: '-', location: 'Cikarang', manager: 'Budi Santoso', base: 8500000, gender: 'Laki-laki', birth: '1993-05-18', npwp: 'DEMO-NPWP', bpjs: 'DEMO-BPJS', bank: 'BANK-DEMO', p: 1 },
    { id: 'EMP-002', name: 'Dian Saputra', position: 'Finance Supervisor', dept: 'Finance & Tax', division: 'Finance', email: 'dian.saputra@example.invalid', phone: 'DEMO-PHONE', join: '2021-07-01', type: 'Tetap', status: 'Aktif', contractEnd: '-', location: 'Kantor Pusat', manager: 'Rina Wijaya', base: 10500000, gender: 'Laki-laki', birth: '1990-11-02', npwp: 'DEMO-NPWP', bpjs: 'DEMO-BPJS', bank: 'BANK-DEMO', p: 2 },
    { id: 'EMP-003', name: 'Rina Wijaya', position: 'HR Manager', dept: 'People & Culture', division: 'People & Culture', email: 'rina.wijaya@example.invalid', phone: 'DEMO-PHONE', join: '2020-01-20', type: 'Tetap', status: 'Aktif', contractEnd: '-', location: 'Kantor Pusat', manager: 'Direktur Utama', base: 14000000, gender: 'Perempuan', birth: '1987-02-11', npwp: 'DEMO-NPWP', bpjs: 'DEMO-BPJS', bank: 'BANK-DEMO', p: 3 },
    { id: 'EMP-004', name: 'Budi Santoso', position: 'Project Manager', dept: 'Project', division: 'Engineering', email: 'budi.santoso@example.invalid', phone: 'DEMO-PHONE', join: '2019-09-02', type: 'Tetap', status: 'Aktif', contractEnd: '-', location: 'Cikarang', manager: 'Direktur Utama', base: 16000000, gender: 'Laki-laki', birth: '1985-08-09', npwp: 'DEMO-NPWP', bpjs: 'DEMO-BPJS', bank: 'BANK-DEMO', p: 4 },
    { id: 'EMP-005', name: 'Siti Nurhaliza', position: 'Recruiter', dept: 'People & Culture', division: 'People & Culture', email: 'siti.nurhaliza@example.invalid', phone: 'DEMO-PHONE', join: '2023-02-13', type: 'Kontrak', status: 'Aktif', contractEnd: '2027-02-12', location: 'Kantor Pusat', manager: 'Rina Wijaya', base: 7000000, gender: 'Perempuan', birth: '1996-04-21', npwp: 'DEMO-NPWP', bpjs: 'DEMO-BPJS', bank: 'BANK-DEMO', p: 5 },
    { id: 'EMP-006', name: 'Agus Setiawan', position: 'Teknisi Listrik', dept: 'Produksi', division: 'Operations', email: 'agus.setiawan@example.invalid', phone: 'DEMO-PHONE', join: '2023-05-10', type: 'Kontrak', status: 'Aktif', contractEnd: '2027-05-09', location: 'Site Surabaya', manager: 'Budi Santoso', base: 6200000, gender: 'Laki-laki', birth: '1995-12-03', npwp: 'DEMO-NPWP', bpjs: 'DEMO-BPJS', bank: 'BANK-DEMO', p: 6 },
    { id: 'EMP-007', name: 'Maya Lestari', position: 'Accounting Staff', dept: 'Finance & Tax', division: 'Finance', email: 'maya.lestari@example.invalid', phone: 'DEMO-PHONE', join: '2022-11-21', type: 'Tetap', status: 'Aktif', contractEnd: '-', location: 'Kantor Pusat', manager: 'Dian Saputra', base: 7500000, gender: 'Perempuan', birth: '1994-09-30', npwp: 'DEMO-NPWP', bpjs: 'DEMO-BPJS', bank: 'BANK-DEMO', p: 1 },
    { id: 'EMP-008', name: 'Fajar Nugroho', position: 'Electrical Engineer', dept: 'Engineering', division: 'Engineering', email: 'fajar.nugroho@example.invalid', phone: 'DEMO-PHONE', join: '2021-04-05', type: 'Tetap', status: 'Aktif', contractEnd: '-', location: 'Cikarang', manager: 'Budi Santoso', base: 9800000, gender: 'Laki-laki', birth: '1992-01-15', npwp: 'DEMO-NPWP', bpjs: 'DEMO-BPJS', bank: 'BANK-DEMO', p: 2 },
    { id: 'EMP-009', name: 'Putri Amelia', position: 'Admin HR', dept: 'People & Culture', division: 'People & Culture', email: 'putri.amelia@example.invalid', phone: 'DEMO-PHONE', join: '2024-08-01', type: 'Kontrak', status: 'Aktif', contractEnd: '2027-04-30', location: 'Kantor Pusat', manager: 'Rina Wijaya', base: 5500000, gender: 'Perempuan', birth: '1998-06-07', npwp: 'DEMO-NPWP', bpjs: 'DEMO-BPJS', bank: 'BANK-DEMO', p: 3 },
    { id: 'EMP-010', name: 'Hendra Gunawan', position: 'Supervisor Produksi', dept: 'Produksi', division: 'Operations', email: 'hendra.gunawan@example.invalid', phone: 'DEMO-PHONE', join: '2020-06-15', type: 'Tetap', status: 'Aktif', contractEnd: '-', location: 'Site Surabaya', manager: 'Budi Santoso', base: 9000000, gender: 'Laki-laki', birth: '1988-10-25', npwp: 'DEMO-NPWP', bpjs: 'DEMO-BPJS', bank: 'BANK-DEMO', p: 4 },
    { id: 'EMP-011', name: 'Lina Marlina', position: 'Payroll Staff', dept: 'Finance & Tax', division: 'Finance', email: 'lina.marlina@example.invalid', phone: 'DEMO-PHONE', join: '2024-01-08', type: 'Kontrak', status: 'Aktif', contractEnd: '2027-01-07', location: 'Kantor Pusat', manager: 'Dian Saputra', base: 6800000, gender: 'Perempuan', birth: '1997-03-19', npwp: 'DEMO-NPWP', bpjs: 'DEMO-BPJS', bank: 'BANK-DEMO', p: 5 },
    { id: 'EMP-012', name: 'Yoga Pratama', position: 'Magang Engineering', dept: 'Engineering', division: 'Engineering', email: 'yoga.pratama@example.invalid', phone: 'DEMO-PHONE', join: '2025-09-01', type: 'Magang', status: 'Aktif', contractEnd: '2026-12-31', location: 'Cikarang', manager: 'Fajar Nugroho', base: 2500000, gender: 'Laki-laki', birth: '2002-07-12', npwp: '-', bpjs: '-', bank: 'BANK-DEMO', p: 6 },
    { id: 'EMP-013', name: 'Ahmad Fauzi', position: 'QHSE Officer', dept: 'QHSE', division: 'Operations', email: 'ahmad.fauzi@example.invalid', phone: 'DEMO-PHONE', join: '2022-08-08', type: 'Tetap', status: 'Aktif', contractEnd: '-', location: 'Site Cikarang', manager: 'Budi Santoso', base: 8000000, gender: 'Laki-laki', birth: '1991-02-28', npwp: 'DEMO-NPWP', bpjs: 'DEMO-BPJS', bank: 'BANK-DEMO', p: 1 }
  ],
  departments: [
    { name: 'People & Culture', division: 'People & Culture', head: 'Rina Wijaya', count: 3, location: 'Jakarta', status: 'Aktif' },
    { name: 'Finance & Tax', division: 'Finance', head: 'Dian Saputra', count: 3, location: 'Jakarta', status: 'Aktif' },
    { name: 'Project', division: 'Engineering', head: 'Budi Santoso', count: 2, location: 'Cikarang', status: 'Aktif' },
    { name: 'Engineering', division: 'Engineering', head: 'Fajar Nugroho', count: 2, location: 'Cikarang', status: 'Aktif' },
    { name: 'Produksi', division: 'Operations', head: 'Hendra Gunawan', count: 2, location: 'Surabaya', status: 'Aktif' },
    { name: 'QHSE', division: 'Operations', head: 'Ahmad Fauzi', count: 1, location: 'Cikarang', status: 'Aktif' }
  ],
  positions: [
    { title: 'HR Manager', level: 'Manager', dept: 'People & Culture', count: 1, status: 'Aktif' },
    { title: 'Project Manager', level: 'Manager', dept: 'Project', count: 1, status: 'Aktif' },
    { title: 'Finance Supervisor', level: 'Supervisor', dept: 'Finance & Tax', count: 1, status: 'Aktif' },
    { title: 'Supervisor Produksi', level: 'Supervisor', dept: 'Produksi', count: 1, status: 'Aktif' },
    { title: 'Recruiter', level: 'Staff', dept: 'People & Culture', count: 1, status: 'Aktif' },
    { title: 'Payroll Staff', level: 'Staff', dept: 'Finance & Tax', count: 1, status: 'Aktif' },
    { title: 'Accounting Staff', level: 'Staff', dept: 'Finance & Tax', count: 1, status: 'Aktif' },
    { title: 'Admin HR', level: 'Staff', dept: 'People & Culture', count: 1, status: 'Aktif' },
    { title: 'Site Engineer', level: 'Staff', dept: 'Project', count: 1, status: 'Aktif' },
    { title: 'Electrical Engineer', level: 'Staff', dept: 'Engineering', count: 1, status: 'Aktif' },
    { title: 'Teknisi Listrik', level: 'Staff', dept: 'Produksi', count: 1, status: 'Aktif' },
    { title: 'QHSE Officer', level: 'Staff', dept: 'QHSE', count: 1, status: 'Aktif' },
    { title: 'Magang Engineering', level: 'Magang', dept: 'Engineering', count: 1, status: 'Aktif' }
  ],
  documents: [
    { emp: 'EMP-001', doc: 'KTP', no: '3174xxxx2201', uploaded: '2022-03-14', status: 'Terverifikasi' },
    { emp: 'EMP-001', doc: 'NPWP', no: 'DEMO-NPWP', uploaded: '2022-03-14', status: 'Terverifikasi' },
    { emp: 'EMP-002', doc: 'Ijazah S1', no: 'IJ-2013-00812', uploaded: '2021-07-01', status: 'Terverifikasi' },
    { emp: 'EMP-005', doc: 'Kontrak Kerja', no: 'KTR-2023-005', uploaded: '2023-02-13', status: 'Terverifikasi' },
    { emp: 'EMP-006', doc: 'Sertifikat K3', no: 'K3-2024-0119', uploaded: '2024-05-10', status: 'Perlu Perbarui' },
    { emp: 'EMP-008', doc: 'Sertifikat Kompetensi', no: 'SK-2023-0771', uploaded: '2023-08-19', status: 'Terverifikasi' },
    { emp: 'EMP-011', doc: 'Kontrak Kerja', no: 'KTR-2024-011', uploaded: '2024-01-08', status: 'Menunggu' },
    { emp: 'EMP-012', doc: 'Surat Magang', no: 'MAG-2025-012', uploaded: '2025-09-01', status: 'Terverifikasi' }
  ],
  history: [
    { emp: 'EMP-001', period: '2022 â€“ 2024', position: 'Junior Site Engineer', dept: 'Project', type: 'Penempatan', note: 'Promosi menjadi Site Engineer pada 2024.' },
    { emp: 'EMP-002', period: '2021 â€“ 2023', position: 'Accounting Staff', dept: 'Finance & Tax', type: 'Rotasi', note: 'Mutasi ke posisi Finance Supervisor.' },
    { emp: 'EMP-003', period: '2020 â€“ 2022', position: 'HR Generalist', dept: 'People & Culture', type: 'Promosi', note: 'Menjadi HR Manager sejak 2022.' },
    { emp: 'EMP-004', period: '2019 â€“ 2021', position: 'Site Manager', dept: 'Project', type: 'Promosi', note: 'Menjadi Project Manager sejak 2021.' },
    { emp: 'EMP-006', period: '2023 â€“ 2025', position: 'Helper Listrik', dept: 'Produksi', type: 'Kontrak', note: 'Perpanjangan kontrak sebagai Teknisi Listrik.' },
    { emp: 'EMP-010', period: '2020 â€“ 2023', position: 'Operator Produksi', dept: 'Produksi', type: 'Promosi', note: 'Menjadi Supervisor Produksi sejak 2023.' }
  ],
  onboarding: [
    { candidate: 'Rangga Aditya', position: 'Electrical Engineer', dept: 'Engineering', start: '2026-12-15', checklist: '8/10', status: 'Proses' },
    { candidate: 'Citra Dewi', position: 'Accounting Staff', dept: 'Finance & Tax', start: '2027-01-05', checklist: '5/10', status: 'Menunggu' },
    { candidate: 'Dewi Anggraini', position: 'Admin HR', dept: 'People & Culture', start: '2026-12-08', checklist: '10/10', status: 'Selesai' },
    { candidate: 'Yoga Pratama', position: 'Magang Engineering', dept: 'Engineering', start: '2025-09-01', checklist: '10/10', status: 'Selesai' }
  ],
  offboarding: [
    { emp: 'EMP-014', name: 'Rizal Maulana', position: 'Teknisi Listrik', dept: 'Produksi', exit: '2026-11-30', reason: 'Kontrak berakhir', clearance: '6/6', status: 'Selesai' },
    { emp: 'EMP-015', name: 'Dewi Anggraini', position: 'Admin HR', dept: 'People & Culture', exit: '2026-12-31', reason: 'Mengundurkan diri', clearance: '4/6', status: 'Proses' },
    { emp: 'EMP-016', name: 'Bayu Saputra', position: 'Staff Gudang', dept: 'Produksi', exit: '2026-12-12', reason: 'Kontrak tidak diperpanjang', clearance: '2/6', status: 'Menunggu' }
  ],

  shifts: [
    { name: 'Shift Pagi', start: '08:00', end: '17:00', rest: '12:00â€“13:00', apply: 'Seninâ€“Jumat', status: 'Aktif' },
    { name: 'Shift Middle', start: '11:00', end: '20:00', rest: '15:00â€“16:00', apply: 'Seninâ€“Jumat', status: 'Aktif' },
    { name: 'Shift Malam', start: '20:00', end: '05:00', rest: '00:00â€“01:00', apply: 'Sesuai kebutuhan', status: 'Terbatas' },
    { name: 'Shift Produksi', start: '07:00', end: '16:00', rest: '12:00â€“13:00', apply: 'Seninâ€“Sabtu', status: 'Aktif' }
  ],
  locations: [
    { name: 'Kantor Pusat', address: 'Jl. Raya Tekber No. 18, Jakarta', radius: '100 m', shift: 'Pagi & Middle', employees: 7, status: 'Aktif' },
    { name: 'Site Cikarang', address: 'Kawasan Industri Cikarang, Bekasi', radius: '250 m', shift: 'Pagi', employees: 4, status: 'Aktif' },
    { name: 'Site Surabaya', address: 'Kawasan Workshop Surabaya', radius: '300 m', shift: 'Pagi', employees: 3, status: 'Aktif' },
    { name: 'Remote / WFH', address: 'Berdasarkan approval atasan', radius: 'â€”', shift: 'Fleksibel', employees: 2, status: 'Terbatas' }
  ],
  attendanceToday: [
    { emp: 'EMP-001', shift: 'Shift Pagi', in: '07:58', out: '17:05', status: 'Hadir', location: 'Kantor Pusat' },
    { emp: 'EMP-002', shift: 'Shift Pagi', in: '08:12', out: '17:20', status: 'Terlambat', location: 'Kantor Pusat' },
    { emp: 'EMP-003', shift: 'Shift Pagi', in: '07:45', out: '16:50', status: 'Hadir', location: 'Kantor Pusat' },
    { emp: 'EMP-004', shift: 'Shift Pagi', in: '08:00', out: '17:30', status: 'Dinas Luar', location: 'Site Cikarang' },
    { emp: 'EMP-005', shift: 'Shift Pagi', in: '-', out: '-', status: 'Cuti', location: 'Kantor Pusat' },
    { emp: 'EMP-006', shift: 'Shift Pagi', in: '07:50', out: '17:00', status: 'Hadir', location: 'Site Surabaya' },
    { emp: 'EMP-007', shift: 'Shift Pagi', in: '08:05', out: '17:10', status: 'Hadir', location: 'Kantor Pusat' },
    { emp: 'EMP-008', shift: 'Shift Pagi', in: '08:35', out: '17:15', status: 'Terlambat', location: 'Site Cikarang' },
    { emp: 'EMP-009', shift: 'Shift Pagi', in: '07:55', out: '16:55', status: 'Hadir', location: 'Kantor Pusat' },
    { emp: 'EMP-010', shift: 'Shift Pagi', in: '07:40', out: '17:05', status: 'Hadir', location: 'Site Surabaya' },
    { emp: 'EMP-011', shift: 'Shift Pagi', in: '-', out: '-', status: 'Sakit', location: 'Kantor Pusat' },
    { emp: 'EMP-012', shift: 'Shift Pagi', in: '08:00', out: '16:00', status: 'Hadir', location: 'Site Cikarang' },
    { emp: 'EMP-013', shift: 'Shift Pagi', in: '07:48', out: '17:02', status: 'Hadir', location: 'Site Cikarang' }
  ],
  corrections: [
    { no: 'COR-2026-018', emp: 'EMP-008', date: '2026-12-05', type: 'Lupa Clock Out', reason: 'Tidak melakukan clock out', status: 'Menunggu' },
    { no: 'COR-2026-017', emp: 'EMP-002', date: '2026-12-04', type: 'Koreksi Jam Masuk', reason: 'Mesin absensi error', status: 'Disetujui' },
    { no: 'COR-2026-016', emp: 'EMP-006', date: '2026-12-03', type: 'Salah Lokasi', reason: 'GPS site tidak terdeteksi', status: 'Menunggu' },
    { no: 'COR-2026-015', emp: 'EMP-010', date: '2026-11-28', type: 'Lupa Clock In', reason: 'Langsung ke area produksi', status: 'Ditolak' }
  ],
  recap: [
    { emp: 'EMP-001', hadir: 20, telat: 1, izin: 0, sakit: 0, alpa: 0, cuti: 1, hours: 168 },
    { emp: 'EMP-002', hadir: 19, telat: 2, izin: 0, sakit: 0, alpa: 0, cuti: 1, hours: 164 },
    { emp: 'EMP-003', hadir: 21, telat: 0, izin: 0, sakit: 0, alpa: 0, cuti: 1, hours: 172 },
    { emp: 'EMP-004', hadir: 15, telat: 0, izin: 2, sakit: 0, alpa: 0, cuti: 0, hours: 150 },
    { emp: 'EMP-005', hadir: 19, telat: 1, izin: 0, sakit: 1, alpa: 0, cuti: 1, hours: 160 },
    { emp: 'EMP-006', hadir: 20, telat: 2, izin: 0, sakit: 0, alpa: 0, cuti: 0, hours: 168 },
    { emp: 'EMP-007', hadir: 21, telat: 0, izin: 0, sakit: 0, alpa: 0, cuti: 1, hours: 172 },
    { emp: 'EMP-008', hadir: 18, telat: 3, izin: 0, sakit: 0, alpa: 0, cuti: 1, hours: 158 },
    { emp: 'EMP-009', hadir: 20, telat: 1, izin: 0, sakit: 0, alpa: 0, cuti: 1, hours: 166 },
    { emp: 'EMP-010', hadir: 21, telat: 0, izin: 0, sakit: 0, alpa: 0, cuti: 1, hours: 174 },
    { emp: 'EMP-011', hadir: 17, telat: 0, izin: 0, sakit: 2, alpa: 0, cuti: 2, hours: 142 },
    { emp: 'EMP-012', hadir: 20, telat: 0, izin: 0, sakit: 0, alpa: 0, cuti: 1, hours: 160 },
    { emp: 'EMP-013', hadir: 20, telat: 1, izin: 0, sakit: 0, alpa: 0, cuti: 1, hours: 168 }
  ],
  leaves: [
    { no: 'LV-2026-024', emp: 'EMP-001', type: 'Cuti Tahunan', start: '2026-12-21', end: '2026-12-23', days: 3, reason: 'Liburan keluarga', requested: '2026-12-05', status: 'Menunggu' },
    { no: 'LV-2026-023', emp: 'EMP-005', type: 'Cuti Tahunan', start: '2026-12-14', end: '2026-12-15', days: 2, reason: 'Keperluan keluarga', requested: '2026-12-03', status: 'Disetujui' },
    { no: 'LV-2026-022', emp: 'EMP-006', type: 'Izin', start: '2026-12-07', end: '2026-12-07', days: 1, reason: 'Urusan administrasi bank', requested: '2026-12-06', status: 'Menunggu' },
    { no: 'LV-2026-021', emp: 'EMP-011', type: 'Sakit', start: '2026-12-07', end: '2026-12-08', days: 2, reason: 'Demam, surat dokter terlampir', requested: '2026-12-06', status: 'Disetujui' },
    { no: 'LV-2026-020', emp: 'EMP-008', type: 'Cuti Tahunan', start: '2026-12-28', end: '2026-12-31', days: 4, reason: 'Cuti akhir tahun', requested: '2026-12-04', status: 'Menunggu' },
    { no: 'LV-2026-019', emp: 'EMP-007', type: 'Cuti Khusus', start: '2026-11-20', end: '2026-11-20', days: 1, reason: 'Menikah', requested: '2026-11-10', status: 'Disetujui' },
    { no: 'LV-2026-018', emp: 'EMP-009', type: 'Izin', start: '2026-11-12', end: '2026-11-12', days: 1, reason: 'Mengantar orang tua', requested: '2026-11-11', status: 'Ditolak' },
    { no: 'LV-2026-017', emp: 'EMP-004', type: 'Cuti Tahunan', start: '2026-12-24', end: '2026-12-26', days: 3, reason: 'Liburan keluarga', requested: '2026-12-02', status: 'Disetujui' }
  ],
  balances: [
    { emp: 'EMP-001', quota: 12, used: 4, pending: 3 },
    { emp: 'EMP-002', quota: 12, used: 2, pending: 0 },
    { emp: 'EMP-003', quota: 12, used: 5, pending: 0 },
    { emp: 'EMP-004', quota: 12, used: 6, pending: 3 },
    { emp: 'EMP-005', quota: 12, used: 5, pending: 2 },
    { emp: 'EMP-006', quota: 12, used: 1, pending: 0 },
    { emp: 'EMP-007', quota: 12, used: 3, pending: 0 },
    { emp: 'EMP-008', quota: 12, used: 2, pending: 4 },
    { emp: 'EMP-009', quota: 12, used: 2, pending: 0 },
    { emp: 'EMP-010', quota: 12, used: 4, pending: 0 },
    { emp: 'EMP-011', quota: 12, used: 4, pending: 0 },
    { emp: 'EMP-012', quota: 0, used: 0, pending: 0 },
    { emp: 'EMP-013', quota: 12, used: 1, pending: 0 }
  ],
  leaveTypes: [
    { name: 'Cuti Tahunan', duration: '12 hari / tahun', paid: 'Berbayar', doc: 'Tidak wajib', status: 'Aktif' },
    { name: 'Cuti Sakit', duration: 'Sesuai surat dokter', paid: 'Berbayar', doc: 'Surat dokter', status: 'Aktif' },
    { name: 'Izin', duration: 'Maks. 2 hari', paid: 'Berbayar', doc: 'Opsional', status: 'Aktif' },
    { name: 'Cuti Melahirkan', duration: 'Sesuai kebijakan tervalidasi', paid: 'Berbayar', doc: 'Surat dokter', status: 'Aktif' },
    { name: 'Cuti Menikah', duration: '3 hari', paid: 'Berbayar', doc: 'Buku nikah', status: 'Aktif' },
    { name: 'Cuti Khusus', duration: '3 hari', paid: 'Berbayar', doc: 'Bukti pendukung', status: 'Aktif' }
  ],
  timesheets: [
    { id: 'TS-2026-071', date: '2026-12-07', emp: 'EMP-001', project: 'PRJ-2026-001', activity: 'Inspeksi transformator', hours: 8, status: 'Menunggu' },
    { id: 'TS-2026-070', date: '2026-12-07', emp: 'EMP-006', project: 'PRJ-2026-005', activity: 'Instalasi panel listrik', hours: 8, status: 'Disetujui' },
    { id: 'TS-2026-069', date: '2026-12-06', emp: 'EMP-008', project: 'PRJ-2026-004', activity: 'Desain wiring panel', hours: 7, status: 'Disetujui' },
    { id: 'TS-2026-068', date: '2026-12-06', emp: 'EMP-001', project: 'PRJ-2026-001', activity: 'Koordinasi subkontraktor', hours: 8, status: 'Disetujui' },
    { id: 'TS-2026-067', date: '2026-12-05', emp: 'EMP-013', project: 'PRJ-2026-005', activity: 'Inspeksi K3 area kerja', hours: 6, status: 'Menunggu' },
    { id: 'TS-2026-066', date: '2026-12-05', emp: 'EMP-012', project: 'INT-2026', activity: 'Pendampingan engineering', hours: 7, status: 'Disetujui' },
    { id: 'TS-2026-065', date: '2026-12-04', emp: 'EMP-004', project: 'PRJ-2026-001', activity: 'Review progres proyek', hours: 8, status: 'Menunggu' },
    { id: 'TS-2026-064', date: '2026-12-04', emp: 'EMP-008', project: 'PRJ-2026-004', activity: 'Commissioning panel', hours: 8, status: 'Disetujui' }
  ],
  overtimes: [
    { no: 'OT-2026-041', emp: 'EMP-001', date: '2026-12-06', hours: 3, reason: 'Pengujian transformator', status: 'Menunggu' },
    { no: 'OT-2026-040', emp: 'EMP-006', date: '2026-12-05', hours: 4, reason: 'Instalasi panel listrik', status: 'Disetujui' },
    { no: 'OT-2026-039', emp: 'EMP-008', date: '2026-12-04', hours: 2, reason: 'Testing sistem', status: 'Disetujui' },
    { no: 'OT-2026-038', emp: 'EMP-010', date: '2026-12-03', hours: 3, reason: 'Target produksi', status: 'Menunggu' },
    { no: 'OT-2026-037', emp: 'EMP-012', date: '2026-12-02', hours: 2, reason: 'Dokumentasi proyek', status: 'Disetujui' }
  ],

  components: [
    { name: 'Gaji Pokok', type: 'Earning', amount: 'Sesuai kontrak', taxable: 'Ya', status: 'Aktif' },
    { name: 'Tunjangan Jabatan', type: 'Earning', amount: 'Input nominal demo', taxable: 'Ya', status: 'Aktif' },
    { name: 'Tunjangan Transport', type: 'Earning', amount: 'Rp 600.000', taxable: 'Review Finance & Tax', status: 'Aktif' },
    { name: 'Tunjangan Makan', type: 'Earning', amount: 'Rp 400.000', taxable: 'Review Finance & Tax', status: 'Aktif' },
    { name: 'BPJS Kesehatan', type: 'Deduction', amount: 'Input nominal terverifikasi', taxable: 'â€”', status: 'Aktif' },
    { name: 'BPJS Ketenagakerjaan', type: 'Deduction', amount: 'Input nominal terverifikasi', taxable: 'â€”', status: 'Aktif' },
    { name: 'PPh 21', type: 'Deduction', amount: 'Input Finance & Tax', taxable: 'â€”', status: 'Aktif' },
    { name: 'Potongan Absensi', type: 'Deduction', amount: 'Sesuai rekap', taxable: 'â€”', status: 'Aktif' }
  ],
  periods: [
    { period: 'Desember 2026', payDate: '2026-12-25', status: 'Draft' },
    { period: 'November 2026', payDate: '2026-11-25', status: 'Dibayar' },
    { period: 'Oktober 2026', payDate: '2026-10-25', status: 'Dibayar' }
  ],
  adjustments: [
    { id: 'ADJ-2026-012', emp: 'EMP-001', component: 'Tunjangan Proyek', amount: 750000, reason: 'Penugasan Cikarang', status: 'Menunggu' },
    { id: 'ADJ-2026-011', emp: 'EMP-006', component: 'Uang Lembur', amount: 420000, reason: 'Lembur instalasi', status: 'Disetujui' },
    { id: 'ADJ-2026-010', emp: 'EMP-008', component: 'Potongan Absensi', amount: -150000, reason: 'Terlambat 2x', status: 'Disetujui' },
    { id: 'ADJ-2026-009', emp: 'EMP-010', component: 'Bonus Produksi', amount: 500000, reason: 'Target bulanan', status: 'Menunggu' }
  ],
  payments: [
    { period: 'November 2026', date: '2026-11-25', method: 'Transfer Bank', reference: 'TRF-2026-1125', status: 'Selesai' },
    { period: 'Oktober 2026', date: '2026-10-25', method: 'Transfer Bank', reference: 'TRF-2026-1025', status: 'Selesai' },
    { period: 'Desember 2026', date: '2026-12-25', method: 'Transfer Bank', reference: 'Menunggu proses', status: 'Menunggu' }
  ],
  vacancies: [
    { code: 'VAC-2026-011', title: 'Electrical Engineer', dept: 'Engineering', type: 'Full-time', location: 'Cikarang', opened: '2026-11-20', closing: '2026-12-20', applicants: 18, status: 'Dibuka' },
    { code: 'VAC-2026-010', title: 'Accounting Staff', dept: 'Finance & Tax', type: 'Full-time', location: 'Jakarta', opened: '2026-11-10', closing: '2026-12-10', applicants: 24, status: 'Dibuka' },
    { code: 'VAC-2026-009', title: 'Teknisi Listrik', dept: 'Produksi', type: 'Kontrak', location: 'Surabaya', opened: '2026-10-15', closing: '2026-11-15', applicants: 31, status: 'Ditutup' },
    { code: 'VAC-2026-008', title: 'Admin HR', dept: 'People & Culture', type: 'Kontrak', location: 'Jakarta', opened: '2026-09-01', closing: '2026-09-30', applicants: 42, status: 'Ditutup' }
  ],
  applicants: [
    { id: 'APL-2026-081', name: 'Rangga Aditya', vacancy: 'VAC-2026-011', email: 'rangga.aditya@example.invalid', phone: 'DEMO-PHONE', applied: '2026-12-02', stage: 'Interview', score: 82, status: 'Proses' },
    { id: 'APL-2026-080', name: 'Nadia Safitri', vacancy: 'VAC-2026-011', email: 'nadia.safitri@example.invalid', phone: 'DEMO-PHONE', applied: '2026-12-01', stage: 'Interview', score: 78, status: 'Proses' },
    { id: 'APL-2026-079', name: 'Bayu Kurniawan', vacancy: 'VAC-2026-010', email: 'bayu.kurniawan@example.invalid', phone: 'DEMO-PHONE', applied: '2026-11-28', stage: 'Screening', score: 70, status: 'Proses' },
    { id: 'APL-2026-078', name: 'Citra Dewi', vacancy: 'VAC-2026-010', email: 'citra.dewi@example.invalid', phone: 'DEMO-PHONE', applied: '2026-11-27', stage: 'Offering', score: 88, status: 'Proses' },
    { id: 'APL-2026-077', name: 'Dimas Prakoso', vacancy: 'VAC-2026-009', email: 'dimas.prakoso@example.invalid', phone: 'DEMO-PHONE', applied: '2026-11-10', stage: 'Diterima', score: 85, status: 'Selesai' },
    { id: 'APL-2026-076', name: 'Eka Wulandari', vacancy: 'VAC-2026-009', email: 'eka.wulandari@example.invalid', phone: 'DEMO-PHONE', applied: '2026-11-09', stage: 'Ditolak', score: 55, status: 'Selesai' },
    { id: 'APL-2026-075', name: 'Farhan Maulana', vacancy: 'VAC-2026-008', email: 'farhan.maulana@example.invalid', phone: 'DEMO-PHONE', applied: '2026-09-20', stage: 'Diterima', score: 84, status: 'Selesai' },
    { id: 'APL-2026-074', name: 'Gita Permata', vacancy: 'VAC-2026-008', email: 'gita.permata@example.invalid', phone: 'DEMO-PHONE', applied: '2026-09-18', stage: 'Ditolak', score: 60, status: 'Selesai' }
  ],
  recruitHistory: [
    { candidate: 'Dimas Prakoso', position: 'Teknisi Listrik', vacancy: 'VAC-2026-009', join: '2026-11-17', source: 'Portal Karier', status: 'Diterima' },
    { candidate: 'Farhan Maulana', position: 'Admin HR', vacancy: 'VAC-2026-008', join: '2026-10-06', source: 'Referensi Internal', status: 'Diterima' },
    { candidate: 'Citra Dewi', position: 'Accounting Staff', vacancy: 'VAC-2026-010', join: '2027-01-05', source: 'Portal Karier', status: 'Offering' },
    { candidate: 'Eka Wulandari', position: 'Teknisi Listrik', vacancy: 'VAC-2026-009', join: '-', source: 'Job Fair', status: 'Ditolak' }
  ],
  announcements: [
    { id: 'ANN-001', title: 'Perubahan Jam Kerja Desember 2026', category: 'Kebijakan', date: '2026-12-05', author: 'Rina Wijaya', status: 'Publikasi', content: 'Selama periode Desember 2026, jam kerja operasional disesuaikan menjadi 08.00â€“17.00 WIB dengan toleransi keterlambatan 15 menit. Karyawan site mengikuti jadwal shift yang ditetapkan masing-masing project manager.' },
    { id: 'ANN-002', title: 'Jadwal Pembayaran Gaji Desember', category: 'Payroll', date: '2026-12-01', author: 'Lina Marlina', status: 'Publikasi', content: 'Gaji periode Desember 2026 dijadwalkan dibayarkan pada 25 Desember 2026 melalui transfer bank. Slip gaji dapat diunduh melalui Employee Self Service setelah status pembayaran dikonfirmasi Finance.' },
    { id: 'ANN-003', title: 'Program Pemeriksaan Kesehatan', category: 'Kesehatan', date: '2026-11-28', author: 'Putri Amelia', status: 'Draft', content: 'Pemeriksaan kesehatan berkala akan dilaksanakan pada Januari 2027. Jadwal per departemen akan diumumkan lebih lanjut melalui HRD.' },
    { id: 'ANN-004', title: 'Pengingat Pengisian Timesheet', category: 'Operasional', date: '2026-11-25', author: 'Rina Wijaya', status: 'Publikasi', content: 'Seluruh karyawan diingatkan mengisi timesheet harian paling lambat pukul 18.00 WIB. Timesheet yang tidak diisi akan memengaruhi perhitungan lembur dan realisasi proyek.' }
  ],
  warnings: [
    { no: 'SP-2026-008', emp: 'EMP-006', type: 'SP 1', date: '2026-11-18', reason: 'Keterlambatan berulang', valid: '2027-02-18', status: 'Aktif' },
    { no: 'SP-2026-007', emp: 'EMP-008', type: 'SP 1', date: '2026-10-09', reason: 'Timesheet tidak diisi', valid: '2027-01-09', status: 'Aktif' },
    { no: 'SP-2026-006', emp: 'EMP-002', type: 'Teguran Lisan', date: '2026-08-14', reason: 'Kelengkapan dokumen', valid: '2026-11-14', status: 'Selesai' }
  ],
  discipline: [
    { emp: 'EMP-006', event: 'Terlambat 4x dalam 1 bulan', category: 'Kedisiplinan', date: '2026-11-18', action: 'SP 1', status: 'Aktif' },
    { emp: 'EMP-008', event: 'Tidak mengisi timesheet', category: 'Administrasi', date: '2026-10-09', action: 'SP 1', status: 'Aktif' },
    { emp: 'EMP-002', event: 'Dokumen tidak lengkap', category: 'Administrasi', date: '2026-08-14', action: 'Teguran Lisan', status: 'Selesai' },
    { emp: 'EMP-010', event: 'Apresiasi target produksi', category: 'Penghargaan', date: '2026-11-01', action: 'Bonus', status: 'Selesai' }
  ],
  policies: [
    { name: 'Kebijakan Cuti & Izin', category: 'Leave', owner: 'HRD', updated: '2026-11-15', status: 'Aktif' },
    { name: 'Kode Etik Karyawan', category: 'Umum', owner: 'HRD', updated: '2026-10-01', status: 'Aktif' },
    { name: 'Kebijakan Lembur', category: 'Timesheet', owner: 'HRD', updated: '2026-09-20', status: 'Aktif' },
    { name: 'Kebijakan Penggajian & BPJS', category: 'Payroll', owner: 'Finance', updated: '2026-08-11', status: 'Review' }
  ],
  jobdesc: [
    { title: 'Site Engineer', dept: 'Project', summary: 'Mengawasi pelaksanaan pekerjaan proyek di lapangan.', qualification: 'S1 Teknik Sipil/Listrik, 2 tahun pengalaman', status: 'Aktif' },
    { title: 'Electrical Engineer', dept: 'Engineering', summary: 'Merancang dan memvalidasi sistem kelistrikan proyek.', qualification: 'S1 Teknik Elektro, sertifikasi kompetensi', status: 'Aktif' },
    { title: 'Finance Supervisor', dept: 'Finance & Tax', summary: 'Mengawasi pencatatan keuangan dan pelaporan pajak.', qualification: 'S1 Akuntansi, 3 tahun pengalaman', status: 'Aktif' },
    { title: 'Recruiter', dept: 'People & Culture', summary: 'Mengelola proses rekrutmen dan seleksi kandidat.', qualification: 'S1 Psikologi/Manajemen, 1 tahun pengalaman', status: 'Aktif' },
    { title: 'Supervisor Produksi', dept: 'Produksi', summary: 'Mengatur jadwal dan mutu produksi workshop.', qualification: 'D3/S1 Teknik, 3 tahun pengalaman', status: 'Aktif' }
  ],
  approvals: [
    { type: 'Cuti & Izin', l1: 'Atasan Langsung', l2: 'HRD', l3: 'â€”', status: 'Aktif' },
    { type: 'Lembur', l1: 'Atasan Langsung', l2: 'HRD', l3: 'Finance', status: 'Aktif' },
    { type: 'Timesheet', l1: 'Project Manager', l2: 'HRD', l3: 'â€”', status: 'Aktif' },
    { type: 'Penggajian', l1: 'HRD', l2: 'Finance', l3: 'Manajemen', status: 'Aktif' },
    { type: 'Rekrutmen', l1: 'HRD', l2: 'User Departemen', l3: 'Direktur', status: 'Aktif' }
  ],
  settingsHr: [
    { k: 'Nama Perusahaan', v: 'CV Teknologi Berjaya (TekBer)', note: 'Entitas demo' },
    { k: 'Hari Kerja', v: 'Senin â€“ Jumat', note: '5 hari kerja' },
    { k: 'Jam Kerja', v: '08:00 â€“ 17:00', note: 'Istirahat 12:00â€“13:00' },
    { k: 'Zona Waktu', v: 'Asia/Jakarta (WIB)', note: 'UTC+7' },
    { k: 'Mata Uang', v: 'IDR â€” Rupiah', note: 'Format id-ID' },
    { k: 'Tahun Fiskal', v: 'Januari â€“ Desember', note: 'â€”' }
  ],
  settingsAttendance: [
    { k: 'Batas Terlambat', v: '08:15', note: 'Toleransi 15 menit' },
    { k: 'Validasi Lokasi', v: 'Aktif', note: 'Radius per lokasi kerja' },
    { k: 'Metode Absensi', v: 'Mobile + Web', note: 'Clock in / clock out' },
    { k: 'Foto Selfie', v: 'Opsional', note: 'Wajib pada site tertentu' },
    { k: 'Koreksi Absensi', v: 'Maks. 3 hari', note: 'Perlu approval HRD' }
  ],
  settingsLeave: [
    { k: 'Kuota Cuti Tahunan', v: '12 hari', note: 'Per tahun setelah masa kerja genap 3 bulan' },
    { k: 'Masa Tunggu Cuti Tahunan', v: '3 bulan', note: 'Pengajuan yang memotong saldo belum dapat diajukan sebelum masa ini genap' },
    { k: 'Carry Over', v: 'Maks. 3 hari', note: 'Hangus akhir Q1' },
    { k: 'Min. Pengajuan', v: '3 hari kerja', note: 'Sebelum tanggal cuti' },
    { k: 'Cuti Sakit', v: 'Sesuai surat dokter', note: 'Wajib dokumen' },
    { k: 'Approval Cuti', v: 'Atasan + HRD', note: '2 level persetujuan' }
  ],
  holidays: [
    { date: '2026-12-25', name: 'Hari Raya Natal', type: 'Libur Nasional', status: 'Aktif' },
    { date: '2026-12-31', name: 'Cuti Bersama Akhir Tahun', type: 'Cuti Bersama', status: 'Aktif' },
    { date: '2027-01-01', name: 'Tahun Baru 2027', type: 'Libur Nasional', status: 'Aktif' },
    { date: '2026-12-24', name: 'Jam Kerja Setengah Hari', type: 'Khusus', status: 'Draft' }
  ]
};

let state;
try {
  const saved = JSON.parse(localStorage.getItem(KEY) || '{}');
  state = Object.assign(structuredClone(defaultData), saved);
} catch (e) {
  state = JSON.parse(JSON.stringify(defaultData));
}
const persist = () => {
  try {
    const { employees, auditLogs, accounts, ...rest } = state;
    localStorage.setItem(KEY, JSON.stringify(rest));
  } catch (e) { /* ignore */ }
};

/* --------------------------------------------------------------- modules */
const GROUPS = [
  { id: 'dashboard', label: 'DASHBOARD', icon: 'layout', items: [
    ['overview', 'Dashboard HCM', 'layout'],
    ['dash-attendance', 'Dashboard Kehadiran', 'clock'],
    ['dash-recruitment', 'Dashboard Rekrutmen', 'briefcase']
  ] },
  { id: 'employee', label: 'EMPLOYEE MANAGEMENT', icon: 'users', items: [
    ['employee-directory', 'Direktori Karyawan', 'users'],
    ['offering-letters', 'Offering Letter', 'file'],
    ['employee-contracts', 'Kontrak Kerja', 'file'],
    ['employee-documents', 'Dokumen Karyawan', 'folder'],
    ['employee-history', 'Riwayat Kerja', 'history'],
    ['employee-offboarding', 'Pengakhiran Kerja', 'user-minus']
  ] },
  { id: 'organization', label: 'ORGANIZATION', icon: 'building', items: [
    ['departments', 'Departemen & Divisi', 'building'],
    ['positions', 'Jabatan & Level', 'briefcase'],
    ['org-structure', 'Struktur Organisasi', 'sitemap'],
    ['job-descriptions', 'Job Description', 'clipboard'],
    ['approval-hierarchy', 'Hierarki Persetujuan', 'git-branch']
  ] },
  { id: 'attendance', label: 'ATTENDANCE', icon: 'clock', items: [
    ['attendance-today', 'Absensi Hari Ini', 'clock'],
    ['attendance-schedule', 'Jadwal & Shift', 'calendar'],
    ['attendance-location', 'Lokasi Kerja', 'map-pin'],
    ['attendance-correction', 'Koreksi Absensi', 'edit'],
    ['attendance-recap', 'Rekap Absensi', 'list'],
    ['performance-analysis', 'Analisis Performa Kerja', 'chart']
  ] },
  { id: 'leave', label: 'LEAVE MANAGEMENT', icon: 'calendar', items: [
    ['leave-requests', 'Pengajuan Cuti & Izin', 'calendar']
  ] },
  { id: 'timesheet', label: 'TIMESHEET & OVERTIME', icon: 'timer', items: [
    ['overtime-requests', 'Pengajuan Lembur', 'timer'],
    ['overtime-approval', 'Persetujuan Lembur', 'check'],
    ['overtime-recap', 'Rekap Lembur', 'chart']
  ] },
  { id: 'payroll', label: 'PAYROLL MANAGEMENT', icon: 'wallet', items: [
    ['salary-components', 'Komponen Gaji', 'list'],
    ['salary-periods', 'Periode Penggajian', 'calendar'],
    ['salary-calc', 'Perhitungan Gaji', 'calculator'],
    ['salary-adjustments', 'Penyesuaian Gaji', 'sliders'],
    ['salary-approval', 'Persetujuan Gaji', 'check'],
    ['salary-payments', 'Catatan Pembayaran', 'banknote'],
    ['payslips', 'Slip Gaji', 'file'],
    ['salary-history', 'Riwayat Gaji', 'history']
  ] },
  { id: 'recruitment', label: 'RECRUITMENT', icon: 'briefcase', items: [
    ['job-vacancies', 'Lowongan Kerja', 'briefcase'],
    ['applicants', 'Pelamar', 'users'],
    ['recruitment-selections', 'Tahapan Seleksi', 'git-branch'],
    ['recruitment-history', 'Riwayat Rekrutmen', 'history']
  ] },
  { id: 'hradmin', label: 'HR ADMINISTRATION', icon: 'shield', items: [
    ['announcements', 'Pengumuman', 'megaphone'],
    ['warnings', 'Surat Peringatan', 'alert'],
    ['discipline', 'Riwayat Kedisiplinan', 'history'],
    ['policies', 'Kebijakan Perusahaan', 'shield']
  ] },
  { id: 'reports', label: 'REPORTS & ANALYTICS', icon: 'chart', items: [
    ['report-employees', 'Laporan Karyawan', 'users'],
    ['report-attendance', 'Laporan Absensi', 'clock'],
    ['report-leave', 'Laporan Cuti', 'calendar'],
    ['report-overtime', 'Laporan Lembur', 'timer'],
    ['report-payroll', 'Laporan Gaji', 'wallet'],
    ['report-recruitment', 'Laporan Rekrutmen', 'briefcase']
  ] },
  { id: 'settings', label: 'SETTINGS & INTEGRATION', icon: 'settings', items: [
    ['settings-hr', 'Konfigurasi HR', 'settings'],
    ['settings-attendance', 'Aturan Absensi', 'clock'],
    ['settings-leave', 'Kebijakan Cuti', 'calendar'],
    ['settings-calendar', 'Kalender Kerja', 'calendar'],
    ['settings-approval', 'Alur Persetujuan', 'git-branch']
  ] },
  { id: 'portal', label: 'PORTAL PENGGUNA', icon: 'user', items: [
    ['ess', 'Employee Self Service', 'user']
  ] }
];
if (window.userRole === 'hrd') {
  GROUPS.find(g => g.id === 'leave').items.push(
    ['leave-types', 'Jenis Cuti', 'layers'],
    ['leave-recap', 'Rekap Cuti', 'list']
  );
}
if (['admin', 'hrd'].includes(window.userRole)) {
  GROUPS.find(g => g.id === 'settings').items.push(['audit-log', 'Audit Log', 'history']);
}
GROUPS.splice(GROUPS.findIndex(g=>g.id==='timesheet'),0,{id:'workforce',label:'PROJECT WORKFORCE',icon:'briefcase',items:[['workforce-requests','Kebutuhan Personel','clipboard'],['workforce-assignments','Penugasan Personel','briefcase'],['workforce-availability','Ketersediaan Personel','users'],['workforce-calendar','Kalender Penugasan','calendar'],['workforce-history','Riwayat Penugasan','history']]});
GROUPS.splice(GROUPS.findIndex(g=>g.id==='payroll'),0,{id:'competency',label:'COMPETENCY & CERTIFICATION',icon:'shield',items:[['skill-matrix','Skill Matrix','chart'],['competency-register','Kompetensi Karyawan','users'],['certification-register','Register Sertifikasi','file'],['certification-expiry','Masa Berlaku Sertifikasi','clock'],['training-history','Riwayat Pelatihan','history']]});
const addMenu=(g,...items)=>GROUPS.find(x=>x.id===g).items.push(...items);
addMenu('payroll',['salary-master','Gaji Karyawan','wallet'],['labor-allocation','Alokasi Biaya Tenaga Kerja','chart'],['payroll-batch','Approval & Integrasi Payroll','check'],['payroll-batch-approval','Approval Payroll Batch','check']);
addMenu('reports',['report-manhour','Laporan Man-hour','clock'],['report-utilization','Ketersediaan & Utilisasi','chart'],['report-labor','Biaya Tenaga Kerja Proyek','wallet']);
addMenu('settings',['settings-payroll','Konfigurasi Payroll','calculator'],['settings-roles','Hak Akses (Konsep)','shield'],['integration-status','Integrasi ERP','git-branch']);
// Grup ini disembunyikan dari sidebar; Reports, Settings, dan Portal juga diblokir dari navigasi halaman.
const HIDDEN_MENU_GROUPS = new Set(['organization', 'workforce', 'competency', 'reports', 'settings', 'portal']);
const DISABLED_MENU_GROUPS = new Set(['reports', 'settings', 'portal']);
const HIDDEN_MENU_ITEMS = new Set(['performance-analysis']);
const meta = {};
GROUPS.forEach(g => g.items.forEach(it => { meta[it[0]] = { title: it[1], group: g.label, icon: it[2], gid: g.id }; }));
// Halaman detail karyawan: tanpa item menu sidebar, tapi go() tetap lolos guard meta.
meta['employee-detail'] = { title: 'Detail Karyawan', group: 'EMPLOYEE MANAGEMENT', icon: 'users', gid: 'employee' };
// Manajemen User: menunya di dropdown profil (kanan atas), bukan sidebar, tapi go() tetap lolos guard meta.
if (['admin', 'hrd'].includes(window.userRole)) {
  meta['accounts'] = { title: 'Manajemen User', group: 'SETTINGS & INTEGRATION', icon: 'users', gid: 'settings' };
}

let current = 'overview';
let selectedEmployeeCode = null;
let employeeDetailRow = null;
let openGroups = new Set(['dashboard']);
let filterText = '';
let payPeriod = 'Desember 2026';
let essEmp = 'EMP-001';

const $ = sel => document.querySelector(sel);
const $$ = sel => Array.from(document.querySelectorAll(sel));

/* --------------------------------------------------------------- helpers */
const emp = id => state.employees.find(e => e.id === id) || { id, name: id, position: 'â€”', dept: 'â€”', base: 0, p: 1 };
const app = code => state.applicants.find(a => a.id === code);
const vac = code => state.vacancies.find(v => v.code === code);
const leave = no => state.leaves.find(l => l.no === no);
const ot = no => state.overtimes.find(o => o.no === no);
const corr = no => state.corrections.find(c => c.no === no);
const ts = id => state.timesheets.find(t => t.id === id);
const warn = no => state.warnings.find(w => w.no === no);
const adj = id => state.adjustments.find(a => a.id === id);

function allowanceFor(e) { return Number(e.allowance ?? 1000000); }
function deductionFor(e) { const bpjs=Number(e.demoBpjs??180000), pph=Number(e.demoPph??125000); return {bpjs,pph,total:bpjs+pph}; }
function payrollFor(e, period) {
  const batch=state.batches?.[period];
  if(batch && !batch.rows[e.id]) return {base:0,allow:0,bpjs:0,pph:0,other:0,gross:0,deduction:0,net:0,employer:0,status:'Tidak tersedia'};
  if(batch?.rows?.[e.id]) { const r=batch.rows[e.id]; return {...r,status:batch.paid?.[e.id]?'Dibayar':batch.status}; }
  const d=deductionFor(e), adjustments=state.adjustments.filter(a=>a.emp===e.id && a.status==='Disetujui' && (a.period||'Desember 2026')===period);
  const extra=adjustments.filter(a=>a.amount>0).reduce((a,b)=>a+b.amount,0), other= -adjustments.filter(a=>a.amount<0).reduce((a,b)=>a+b.amount,0);
  const allow=allowanceFor(e)+extra, gross=e.base+allow, deduction=d.total+other;
  return {base:e.base,allow,bpjs:d.bpjs,pph:d.pph,other,gross,deduction,net:gross-deduction,employer:Number(e.employer??250000),status:'Draft'};
}
function payrollTotals(period) {
  const batch=state.batches?.[period]; const rows=batch?Object.values(batch.rows):state.employees.filter(e=>e.status==='Aktif').map(e=>payrollFor(e,period));
  return {gross:rows.reduce((a,r)=>a+r.gross,0),deduction:rows.reduce((a,r)=>a+r.deduction,0),net:rows.reduce((a,r)=>a+r.net,0),count:rows.length};
}
function expiringEmployees() {
  return state.employees.filter(e => { const d = daysLeft(e.contractEnd); return d !== null && d >= 0 && d <= 120; })
    .sort((a, b) => daysLeft(a.contractEnd) - daysLeft(b.contractEnd));
}
function pendingCount() {
  return state.leaves.filter(l => l.status === 'Menunggu').length
    + state.overtimes.filter(o => o.status === 'Menunggu').length
    + state.corrections.filter(c => c.status === 'Menunggu').length
    + state.timesheets.filter(t => t.status === 'Menunggu').length
    + state.adjustments.filter(a => a.status === 'Menunggu').length;
}
function attendanceCount(status) { return state.attendanceToday.filter(a => a.status === status).length; }
function presentCount() { return state.attendanceToday.filter(a => a.status === 'Hadir' || a.status === 'Terlambat' || a.status === 'Dinas Luar').length; }
function openVacancies() { return state.vacancies.filter(v => v.status === 'Dibuka'); }

/* ----------------------------------------------------------- UI helpers */
function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.style.display = 'block';
  clearTimeout(window.__toast);
  window.__toast = setTimeout(() => { el.style.display = 'none'; }, 3200);
}
function badge(v, force) {
  let cls = force || '';
  if (!cls) {
    const s = String(v);
    if (/Disetujui|Dibayar|Diterima|Selesai|Publikasi|Lunas|Permanen|Dibuka|Aktif|Tetap|Hadir|Lulus|Terverifikasi|^Ya$|Berbayar/i.test(s)) cls = 'green';
    else if (/Menunggu|Draft|Pending|Terlambat|Proses|Review|Akan Berakhir|Dinas Luar|Kontrak|Magang|Screening|Interview|Test|Offering|Terbatas|Perlu Perbarui/i.test(s)) cls = 'orange';
    else if (/Ditolak|Resign|Alpa|Tidak Hadir|Ditutup|Tidak Berbayar/i.test(s)) cls = 'red';
    else if (/Cuti|Lembur/i.test(s)) cls = 'purple';
    else if (/Sakit|Izin/i.test(s)) cls = 'gray';
  }
  return `<span class="badge ${cls}">${esc(v)}</span>`;
}
function avatarCell(e) {
  return `<div class="cell-main"><span class="avatar-sm p${e.p || 1}">${initials(e.name)}</span><div class="cell-txt"><b>${esc(e.name)}</b><span class="muted">${esc(e.id)} Â· ${esc(e.position)}</span></div></div>`;
}
function detailBtn(type, id, label) {
  return `<button class="link" data-action="detail:${type}:${esc(id)}">${label || 'Detail'}</button>`;
}
function tableActionDropdown(key, actions, openKey, toggleAction = 'row-actions-toggle', label = 'Aksi') {
  const expanded = String(openKey ?? '') === String(key);
  return `<div class="table-row-action-wrap"><button class="table-row-action-trigger" type="button" data-action="${esc(toggleAction)}:${esc(key)}" aria-label="${esc(label)}" title="${esc(label)}" aria-expanded="${expanded}">${icon('more-vertical')}</button>${expanded ? `<div class="table-row-action-menu" role="menu">${actions.map(item => `<button type="button" role="menuitem" class="${item.danger ? 'is-danger' : ''}" data-action="${esc(item.action)}" ${item.disabled ? 'disabled' : ''}>${icon(item.icon || 'dot')}<span>${esc(item.label)}</span></button>`).join('')}</div>` : ''}</div>`;
}
function header(title, sub, actions) {
  const g = meta[current] ? meta[current].group : '';
  const showGroup = g && current !== 'employee-directory' && current !== 'employee-detail' && current !== 'job-vacancies' && current !== 'applicants';
  return `<div class="page-head"><div>${showGroup ? `<div class="crumb">${esc(g)}</div>` : ''}<h1>${title}</h1>${sub ? `<p class="subtitle">${sub}</p>` : ''}</div><div class="head-actions">${actions || '<span class="demo-watermark">Data simulasi untuk presentasi</span>'}</div></div>`;
}
function pageTitleWithBack(title, action, label = 'Kembali') {
  return `<span class="page-title-with-back"><button class="page-back-button" type="button" data-action="${esc(action)}" title="${esc(label)}" aria-label="${esc(label)}">${icon('arrow-left')}</button><span>${esc(title)}</span></span>`;
}
function panel(title, sub, body, extra) {
  return `<section class="panel"><div class="section-head"><div><div class="panel-title">${title}</div>${sub ? `<div class="panel-sub">${sub}</div>` : ''}</div>${extra || ''}</div>${body}</section>`;
}
function table(cols, rows) {
  const clickableVacancies = current === 'job-vacancies';
  const clickableApplicants = current === 'applicants';
  return `<div class="table-wrap"><table class="data-table"><thead><tr>${cols.map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${rows.length ? rows.map(r => `<tr${clickableVacancies ? ` class="vacancy-click-row" tabindex="0" role="button" data-vacancy-code="${esc(String(r._vacancyCode || ''))}"` : clickableApplicants ? ` class="applicant-click-row" tabindex="0" role="button" data-applicant-id="${esc(String(r._applicantId || ''))}"` : ''}>${r.slice(0, cols.length).map(c => `<td>${c}</td>`).join('')}</tr>`).join('') : `<tr><td colspan="${cols.length}" class="empty">Belum ada data dalam tampilan ini</td></tr>`}</tbody></table></div>`;
}
function searchBar(extra) {
  return `<div class="toolbar"><input id="rowSearch" class="input" type="search" placeholder="Cari nama, nomor, departemen, atau keterangan..." value="${esc(filterText)}"><div class="toolbar-right">${extra || ''}<button class="btn small" data-action="csv">${icon('download')} Export CSV</button><button class="btn small" data-action="print">${icon('printer')} Cetak</button></div></div>`;
}
function employeeDirectoryTools(extra) {
  const types = ['Semua', 'Tetap', 'Kontrak', 'Magang'];
  const typeOptions = types.map(v => `<option value="${v}" ${(employeeFilterDraft ?? employeeDirectoryType) === v ? 'selected' : ''}>${v === 'Semua' ? 'Semua tipe karyawan' : v}</option>`).join('');
  return `<div class="toolbar"><label class="employee-search-field"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg><input id="rowSearch" type="search" placeholder="Cari nomor, akun, proyek..." value="${esc(filterText)}"></label><div class="toolbar-right employee-directory-actions">${extra || ''}<div class="employee-filter-wrap"><button class="btn small employee-icon-button" type="button" data-action="directory-filter" title="Filter karyawan" aria-label="Filter karyawan" aria-expanded="${employeeFilterOpen}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h16M7 10h10M10 15h4"/><path d="M19 14v6M16 17h6"/></svg></button>${employeeFilterOpen ? `<div class="employee-filter-menu"><label for="employeeTypeFilter">Tipe Karyawan</label><select id="employeeTypeFilter" class="input">${typeOptions}</select><label for="employeeStatusFilter">Status Karyawan</label><select id="employeeStatusFilter" class="input"><option>Semua status</option><option>Aktif</option><option>Cuti Panjang</option><option>Nonaktif</option></select><label for="employeeSortFilter">Urutkan</label><select id="employeeSortFilter" class="input"><option value="name">Nama karyawan</option><option value="code">Nomor induk</option><option value="join">Tanggal bergabung</option></select><div class="employee-filter-actions"><button type="button" class="btn small" data-action="directory-filter-reset">Reset Filter</button><button type="button" class="btn primary small" data-action="directory-filter-apply">Terapkan</button></div></div>` : ''}</div><div class="employee-download-wrap"><button class="btn small employee-icon-button" type="button" data-action="directory-download" title="Download" aria-label="Download" aria-expanded="${employeeDownloadOpen}">${icon('download')}</button>${employeeDownloadOpen ? `<div class="employee-download-menu"><button type="button" data-action="directory-export-excel">${icon('file')}<span>Export Excel</span></button><button type="button" data-action="directory-export-pdf">${icon('file-pdf')}<span>Export PDF</span></button></div>` : ''}</div></div></div>`;
}function filterRows(rows) {
  const q = filterText.toLowerCase().trim();
  if (!q) return rows;
  return rows.filter(r => clean(r.join(' ')).toLowerCase().includes(q));
}
function kpi(label, value, iconName, delta, desc, tone) {
  return `<article class="kpi"><div class="kpi-head">${label}<span class="kpi-icon ${tone || ''}">${icon(iconName)}</span></div><div class="kpi-value">${value}</div><div class="kpi-bottom"><span class="trend ${tone === 'red' ? 'bad' : ''}">${delta}</span>${desc}</div></article>`;
}
function barChart(values, labels, secondary) {
  const max = Math.max(...values, ...(secondary || [0]), 1) * 1.08;
  return `<div class="chart">${values.map((v, i) => `<div class="barbox"><div class="bar" style="height:${Math.max(4, v / max * 100)}%" title="${v}"></div>${secondary ? `<div class="bar light" style="height:${Math.max(3, secondary[i] / max * 100)}%" title="${secondary[i]}"></div>` : ''}</div>`).join('')}</div><div class="chartlabel">${labels.map(l => `<span>${l}</span>`).join('')}</div>`;
}
function deptDonut() {
  const map = {};
  state.employees.forEach(e => { map[e.dept] = (map[e.dept] || 0) + 1; });
  const entries = Object.entries(map);
  const colors = ['#0b70ea', '#a8d3f8', '#ffb15e', '#9674e8', '#8bdfbc', '#f48fb1'];
  let acc = 0;
  const stops = entries.map(([k, v], i) => {
    const from = acc / state.employees.length * 100;
    acc += v;
    const to = acc / state.employees.length * 100;
    return `${colors[i % colors.length]} ${from}% ${to}%`;
  }).join(',');
  return {
    donut: `<div class="donut" style="background:conic-gradient(${stops})"><div class="donut-inner">${state.employees.length}<small>Karyawan</small></div></div>`,
    legend: `<div style="flex:1;min-width:140px">${entries.map(([k, v], i) => `<div class="colorline"><span class="colored-label"><em style="background:${colors[i % colors.length]}"></em>${esc(k)}</span><b>${v}</b></div>`).join('')}</div>`
  };
}
function options(arr, selected) {
  return arr.map(x => `<option value="${esc(x)}" ${String(x) === String(selected) ? 'selected' : ''}>${esc(x)}</option>`).join('');
}
function empOptions(selected) {
  return state.employees.map(e => `<option value="${e.id}" ${selected === e.id ? 'selected' : ''}>${esc(e.name)} â€” ${esc(e.position)}</option>`).join('');
}

/* --------------------------------------------------------------- modal */
function modal(title, body, footer) {
  const root = $('#modalRoot');
  const employeeCreate = title === 'Tambah Karyawan';
  const employeeForm = employeeCreate || title === 'Ubah Karyawan' || title === 'Tambah Pelamar';
  const vacancyForm = title === 'Buat Lowongan' || title === 'Ubah Lowongan' || title === 'Tambah Pelamar';
  const styledForm = employeeForm || vacancyForm;
  root.innerHTML = `<div class="modalback" id="backdrop"><div class="modal${styledForm ? ` employee-create-modal ${vacancyForm ? (title === 'Tambah Pelamar' ? 'applicant-form-modal' : 'vacancy-form-modal') : 'employee-form-modal'}` : ''}" role="dialog" aria-modal="true"><div class="modal-head"><div class="modal-title-wrap">${styledForm ? `<span class="modal-title-icon">${icon(title === 'Tambah Pelamar' ? 'users' : 'briefcase')}</span>` : ''}<h2>${title}</h2></div><button class="small-icon" data-mclose aria-label="Tutup">${icon('x')}</button></div>${body}<div class="modal-foot">${styledForm ? '' : '<button class="btn" data-mclose>Tutup</button>'}${footer || ''}</div></div></div>`;
  root.querySelectorAll('[data-mclose]').forEach(b => b.onclick = closeModal);
  root.querySelectorAll('[data-mact]').forEach(b => b.onclick = () => modalAct(b.dataset.mact));
  // Popup tidak tertutup klik luar; hanya tombol X/Tutup (data-mclose).
}
function closeModal() { $('#modalRoot').innerHTML = ''; }
function formModal(title, body, submitLabel, handler) {
  modal(title, `<form id="appForm">${body}</form>`, `<button class="btn primary" id="formSubmit">${submitLabel}</button>`);
  const submit = () => {
    const f = $('#appForm');
    if (!f.reportValidity()) return;
    handler(Object.fromEntries(new FormData(f).entries()));
  };
  $('#formSubmit').onclick = submit;
  $('#appForm').addEventListener('submit', e => { e.preventDefault(); submit(); });
}

/* --------------------------------------------------------------- nav / go */
function nav() {
  let html = '';
  const collapsed = window.matchMedia('(min-width: 901px)').matches
    && $('#sidebar')?.classList.contains('collapsed');
  const search = collapsed ? '' : ($('#sidebarSearchInput')?.value || '').trim().toLowerCase();
  for (const g of GROUPS) {
    if (HIDDEN_MENU_GROUPS.has(g.id)) continue;
    const visibleItems = g.items.filter(([id]) => !HIDDEN_MENU_ITEMS.has(id)
      && (!['overtime-approval', 'overtime-recap'].includes(id) || window.userRole === 'hrd'));
    const items = search
      ? visibleItems.filter(([, label]) => `${g.label} ${label}`.toLowerCase().includes(search))
      : visibleItems;
    if (!items.length) continue;
    const expanded = collapsed || !!search || openGroups.has(g.id);
    html += `<div class="navgroup"><button class="group-title" data-group="${g.id}" aria-expanded="${expanded}" title="${esc(g.label)}"><span class="gicon">${icon(g.icon)}</span><span class="glabel">${g.label}</span><span class="arrow">${icon('chevron-down')}</span></button>`;
    if (expanded) {
      html += items.map(([id, label, ic]) => `<button class="navitem ${id === current ? 'active' : ''}" data-page="${id}" title="${esc(label)}"><span class="ni">${icon(ic)}</span><span class="nl">${esc(label)}</span></button>`).join('');
    }
    html += '</div>';
  }
  $('#nav').innerHTML = html;
  $$('[data-page]').forEach(el => el.addEventListener('click', () => go(el.dataset.page)));
  $$('[data-group]').forEach(el => el.addEventListener('click', () => {
    const g = el.dataset.group;
    if (collapsed) {
      $('#sidebar').classList.remove('collapsed');
      openGroups.add(g);
      try { localStorage.setItem(SIDEBAR_KEY, 'expanded'); } catch (_) { /* ignore */ }
      updateSidebarControls();
      nav();
      return;
    }
    openGroups.has(g) ? openGroups.delete(g) : openGroups.add(g);
    nav();
  }));
}
function updateSidebarControls() {
  const collapsed = $('#sidebar')?.classList.contains('collapsed') || false;
  const compact = collapsed && window.matchMedia('(min-width: 901px)').matches;
  const logo = $('#sidebarBrandLogo');
  if (logo) {
    logo.src = compact ? '/assets/brand/icon.png' : '/assets/brand/Logo ERP Tekber.png';
  }
  const button = $('#collapseBtn');
  if (button) {
    const label = collapsed ? 'Perluas sidebar' : 'Perkecil sidebar';
    button.title = label;
    button.setAttribute('aria-label', label);
    button.setAttribute('aria-expanded', String(!collapsed));
  }
  if (collapsed) {
    const wrap = $('#sidebarSearchWrap');
    if (wrap) wrap.hidden = true;
    const search = $('#sidebarSearchInput');
    if (search) search.value = '';
    const searchButton = $('#sidebarSearchBtn');
    if (searchButton) searchButton.setAttribute('aria-expanded', 'false');
  }
}
function go(id) {
  if (['overtime-approval', 'overtime-recap'].includes(id) && window.userRole !== 'hrd') {
    toast('Menu ini hanya dapat diakses oleh HRD.');
    return;
  }
  if (!meta[id] || DISABLED_MENU_GROUPS.has(meta[id].gid)) return;
  current = id;
  window.dispatchEvent(new CustomEvent('hcm:page-change', {
    detail: { title: meta[id].group }
  }));
  filterText = '';
  openGroups.add(meta[id].gid);
  nav();
  render();
  if (window.innerWidth < 900) $('#sidebar').classList.remove('open');
  window.scrollTo({ top: 0, behavior: 'instant' });
  if (id.startsWith('employee-')) syncRecords().then(render).catch(err => toast(err.message));
  if (id.startsWith('attendance-') || id === 'ess') syncAttendance().then(render).catch(err => toast(err.message));
  if (id === 'accounts') syncAccounts().then(render).catch(err => toast(err.message));
  if (id === 'offering-letters') syncOfferingLetters().then(render).catch(err => toast(err.message));
  if (id === 'employee-offboarding') syncPaklarings().then(render).catch(err => toast(err.message));
  if (id === 'audit-log') {
    window.api('/api/audit-logs').then(rows => { state.auditLogs = rows; render(); }).catch(err => toast(err.message));
  }
  if (window.__hcmNavigate) { try { window.__hcmNavigate(id, id === 'employee-detail' ? selectedEmployeeCode : undefined); } catch (e) { /* abaikan */ } }
}
window.__hcmCurrentPage = () => current;
window.__hcmSelectedEmployee = () => selectedEmployeeCode;

/* --------------------------------------------------------------- render */
function render() {
  let html = '';
  switch (current) {
    case 'overview': html = dashboard(); break;
    case 'dash-attendance': html = dashAttendance(); break;
    case 'dash-recruitment': html = dashRecruitment(); break;
    case 'attendance-today': html = attendanceToday(); break;
    case 'leave-calendar': html = leaveCalendar(); break;
    case 'org-structure': html = orgStructure(); break;
    case 'recruitment-selections': html = selectionPipeline(); break;
    case 'payslips': html = payslipPage(); break;
    case 'ess': html = essPortal(); break;
    case 'careers-portal': html = careersPortal(); break;
    case 'employee-detail': html = employeeDetailPage(); break;
    default: html = listView(current);
  }
  $('#page').innerHTML = html;
  wire();
}

/* ------------------------------------------------------------- dashboard */
async function syncContractReminders() {
  try {
    const rows = await window.api('/api/contract-reminders');
    window.contractReminders = Array.isArray(rows) ? rows : [];
  } catch (err) {
    window.contractReminders = [];
    throw err;
  }
}

function pendingList(limit) {
  const items = [];
  state.leaves.filter(l => l.status === 'Menunggu').forEach(l => items.push({ icon: 'calendar', title: 'Pengajuan ' + l.type, meta: emp(l.emp).name + ' Â· ' + l.days + ' hari', page: 'leave-requests', color: 'orange' }));
  state.overtimes.filter(o => o.status === 'Menunggu').forEach(o => items.push({ icon: 'timer', title: 'Pengajuan Lembur', meta: emp(o.emp).name + ' Â· ' + o.hours + ' jam', page: 'timesheet-approval', color: 'purple' }));
  state.corrections.filter(c => c.status === 'Menunggu').forEach(c => items.push({ icon: 'edit', title: 'Koreksi Absensi', meta: emp(c.emp).name + ' Â· ' + c.type, page: 'attendance-correction', color: 'orange' }));
  state.timesheets.filter(t => t.status === 'Menunggu').forEach(t => items.push({ icon: 'clipboard', title: 'Timesheet Baru', meta: emp(t.emp).name + ' Â· ' + t.hours + ' jam', page: 'timesheet-approval', color: 'purple' }));
  state.adjustments.filter(a => a.status === 'Menunggu').forEach(a => items.push({ icon: 'sliders', title: 'Penyesuaian Gaji', meta: emp(a.emp).name + ' Â· ' + FMT(a.amount), page: 'salary-approval', color: 'orange' }));

  // Pengingat kontrak dari server untuk seluruh role; fallback untuk demo offline.
  const contractRows = Array.isArray(window.contractReminders)
    ? window.contractReminders.map(e => ({
        employee: e,
        days: Number(e.days_remaining)
      }))
    : state.employees.map(e => ({
        employee: e,
        days: contractReminderDaysLeft(e.contractEnd)
      }));

  contractRows
    .filter(x => Number.isInteger(x.days) && x.days >= 0 && x.days <= 6)
    .sort((a, b) => a.days - b.days)
    .forEach(x => items.push({
      icon: 'file',
      title: 'Kontrak segera berakhir',
      meta: x.employee.name + ' Â· ' + (x.days === 0 ? 'Berakhir hari ini' : 'Sisa ' + x.days + ' hari'),
      page: 'employee-directory',
      color: 'orange'
    }));

  return items.slice(0, limit || items.length);
}
function dashboard() {
  const active = state.employees.filter(e => e.status === 'Aktif').length;
  const present = presentCount();
  const pending = pendingCount();
  const expiring = expiringEmployees();
  const pt = payrollTotals(payPeriod);
  const { donut, legend } = deptDonut();
  const weekly = barChart([11, 12, 10, 13, 12, 9, 2], ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min']);
  const newest = [...state.employees].sort((a, b) => b.join.localeCompare(a.join)).slice(0, 5);
  const quick = [
    ['user-plus', 'Tambah Karyawan', 'add:employee'],
    ['clock', 'Absensi Hari Ini', 'goto:attendance-today'],
    ['calendar', 'Pengajuan Cuti', 'add:leave'],
    ['timer', 'Ajukan Lembur', 'add:overtime'],
    ['calculator', 'Hitung Gaji', 'process-payroll'],
    ['briefcase', 'Buka Lowongan', 'add:vacancy']
  ];
  return header('Dashboard HCM', 'Ringkasan karyawan, kehadiran, pengajuan tertunda, kontrak berakhir, dan rekrutmen.',
    `<label class="toolbar-right">${icon('calendar')}<select id="period" class="period">${options(state.periods.map(p=>p.period),payPeriod)}</select></label>`)
    + `<div class="kpis">
      ${kpi('TOTAL KARYAWAN', NUM(active), 'users', 'â†— +2', 'bulan ini')}
      ${kpi('HADIR HARI INI', present + '/' + state.attendanceToday.length, 'clock', 'â— ' + Math.round(present / state.attendanceToday.length * 100) + '%', 'termasuk dinas luar', 'green')}
      ${kpi('PENGAJUAN TERTUNDA', NUM(pending), 'clipboard', 'Perlu tindakan', 'cuti, lembur, koreksi', 'orange')}
      ${kpi('KONTRAK BERAKHIR', NUM(expiring.length), 'file', 'â‰¤ 120 hari', 'perlu perpanjangan', 'red')}
      ${kpi('PAYROLL '+payPeriod.toUpperCase(), short(pt.net), 'wallet', state.batches[payPeriod]?.status||'Draft', 'netto ' + pt.count + ' karyawan', 'purple')}
    </div>`
    + `<div class="cards-row">
      ${panel('Kehadiran 7 Hari Terakhir', 'Jumlah karyawan hadir per hari (simulasi).', weekly)}
      ${panel('Komposisi Karyawan', 'Distribusi karyawan per departemen.', `<div style="display:flex;align-items:center;gap:16px;flex-wrap:wrap">${donut}${legend}</div>`)}
      ${panel('Kontrak Akan Berakhir', 'Kontrak yang perlu ditindaklanjuti.', expiring.length ? expiring.map(e => `<div class="listrow"><div><strong>${esc(e.name)}</strong><small>${esc(e.position)} Â· ${fmtDate(e.contractEnd)}</small></div>${badge(daysLeft(e.contractEnd) + ' hari', 'orange')}</div>`).join('') : '<div class="muted">Tidak ada kontrak yang mendekati berakhir.</div>', `<button class="link" data-action="goto:employee-contracts">Lihat Semua â†’</button>`)}
      ${panel('Pengajuan Menunggu', 'Persetujuan yang belum diproses.', pendingList(4).map(x => `<div class="listrow"><span class="square-icon ${x.color}">${icon(x.icon)}</span><div style="flex:1"><strong>${x.title}</strong><small>${esc(x.meta)}</small></div>${badge('Menunggu')}</div>`).join('') || '<div class="muted">Tidak ada pengajuan tertunda.</div>', `<button class="link" data-action="goto:leave-requests">Lihat Semua â†’</button>`)}
    </div>`
    + `<div class="midgrid">
      ${panel('Karyawan Terbaru', 'Direktori karyawan berdasarkan tanggal bergabung.', table(['Karyawan', 'Departemen', 'Bergabung', 'Status'], newest.map(e => [avatarCell(e), esc(e.dept), fmtDate(e.join), badge(e.status)])), `<button class="link" data-action="goto:employee-directory">Direktori â†’</button>`)}
      ${panel('Aktivitas Persetujuan', 'Antrean approval lintas modul.', pendingList(5).map(x => `<div class="listrow"><span class="square-icon ${x.color}">${icon(x.icon)}</span><div style="flex:1"><strong>${x.title}</strong><small>${esc(x.meta)}</small></div>${badge('Menunggu')}</div>`).join('') || '<div class="muted">Tidak ada aktivitas.</div>', `<button class="link" data-action="goto:leave-requests">Buka Approval â†’</button>`)}
    </div>`
    + panel('Akses Cepat', '', `<div class="quickgrid">${quick.map(([ic, label, action]) => `<button class="quickbtn" data-action="${action}"><span class="square-icon">${icon(ic)}</span>${label}</button>`).join('')}</div>`)
    + `<p class="footnote">Seluruh angka dan identitas pada halaman ini adalah simulasi untuk presentasi. Tidak terhubung ke database, mesin absensi, bank, atau layanan eksternal.</p>`;
}

function dashAttendance() {
  const total = state.attendanceToday.length;
  const present = presentCount();
  const late = attendanceCount('Terlambat');
  const leaveN = attendanceCount('Cuti') + attendanceCount('Sakit');
  const dinas = attendanceCount('Dinas Luar');
  const rows = state.attendanceToday.map(a => [
    avatarCell(emp(a.emp)), esc(a.shift), a.in === '-' ? 'â€”' : a.in, a.out === '-' ? 'â€”' : a.out, badge(a.status), esc(a.location)
  ]);
  return header('Dashboard Kehadiran', 'Ringkasan kehadiran harian, keterlambatan, dan validasi lokasi kerja.',
    `<button class="btn primary" data-action="goto:attendance-today">${icon('clock')}Absensi Hari Ini</button>`)
    + `<div class="kpis">
      ${kpi('HADIR', present + '/' + total, 'check', Math.round(present / total * 100) + '%', 'dari total karyawan', 'green')}
      ${kpi('TERLAMBAT', NUM(late), 'timer', 'Perlu perhatian', 'di atas 08:15', 'orange')}
      ${kpi('IZIN / SAKIT', NUM(leaveN), 'heart', 'Terdata', 'dengan dokumen', 'red')}
      ${kpi('DINAS LUAR', NUM(dinas), 'map-pin', 'Terverifikasi', 'lokasi site', 'purple')}
      ${kpi('LOKASI AKTIF', NUM(state.locations.filter(l => l.status === 'Aktif').length), 'map-pin', 'Validasi GPS', 'radius terdaftar')}
    </div>`
    + `<div class="cards-row">
      ${panel('Tren Kehadiran Mingguan', 'Hadir vs terlambat (simulasi).', barChart([11, 12, 10, 13, 12], ['Sen', 'Sel', 'Rab', 'Kam', 'Jum'], [1, 2, 1, 2, 1]) + `<div class="legend" style="margin-top:10px"><span><b></b>Hadir</span><span><b class="light"></b>Terlambat</span></div>`)}
      ${panel('Rekap Status Hari Ini', 'Distribusi status absensi.', `<div class="statline" style="flex-direction:column;gap:10px">${[['Hadir', attendanceCount('Hadir'), 'green'], ['Terlambat', late, 'orange'], ['Dinas Luar', dinas, 'purple'], ['Cuti', attendanceCount('Cuti'), ''], ['Sakit', attendanceCount('Sakit'), 'red']].map(([l, v, c]) => `<div class="listrow" style="padding:8px 0"><span>${badge(l, c)}</span><b>${v} karyawan</b></div>`).join('')}</div>`)}
      ${panel('Lokasi Kerja', 'Validasi radius absensi.', state.locations.map(l => `<div class="listrow"><span class="square-icon">${icon('map-pin')}</span><div style="flex:1"><strong>${esc(l.name)}</strong><small>Radius ${esc(l.radius)} Â· ${l.employees} karyawan</small></div>${badge(l.status)}</div>`).join(''), `<button class="link" data-action="goto:attendance-location">Kelola â†’</button>`)}
    </div>`
    + panel('Absensi Hari Ini', 'Senin, 7 Desember 2026 Â· data simulasi.', searchBar() + table(['Karyawan', 'Shift', 'Masuk', 'Keluar', 'Status', 'Lokasi'], filterRows(rows)))
    + `<p class="footnote">Tidak ada koneksi ke mesin absensi atau GPS nyata. Validasi lokasi hanya ilustrasi alur.</p>`;
}
function dashRecruitment() {
  const open = openVacancies();
  const totalApp = state.applicants.length;
  const interview = state.applicants.filter(a => a.stage === 'Interview').length;
  const offering = state.applicants.filter(a => a.stage === 'Offering').length;
  const hired = state.applicants.filter(a => a.stage === 'Diterima').length;
  return header('Dashboard Rekrutmen', 'Ringkasan lowongan, pelamar, dan tahapan seleksi.',
    `<button class="btn primary" data-action="add:vacancy">${icon('plus')}Buka Lowongan</button>`)
    + `<div class="kpis">
      ${kpi('LOWONGAN DIBUKA', NUM(open.length), 'briefcase', 'Aktif', 'menunggu kandidat', 'green')}
      ${kpi('TOTAL PELAMAR', NUM(totalApp), 'users', 'â†— +6', 'bulan ini')}
      ${kpi('TAHAP INTERVIEW', NUM(interview), 'user', 'Proses', 'perlu jadwal', 'orange')}
      ${kpi('OFFERING', NUM(offering), 'award', 'Proses', 'negosiasi', 'purple')}
      ${kpi('DITERIMA', NUM(hired), 'check', 'Selesai', 'kandidat lolos', 'green')}
    </div>`
    + `<div class="cards-row">
      ${panel('Pipeline Rekrutmen', 'Jumlah kandidat per tahap.', `<div style="display:grid;gap:10px">${['Screening', 'Interview', 'Offering', 'Diterima'].map(st => { const n = state.applicants.filter(a => a.stage === st).length; const pct = totalApp ? Math.round(n / totalApp * 100) : 0; return `<div><div class="listrow" style="padding:6px 0"><strong>${st}</strong><b>${n}</b></div><div class="progress"><i style="width:${pct}%"></i></div></div>`; }).join('')}</div>`)}
      ${panel('Lowongan Aktif', 'Posisi yang sedang dibuka.', `<div style="display:grid;gap:12px">${open.map(v => `<div><div class="listrow" style="padding:6px 0"><div><strong>${esc(v.title)}</strong><small>${esc(v.dept)} Â· ${esc(v.location)}</small></div>${badge(v.status)}</div><div class="progress"><i style="width:${Math.min(100, Math.round(v.applicants / 30 * 100))}%"></i></div></div>`).join('') || '<div class="muted">Belum ada lowongan dibuka.</div>'}</div>`, `<button class="link" data-action="goto:job-vacancies">Kelola â†’</button>`)}
      ${panel('Pelamar Terbaru', 'Kandidat yang baru masuk.', state.applicants.slice(0, 5).map(a => `<div class="listrow"><span class="avatar-sm p${(a.id.charCodeAt(a.id.length - 1) % 6) + 1}">${initials(a.name)}</span><div style="flex:1"><strong>${esc(a.name)}</strong><small>${esc((vac(a.vacancy) || {}).title || '')} Â· ${a.stage}</small></div>${badge(a.status)}</div>`).join(''))}
    </div>`
    + panel('Lowongan Kerja', 'Daftar lowongan dan jumlah pelamar.', searchBar() + table(['Kode', 'Lowongan', 'Departemen', 'Tipe', 'Pelamar', 'Ditutup', 'Status'], filterRows(state.vacancies.map(v => [v.code, `<b>${esc(v.title)}</b>`, esc(v.dept), esc(v.type), NUM(v.applicants), fmtDate(v.closing), badge(v.status)]))))
    + `<p class="footnote">Data pelamar adalah simulasi. Portal publik tidak terhubung ke sistem eksternal.</p>`;
}
function attendanceToday() {
  const rows = state.attendanceToday.map(a => {
    const e = emp(a.emp);
    const clockOut = String(a.out || '').slice(0, 5);
    const overtimeStatus = /^(2[0-3]:[0-5]\d|24:00|00:00)$/.test(clockOut) ? 'Lembur' : 'Reguler';
    return [avatarCell(e), esc(a.shift), a.in === '-' ? '—' : a.in, a.out === '-' ? '—' : a.out, badge(a.status), esc(a.location), badge(overtimeStatus), `<button class="link" data-action="detail:attendance:${a.emp}">Detail</button>`];
  });
  return header('Absensi Hari Ini', 'Senin, 7 Desember 2026 Â· clock in/out simulasi dengan validasi lokasi dan shift.',
    `<button class="btn primary" data-action="add:correction">${icon('edit')}Koreksi Absensi</button>`)
    + `<div class="kpis">
      ${kpi('HADIR', NUM(presentCount()), 'check', 'Tepat waktu', 'termasuk dinas luar', 'green')}
      ${kpi('TERLAMBAT', NUM(attendanceCount('Terlambat')), 'timer', '> 08:15', 'perlu tindak lanjut', 'orange')}
      ${kpi('CUTI / IZIN', NUM(attendanceCount('Cuti') + attendanceCount('Izin')), 'calendar', 'Terdata', 'pengajuan disetujui', 'purple')}
      ${kpi('SAKIT', NUM(attendanceCount('Sakit')), 'heart', 'Dokumen', 'surat dokter', 'red')}
      ${kpi('DINAS LUAR', NUM(attendanceCount('Dinas Luar')), 'map-pin', 'Site', 'lokasi terverifikasi')}
    </div>`
    + panel('Daftar Kehadiran', 'Klik detail untuk melihat riwayat singkat karyawan.', searchBar() + table(['Karyawan', 'Shift', 'Masuk', 'Keluar', 'Status', 'Status', 'Lokasi', 'Aksi'], filterRows(rows)))
    + `<p class="footnote">Jam dan status bersifat ilustrasi. Pada sistem produksi, absensi akan berasal dari perangkat/mesin absensi dengan validasi lokasi.</p>`;
}

function leaveCalendarCategory(type) {
  return /Sakit/i.test(type) ? 'sakit' : /Izin/i.test(type) ? 'izin' : 'cuti';
}

function showLeaveCalendarDay(iso) {
  const leaves = state.leaves.filter(l =>
    l.emp === window.__leaveMeCode && l.start <= iso && iso <= l.end && l.status !== 'Ditolak'
  );
  const holidays = state.holidays.filter(h =>
    h.date === iso && h.status === 'Aktif'
  );

  const items = [
    ...leaves.map(l => ({
      category: leaveCalendarCategory(l.type),
      name: emp(l.emp).name,
      type: l.type,
      detail: l.no,
      status: l.status
    })),
    ...holidays.map(h => ({
      category: 'libur',
      name: h.name,
      type: 'Hari Libur',
      detail: h.type || 'Libur nasional',
      status: 'Aktif'
    }))
  ];

  const labels = {
    cuti: 'Cuti',
    izin: 'Izin',
    sakit: 'Sakit',
    libur: 'Libur'
  };

  const body = items.length
    ? `<div class="cal-detail-list">${items.map(item => `
        <div class="cal-detail-item">
          <span class="cal-dot ${item.category}"></span>
          <div class="cal-detail-info">
            <strong>${esc(item.name)}</strong>
            <small>${labels[item.category]} Â· ${esc(item.type)}</small>
            <small>${esc(item.detail)} Â· ${esc(item.status)}</small>
          </div>
        </div>`).join('')}</div>`
    : '<div class="muted">Tidak ada cuti, izin, sakit, atau libur pada tanggal ini.</div>';

  modal('Detail Kalender â€” ' + iso.split('-').reverse().join('/'), body);
}

let leaveCalendarMonth = new Date();

function changeLeaveCalendarMonth(offset) {
  leaveCalendarMonth = new Date(
    leaveCalendarMonth.getFullYear(),
    leaveCalendarMonth.getMonth() + offset,
    1
  );
  render();
}

function leaveCalendar() {
  const year = leaveCalendarMonth.getFullYear();
  const month = leaveCalendarMonth.getMonth();
  const monthDate = new Date(year, month, 1);
  const monthLabel = monthDate.toLocaleDateString('id-ID', {
    month: 'long',
    year: 'numeric'
  });
  const first = new Date(year, month, 1);
  const offset = (first.getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const prevDays = new Date(year, month, 0).getDate();
  const cells = [];

  for (let i = offset - 1; i >= 0; i--) {
    cells.push({ day: prevDays - i, other: true, iso: null });
  }

  for (let d = 1; d <= daysInMonth; d++) {
    const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    cells.push({ day: d, other: false, iso });
  }

  let extra = 1;
  while (cells.length % 7 !== 0) {
    cells.push({ day: extra++, other: true, iso: null });
  }

  const grid = cells.map(c => {
    if (c.other) {
      return `<div class="cal-day other"><div class="dnum">${c.day}</div></div>`;
    }

    const leaves = state.leaves.filter(l =>
      l.emp === window.__leaveMeCode && l.start <= c.iso && c.iso <= l.end && l.status !== 'Ditolak'
    );

    const holidays = state.holidays.filter(h =>
      h.date === c.iso && h.status === 'Aktif'
    );

    const categories = new Set([
      ...leaves.map(l => leaveCalendarCategory(l.type)),
      ...(holidays.length ? ['libur'] : [])
    ]);

    const dots = ['cuti', 'izin', 'sakit', 'libur']
      .filter(category => categories.has(category))
      .map(category => `<span class="cal-dot ${category}" title="${category}"></span>`)
      .join('');

    const hasEvents = categories.size > 0;

    return `<button type="button"
      class="cal-day cal-day-button ${c.iso === TODAY ? 'today' : ''} ${hasEvents ? 'has-events' : ''}"
      data-action="calendar-day:${c.iso}"
      aria-label="Lihat kejadian tanggal ${c.day}">
      <div class="dnum">${c.day}</div>
      <div class="cal-dots">${dots}</div>
    </button>`;
  }).join('');

  const employee = state.employees.find(e => e.id === window.__leaveMeCode);
  return header('Kalender Cuti', employee
    ? `Kalender cuti, izin, sakit, dan hari libur untuk ${employee.name}.`
    : 'Kalender cuti, izin, sakit, dan hari libur untuk akun Anda.',
    `<button class="btn primary" data-action="add:leave">${icon('plus')}Ajukan Cuti</button>`)
    + panel('Kalender', '',
      `<div class="leave-calendar">
        <div class="leave-calendar-top">
          <strong>${monthLabel}</strong>
          <div class="leave-calendar-nav">
            <button type="button" class="calendar-nav-btn" data-action="calendar-prev" aria-label="Bulan sebelumnya">â€¹</button>
            <button type="button" class="calendar-today-btn" data-action="calendar-today">Hari ini</button>
            <button type="button" class="calendar-nav-btn" data-action="calendar-next" aria-label="Bulan berikutnya">â€º</button>
          </div>
        </div>
        <div class="legend leave-calendar-legend">
          <span><b class="legend-cuti"></b>Cuti</span>
          <span><b class="legend-izin"></b>Izin</span>
          <span><b class="legend-sakit"></b>Sakit</span>
          <span><b class="legend-libur"></b>Libur</span>
        </div>
        <div class="cal">
          <div class="cal-week">${['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map(d => `<div>${d}</div>`).join('')}</div>
          <div class="cal-grid">${grid}</div>
        </div>
      </div>`)
    + `<p class="footnote">Klik tanggal untuk melihat seluruh kejadian pada tanggal tersebut.</p>`;
}
function orgStructure() {
  const director = `<div class="org-top"><div class="org-card head"><b>Direktur Utama</b><small>CV Teknologi Berjaya</small></div></div>`;
  const cards = state.departments.map(d => {
    const members = state.employees.filter(e => e.dept === d.name);
    return `<div class="org-unit"><div class="org-unit-head"><b>${esc(d.name)}</b><small>Kepala: ${esc(d.head)} Â· ${members.length} anggota</small></div><div class="org-unit-body">${members.map(e => `<span class="chip">${esc(initials(e.name))} Â· ${esc(e.name)}</span>`).join('') || '<span class="muted">Belum ada anggota</span>'}</div></div>`;
  }).join('');
  return header('Struktur Organisasi', 'Hierarki departemen dan anggota tim (simulasi).',
    `<button class="btn" data-action="goto:approval-hierarchy">${icon('git-branch')}Hierarki Persetujuan</button>`)
    + `<div class="statline"><div class="mini">Departemen<b>${state.departments.length}</b><small>unit organisasi</small></div><div class="mini">Divisi<b>${divisionNames().length}</b><small>${esc(divisionNames().join(', '))}</small></div><div class="mini">Total Karyawan<b>${state.employees.length}</b><small>aktif</small></div><div class="mini">Rasio Span<b>1 : ${(state.employees.length / state.departments.length).toFixed(1)}</b><small>rata-rata per departemen</small></div></div>`
    + director
    + panel('Departemen & Anggota', 'Kepala departemen dan anggota yang terdaftar.', `<div class="org-grid">${cards}</div>`)
    + `<p class="footnote">Struktur ini adalah representasi sederhana. Pada implementasi produksi, hierarki mengikuti data jabatan dan aturan approval.</p>`;
}
function selectionPipeline() {
  const stages = ['Screening', 'Interview', 'Offering', 'Diterima', 'Ditolak'];
  const panels = stages.map(st => {
    const list = state.applicants.filter(a => a.stage === st);
    return panel(st + ` <span class="badge gray">${list.length}</span>`, '',
      list.length ? list.map(a => `<div class="listrow"><span class="avatar-sm p${(a.id.charCodeAt(a.id.length - 1) % 6) + 1}">${initials(a.name)}</span><div style="flex:1"><strong>${esc(a.name)}</strong><small>${esc((vac(a.vacancy) || {}).title || '')} Â· Skor ${a.score}</small></div>${st === 'Ditolak' ? badge('Ditolak') : `<button class="link" data-action="detail:applicant:${a.id}">Detail</button>`}</div>`).join('') : '<div class="muted" style="padding:8px 0">Tidak ada kandidat.</div>',
      `<button class="link" data-action="goto:applicants">Semua â†’</button>`);
  }).join('');
  return header('Tahapan Seleksi', 'Pipeline rekrutmen sederhana â€” pendaftaran mandiri dan kelanjutan tahapan seleksi.',
    `<button class="btn primary" data-action="add:applicant">${icon('plus')}Tambah Pelamar</button>`)
    + panel('Ringkasan Pipeline', 'Jumlah kandidat per tahap seleksi.', `<div class="statline">${stages.map(st => `<div class="mini">${st}<b>${state.applicants.filter(a => a.stage === st).length}</b><small>kandidat</small></div>`).join('')}</div>`)
    + `<div class="grid3">${panels}</div>`
    + `<p class="footnote">Tahapan seleksi bersifat manual. Tidak ada tes online otomatis atau AI screening pada MVP.</p>`;
}


function moneyValue(v) {
  return FMT(Number(v || 0));
}
function backendPayslipHTML(slip) {
  const e = slip.employee || {};
  const period = slip.period || {};
  const lines = Array.isArray(slip.lines) ? slip.lines : [];
  const earnings = lines.filter(x => String(x.type || '').toLowerCase() === 'earning');
  const deductions = lines.filter(x => String(x.type || '').toLowerCase() === 'deduction');
  const lineRows = items => items.map(x =>
    `<tr><td>${esc(x.name || 'Komponen')}</td><td>${moneyValue(x.amount)}</td></tr>`
  ).join('') || '<tr><td colspan="2">Tidak ada rincian.</td></tr>';
  const payment = slip.payment || {};
  return `<div class="payslip">
    <div class="payslip-head"><div><h3>SLIP GAJI KARYAWAN</h3>
      <div class="muted">Periode ${esc(period.name || 'â€”')}</div>
      <div class="muted">CV Teknologi Berjaya</div></div>
      <img src="assets/logo-tekber.png" alt="TekBer"></div>
    <div class="payslip-meta">
      <div><span>Nama Karyawan</span><b>${esc(e.name || 'â€”')}</b></div>
      <div><span>NIK / ID</span><b>${esc(e.code || 'â€”')}</b></div>
      <div><span>Jabatan</span><b>${esc(e.position?.title || 'â€”')}</b></div>
      <div><span>Departemen</span><b>${esc(e.position?.department?.name || 'â€”')}</b></div>
      <div><span>Status Pembayaran</span><b>${esc(slip.payment_status || 'â€”')}</b></div>
      <div><span>Tanggal Pembayaran</span><b>${esc(slip.payment_status === 'Dibayar' ? (payment.paid_on || 'â€”') : 'Belum dibayar')}</b></div>
    </div>
    <div class="payslip-cols">
      <div><div class="panel-title">Pendapatan</div>
        <table class="payslip-table"><thead><tr><th>Komponen</th><th>Nominal</th></tr></thead>
        <tbody>${lineRows(earnings)}<tr><td><b>Total Bruto</b></td><td><b>${moneyValue(slip.gross)}</b></td></tr></tbody></table>
      </div>
      <div><div class="panel-title">Potongan</div>
        <table class="payslip-table"><thead><tr><th>Komponen</th><th>Nominal</th></tr></thead>
        <tbody>${lineRows(deductions)}<tr><td><b>Total Potongan</b></td><td><b>${moneyValue(slip.deduction)}</b></td></tr></tbody></table>
      </div>
    </div>
    <div class="payslip-total"><span>GAJI BERSIH</span><b>${moneyValue(slip.net)}</b></div>
    <p class="footnote">Referensi pembayaran: ${esc(payment.reference || 'â€”')}</p>
  </div>`;
}
async function fetchPayslip(itemId) {
  return await window.api('/api/payroll-items/' + encodeURIComponent(itemId));
}
async function showPayslip(itemId) {
  try {
    const slip = await fetchPayslip(itemId);
    if (!slip || !slip.id) throw new Error('Data slip tidak ditemukan.');
    if (window.userRole && !['admin', 'hrd', 'finance', 'manajemen'].includes(window.userRole)
        && slip.payment_status !== 'Dibayar') {
      throw new Error('Slip belum dibayar atau tidak tersedia.');
    }
    modal('Slip Gaji â€” ' + esc(slip.employee?.name || ''), backendPayslipHTML(slip),
      `<button class="btn primary" data-action="print">${icon('printer')}Cetak Slip</button>`);
  } catch (err) {
    toast(err.message || 'Gagal memuat slip gaji.');
  }
}
// Tombol Slip Gaji di profil / portal karyawan mengirim KODE karyawan (bukan id item payroll).
async function showEmployeePayslip(code, mine) {
  try {
    const privileged = ['admin', 'hrd', 'finance', 'manajemen'].includes(window.userRole);
    let item = null;
    if (privileged && !mine) {
      const byPeriod = window.__payrollItemsByPeriod || {};
      const findIn = list => (list || []).find(i => i.employee && i.employee.code === code);
      item = findIn(byPeriod[payPeriod]);
      if (!item) {
        for (const p of (state.periods || [])) { item = findIn(byPeriod[p.period]); if (item) break; }
      }
      if (!item) throw new Error('Slip gaji karyawan ini belum tersedia. Hitung payroll periode terkait lebih dulu.');
    } else {
      if (!Array.isArray(window.__myPayslips) || !window.__myPayslips.length) {
        try { window.__myPayslips = await loadMyPayslips(); } catch (_) { window.__myPayslips = []; }
      }
      const mySlips = window.__myPayslips || [];
      item = mySlips.find(s => s.period && s.period.name === payPeriod) || mySlips[0] || null;
      if (!item) throw new Error('Belum ada slip gaji yang sudah dibayar untuk akun Anda.');
    }
    return showPayslip(item.id);
  } catch (err) {
    toast(err.message || 'Gagal membuka slip gaji.');
  }
}
async function loadMyPayslips() {
  return await window.api('/api/my-payslips');
}
function payslipPage() {
  const items = (window.__payrollItemsByPeriod && window.__payrollItemsByPeriod[payPeriod]) || [];
  const rows = items.map(item => {
    const e = item.employee || {};
    return [
      `<b>${esc(e.name || 'â€”')}</b> <span class="muted">${esc(e.code || '')}</span>`,
      esc(item.period?.name || payPeriod),
      moneyValue(item.gross),
      moneyValue(item.deduction),
      `<b>${moneyValue(item.net)}</b>`,
      badge(item.payment_status || 'Belum Dibayar'),
      `<button class="link" data-action="detail:payslip:${item.id}">Lihat Slip</button>`
    ];
  });
  const periodSelect = `<label class="toolbar-right">${icon('calendar')}<select id="payslipPeriod" class="period">${options(state.periods.map(p => p.period), payPeriod)}</select></label>`;
  return header('Slip Gaji', 'Slip gaji berdasarkan data payroll server.', periodSelect)
    + panel('Daftar Slip Gaji', 'Pilih periode di kanan atas, lalu cari nama atau NIK karyawan.',
      searchBar() + table(['Karyawan', 'Periode', 'Bruto', 'Potongan', 'Netto', 'Status Pembayaran', 'Aksi'], filterRows(rows)));
}
function recentAttendance(id) {
  const t = state.attendanceToday.find(a => a.emp === id) || { in: '08:00', out: '17:00', status: 'Hadir', location: 'Kantor Pusat' };
  const days = ['2026-12-07', '2026-12-06', '2026-12-05', '2026-12-04', '2026-12-03'];
  return days.map((d, i) => {
    if (i === 0) return { date: d, in: t.in, out: t.out, status: t.status, location: t.location };
    const late = i === 3;
    return { date: d, in: late ? '08:32' : '07:5' + (8 - i), out: '17:0' + i, status: late ? 'Terlambat' : 'Hadir', location: t.location };
  });
}
function essPortal() {
  const e = emp(essEmp);
  const bal = state.balances.find(b => b.emp === e.id) || { quota: 12, used: 0, pending: 0 };
  const remain = Math.max(0, bal.quota - bal.used - bal.pending);
  const rec = state.recap.find(r => r.emp === e.id) || { hadir: 0, telat: 0, hours: 0 };
  const myOt = state.overtimes.filter(o => o.emp === e.id).reduce((s, o) => s + o.hours, 0);
  const p = payrollFor(e, 'November 2026');
  const anns = state.announcements.filter(a => a.status === 'Publikasi').slice(0, 3);
  const att = recentAttendance(e.id);
  const myLeaves = state.leaves.filter(l => l.emp === e.id);
  return header('Employee Self Service', 'Portal karyawan simulasi. Pilih persona demo; bukan autentikasi nyata.',
    `<select class="period" id="essEmployee">${empOptions(essEmp)}</select>`)
    + `<div class="ess-head"><div class="avatar-lg">${initials(e.name)}</div><div><h2>${esc(e.name)}</h2><p>${esc(e.position)} Â· ${esc(e.dept)} Â· ${esc(e.id)}</p></div><div class="ess-spacer"></div><div style="text-align:right"><div class="muted">Sisa Cuti</div><b style="font-size:18px;color:var(--blue)">${remain} hari</b></div></div>`
    + `<div class="kpis">
      ${kpi('SISA CUTI', remain + ' hari', 'calendar', 'dari ' + bal.quota, 'kuota tahunan', 'green')}
      ${kpi('HADIR BULAN INI', rec.hadir + ' hari', 'clock', rec.telat + ' terlambat', 'November 2026')}
      ${kpi('LEMBUR', NUM(myOt) + ' jam', 'timer', 'Total', 'pengajuan & disetujui', 'purple')}
      ${kpi('SLIP GAJI', short(p.net), 'wallet', p.status, 'periode November')}
      ${kpi('PENGAJUAN SAYA', NUM(myLeaves.length), 'clipboard', 'cuti & izin', 'total pengajuan', 'orange')}
    </div>`
    + `<div class="grid2">
      ${panel('Riwayat Kehadiran', '5 hari terakhir (simulasi).', table(['Tanggal', 'Masuk', 'Keluar', 'Status', 'Lokasi'], att.map(a => [fmtDate(a.date), a.in === '-' ? 'â€”' : a.in, a.out === '-' ? 'â€”' : a.out, badge(a.status), esc(a.location)])))}
      ${panel('Pengajuan Cuti & Izin', 'Status pengajuan milik karyawan.', myLeaves.length ? table(['Jenis', 'Periode', 'Hari', 'Status'], myLeaves.map(l => [esc(l.type), fmtDate(l.start) + ' â€“ ' + fmtDate(l.end), l.days, badge(l.status)])) : '<div class="muted">Belum ada pengajuan.</div>', `<button class="link" data-action="add:leave">Ajukan â†’</button>`)}
    </div>`
    + (attMe() ? panel('Absensi Saya', 'Serlok dari GPS perangkat; absen masuk harus di dalam radius lokasi kerja yang disetujui HRD.', `<div class="row-actions">${attBtn('clock', 'Absen Masuk / Pulang', 'btn primary')}${attBtn('location-request', 'Ajukan Titik Lokasi', 'btn')}</div>`) : '')
    + `<div class="grid2">
      ${panel('Slip Gaji Saya', 'Slip yang sudah dibayar dan terhubung dengan akun Anda.', (window.__myPayslips || []).length ? table(['Periode', 'Bruto', 'Potongan', 'Netto', 'Aksi'], window.__myPayslips.map(slip => [esc(slip.period?.name || 'â€”'), moneyValue(slip.gross), moneyValue(slip.deduction), `<b>${moneyValue(slip.net)}</b>`, `<button class="link" data-action="detail:payslip:${slip.id}">Lihat Slip</button>`])) : '<div class="muted">Belum ada slip gaji berstatus Dibayar.</div>')}
      ${panel('Pengumuman', 'Informasi terbaru dari HRD.', anns.map(a => `<div class="listrow"><span class="square-icon">${icon('megaphone')}</span><div style="flex:1"><strong>${esc(a.title)}</strong><small>${esc(a.category)} Â· ${fmtDate(a.date)}</small></div><button class="link" data-action="detail:announcement:${a.id}">Baca</button></div>`).join(''))}
    </div>`
    + panel('Aksi Cepat Karyawan', '', `<div class="quickgrid">${[
      ['calendar', 'Ajukan Cuti', 'add:leave'],
      ['timer', 'Ajukan Lembur', 'add:overtime'],
      ['clipboard', 'Isi Timesheet', 'add:timesheet'],
      ['file', 'Unduh Slip Gaji', 'detail:payslip-me:' + e.id],
      ['megaphone', 'Pengumuman', 'goto:announcements'],
      ['user', 'Profil Saya', 'detail:employee:' + e.id]
    ].map(([ic, label, action]) => `<button class="quickbtn" data-action="${action}"><span class="square-icon">${icon(ic)}</span>${label}</button>`).join('')}</div>`)
    + `<p class="footnote">Portal karyawan adalah simulasi. PWA/responsive menjadi pendekatan awal pada implementasi produksi.</p>`;
}

function careersPortal() {
  const open = openVacancies();
  return header('Portal Lowongan Publik', 'Halaman simulasi portal rekrutmen publik untuk melihat lowongan, melamar, dan mengecek status seleksi.',
    `<button class="btn" data-action="check-status">${icon('search')}Cek Status Lamaran</button><button class="btn primary" data-action="add:applicant">${icon('plus')}Lamar Sekarang</button>`)
    + `<div class="hero"><h2>Bergabung dengan TekBer</h2><p>Kami membangun solusi engineering dan automation. Temukan posisi yang sesuai dengan keahlian Anda dan ikuti proses seleksi secara transparan melalui portal ini.</p><div class="hero-tags"><span>Engineering</span><span>Finance & Tax</span><span>Produksi</span><span>People & Culture</span><span>Full-time Â· Kontrak</span></div></div>`
    + `<div class="statline"><div class="mini">Lowongan Dibuka<b>${open.length}</b><small>posisi tersedia</small></div><div class="mini">Total Pelamar<b>${state.applicants.length}</b><small>data simulasi</small></div><div class="mini">Kandidat Diterima<b>${state.applicants.filter(a => a.stage === 'Diterima').length}</b><small>proses selesai</small></div><div class="mini">Lokasi Kerja<b>${state.locations.filter(l => l.status === 'Aktif').length}</b><small>lokasi aktif</small></div></div>`
    + panel('Lowongan Tersedia', 'Klik lamar untuk mengisi formulir pendaftaran simulasi.',
      `<div class="vacancy-grid">${open.map(v => `<div class="vacancy"><h3>${esc(v.title)}</h3><div class="muted">${esc(v.code)} Â· ${esc(v.dept)}</div><div class="vmeta"><span>${esc(v.type)}</span><span>${esc(v.location)}</span><span>Ditutup ${fmtDate(v.closing)}</span><span>${v.applicants} pelamar</span></div><button class="btn primary small" data-action="apply:${v.code}">${icon('arrow-right')}Lamar Posisi Ini</button></div>`).join('') || '<div class="muted">Belum ada lowongan dibuka.</div>'}</div>`)
    + `<div class="grid2">
      ${panel('Alur Pendaftaran', 'Langkah sederhana pada portal publik.', `<div class="timeline">${[['Pilih lowongan', 'Lihat detail posisi dan kualifikasi.'], ['Isi formulir', 'Lengkapi data diri dan kontak.'], ['Unggah dokumen', 'CV dan dokumen pendukung (simulasi).'], ['Bukti pendaftaran', 'Nomor pendaftaran ditampilkan.'], ['Cek status', 'Pantau tahapan seleksi berikutnya.']].map(([t, d], i) => `<div class="titem"><b>${t}</b><small>Langkah ${i + 1}</small><p>${d}</p></div>`).join('')}</div>`)}
      ${panel('Kontak & Informasi', 'Pertanyaan seputar rekrutmen.', `<div class="listrow"><span class="square-icon">${icon('mail')}</span><div style="flex:1"><strong>rekrutmen@tekber.co.id</strong><small>Email rekrutmen (simulasi)</small></div></div><div class="listrow"><span class="square-icon">${icon('phone')}</span><div style="flex:1"><strong>021-5550-1234</strong><small>Seninâ€“Jumat, 08.00â€“17.00 WIB</small></div></div><div class="listrow"><span class="square-icon">${icon('map-pin')}</span><div style="flex:1"><strong>Jakarta Â· Cikarang Â· Surabaya</strong><small>Lokasi penempatan</small></div></div><div class="notice warning">Portal ini hanya simulasi. Data pelamar disimpan di browser lokal dan tidak dikirim ke mana pun.</div>`)}
    </div>`
    + `<p class="footnote">Pada MVP, portal publik terhubung dengan data pelamar internal secara simulasi. Unggah dokumen dan verifikasi email belum tersedia.</p>`;
}

/* ------------------------------------------------------------ list pages */
let employeeDirectoryType = 'Semua';
let employeeFilterDraft = null;
let employeeFilterOpen = false;
let employeeDownloadOpen = false;
let employeeActionMenuOpen = null;
let employeeDirectoryPage = 1;
const EMPLOYEE_DIRECTORY_PAGE_SIZE = 12;
let vacancyFilterOpen = false;
let vacancyDownloadOpen = false;
let vacancyFilter = { type: 'Semua', status: 'Semua', sort: 'newest' };
let vacancyFilterDraft = { ...vacancyFilter };
let vacancyPage = 1;
const VACANCY_PAGE_SIZE = 15;
let applicantFilterOpen = false;
let applicantDownloadOpen = false;
let applicantFilter = { stage: 'Semua', status: 'Semua', sort: 'newest' };
let applicantFilterDraft = { ...applicantFilter };
let applicantPage = 1;
const APPLICANT_PAGE_SIZE = 15;
function filteredApplicants() {
  const q = filterText.toLowerCase().trim();
  return state.applicants.filter(a =>
    (applicantFilter.stage === 'Semua' || a.stage === applicantFilter.stage) &&
    (applicantFilter.status === 'Semua' || a.status === applicantFilter.status) &&
    (!q || [a.id, a.code, a.name, (vac(a.vacancy) || {}).title || a.vacancy, a.email, a.stage, a.status].some(value => String(value || '').toLowerCase().includes(q)))
  ).sort((a, b) => applicantFilter.sort === 'name'
    ? String(a.name).localeCompare(String(b.name), 'id')
    : String(b.applied_at || b.applied || '').localeCompare(String(a.applied_at || a.applied || '')));
}
function applicantRows(applicants) {
  return applicants.map(a => {
    const row = [`<b>${esc(a.id)}</b>`, esc(a.name), esc((vac(a.vacancy) || {}).title || a.vacancy), esc(a.email), fmtDate(a.applied), badge(a.stage, 'purple'), badge(a.status)];
    row._applicantId = String(a.id || a.code || '');
    return row;
  });
}
function applicantTools() {
  const option = (value, label, selected) => `<option value="${value}" ${selected === value ? 'selected' : ''}>${label}</option>`;
  return `<div class="toolbar vacancy-toolbar"><label class="employee-search-field"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg><input id="rowSearch" type="search" placeholder="Cari nama, lowongan, email..." value="${esc(filterText)}"></label><div class="employee-filter-wrap applicant-filter-wrap"><button class="btn small employee-icon-button" type="button" data-action="applicant-filter" title="Filter pelamar" aria-label="Filter pelamar" aria-expanded="${applicantFilterOpen}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h16M7 10h10M10 15h4"/><path d="M19 14v6M16 17h6"/></svg></button>${applicantFilterOpen ? `<div class="employee-filter-menu applicant-filter-menu"><label for="applicantStageFilter">Tahap Seleksi</label><select id="applicantStageFilter" class="input">${option('Semua','Semua tahap',applicantFilterDraft.stage)}${['Screening','Interview','Offering','Diterima','Ditolak'].map(x=>option(x,x,applicantFilterDraft.stage)).join('')}</select><label for="applicantStatusFilter">Status Pelamar</label><select id="applicantStatusFilter" class="input">${option('Semua','Semua status',applicantFilterDraft.status)}${['Proses','Selesai'].map(x=>option(x,x,applicantFilterDraft.status)).join('')}</select><label for="applicantSortFilter">Urutkan</label><select id="applicantSortFilter" class="input">${option('newest','Lamaran terbaru',applicantFilterDraft.sort)}${option('name','Nama pelamar',applicantFilterDraft.sort)}</select><div class="employee-filter-actions"><button type="button" class="btn small" data-action="applicant-filter-reset">Reset Filter</button><button type="button" class="btn primary small" data-action="applicant-filter-apply">Terapkan</button></div></div>`:''}</div><div class="employee-download-wrap applicant-download-wrap"><button class="btn small employee-icon-button" type="button" data-action="applicant-download" title="Download" aria-label="Download" aria-expanded="${applicantDownloadOpen}">${icon('download')}</button>${applicantDownloadOpen?`<div class="employee-download-menu applicant-download-menu"><button type="button" data-action="applicant-export-excel">${icon('file')}<span>Export Excel</span></button><button type="button" data-action="applicant-export-pdf">${icon('file-pdf')}<span>Export PDF</span></button></div>`:''}</div></div>`;
}
function filteredVacancies() {
  const q = filterText.toLowerCase().trim();
  return state.vacancies.filter(v =>
    (vacancyFilter.type === 'Semua' || v.type === vacancyFilter.type) &&
    (vacancyFilter.status === 'Semua' || v.status === vacancyFilter.status) &&
    (!q || [v.code, v.title, v.dept, v.type, v.location, v.status].some(value => String(value || '').toLowerCase().includes(q)))
  ).sort((a, b) => vacancyFilter.sort === 'title'
    ? String(a.title).localeCompare(String(b.title), 'id')
    : vacancyFilter.sort === 'closing'
      ? String(a.closing || '').localeCompare(String(b.closing || ''))
      : String(b.code || '').localeCompare(String(a.code || '')));
}
function vacancyRows(vacancies) {
  return vacancies.map(v => {
    const row = [`<b>${esc(v.code)}</b>`, esc(v.title), esc(v.dept), esc(v.type), esc(v.location), NUM(v.applicants), fmtDate(v.closing), badge(v.status)];
    row._vacancyCode = String(v.code || '');
    return row;
  });
}
function vacancyTools() {
  const option = (value, label, selected) => `<option value="${value}" ${selected === value ? 'selected' : ''}>${label}</option>`;
  return `<div class="toolbar vacancy-toolbar"><label class="employee-search-field"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg><input id="rowSearch" type="search" placeholder="Cari kode atau lowongan..." value="${esc(filterText)}"></label><div class="employee-filter-wrap vacancy-filter-wrap"><button class="btn small employee-icon-button" type="button" data-action="vacancy-filter" title="Filter lowongan" aria-label="Filter lowongan" aria-expanded="${vacancyFilterOpen}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h16M7 10h10M10 15h4"/><path d="M19 14v6M16 17h6"/></svg></button>${vacancyFilterOpen ? `<div class="employee-filter-menu vacancy-filter-menu"><label for="vacancyTypeFilter">Tipe Lowongan</label><select id="vacancyTypeFilter" class="input">${option('Semua', 'Semua tipe', vacancyFilterDraft.type)}${['Full-time', 'Kontrak', 'Magang'].map(v => option(v, v, vacancyFilterDraft.type)).join('')}</select><label for="vacancyStatusFilter">Status Lowongan</label><select id="vacancyStatusFilter" class="input">${option('Semua', 'Semua status', vacancyFilterDraft.status)}${['Dibuka', 'Ditutup'].map(v => option(v, v, vacancyFilterDraft.status)).join('')}</select><label for="vacancySortFilter">Urutkan</label><select id="vacancySortFilter" class="input">${option('newest', 'Lowongan terbaru', vacancyFilterDraft.sort)}${option('title', 'Judul lowongan', vacancyFilterDraft.sort)}${option('closing', 'Tanggal ditutup', vacancyFilterDraft.sort)}</select><div class="employee-filter-actions"><button type="button" class="btn small" data-action="vacancy-filter-reset">Reset Filter</button><button type="button" class="btn primary small" data-action="vacancy-filter-apply">Terapkan</button></div></div>` : ''}</div><div class="employee-download-wrap vacancy-download-wrap"><button class="btn small employee-icon-button" type="button" data-action="vacancy-download" title="Download" aria-label="Download" aria-expanded="${vacancyDownloadOpen}">${icon('download')}</button>${vacancyDownloadOpen ? `<div class="employee-download-menu vacancy-download-menu"><button type="button" data-action="vacancy-export-excel">${icon('file')}<span>Export Excel</span></button><button type="button" data-action="vacancy-export-pdf">${icon('file-pdf')}<span>Export PDF</span></button></div>` : ''}</div></div>`;
}
const LIST_BUILDERS = {};
function listView(id) {
  const b = LIST_BUILDERS[id];
  if (!b) return dashboard();
  const def = b();
  let actions = def.actions || '';
  if (def.add) actions += `<button class="btn primary" data-action="add:${def.add.kind}">${icon('plus')}${def.add.label}</button>`;
  if (!actions) actions = '<span class="demo-watermark">Data simulasi untuk presentasi</span>';
  let html = header(def.title, def.sub, actions);
  if (def.stats) html += id === 'job-vacancies'
    ? `<div class="vacancy-stats">${def.stats.map((s, i) => `<article class="vacancy-stat vacancy-stat-${i}"><span class="vacancy-stat-icon">${icon(['briefcase', 'calendar', 'layers', 'users'][i])}</span><div class="vacancy-stat-data"><span class="vacancy-stat-label">${s.label}</span><strong>${s.value}</strong>${s.details ? `<span class="vacancy-type-breakdown">${s.details.map(([type, count]) => `<span>${esc(type)} <b>${count}</b></span>`).join('')}</span>` : `<small>${s.sub || ''}</small>`}</div></article>`).join('')}</div>`
    : `<div class="statline${id === 'employee-directory' ? ' employee-directory-stats' : ''}">${def.stats.map((s, i) => `<div class="mini${id === 'employee-directory' ? ' employee-directory-stat' : ''}">${id === 'employee-directory' ? `<span class="employee-stat-icon employee-stat-icon-${i}">${icon(['users','briefcase','file','graduation'][i] || 'users')}</span>` : ''}<span class="employee-stat-label">${s.label}</span><b>${s.value}</b>${s.sub ? `<small>${s.sub}</small>` : ''}</div>`).join('')}</div>`;
  if (id === 'employee-directory') {
    const rows = filterRows(def.rows);
    const pageCount = Math.max(1, Math.ceil(rows.length / EMPLOYEE_DIRECTORY_PAGE_SIZE));
    employeeDirectoryPage = Math.min(employeeDirectoryPage, pageCount);
    const start = (employeeDirectoryPage - 1) * EMPLOYEE_DIRECTORY_PAGE_SIZE;
    const pageRows = rows.slice(start, start + EMPLOYEE_DIRECTORY_PAGE_SIZE);
    html += panel(def.panelTitle || def.title, def.panelSub || '', table(def.cols, pageRows) + tablePagination({ page: employeeDirectoryPage, total: rows.length, pageSize: EMPLOYEE_DIRECTORY_PAGE_SIZE, actionPrefix: 'employee-page', itemLabel: 'karyawan' }), employeeDirectoryTools(def.extraToolbar));
  } else if (id === 'job-vacancies') {
    const vacancies = filteredVacancies();
    vacancyPage = Math.min(vacancyPage, Math.max(1, Math.ceil(vacancies.length / VACANCY_PAGE_SIZE)));
    const rows = vacancyRows(vacancies.slice((vacancyPage - 1) * VACANCY_PAGE_SIZE, vacancyPage * VACANCY_PAGE_SIZE));
    html += panel(def.panelTitle || def.title, def.panelSub || '', table(def.cols, rows) + tablePagination({ page: vacancyPage, total: vacancies.length, pageSize: VACANCY_PAGE_SIZE, actionPrefix: 'vacancy-page', itemLabel: 'lowongan' }), vacancyTools());
  } else if (id === 'applicants') {
    const applicants = filteredApplicants();
    applicantPage = Math.min(applicantPage, Math.max(1, Math.ceil(applicants.length / APPLICANT_PAGE_SIZE)));
    const rows = applicantRows(applicants.slice((applicantPage - 1) * APPLICANT_PAGE_SIZE, applicantPage * APPLICANT_PAGE_SIZE));
    html += panel(def.panelTitle || def.title, def.panelSub || '', table(def.cols, rows) + tablePagination({ page: applicantPage, total: applicants.length, pageSize: APPLICANT_PAGE_SIZE, actionPrefix: 'applicant-page', itemLabel: 'pelamar' }), applicantTools());
  } else {
    html += panel(def.panelTitle || def.title, def.panelSub || 'Gunakan pencarian untuk memfilter data simulasi.', searchBar(def.extraToolbar) + table(def.cols, filterRows(def.rows)));
  }
  if (def.note) html += `<p class="footnote">${def.note}</p>`;
  if (def.extraPanels) html += def.extraPanels;
  return html;
}

function tablePagination({ page, total, pageSize = 12, actionPrefix = 'table-page', itemLabel = 'data' }) {
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const first = total ? (page - 1) * pageSize + 1 : 0;
  const last = Math.min(page * pageSize, total);
  return `<div class="table-pagination"><span class="table-pagination-summary">Menampilkan <b>${first}â€“${last}</b> dari <b>${total}</b> ${esc(itemLabel)}</span><div class="table-pagination-controls"><span>Halaman ${page} dari ${pageCount}</span><button class="table-page-button" type="button" data-action="${esc(actionPrefix)}-prev" aria-label="Halaman sebelumnya" title="Halaman sebelumnya" ${page <= 1 ? 'disabled' : ''}>${icon('chevron-left')}</button><button class="table-page-button" type="button" data-action="${esc(actionPrefix)}-next" aria-label="Halaman berikutnya" title="Halaman berikutnya" ${page >= pageCount ? 'disabled' : ''}>${icon('chevron-right')}</button></div></div>`;
}

Object.assign(LIST_BUILDERS, {
  accounts: () => {
    const a = state.accounts || { users: [], unlinked: [] };
    const btn = (cmd, id, label) => `<button class="link" data-action="${cmd}-account:${id}">${label}</button>`;
    return {
      title: 'Manajemen User', sub: 'Akun login dan role pengguna.',
      actions: '<button class="btn primary" data-action="new-user">Tambah User</button>',
      cols: ['Nama', 'Email', 'Role', 'Status', 'Aksi'],
      rows: [
        ...a.users.map(u => [
          `<b>${esc(u.name)}</b>`,
          esc(u.email),
          badge(u.role, 'gray'),
          badge(u.is_active ? 'Aktif' : 'Nonaktif', u.is_active ? 'green' : 'orange'),
          btn('edit', u.id, 'Ubah') + ' Â· ' +
            (u.is_active
              ? btn('disable', u.id, 'Nonaktifkan')
              : btn('activate', u.id, 'Aktifkan'))
        ]),
        ...a.unlinked.map(e => [
          `<b>${esc(e.name)}</b>`,
          esc(e.email),
          badge('Belum punya akun', 'orange'),
          'â€”',
          btn('add', e.id, 'Buat akun')
        ])
      ]
    };
  },
  'audit-log': () => ({
    title: 'Audit Log', sub: '200 perubahan data terakhir.',
    cols: ['Waktu', 'Pengguna', 'Aksi', 'Data', 'Perubahan'],
    rows: (state.auditLogs || []).map(l => [
      esc(new Date(l.created_at).toLocaleString('id-ID')), esc(l.user?.name || 'â€”'), esc(l.action),
      `<b>${esc(l.label)}</b><br><span class="muted">${esc(l.subject_type)}</span>`,
      Object.entries(l.changes).map(([k, v]) => `${esc(k)}: ${esc(v.lama ?? 'â€”')} â†’ ${esc(v.baru ?? 'â€”')}`).join('<br>')
    ])
  }),
  'employee-directory': () => ({
    title: 'Direktori Karyawan', sub: 'Profil, kontrak, dokumen, dan riwayat kerja karyawan dalam satu direktori.',
    cols: ['Karyawan', 'Tipe', 'Bergabung', 'Coretax', 'No. HP', 'Email', 'Aksi'],
    extraToolbar: '',
    rows: state.employees
      .filter(e => employeeDirectoryType === 'Semua' || e.type === employeeDirectoryType)
      .map(e => {
       const d = contractReminderDaysLeft(e.contractEnd);
       const warning = d !== null && d >= 0 && d <= 6
         ? badge(d === 0 ? 'Berakhir hari ini' : 'H-' + d, 'orange')
         : 'â€”';
       const rowActions = tableActionDropdown(e.id, [
         { label: 'Detail', icon: 'eye', action: `detail:employee:${e.id}` },
         ...(canManageEmployees() ? [
           { label: 'Edit', icon: 'edit', action: `edit-employee:${e.id}` },
           { label: 'Nonaktifkan', icon: 'user-minus', action: `employee-deactivate:${e.id}`, danger: true, disabled: e.status === 'Nonaktif' }
         ] : [])
       ], employeeActionMenuOpen, 'employee-actions', `Aksi untuk ${e.name}`);
       return [`<div class="cell-main"><span class="avatar-sm p${e.p || 1}">${initials(e.name)}</span><div class="cell-txt"><b>${esc(e.name)}</b><span class="muted">${esc(e.id)}</span></div></div>`, badge(e.type), fmtDate(e.join), e.coretax ? badge(e.coretax, e.coretax.toUpperCase() === 'ADA' ? 'green' : 'gray') : 'â€”', esc(e.phone || 'â€”'), esc(e.email || 'â€”'), rowActions];
     }),
    add: { kind: 'employee', label: 'Tambah' },
    stats: [
      { label: 'Total Karyawan', value: state.employees.length },
      { label: 'Tetap', value: state.employees.filter(e => e.type === 'Tetap').length },
      { label: 'Kontrak', value: state.employees.filter(e => e.type === 'Kontrak').length },
      { label: 'Magang', value: state.employees.filter(e => e.type === 'Magang').length }
    ],
    note: 'Direktori hanya menampilkan data simulasi. Data pribadi pada implementasi produksi dibatasi sesuai kewenangan.'
  }),
  'employee-contracts': () => ({
    title: 'Kontrak Kerja', sub: 'Status kontrak, tanggal mulai, dan masa berlaku setiap karyawan.',
    cols: ['Karyawan', 'Tipe Kontrak', 'Mulai', 'Berakhir', 'Status', 'Aksi'],
    rows: state.employees.map(e => {
      const d = daysLeft(e.contractEnd);
      const st = e.contractEnd === '-' ? 'Permanen' : (d <= 90 ? 'Akan Berakhir' : 'Aktif');
      return [avatarCell(e), badge(e.type), fmtDate(e.join), e.contractEnd === '-' ? 'â€”' : fmtDate(e.contractEnd), badge(st), detailBtn('employee', e.id)];
    }),
    stats: [{ label: 'Akan Berakhir', value: expiringEmployees().length, sub: 'â‰¤ 90 hari' }, { label: 'Kontrak', value: state.employees.filter(e => e.type === 'Kontrak').length, sub: 'karyawan' }],
    note: 'Kontrak berakhir â‰¤ 90 hari perlu ditindaklanjuti HRD untuk perpanjangan atau pengakhiran.'
  }),
  'employee-documents': () => ({
    title: 'Dokumen Karyawan', sub: 'Metadata dokumen karyawan dan status verifikasi.',
    cols: ['Karyawan', 'Dokumen', 'Nomor', 'Diunggah', 'Status', 'Aksi'],
    rows: state.documents.map(d => [avatarCell(emp(d.emp)), esc(d.doc), esc(d.no), fmtDate(d.uploaded), badge(d.status), detailBtn('employee', d.emp)]),
    stats: [{ label: 'Terverifikasi', value: state.documents.filter(d => d.status === 'Terverifikasi').length, sub: 'dokumen' }, { label: 'Perlu Perbarui', value: state.documents.filter(d => d.status === 'Perlu Perbarui').length, sub: 'dokumen' }],
    note: 'Penyimpanan file sebenarnya belum tersedia pada MVP; halaman ini hanya metadata simulasi.'
  }),
  'employee-history': () => ({
    title: 'Riwayat Kerja', sub: 'Riwayat penempatan, promosi, dan rotasi karyawan.',
    cols: ['Karyawan', 'Periode', 'Jabatan', 'Departemen', 'Jenis', 'Catatan'],
    rows: state.history.map(h => [avatarCell(emp(h.emp)), esc(h.period), esc(h.position), esc(h.dept), badge(h.type, 'gray'), esc(h.note)])
  }),
  'employee-onboarding': () => ({
    title: 'Penerimaan Karyawan', sub: 'Checklist penerimaan karyawan baru dan kandidat yang akan bergabung.',
    cols: ['Kandidat / Karyawan', 'Posisi', 'Departemen', 'Tanggal Masuk', 'Checklist', 'Status'],
    rows: state.onboarding.map(o => [`<b>${esc(o.candidate)}</b>`, esc(o.position), esc(o.dept), fmtDate(o.start), o.checklist, badge(o.status)]),
    stats: [{ label: 'Proses', value: state.onboarding.filter(o => o.status === 'Proses').length, sub: 'karyawan baru' }, { label: 'Menunggu', value: state.onboarding.filter(o => o.status === 'Menunggu').length, sub: 'checklist' }],
    note: 'Penerimaan karyawan mencakup administrasi dasar pada MVP, bukan onboarding training dengan learning management system.'
  }),
  'employee-offboarding': () => ({
    title: 'Pengakhiran Kerja', sub: 'Proses pengakhiran kerja dan status clearance karyawan.',
    cols: ['Karyawan', 'Posisi', 'Departemen', 'Tanggal Keluar', 'Alasan', 'Clearance', 'Status'],
    rows: state.offboarding.map(o => [`<b>${esc(o.name)}</b><div class="muted">${esc(o.emp)}</div>`, esc(o.position), esc(o.dept), fmtDate(o.exit), esc(o.reason), o.clearance, badge(o.status)]),
    note: 'Offboarding tambahan seperti exit interview dan talent management berada di luar cakupan MVP.'
  }),
  'departments': () => ({
    title: 'Departemen & Divisi', sub: 'Struktur departemen, divisi, dan kepala unit.',
    cols: ['Departemen', 'Divisi', 'Kepala', 'Jumlah Karyawan', 'Lokasi', 'Status', 'Aksi'],
    rows: state.departments.map(d => [`<b>${esc(d.name)}</b>`, esc(d.division), esc(d.head), NUM(d.count), esc(d.location), badge(d.status), editBtn('department', d._id)]),
    add: canManageEmployees() ? { kind: 'department', label: 'Tambah Departemen' } : null,
    stats: [{ label: 'Departemen', value: state.departments.length, sub: 'unit' }, { label: 'Divisi', value: divisionNames().length, sub: 'kelompok' }, { label: 'Karyawan', value: state.employees.length, sub: 'aktif' }]
  }),
  'positions': () => ({
    title: 'Jabatan & Level', sub: 'Daftar jabatan, level, dan jumlah pemegang posisi.',
    cols: ['Jabatan', 'Level', 'Departemen', 'Jumlah Posisi', 'Status', 'Aksi'],
    rows: state.positions.map(p => [`<b>${esc(p.title)}</b>`, badge(p.level, 'gray'), esc(p.dept), NUM(p.count), badge(p.status), editBtn('position', p._id)]),
    add: canManageEmployees() ? { kind: 'position', label: 'Tambah Jabatan' } : null,
    note: 'Level jabatan menjadi dasar hierarki persetujuan dan struktur organisasi.'
  }),
  'job-descriptions': () => ({
    title: 'Job Description', sub: 'Ringkasan tugas dan kualifikasi setiap jabatan.',
    cols: ['Jabatan', 'Departemen', 'Ringkasan Tugas', 'Kualifikasi', 'Status', 'Aksi'],
    rows: state.jobdesc.map(j => [`<b>${esc(j.title)}</b>`, esc(j.dept), esc(j.summary || 'â€”'), esc(j.qualification || 'â€”'), badge(j.status), editBtn('jobdesc', j._id)])
  }),
  'approval-hierarchy': () => ({
    title: 'Hierarki Persetujuan', sub: 'Alur persetujuan pengajuan lintas modul HCM.',
    cols: ['Jenis Pengajuan', 'Penyetuju 1', 'Penyetuju 2', 'Penyetuju 3', 'Status', 'Aksi'],
    rows: state.approvals.map(a => [`<b>${esc(a.type)}</b>`, esc(a.l1), esc(a.l2), esc(a.l3), badge(a.status), editBtn('approval', a._id)]),
    note: 'Pada implementasi produksi, alur approval mengikuti akun pengguna, izin akses, dan audit log.'
  })
});

Object.assign(LIST_BUILDERS, {
  'attendance-schedule': () => ({
    title: 'Jadwal & Shift', sub: 'Shift kerja, jam istirahat, dan penerapan jadwal.',
    cols: ['Shift', 'Jam Masuk', 'Jam Keluar', 'Istirahat', 'Diterapkan', 'Status'],
    rows: state.shifts.map(s => [`<b>${esc(s.name)}</b>`, s.start, s.end, esc(s.rest), esc(s.apply), badge(s.status)]),
    stats: [{ label: 'Shift Aktif', value: state.shifts.filter(s => s.status === 'Aktif').length, sub: 'jadwal' }, { label: 'Shift Terbatas', value: state.shifts.filter(s => s.status === 'Terbatas').length, sub: 'kondisional' }],
    note: 'Penjadwalan shift pada MVP bersifat statis. Rotasi shift otomatis belum tersedia.'
  }),
  'attendance-location': () => ({
    title: 'Lokasi Kerja', sub: 'Lokasi absensi, radius validasi, dan jumlah karyawan.',
    cols: ['Lokasi', 'Alamat', 'Radius', 'Shift', 'Karyawan', 'Status'],
    rows: state.locations.map(l => [`<b>${esc(l.name)}</b>`, esc(l.address), esc(l.radius), esc(l.shift), NUM(l.employees), badge(l.status)]),
    stats: [{ label: 'Lokasi Aktif', value: state.locations.filter(l => l.status === 'Aktif').length, sub: 'lokasi' }, { label: 'Karyawan Terdaftar', value: state.attendanceToday.length, sub: 'hari ini' }],
    note: 'Validasi radius dan GPS hanya ilustrasi. Tidak ada pelacakan lokasi nyata pada demo ini.'
  }),
  'attendance-correction': () => ({
    title: 'Koreksi Absensi', sub: 'Pengajuan koreksi jam masuk/keluar dan validasinya.',
    cols: ['No. Koreksi', 'Karyawan', 'Tanggal', 'Jenis', 'Alasan', 'Status', 'Aksi'],
    rows: state.corrections.map(c => [`<b>${esc(c.no)}</b>`, avatarCell(emp(c.emp)), fmtDate(c.date), esc(c.type), esc(c.reason), badge(c.status), detailBtn('correction', c.no)]),
    add: { kind: 'correction', label: 'Ajukan Koreksi' },
    stats: [{ label: 'Menunggu', value: state.corrections.filter(c => c.status === 'Menunggu').length, sub: 'pengajuan' }, { label: 'Disetujui', value: state.corrections.filter(c => c.status === 'Disetujui').length, sub: 'pengajuan' }],
    note: 'Koreksi yang disetujui mengubah rekap absensi secara simulasi.'
  }),
  'attendance-recap': () => ({
    title: 'Rekap Absensi', sub: 'Rekap kehadiran bulanan per karyawan (simulasi November 2026).',
    cols: ['Karyawan', 'Hadir', 'Terlambat', 'Izin', 'Sakit', 'Alpa', 'Cuti', 'Jam Kerja'],
    rows: state.recap.map(r => [avatarCell(emp(r.emp)), r.hadir, badge(r.telat, r.telat > 1 ? 'orange' : 'gray'), r.izin, r.sakit, r.alpa, r.cuti, NUM(r.hours) + ' jam']),
    extraToolbar: `<button class="btn small" data-action="export:attendance-recap">${icon('download')}CSV</button>`,
    stats: [{ label: 'Total Hadir', value: state.recap.reduce((s, r) => s + r.hadir, 0), sub: 'hari-orang' }, { label: 'Total Terlambat', value: state.recap.reduce((s, r) => s + r.telat, 0), sub: 'kejadian' }],
    note: 'Rekap disusun dari data simulasi. Import/export mesin absensi belum diimplementasikan.'
  })
});

Object.assign(LIST_BUILDERS, {

  'leave-requests': () => {
    const ownBalance = state.balances.find(b => b.emp === window.__leaveMeCode);
    const remaining = ownBalance
      ? (ownBalance.remaining ?? Math.max(0, ownBalance.quota - ownBalance.used - ownBalance.pending))
      : '—';
    return {
      title: 'Pengajuan Cuti & Izin', sub: 'Semua pengajuan cuti, izin, dan sakit beserta statusnya.',
      cols: ['No. Pengajuan', 'Karyawan', 'Jenis', 'Periode', 'Hari', 'Diajukan', 'Status', 'Aksi'],
      rows: state.leaves.map(l => [
        `<b>${esc(l.no)}</b>`, avatarCell(emp(l.emp)), esc(l.type), fmtDate(l.start) + ' – ' + fmtDate(l.end),
        l.days, fmtDateTime(l.requested), badge(l.status),
        `${detailBtn('leave', l.no)}${l.status === 'Menunggu' && (window.__leaveLive ? l.canDecide : true) ? ' ' + rowActions('leave', l.no) : ''}`
      ]),
      add: { kind: 'leave', label: 'Ajukan Cuti' },
      stats: [
        { label: 'Menunggu', value: state.leaves.filter(l => l.status === 'Menunggu').length, sub: 'pengajuan' },
        { label: 'Disetujui', value: state.leaves.filter(l => l.status === 'Disetujui').length, sub: 'pengajuan' },
        { label: 'Sisa Saldo', value: remaining, sub: 'hari' }
      ],
      note: 'Pengajuan cuti pada MVP disetujui manual melalui modul persetujuan.'
    };
  },
  'leave-balance': () => ({
    title: 'Saldo Cuti', sub: 'Kuota, pemakaian, dan sisa cuti tahunan karyawan.',
    cols: ['Karyawan', 'Kuota', 'Terpakai', 'Menunggu', 'Sisa', 'Status'],
    rows: state.balances.map(b => {
      const remain = Math.max(0, b.quota - b.used - b.pending);
      return [avatarCell(emp(b.emp)), b.quota + ' hari', b.used + ' hari', b.pending + ' hari', `<b>${remain} hari</b>`, badge(remain > 3 ? 'Aman' : 'Menipis', remain > 3 ? 'green' : 'orange')];
    }),
    stats: [{ label: 'Total Kuota', value: state.balances.reduce((s, b) => s + b.quota, 0), sub: 'hari' }, { label: 'Terpakai', value: state.balances.reduce((s, b) => s + b.used, 0), sub: 'hari' }, { label: 'Menunggu', value: state.balances.reduce((s, b) => s + b.pending, 0), sub: 'hari' }],
    note: 'Perhitungan saldo cuti bersifat sederhana: kuota - terpakai - menunggu.'
  }),
  'leave-types': () => ({
    title: 'Jenis Cuti', sub: 'Kategori cuti, durasi, sifat berbayar, dan dokumen wajib.',
    cols: ['Jenis Cuti', 'Durasi', 'Berbayar', 'Dokumen', 'Status'],
    rows: state.leaveTypes.map(t => [`<b>${esc(t.name)}</b>`, esc(t.duration), badge(t.paid, 'green'), esc(t.doc), badge(t.status)]),
    add: { kind: 'leave-type', label: 'Tambah' }
  }),
  'leave-approval': () => {
    const pend = state.leaves.filter(l => l.status === 'Menunggu');
    return {
      title: 'Persetujuan Cuti', sub: 'Antrean pengajuan cuti yang menunggu persetujuan atasan/HRD.',
      cols: ['No. Pengajuan', 'Karyawan', 'Jenis', 'Periode', 'Hari', 'Alasan', 'Aksi'],
      rows: pend.map(l => [`<b>${esc(l.no)}</b>`, avatarCell(emp(l.emp)), esc(l.type), fmtDate(l.start) + ' â€“ ' + fmtDate(l.end), l.days, esc(l.reason), rowActions('leave', l.no)]),
      stats: [{ label: 'Menunggu', value: pend.length, sub: 'pengajuan' }, { label: 'Total Hari', value: pend.reduce((s, l) => s + l.days, 0), sub: 'hari' }],
      note: 'Setujui/tolak akan memperbarui status dan saldo cuti secara simulasi di browser.'
    };
  },
  'timesheet-daily': () => ({
    title: 'Timesheet Harian', sub: 'Catatan aktivitas dan jam kerja per proyek.',
    cols: ['No. Timesheet', 'Tanggal', 'Karyawan', 'Proyek', 'Aktivitas', 'Jam', 'Status', 'Aksi'],
    rows: state.timesheets.map(t => [`<b>${esc(t.id)}</b>`, fmtDate(t.date), avatarCell(emp(t.emp)), esc(t.project), esc(t.activity), t.hours + ' jam', badge(t.status), detailBtn('timesheet', t.id)]),
    add: { kind: 'timesheet', label: 'Isi Timesheet' },
    stats: [{ label: 'Total Jam', value: NUM(state.timesheets.reduce((s, t) => s + t.hours, 0)), sub: 'jam tercatat' }, { label: 'Menunggu', value: state.timesheets.filter(t => t.status === 'Menunggu').length, sub: 'timesheet' }],
    note: 'Timesheet bukan pengganti absensi; keduanya dapat direkonsiliasi pada implementasi produksi.'
  }),
  'overtime-requests': () => ({
    title: 'Pengajuan Lembur', sub: 'Hanya menampilkan pengajuan lembur milik Anda.',
    cols: ['No. Lembur', 'Karyawan', 'Tanggal', 'Proyek', 'Alasan', 'Status', 'Aksi'],
    rows: state.overtimes.map(o => { const project = (state.overtimeProjects || []).find(p => p.id === o.project) || (state.projects.find(p => p.id === o.project) || {}); return [`<b>${esc(o.no)}</b>`, avatarCell(o.employee_name ? { id: o.emp, name: o.employee_name } : emp(o.emp)), fmtDate(o.date), esc(project.name || o.project || '-'), esc(o.reason), badge(o.status), detailBtn('overtime', o.no)]; }),
    add: window.userRole === 'hrd' ? { kind: 'overtime-manual', label: 'Tambah Lembur' } : { kind: 'overtime', label: 'Ajukan Lembur' },
    stats: [{ label: 'Total Jam', value: NUM(state.overtimes.reduce((s, o) => s + o.hours, 0)), sub: 'jam' }, { label: 'Menunggu', value: state.overtimes.filter(o => o.status === 'Menunggu').length, sub: 'pengajuan' }],
    note: 'Rumus TB: mulai 20.00, bertambah 0,5 jam tiap 30 menit, maksimal 5,5 jam pada 24.00.'
  }),
  'overtime-recap': () => {
    const map = {};
    const approved = state.overtimes.filter(o => o.status === 'Disetujui');
    approved.forEach(o => {
      const item = map[o.emp] || (map[o.emp] = { hours: 0, score: 0 });
      item.hours += Number(o.hours || 0);
      item.score += Number(o.score || 0);
    });
    const totalHours = Object.values(map).reduce((sum, item) => sum + item.hours, 0);
    const totalScore = Object.values(map).reduce((sum, item) => sum + item.score, 0);
    const rows = Object.entries(map).map(([id, item]) => [
      avatarCell(emp(id)), NUM(item.hours) + ' jam', NUM(item.score),
      state.overtimes.filter(o => o.emp === id).length + ' pengajuan', badge('Disetujui', 'green')
    ]);
    return {
      title: 'Rekap Lembur', sub: 'Akumulasi jam dan skor lembur yang disetujui per karyawan.',
      cols: ['Karyawan', 'Total Jam Disetujui', 'Skor Lembur', 'Pengajuan', 'Status'],
      rows,
      stats: [
        { label: 'Total Jam Disetujui', value: NUM(totalHours), sub: 'jam disetujui' },
        { label: 'Skor Lembur', value: NUM(totalScore), sub: 'skor disetujui' },
        { label: 'Pengajuan', value: state.overtimes.length, sub: 'pengajuan' }
      ],
      note: 'Skor mengikuti jam pulang shift: 1 setelah jam pulang hingga sebelum 20.00; mulai 20.00 mengikuti tabel sampai 5,5 pada 24.00.'
    };
  },
  'timesheet-approval': () => {
    const pend = state.timesheets.filter(t => t.status === 'Menunggu');
    return {
      title: 'Persetujuan Timesheet', sub: 'Timesheet yang menunggu persetujuan atasan proyek.',
      cols: ['No. Timesheet', 'Karyawan', 'Tanggal', 'Proyek', 'Aktivitas', 'Jam', 'Aksi'],
      rows: pend.map(t => [`<b>${esc(t.id)}</b>`, avatarCell(emp(t.emp)), fmtDate(t.date), esc(t.project), esc(t.activity), t.hours + ' jam', rowActions('timesheet', t.id)]),
      stats: [{ label: 'Menunggu', value: pend.length, sub: 'timesheet' }, { label: 'Total Jam', value: pend.reduce((s, t) => s + t.hours, 0), sub: 'jam' }],
      note: 'Persetujuan timesheet memengaruhi rekap proyek secara simulasi.'
    };
  },
});

Object.assign(LIST_BUILDERS, {
  'salary-components': () => ({
    title: 'Komponen Gaji', sub: 'Komponen pendapatan dan potongan yang dipakai pada perhitungan gaji.',
    cols: ['Komponen', 'Tipe', 'Besaran', 'Kena Pajak', 'Status'],
    rows: state.components.map(c => [`<b>${esc(c.name)}</b>`, badge(c.type, c.type === 'Earning' ? 'green' : 'red'), esc(c.amount), esc(c.taxable), badge(c.status)]),
    stats: [{ label: 'Pendapatan', value: state.components.filter(c => c.type === 'Earning').length, sub: 'komponen' }, { label: 'Potongan', value: state.components.filter(c => c.type === 'Deduction').length, sub: 'komponen' }],
    actions: canManageEmployees() ? `<button class="btn primary" data-action="bpjs-settings">${icon('sliders')}Pengaturan BPJS</button>` : '',
    note: 'Komponen gaji bersifat konfigurasi simulasi. Pajak dan BPJS menggunakan nominal input demo; kebijakan resmi perlu validasi.'
  }),
  'salary-periods': () => ({
    title: 'Periode Penggajian', sub: 'Periode payroll, tanggal bayar, dan status proses.',
    cols: ['Periode', 'Tanggal Bayar', 'Jumlah Karyawan', 'Status'],
    rows: state.periods.map(p => [`<b>${esc(p.period)}</b>`, fmtDate(p.payDate), payrollTotals(p.period).count, badge(p.status)]),
    actions: `<button class="btn primary" data-action="process-payroll">${icon('calculator')}Hitung Periode</button> <button class="btn" data-action="add-period">${icon('calendar')}Tambah Periode</button>`,
    note: 'Status review, approval, posting mock, dan pembayaran per karyawan dicatat terpisah.'
  }),
'salary-calc': () => {
  const items = (
    window.__payrollLive &&
    window.__payrollItemsByPeriod &&
    window.__payrollItemsByPeriod[payPeriod]
  ) || [];

  const totalGross = items.reduce(
    (sum, item) => sum + Number(item.gross || 0), 0
  );

  const totalDeduction = items.reduce(
    (sum, item) => sum + Number(item.deduction || 0), 0
  );

  const totalNet = items.reduce(
    (sum, item) => sum + Number(item.net || 0), 0
  );

  return {
    title: 'Perhitungan Gaji',
    sub: 'Perhitungan gaji berdasarkan hasil payroll server.',
    cols: [
      'Karyawan',
      'Bruto',
      'Potongan',
      'Netto',
      'Status',
      'Aksi'
    ],
    rows: items.map(item => {
      const employee = item.employee || {};

      const employeeDisplay = {
        id: employee.code || 'â€”',
        name: employee.name || 'Tanpa Nama',
        position: employee.position?.title || 'â€”'
      };

      return [
        avatarCell(employeeDisplay),
        FMT(Number(item.gross || 0)),
        FMT(Number(item.deduction || 0)),
        `<b>${FMT(Number(item.net || 0))}</b>`,
        badge(item.payment_status || 'Belum Dibayar'),
        detailBtn('payslip', item.id)
      ];
    }),
    actions: `<button class="btn primary" data-action="process-payroll">${icon('calculator')}Proses Payroll</button>`,
    stats: [
      {
        label: 'Total Bruto',
        value: FMT(totalGross),
        sub: 'data payroll server'
      },
      {
        label: 'Total Potongan',
        value: FMT(totalDeduction),
        sub: 'data payroll server'
      },
      {
        label: 'Total Netto',
        value: FMT(totalNet),
        sub: items.length + ' karyawan'
      }
    ],
    note: 'Data bruto, potongan, dan netto diambil dari payroll server.'
  };
},
  'salary-adjustments': () => ({
    title: 'Penyesuaian Gaji', sub: 'Tunjangan, bonus, dan potongan tambahan pada periode berjalan.',
    cols: ['No. Penyesuaian', 'Karyawan', 'Komponen', 'Nominal', 'Alasan', 'Status', 'Aksi'],
    rows: state.adjustments.map(a => [`<b>${esc(a.id)}</b>`, avatarCell(emp(a.emp)), esc(a.component), a.amount < 0 ? `<span class="neg">${FMT(a.amount)}</span>` : FMT(a.amount), esc(a.reason), badge(a.status), a.status === 'Menunggu' ? rowActions('adjustment', a.id) : 'â€”']),
    add: { kind: 'adjustment', label: 'Tambah Penyesuaian' },
    stats: [{ label: 'Menunggu', value: state.adjustments.filter(a => a.status === 'Menunggu').length, sub: 'pengajuan' }, { label: 'Net Nominal', value: FMT(state.adjustments.reduce((s, a) => s + a.amount, 0)), sub: 'total' }],
    note: 'Penyesuaian disetujui akan memengaruhi total gaji karyawan pada periode berjalan.'
  }),
  'salary-approval': () => {
    const pend = state.adjustments.filter(a => a.status === 'Menunggu');
    return {
      title: 'Persetujuan Gaji', sub: 'Penyesuaian gaji yang menunggu persetujuan.',
      cols: ['No. Penyesuaian', 'Karyawan', 'Komponen', 'Nominal', 'Alasan', 'Aksi'],
      rows: pend.map(a => [`<b>${esc(a.id)}</b>`, avatarCell(emp(a.emp)), esc(a.component), FMT(a.amount), esc(a.reason), rowActions('adjustment', a.id)]),
      stats: [{ label: 'Menunggu', value: pend.length, sub: 'penyesuaian' }, { label: 'Total Nominal', value: FMT(pend.reduce((s, a) => s + a.amount, 0)), sub: 'nilai' }],
      note: 'Persetujuan memerlukan peran HRD dan Finance pada implementasi produksi.'
    };
  },
  'salary-payments': () => ({
    title: 'Catatan Pembayaran', sub: 'Riwayat pembayaran gaji yang dikonfirmasi manual oleh Finance.',
    cols: ['Periode', 'Tanggal Bayar', 'Metode', 'Referensi', 'Status'],
    rows: state.payments.map(p => [`<b>${esc(p.period)}</b>`, fmtDate(p.date), esc(p.method), esc(p.reference), badge(p.status)]),
    stats: [{ label: 'Selesai', value: state.payments.filter(p => p.status === 'Selesai').length, sub: 'periode' }, { label: 'Menunggu', value: state.payments.filter(p => p.status === 'Menunggu').length, sub: 'periode' }],
    note: 'Tidak ada integrasi bank. Catatan pembayaran hanya menandai status payroll.'
  }),
  'salary-history': () => {
    const rows = [];
    state.employees.forEach(e => ['November 2026', 'Oktober 2026'].forEach(p => { const d = payrollFor(e, p); rows.push([avatarCell(e), esc(p), FMT(d.gross), FMT(d.deduction), `<b>${FMT(d.net)}</b>`, badge(d.status)]); }));
    return {
      title: 'Riwayat Gaji', sub: 'Riwayat pembayaran gaji karyawan per periode (simulasi).',
      cols: ['Karyawan', 'Periode', 'Bruto', 'Potongan', 'Netto', 'Status'],
      rows,
      extraToolbar: `<button class="btn small" data-action="export:salary-history">${icon('download')}CSV</button>`,
      stats: [{ label: 'Periode Tersedia', value: 2, sub: 'bulan' }, { label: 'Total Baris', value: rows.length, sub: 'catatan' }],
      note: 'Riwayat menggunakan snapshot payroll demo yang tersimpan.'
    };
  }
});

Object.assign(LIST_BUILDERS, {
  'job-vacancies': () => ({
    title: 'Lowongan Kerja', sub: 'Lowongan yang dibuka, pelamar, dan tanggal penutupan.',
    panelTitle: 'Daftar Lowongan',
    cols: ['Kode', 'Lowongan', 'Departemen', 'Tipe', 'Lokasi', 'Pelamar', 'Ditutup', 'Status'],
    rows: state.vacancies.map(v => [`<b>${esc(v.code)}</b>`, esc(v.title), esc(v.dept), esc(v.type), esc(v.location), NUM(v.applicants), fmtDate(v.closing), badge(v.status), `vacancy:${esc(v.code)}`]),
    add: { kind: 'vacancy', label: 'Buka Lowongan' },
    stats: [
      { label: 'Dibuka', value: state.vacancies.filter(v => v.status === 'Dibuka').length, sub: 'Lowongan aktif' },
      { label: 'Ditutup', value: state.vacancies.filter(v => v.status === 'Ditutup').length, sub: 'Lowongan selesai' },
      { label: 'Tipe Lowongan', value: state.vacancies.length, details: ['Full-time', 'Kontrak', 'Magang'].map(type => [type, state.vacancies.filter(v => v.type === type).length]) },
      { label: 'Total Pelamar', value: NUM(state.vacancies.reduce((s, v) => s + Number(v.applicants || 0), 0)), sub: 'Kandidat terdaftar' }
    ],
    note: 'Lowongan aktif juga tampil pada portal rekrutmen publik (simulasi).'
  }),
  'applicants': () => ({
    title: 'Pelamar', sub: 'Data pelamar, tahapan seleksi, dan skor penilaian.',
    panelTitle: 'Daftar Pelamar',
    cols: ['ID', 'Nama Kandidat', 'Lowongan', 'Email', 'Melamar', 'Tahap', 'Skor', 'Status', 'Aksi'],
    rows: state.applicants.map(a => [`<b>${esc(a.id)}</b>`, `${a.photo_url ? `<img src="${esc(a.photo_url)}" alt="" style="width:22px;height:22px;object-fit:cover;border-radius:50%;vertical-align:middle;margin-right:6px">` : ''}${esc(a.name)}`, esc((vac(a.vacancy) || {}).title || a.vacancy), esc(a.email), fmtDate(a.applied), badge(a.stage, 'purple'), a.score, badge(a.status), detailBtn('applicant', a.id)]),
    add: { kind: 'applicant', label: 'Tambah Pelamar' },
    stats: [{ label: 'Total', value: state.applicants.length, sub: 'pelamar' }, { label: 'Proses', value: state.applicants.filter(a => a.status === 'Proses').length, sub: 'kandidat' }, { label: 'Selesai', value: state.applicants.filter(a => a.status === 'Selesai').length, sub: 'kandidat' }],
    note: 'Pelamar dapat berasal dari input manual HRD atau portal publik simulasi.'
  }),
  'offering-letters': () => ({
    title: 'Offering Letter', sub: 'Penawaran kerja untuk pelamar yang lolos seleksi.',
    cols: ['Nomor', 'Pelamar', 'Posisi', 'Tanggal Surat', 'Bergabung', 'Gaji', 'Status', 'Aksi'],
    rows: (state.offeringLetters || []).map(o => [
      `<b>${esc(o.number)}</b>`,
      esc((o.applicant || {}).name || '-'),
      esc(o.position_title),
      fmtDate(o.letter_date),
      fmtDate(o.join_date),
      'Rp ' + Number(o.salary || 0).toLocaleString('id-ID'),
      badge(o.status),
      `<button class="link" data-action="offering-detail:${o.id}">Detail</button>` + (o.status === 'Draft' ? ` <button class="link" data-action="offering-send:${o.id}">Kirim</button>` : '')
    ]),
    add: { kind: 'offering', label: 'Buat Offering Letter' },
    stats: [
      { label: 'Total', value: (state.offeringLetters || []).length, sub: 'surat' },
      { label: 'Terkirim', value: (state.offeringLetters || []).filter(o => o.status === 'Terkirim').length, sub: 'menunggu jawaban' },
      { label: 'Disetujui', value: (state.offeringLetters || []).filter(o => o.status === 'Disetujui').length, sub: 'diterima' }
    ],
    note: 'Surat yang dikirim dapat dikonfirmasi setuju/tolak oleh pelamar pada portal karier.'
  }),
  'recruitment-history': () => ({
    title: 'Riwayat Rekrutmen', sub: 'Kandidat yang diterima, ditolak, dan sumber lamaran.',
    cols: ['Kandidat', 'Posisi', 'Kode Lowongan', 'Tanggal Gabung', 'Sumber', 'Status'],
    rows: state.recruitHistory.map(r => [`<b>${esc(r.candidate)}</b>`, esc(r.position), esc(r.vacancy), r.join === '-' ? 'â€”' : fmtDate(r.join), esc(r.source), badge(r.status)])
  }),
  'announcements': () => ({
    title: 'Pengumuman', sub: 'Informasi HRD yang dipublikasikan ke karyawan.',
    cols: ['ID', 'Judul', 'Kategori', 'Tanggal', 'Penulis', 'Status', 'Aksi'],
    rows: state.announcements.map(a => [`<b>${esc(a.id)}</b>`, esc(a.title), badge(a.category, 'gray'), fmtDate(a.date), esc(a.author), badge(a.status), detailBtn('announcement', a.id)]),
    add: { kind: 'announcement', label: 'Buat Pengumuman' },
    stats: [{ label: 'Publikasi', value: state.announcements.filter(a => a.status === 'Publikasi').length, sub: 'pengumuman' }, { label: 'Draft', value: state.announcements.filter(a => a.status === 'Draft').length, sub: 'draft' }],
    note: 'Pengumuman tampil pada Employee Self Service dan email karyawan aktif saat publikasi pertama.'
  }),
  'warnings': () => ({
    title: 'Surat Peringatan', sub: 'Surat peringatan dan teguran yang diterbitkan HRD.',
    cols: ['No. SP', 'Karyawan', 'Jenis', 'Tanggal', 'Alasan', 'Berlaku Hingga', 'Status'],
    rows: state.warnings.map(w => [`<b>${esc(w.no)}</b>`, avatarCell(emp(w.emp)), badge(w.type, 'orange'), fmtDate(w.date), esc(w.reason), fmtDate(w.valid), badge(w.status)]),
    add: { kind: 'warning', label: 'Terbitkan SP' },
    stats: [{ label: 'Aktif', value: state.warnings.filter(w => w.status === 'Aktif').length, sub: 'surat' }, { label: 'Selesai', value: state.warnings.filter(w => w.status === 'Selesai').length, sub: 'surat' }],
    note: 'Penerbitan SP pada MVP bersifat pencatatan. Tanda tangan digital belum tersedia.'
  }),
  'discipline': () => ({
    title: 'Riwayat Kedisiplinan', sub: 'Catatan kedisiplinan, pelanggaran, dan penghargaan karyawan.',
    cols: ['Karyawan', 'Kejadian', 'Kategori', 'Tanggal', 'Tindakan', 'Status'],
    rows: state.discipline.map(d => [avatarCell(emp(d.emp)), esc(d.event), badge(d.category, 'gray'), fmtDate(d.date), esc(d.action), badge(d.status)]),
    stats: [{ label: 'Kedisiplinan', value: state.discipline.filter(d => d.category === 'Kedisiplinan').length, sub: 'catatan' }, { label: 'Administrasi', value: state.discipline.filter(d => d.category === 'Administrasi').length, sub: 'catatan' }, { label: 'Penghargaan', value: state.discipline.filter(d => d.category === 'Penghargaan').length, sub: 'catatan' }],
    note: 'Catatan kedisiplinan bersifat terbatas pada MVP. Manajemen talenta lanjutan di luar cakupan.'
  }),
  'policies': () => ({
    title: 'Kebijakan Perusahaan', sub: 'Dokumen kebijakan HRD dan status peninjauan.',
    cols: ['Nama Kebijakan', 'Kategori', 'Pemilik', 'Diperbarui', 'Status'],
    rows: state.policies.map(p => [`<b>${esc(p.name)}</b>`, badge(p.category, 'gray'), esc(p.owner), fmtDate(p.updated), badge(p.status)]),
    stats: [{ label: 'Aktif', value: state.policies.filter(p => p.status === 'Aktif').length, sub: 'kebijakan' }, { label: 'Review', value: state.policies.filter(p => p.status === 'Review').length, sub: 'kebijakan' }],
    note: 'Isi lengkap dokumen kebijakan tidak disertakan pada demo offline ini.'
  })
});

Object.assign(LIST_BUILDERS, {
  'report-employees': () => {
    const rows = state.departments.map(d => {
      const list = state.employees.filter(e => e.dept === d.name);
      return [esc(d.name), NUM(list.length), NUM(list.filter(e => e.type === 'Tetap').length), NUM(list.filter(e => e.type === 'Kontrak').length), NUM(list.filter(e => e.type === 'Magang').length), esc(d.head)];
    });
    return {
      title: 'Laporan Karyawan', sub: 'Rekap jumlah karyawan per departemen dan tipe kontrak.',
      cols: ['Departemen', 'Total', 'Tetap', 'Kontrak', 'Magang', 'Kepala'],
      rows,
      extraToolbar: `<button class="btn small" data-action="export:report-employees">${icon('download')}CSV</button>`,
      stats: [{ label: 'Total Karyawan', value: state.employees.length, sub: 'aktif' }, { label: 'Departemen', value: state.departments.length, sub: 'unit' }],
      note: 'Laporan dapat dicetak atau diekspor ke CSV untuk kebutuhan presentasi.'
    };
  },
  'report-attendance': () => {
    const totalHadir = state.recap.reduce((s, r) => s + r.hadir, 0);
    const totalTelat = state.recap.reduce((s, r) => s + r.telat, 0);
    return {
      title: 'Laporan Absensi', sub: 'Rekap kehadiran dan keterlambatan periode November 2026.',
      cols: ['Karyawan', 'Hadir', 'Terlambat', 'Izin', 'Sakit', 'Cuti', 'Persentase'],
      rows: state.recap.map(r => [avatarCell(emp(r.emp)), r.hadir, r.telat, r.izin, r.sakit, r.cuti, Math.round(r.hadir / 22 * 100) + '%']),
      extraToolbar: `<button class="btn small" data-action="export:report-attendance">${icon('download')}CSV</button>`,
      stats: [{ label: 'Total Hadir', value: NUM(totalHadir), sub: 'hari-orang' }, { label: 'Total Terlambat', value: NUM(totalTelat), sub: 'kejadian' }],
      note: 'Persentase dihitung dari asumsi 22 hari kerja; bukan standar resmi.'
    };
  },
  'report-leave': () => ({
    title: 'Laporan Cuti', sub: 'Rekap pengajuan cuti dan izin seluruh karyawan.',
    cols: ['Karyawan', 'Jenis', 'Periode', 'Hari', 'Status'],
    rows: state.leaves.map(l => [avatarCell(emp(l.emp)), esc(l.type), fmtDate(l.start) + ' â€“ ' + fmtDate(l.end), l.days, badge(l.status)]),
    extraToolbar: `<button class="btn small" data-action="export:report-leave">${icon('download')}CSV</button>`,
    stats: [{ label: 'Total Pengajuan', value: state.leaves.length, sub: 'pengajuan' }, { label: 'Total Hari', value: state.leaves.reduce((s, l) => s + l.days, 0), sub: 'hari' }]
  }),
  'report-overtime': () => ({
    title: 'Laporan Lembur', sub: 'Rekap pengajuan dan realisasi lembur per karyawan.',
    cols: ['Karyawan', 'Tanggal', 'Jam', 'Alasan', 'Status'],
    rows: state.overtimes.map(o => [avatarCell(emp(o.emp)), fmtDate(o.date), o.hours, esc(o.reason), badge(o.status)]),
    extraToolbar: `<button class="btn small" data-action="export:report-overtime">${icon('download')}CSV</button>`,
    stats: [{ label: 'Total Jam', value: NUM(state.overtimes.reduce((s, o) => s + o.hours, 0)), sub: 'jam' }, { label: 'Disetujui', value: state.overtimes.filter(o => o.status === 'Disetujui').length, sub: 'pengajuan' }]
  }),
  'report-payroll': () => {
    const pt = payrollTotals(payPeriod);
    return {
      title: 'Laporan Gaji', sub: 'Rekapitulasi payroll per karyawan untuk periode ' + payPeriod + '.',
      cols: ['Karyawan', 'Departemen', 'Bruto', 'Potongan', 'Netto', 'Status'],
      rows: state.employees.map(e => { const p = payrollFor(e, payPeriod); return [avatarCell(e), esc(e.dept), FMT(p.gross), FMT(p.deduction), `<b>${FMT(p.net)}</b>`, badge(p.status)]; }),
      extraToolbar: `<button class="btn small" data-action="export:report-payroll">${icon('download')}CSV</button>`,
      stats: [{ label: 'Total Bruto', value: FMT(pt.gross), sub: 'simulasi' }, { label: 'Total Potongan', value: FMT(pt.deduction), sub: 'simulasi' }, { label: 'Total Netto', value: FMT(pt.net), sub: pt.count + ' karyawan' }],
      note: 'Laporan gaji adalah simulasi dan tidak memuat data pajak/BPJS resmi.'
    };
  },
  'report-recruitment': () => ({
    title: 'Laporan Rekrutmen', sub: 'Rekap lowongan, pelamar, dan hasil seleksi.',
    cols: ['Kode', 'Lowongan', 'Pelamar', 'Interview', 'Diterima', 'Status'],
    rows: state.vacancies.map(v => {
      const apps = state.applicants.filter(a => a.vacancy === v.code);
      return [v.code, esc(v.title), NUM(v.applicants), apps.filter(a => a.stage === 'Interview').length, apps.filter(a => a.stage === 'Diterima').length, badge(v.status)];
    }),
    extraToolbar: `<button class="btn small" data-action="export:report-recruitment">${icon('download')}CSV</button>`,
    stats: [{ label: 'Lowongan', value: state.vacancies.length, sub: 'total' }, { label: 'Pelamar', value: state.applicants.length, sub: 'kandidat' }, { label: 'Diterima', value: state.applicants.filter(a => a.stage === 'Diterima').length, sub: 'kandidat' }],
    note: 'Jumlah pelamar pada lowongan bersifat data ringkas simulasi.'
  })
});
Object.assign(LIST_BUILDERS, {
  'settings-hr': () => ({
    title: 'Konfigurasi HR', sub: 'Pengaturan dasar perusahaan, jam kerja, dan mata uang.',
    cols: ['Parameter', 'Nilai', 'Keterangan'],
    rows: state.settingsHr.map(s => [`<b>${esc(s.k)}</b>`, esc(s.v), esc(s.note)]),
    note: 'Konfigurasi ditampilkan sebagai referensi pada MVP. Perubahan tersimpan secara lokal bila diimplementasikan.'
  }),
  'settings-attendance': () => ({
    title: 'Aturan Absensi', sub: 'Batas keterlambatan, validasi lokasi, dan metode absensi.',
    cols: ['Parameter', 'Nilai', 'Keterangan'],
    rows: state.settingsAttendance.map(s => [`<b>${esc(s.k)}</b>`, esc(s.v), esc(s.note)]),
    note: 'Aturan absensi menjadi acuan simulasi status kehadiran.'
  }),
  'settings-leave': () => ({
    title: 'Kebijakan Cuti', sub: 'Kuota, carry over, dan aturan pengajuan cuti.',
    cols: ['Parameter', 'Nilai', 'Keterangan'],
    rows: state.settingsLeave.map(s => [`<b>${esc(s.k)}</b>`, esc(s.v), esc(s.note)]),
    note: 'Kebijakan cuti diterapkan pada perhitungan saldo dan status pengajuan.'
  }),
  'settings-calendar': () => ({
    title: 'Kalender Kerja', sub: 'Hari libur nasional, cuti bersama, dan hari khusus.',
    cols: ['Tanggal', 'Nama', 'Jenis', 'Status'],
    rows: state.holidays.map(h => [fmtDate(h.date), `<b>${esc(h.name)}</b>`, badge(h.type, 'gray'), badge(h.status)]),
    stats: [{ label: 'Libur Nasional', value: state.holidays.filter(h => h.type === 'Libur Nasional').length, sub: 'hari' }, { label: 'Cuti Bersama', value: state.holidays.filter(h => h.type === 'Cuti Bersama').length, sub: 'hari' }],
    note: 'Kalender kerja dipakai sebagai referensi tampilan, bukan sinkronisasi kalender eksternal.'
  }),
  'settings-approval': () => ({
    title: 'Alur Persetujuan', sub: 'Konfigurasi tingkat persetujuan untuk setiap jenis pengajuan.',
    cols: ['Jenis Pengajuan', 'Penyetuju 1', 'Penyetuju 2', 'Penyetuju 3', 'Status'],
    rows: state.approvals.map(a => [`<b>${esc(a.type)}</b>`, esc(a.l1), esc(a.l2), esc(a.l3), badge(a.status)]),
    note: 'Alur pada MVP bersifat statis dan tidak memeriksa peran pengguna secara nyata.'
  })
});

/* --------------------------------------------------------------- forms */
function rowActions(type, id) {
  return `<div class="row-actions"><button class="btn mini primary" data-action="approve:${type}:${esc(id)}">Setujui</button><button class="btn mini" data-action="reject:${type}:${esc(id)}">Tolak</button></div>`;
}
function nextId(prefix, arr, key, pad) {
  const n = arr.reduce((m, x) => { const v = parseInt(String(x[key]).split('-').pop(), 10); return isNaN(v) ? m : Math.max(m, v); }, 0) + 1;
  return prefix + String(n).padStart(pad || 3, '0');
}
function fld(label, inner, full) { return `<label class="field${full ? ' full' : ''}">${label}${inner}</label>`; }
function txt(name, value, type, attrs) { return `<input class="input" name="${name}" type="${type || 'text'}" value="${esc(value == null ? '' : value)}" ${attrs || ''}>`; }
function sel(name, arr, selected) { return `<select class="select" name="${name}">${options(arr, selected)}</select>`; }
const TB_OVERTIME_TABLE = [
  ['20:00', 1.5], ['20:30', 2], ['21:00', 2.5], ['21:30', 3], ['22:00', 3.5],
  ['22:30', 4], ['23:00', 4.5], ['23:30', 5], ['24:00', 5.5]
];
function tbOvertimeFromClockOut(clockOut) {
  const time = String(clockOut || '').slice(0, 5);
  if (time === '00:00' || time === '24:00') return { clock_out: '24:00', hours: 5.5 };
  if (!/^2[0-3]:[0-5]\d$/.test(time)) return null;
  const [hour, minute] = time.split(':').map(Number);
  const minutesAfterMidnight = hour * 60 + minute;
  const bucketMinutes = (20 * 60) + Math.floor((minutesAfterMidnight - 20 * 60) / 30) * 30;
  const bucketClockOut = String(Math.floor(bucketMinutes / 60)).padStart(2, '0') + ':' + String(bucketMinutes % 60).padStart(2, '0');
  const row = TB_OVERTIME_TABLE.find(([bucket]) => bucket === bucketClockOut);
  if (!row) return null;
  return {
    clock_out: time,
    hours: row[1]
  };
}
function tbOvertimeFromAttendance(employeeCode, date) {
  const attendances = window.hcmAttendanceSnapshot ? window.hcmAttendanceSnapshot().attendances : [];
  const attendance = (attendances || []).find(row =>
    row.employee?.code === employeeCode &&
    String(row.date).slice(0, 10) === date &&
    row.clock_out
  );
  return attendance ? tbOvertimeFromClockOut(attendance.clock_out) : null;
}
function overtimeFormFields(prefill) {
  const projects = Array.isArray(state.overtimeProjects) ? state.overtimeProjects : [];
  const selectedProject = prefill.project || '';
  const projectOptions = projects.map(p => `<option value="${esc(p.id)}" ${p.id === selectedProject ? 'selected' : ''}>${esc(p.name || p.id)}</option>`).join('');
  const employeeField = window.userRole === 'hrd'
    ? fld('Karyawan', `<select class="select" name="emp">${empOptions(prefill.emp || 'EMP-001')}</select>`)
    : '';

  return `<div class="formgrid">
    ${employeeField}
    ${fld('Tanggal', txt('date', prefill.date || TODAY, 'date', 'required'))}
    ${fld('Proyek', `<select class="select" name="project" required><option value="">${projects.length ? 'Pilih proyek' : 'Tidak ada proyek aktif'}</option>${projectOptions}</select>`)}
    <p class="muted full">Pengajuan lembur akan dikirim ke HRD untuk persetujuan. Jam lembur dihitung setelah absensi pulang tercatat.</p>
    ${fld('Alasan / Pekerjaan', `<textarea class="textarea" name="reason" required>${esc(prefill.reason || '')}</textarea>`, true)}
  </div>`;
}

function openForm(kind, prefill) {
  prefill = prefill || {};
  const depts = state.departments.map(d => d.name);
  const positions = state.positions.map(p => p.title);
  let title, body, label, handler;
  if (kind === 'employee') {
    return employeeForm();
  } else if (kind === 'offering') {
    return offeringLetterForm();
  } else if (kind === 'department') {
    return departmentForm();
  } else if (kind === 'position') {
    return positionForm();
  } else if (kind === 'leave') {
    title = 'Ajukan Cuti / Izin'; label = 'Kirim Pengajuan';
    body = `<div class="formgrid">
      ${fld('Karyawan', `<select class="select" name="emp">${empOptions(prefill.emp || 'EMP-001')}</select>`)}
      ${fld('Jenis Cuti', sel('type', state.leaveTypes.map(t => t.name)))}
      ${fld('Tanggal Mulai', txt('start', TODAY, 'date', 'required'))}
      ${fld('Tanggal Selesai', txt('end', TODAY, 'date', 'required'))}
      ${fld('Jumlah Hari', '<span class="muted">Dihitung otomatis (Seninâ€“Jumat, kalender demo)</span>')}
      ${fld('Status Awal', sel('status', ['Menunggu'], 'Menunggu'))}
      ${fld('Alasan', `<textarea class="textarea" name="reason" required></textarea>`, true)}
    </div>`;
    handler = d => {
      const no = nextId('LV-2026-', state.leaves, 'no');
      if(d.end<d.start) return toast('Tanggal selesai harus setelah atau sama dengan tanggal mulai.');
      const days = workDays(d.start,d.end); if(!days) return toast('Tidak ada hari kerja pada rentang ini.');
      const balance=state.balances.find(b=>b.emp===d.emp); if(d.type==='Cuti Tahunan' && balance && days>balance.quota-balance.used-balance.pending) return toast('Saldo cuti tahunan tidak mencukupi.');
      state.leaves.unshift({ no, emp: d.emp, type: d.type, start: d.start, end: d.end, days, reason: d.reason, requested: TODAY, status: 'Menunggu' });
      const bal = state.balances.find(b => b.emp === d.emp);
      if (bal && d.type==='Cuti Tahunan') bal.pending += days;
      done('Pengajuan cuti ' + no + ' terkirim.');
    };
  } else if (kind === 'overtime' || kind === 'overtime-manual') {
    const manual = kind === 'overtime-manual';
    title = manual ? 'Tambah Data Lembur' : 'Ajukan Lembur';
    label = manual ? 'Simpan Data Lembur' : 'Kirim Pengajuan';
    body = overtimeFormFields(prefill);
    handler = d => {
      const overtime = tbOvertimeFromAttendance(d.emp, d.date) || { clock_out: null, hours: 0 };
      if (!overtime) return toast('Lembur hanya dihitung jika absen pulang tercatat antara 20.00 dan 24.00.');
      if (!state.projects.some(p => p.id === d.project && p.status === 'Aktif')) return toast('Proyek tidak aktif.');
      const no = nextId('OT-2026-', state.overtimes, 'no');
      state.overtimes.unshift({ no, emp: d.emp, date: d.date, project: d.project, clock_out: overtime.clock_out, hours: overtime.hours, overtime_type: 'TB', reason: d.reason, status: manual ? 'Disetujui' : 'Menunggu' });
      done(manual ? 'Data lembur ' + no + ' tersimpan.' : 'Pengajuan lembur ' + no + ' terkirim.');
    };
  } else if (kind === 'timesheet') {
    title = 'Isi Timesheet'; label = 'Simpan Timesheet';
    body = `<div class="formgrid">
      ${fld('Karyawan', `<select class="select" name="emp">${empOptions(prefill.emp || 'EMP-001')}</select>`)}
      ${fld('Tanggal', txt('date', TODAY, 'date', 'required'))}
      ${fld('Proyek / Aktivitas', sel('project',state.projects.map(p=>p.id),prefill.project||'PRJ-2026-001'))}
      ${fld('Jam Kerja', txt('hours', 8, 'number', 'min="0.5" max="8" step="0.5" required'))}
      ${fld('Aktivitas', `<textarea class="textarea" name="activity" required></textarea>`, true)}
    </div>`;
    handler = d => {
      if (!state.projects.some(p=>p.id===d.project && p.status==='Aktif')) return toast('Proyek tidak aktif.');
      if(d.project!=='INT-2026' && !state.assignments.some(a=>a.emp===d.emp&&a.project===d.project&&a.start<=d.date&&a.end>=d.date&&a.status==='Aktif')) return toast('Personel belum ditugaskan pada proyek ini.');
      if(state.timesheets.filter(t=>t.emp===d.emp&&t.date===d.date&&t.status!=='Ditolak').reduce((a,t)=>a+t.hours,0)+Number(d.hours)>8) return toast('Total jam normal melebihi 8 jam demo; gunakan pengajuan lembur terpisah.');
      if(state.batches?.[periodFromDate(d.date)]) return toast('Periode payroll sudah memiliki snapshot.');
      const id = nextId('TS-2026-', state.timesheets, 'id');
      state.timesheets.unshift({ id, date: d.date, emp: d.emp, project: d.project, activity: d.activity, hours: Number(d.hours), status: 'Menunggu' });
      done('Timesheet ' + id + ' tersimpan.');
    };
  } else if (kind === 'correction') {
    title = 'Ajukan Koreksi Absensi'; label = 'Kirim Koreksi';
    body = `<div class="formgrid">
      ${fld('Karyawan', `<select class="select" name="emp">${empOptions(prefill.emp || 'EMP-001')}</select>`)}
      ${fld('Tanggal', txt('date', TODAY, 'date', 'required'))}
      ${fld('Jenis Koreksi', sel('type', ['Koreksi Jam Masuk', 'Koreksi Jam Keluar', 'Lupa Clock In', 'Lupa Clock Out', 'Salah Lokasi']))}
      ${fld('Alasan', `<textarea class="textarea" name="reason" required></textarea>`, true)}
    </div>`;
    handler = d => {
      const no = nextId('COR-2026-', state.corrections, 'no');
      state.corrections.unshift({ no, emp: d.emp, date: d.date, type: d.type, reason: d.reason, status: 'Menunggu' });
      done('Koreksi ' + no + ' terkirim.');
    };
  } else if (kind === 'vacancy') {
    title = 'Buka Lowongan'; label = 'Publikasikan';
    body = `<div class="formgrid">
      ${fld('Judul Lowongan', txt('title', '', 'text', 'required'))}
      ${fld('Departemen', sel('dept', depts, depts[0]))}
      ${fld('Tipe', sel('type', ['Full-time', 'Kontrak', 'Magang']))}
      ${fld('Lokasi', txt('location', 'Jakarta', 'text', 'required'))}
      ${fld('Tanggal Ditutup', txt('closing', '2027-01-31', 'date', 'required'))}
      ${fld('Status', sel('status', ['Dibuka', 'Ditutup']))}
    </div>`;
    handler = d => {
      const code = nextId('VAC-2026-', state.vacancies, 'code');
      state.vacancies.unshift({ code, title: d.title, dept: d.dept, type: d.type, location: d.location, opened: TODAY, closing: d.closing, applicants: 0, status: d.status });
      done('Lowongan ' + d.title + ' dibuka.');
    };
  } else if (kind === 'applicant') {
    const open = openVacancies();
    const vacOpts = open.length ? open.map(v => `${v.code}|${v.title}`) : state.vacancies.map(v => `${v.code}|${v.title}`);
    title = 'Tambah Pelamar'; label = 'Simpan';
    body = `<div class="formgrid">
      ${fld('Nama Lengkap', txt('name', '', 'text', 'required'))}
      ${fld('Lowongan', `<select class="select" name="vacancy">${vacOpts.map(v => { const [code, t] = v.split('|'); return `<option value="${code}" ${prefill.vacancy === code ? 'selected' : ''}>${esc(code)} â€” ${esc(t)}</option>`; }).join('')}</select>`)}
      ${fld('Email', txt('email', '', 'email', 'required'))}
      ${fld('Telepon', txt('phone', '', 'tel', 'required'))}
      ${fld('Sumber Lamaran', sel('source', ['Referensi Internal', 'Job Fair']))}
    </div>`;
    handler = d => {
      const id = nextId('APL-2026-', state.applicants, 'id');
      state.applicants.unshift({ id, name: d.name, vacancy: d.vacancy, email: d.email, phone: d.phone, applied: TODAY, stage: 'Screening', score: 0, status: 'Proses' });
      const v = vac(d.vacancy); if (v) v.applicants += 1;
      done('Pelamar ' + d.name + ' tersimpan (' + id + ').');
    };
  } else if (kind === 'announcement') {
    title = 'Buat Pengumuman'; label = 'Simpan';
    body = `<div class="formgrid">
      ${fld('Judul', txt('title', '', 'text', 'required'), true)}
      ${fld('Kategori', sel('category', ['Kebijakan', 'Payroll', 'Kesehatan', 'Operasional', 'Umum']))}
      ${fld('Status', sel('status', ['Draft', 'Publikasi']))}
      ${fld('Isi Pengumuman', `<textarea class="textarea" name="content" required></textarea>`, true)}
    </div>`;
    handler = d => {
      const id = nextId('ANN-', state.announcements, 'id');
      state.announcements.unshift({ id, title: d.title, category: d.category, date: TODAY, author: 'Rina Wijaya', status: d.status, content: d.content });
      done('Pengumuman disimpan.');
    };
  } else if (kind === 'warning') {
    title = 'Terbitkan Surat Peringatan'; label = 'Terbitkan';
    body = `<div class="formgrid">
      ${fld('Karyawan', `<select class="select" name="emp">${empOptions(prefill.emp || 'EMP-001')}</select>`)}
      ${fld('Jenis', sel('type', ['Teguran Lisan', 'SP 1', 'SP 2', 'SP 3']))}
      ${fld('Tanggal', txt('date', TODAY, 'date', 'required'))}
      ${fld('Berlaku Hingga', txt('valid', '2027-03-07', 'date', 'required'))}
      ${fld('Alasan', `<textarea class="textarea" name="reason" required></textarea>`, true)}
    </div>`;
    handler = d => {
      const no = nextId('SP-2026-', state.warnings, 'no');
      state.warnings.unshift({ no, emp: d.emp, type: d.type, date: d.date, reason: d.reason, valid: d.valid, status: 'Aktif' });
      done('Surat peringatan ' + no + ' diterbitkan.');
    };
  } else if (kind === 'adjustment') {
    title = 'Tambah Penyesuaian Gaji'; label = 'Simpan';
    body = `<div class="formgrid">
      ${fld('Karyawan', `<select class="select" name="emp">${empOptions(prefill.emp || 'EMP-001')}</select>`)}
      ${fld('Komponen', txt('component', '', 'text', 'required'))}
      ${fld('Nominal (Rp, negatif untuk potongan)', txt('amount', 500000, 'number', 'step="1000" required'))}
      ${fld('Alasan', `<textarea class="textarea" name="reason" required></textarea>`, true)}
    </div>`;
    handler = d => {
      if(state.batches?.[payPeriod]) return toast('Payroll sudah disnapshot; koreksi memerlukan workflow terpisah.');
      const id = nextId('ADJ-2026-', state.adjustments, 'id');
      state.adjustments.unshift({ id, period:payPeriod, emp: d.emp, component: d.component, amount: Number(d.amount) || 0, reason: d.reason, status: 'Menunggu' });
      done('Penyesuaian ' + id + ' ditambahkan.');
    };
  } else {
    return toast('Form tidak tersedia.');
  }
  formModal(title, body, label, handler);
}
function done(msg) {
  persist();
  closeModal();
  render();
  toast(msg);
}

/* --------------------------------------------------------------- details */
function info(k, v) {
  return `<div style="display:grid;gap:4px"><span class="muted" style="font-size:10px;font-weight:800;letter-spacing:.5px;text-transform:uppercase">${k}</span><b>${v}</b></div>`;
}
function openDetail(type, id) {
  if (type === 'employee') return openEmployee(id);
  if (type === 'attendance') {
    const e = emp(id);
    const a = state.attendanceToday.find(x => x.emp === id);
    if (!a) return toast('Data absensi tidak ditemukan.');
    return modal('Absensi â€” ' + esc(e.name), `<div class="formgrid">${info('Karyawan', esc(e.name))}${info('Shift', esc(a.shift))}${info('Masuk', a.in)}${info('Keluar', a.out)}${info('Status', badge(a.status))}${info('Lokasi', esc(a.location))}</div><div class="notice warning" style="margin-top:16px">Detail ini adalah simulasi absensi harian. Tidak ada data GPS nyata.</div>`);
  }
  if (type === 'leave') {
    const l = leave(id); if (!l) return toast('Pengajuan tidak ditemukan.');
    const e = emp(l.emp);
    return modal('Pengajuan ' + esc(l.no),
      `<div class="formgrid">${info('Karyawan', esc(e.name))}${info('Jenis', esc(l.type))}${info('Mulai', fmtDate(l.start))}${info('Selesai', fmtDate(l.end))}${info('Jumlah Hari', l.days + ' hari')}${info('Diajukan', fmtDateTime(l.requested))}${info('Status', badge(l.status))}${info('Alasan', esc(l.reason))}${info('Dokumen Pendukung', window.hcmLeaveDocumentLink(l))}</div>`,
      l.status === 'Menunggu' && (window.__leaveLive ? l.canDecide : true) ? `<button class="btn" data-action="reject:leave:${l.no}">Tolak</button><button class="btn primary" data-action="approve:leave:${l.no}">Setujui</button>` : '');
  }
  if (type === 'overtime') {
    const o = ot(id); if (!o) return toast('Pengajuan tidak ditemukan.');
    return modal('Lembur ' + esc(o.no),
      `<div class="formgrid">${info('Karyawan', esc(emp(o.emp).name))}${info('Tanggal', fmtDate(o.date))}${info('Nama Proyek', esc(((state.overtimeProjects || []).find(p => p.id === o.project) || (state.projects.find(p => p.id === o.project) || {})).name || '—'))}${info('Kode Proyek', esc(o.project || '—'))}${info('Status', badge(o.status))}${info('Alasan', esc(o.reason))}</div>`,
      o.status === 'Menunggu' && (!window.__tsLive || o.can_decide === true || o.canDecide === true)
        ? `<button class="btn" data-action="reject:overtime:${o.no}">Tolak</button><button class="btn primary" data-action="approve:overtime:${o.no}">Setujui</button>`
        : '');
  }
  if (type === 'timesheet') {
    const t = ts(id); if (!t) return toast('Timesheet tidak ditemukan.');
    return modal('Timesheet ' + esc(t.id),
      `<div class="formgrid">${info('Karyawan', esc(emp(t.emp).name))}${info('Tanggal', fmtDate(t.date))}${info('Proyek', esc(t.project))}${info('Jam Kerja', t.hours + ' jam')}${info('Status', badge(t.status))}${info('Aktivitas', esc(t.activity))}</div>`,
      t.status === 'Menunggu' ? `<button class="btn" data-action="reject:timesheet:${t.id}">Tolak</button><button class="btn primary" data-action="approve:timesheet:${t.id}">Setujui</button>` : '');
  }
  if (type === 'correction') {
    const c = corr(id); if (!c) return toast('Koreksi tidak ditemukan.');
    return modal('Koreksi ' + esc(c.no),
      `<div class="formgrid">${info('Karyawan', esc(emp(c.emp).name))}${info('Tanggal', fmtDate(c.date))}${info('Jenis', esc(c.type))}${info('Status', badge(c.status))}${info('Alasan', esc(c.reason))}</div>`,
      c.status === 'Menunggu' ? `<button class="btn" data-action="reject:correction:${c.no}">Tolak</button><button class="btn primary" data-action="approve:correction:${c.no}">Setujui</button>` : '');
  }
  if (type === 'payslip-emp' || type === 'payslip-me') {
    return showEmployeePayslip(id, type === 'payslip-me');
  }
  if (type === 'payslip') {
    return showPayslip(id);
  }
  if (type === 'announcement') {
    const a = state.announcements.find(x => x.id === id); if (!a) return toast('Pengumuman tidak ditemukan.');
    return modal(esc(a.title), `<div class="formgrid">${info('ID', esc(a.id))}${info('Kategori', badge(a.category, 'gray'))}${info('Tanggal', fmtDate(a.date))}${info('Penulis', esc(a.author))}${info('Status', badge(a.status))}</div><div class="notice" style="margin-top:16px;line-height:1.7">${esc(a.content)}</div>`);
  }
  if (type === 'applicant') {
    const a = app(id); if (!a) return toast('Pelamar tidak ditemukan.');

    const rawPhone = String(a.phone || '').trim();
    const digits = rawPhone.replace(/\\D/g, '');
    const waPhone = digits.startsWith('0')
      ? '62' + digits.slice(1)
      : digits.startsWith('62')
        ? digits
        : digits.startsWith('8')
          ? '62' + digits
          : '';

    const validWaPhone = !/DEMO/i.test(rawPhone)
      && /^62[1-9][0-9]{7,12}$/.test(waPhone);

    const waLink = validWaPhone
      ? 'https://wa.me/' + waPhone
        + '?text=' + encodeURIComponent(
          'Halo ' + a.name + ', kami dari tim rekrutmen TekBer.'
        )
      : '';

    const emailLink = a.email
      ? 'mailto:' + a.email + '?subject=' + encodeURIComponent('Seleksi Rekrutmen - ' + ((vac(a.vacancy) || {}).title || 'TekBer'))
      : '';

    const contacts = [
      waLink ? `<a class="btn primary applicant-contact-button" href="${waLink}" target="_blank" rel="noopener noreferrer"><svg class="applicant-whatsapp-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 640" aria-hidden="true"><path d="M476.9 161.1C435 119.1 379.2 96 319.9 96C197.5 96 97.9 195.6 97.9 318C97.9 357.1 108.1 395.3 127.5 429L96 544L213.7 513.1C246.1 530.8 282.6 540.1 319.8 540.1L319.9 540.1C442.2 540.1 544 440.5 544 318.1C544 258.8 518.8 203.1 476.9 161.1zM319.9 502.7C286.7 502.7 254.2 493.8 225.9 477L219.2 473L149.4 491.3L168 423.2L163.6 416.2C145.1 386.8 135.4 352.9 135.4 318C135.4 216.3 218.2 133.5 320 133.5C369.3 133.5 415.6 152.7 450.4 187.6C485.2 222.5 506.6 268.8 506.5 318.1C506.5 419.9 421.6 502.7 319.9 502.7zM421.1 364.5C415.6 361.7 388.3 348.3 383.2 346.5C378.1 344.6 374.4 343.7 370.7 349.3C367 354.9 356.4 367.3 353.1 371.1C349.9 374.8 346.6 375.3 341.1 372.5C308.5 356.2 287.1 343.4 265.6 306.5C259.9 296.7 271.3 297.4 281.9 276.2C283.7 272.5 282.8 269.3 281.4 266.5C280 263.7 268.9 236.4 264.3 225.3C259.8 214.5 255.2 216 251.8 215.8C248.6 215.6 244.9 215.6 241.2 215.6C237.5 215.6 231.5 217 226.4 222.5C221.3 228.1 207 241.5 207 268.8C207 296.1 226.9 322.5 229.6 326.2C232.4 329.9 268.7 385.9 324.4 410C359.6 425.2 373.4 426.5 391 423.9C401.7 422.3 423.8 410.5 428.4 397.5C433 384.5 433 373.4 431.6 371.1C430.3 368.6 426.6 367.2 421.1 364.5z"/></svg>WhatsApp</a>` : '',
      emailLink ? `<a class="btn applicant-contact-button" href="${esc(emailLink)}">${icon('mail-plus')}Email</a>` : ''
    ].join('');

    const stageOrder = ['Screening', 'Interview', 'Offering', 'Diterima'];
    const stageIdx = stageOrder.indexOf(a.stage);
    const nextStage = stageIdx >= 0 ? stageOrder[stageIdx + 1] : undefined;
    const flow = nextStage
      ? `<div class="panel-title" style="margin:18px 0 8px">Keputusan Tahap Ini</div><div class="row-actions" style="flex-wrap:wrap"><button class="btn primary" data-action="stage:${a.id}:${nextStage}">Lolos ke ${nextStage}</button><button class="btn" data-action="stage:${a.id}:Ditolak">Tidak Lolos</button></div>`
      : '';

    const docs = Array.isArray(a.documents) ? a.documents : [];
    const pdocs = Array.isArray(a.profile_documents) ? a.profile_documents : [];
    const docRow = d => `<div class="listrow" style="padding:6px 0"><div><strong>${esc(d.type)}</strong><small>${esc(d.name)} · ${Math.max(1, Math.round((d.size || 0) / 1024))} KB</small></div><div class="row-actions"><a class="btn mini" href="${esc(d.view_url)}" target="_blank" rel="noopener">Lihat</a><a class="btn mini" href="${esc(d.download_url)}">Unduh</a></div></div>`;
    const docPanel = `<div class="panel-title" style="margin:18px 0 8px">Dokumen Pelamar</div>`
      + (docs.length || pdocs.length
        ? `${pdocs.length ? '<div class="muted" style="margin:4px 0">Dokumen profil</div><div style="display:grid;gap:6px">' + pdocs.map(docRow).join('') + '</div>' : ''}${docs.length ? '<div class="muted" style="margin:8px 0 4px">Dokumen lamaran</div><div style="display:grid;gap:6px">' + docs.map(docRow).join('') + '</div>' : ''}`
        : '<div class="muted">Belum ada dokumen.</div>');

    const photo = a.photo_url
      ? `<div style="margin-bottom:12px"><img src="${esc(a.photo_url)}" alt="Foto pelamar" style="width:72px;height:72px;object-fit:cover;border-radius:50%;border:1px solid #e2e8f0"></div>`
      : '';

    const detailBody = `<div class="applicant-detail-sections"><fieldset class="employee-form-section"><legend>Data Pelamar</legend><div class="formgrid">
      ${info('ID Pelamar', esc(a.id || '-'))}${info('Nama Lengkap', esc(a.name || '-'))}
      ${info('Lowongan', esc((vac(a.vacancy) || {}).title || a.vacancy || '-'))}${info('Tanggal Melamar', fmtDate(a.applied))}
      ${info('Email', esc(a.email || '-'))}${info('Telepon', esc(a.phone || '-'))}
    </div></fieldset><fieldset class="employee-form-section"><legend>Tahap Seleksi</legend><div class="formgrid">
      ${fld('Ubah Tahap Seleksi', `<select class="select" id="applicantStageSelect" aria-label="Ubah Tahap Seleksi">${[['Screening','Screening'],['Interview','Interview'],['Offering','Offering'],['Diterima','Diterima'],['Ditolak','Ditolak'],['Ditolak','Tidak Lolos']].map(([stage,label],index) => `<option value="${stage}" ${index === 4 ? 'data-rejected-label="yes"' : ''} ${stage === a.stage && index === 4 ? 'selected' : ''}>${label}</option>`).join('')}</select>`)}
      ${info('Status', badge(a.status || '-'))}
    </div></fieldset></div>`;
    const dialog = modal('Detail Pelamar', photo + detailBody + flow + docPanel, contacts);
    const modalEl = document.querySelector('#modalRoot .modal');
    modalEl?.classList.add('employee-create-modal', 'applicant-detail-modal');
    modalEl?.querySelector('.modal-title-wrap')?.insertAdjacentHTML('afterbegin', `<span class="modal-title-icon">${icon('users')}</span>`);
    modalEl?.querySelector('.modal-foot [data-mclose]')?.remove();
    const stageSelect = document.getElementById('applicantStageSelect');
    if (stageSelect) stageSelect.addEventListener('change', () => setStage(a.id, stageSelect.value));
    return dialog;
  }
  if (type === 'vacancy') {
    const v = vac(id); if (!v) return toast('Lowongan tidak ditemukan.');
    const apps = state.applicants.filter(a => a.vacancy === v.code);
    return modal('Lowongan â€” ' + esc(v.title),
      `<div class="formgrid">${info('Kode', esc(v.code))}${info('Departemen', esc(v.dept))}${info('Tipe', esc(v.type))}${info('Lokasi', esc(v.location))}${info('Dibuka', fmtDate(v.opened))}${info('Ditutup', fmtDate(v.closing))}${info('Pelamar', NUM(v.applicants))}${info('Status', badge(v.status))}</div>`
      + `<div class="panel-title" style="margin:18px 0 8px">Kandidat Terkait</div>`
      + (apps.length ? table(['Nama', 'Tahap', 'Skor'], apps.map(a => [esc(a.name), badge(a.stage, 'purple'), a.score])) : '<div class="muted">Belum ada pelamar terdata.</div>'));
  }
  toast('Detail tidak tersedia.');
}

/* --------------------------------------------------------------- actions */
function decide(kind, id, status) {
  if (kind === 'leave') {
    const l = leave(id);
    if (!l || l.status !== 'Menunggu') return toast('Pengajuan sudah diproses.');
    const bal = state.balances.find(b => b.emp === l.emp);
    if (bal && l.type==='Cuti Tahunan') {
      bal.pending = Math.max(0, bal.pending - l.days);
      if (status === 'Disetujui') bal.used += l.days;
    }
    l.status = status;
  } else if (kind === 'overtime') {
    const o = ot(id); if(o && state.batches?.[periodFromDate(o.date)]) return toast('Periode payroll terkunci.'); if (!o || o.status !== 'Menunggu') return toast('Pengajuan sudah diproses.');
    o.status = status;
  } else if (kind === 'timesheet') {
    const t = ts(id); if(t && state.batches?.[periodFromDate(t.date)]) return toast('Periode payroll terkunci.'); if (!t || t.status !== 'Menunggu') return toast('Timesheet sudah diproses.');
    t.status = status;
  } else if (kind === 'correction') {
    const c = corr(id); if (!c || c.status !== 'Menunggu') return toast('Koreksi sudah diproses.');
    c.status = status;
  } else if (kind === 'adjustment') {
    const a = adj(id); if(a && state.batches?.[a.period||'Desember 2026']) return toast('Periode payroll terkunci.'); if (!a || a.status !== 'Menunggu') return toast('Penyesuaian sudah diproses.');
    a.status = status;
  } else {
    return toast('Jenis persetujuan tidak dikenali.');
  }
  persist(); closeModal(); render();
  toast('Pengajuan ' + status.toLowerCase() + '.');
}
function setStage(id, stage) {
  const a = app(id); if (!a) return toast('Pelamar tidak ditemukan.');
  if (window.__recruitApplicantsLive && a.serverId) {
    const select = document.getElementById('applicantStageSelect');
    if (select) select.disabled = true;
    window.api('/api/recruitment-applicants/' + encodeURIComponent(a.serverId) + '/stage', { method: 'PUT', body: { stage } })
      .then(row => { Object.assign(a, row); closeModal(); render(); toast('Tahap pelamar diubah menjadi ' + stage + '.'); })
      .catch(error => { if (select) { select.disabled = false; select.value = a.stage; } toast(error.message || 'Tahap pelamar gagal diperbarui.'); });
    return;
  }
  a.stage = stage;
  a.status = (stage === 'Diterima' || stage === 'Ditolak') ? 'Selesai' : 'Proses';
  persist(); closeModal(); render();
  toast('Tahap pelamar diubah menjadi ' + stage + '.');
}
function processPayroll() {
  const t = payrollTotals(payPeriod);
  modal('Proses Payroll ' + payPeriod,
    `<div class="formgrid">${info('Periode', payPeriod)}${info('Jumlah Karyawan', t.count)}${info('Total Bruto', FMT(t.gross))}${info('Total Potongan', FMT(t.deduction))}</div><div class="notice warning" style="margin-top:16px">Payroll ini adalah simulasi. Tidak ada transfer bank nyata. Status hanya berubah di browser lokal.</div>`,
    `<button class="btn primary" data-action="payroll-confirm">${icon('check')}Konfirmasi Proses</button>`);
}
function checkStatus() {
  formModal('Cek Status Lamaran',
    `<div class="formgrid">${fld('ID Pendaftaran', txt('id', 'APL-2026-081', 'text', 'required placeholder="APL-2026-081"'), true)}</div><p class="footnote" style="margin-top:10px">Masukkan nomor pendaftaran yang Anda terima saat melamar.</p>`,
    'Cek Status', d => {
      const a = app(String(d.id).trim().toUpperCase());
      if (!a) return toast('ID pendaftaran tidak ditemukan.');
      modal('Status Lamaran ' + esc(a.id), `<div class="formgrid">${info('Nama', esc(a.name))}${info('Lowongan', esc((vac(a.vacancy) || {}).title || a.vacancy))}${info('Tahap Saat Ini', badge(a.stage, 'purple'))}${info('Status', badge(a.status))}${info('Skor', a.score)}${info('Melamar', fmtDate(a.applied))}</div><div class="notice success" style="margin-top:16px">Terima kasih telah melamar. Tim rekrutmen akan menghubungi Anda melalui email bila lolos ke tahap berikutnya.</div>`);
    });
}
function exportCSV() {
  const t = $('#page .data-table');
  if (!t) return toast('Tidak ada tabel untuk diekspor.');
  const rows = Array.from(t.querySelectorAll('tr')).map(tr => Array.from(tr.children).map(c => '"' + c.innerText.replace(/\s+/g, ' ').replace(/"/g, '""').trim() + '"').join(','));
  const blob = new Blob(['\uFEFF' + rows.join('\n')], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = (meta[current] ? meta[current].title : 'data-hcm').replace(/[^a-z0-9]+/gi, '-').toLowerCase() + '.csv';
  document.body.appendChild(a); a.click(); a.remove();
  toast('CSV diekspor.');
}
function exportEmployeeExcel() {
  const tableEl = $('#page .data-table');
  if (!tableEl) return toast('Tidak ada tabel untuk diekspor.');
  const workbook = '<html><head><meta charset="utf-8"></head><body>' + tableEl.outerHTML + '</body></html>';
  const blob = new Blob(['\ufeff', workbook], { type: 'application/vnd.ms-excel;charset=utf-8' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = 'direktori-karyawan.xls';
  document.body.appendChild(link); link.click(); link.remove();
  URL.revokeObjectURL(link.href);
}
function vacancyExportTable() {
  const columns = ['Kode', 'Lowongan', 'Departemen', 'Tipe', 'Lokasi', 'Pelamar', 'Ditutup', 'Status'];
  const rows = filteredVacancies().map(v => [v.code, v.title, v.dept, v.type, v.location, v.applicants, fmtDate(v.closing), v.status]);
  return `<table><thead><tr>${columns.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${rows.map(row => `<tr>${row.map(value => `<td>${esc(String(value ?? ''))}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
}
function exportVacancyExcel() {
  const html = `<html><head><meta charset="utf-8"></head><body>${vacancyExportTable()}</body></html>`;
  const url = URL.createObjectURL(new Blob(['\ufeff', html], { type: 'application/vnd.ms-excel;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'lowongan-kerja.xls';
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function exportVacancyPdf() {
  const printWindow = window.open('', '_blank');
  if (!printWindow) return toast('Izinkan pop-up untuk mencetak PDF lowongan.');
  printWindow.onload = () => printWindow.print();
  printWindow.document.write(`<html><head><title>Lowongan Kerja</title><style>body{font-family:Arial,sans-serif;padding:24px;color:#172b49}h1{font-size:20px}table{width:100%;border-collapse:collapse;font-size:11px}th,td{border:1px solid #d5e0ec;padding:8px;text-align:left}th{background:#f4f6f9}</style></head><body><h1>Lowongan Kerja</h1>${vacancyExportTable()}</body></html>`);
  printWindow.document.close();
}
function applicantExportTable() {
  const cols = ['ID', 'Nama Kandidat', 'Lowongan', 'Email', 'Melamar', 'Tahap', 'Status'];
  return `<table><thead><tr>${cols.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${filteredApplicants().map(a => [a.id, a.name, (vac(a.vacancy) || {}).title || a.vacancy, a.email, fmtDate(a.applied), a.stage, a.status].map(x => `<td>${esc(String(x ?? ''))}</td>`).join('')).map(row => `<tr>${row}</tr>`).join('')}</tbody></table>`;
}
function exportApplicantExcel() {
  const url = URL.createObjectURL(new Blob(['\ufeff', `<html><head><meta charset="utf-8"></head><body>${applicantExportTable()}</body></html>`], { type: 'application/vnd.ms-excel;charset=utf-8' }));
  const link = document.createElement('a'); link.href = url; link.download = 'daftar-pelamar.xls'; document.body.appendChild(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function exportApplicantPdf() {
  const win = window.open('', '_blank');
  if (!win) return toast('Izinkan pop-up untuk mencetak PDF pelamar.');
  win.document.write(`<html><head><title>Daftar Pelamar</title><style>body{font-family:Arial,sans-serif;padding:24px;color:#172b49}h1{font-size:20px}table{width:100%;border-collapse:collapse;font-size:11px}th,td{border:1px solid #d5e0ec;padding:8px;text-align:left}th{background:#f4f6f9}</style></head><body><h1>Daftar Pelamar</h1>${applicantExportTable()}</body></html>`); win.document.close(); win.onload = () => win.print();
}
let sharingDoc = false;
async function shareDocument(id) {
  if (sharingDoc) return;
  const d = (records.documents || []).find(x => String(x.id) === String(id));
  sharingDoc = true;
  try {
    const res = await fetch('/api/documents/' + id + '/download', { credentials: 'include' });
    if (!res.ok) throw new Error('Gagal mengambil dokumen.');
    const blob = await res.blob();
    const cd = res.headers.get('Content-Disposition') || '';
    const match = cd.match(/filename\*?=(?:UTF-8'')?"?([^";]+)"?/i);
    const filename = match ? decodeURIComponent(match[1]) : ((d && d.type) || 'dokumen');
    const file = new File([blob], filename, { type: blob.type || 'application/octet-stream' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: 'Dokumen ' + ((d && d.type) || ''), text: 'Dokumen karyawan' });
        return;
      } catch (e) {
        if (e && e.name === 'AbortError') return;
      }
    }
    const digits = String((d && d.employee && d.employee.phone) || '').replace(/\D/g, '');
    const wa = digits.startsWith('0') ? '62' + digits.slice(1) : digits.startsWith('62') ? digits : digits.startsWith('8') ? '62' + digits : '';
    const shareText = d ? 'Dokumen ' + d.type + (d.number ? ' (' + d.number + ')' : '') + (d.employee ? ' - ' + d.employee.name : '') + (d.share_url ? ': ' + d.share_url : '') : '';
    window.open('https://wa.me/' + wa + '?text=' + encodeURIComponent(shareText), '_blank', 'noopener');
  } catch (err) {
    if (err && err.name === 'AbortError') return;
    toast((err && err.message) || 'Gagal membagikan dokumen.');
  } finally {
    sharingDoc = false;
  }
}
function act(a) {
  if (!a) return;
  const p = a.split(':');
  const cmd = p[0], x = p[1], y = p[2];
  if (cmd === 'att-annual-report') return openAnnualAttendanceReport();
  if (cmd === 'att-annual-load') {
    const year = document.getElementById('annualYear')?.value;
    return openAnnualAttendanceReport(year);
  }
  if (cmd === 'att-annual-csv') return exportAnnualAttendanceCSV();
  if (cmd === 'att-annual-pdf') return printAnnualAttendancePDF();
  if (cmd.startsWith('att-')) return attAct(cmd.slice(4), x);
  if (cmd.startsWith('rec-')) return recordAct(cmd.slice(4), x);
  if (cmd === 'goto') return go(x);
  if (cmd === 'add') return openForm(x, y ? { emp: y } : current==='ess'?{emp:essEmp}:{});
  if (cmd === 'apply') return openForm('applicant', { vacancy: x });
  if (cmd === 'calendar-day') return showLeaveCalendarDay(x);
  if (cmd === 'calendar-prev') return changeLeaveCalendarMonth(-1);
  if (cmd === 'calendar-next') return changeLeaveCalendarMonth(1);
  if (cmd === 'calendar-today') {
    leaveCalendarMonth = new Date();
    leaveCalendarMonth.setDate(1);
    return render();
  }
  if (cmd === 'detail') { employeeActionMenuOpen = null; return openDetail(x, y); }
  if (cmd === 'employee-actions') {
    employeeActionMenuOpen = String(employeeActionMenuOpen ?? '') === String(x) ? null : x;
    employeeFilterOpen = false;
    employeeDownloadOpen = false;
    return render();
  }
  if (cmd === 'employee-page-prev') { employeeDirectoryPage = Math.max(1, employeeDirectoryPage - 1); return render(); }
  if (cmd === 'employee-page-next') { employeeDirectoryPage += 1; return render(); }
  if (cmd === 'vacancy-page-prev') { vacancyPage = Math.max(1, vacancyPage - 1); return render(); }
  if (cmd === 'vacancy-page-next') { vacancyPage += 1; return render(); }
  if (cmd === 'applicant-page-prev') { applicantPage = Math.max(1, applicantPage - 1); return render(); }
  if (cmd === 'applicant-page-next') { applicantPage += 1; return render(); }
  if (cmd === 'employee-deactivate') return requestEmployeeDeactivation(x);
  if (cmd === 'preview-employee-photo') return previewEmployeePhoto();
  if (cmd === 'upload-employee-photo') return uploadEmployeePhoto();
  if (cmd === 'employee-deactivate-confirm') return confirmEmployeeDeactivation(x);
  if (cmd === 'edit-employee') { employeeActionMenuOpen = null; return employeeForm(x); }
  if (cmd === 'bpjs-settings') return bpjsSettings();
  if (cmd === 'edit-department') return departmentForm(x);
  if (cmd === 'edit-position') return positionForm(x);
  if (cmd === 'edit-jobdesc') return jobdescForm(x);
  if (cmd === 'edit-approval') return approvalForm(x);
    if (cmd === 'add-account') return accountForm(x, true);
    if (cmd === 'new-user') return userForm();
  if (cmd === 'edit-account') return accountForm(x);
  if (cmd === 'disable-account') return disableAccount(x);
  if (cmd === 'activate-account') return activateAccount(x);
  if (cmd === 'approve') return decide(x, y, 'Disetujui');
  if (cmd === 'reject') return decide(x, y, 'Ditolak');
  if (cmd === 'stage') return setStage(x, y);
  if (cmd === 'share-doc') return shareDocument(x);
  if (cmd === 'offering-detail') return openOfferingLetter(x);
  if (cmd === 'offering-send') return sendOfferingLetter(x);
  if (cmd === 'offering-delete') return deleteOfferingLetter(x);
  if (cmd === 'paklaring-send') return sendPaklaring(x);
  if (cmd === 'paklaring-delete') return deletePaklaring(x);
  if (cmd === 'csv' || cmd === 'export') return exportCSV();
  if (cmd === 'directory-filter') {
    employeeFilterDraft = employeeDirectoryType;
    employeeFilterOpen = !employeeFilterOpen;
    return render();
  }
  if (cmd === 'directory-filter-reset') {
    employeeFilterDraft = 'Semua';
    employeeDirectoryType = 'Semua';
    employeeDirectoryPage = 1;
    employeeFilterOpen = false;
    return render();
  }
  if (cmd === 'directory-filter-apply') {
    employeeDirectoryType = employeeFilterDraft || 'Semua';
    employeeDirectoryPage = 1;
    employeeFilterOpen = false;
    return render();
  }
  if (cmd === 'directory-download') { employeeDownloadOpen = !employeeDownloadOpen; employeeFilterOpen = false; return render(); }
  if (cmd === 'directory-export-excel') { employeeDownloadOpen = false; return exportEmployeeExcel(); }
  if (cmd === 'directory-export-pdf') { employeeDownloadOpen = false; window.print(); return; }
  if (cmd === 'vacancy-filter') { vacancyFilterDraft = { ...vacancyFilter }; vacancyFilterOpen = !vacancyFilterOpen; vacancyDownloadOpen = false; return render(); }
  if (cmd === 'vacancy-filter-reset') { vacancyFilter = { type: 'Semua', status: 'Semua', sort: 'newest' }; vacancyFilterDraft = { ...vacancyFilter }; vacancyFilterOpen = false; vacancyPage = 1; return render(); }
  if (cmd === 'vacancy-filter-apply') { vacancyFilter = { ...vacancyFilterDraft }; vacancyFilterOpen = false; vacancyPage = 1; return render(); }
  if (cmd === 'vacancy-download') { vacancyDownloadOpen = !vacancyDownloadOpen; vacancyFilterOpen = false; return render(); }
  if (cmd === 'vacancy-export-excel') { vacancyDownloadOpen = false; return exportVacancyExcel(); }
  if (cmd === 'vacancy-export-pdf') { vacancyDownloadOpen = false; return exportVacancyPdf(); }
  if (cmd === 'applicant-filter') { applicantFilterDraft = { ...applicantFilter }; applicantFilterOpen = !applicantFilterOpen; applicantDownloadOpen = false; return render(); }
  if (cmd === 'applicant-filter-reset') { applicantFilter = { stage: 'Semua', status: 'Semua', sort: 'newest' }; applicantFilterDraft = { ...applicantFilter }; applicantFilterOpen = false; applicantPage = 1; return render(); }
  if (cmd === 'applicant-filter-apply') { applicantFilter = { ...applicantFilterDraft }; applicantFilterOpen = false; applicantPage = 1; return render(); }
  if (cmd === 'applicant-download') { applicantDownloadOpen = !applicantDownloadOpen; applicantFilterOpen = false; return render(); }
  if (cmd === 'applicant-export-excel') { applicantDownloadOpen = false; return exportApplicantExcel(); }
  if (cmd === 'applicant-export-pdf') { applicantDownloadOpen = false; return exportApplicantPdf(); }
  if (cmd === 'print') return window.print();
  if (cmd === 'add-period') return addPayrollPeriod();
  if (cmd === 'process-payroll') return processPayroll();
  if (cmd === 'payroll-confirm') return createBatch();
  if (cmd === 'check-status') return checkStatus();
  if (cmd === 'reset-demo') { localStorage.removeItem(KEY); location.reload(); return; }
  if (cmd === 'notifications') {
    const list = pendingList();
    return modal('Notifikasi', list.length ? list.map(it => `<div class="listrow"><span class="square-icon ${it.color}">${icon(it.icon)}</span><div style="flex:1"><strong>${it.title}</strong><small>${esc(it.meta)}</small></div><button class="link" data-action="goto:${it.page}">Buka</button></div>`).join('') : '<div class="muted">Tidak ada notifikasi baru.</div>');
  }
}

/* ------------------------------------------------------------------ wire */
function wire() {
  if (current === 'job-vacancies') {
    $$('.vacancy-click-row').forEach(row => {
      const open = () => window.openDetail('vacancy', row.dataset.vacancyCode);
      row.addEventListener('click', open);
      row.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); open(); }
      });
    });
  }
  if (current === 'applicants') {
    $$('.applicant-click-row').forEach(row => {
      const open = () => window.openDetail('applicant', row.dataset.applicantId);
      row.addEventListener('click', open);
      row.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); open(); }
      });
    });
  }
  const s = $('#rowSearch');
  if (s) s.addEventListener('input', () => {
    filterText = s.value;
    if (current === 'employee-directory') employeeDirectoryPage = 1;
    if (current === 'job-vacancies') vacancyPage = 1;
    if (current === 'applicants') applicantPage = 1;
    render();
    const ns = $('#rowSearch');
    if (ns) { ns.focus(); ns.setSelectionRange(ns.value.length, ns.value.length); }
  });
  const employeeType = $('#employeeTypeFilter');
  if (employeeType) employeeType.addEventListener('change', () => { employeeFilterDraft = employeeType.value; });
  for (const [id, key] of [['vacancyTypeFilter', 'type'], ['vacancyStatusFilter', 'status'], ['vacancySortFilter', 'sort']]) {
    const input = $('#' + id);
    if (input) input.addEventListener('change', () => { vacancyFilterDraft[key] = input.value; });
  }
  for (const [id, key] of [['applicantStageFilter', 'stage'], ['applicantStatusFilter', 'status'], ['applicantSortFilter', 'sort']]) {
    const input = $('#' + id);
    if (input) input.addEventListener('change', () => { applicantFilterDraft[key] = input.value; });
  }

  const per = $('#period');
  if (per) per.addEventListener('change', () => { payPeriod = per.value; render(); });
  const pp = $('#payslipPeriod');
  if (pp) pp.addEventListener('change', () => { payPeriod = pp.value; render(); });
  const es = $('#essEmployee');
  if (es) es.addEventListener('change', () => { essEmp = es.value; render(); });
}

/* ---------------------------------------------------------- global search */
function searchGlobal(raw) {
  const box = $('#searchResults');
  const q = raw.trim().toLowerCase();
  if (!q) { box.hidden = true; box.innerHTML = ''; return; }
  const pages = Object.entries(meta).filter(([, m]) => m.title.toLowerCase().includes(q)).slice(0, 5)
    .map(([id, m]) => `<button class="sr-item" data-action="goto:${id}"><span class="sr-title">${esc(m.title)}</span><small>${esc(m.group)}</small></button>`);
  const emps = state.employees.filter(e => e.name.toLowerCase().includes(q) || e.id.toLowerCase().includes(q)).slice(0, 5)
    .map(e => `<button class="sr-item" data-action="detail:employee:${e.id}"><span class="sr-title">${esc(e.name)}</span><small>${esc(e.id)} Â· ${esc(e.position)}</small></button>`);
  const leaves = state.leaves.filter(l => l.no.toLowerCase().includes(q) || emp(l.emp).name.toLowerCase().includes(q)).slice(0, 3)
    .map(l => `<button class="sr-item" data-action="detail:leave:${l.no}"><span class="sr-title">${esc(l.no)} Â· ${esc(l.type)}</span><small>${esc(emp(l.emp).name)}</small></button>`);
  const vacs = state.vacancies.filter(v => v.title.toLowerCase().includes(q) || v.code.toLowerCase().includes(q)).slice(0, 3)
    .map(v => `<button class="sr-item" data-action="detail:vacancy:${v.code}"><span class="sr-title">${esc(v.title)}</span><small>${esc(v.code)} Â· ${esc(v.dept)}</small></button>`);
  let html = '';
  if (pages.length) html += `<div class="sr-label">MODUL</div>${pages.join('')}`;
  if (emps.length) html += `<div class="sr-label">KARYAWAN</div>${emps.join('')}`;
  if (leaves.length) html += `<div class="sr-label">PENGAJUAN</div>${leaves.join('')}`;
  if (vacs.length) html += `<div class="sr-label">LOWONGAN</div>${vacs.join('')}`;
  if (!html) html = `<div class="sr-empty">Tidak ada hasil untuk â€œ${esc(raw)}â€.</div>`;
  box.innerHTML = html;
  box.hidden = false;
}

/* ------------------------------------------------------------------ theme */
function updateThemeBtn() {
  const b = $('#themeBtn .ico');
  if (b) b.innerHTML = iconSvg(document.documentElement.classList.contains('dark') ? 'sun' : 'moon');
}
function toggleTheme() {
  const dark = document.documentElement.classList.toggle('dark');
  try { localStorage.setItem(THEME_KEY, dark ? 'dark' : 'light'); } catch {}
  updateThemeBtn();
}

/* ------------------------------------------------------------------- init */
/* --------------------------------------------------------------- karyawan (API) */
const canManageEmployees = () => ['admin', 'hrd'].includes(window.userRole);

// bentuk data API -> bentuk lama yang dipakai modul lain
function fromApi(r, i) {
  const pos = r.position || {}, dept = pos.department || {};
  return {
    _id: r.id, id: r.code, name: r.name, email: r.email, phone: r.phone || '', coretax: r.coretax_status || '',
    gender: r.gender || '', birth: r.birth_date || '', join: r.join_date,
    type: r.employment_type, status: r.status, contractEnd: r.contract_end || '-',
    location: r.work_location || '', position: pos.title || 'â€”', dept: dept.name || 'â€”',
    division: dept.division?.name || 'â€”', manager: r.manager?.name || 'â€”',
    base: Number(r.base_salary) || 0, bank: r.bank_account || 'â€”', p: (i % 6) + 1
  };
}

async function syncEmployees() {
  const rows = await window.api('/api/employees');
  state.employees = rows.map(fromApi);
  state.employees.forEach(e => {
    if (!state.balances.some(b => b.emp === e.id)) state.balances.push({ emp: e.id, quota: 12, used: 0, pending: 0 });
  });
}

async function openEmployee(code) {
  const e = state.employees.find(x => x.id === code);
  if (!e || !e._id) return toast('Data karyawan tidak ditemukan.');
  let r;
  try { r = await window.api('/api/employees/' + e._id); } catch (err) { return toast(err.message); }
  selectedEmployeeCode = code;
  employeeDetailRow = r;
  go('employee-detail');
}
window.__hcmOpenEmployee = code => {
  selectedEmployeeCode = code;
  go('employee-detail');
};

function employeeDetailPage() {
  const title = pageTitleWithBack('Profil Karyawan', 'goto:employee-directory', 'Kembali ke Direktori');
  const subtitle = 'Ringkasan identitas, informasi kerja, kontak, dan data pribadi karyawan.';
  if (!employeeDetailRow) {
    return header(title, subtitle)
      + panel('Detail Karyawan', '', '<div class="muted">Pilih karyawan dari Direktori Karyawan.</div>');
  }
  const e = state.employees.find(x => x.id === selectedEmployeeCode);
  const d = fromApi(employeeDetailRow, e ? e.p - 1 : 0);
  const show = v => esc(v || 'â€”');
  const secret = canManageEmployees()
    ? info('Gaji Pokok', FMT(d.base)) + info('NPWP', show(employeeDetailRow.npwp)) + info('BPJS Ketenagakerjaan', show(employeeDetailRow.bpjs_number))
    : '';
  const actions = canManageEmployees()
    ? `<button class="btn small employee-profile-edit" type="button" data-action="edit-employee:${esc(d.id)}" title="Ubah data karyawan" aria-label="Edit data karyawan">${icon('edit')}<span>Edit</span></button>`
    : '';
  const photoUrl = employeeDetailRow.has_profile_photo ? employeePhotoUrl(employeeDetailRow) : '';
  const identity = `<div class="employee-profile-hero">
    <div class="employee-profile-photo-wrap">
      ${photoUrl ? `<button class="employee-profile-avatar employee-profile-photo-button" data-action="preview-employee-photo" title="Perbesar foto profil" aria-label="Perbesar foto profil"><img src="${esc(photoUrl)}" alt="Foto ${esc(d.name)}"></button>` : `<span class="employee-profile-avatar">${initials(d.name)}</span>`}
      ${canManageEmployees() ? `<button type="button" class="employee-profile-photo-edit" data-action="upload-employee-photo" title="Unggah foto profil" aria-label="Unggah foto profil">${icon('upload')}</button>` : ''}
    </div>
    <div class="employee-profile-hero-copy"><h2>${esc(d.name)}</h2><p>${esc(d.position)} <span>Â·</span> ${esc(d.dept)}</p><div class="employee-profile-hero-badges">${badge(d.status)}${badge(d.type)}</div></div>
  </div>`;
  return header(title, subtitle, actions)
    + `<div class="employee-profile-sections">`
    + panel('Data Diri', 'Identitas pribadi, kontak, dan pendidikan karyawan.', identity + `<div class="employee-profile-grid">
      ${info('Nomor Induk', esc(d.id))}${info('Jenis Kelamin', show(d.gender))}
      ${info('Tanggal Lahir', d.birth ? fmtDate(d.birth) : 'â€”')}${info('Tempat Lahir', show(employeeDetailRow.birth_place))}
      ${info('NIK', show(employeeDetailRow.nik))}${info('Golongan Darah', show(employeeDetailRow.blood_type))}
      ${info('Email', esc(d.email))}${info('No. HP', show(d.phone))}
      ${info('Pendidikan', show(employeeDetailRow.education))}${info('Jurusan', show(employeeDetailRow.major))}
      ${info('Karakter (DISC)', show(employeeDetailRow.disc_character))}
      <div class="employee-profile-span">${info('Alamat', show(employeeDetailRow.address))}</div>
      <div class="employee-profile-span">${info('Keterangan', show(employeeDetailRow.note))}</div>
    </div>`)
    + panel('Data Pekerjaan', 'Jabatan, status kerja, dan administrasi karyawan.', `<div class="employee-profile-grid employee-profile-summary">
      ${info('Perusahaan', show(employeeDetailRow.company))}${info('Departemen', esc(d.dept))}
      ${info('Jabatan', esc(d.position))}${info('Atasan', esc(d.manager))}
      ${info('Lokasi Kerja', show(d.location))}${info('Status', badge(d.status))}
      ${info('Tipe Kontrak', badge(d.type))}${info('Tanggal Bergabung', fmtDate(d.join))}
      ${info('Akhir Kontrak', d.contractEnd === '-' ? 'Permanen' : fmtDate(d.contractEnd))}
      ${info('Cek Coretax', employeeDetailRow.coretax_status ? badge(employeeDetailRow.coretax_status, String(employeeDetailRow.coretax_status).toUpperCase() === 'ADA' ? 'green' : 'gray') : 'â€”')}
      ${info('PTKP', show(employeeDetailRow.ptkp))}${info('Bank', show(employeeDetailRow.bank_name))}
      ${info('No. Rekening', show(employeeDetailRow.bank_account_number || employeeDetailRow.bank_account))}${secret}
      ${['JKK', 'JKM', 'JHT', 'JP', 'JKP'].map(program => {
        const value = employeeDetailRow['bpjs_' + program.toLowerCase()];
        return info(program, value == null ? 'Belum diisi' : badge(value ? 'Terdaftar' : 'Tidak terdaftar', value ? 'green' : 'gray'));
      }).join('')}
    </div>`)
    + `</div>`;
}

function employeePhotoUrl(row) {
  return '/api/employees/' + encodeURIComponent(row.id) + '/profile-photo?v=' + encodeURIComponent(row.updated_at || '');
}

function previewEmployeePhoto() {
  if (!employeeDetailRow?.has_profile_photo) return;
  modal('Foto Profil', `<div class="employee-photo-preview"><img src="${esc(employeePhotoUrl(employeeDetailRow))}" alt="Foto ${esc(employeeDetailRow.name)}"></div>`);
}

function uploadEmployeePhoto() {
  if (!canManageEmployees() || !employeeDetailRow) return;
  const id = employeeDetailRow.id;
  formModal('Unggah Foto Profil', `<label class="field">Foto profil <input class="input" type="file" name="photo" accept="image/jpeg,image/png,image/webp" required></label><p class="muted">JPG, PNG, atau WebP, maksimal 5 MB.</p>`, 'Simpan Foto', async form => {
    const file = form.photo;
    if (!(file instanceof File) || !file.size) return toast('Pilih foto profil terlebih dahulu.');
    if (file.size > 5 * 1024 * 1024) return toast('Ukuran foto maksimal 5 MB.');
    const button = $('#formSubmit');
    if (button.disabled) return;
    button.disabled = true;
    try {
      const body = new FormData();
      body.append('photo', file);
      await window.api('/api/employees/' + id + '/profile-photo', { method: 'POST', body });
      employeeDetailRow = await window.api('/api/employees/' + id);
      closeModal();
      render();
      toast('Foto profil berhasil disimpan.');
    } catch (err) {
      toast(err.message);
    } finally {
      button.disabled = false;
    }
  });
}

function importResultModal(title, result) {
  const failed = Array.isArray(result?.failed) ? result.failed : [];
  const imported = result?.imported ?? 0;
  const total = result?.total ?? (imported + failed.length);
  const body = `<div class="formgrid">
      ${info('Berhasil Diimport', esc(imported + ' dari ' + total + ' baris'))}
      ${info('Gagal', esc(String(failed.length)))}
    </div>`
    + (failed.length
      ? `<div class="panel-title" style="margin:18px 0 8px">Baris yang Gagal</div>` + table(['Baris', 'Email', 'Error'], failed.map(f => [esc(String(f.row ?? 'â€”')), esc(f.email || 'â€”'), esc((f.errors || []).join('; '))]))
      : '<p class="muted" style="margin-top:12px">Semua baris berhasil diimport.</p>');
  modal(title || 'Hasil Import', body);
}

function openImportModal(cfg) {
  let busy = false;
  const body = `<div class="formgrid" style="grid-template-columns:1fr">
    <div class="notice warning">${cfg.help || ''}</div>
    ${fld('File (.xlsx, .xls, .csv Â· maks 5 MB)', `<input class="input" type="file" id="importFile" accept=".xlsx,.xls,.csv" required>`)}
    <p class="muted">Belum tahu format kolom? <a href="${esc(cfg.templateUrl)}" target="_blank" rel="noopener">Unduh template CSV</a></p>
  </div>`;
  formModal(cfg.title, body, 'Import Sekarang', async () => {
    if (busy) return;
    const file = $('#importFile')?.files?.[0];
    if (!file) return toast('Pilih file terlebih dahulu.');
    if (!/\.(xlsx|xls|csv)$/i.test(file.name)) return toast('Format file harus .xlsx, .xls, atau .csv.');
    if (file.size > 5 * 1024 * 1024) return toast('Ukuran file maksimal 5 MB.');
    busy = true;
    const fd = new FormData();
    fd.append('file', file);
    try {
      const result = await window.api(cfg.url, { method: 'POST', body: fd });
      importResultModal(cfg.title, result);
      if (cfg.onDone) await cfg.onDone();
    } catch (err) {
      if (err.data && typeof err.data.imported === 'number') {
        importResultModal(cfg.title, err.data);
        if (cfg.onDone) await cfg.onDone();
      } else {
        toast(err.message);
      }
    } finally {
      busy = false;
    }
  });
}
window.__openImportModal = openImportModal;

/* ------------------------------------------------------- offering letter (API) */
async function syncOfferingLetters() {
  if (!canManageEmployees()) return;
  const data = await window.api('/api/offering-letters');
  state.offeringLetters = data.offering_letters || [];
}

async function syncPaklarings() {
  if (!canManageEmployees()) return;
  const data = await window.api('/api/paklarings');
  paklarings = data.paklarings || [];
}

function sendPaklaring(id) {
  const p = paklarings.find(x => String(x.id) === String(id));
  if (!p) return;
  formModal('Kirim Paklaring ke /karir',
    `<div class="formgrid">
      <label>Email akun /karir<div class="muted">Paklaring akan muncul di akun /karir dengan email ini.</div><input class="input" type="email" name="recipient_email" value="${esc(p.employee?.email || '')}" required></label>
    </div>`,
    'Kirim', async form => {
      try {
        await window.api('/api/paklarings/' + id + '/send', { method: 'PUT', body: form });
        await syncPaklarings();
        done('Paklaring dikirim ke /karir.');
      } catch (err) { toast(err.message); }
    });
}

async function deletePaklaring(id) {
  if (!confirm('Hapus paklaring ini?')) return;
  try {
    await window.api('/api/paklarings/' + id, { method: 'DELETE' });
    await syncPaklarings();
    render();
    toast('Paklaring dihapus.');
  } catch (err) { toast(err.message); }
}

function offeringLetterForm() {
  if (!canManageEmployees()) return toast('Hanya admin/HRD yang bisa membuat offering letter.');
  const candidates = (state.applicants || []).filter(a => a.serverId && a.stage === 'Offering');
  if (!candidates.length) return toast('Belum ada pelamar di tahap Offering. Set tahap pelamar ke Offering dulu di menu Pelamar.');

  const today = new Date().toLocaleDateString('en-CA');
  const parseDmy = v => {
    v = String(v || '').trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return v;
    const m = v.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})$/);
    if (!m) return null;
    const y = m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3]);
    const d = new Date(y, Number(m[2]) - 1, Number(m[1]));
    if (d.getFullYear() !== y || d.getMonth() !== Number(m[2]) - 1 || d.getDate() !== Number(m[1])) return null;
    return y + '-' + String(m[2]).padStart(2, '0') + '-' + String(m[1]).padStart(2, '0');
  };
  const opts = candidates.map(a => `<option value="${a.serverId}">${esc(a.name)} â€” ${esc((vac(a.vacancy) || {}).title || a.vacancy)} (${esc(a.stage || '')})</option>`).join('');

  const body = `<div class="formgrid">
    ${fld('Pelamar', `<select class="select" name="applicant_id" id="offeringApplicant" required>${opts}</select>`)}
    ${fld('Tanggal Bergabung', txt('join_date', today, 'date', 'id="offeringJoinDate" required'))}
    ${fld('Gaji (Rp)', txt('salary', '', 'text', 'inputmode="numeric" autocomplete="off" placeholder="8.500.000" required'))}
    ${fld('PKWT', `<select class="select" name="contract_type">${['3 Bulan', '6 Bulan', '1 Tahun', '2 Tahun'].map(v => `<option value="${v}">${v}</option>`).join('')}</select>`)}
    ${fld('Lokasi Kerja', `<select class="select" name="work_location"><option value="WFA (Work From Anywhere)">WFA (Work From Anywhere)</option></select>`)}
    ${fld('Waktu Kerja', `<select class="select" name="work_time">${['Half Time', 'Full Time', 'Freelance'].map(v => `<option value="${v}">${v}</option>`).join('')}</select>`)}
  </div><p class="muted">Nomor surat, posisi (dari lowongan), tunjangan, tanggal surat, dan masa berlaku digenerate otomatis. Gaji diisi manual. Pelamar melihat surat ini di portal karier dan bisa setuju/tolak.</p>`;

  let saving = false;
  formModal('Buat Offering Letter', body, 'Simpan Offering Letter', async form => {
    if (saving) return;
    saving = true;
    const data = Object.fromEntries(Object.entries(form).map(([k, v]) => [k, v === '' ? null : v]));
    data.applicant_id = Number(data.applicant_id);
    data.salary = Number(String(data.salary || '').replace(/\D/g, '') || 0);
    data.join_date = parseDmy(data.join_date);
    if (!data.join_date) { saving = false; return toast('Format Tanggal Bergabung: dd/mm/yy.'); }
    try {
      const letter = await window.api('/api/offering-letters', { method: 'POST', body: data });
      closeModal();
      await syncOfferingLetters();
      render();
      toast('Offering letter ' + (letter.number || '') + ' dibuat (Draft). Kirim dari halaman Offering Letter.');
    } catch (err) {
      toast(err.message);
    } finally {
      saving = false;
    }
  });


  const salaryInput = $('input[name="salary"]');
  if (salaryInput) {
    salaryInput.addEventListener('input', () => {
      const digits = salaryInput.value.replace(/\D/g, '');
      salaryInput.value = digits ? Number(digits).toLocaleString('id-ID') : '';
    });
  }

}

function openOfferingLetter(id) {
  const o = (state.offeringLetters || []).find(x => String(x.id) === String(id));
  if (!o) return toast('Offering letter tidak ditemukan.');
  const a = o.applicant || {};
  const digits = String(a.phone || '').replace(/\D/g, '');
  const waPhone = digits.startsWith('0') ? '62' + digits.slice(1) : digits.startsWith('62') ? digits : digits.startsWith('8') ? '62' + digits : '';
  const waLink = /^62[1-9][0-9]{7,12}$/.test(waPhone)
    ? 'https://wa.me/' + waPhone + '?text=' + encodeURIComponent('Halo ' + a.name + ', ada offering letter untuk posisi ' + o.position_title + '. Silakan cek portal karier.')
    : '';
  const actions = [
    `<a class="btn" href="${esc(o.document_url)}" target="_blank" rel="noopener">Lihat Surat</a>`,
    o.has_signature ? `<a class="btn" href="${esc(o.document_url)}?signed=0" target="_blank" rel="noopener">Surat Sebelum TTD</a>` : '',
    o.status === 'Draft' ? `<button class="btn primary" data-action="offering-send:${o.id}">Kirim ke Pelamar</button>` : '',
    o.status === 'Draft' ? `<button class="btn" data-action="offering-delete:${o.id}">Hapus</button>` : '',
    waLink ? `<a class="btn" href="${waLink}" target="_blank" rel="noopener noreferrer">WhatsApp Pelamar</a>` : '',
    a.email ? `<a class="btn" href="mailto:${esc(a.email)}">Email Pelamar</a>` : ''
  ].join('');
  modal('Offering Letter â€” ' + esc(o.number), `<div class="formgrid">
    ${info('Pelamar', esc(a.name || '-'))}
    ${info('Lowongan', esc(o.vacancy_title || '-'))}
    ${info('Posisi', esc(o.position_title))}
    ${info('Tanggal Surat', fmtDate(o.letter_date))}
    ${info('Bergabung', fmtDate(o.join_date))}
    ${info('Gaji', 'Rp ' + Number(o.salary || 0).toLocaleString('id-ID'))}
    ${info('Tunjangan', esc(o.allowance || '-'))}
    ${info('Kontrak', esc(o.contract_type || '-'))}
    ${info('Lokasi', esc(o.work_location || '-'))}
    ${info('Waktu Kerja', esc(o.work_time || '-'))}
    ${info('Berlaku Hingga', fmtDate(o.valid_until))}
    ${info('Status', badge(o.status))}
    ${o.rejection_reason ? info('Alasan Ditolak', esc(o.rejection_reason)) : ''}
    ${o.responded_at ? info('Direspons', fmtDateTime(o.responded_at)) : ''}
  </div>`, actions);
}

async function sendOfferingLetter(id) {
  const letter = (state.offeringLetters || []).find(o => String(o.id) === String(id));
  const name = letter?.applicant?.name || 'pelamar';
  const email = letter?.applicant?.email || '';
  if (!confirm('Kirim offering letter ini ke ' + name + (email ? ' (' + email + ')' : '') + '? Pelamar bisa setuju atau menolak di portal karier.')) return;
  try {
    await window.api('/api/offering-letters/' + id + '/send', { method: 'POST' });
    closeModal();
    await syncOfferingLetters();
    render();
    toast('Offering letter dikirim. Pelamar bisa konfirmasi di portal karier.');
  } catch (err) { toast(err.message); }
}

async function deleteOfferingLetter(id) {
  try {
    await window.api('/api/offering-letters/' + id, { method: 'DELETE' });
    closeModal();
    await syncOfferingLetters();
    render();
    toast('Offering letter dihapus.');
  } catch (err) { toast(err.message); }
}

async function employeeForm(code) {
  if (!canManageEmployees()) return toast('Hanya admin/HRD yang bisa mengubah data karyawan.');
  const old = code && state.employees.find(x => x.id === code);
  let positions, r = {};
  try {
    positions = await window.api('/api/positions');
    if (old) {
      r = await window.api('/api/employees/' + old._id);
    }
  } catch (err) { return toast(err.message); }

  const opts = (list, selected) => list.map(([v, label]) => `<option value="${esc(v)}" ${String(v) === String(selected ?? '') ? 'selected' : ''}>${esc(label)}</option>`).join('');
  const pick = (name, list, selected, attrs) => `<select class="select" name="${name}" ${attrs || ''}>${opts(list, selected)}</select>`;
  const same = arr => arr.map(v => [v, v]);
  const today = new Date().toLocaleDateString('en-CA');
  // BANK + NO REKENING disimpan gabung di satu kolom bank_account.
  const bankSource = String(r.bank_account || '').trim();
  const bankParts = bankSource.split(/\s+/);
  const bankName = r.bank_name ?? (bankParts.length > 1 ? bankParts[0] : '');
  const bankNumber = r.bank_account_number ?? (bankParts.length > 1 ? bankParts.slice(1).join('') : bankSource);

  const pelamarOpts = (state.applicants || []).length
    ? `<option value="">â€” Pilih pelamar â€”</option>` + state.applicants.map((a, i) => `<option value="${i}">${esc(a.name)} â€” ${esc(a.vacancy_title || a.vacancy || '')} (${esc(a.stage || '')})</option>`).join('')
    : `<option value="">â€” tidak ada data pelamar â€”</option>`;

  const body = `${old ? '' : `<div class="employee-form-tabs" role="tablist" aria-label="Cara menambahkan karyawan"><button type="button" class="emp-mode-btn is-active" role="tab" aria-selected="true" data-emp-mode="manual">Input Manual</button><button type="button" class="emp-mode-btn" role="tab" aria-selected="false" data-emp-mode="excel">Import Excel</button><button type="button" class="emp-mode-btn" role="tab" aria-selected="false" data-emp-mode="pelamar">Data Recruitment</button></div>`}${old ? '<div class="formgrid">' : '<div id="empModeManual"><div class="formgrid">'}
    <fieldset class="employee-form-section">
      <legend>Data Diri</legend>
      <div class="formgrid">
        ${fld('Nama Lengkap', txt('name', r.name, 'text', 'required'))}
        ${fld('NIK', txt('nik', r.nik))}
        ${fld('Jenis Kelamin', pick('gender', [['', 'â€”'], ...same(['Laki-laki', 'Perempuan'])], r.gender))}
        ${fld('Golongan Darah', txt('blood_type', r.blood_type))}
        ${fld('Tempat Lahir', txt('birth_place', r.birth_place))}
        ${fld('Tanggal Lahir', txt('birth_date', r.birth_date, 'date'))}
      </div>
    </fieldset>
    <fieldset class="employee-form-section">
      <legend>Data Kontak</legend>
      <div class="formgrid">
        ${fld('Email', txt('email', r.email, 'email', 'required'))}
        ${fld('Telepon', txt('phone', r.phone))}
        ${fld('Alamat', '<textarea class="input" name="address" rows="2">' + esc(r.address || '') + '</textarea>')}
      </div>
    </fieldset>
    <fieldset class="employee-form-section">
      <legend>Data Pendidikan dan Profil</legend>
      <div class="formgrid">
        ${fld('Pendidikan', txt('education', r.education))}
        ${fld('Jurusan', txt('major', r.major))}
        ${fld('Karakter DISC', '<textarea class="input" name="disc_character" rows="2">' + esc(r.disc_character || '') + '</textarea>')}
        ${fld('Keterangan', '<textarea class="input" name="note" rows="2">' + esc(r.note || '') + '</textarea>')}
      </div>
    </fieldset>
    <fieldset class="employee-form-section">
      <legend>Data Pekerjaan</legend>
      <div class="formgrid">
        ${fld('Perusahaan', txt('company', r.company))}
        ${fld('Jabatan', pick('position_id', [['', 'Pilih jabatan'], ...positions.map(p => [p.id, p.title + ' â€” ' + p.department.name])], r.position_id, 'required'))}
        ${fld('Atasan', pick('manager_id', [['', 'Tidak ada'], ...state.employees.filter(x => x.id !== code).map(x => [x._id, x.name])], r.manager_id))}
        ${fld('Lokasi Kerja', txt('work_location', r.work_location))}
        ${fld('Tipe Kontrak', pick('employment_type', same(['Tetap', 'Kontrak', 'Magang']), r.employment_type))}
        ${fld('Status', pick('status', same(['Aktif', 'Cuti Panjang', 'Nonaktif']), r.status))}
        ${fld('Tanggal Bergabung', txt('join_date', r.join_date || today, 'date', 'required'))}
        ${fld('Akhir Kontrak (Kontrak/Magang)', txt('contract_end', r.contract_end, 'date'))}
      </div>
    </fieldset>
    <fieldset class="employee-form-section">
      <legend>Data Penggajian</legend>
      <div class="formgrid">
        ${fld('Gaji Pokok (Rp)', txt('base_salary', r.base_salary ?? '', 'number', 'min="0" step="1" required'))}
        ${fld('Iuran Perusahaan (Rp)', txt('employer_contribution', r.employer_contribution ?? '', 'number', 'min="0" step="1"'))}
      </div>
    </fieldset>
    <fieldset class="employee-form-section">
      <legend>Data Perpajakan</legend>
      <div class="formgrid">
        ${fld('NPWP', txt('npwp', r.npwp))}
        ${fld('PTKP', txt('ptkp', r.ptkp))}
        ${fld('Cek Coretax', pick('coretax_status', [['', 'Pilih status'], ['ADA', 'Ada'], ['TIDAK', 'Tidak ada']], r.coretax_status))}
      </div>
    </fieldset>
    <fieldset class="employee-form-section employee-bpjs-programs">
      <legend>BPJS Ketenagakerjaan</legend>
      <div class="formgrid">
        ${fld('Nomor BPJS Ketenagakerjaan', txt('bpjs_number', r.bpjs_number))}
        ${['JKK', 'JKM', 'JHT', 'JP', 'JKP'].map(program => {
          const key = 'bpjs_' + program.toLowerCase();
          const value = r[key] == null ? '' : (r[key] ? '1' : '0');
          return fld(program, pick(key, [['', 'Belum diisi'], ['1', 'Terdaftar'], ['0', 'Tidak terdaftar']], value, String(r.bpjs_number || '').trim() ? '' : 'disabled'));
        }).join('')}
      </div>
      <p class="muted employee-bpjs-hint">Isi nomor BPJS Ketenagakerjaan untuk mengaktifkan pilihan program.</p>
    </fieldset>
    <fieldset class="employee-form-section">
      <legend>Data Perbankan</legend>
      <div class="formgrid">
        ${fld('Bank', txt('bank_name', r.bank_name))}
        ${fld('No. Rekening', txt('bank_account_number', r.bank_account_number || r.bank_account))}
      </div>
    </fieldset>
  </div>${old ? '' : '</div>'}${old ? '' : `<div id="empModeExcel" class="employee-import-panel" style="display:none"><section class="employee-template-card"><div class="employee-import-heading"><strong>Download Template Standar Impor (.xlsx)</strong><span>Format Resmi ERP</span></div><p>Gunakan template resmi agar format data karyawan terbaca dengan sempurna oleh sistem.</p><a class="employee-template-link" href="/api/employees/import-template" target="_blank" rel="noopener"><span><b>Template Import Karyawan</b><small>Kolom data karyawan sesuai format ERP</small></span><span aria-hidden="true">â†“</span></a></section><label class="employee-upload-label" for="empImportFile">UPLOAD FILE EXCEL (FORMAT: .XLSX, .XLS, .CSV) <b>*</b></label><label class="employee-dropzone" for="empImportFile"><span class="employee-upload-icon">${icon('upload')}</span><strong id="employeeImportFilename">Klik atau geser file Excel ke area ini</strong><small>Format yang didukung: .xlsx, .xls, .csv (Maksimal 5 MB)</small><input type="file" id="empImportFile" name="import_file" accept=".xlsx,.xls,.csv"></label><div class="employee-import-note">${icon('info')}<span>Sistem akan membaca data karyawan dari file. Pastikan kolom nama, email, jabatan, tanggal bergabung, dan gaji pokok terisi.</span></div></div>`}${old ? '' : `<div id="empModePelamar" class="employee-recruitment-panel" style="display:none"><div class="employee-recruitment-intro"><span class="employee-recruitment-icon">${icon('users')}</span><div><h3>Ambil Data Kandidat</h3><p>Pilih kandidat dari data recruitment untuk mengisi informasi dasar karyawan secara otomatis.</p></div></div><div class="employee-recruitment-select">${fld('Pilih kandidat', `<select class="select" id="empApplicantPick">${pelamarOpts}</select>`)}</div><p class="employee-recruitment-hint">${icon('info')} Data nama, email, telepon, dan jabatan yang cocok akan disalin ke tab Input Manual untuk dilengkapi sebelum disimpan.</p></div>`}`;

  let saving = false;
  formModal(old ? 'Ubah Karyawan' : 'Tambah Karyawan', body, 'Simpan Karyawan', async form => {
    if (saving) return;
    if (!old && document.querySelector('.employee-form-tabs .emp-mode-btn.is-active')?.dataset.empMode === 'excel') {
      const file = $('#empImportFile')?.files?.[0];
      if (!file) return toast('Pilih file Excel atau CSV terlebih dahulu.');
      if (!/\.(xlsx|xls|csv)$/i.test(file.name)) return toast('Format file harus .xlsx, .xls, atau .csv.');
      if (file.size > 5 * 1024 * 1024) return toast('Ukuran file maksimal 5 MB.');
      const submitButton = $('#formSubmit');
      submitButton.disabled = true;
      try {
        const fd = new FormData(); fd.append('file', file);
        const result = await window.api('/api/employees/import', { method: 'POST', body: fd });
        importResultModal('Import Karyawan (Excel/CSV)', result);
        await Promise.all([syncEmployees(), syncOrganization()]);
        render();
      } catch (err) {
        if (err.data && typeof err.data.imported === 'number') importResultModal('Import Karyawan (Excel/CSV)', err.data);
        else toast(err.message);
      } finally { submitButton.disabled = false; }
      return;
    }
    saving = true;
    const data = Object.fromEntries(Object.entries(form).map(([k, v]) => [k, v === '' ? null : v]));
    delete data.import_file;
    try {
      const result = await window.api(old ? '/api/employees/' + old._id : '/api/employees', { method: old ? 'PUT' : 'POST', body: data });
      await Promise.all([syncEmployees(), syncOrganization()]);
      if (old) {
        if (current === 'employee-detail') {
          try { employeeDetailRow = await window.api('/api/employees/' + old._id); } catch (e) { /* abaikan, tampilkan data lama */ }
        }
        done('Data ' + data.name + ' tersimpan.');
      } else {
        modal('Data Karyawan Berhasil Dibuat',
          `<div class="formgrid">
            ${info('Nama Karyawan', esc(data.name))}
            ${info('NO INDUK', esc(result?.code || data.code || 'â€”'))}
            ${info('Email', esc(data.email))}
          </div><p class="muted">Akun login dapat dibuat dan ditautkan secara terpisah melalui Manajemen User.</p>`,
          '<button class="btn primary" data-mclose>Selesai</button>');
      }
    } catch (err) {
      toast(err.message);
    } finally {
      saving = false;
    }
  });

  const bpjsNumber = $('#appForm [name="bpjs_number"]');
  const bpjsPrograms = $$('#appForm .employee-bpjs-programs select');
  const syncBpjsPrograms = () => {
    const enabled = Boolean(bpjsNumber?.value.trim());
    bpjsPrograms.forEach(select => { select.disabled = !enabled; });
    const hint = $('#appForm .employee-bpjs-hint');
    if (hint) hint.hidden = enabled;
  };
  bpjsNumber?.addEventListener('input', syncBpjsPrograms);
  syncBpjsPrograms();

  if (!old) {
    const f = $('#appForm');
    // Pilihan cara isi di atas form: Manual / Excel / ambil dari Pelamar.
    const modeBtns = $$('.emp-mode-btn');
    const panels = { manual: $('#empModeManual'), excel: $('#empModeExcel'), pelamar: $('#empModePelamar') };
    const showMode = mode => {
      modeBtns.forEach(b => {
        const active = b.dataset.empMode === mode;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', String(active));
      });
      Object.entries(panels).forEach(([k, el]) => { if (el) el.style.display = k === mode ? '' : 'none'; });
    };
    modeBtns.forEach(b => b.addEventListener('click', () => showMode(b.dataset.empMode)));
    const pickApplicant = $('#empApplicantPick');
    if (pickApplicant) pickApplicant.addEventListener('change', () => {
      const a = pickApplicant.value === '' ? null : (state.applicants || [])[Number(pickApplicant.value)];
      if (!a) return;
      const set = (n, v) => { const el = $(`#appForm [name="${n}"]`); if (el && v) el.value = v; };
      set('name', a.name); set('email', a.email); set('phone', a.phone);
      const pos = positions.find(p => p.title.toLowerCase() === String(a.vacancy_title || '').toLowerCase());
      if (pos) set('position_id', pos.id);
      showMode('manual');
      if (f) f.dispatchEvent(new Event('input', { bubbles: true }));
      toast(`Data pelamar ${a.name} terisi. Lengkapi jabatan & gaji, lalu Simpan Karyawan.`);
    });
    const importBtn = $('#empImportBtn');
    if (importBtn) importBtn.addEventListener('change', () => {});
    const importFile = $('#empImportFile');
    if (importFile) importFile.addEventListener('change', () => {
      const filename = $('#employeeImportFilename');
      if (filename && importFile.files?.[0]) filename.textContent = importFile.files[0].name;
    });
  }
}

/* --------------------------------------------------------------- pengaturan BPJS Ketenagakerjaan (admin/HRD) */
async function bpjsSettings() {
  if (!canManageEmployees()) return toast('Hanya admin/HRD yang bisa mengubah pengaturan BPJS.');
  let data;
  try { data = await window.api('/api/payroll-settings'); } catch (err) { return toast(err.message); }

  const required = ['jp_wage_cap', 'jkk_rate', 'jkm_rate'];
  const missing = data.settings.filter(r => required.includes(r.key) && (r.value === null || r.value === ''));
  const settingRows = data.settings.map(r => `<tr>
      <td>${esc(r.label)}</td>
      <td><input class="input" data-bpjs-key="${esc(r.key)}" type="number" min="0" step="any" value="${r.value === null ? '' : esc(String(Number(r.value)))}" placeholder="Belum diisi"></td>
    </tr>`).join('');
  const memberRows = data.members.map(m => `<tr>
      <td><input type="checkbox" data-bpjs-member="${esc(String(m.id))}" data-initial="${m.bpjs_tk_member ? '1' : '0'}" ${m.bpjs_tk_member ? 'checked' : ''} ${m.eligible ? '' : 'disabled'}></td>
      <td>${esc(m.code)}</td><td>${esc(m.name)}</td><td>${esc(m.position || 'â€”')}</td><td>${esc(m.employment_type)}</td>
    </tr>`).join('');

  const body = (missing.length
      ? `<div class="notice warning">Belum diatur: ${missing.map(r => esc(r.label)).join(', ')}. Iuran yang belum diatur tidak dihitung pada payroll.</div>`
      : '')
    + `<div class="panel-title" style="margin:12px 0 8px">Tarif dan batas (diisi admin)</div>`
    + `<table class="data-table"><thead><tr><th>Pengaturan</th><th>Nilai</th></tr></thead><tbody>${settingRows}</tbody></table>`
    + `<div class="panel-title" style="margin:18px 0 8px">Peserta BPJS Ketenagakerjaan (hanya karyawan Tetap)</div>`
    + `<div style="max-height:260px;overflow:auto"><table class="data-table"><thead><tr><th>Ikut</th><th>NIK/Kode</th><th>Nama</th><th>Jabatan</th><th>Tipe</th></tr></thead><tbody>${memberRows}</tbody></table></div>`
    + `<p class="muted">Kosongkan kolom nilai bila belum ada informasi. BPJS Kesehatan ditunda dan belum dihitung.</p>`;

  modal('Pengaturan BPJS Ketenagakerjaan', body,
    '<button class="btn" data-mclose>Batal</button> <button class="btn primary" id="bpjsSaveBtn">Simpan</button>');

  let saving = false;
  document.getElementById('bpjsSaveBtn').addEventListener('click', async () => {
    if (saving) return;
    saving = true;
    try {
      const settings = {};
      document.querySelectorAll('[data-bpjs-key]').forEach(i => {
        settings[i.getAttribute('data-bpjs-key')] = i.value === '' ? null : Number(i.value);
      });
      const changes = [];
      document.querySelectorAll('[data-bpjs-member]').forEach(c => {
        const now = c.checked ? '1' : '0';
        if (!c.disabled && now !== c.getAttribute('data-initial')) {
          changes.push({ id: c.getAttribute('data-bpjs-member'), value: c.checked });
        }
      });
      await window.api('/api/payroll-settings', { method: 'PUT', body: { settings } });
      for (const ch of changes) {
        await window.api('/api/employees/' + ch.id + '/bpjs-membership', { method: 'PUT', body: { bpjs_tk_member: ch.value } });
      }
      const closer = document.querySelector('[data-mclose]');
      if (closer) closer.click();
      toast('Pengaturan BPJS tersimpan (' + changes.length + ' perubahan peserta).');
    } catch (err) {
      toast(err.message);
    } finally {
      saving = false;
    }
  });
}

/* --------------------------------------------------------------- periode payroll (tambah) */
function addPayrollPeriod() {
  const MONTHS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  const nxt = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1);
  const m0 = nxt.getMonth() + 1, y0 = nxt.getFullYear();
  const lastDay = (y, m) => new Date(y, m, 0).getDate();
  const payDate = (y, m) => y + '-' + String(m).padStart(2, '0') + '-' + '26';
  const monthSel = '<select name="month" id="periodMonth">' + MONTHS.map((n, i) => '<option value="' + (i + 1) + '"' + (i + 1 === m0 ? ' selected' : '') + '>' + n + '</option>').join('') + '</select>';
  const yearSel = '<select name="year" id="periodYear">' + [y0 - 1, y0, y0 + 1, y0 + 2].map(y => '<option value="' + y + '"' + (y === y0 ? ' selected' : '') + '>' + y + '</option>').join('') + '</select>';
  const body = `<div class="formgrid">
    ${fld('Bulan', monthSel)}
    ${fld('Tahun', yearSel)}
    ${fld('Tanggal Bayar', txt('pay_date', payDate(y0, m0), 'date', 'required'))}
  </div><p class="muted">Periode baru berstatus Draft. Tanggal bayar default tanggal 26 (penyerahan gaji) dan boleh diubah.</p>`;

  let saving = false;
  formModal('Tambah Periode Payroll', body, 'Simpan Periode', async form => {
    if (saving) return;
    saving = true;
    try {
      await window.api('/api/payroll-periods', {
        method: 'POST',
        body: { year: Number(form.year), month: Number(form.month), pay_date: form.pay_date }
      });
      location.reload();
    } catch (err) {
      toast(err.message);
    } finally {
      saving = false;
    }
  });

  const sync = () => { $('input[name="pay_date"]').value = payDate(Number($('#periodYear').value), Number($('#periodMonth').value)); };
  $('#periodMonth').addEventListener('change', sync);
  $('#periodYear').addEventListener('change', sync);
}

/* --------------------------------------------------------------- organisasi (API) */
const divisionNames = () => state.divisions || [...new Set(state.departments.map(d => d.division))];
const editBtn = (type, id) => canManageEmployees() && id ? `<button class="link" data-action="edit-${type}:${id}">Ubah</button>` : 'â€”';

async function syncOrganization() {
  const o = await window.api('/api/organization');
  state.divisions = o.divisions.map(d => d.name);
  state.departments = o.departments.map(d => ({
    _id: d.id, name: d.name, division: d.division.name, head: d.head?.name || 'â€”', head_id: d.head_id,
    count: d.employees_count, location: d.location || 'â€”', status: d.status
  }));
  state.positions = o.positions.map(p => ({
    _id: p.id, title: p.title, level: p.level, dept: p.department.name, department_id: p.department_id,
    count: p.employees_count, status: p.status
  }));
  state.jobdesc = o.positions.map(p => ({
    _id: p.id, title: p.title, dept: p.department.name, summary: p.job_summary || '',
    qualification: p.qualification || '', status: p.status
  }));
  state.approvals = o.approvals.map(a => ({
    _id: a.id, type: a.type, l1: a.level1, l2: a.level2 || 'â€”', l3: a.level3 || 'â€”', status: a.status
  }));
}

const selectHtml = (name, list, selected, attrs) =>
  `<select class="select" name="${name}" ${attrs || ''}>${list.map(([v, label]) => `<option value="${esc(v)}" ${String(v) === String(selected ?? '') ? 'selected' : ''}>${esc(label)}</option>`).join('')}</select>`;
const STATUS_UNIT = [['Aktif', 'Aktif'], ['Nonaktif', 'Nonaktif']];

function orgForm(title, url, old, body) {
  let saving = false;
  formModal(title, `<div class="formgrid">${body}</div>`, 'Simpan', async form => {
    if (saving) return;
    saving = true;
    const data = Object.fromEntries(Object.entries(form).map(([k, v]) => [k, v === '' ? null : v]));
    try {
      await window.api(typeof url === 'function' ? url(old._id) : old ? url + '/' + old._id : url, { method: old ? 'PUT' : 'POST', body: data });
      await Promise.all([syncEmployees(), syncOrganization()]);
      done('Data tersimpan.');
    } catch (err) {
      toast(err.message);
    } finally {
      saving = false;
    }
  });
}

function departmentForm(id) {
  const old = id && state.departments.find(d => String(d._id) === String(id));
  const r = old || {};
  orgForm(old ? 'Ubah Departemen' : 'Tambah Departemen', '/api/departments', old,
    fld('Nama Departemen', txt('name', r.name, 'text', 'required'))
    + fld('Divisi', txt('division', r.division, 'text', 'required list="divisionList"') + `<datalist id="divisionList">${options(divisionNames())}</datalist>`)
    + fld('Kepala', selectHtml('head_id', [['', 'Belum ada'], ...state.employees.map(e => [e._id, e.name])], r.head_id))
    + fld('Lokasi', txt('location', r.location === 'â€”' ? '' : r.location))
    + fld('Status', selectHtml('status', STATUS_UNIT, r.status)));
}

function positionForm(id) {
  const old = id && state.positions.find(p => String(p._id) === String(id));
  const r = old || {};
  orgForm(old ? 'Ubah Jabatan' : 'Tambah Jabatan', '/api/positions', old,
    fld('Nama Jabatan', txt('title', r.title, 'text', 'required'))
    + fld('Level', txt('level', r.level, 'text', 'required maxlength="30" list="levelList"') + `<datalist id="levelList">${options([...new Set(state.positions.map(p => p.level))])}</datalist>`)
    + fld('Departemen', selectHtml('department_id', [['', 'Pilih departemen'], ...state.departments.map(d => [d._id, d.name])], r.department_id, 'required'))
    + fld('Status', selectHtml('status', STATUS_UNIT, r.status)));
}

function jobdescForm(id) {
  const old = state.jobdesc.find(j => String(j._id) === String(id));
  if (!old) return;
  const area = (name, value) => `<textarea class="input" name="${name}" rows="4" maxlength="2000">${esc(value)}</textarea>`;
  orgForm('Job Description â€” ' + esc(old.title), i => '/api/positions/' + i + '/jobdesc', old,
    fld('Ringkasan Tugas', area('job_summary', old.summary), true)
    + fld('Kualifikasi', area('qualification', old.qualification), true));
}

function approvalForm(id) {
  const old = state.approvals.find(a => String(a._id) === String(id));
  if (!old) return;
  const list = [['', 'â€”'], ...['Atasan Langsung', 'Project Manager', 'User Departemen', 'HRD', 'Finance', 'Manajemen', 'Direktur'].map(v => [v, v])];
  const val = v => v === 'â€”' ? '' : v;
  orgForm('Alur Persetujuan â€” ' + esc(old.type), '/api/approval-flows', old,
    fld('Penyetuju 1', selectHtml('level1', list, old.l1, 'required'))
    + fld('Penyetuju 2', selectHtml('level2', list, val(old.l2)))
    + fld('Penyetuju 3', selectHtml('level3', list, val(old.l3)))
    + fld('Status', selectHtml('status', STATUS_UNIT, old.status)));
}

/* --------------------------------------------------------------- akun */
async function syncAccounts() {
  state.accounts = await window.api('/api/accounts');
}

function accountSubmit(title, body, label, path, method, makeData, message) {
  let saving = false;
  formModal(title, body, label, async form => {
    if (saving) return;
    saving = true;
    try {
      await window.api(path, { method, body: makeData(form) });
      await Promise.all([syncAccounts(), syncEmployees()]);
      done(message);
    } catch (err) {
      toast(err.message);
    } finally {
      saving = false;
    }
  });
}

function accountForm(id, isNew) {
  const list = isNew ? state.accounts?.unlinked : state.accounts?.users;
  const row = list?.find(x => String(x.id) === String(id));
  if (!row) return;
  const roles = ['karyawan', 'hrd', 'finance', 'manajemen', 'admin'].map(v => [v, v]);
  accountSubmit((isNew ? 'Buat Akun â€” ' : 'Ubah Akun â€” ') + esc(row.name),
    `<div class="formgrid">
      ${fld('Email login', txt('email_view', row.email, 'text', 'disabled'))}
      ${fld('Role', selectHtml('role', roles, row.role || 'karyawan'))}
      ${fld(isNew ? 'Password awal (min. 8)' : 'Password baru (kosongkan jika tetap)', txt('password', '', 'password', 'minlength="8" autocomplete="new-password"' + (isNew ? ' required' : '')), true)}
    </div>`,
    'Simpan', isNew ? '/api/accounts' : '/api/accounts/' + row.id, isNew ? 'POST' : 'PUT',
    f => ({ role: f.role, password: f.password || null, ...(isNew && { employee_id: row.id }) }),
    'Akun tersimpan.');
}

function userForm() {
  const roles = ['karyawan', 'hrd', 'finance', 'manajemen', 'admin'].map(v => [v, v]);
  let saving = false;
  formModal('Tambah User',
    `<div class="formgrid">
      ${fld('Nama', txt('name', '', 'text', 'required'))}
      ${fld('Email login', txt('email', '', 'email', 'required'))}
      ${fld('Role', selectHtml('role', roles, 'karyawan'))}
      ${fld('Password (min. 8)', txt('password', '', 'password', 'minlength="8" required autocomplete="new-password"'), true)}
    </div>`,
    'Simpan',
    async form => {
      if (saving) return;
      saving = true;
      try {
        await window.api('/api/accounts', { method: 'POST', body: form });
        await syncAccounts();
        done('User ' + form.name + ' berhasil dibuat.');
      } catch (err) {
        toast(err.message);
      } finally {
        saving = false;
      }
    });
}

function disableAccount(id) {
  const u = state.accounts?.users.find(x => String(x.id) === String(id));
  if (!u || !u.is_active) return;
  accountSubmit('Nonaktifkan Akun',
    `<p>Akun ${esc(u.name)} akan dinonaktifkan. Pengguna tidak dapat mengakses HCM sampai akun diaktifkan kembali.</p>`,
    'Nonaktifkan', '/api/accounts/' + u.id + '/disable', 'POST', () => ({}), 'Akun dinonaktifkan.');
}

function requestEmployeeDeactivation(code) {
  const employee = state.employees.find(row => String(row.id) === String(code));
  employeeActionMenuOpen = null;
  if (!employee || employee.status === 'Nonaktif') return toast('Karyawan sudah berstatus Nonaktif.');
  modal('Nonaktifkan Karyawan',
    `<p>Status <strong>${esc(employee.name)}</strong> akan diubah menjadi Nonaktif.</p>`,
    `<button class="btn danger" type="button" data-action="employee-deactivate-confirm:${esc(code)}">${icon('user-minus')}Nonaktifkan</button>`);
}

async function confirmEmployeeDeactivation(code) {
  const employee = state.employees.find(row => String(row.id) === String(code));
  if (!employee?._id) return toast('Data karyawan tidak ditemukan.');
  const button = $('[data-action^="employee-deactivate-confirm:"]');
  if (button) button.disabled = true;
  try {
    await window.api('/api/employees/' + employee._id + '/deactivate', { method: 'POST' });
    await Promise.all([syncEmployees(), syncOrganization()]);
    closeModal();
    render();
    toast('Karyawan berhasil dinonaktifkan.');
  } catch (err) {
    if (button) button.disabled = false;
    toast(err.message);
  }
}

function activateAccount(id) {
  const u = state.accounts?.users.find(x => String(x.id) === String(id));
  if (!u || u.is_active) return;
  accountSubmit('Aktifkan Akun',
    `<p>Akun ${esc(u.name)} akan diaktifkan kembali dan dapat digunakan untuk login.</p>`,
    'Aktifkan', '/api/accounts/' + u.id + '/activate', 'POST', () => ({}), 'Akun diaktifkan kembali.');
}

function init() {
  try { if (localStorage.getItem(THEME_KEY) === 'dark') document.documentElement.classList.add('dark'); } catch (e) { /* ignore */ }
  $$('[data-icon]').forEach(el => { el.innerHTML = iconSvg(el.dataset.icon); });
  updateThemeBtn();
  try {
    if (localStorage.getItem(SIDEBAR_KEY) === 'collapsed') {
      $('#sidebar')?.classList.add('collapsed');
    }
  } catch (_) { /* ignore */ }
  updateSidebarControls();
  nav();
  render();

  // Pengingat kontrak selalu menggunakan data server, bukan data demo.
  window.contractReminders = [];
  Promise.all([
    syncEmployees(),
    syncOrganization()
  ]).then(async () => {
    try { window.__myPayslips = await loadMyPayslips(); }
    catch (_) { window.__myPayslips = []; }
    render();
  }).catch(err => toast('Data karyawan gagal diperbarui: ' + err.message));

  syncContractReminders().catch(err =>
    toast('Pengingat kontrak gagal diperbarui: ' + err.message)
  );

  document.addEventListener('click', e => {
    if (applicantFilterOpen && !e.target.closest('.applicant-filter-wrap')) { applicantFilterOpen = false; $('.applicant-filter-menu')?.remove(); $('[data-action="applicant-filter"]')?.setAttribute('aria-expanded', 'false'); }
    if (applicantDownloadOpen && !e.target.closest('.applicant-download-wrap')) { applicantDownloadOpen = false; $('.applicant-download-menu')?.remove(); $('[data-action="applicant-download"]')?.setAttribute('aria-expanded', 'false'); }
    if (vacancyFilterOpen && !e.target.closest('.vacancy-filter-wrap')) {
      vacancyFilterOpen = false;
      $('.vacancy-filter-menu')?.remove();
      $('[data-action="vacancy-filter"]')?.setAttribute('aria-expanded', 'false');
    }
    if (vacancyDownloadOpen && !e.target.closest('.vacancy-download-wrap')) {
      vacancyDownloadOpen = false;
      $('.vacancy-download-menu')?.remove();
      $('[data-action="vacancy-download"]')?.setAttribute('aria-expanded', 'false');
    }
    if (employeeFilterOpen && !e.target.closest('.employee-filter-wrap')) {
      employeeFilterOpen = false;
      employeeFilterDraft = null;
      const menu = $('.employee-filter-menu');
      if (menu) menu.remove();
      const trigger = $('[data-action="directory-filter"]');
      if (trigger) trigger.setAttribute('aria-expanded', 'false');
    }
    if (employeeDownloadOpen && !e.target.closest('.employee-download-wrap')) {
      employeeDownloadOpen = false;
      $('.employee-download-menu')?.remove();
      $('[data-action="directory-download"]')?.setAttribute('aria-expanded', 'false');
    }
    if (employeeActionMenuOpen !== null && !e.target.closest('.table-row-action-menu') && !e.target.closest('.table-row-action-trigger')) {
      employeeActionMenuOpen = null;
      $('.table-row-action-menu')?.remove();
      $('[data-action^="employee-actions:"]')?.setAttribute('aria-expanded', 'false');
    }
    const b = e.target.closest('[data-action]');
    if (b) { e.preventDefault(); act(b.dataset.action); return; }
    if (!e.target.closest('.globalsearch')) { const r = $('#searchResults'); if (r) r.hidden = true; }
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeModal(); const r = $('#searchResults'); if (r) r.hidden = true; } });

  const themeBtn = $('#themeBtn'); if (themeBtn) themeBtn.addEventListener('click', toggleTheme);
  const collapseBtn = $('#collapseBtn');
  if (collapseBtn) collapseBtn.addEventListener('click', () => {
    const sidebar = $('#sidebar');
    if (!sidebar) return;

    if (window.matchMedia('(max-width: 900px)').matches) {
      sidebar.classList.remove('open');
    } else {
      sidebar.classList.toggle('collapsed');
      try {
        localStorage.setItem(SIDEBAR_KEY,
          sidebar.classList.contains('collapsed') ? 'collapsed' : 'expanded');
      } catch (_) { /* ignore */ }
      updateSidebarControls();
      nav();
    }
  });
  const openMenu = $('#openMenu');
  if (openMenu) openMenu.addEventListener('click', () => {
    const sidebar = $('#sidebar');
    if (!sidebar) return;

    if (window.matchMedia('(min-width: 901px)').matches) {
      sidebar.classList.remove('collapsed');
      try { localStorage.setItem(SIDEBAR_KEY, 'expanded'); } catch (_) { /* ignore */ }
      updateSidebarControls();
      nav();
    } else {
      sidebar.classList.toggle('open');
    }
  });
  const closeSidebar = () => $('#sidebar')?.classList.remove('open');
  $('#closeSidebar')?.addEventListener('click', closeSidebar);
  $('#sidebarOverlay')?.addEventListener('click', closeSidebar);
  $('#sidebarSearchBtn')?.addEventListener('click', () => {
    const wrap = $('#sidebarSearchWrap');
    const button = $('#sidebarSearchBtn');
    if (!wrap || !button) return;
    wrap.hidden = !wrap.hidden;
    button.setAttribute('aria-expanded', String(!wrap.hidden));
    button.title = wrap.hidden ? 'Cari menu' : 'Tutup pencarian menu';
    button.setAttribute('aria-label', button.title);
    if (wrap.hidden) {
      $('#sidebarSearchInput').value = '';
      nav();
    } else {
      $('#sidebarSearchInput')?.focus();
    }
  });
  $('#sidebarSearchInput')?.addEventListener('input', nav);
  $('#sidebarSearchInput')?.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      $('#sidebarSearchBtn')?.click();
      $('#sidebarSearchBtn')?.focus();
    }
  });
  window.addEventListener('resize', () => {
    updateSidebarControls();
    nav();
  });
  const notifBtn = $('#notifBtn');
  if (notifBtn) notifBtn.addEventListener('click', async () => {
    try {
      await syncContractReminders();
    } catch (err) {
      toast('Pengingat kontrak tidak dapat diperbarui: ' + err.message);
      return;
    }
    act('notifications');
  });
  const logoutBtn = $('#logoutBtn');
  if (logoutBtn) logoutBtn.addEventListener('click', () => modal('Demo Keluar', `<p style="line-height:1.7">Anda menggunakan demo offline HCM TekBer. Tidak ada sesi atau autentikasi nyata pada demo ini.</p><div class="notice warning" style="margin-top:14px">Data yang Anda tambahkan tersimpan hanya di browser ini (localStorage).</div>`, `<button class="btn" data-action="reset-demo">${icon('history')}Reset Data Demo</button>`));

  const gs = $('#globalSearch');
  if (gs) {
    gs.addEventListener('input', () => searchGlobal(gs.value));
    gs.addEventListener('focus', () => { if (gs.value.trim()) searchGlobal(gs.value); });
  }
}

/* HCM extension loaded by assets/hcm.js before DOM ready. */
document.addEventListener('DOMContentLoaded', init);
















/* ------------------------------------- dokumen, kontrak, riwayat, on/offboarding (API) */
let records = { documents: [], contracts: [], histories: [], processes: [] };
window.hcmDocumentsSnapshot = () => ({ documents: records.documents || [] });
window.hcmHistorySnapshot = () => ({ histories: records.histories || [] });
window.hcmOffboardingSnapshot = () => ({ processes: (records.processes || []).filter(process => process.type === 'offboarding'), documents: records.documents || [], paklarings: paklarings || [] });
window.hcmSalaryComponentsSnapshot = () => ({ components: state.components || [], employees: window.__salaryActiveEmployees || [] });
window.hcmSalaryPeriodsSnapshot = () => ({ periods: (state.periods || []).map(period => ({ ...period, employeeCount: payrollTotals(period.period).count })) });
window.hcmOpenPayrollProcess = period => { payPeriod = period; processPayroll(); };
window.hcmSalaryCalcSnapshot = () => ({ period: payPeriod, periods: state.periods || [], items: (window.__payrollItemsByPeriod && window.__payrollItemsByPeriod[payPeriod]) || [] });
window.hcmSalaryAdjustmentsSnapshot = () => ({ adjustments: state.adjustments || [], employees: state.employees || [] });
window.hcmPayslipsSnapshot = () => ({ period: payPeriod, periods: state.periods || [], items: (window.__payrollItemsByPeriod && window.__payrollItemsByPeriod[payPeriod]) || [] });
window.hcmSalaryHistorySnapshot = () => {
  if (window.__payrollLive) {
    const rows = [];
    (state.periods || []).forEach(period => {
      ((window.__payrollItemsByPeriod || {})[period.period] || []).forEach(item => {
        rows.push({
          id: item.id,
          employee: item.employee?.name || 'Tanpa Nama',
          employeeCode: item.employee?.code || '',
          period: period.period,
          gross: Number(item.gross || 0),
          deduction: Number(item.deduction || 0),
          net: Number(item.net || 0),
          status: item.payment_status || 'Belum Dibayar'
        });
      });
    });
    return { rows };
  }
  const rows = [];
  (state.employees || []).forEach(employee => ['November 2026', 'Oktober 2026'].forEach(period => {
    const payroll = payrollFor(employee, period);
    rows.push({ id: `${employee.id}-${period}`, employee: employee.name, employeeCode: employee.id, period, gross: payroll.gross, deduction: payroll.deduction, net: payroll.net, status: payroll.status });
  }));
  return { rows };
};
window.hcmSalaryPaymentsSnapshot = () => {
  if (!window.__payrollLive) return { payments: (state.payments || []).map(payment => ({ ...payment, employee: '' })) };
  const payments = [];
  (state.periods || []).forEach(period => {
    ((window.__payrollItemsByPeriod || {})[period.period] || []).forEach(item => {
      if (item.payment_status !== 'Dibayar') return;
      payments.push({
        id: item.id,
        period: period.period,
        employee: item.employee?.name || item.employee?.code || 'Karyawan',
        employeeCode: item.employee?.code || '',
        date: item.payment?.paid_on || '',
        reference: item.payment?.reference || '',
        method: item.payment?.method || 'Pembayaran manual',
        amount: Number(item.net || 0),
        status: 'Selesai'
      });
    });
  });
  return { payments };
};
window.hcmSelectSalaryCalcPeriod = period => { if ((state.periods || []).some(item => item.period === period)) payPeriod = period; };
let paklarings = [];

async function syncRecords() {
  if (!canManageEmployees()) return;
  await syncEmployees();
  records = await window.api('/api/records');
}

const recBtn = (action, label) => `<button class="link" data-action="rec-${action}">${label}</button>`;
const addBtn = (action, label) => canManageEmployees() ? `<button class="btn primary" data-action="rec-${action}">${label}</button>` : '';
const who = r => `<b>${esc(r.employee.name)}</b><div class="muted">${esc(r.employee.code)}</div>`;
const day = v => v ? fmtDate(v.slice(0, 10)) : 'â€”';

function contractRemaining(endDate) {
  if (!endDate) return { label: 'Tanpa batas', tone: 'gray' };

  const parts = String(endDate).slice(0, 10).split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) {
    return { label: 'Tanggal tidak valid', tone: 'gray' };
  }

  const [year, month, date] = parts;
  const target = Date.UTC(year, month - 1, date);
  const now = new Date();
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const remaining = Math.round((target - today) / 86400000);

  if (remaining < 0) {
    return { label: 'Lewat ' + Math.abs(remaining) + ' hari', tone: 'red' };
  }
  if (remaining === 0) {
    return { label: 'Berakhir hari ini', tone: 'orange' };
  }
  if (remaining <= 90) {
    return { label: remaining + ' hari lagi', tone: 'orange' };
  }
  return { label: remaining + ' hari lagi', tone: 'green' };
}

LIST_BUILDERS['employee-documents'] = () => ({
  title: 'Dokumen Karyawan', sub: 'Dokumen karyawan dan status verifikasi.',
  cols: ['Karyawan', 'Dokumen', 'Nomor', 'Diunggah', 'Aksi'],
  rows: records.documents.map(d => [who(d), esc(d.type), esc(d.number || 'â€”'), day(d.created_at),
    `<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
      <a class="btn small" href="/api/documents/${d.id}/view" target="_blank" rel="noopener" title="Lihat dokumen">${icon('eye')}Lihat</a>
      <a class="btn small" href="/api/documents/${d.id}/download" title="Unduh dokumen">${icon('download')}Unduh</a>
      <button class="btn small" data-action="share-doc:${d.id}" title="Kirim dokumen lewat WhatsApp">${icon('phone')}Bagikan WA</button>
      <button class="btn small" data-action="rec-delete:${d.id}" title="Hapus dokumen">Hapus</button>
    </div>`]),
  actions: addBtn('document', 'Unggah Dokumen'),
  note: 'File PDF/JPG/PNG maksimal 2 MB, hanya untuk admin dan HRD.'
});
LIST_BUILDERS['employee-contracts'] = () => ({
  title: 'Kontrak Kerja', sub: 'Riwayat kontrak dan sisa masa berlaku setiap karyawan.',
  cols: ['Karyawan', 'Tipe', 'Mulai', 'Berakhir', 'Sisa Masa Kontrak'],
  rows: records.contracts.map(c => {
    const remaining = contractRemaining(c.end_date);
    return [
      who(c),
      badge(c.employment_type),
      day(c.start_date),
      day(c.end_date),
      badge(remaining.label, remaining.tone)
    ];
  }),
  actions: addBtn('contract', 'Tambah Kontrak')
});
LIST_BUILDERS['employee-history'] = () => ({
  title: 'Riwayat Kerja', sub: 'Penempatan, promosi, mutasi, dan kontrak.',
  cols: ['Karyawan', 'Tanggal', 'Jabatan', 'Departemen', 'Jenis', 'Catatan'],
  rows: records.histories.map(h => [who(h), day(h.date), esc(h.position_name), esc(h.department_name), badge(h.type, 'gray'), esc(h.note || 'â€”')]),
  actions: addBtn('history', 'Tambah Riwayat')
});
['onboarding', 'offboarding'].forEach(type => {
  LIST_BUILDERS['employee-' + type] = () => {
    const processes = records.processes.filter(p => p.type === type);
    const result = {
      title: type === 'onboarding' ? 'Penerimaan Karyawan' : 'Pengakhiran Kerja',
      sub: type === 'onboarding' ? 'Checklist karyawan baru (tambahkan dulu di Data Karyawan).' : 'Kelola proses pengakhiran kerja dan dokumen terkait.',
      cols: ['Karyawan', 'Posisi', 'Tanggal', 'Alasan', 'Checklist', 'Status', 'Aksi'],
      rows: processes.map(p => [who(p), esc(p.employee.position.title), day(p.date), esc(p.reason || 'â€”'),
        p.checklist.filter(c => c.done).length + '/' + p.checklist.length, badge(p.status),
        p.status === 'Selesai' ? 'â€”' : [recBtn('check:' + p.id, 'Checklist'), recBtn('date:' + p.id, 'Ubah Tanggal'), recBtn('cancel:' + p.id, 'Batalkan')].join(' Â· ')]),
      actions: addBtn(type, 'Mulai Proses')
    };

    if (type === 'offboarding') {
      const documentPanel = (docType, action) => {
        const docs = records.documents.filter(d => d.type === docType);
        const rows = docs.map(d => [
          `<b>${esc(d.employee.name)}</b>`,
          esc(d.number || 'â€”'),
          day(d.created_at),
          badge(d.status),
          `<a class="link" href="/api/documents/${d.id}/download">Unduh</a> ${recBtn('status:' + d.id, 'Status')} ${recBtn('delete:' + d.id, 'Hapus')}`
        ]);
        return panel(
          docType,
          'Dokumen ' + docType + ' karyawan.',
          table(['Karyawan', 'Nomor', 'Diunggah', 'Status', 'Aksi'], rows),
          addBtn(action, 'Unggah ' + docType)
        );
      };
      result.extraPanels = documentPanel('Offering Letter', 'document-offering')
        + (() => {
          const rows = paklarings.map(p => [
            `<b>${esc(p.employee?.name || '-')}</b><div class="muted">${esc(p.employee?.code || '')}</div>`,
            esc(p.number),
            day(p.issue_date),
            esc(p.masa_kerja),
            badge(p.status),
            `<a class="link" href="${esc(p.document_url)}" target="_blank" rel="noopener">Lihat Paklaring</a> `
              + (p.status === 'Draft' ? `<button class="link" data-action="paklaring-send:${p.id}">Kirim ke /karir</button> ` : '')
              + `<button class="link" data-action="paklaring-delete:${p.id}">Hapus</button>`
          ]);
          return panel('Paklaring', 'Surat keterangan kerja; kirim manual ke portal /karir karyawan.',
            table(['Karyawan', 'Nomor', 'Tanggal', 'Masa Kerja', 'Status', 'Aksi'], rows),
            addBtn('paklaring', 'Buat Paklaring'));
        })();
    }
    return result;
  };
});

function recordForm(title, body, url, method, makeBody) {
  let saving = false;
  formModal(title, `<div class="formgrid">${body}</div>`, 'Simpan', async form => {
    if (saving) return;
    saving = true;
    try {
      await window.api(url, { method, body: makeBody ? makeBody(form) : form });
      await syncRecords();
      done('Data tersimpan.');
    } catch (err) {
      toast(err.message);
    } finally {
      saving = false;
    }
  });
}

function recordAct(kind, id) {
  const field = (label, html) => `<label>${label}<br>${html}</label>`;
  const input = (name, type, extra) => `<input class="input" name="${name}" type="${type || 'text'}" ${extra || ''}>`;
  const options = list => list.map(v => [v, v]);
  const employee = field('Karyawan', selectHtml('employee_id', state.employees.filter(e => e._id).map(e => [e._id, e.id + ' - ' + e.name]), '', 'required'));

  if (kind === 'document' || kind === 'document-paklaring' || kind === 'document-offering') {
    const fixedType = kind === 'document-paklaring' ? 'Paklaring'
      : kind === 'document-offering' ? 'Offering Letter' : '';
    const DEFAULT_DOC_TYPES = ['KTP', 'KARTU KELUARGA', 'NPWP', 'BPJS KETENAGAKERJAAN', 'BPJS KESEHATAN'];
    const readCustomTypes = () => { try { return JSON.parse(localStorage.getItem('hcm_doc_types') || '[]'); } catch (e) { return []; } };
    const saveCustomTypes = list => { try { localStorage.setItem('hcm_doc_types', JSON.stringify(list)); } catch (e) { /* storage diblokir: abaikan */ } };
    const allDocTypes = () => [...DEFAULT_DOC_TYPES, ...readCustomTypes().filter(t => !DEFAULT_DOC_TYPES.includes(t))];
    const docTypeOptions = () => [...allDocTypes().map(t => [t, t]), ['__new', 'EDIT TAMBAH MENU BARU'], ['__del', 'HAPUS JENIS DOKUMEN']];
    let typedNewType = false;

    const typeField = fixedType
      ? `<input type="hidden" name="type" value="${fixedType}">${field('Jenis Dokumen', `<b>${fixedType}</b>`)}`
      : field('Jenis Dokumen', `<div id="docTypeWrap">${selectHtml('type', docTypeOptions(), '', 'required id="docTypeSelect"')}</div>`);

    const result = recordForm('Unggah Dokumen' + (fixedType ? ' ' + fixedType : ''),
      employee + typeField
        + field('File', input('file', 'file', 'required accept=".pdf,.jpg,.jpeg,.png"')),
      '/api/documents', 'POST', () => {
        const fd = new FormData($('#appForm'));
        const type = String(fd.get('type') || '').trim().toUpperCase();
        if (!type || type.startsWith('__')) throw new Error('Pilih jenis dokumen atau ketik jenis baru.');
        if (typedNewType && allDocTypes().includes(type)) throw new Error('Jenis dokumen "' + type + '" sudah ada di daftar.');
        fd.set('type', type);
        if (typedNewType && !DEFAULT_DOC_TYPES.includes(type)) saveCustomTypes([...readCustomTypes().filter(t => t !== type), type]);
        return fd;
      });

    const attachTypeSelect = () => {
      const typeSelect = $('#docTypeSelect');
      if (!typeSelect) return;
      typeSelect.addEventListener('change', () => {
        const wrap = $('#docTypeWrap');
        if (!wrap) return;
        if (typeSelect.value === '__new') {
          typedNewType = true;
          wrap.innerHTML = input('type', 'text', 'id="docTypeInput" placeholder="Ketik jenis dokumen baru" required');
          const typeInput = $('#docTypeInput');
          if (typeInput) typeInput.focus();
        } else if (typeSelect.value === '__del') {
          const customs = readCustomTypes();
          if (!customs.length) { toast('Belum ada jenis dokumen kustom yang bisa dihapus.'); typeSelect.value = DEFAULT_DOC_TYPES[0]; return; }
          wrap.innerHTML = `<div style="display:flex;gap:8px"><select class="select" id="docTypeDel">${customs.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join('')}</select><button type="button" class="btn small" id="docTypeDelBtn">Hapus</button></div>`;
          $('#docTypeDelBtn').addEventListener('click', () => {
            const v = $('#docTypeDel').value;
            if (!confirm('Hapus jenis dokumen "' + v + '" dari daftar?')) return;
            saveCustomTypes(readCustomTypes().filter(t => t !== v));
            toast('Jenis dokumen "' + v + '" dihapus.');
            wrap.innerHTML = selectHtml('type', docTypeOptions(), '', 'required id="docTypeSelect"');
            attachTypeSelect();
          });
        }
      });
    };
    attachTypeSelect();
    return result;
  }
  if (kind === 'status') {
    return recordForm('Status Dokumen', field('Status', selectHtml('status', options(['Menunggu', 'Terverifikasi', 'Perlu Perbarui']))), '/api/documents/' + id, 'PUT');
  }
  if (kind === 'delete') {
    return recordForm('Hapus Dokumen', '<p>File akan dihapus permanen. Lanjutkan?</p>', '/api/documents/' + id, 'DELETE', () => undefined);
  }
  if (kind === 'contract') {
    return recordForm('Tambah Kontrak', employee + field('Nomor Kontrak', input('number', 'text', 'required'))
      + field('Tipe', selectHtml('employment_type', options(['Kontrak', 'Magang', 'Tetap'])))
      + field('Mulai', input('start_date', 'date', 'required')) + field('Berakhir (kosongkan jika Tetap)', input('end_date', 'date')),
    '/api/contracts', 'POST');
  }
  if (kind === 'history') {
    return recordForm('Tambah Riwayat', employee + field('Tanggal', input('date', 'date', 'required'))
      + field('Jenis', selectHtml('type', options(['Penempatan', 'Promosi', 'Rotasi', 'Mutasi'])))
      + field('Catatan (bebas)', `<textarea class="input" name="note" rows="2" maxlength="500" placeholder="Isi catatan apa saja"></textarea>`),
    '/api/histories', 'POST');
  }
  if (kind === 'paklaring') {
    const today = new Date().toLocaleDateString('en-CA');
    return recordForm('Buat Paklaring', employee
      + field('Tanggal Surat', input('issue_date', 'date', 'value="' + today + '"'))
      + field('Tanggal Akhir Kerja', input('end_date', 'date', 'value="' + today + '"'))
      + field('Masa Kerja (kosongkan = otomatis dari tanggal bergabung s.d. tanggal akhir)', input('masa_kerja', 'text', 'placeholder="contoh: 1 September 2026 s.d. 1 Desember 2026"')),
    '/api/paklarings', 'POST');
  }
  if (kind === 'onboarding' || kind === 'offboarding') {
    const exit = kind === 'offboarding';
    return recordForm('Mulai Proses', employee + field(exit ? 'Tanggal Keluar' : 'Tanggal Masuk', input('date', 'date', 'required'))
      + (exit ? field('Alasan', input('reason', 'text', 'required')) : ''),
    '/api/processes', 'POST', form => ({ ...form, type: kind }));
  }
  if (kind === 'date') {
    return recordForm('Ubah Tanggal', field('Tanggal', input('date', 'date', 'required')), '/api/processes/' + id + '/date', 'PUT');
  }
  if (kind === 'cancel') {
    return recordForm('Batalkan Proses', '<p>Proses dan checklist-nya akan dihapus. Tekan Simpan untuk membatalkan.</p>', '/api/processes/' + id, 'DELETE', () => undefined);
  }
  if (kind === 'check') {
    const p = records.processes.find(x => String(x.id) === id);
    return recordForm('Checklist: ' + esc(p.employee.name), p.checklist.map((c, i) =>
      `<label><input type="checkbox" name="c${i}" ${c.done ? 'checked' : ''}> ${esc(c.item)}</label>`).join(''),
    '/api/processes/' + id, 'PUT', form => ({ done: Object.keys(form).map(k => Number(k.slice(1))) }));
  }
}

/* ------------------------------------------------------------- absensi (API) */
let att = { attendances: [], corrections: [], shifts: [], locations: [], location_requests: [], daily_payroll_inputs: [], today: '', month: '', me: null };

window.hcmAttendanceSnapshot = () => att;
window.hcmOfferingSnapshot = () => ({ letters: state.offeringLetters || [] });
window.hcmContractsSnapshot = () => ({ employees: state.employees || [] });
window.hcmAttendanceAction = (action, id, value, reason) => {
  if (action === 'annual-report') return openAnnualAttendanceReport();
  if (action === 'correction-decision') {
    return (async () => {
      try {
        const correction = att.corrections.find(row => String(row.id) === String(id));
        const isLate = correction?.type === 'Terlambat';
        await window.api('/api/corrections/' + id, { method: 'PUT', body: { status: value, reason } });
        await syncAttendance();
        render();
        toast(isLate
          ? (value === 'Selesai' || value === 'Toleransi' || value === 'Disetujui' ? 'Status telat dihapus. Status review: Selesai.' : 'Status telat dipertahankan.')
          : (value === 'Disetujui' ? 'Koreksi disetujui.' : 'Koreksi ditolak.'));
      } catch (err) { toast(err.message); }
    })();
  }
  return attAct(action, id);
};

async function syncAttendance(month) {
  att = await window.api('/api/attendance' + (month || att.month ? '?month=' + (month || att.month) : ''));
}

window.hcmAttendanceReload = async () => {
  await syncAttendance();
  render();
};

const attBtn = (action, label, cls) => `<button class="${cls || 'link'}" data-action="att-${action}">${label}</button>`;
const attMe = () => att.me;
const attAdd = (action, label) => canManageEmployees() ? attBtn(action, label, 'btn primary') : '';
const attRow = a => [who(a), day(a.date), esc(a.shift?.name || '—'), a.clock_in || '—', a.clock_out || '—', a.late_minutes ? a.late_minutes + ' mnt' : '—', esc(a.location_name || 'Koreksi'), canManageEmployees() ? attBtn('attendance-delete:' + a.id, 'Hapus') : '—'];
const attCols = ['Karyawan', 'Tanggal', 'Shift', 'Masuk', 'Pulang', 'Terlambat', 'Lokasi', 'Aksi'];

attendanceToday = function () {
  return header('Absensi Hari Ini', 'Absen memakai lokasi perangkat dan harus di dalam radius lokasi kerja.',
    att.me ? attBtn('clock', 'Absen Masuk / Pulang', 'btn primary') : '')
    + panel('Kehadiran ' + day(att.today), 'Data dari server (WIB).', table(attCols, att.attendances.filter(a => a.date.slice(0, 10) === att.today).map(attRow)));
};
LIST_BUILDERS['attendance-schedule'] = () => ({
  title: 'Jadwal & Shift', sub: 'Shift kerja. Karyawan tanpa pilihan memakai shift pertama.',
  cols: ['Shift', 'Masuk', 'Pulang', 'Toleransi', 'Aksi'],
  rows: att.shifts.map(s => [esc(s.name), s.start_time.slice(0, 5), s.end_time.slice(0, 5), s.tolerance + ' mnt', canManageEmployees() ? attBtn('shift:' + s.id, 'Ubah') : 'â€”']),
  actions: attAdd('assign', 'Atur Shift Karyawan') + attAdd('shift', 'Tambah Shift')
});
LIST_BUILDERS['attendance-location'] = () => ({
  title: 'Lokasi Kerja', sub: 'Lokasi master dan pengajuan titik lokasi dari karyawan.',
  cols: ['Lokasi / Pengaju', 'Koordinat', 'Radius', 'Kategori Payroll', 'Status', 'Aksi'],
  rows: [
    ...att.locations.map(l => [
      esc(l.name), l.latitude + ', ' + l.longitude, l.radius + ' m',
      esc(l.payroll_location || 'WS'), badge(l.status),
      canManageEmployees() ? attBtn('location:' + l.id, 'Ubah') + ' · ' + attBtn('location-delete:' + l.id, 'Hapus') : '—'
    ]),
    ...att.location_requests.map(r => [
      esc(r.name) + '<br><small>' + esc(r.employee?.name || 'Karyawan') + '</small>',
      r.latitude + ', ' + r.longitude + (r.accuracy ? '<br><small>Akurasi ±' + Math.round(r.accuracy) + ' m</small>' : ''),
      '—',
      '—',
      badge(r.status),
      attBtn('location-view:' + r.id, 'Lihat Peta')
        + (r.status === 'Menunggu' && canManageEmployees()
          ? ' · ' + attBtn('location-approve:' + r.id, 'Setujui') + ' · ' + attBtn('location-reject:' + r.id, 'Tolak')
          : '')
    ])
  ],
  actions: attAdd('location', 'Tambah Lokasi') + (att.me ? attBtn('location-request', 'Ajukan Titik Lokasi', 'btn') : '')
});
LIST_BUILDERS['attendance-correction'] = () => ({
  title: 'Koreksi Absensi', sub: 'Keterlambatan ditinjau admin/HRD; koreksi dan dinas diputuskan atasan langsung atau HRD.',
  cols: ['Karyawan', 'Jenis', 'Tanggal', 'Masuk', 'Pulang', 'Alasan', 'Status', 'Aksi'],
  rows: att.corrections.map(c => {
    let act = c.status === 'Menunggu' && (canManageEmployees() || (c.employee_id !== att.me && c.employee.manager_id === att.me))
      ? attBtn('approve:' + c.id, c.type === 'Terlambat' ? 'Hapus Status Telat' : 'Setujui') + ' · ' + attBtn('reject:' + c.id, c.type === 'Terlambat' ? 'Pertahankan Status Telat' : 'Tolak') : '—';
    if (canManageEmployees() && c.type !== 'Terlambat') act = (act !== '—' ? act + ' · ' : '') + attBtn('correction-delete:' + c.id, 'Hapus Koreksi');
    return [who(c), esc(c.type || 'Koreksi'),
      c.end_date && c.end_date !== c.date ? day(c.date) + ' – ' + day(c.end_date) : day(c.date),
      c.clock_in || '—', c.clock_out || '—', c.reason ? esc(c.reason) : '<span class="muted">Belum ada keterangan</span>', badge(c.type === 'Terlambat' ? (c.status === 'Selesai' || c.status === 'Toleransi' || c.status === 'Disetujui' ? 'Selesai' : c.status === 'Terlambat' || c.status === 'Ditolak' ? 'Tetap Terlambat' : 'Menunggu Review') : c.status), act];
  }),
  actions: att.me ? attBtn('correction', 'Ajukan Koreksi / Dinas', 'btn primary') : ''
});
LIST_BUILDERS['attendance-recap'] = () => {
  const sum = {};
  att.attendances.forEach(a => {
    const s = sum[a.employee_id] || (sum[a.employee_id] = {
      a, days: 0, ws: 0, lk: 0, late: 0, minutes: 0, open: 0, spr: 0, lp: 0
    });
    s.days++;
    if (a.payroll_location === 'WS') s.ws++;
    if (a.payroll_location === 'LK') s.lk++;
    if (a.payroll_location === 'LP') s.lp++;
    s.minutes += Number(a.late_minutes || 0);
    if (a.late_minutes) s.late++;
    if (!a.clock_out) s.open++;
  });

  (att.daily_payroll_inputs || []).forEach(item => {
    const s = sum[item.employee_id] || (sum[item.employee_id] = {
      a: { employee: item.employee }, days: 0, ws: 0, lk: 0,
      late: 0, minutes: 0, open: 0, spr: 0, lp: 0
    });
    s.spr += Number(item.spr || 0);
  });

  return {
    title: 'Rekap Absensi', sub: 'Periode ' + esc(att.month),
    cols: ['Karyawan', 'Hadir', 'Hari WS', 'Hari LK', 'Hari LP', 'Kali Terlambat', 'Total Menit', 'Belum Absen Pulang', 'SPR'],
    rows: Object.values(sum).map(s => [
      who(s.a), s.days, s.ws, s.lk, s.lp, s.late, s.minutes, s.open,
      s.spr.toFixed(0)
    ]),
    actions: attAdd('payroll-input', 'Input SPR') +
      ' ' + attBtn('month', 'Pilih Bulan', 'btn') +
      ' ' + attBtn('annual-report', 'Laporan Tahunan', 'btn primary')
  };
};


let annualAttendanceData = null;

async function openAnnualAttendanceReport(year) {
  const selectedYear = year || new Date().getFullYear();
  modal('Laporan Absensi Tahunan',
    '<div class="form-grid">' +
    '<label>Tahun<br><input class="input" id="annualYear" type="number" min="2000" max="2100" value="' + selectedYear + '"></label>' +
    '<label>Karyawan<br><select class="input" id="annualEmployee"><option value="">Memuat data...</option></select></label>' +
    '</div><div id="annualReportContent" style="margin-top:18px">Memuat laporan tahunan...</div>',
    '<button class="btn primary" data-action="att-annual-load">Tampilkan</button>'
  );

  try {
    const data = await window.api('/api/attendance/annual?year=' + encodeURIComponent(selectedYear));
    annualAttendanceData = data;

    const select = document.getElementById('annualEmployee');
    if (!select) return;

    if (!data.employees || !data.employees.length) {
      select.innerHTML = '<option value="">Tidak ada data karyawan</option>';
      document.getElementById('annualReportContent').innerHTML =
        '<p>Tidak ada data karyawan yang dapat ditampilkan.</p>';
      return;
    }

    select.innerHTML = data.employees.map(e =>
      '<option value="' + e.id + '">' + esc(e.code || '') + ' - ' + esc(e.name) + '</option>'
    ).join('');

    renderAnnualEmployee(select.value);
  } catch (err) {
    const content = document.getElementById('annualReportContent');
    if (content) content.innerHTML = '<p>Gagal memuat laporan: ' + esc(err.message) + '</p>';
    toast(err.message);
  }
}

function renderAnnualEmployee(employeeId) {
  if (!annualAttendanceData) return;

  const employee = annualAttendanceData.employees.find(e => String(e.id) === String(employeeId));
  const content = document.getElementById('annualReportContent');
  if (!content) return;
  if (!employee) {
    content.innerHTML = '<p>Data karyawan tidak ditemukan.</p>';
    return;
  }

  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
    'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

  const chart = employee.months.map((m, i) => {
    const pct = Math.max(0, Math.min(100, Number(m.percentage || 0)));
    return '<div style="flex:1;min-width:0;text-align:center">' +
      '<div style="height:150px;display:flex;align-items:flex-end;justify-content:center;border-bottom:1px solid var(--border,#ddd)">' +
      '<div title="' + pct + '%" style="width:65%;height:' + Math.max(2, pct) +
      '%;background:var(--primary,#2563eb);border-radius:4px 4px 0 0"></div></div>' +
      '<div style="font-size:11px;margin-top:6px">' + monthNames[i] + '</div>' +
      '<div style="font-size:10px;color:var(--muted,#777)">' + pct + '%</div></div>';
  }).join('');

  const rows = employee.months.map((m, i) =>
    '<tr><td>' + monthNames[i] + '</td><td>' + m.expected +
    '</td><td>' + m.present + '</td><td>' + m.percentage +
    '%</td><td>' + m.late + '</td><td>' + m.late_minutes + ' menit</td></tr>'
  ).join('');

  content.innerHTML =
    '<div class="stats-grid" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px;margin-bottom:18px">' +
    '<div class="panel"><small>Persentase Kehadiran</small><h2>' + employee.percentage + '%</h2></div>' +
    '<div class="panel"><small>Total Hadir</small><h2>' + employee.total_present + '</h2></div>' +
    '<div class="panel"><small>Hari Kerja Dihitung</small><h2>' + employee.total_expected + '</h2></div>' +
    '<div class="panel"><small>Keterlambatan</small><h2>' + employee.late + ' kali</h2></div>' +
    '</div>' +
    '<div class="panel" style="margin-bottom:18px"><h3>Grafik Kehadiran ' + annualAttendanceData.year + '</h3>' +
    '<div style="display:flex;gap:8px;align-items:flex-end;margin-top:15px">' + chart + '</div></div>' +
    '<div class="panel"><h3>Rincian Bulanan</h3><div style="overflow-x:auto"><table class="data-table">' +
    '<thead><tr><th>Bulan</th><th>Hari Kerja</th><th>Hadir</th><th>Persentase</th><th>Terlambat</th><th>Menit Terlambat</th></tr></thead>' +
    '<tbody>' + rows + '</tbody>' +
    '<tfoot><tr><th>Total</th><th>' + employee.total_expected + '</th><th>' +
    employee.total_present + '</th><th>' + employee.percentage +
    '%</th><th>' + employee.late + '</th><th>' + employee.late_minutes +
    ' menit</th></tr></tfoot></table></div></div>' +
    '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px">' +
    '<button class="btn" data-action="att-annual-csv">Export CSV</button>' +
    '<button class="btn" data-action="att-annual-pdf">Cetak / Simpan PDF</button></div>' +
    '<p style="font-size:11px;color:var(--muted,#777);margin-top:10px">Hari kerja dihitung Seninâ€“Jumat, tidak termasuk hari libur aktif dan cuti disetujui. Data tahun berjalan dihitung sampai tanggal ' +
    esc(annualAttendanceData.as_of) + '.</p>';
}

function exportAnnualAttendanceCSV() {
  if (!annualAttendanceData) return toast('Data laporan belum tersedia.');

  const employee = annualAttendanceData.employees.find(e =>
    String(e.id) === String(document.getElementById('annualEmployee')?.value)
  );
  if (!employee) return toast('Pilih karyawan terlebih dahulu.');

  const months = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

  const rows = [
    ['Laporan Absensi Tahunan', annualAttendanceData.year],
    ['Karyawan', employee.name],
    ['Kode', employee.code || ''],
    [],
    ['Bulan', 'Hari Kerja', 'Hadir', 'Persentase', 'Terlambat', 'Menit Terlambat']
  ];

  employee.months.forEach((m, i) => rows.push([
    months[i], m.expected, m.present, m.percentage + '%', m.late, m.late_minutes
  ]));

  rows.push(['TOTAL', employee.total_expected, employee.total_present,
    employee.percentage + '%', employee.late, employee.late_minutes]);

  const csv = '\uFEFF' + rows.map(row =>
    row.map(value => '"' + String(value ?? '').replace(/"/g, '""') + '"').join(';')
  ).join('\r\n');

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'laporan-absensi-' + String(employee.name).replace(/[^a-z0-9]+/gi, '-') +
    '-' + annualAttendanceData.year + '.csv';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  toast('CSV laporan tahunan berhasil dibuat.');
}

function printAnnualAttendancePDF() {
  if (!annualAttendanceData) return toast('Data laporan belum tersedia.');

  const employee = annualAttendanceData.employees.find(e =>
    String(e.id) === String(document.getElementById('annualEmployee')?.value)
  );
  if (!employee) return toast('Pilih karyawan terlebih dahulu.');

  const months = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

  const rows = employee.months.map((m, i) =>
    '<tr><td>' + months[i] + '</td><td>' + m.expected +
    '</td><td>' + m.present + '</td><td>' + m.percentage +
    '%</td><td>' + m.late + '</td><td>' + m.late_minutes + ' menit</td></tr>'
  ).join('');

  const bars = employee.months.map((m, i) =>
    '<div class="bar"><div class="bararea"><div class="fill" style="height:' +
    Math.max(2, Math.min(100, Number(m.percentage || 0))) +
    '%"></div></div><small>' + months[i].slice(0, 3) +
    '</small><small>' + m.percentage + '%</small></div>'
  ).join('');

  const w = window.open('', '_blank');
  if (!w) return toast('Popup diblokir browser. Izinkan popup untuk mencetak PDF.');

  w.document.write('<!doctype html><html><head><meta charset="utf-8"><title>Laporan Absensi</title>' +
    '<style>body{font:13px Arial,sans-serif;color:#222;padding:25px}h1{font-size:21px} .summary{display:flex;gap:25px;margin:20px 0}.summary div{border:1px solid #ddd;padding:12px;flex:1}.chart{display:flex;gap:8px;align-items:flex-end;height:190px;margin:20px 0}.bar{flex:1;text-align:center}.bararea{height:145px;border-bottom:1px solid #aaa;display:flex;align-items:flex-end;justify-content:center}.fill{width:65%;background:#3976c6}.bar small{display:block;font-size:9px;margin-top:4px}table{width:100%;border-collapse:collapse;margin-top:15px}th,td{border:1px solid #bbb;padding:7px;text-align:center}th{background:#eee}.note{font-size:10px;color:#555;margin-top:18px}@media print{body{padding:0}}</style></head><body>' +
    '<h1>Laporan Absensi Tahunan ' + annualAttendanceData.year + '</h1>' +
    '<p><b>Karyawan:</b> ' + esc(employee.name) + ' &nbsp; <b>Kode:</b> ' + esc(employee.code || '-') + '</p>' +
    '<div class="summary"><div>Persentase Kehadiran<h2>' + employee.percentage + '%</h2></div>' +
    '<div>Total Hadir<h2>' + employee.total_present + '</h2></div>' +
    '<div>Hari Kerja<h2>' + employee.total_expected + '</h2></div>' +
    '<div>Terlambat<h2>' + employee.late + ' kali</h2></div></div>' +
    '<h3>Grafik Kehadiran Bulanan</h3><div class="chart">' + bars + '</div>' +
    '<h3>Rincian Bulanan</h3><table><thead><tr><th>Bulan</th><th>Hari Kerja</th><th>Hadir</th><th>Persentase</th><th>Terlambat</th><th>Menit Terlambat</th></tr></thead><tbody>' +
    rows + '</tbody><tfoot><tr><th>Total</th><th>' + employee.total_expected +
    '</th><th>' + employee.total_present + '</th><th>' + employee.percentage +
    '%</th><th>' + employee.late + '</th><th>' + employee.late_minutes +
    ' menit</th></tr></tfoot></table>' +
    '<p class="note">Hari kerja Seninâ€“Jumat, tidak termasuk hari libur aktif dan cuti disetujui. Data dihitung sampai ' +
    esc(annualAttendanceData.as_of) + '.</p><script>window.onload=function(){window.print()}<\/script></body></html>');
  w.document.close();
}

document.addEventListener('change', e => {
  if (e.target && e.target.id === 'annualEmployee') {
    renderAnnualEmployee(e.target.value);
  }
});

function attForm(title, body, url, method, extra) {
  let saving = false;
  formModal(title, `<div class="formgrid">${body}</div>`, 'Simpan', async form => {
    if (saving) return;
    saving = true;
    try {
      await window.api(url, { method, body: { ...form, ...extra } });
      await syncAttendance();
      done('Data tersimpan.');
    } catch (err) {
      toast(err.message);
    } finally {
      saving = false;
    }
  });
}

function getPosition(ok) {
  if (!window.isSecureContext || !navigator.geolocation) return toast('GPS butuh HTTPS atau http://localhost.');
  navigator.geolocation.getCurrentPosition(p => ok(p.coords), () => toast('Lokasi tidak bisa dibaca. Izinkan akses lokasi.'), { enableHighAccuracy: true, timeout: 15000 });
}

let leafletPromise = null;
function loadLeaflet() {
  if (window.L) return Promise.resolve(window.L);
  if (!leafletPromise) {
    leafletPromise = new Promise((resolve, reject) => {
      const css = document.createElement('link');
      css.rel = 'stylesheet';
      css.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
      document.head.appendChild(css);
      const js = document.createElement('script');
      js.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
      js.onload = () => resolve(window.L);
      js.onerror = () => { leafletPromise = null; reject(new Error('Peta gagal dimuat.')); };
      document.head.appendChild(js);
    });
  }
  return leafletPromise;
}

// Peta serlok: state {latitude, longitude, accuracy} dimutasi saat marker digeser/diklik.
// Marker bisa digeser dan peta bisa diklik; posisi awal diambil dari GPS asli perangkat.
async function initSerlokMap(state, { draggable = true, gpsOnly = false } = {}) {
  const el = $('#serlokMap');
  const readout = $('#serlokReadout');
  const setInput = (name, value) => {
    const inputEl = document.querySelector(`#appForm [name="${name}"]`);
    if (inputEl) inputEl.value = value ?? '';
  };
  const paint = () => {
    if (readout) {
      readout.textContent = state.latitude != null
        ? Number(state.latitude).toFixed(7) + ', ' + Number(state.longitude).toFixed(7)
          + (state.accuracy ? ' · akurasi ±' + Math.round(state.accuracy) + ' m' : '')
        : (gpsOnly ? 'Menunggu koordinat GPS perangkat...' : 'Titik belum dipilih. Klik peta atau geser marker.');
    }
  };
  paint();

  // GPS asli perangkat diambil sejak awal agar koordinat tetap terisi
  // walau pustaka peta gagal dimuat (mis. tanpa internet).
  const gps = (draggable || gpsOnly) && window.isSecureContext && navigator.geolocation
    ? new Promise(resolve => {
        navigator.geolocation.getCurrentPosition(
          p => resolve({ lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy }),
          () => resolve(null),
          { enableHighAccuracy: true, timeout: 15000 }
        );
      })
    : Promise.resolve(null);

  if (gpsOnly) {
    const pos = await gps;
    if (!pos || !el || !document.body.contains(el)) {
      if (readout && el && document.body.contains(el)) readout.textContent = 'GPS gagal mendapatkan lokasi. Absensi tidak dapat dikirim tanpa koordinat GPS.';
      return;
    }
    state.accuracy = pos.accuracy;
    state.latitude = pos.lat;
    state.longitude = pos.lng;
    setInput('latitude', Number(pos.lat).toFixed(7));
    setInput('longitude', Number(pos.lng).toFixed(7));
    setInput('accuracy', pos.accuracy ? Math.round(pos.accuracy) : '');
    paint();
  }

  let L;
  try { L = await loadLeaflet(); } catch {
    const pos = await gps;
    if (pos && document.body.contains(el)) {
      state.accuracy = pos.accuracy;
      state.latitude = pos.lat;
      state.longitude = pos.lng;
      setInput('latitude', Number(pos.lat).toFixed(7));
      setInput('longitude', Number(pos.lng).toFixed(7));
      setInput('accuracy', pos.accuracy ? Math.round(pos.accuracy) : '');
      paint();
    }
    return;
  }
  if (!el || !document.body.contains(el)) return;

  const start = state.latitude != null
    ? [state.latitude, state.longitude]
    : [-7.2575, 112.7521]; // Surabaya; segera diluruskan ke GPS perangkat
  const map = L.map(el).setView(start, 16);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '© OpenStreetMap contributors',
  }).addTo(map);
  const marker = L.marker(start, { draggable }).addTo(map);
  const move = ll => {
    state.latitude = ll.lat;
    state.longitude = ll.lng;
    setInput('latitude', Number(ll.lat).toFixed(7));
    setInput('longitude', Number(ll.lng).toFixed(7));
    setInput('accuracy', state.accuracy ? Math.round(state.accuracy) : '');
    paint();
  };
  marker.on('dragend', () => move(marker.getLatLng()));
  setTimeout(() => map.invalidateSize(), 60);

  if (!draggable) { move({ lat: start[0], lng: start[1] }); return; }

  map.on('click', e => { marker.setLatLng(e.latlng); move(e.latlng); });
  gps.then(pos => {
    if (!pos || !document.body.contains(el)) return;
    state.accuracy = pos.accuracy;
    marker.setLatLng(pos);
    map.setView(pos, 17);
    move(pos);
  });
}

const serlokFields = () =>
  '<input type="hidden" name="latitude">' +
  '<input type="hidden" name="longitude">' +
  '<input type="hidden" name="accuracy">' +
  '<div class="serlok-wrap"><div id="serlokMap" class="serlok-map"></div>' +
  '<div class="muted" id="serlokReadout">Memuat peta...</div></div>';

function attAct(kind, id) {
  const input = (label, name, type, value, required = true) => `<label>${label}<br><input class="input" name="${name}" type="${type}" value="${esc(value ?? '')}" ${required ? 'required' : ''} ${type === 'date' && (kind === 'payroll-input' || kind === 'payroll-range') ? 'max="' + (att.today || new Date().toISOString().slice(0, 10)) + '"' : ''} ${type === 'number' ? 'step="any"' : ''}></label>`;
  if (kind === 'clock') {
    const employeeClock = state.employees.find(e => String(e._id) === String(att.me));
    const assignedShift = att.shifts.find(s => String(s.id) === String(att.me_shift_id || employeeClock?.shift_id || ''));
    const toMins = t => { const [h, m] = String(t || '').split(':').map(Number); return (h || 0) * 60 + (m || 0); };
    const jakartaHM = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date()).replace(/^24:/, '00:');
    const currentMinutes = toMins(jakartaHM);
    const activeShifts = att.shifts.filter(s => s.status === 'Aktif');
    const matchingShifts = activeShifts.filter(s => {
      const start = toMins(s.start_time);
      const end = toMins(s.end_time);
      const startWindow = (start - (Number(s.tolerance) || 0) + 1440) % 1440;
      return end < start ? currentMinutes >= startWindow || currentMinutes < end : currentMinutes >= Math.max(0, start - (Number(s.tolerance) || 0)) && currentMinutes < end;
    });
    const shiftClockIn = (assignedShift && matchingShifts.find(s => String(s.id) === String(assignedShift.id)))
      || matchingShifts[0] || assignedShift || activeShifts[0];
    const activeLocations = att.locations.filter(l => l.status === 'Aktif').map(l => [String(l.id), l.name]);
    const openAttendance = att.attendances.filter(a => String(a.employee_id) === String(att.me) && !a.clock_out && String(a.date).slice(0, 10) >= String(att.today).slice(0, 10)).sort((a, b) => String(b.date).localeCompare(String(a.date)))[0];
    // Clock-out tetap memerlukan GPS dan validasi radius lokasi kerja.
    if (openAttendance) {
      if (!activeLocations.length) return toast('Tidak ada lokasi kerja aktif untuk validasi GPS. Hubungi HRD.');
      const myShift = att.shifts.find(s => String(s.id) === String(openAttendance.shift_id || '')) || assignedShift;
      const pulangInfo = myShift ? ' Jam pulang shift: <b>' + esc(String(myShift.end_time).slice(0, 5)) + '</b>.' : '';
      const serlokOut = { intent: 'out' };
      formModal('Absen Pulang',
        '<p>Absen masuk tercatat pukul <b>' + esc(openAttendance.clock_in || '-') + '</b>.' + pulangInfo + '</p>' +
        '<label>Lokasi Kerja<br>' + selectHtml('location_id', activeLocations) + '</label>' + serlokFields() +
        '<p class="muted">Absen pulang hanya dapat dilakukan setelah jam pulang shift. Sebelum jam pulang, absen pulang akan ditolak.</p>',
        'Absen Pulang', async () => {
          try {
            const form = document.getElementById('appForm');
            const formData = Object.fromEntries(new FormData(form).entries());
            const res = await window.api('/api/attendance/clock', { method: 'POST', body: { ...formData, ...serlokOut } });
            await syncAttendance(att.today.slice(0, 7));
            done(res.message);
          } catch (err) { toast(err.message); }
        });
      initSerlokMap(serlokOut, { draggable: false, gpsOnly: true });
      return;
    }

    if (!activeLocations.length) {
      return toast('Belum ada lokasi kerja aktif. Hubungi HRD.');
    }

    const completedShiftIds = new Set(att.attendances
      .filter(a => String(a.employee_id) === String(att.me) && String(a.date).slice(0, 10) === String(att.today).slice(0, 10) && a.clock_out)
      .map(a => String(a.shift_id || assignedShift?.id || '')));
    const availableShifts = activeShifts.filter(s => {
      const start = toMins(s.start_time);
      const end = toMins(s.end_time);
      const shiftHasNotEnded = end < start || currentMinutes < end;
      return shiftHasNotEnded && !completedShiftIds.has(String(s.id));
    });
    if (!availableShifts.length) return toast('Semua shift Anda hari ini sudah tercatat selesai.');
    const defaultShift = availableShifts.find(s => String(s.id) === String(shiftClockIn?.id)) || availableShifts[0];
    const serlok = { intent: 'in' };
    attForm(
      'Absen Masuk — Serlok Lokasi',
      '<label>Lokasi Kerja<br>' + selectHtml('location_id', activeLocations) + '</label>' +
      '<label>Shift Kerja<br>' + selectHtml('shift_id', availableShifts.map(s => [String(s.id), s.name + ' (' + String(s.start_time).slice(0, 5) + '-' + String(s.end_time).slice(0, 5) + ')']), defaultShift?.id) + '</label>' +
      serlokFields() +
      '<p class="muted serlok-wrap">Marker mengikuti GPS perangkat. Geser marker bila perlu; absen hanya diterima di dalam radius lokasi terpilih.</p>',
      '/api/attendance/clock',
      'POST',
      serlok
    );
    initSerlokMap(serlok, { draggable: false, gpsOnly: true });
    return;
  }
  if (kind === 'shift') {
    const s = att.shifts.find(x => String(x.id) === id) || {};
    return attForm('Shift', input('Nama', 'name', 'text', s.name) + input('Jam Masuk', 'start_time', 'time', s.start_time?.slice(0, 5))
      + input('Jam Pulang', 'end_time', 'time', s.end_time?.slice(0, 5)) + input('Toleransi (menit)', 'tolerance', 'number', s.tolerance ?? 15),
    '/api/shifts' + (id ? '/' + id : ''), id ? 'PUT' : 'POST');
  }
  if (kind === 'assign') {
    return attForm('Atur Shift', '<label>Karyawan<br>' + selectHtml('employee_id', state.employees.map(e => [e._id, e.id + ' - ' + e.name])) + '</label><label>Shift<br>'
      + selectHtml('shift_id', att.shifts.map(s => [s.id, s.name])) + '</label>', '/api/shift-assign', 'POST');
  }
  if (kind === 'location-request') {
    const serlok = {};
    attForm('Ajukan Titik Lokasi Kerja',
      input('Nama Lokasi', 'name', 'text') +
      input('Alasan / Keterangan', 'reason', 'text', '', false) +
      serlokFields() +
      '<p class="muted serlok-wrap">Geser marker ke titik lokasi kerja Anda. Koordinat diambil dari GPS perangkat, tanpa mengetik manual.</p>',
      '/api/location-requests', 'POST', serlok);
    initSerlokMap(serlok);
    return;
  }
  if (kind === 'location-view') {
    const r = att.location_requests.find(x => String(x.id) === id);
    if (!r) return;
    const state = { latitude: Number(r.latitude), longitude: Number(r.longitude), accuracy: r.accuracy };
    modal('Titik Lokasi — ' + r.name,
      `<p class="muted">${esc(r.employee?.name || 'Karyawan')} · ${esc(r.status)}${r.accuracy ? ' · akurasi ±' + Math.round(r.accuracy) + ' m' : ''}</p>` +
      '<div id="serlokMap" class="serlok-map"></div>' +
      '<p class="muted" id="serlokReadout"></p>');
    initSerlokMap(state, { draggable: false });
    return;
  }
  if (kind === 'location-approve' || kind === 'location-reject') {
    const status = kind === 'location-approve' ? 'Disetujui' : 'Ditolak';
    const body = status === 'Disetujui'
      ? '<p>Tentukan kategori lokasi absensi dan radiusnya:</p><label>Kategori Lokasi<br>' +
        selectHtml('payroll_location', [['WS', 'WS'], ['LK', 'LK'], ['LP', 'LP']], 'WS') +
        '</label>' + input('Radius (meter)', 'radius', 'number', 100)
      : '<p>Apakah pengajuan titik lokasi ini akan ditolak?</p>';
    return attForm('Keputusan Pengajuan Lokasi', body,
      '/api/location-requests/' + id, 'PUT', { status });
  }
  if (kind === 'attendance-delete') {
    const a = att.attendances.find(x => String(x.id) === id) || {};
    return attForm('Hapus Absensi', '<p>Absensi <b>' + esc(a.employee?.name || 'karyawan') + '</b>' + (a.date ? ' tanggal <b>' + esc(day(a.date)) + '</b>' : '') + ' akan dihapus permanen. Lanjutkan?</p>', '/api/attendances/' + id, 'DELETE');
  }
  if (kind === 'location-delete') {
    const l = att.locations.find(x => String(x.id) === id) || {};
    return attForm('Hapus Lokasi Kerja', '<p>Lokasi <b>' + esc(l.name || '') + '</b> akan dihapus permanen. Lanjutkan?</p>', '/api/locations/' + id, 'DELETE');
  }
  if (kind === 'location') {
    const l = att.locations.find(x => String(x.id) === id) || {};
    attForm('Lokasi Kerja', input('Nama', 'name', 'text', l.name) + input('Latitude', 'latitude', 'number', l.latitude)
      + input('Longitude', 'longitude', 'number', l.longitude) + input('Radius (meter)', 'radius', 'number', l.radius ?? 100)
      + '<label>Kategori Lokasi (WS/LK/LP)<br>' + selectHtml('payroll_location', [['WS', 'WS'], ['LK', 'LK'], ['LP', 'LP']], l.payroll_location || 'WS') + '</label>'
      + '<label>Status<br>' + selectHtml('status', STATUS_UNIT, l.status) + '</label>', '/api/locations' + (id ? '/' + id : ''), id ? 'PUT' : 'POST');
    // lokasi baru: isi otomatis dengan posisi perangkat
    if (!id && window.isSecureContext) getPosition(c => {
      const f = $('#appForm');
      if (f) { f.elements.latitude.value = c.latitude.toFixed(7); f.elements.longitude.value = c.longitude.toFixed(7); }
    });
    return;
  }
  if (kind === 'correction') {
    const activeLocations = att.locations
      .filter(l => l.status === 'Aktif')
      .map(l => [String(l.id), l.name]);
    const body =
      '<label>Jenis Pengajuan<br>' + selectHtml('type', [['Koreksi', 'Koreksi Absensi'], ['Dinas Luar Kota', 'Dinas Luar Kota']], 'Koreksi') + '</label>' +
      '<div id="dinasLocationField" style="display:none"><label>Lokasi Kerja<br>' +
      selectHtml('location_id', activeLocations, '') + '</label></div>' +
      (activeLocations.length ? '' : '<p class="muted">Belum ada lokasi aktif yang disetujui HRD. Pengajuan Dinas Luar Kota belum dapat dibuat.</p>') +
      input('Tanggal', 'date', 'date') +
      '<div id="correctionEndDate" style="display:none">' + input('Tanggal Selesai', 'end_date', 'date', '', false) + '</div>' +
      input('Jam Masuk', 'clock_in', 'time') +
      input('Jam Pulang', 'clock_out', 'time', '', false) +
      input('Alasan / Tujuan', 'reason', 'text');
    attForm('Ajukan Koreksi / Dinas Luar Kota', body, '/api/corrections', 'POST');
    const form = $('#appForm');
    if (form) {
      const type = form.elements.type;
      const date = form.elements.date;
      const endWrap = form.querySelector('#correctionEndDate');
      const end = form.elements.end_date;
      const clockOut = form.elements.clock_out;
      const locationWrap = form.querySelector('#dinasLocationField');
      const location = form.elements.location_id;
      const dateLabel = date.closest('label').firstChild;
      const updateType = () => {
        const duty = type.value === 'Dinas Luar Kota';
        dateLabel.textContent = duty ? 'Tanggal Mulai' : 'Tanggal';
        endWrap.style.display = duty ? '' : 'none';
        locationWrap.style.display = duty ? '' : 'none';
        end.required = duty;
        clockOut.required = duty;
        location.required = duty;
        if (duty && !activeLocations.length) {
          type.value = 'Koreksi';
          toast('Belum ada lokasi aktif yang disetujui HRD.');
          updateType();
        }
      };
      type.addEventListener('change', updateType);
      updateType();
    }
    return;
  }
  if (kind === 'correction-delete') {
    const c = att.corrections.find(x => String(x.id) === String(id)) || {};
    return attForm('Hapus Koreksi Absensi', '<p>Koreksi <b>' + esc(c.type || 'Koreksi') + '</b> tanggal <b>' + esc(day(c.date || '')) + '</b> akan dihapus permanen. Lanjutkan?</p>', '/api/corrections/' + id, 'DELETE');
  }
  if (kind === 'approve' || kind === 'reject') {
    const status = kind === 'approve' ? 'Disetujui' : 'Ditolak';
    const correction = att.corrections.find(row => String(row.id) === String(id));
    const isLate = correction?.type === 'Terlambat';
    const title = isLate ? 'Review Keterlambatan' : 'Koreksi Absensi';
    const message = isLate
      ? (kind === 'approve' ? 'Setujui toleransi keterlambatan? Status terlambat akan dihapus dari absensi.' : 'Tolak toleransi keterlambatan? Status terlambat akan tetap tercatat.')
      : `Tandai pengajuan sebagai ${status}?`;
    if (isLate && kind === 'approve') {
      return attForm(title, `<p>${message}</p>` + input('Alasan toleransi', 'reason', 'text', '', true), '/api/corrections/' + id, 'PUT', { status: 'Toleransi' });
    }
    if (isLate) return attForm(title, `<p>${message}</p>`, '/api/corrections/' + id, 'PUT', { status: 'Terlambat' });
    return attForm(title, `<p>${message}</p>`, '/api/corrections/' + id, 'PUT', { status });
  }
  if (kind === 'payroll-input' || kind === 'payroll-range') {
    const employees = state.employees
      .filter(e => e.status === 'Aktif' && e._id)
      .map(e => [String(e._id), e.id + ' - ' + e.name]);
    if (!employees.length) return toast('Data karyawan aktif belum tersedia.');
    const defaultDate = att.today || (att.month ? att.month + '-01' : new Date().toISOString().slice(0, 10));
    return attForm(
      'Input SPR',
      '<label>Karyawan<br>' + selectHtml('employee_id', employees) + '</label>' +
      input('Tanggal', 'date', 'date', defaultDate) +
      input('Tanggal akhir (opsional untuk rentang)', 'end_date', 'date', '', false) +
      '<label>SPR per hari (angka bulat)<br><input class="input" name="spr" type="number" min="0" step="1" value="0" required></label>' +
      '<p class="muted serlok-wrap">Kosongkan tanggal akhir untuk satu tanggal. Isi tanggal akhir untuk menerapkan nilai SPR ke setiap hari dalam rentang.</p>',
      '/api/attendance/payroll-inputs',
      'PUT',
      { lp: 0 }
    );
  }
  if (kind === 'month') {
    const currentPeriod = att.month || new Date().toISOString().slice(0, 7);
    const [currentYear, currentMonth] = currentPeriod.split('-');

    formModal('Pilih Bulan',
      '<div class="form-grid">' +
      '<label>Bulan<br><input class="input" type="number" name="month_number" min="1" max="12" step="1" value="' +
      Number(currentMonth || 1) + '" required></label>' +
      '<label>Tahun<br><input class="input" type="number" name="year" min="2000" max="2100" step="1" value="' +
      Number(currentYear || new Date().getFullYear()) + '" required></label>' +
      '</div>',
      'Tampilkan',
      async f => {
        const monthNumber = Number(f.month_number);
        const yearNumber = Number(f.year);

        if (!Number.isInteger(monthNumber) || monthNumber < 1 || monthNumber > 12 ||
            !Number.isInteger(yearNumber) || yearNumber < 2000 || yearNumber > 2100) {
          return toast('Bulan atau tahun tidak valid.');
        }

        const period = yearNumber + '-' + String(monthNumber).padStart(2, '0');

        try {
          await syncAttendance(period);
          closeModal();
          render();
          toast('Rekap absensi periode ' + period + ' berhasil ditampilkan.');
        } catch (err) {
          toast(err.message);
        }
      }
    );
  }
}


// HCM-07 PERFORMANCE ANALYSIS
(function () {
  let cache = null;
  let loading = false;
  let loadError = '';

  async function loadPerformanceData() {
    if (loading || cache) return;
    loading = true;
    loadError = '';

    try {
      const year = new Date().getFullYear();
      const [attendance, overtime] = await Promise.all([
        window.api('/api/attendance/annual?year=' + year),
        window.api('/api/overtime/recap')
      ]);

      if (!attendance || !Array.isArray(attendance.employees)) {
        throw new Error('Format laporan absensi tahunan tidak sesuai.');
      }
      if (!overtime || !Array.isArray(overtime.rows)) {
        throw new Error('Format rekap lembur tidak sesuai.');
      }

      cache = { attendance, overtime };
    } catch (e) {
      loadError = e && e.message ? e.message : 'Gagal memuat analisis performa.';
    } finally {
      loading = false;
      render();
    }
  }

  LIST_BUILDERS['performance-analysis'] = function () {
    if (!cache && !loading && !loadError) {
      loadPerformanceData();
    }

    if (loading) {
      return {
        title: 'Analisis Performa Kerja',
        sub: 'Mengambil data absensi dan lembur dari server.',
        cols: ['Status'],
        rows: [['Memuat data...']]
      };
    }

    if (loadError) {
      return {
        title: 'Analisis Performa Kerja',
        sub: 'Data belum berhasil dimuat.',
        cols: ['Informasi'],
        rows: [[esc(loadError)]],
        actions: '<button class="btn primary" data-action="hcm07-retry">Coba Lagi</button>'
      };
    }

    if (!cache) {
      return {
        title: 'Analisis Performa Kerja',
        sub: 'Menyiapkan analisis.',
        cols: ['Status'],
        rows: [['Menunggu data...']]
      };
    }

    const overtimeByCode = {};
    const overtimeById = {};

    cache.overtime.rows.forEach(row => {
      overtimeByCode[String(row.code || '')] = row;
      overtimeById[String(row.employee_id || '')] = row;
    });

    const rows = cache.attendance.employees.map(item => {
      const employee = item.employee || item;
      const code = String(employee.code || item.code || '');
      const id = String(employee.id || item.employee_id || '');
      const ot = overtimeByCode[code] || overtimeById[id] || {};

      return [
        '<b>' + esc(employee.name || item.name || code || 'â€”') + '</b>',
        esc(code || 'â€”'),
        Number(item.total_present || 0),
        Number(item.percentage || 0).toFixed(1) + '%',
        Number(item.late || 0),
        Number(item.late_minutes || 0) + ' menit',
        Number(ot.hours || 0) + ' jam',
        Number(ot.total || 0)
      ];
    });

    return {
      title: 'Analisis Performa Kerja',
      sub: 'Tahun ' + cache.attendance.year +
        ' Â· Lembur disetujui periode ' + cache.overtime.month,
      actions: '<span class="muted">Sumber: API Absensi &amp; Lembur</span>',
      panelSub: 'Data absensi tahunan dan lembur yang disetujui dari server.',
      cols: [
        'Karyawan', 'Kode', 'Hadir', 'Kehadiran',
        'Terlambat', 'Menit Terlambat',
        'Lembur Disetujui', 'Pengajuan Lembur'
      ],
      rows,
      stats: [
        {
          label: 'Karyawan',
          value: rows.length,
          sub: 'dianalisis'
        },
        {
          label: 'Total Jam Lembur',
          value: Number(cache.overtime.total_hours || 0),
          sub: 'jam disetujui'
        }
      ],
      note: 'Analisis menggunakan data absensi tahunan dan lembur disetujui. ' +
        'Belum ada perhitungan otomatis potongan keterlambatan atau bonus lembur.'
    };
  };

  const oldHandleAction = window.handleAction;
  if (typeof oldHandleAction === 'function') {
    window.handleAction = function (action) {
      if (action === 'hcm07-retry') {
        cache = null;
        loadError = '';
        loadPerformanceData();
        return;
      }
      return oldHandleAction.apply(this, arguments);
    };
  }
})();
