/* TekBer ERP — HRIS & People MVP · Presentasi Offline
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
const TODAY = '2026-12-07';
const KEY = 'tekber_hris_offline_demo_v1';
const THEME_KEY = 'tekber_hris_theme';

function fmtDate(iso) {
  if (!iso || iso === '-') return '—';
  const [y, m, d] = String(iso).split('-');
  if (!y || !m || !d) return iso;
  return `${+d} ${MONTHS[+m - 1]} ${y}`;
}
function daysLeft(iso) {
  if (!iso || iso === '-') return null;
  const a = Date.parse(TODAY + 'T00:00:00Z');
  const b = Date.parse(iso + 'T00:00:00Z');
  if (isNaN(b)) return null;
  return Math.round((b - a) / 86400000);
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
    { id: 'EMP-001', name: 'Andi Pratama', position: 'Site Engineer', dept: 'Project', division: 'Engineering', email: 'andi.pratama@tekber.co.id', phone: '0812-1100-2201', join: '2022-03-14', type: 'Tetap', status: 'Aktif', contractEnd: '-', location: 'Cikarang', manager: 'Budi Santoso', base: 8500000, gender: 'Laki-laki', birth: '1993-05-18', npwp: '09.254.111.2-407.000', bpjs: '0001234567890', bank: 'BCA 5271-8821-09', p: 1 },
    { id: 'EMP-002', name: 'Dian Saputra', position: 'Finance Supervisor', dept: 'Finance & Tax', division: 'Finance', email: 'dian.saputra@tekber.co.id', phone: '0812-1100-2202', join: '2021-07-01', type: 'Tetap', status: 'Aktif', contractEnd: '-', location: 'Kantor Pusat', manager: 'Rina Wijaya', base: 10500000, gender: 'Laki-laki', birth: '1990-11-02', npwp: '09.254.112.2-407.000', bpjs: '0001234567891', bank: 'BCA 5271-8821-10', p: 2 },
    { id: 'EMP-003', name: 'Rina Wijaya', position: 'HR Manager', dept: 'People & Culture', division: 'People & Culture', email: 'rina.wijaya@tekber.co.id', phone: '0812-1100-2203', join: '2020-01-20', type: 'Tetap', status: 'Aktif', contractEnd: '-', location: 'Kantor Pusat', manager: 'Direktur Utama', base: 14000000, gender: 'Perempuan', birth: '1987-02-11', npwp: '09.254.113.2-407.000', bpjs: '0001234567892', bank: 'BCA 5271-8821-11', p: 3 },
    { id: 'EMP-004', name: 'Budi Santoso', position: 'Project Manager', dept: 'Project', division: 'Engineering', email: 'budi.santoso@tekber.co.id', phone: '0812-1100-2204', join: '2019-09-02', type: 'Tetap', status: 'Aktif', contractEnd: '-', location: 'Cikarang', manager: 'Direktur Utama', base: 16000000, gender: 'Laki-laki', birth: '1985-08-09', npwp: '09.254.114.2-407.000', bpjs: '0001234567893', bank: 'BCA 5271-8821-12', p: 4 },
    { id: 'EMP-005', name: 'Siti Nurhaliza', position: 'Recruiter', dept: 'People & Culture', division: 'People & Culture', email: 'siti.nurhaliza@tekber.co.id', phone: '0812-1100-2205', join: '2023-02-13', type: 'Kontrak', status: 'Aktif', contractEnd: '2027-02-12', location: 'Kantor Pusat', manager: 'Rina Wijaya', base: 7000000, gender: 'Perempuan', birth: '1996-04-21', npwp: '09.254.115.2-407.000', bpjs: '0001234567894', bank: 'BCA 5271-8821-13', p: 5 },
    { id: 'EMP-006', name: 'Agus Setiawan', position: 'Teknisi Listrik', dept: 'Produksi', division: 'Operations', email: 'agus.setiawan@tekber.co.id', phone: '0812-1100-2206', join: '2023-05-10', type: 'Kontrak', status: 'Aktif', contractEnd: '2027-05-09', location: 'Site Surabaya', manager: 'Budi Santoso', base: 6200000, gender: 'Laki-laki', birth: '1995-12-03', npwp: '09.254.116.2-407.000', bpjs: '0001234567895', bank: 'BCA 5271-8821-14', p: 6 },
    { id: 'EMP-007', name: 'Maya Lestari', position: 'Accounting Staff', dept: 'Finance & Tax', division: 'Finance', email: 'maya.lestari@tekber.co.id', phone: '0812-1100-2207', join: '2022-11-21', type: 'Tetap', status: 'Aktif', contractEnd: '-', location: 'Kantor Pusat', manager: 'Dian Saputra', base: 7500000, gender: 'Perempuan', birth: '1994-09-30', npwp: '09.254.117.2-407.000', bpjs: '0001234567896', bank: 'BCA 5271-8821-15', p: 1 },
    { id: 'EMP-008', name: 'Fajar Nugroho', position: 'Electrical Engineer', dept: 'Engineering', division: 'Engineering', email: 'fajar.nugroho@tekber.co.id', phone: '0812-1100-2208', join: '2021-04-05', type: 'Tetap', status: 'Aktif', contractEnd: '-', location: 'Cikarang', manager: 'Budi Santoso', base: 9800000, gender: 'Laki-laki', birth: '1992-01-15', npwp: '09.254.118.2-407.000', bpjs: '0001234567897', bank: 'BCA 5271-8821-16', p: 2 },
    { id: 'EMP-009', name: 'Putri Amelia', position: 'Admin HR', dept: 'People & Culture', division: 'People & Culture', email: 'putri.amelia@tekber.co.id', phone: '0812-1100-2209', join: '2024-08-01', type: 'Kontrak', status: 'Aktif', contractEnd: '2027-04-30', location: 'Kantor Pusat', manager: 'Rina Wijaya', base: 5500000, gender: 'Perempuan', birth: '1998-06-07', npwp: '09.254.119.2-407.000', bpjs: '0001234567898', bank: 'BCA 5271-8821-17', p: 3 },
    { id: 'EMP-010', name: 'Hendra Gunawan', position: 'Supervisor Produksi', dept: 'Produksi', division: 'Operations', email: 'hendra.gunawan@tekber.co.id', phone: '0812-1100-2210', join: '2020-06-15', type: 'Tetap', status: 'Aktif', contractEnd: '-', location: 'Site Surabaya', manager: 'Budi Santoso', base: 9000000, gender: 'Laki-laki', birth: '1988-10-25', npwp: '09.254.120.2-407.000', bpjs: '0001234567899', bank: 'BCA 5271-8821-18', p: 4 },
    { id: 'EMP-011', name: 'Lina Marlina', position: 'Payroll Staff', dept: 'Finance & Tax', division: 'Finance', email: 'lina.marlina@tekber.co.id', phone: '0812-1100-2211', join: '2024-01-08', type: 'Kontrak', status: 'Aktif', contractEnd: '2027-01-07', location: 'Kantor Pusat', manager: 'Dian Saputra', base: 6800000, gender: 'Perempuan', birth: '1997-03-19', npwp: '09.254.121.2-407.000', bpjs: '0001234567900', bank: 'BCA 5271-8821-19', p: 5 },
    { id: 'EMP-012', name: 'Yoga Pratama', position: 'Magang Engineering', dept: 'Engineering', division: 'Engineering', email: 'yoga.pratama@tekber.co.id', phone: '0812-1100-2212', join: '2025-09-01', type: 'Magang', status: 'Aktif', contractEnd: '2026-12-31', location: 'Cikarang', manager: 'Fajar Nugroho', base: 2500000, gender: 'Laki-laki', birth: '2002-07-12', npwp: '-', bpjs: '-', bank: 'BCA 5271-8821-20', p: 6 },
    { id: 'EMP-013', name: 'Ahmad Fauzi', position: 'QHSE Officer', dept: 'QHSE', division: 'Operations', email: 'ahmad.fauzi@tekber.co.id', phone: '0812-1100-2213', join: '2022-08-08', type: 'Tetap', status: 'Aktif', contractEnd: '-', location: 'Site Cikarang', manager: 'Budi Santoso', base: 8000000, gender: 'Laki-laki', birth: '1991-02-28', npwp: '09.254.122.2-407.000', bpjs: '0001234567901', bank: 'BCA 5271-8821-21', p: 1 }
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
    { emp: 'EMP-001', doc: 'NPWP', no: '09.254.111.2-407.000', uploaded: '2022-03-14', status: 'Terverifikasi' },
    { emp: 'EMP-002', doc: 'Ijazah S1', no: 'IJ-2013-00812', uploaded: '2021-07-01', status: 'Terverifikasi' },
    { emp: 'EMP-005', doc: 'Kontrak Kerja', no: 'KTR-2023-005', uploaded: '2023-02-13', status: 'Terverifikasi' },
    { emp: 'EMP-006', doc: 'Sertifikat K3', no: 'K3-2024-0119', uploaded: '2024-05-10', status: 'Perlu Perbarui' },
    { emp: 'EMP-008', doc: 'Sertifikat Kompetensi', no: 'SK-2023-0771', uploaded: '2023-08-19', status: 'Terverifikasi' },
    { emp: 'EMP-011', doc: 'Kontrak Kerja', no: 'KTR-2024-011', uploaded: '2024-01-08', status: 'Menunggu' },
    { emp: 'EMP-012', doc: 'Surat Magang', no: 'MAG-2025-012', uploaded: '2025-09-01', status: 'Terverifikasi' }
  ],
  history: [
    { emp: 'EMP-001', period: '2022 – 2024', position: 'Junior Site Engineer', dept: 'Project', type: 'Penempatan', note: 'Promosi menjadi Site Engineer pada 2024.' },
    { emp: 'EMP-002', period: '2021 – 2023', position: 'Accounting Staff', dept: 'Finance & Tax', type: 'Rotasi', note: 'Mutasi ke posisi Finance Supervisor.' },
    { emp: 'EMP-003', period: '2020 – 2022', position: 'HR Generalist', dept: 'People & Culture', type: 'Promosi', note: 'Menjadi HR Manager sejak 2022.' },
    { emp: 'EMP-004', period: '2019 – 2021', position: 'Site Manager', dept: 'Project', type: 'Promosi', note: 'Menjadi Project Manager sejak 2021.' },
    { emp: 'EMP-006', period: '2023 – 2025', position: 'Helper Listrik', dept: 'Produksi', type: 'Kontrak', note: 'Perpanjangan kontrak sebagai Teknisi Listrik.' },
    { emp: 'EMP-010', period: '2020 – 2023', position: 'Operator Produksi', dept: 'Produksi', type: 'Promosi', note: 'Menjadi Supervisor Produksi sejak 2023.' }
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
    { name: 'Shift Pagi', start: '08:00', end: '17:00', rest: '12:00–13:00', apply: 'Senin–Jumat', status: 'Aktif' },
    { name: 'Shift Middle', start: '11:00', end: '20:00', rest: '15:00–16:00', apply: 'Senin–Jumat', status: 'Aktif' },
    { name: 'Shift Malam', start: '20:00', end: '05:00', rest: '00:00–01:00', apply: 'Sesuai kebutuhan', status: 'Terbatas' },
    { name: 'Shift Produksi', start: '07:00', end: '16:00', rest: '12:00–13:00', apply: 'Senin–Sabtu', status: 'Aktif' }
  ],
  locations: [
    { name: 'Kantor Pusat', address: 'Jl. Raya Tekber No. 18, Jakarta', radius: '100 m', shift: 'Pagi & Middle', employees: 7, status: 'Aktif' },
    { name: 'Site Cikarang', address: 'Kawasan Industri Cikarang, Bekasi', radius: '250 m', shift: 'Pagi', employees: 4, status: 'Aktif' },
    { name: 'Site Surabaya', address: 'Kawasan Workshop Surabaya', radius: '300 m', shift: 'Pagi', employees: 3, status: 'Aktif' },
    { name: 'Remote / WFH', address: 'Berdasarkan approval atasan', radius: '—', shift: 'Fleksibel', employees: 2, status: 'Terbatas' }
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
    { name: 'Cuti Melahirkan', duration: '90 hari', paid: 'Berbayar', doc: 'Surat dokter', status: 'Aktif' },
    { name: 'Cuti Menikah', duration: '3 hari', paid: 'Berbayar', doc: 'Buku nikah', status: 'Aktif' },
    { name: 'Cuti Khusus', duration: '3 hari', paid: 'Berbayar', doc: 'Bukti pendukung', status: 'Aktif' }
  ],
  timesheets: [
    { id: 'TS-2026-071', date: '2026-12-07', emp: 'EMP-001', project: 'PRJ-2026-001', activity: 'Inspeksi struktur gudang', hours: 8, status: 'Menunggu' },
    { id: 'TS-2026-070', date: '2026-12-07', emp: 'EMP-006', project: 'PRJ-2026-005', activity: 'Instalasi panel listrik', hours: 8, status: 'Disetujui' },
    { id: 'TS-2026-069', date: '2026-12-06', emp: 'EMP-008', project: 'PRJ-2026-004', activity: 'Desain wiring kantor', hours: 7, status: 'Disetujui' },
    { id: 'TS-2026-068', date: '2026-12-06', emp: 'EMP-001', project: 'PRJ-2026-001', activity: 'Koordinasi subkontraktor', hours: 8, status: 'Disetujui' },
    { id: 'TS-2026-067', date: '2026-12-05', emp: 'EMP-013', project: 'PRJ-2026-005', activity: 'Inspeksi K3 area kerja', hours: 6, status: 'Menunggu' },
    { id: 'TS-2026-066', date: '2026-12-05', emp: 'EMP-012', project: 'INT-2026', activity: 'Pendampingan engineering', hours: 7, status: 'Disetujui' },
    { id: 'TS-2026-065', date: '2026-12-04', emp: 'EMP-004', project: 'PRJ-2026-001', activity: 'Review progres proyek', hours: 9, status: 'Menunggu' },
    { id: 'TS-2026-064', date: '2026-12-04', emp: 'EMP-008', project: 'PRJ-2026-004', activity: 'Commissioning panel', hours: 8, status: 'Disetujui' }
  ],
  overtimes: [
    { no: 'OT-2026-041', emp: 'EMP-001', date: '2026-12-06', hours: 3, reason: 'Pengecoran struktur', status: 'Menunggu' },
    { no: 'OT-2026-040', emp: 'EMP-006', date: '2026-12-05', hours: 4, reason: 'Instalasi panel listrik', status: 'Disetujui' },
    { no: 'OT-2026-039', emp: 'EMP-008', date: '2026-12-04', hours: 2, reason: 'Testing sistem', status: 'Disetujui' },
    { no: 'OT-2026-038', emp: 'EMP-010', date: '2026-12-03', hours: 3, reason: 'Target produksi', status: 'Menunggu' },
    { no: 'OT-2026-037', emp: 'EMP-012', date: '2026-12-02', hours: 2, reason: 'Dokumentasi proyek', status: 'Disetujui' }
  ],

  components: [
    { name: 'Gaji Pokok', type: 'Earning', amount: 'Sesuai kontrak', taxable: 'Ya', status: 'Aktif' },
    { name: 'Tunjangan Jabatan', type: 'Earning', amount: '5% gaji pokok', taxable: 'Ya', status: 'Aktif' },
    { name: 'Tunjangan Transport', type: 'Earning', amount: 'Rp 600.000', taxable: 'Tidak', status: 'Aktif' },
    { name: 'Tunjangan Makan', type: 'Earning', amount: 'Rp 400.000', taxable: 'Tidak', status: 'Aktif' },
    { name: 'BPJS Kesehatan', type: 'Deduction', amount: '1% karyawan', taxable: '—', status: 'Aktif' },
    { name: 'BPJS Ketenagakerjaan', type: 'Deduction', amount: '2% karyawan', taxable: '—', status: 'Aktif' },
    { name: 'PPh 21', type: 'Deduction', amount: 'Estimasi 2,5%', taxable: '—', status: 'Aktif' },
    { name: 'Potongan Absensi', type: 'Deduction', amount: 'Sesuai rekap', taxable: '—', status: 'Aktif' }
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
    { id: 'APL-2026-081', name: 'Rangga Aditya', vacancy: 'VAC-2026-011', email: 'rangga.aditya@email.com', phone: '0813-2200-0081', applied: '2026-12-02', stage: 'Interview', score: 82, status: 'Proses' },
    { id: 'APL-2026-080', name: 'Nadia Safitri', vacancy: 'VAC-2026-011', email: 'nadia.safitri@email.com', phone: '0813-2200-0080', applied: '2026-12-01', stage: 'Test Teknis', score: 78, status: 'Proses' },
    { id: 'APL-2026-079', name: 'Bayu Kurniawan', vacancy: 'VAC-2026-010', email: 'bayu.kurniawan@email.com', phone: '0813-2200-0079', applied: '2026-11-28', stage: 'Screening', score: 70, status: 'Proses' },
    { id: 'APL-2026-078', name: 'Citra Dewi', vacancy: 'VAC-2026-010', email: 'citra.dewi@email.com', phone: '0813-2200-0078', applied: '2026-11-27', stage: 'Offering', score: 88, status: 'Proses' },
    { id: 'APL-2026-077', name: 'Dimas Prakoso', vacancy: 'VAC-2026-009', email: 'dimas.prakoso@email.com', phone: '0813-2200-0077', applied: '2026-11-10', stage: 'Diterima', score: 85, status: 'Selesai' },
    { id: 'APL-2026-076', name: 'Eka Wulandari', vacancy: 'VAC-2026-009', email: 'eka.wulandari@email.com', phone: '0813-2200-0076', applied: '2026-11-09', stage: 'Ditolak', score: 55, status: 'Selesai' },
    { id: 'APL-2026-075', name: 'Farhan Maulana', vacancy: 'VAC-2026-008', email: 'farhan.maulana@email.com', phone: '0813-2200-0075', applied: '2026-09-20', stage: 'Diterima', score: 84, status: 'Selesai' },
    { id: 'APL-2026-074', name: 'Gita Permata', vacancy: 'VAC-2026-008', email: 'gita.permata@email.com', phone: '0813-2200-0074', applied: '2026-09-18', stage: 'Ditolak', score: 60, status: 'Selesai' }
  ],
  recruitHistory: [
    { candidate: 'Dimas Prakoso', position: 'Teknisi Listrik', vacancy: 'VAC-2026-009', join: '2026-11-17', source: 'Portal Karier', status: 'Diterima' },
    { candidate: 'Farhan Maulana', position: 'Admin HR', vacancy: 'VAC-2026-008', join: '2026-10-06', source: 'Referensi Internal', status: 'Diterima' },
    { candidate: 'Citra Dewi', position: 'Accounting Staff', vacancy: 'VAC-2026-010', join: '2027-01-05', source: 'Portal Karier', status: 'Offering' },
    { candidate: 'Eka Wulandari', position: 'Teknisi Listrik', vacancy: 'VAC-2026-009', join: '-', source: 'Job Fair', status: 'Ditolak' }
  ],
  announcements: [
    { id: 'ANN-001', title: 'Perubahan Jam Kerja Desember 2026', category: 'Kebijakan', date: '2026-12-05', author: 'Rina Wijaya', status: 'Publikasi', content: 'Selama periode Desember 2026, jam kerja operasional disesuaikan menjadi 08.00–17.00 WIB dengan toleransi keterlambatan 15 menit. Karyawan site mengikuti jadwal shift yang ditetapkan masing-masing project manager.' },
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
    { type: 'Cuti & Izin', l1: 'Atasan Langsung', l2: 'HRD', l3: '—', status: 'Aktif' },
    { type: 'Lembur', l1: 'Atasan Langsung', l2: 'HRD', l3: 'Finance', status: 'Aktif' },
    { type: 'Timesheet', l1: 'Project Manager', l2: 'HRD', l3: '—', status: 'Aktif' },
    { type: 'Penggajian', l1: 'HRD', l2: 'Finance', l3: 'Manajemen', status: 'Aktif' },
    { type: 'Rekrutmen', l1: 'HRD', l2: 'User Departemen', l3: 'Direktur', status: 'Aktif' }
  ],
  settingsHr: [
    { k: 'Nama Perusahaan', v: 'CV Teknologi Berjaya (TekBer)', note: 'Entitas demo' },
    { k: 'Hari Kerja', v: 'Senin – Jumat', note: '5 hari kerja' },
    { k: 'Jam Kerja', v: '08:00 – 17:00', note: 'Istirahat 12:00–13:00' },
    { k: 'Zona Waktu', v: 'Asia/Jakarta (WIB)', note: 'UTC+7' },
    { k: 'Mata Uang', v: 'IDR — Rupiah', note: 'Format id-ID' },
    { k: 'Tahun Fiskal', v: 'Januari – Desember', note: '—' }
  ],
  settingsAttendance: [
    { k: 'Batas Terlambat', v: '08:15', note: 'Toleransi 15 menit' },
    { k: 'Validasi Lokasi', v: 'Aktif', note: 'Radius per lokasi kerja' },
    { k: 'Metode Absensi', v: 'Mobile + Web', note: 'Clock in / clock out' },
    { k: 'Foto Selfie', v: 'Opsional', note: 'Wajib pada site tertentu' },
    { k: 'Koreksi Absensi', v: 'Maks. 3 hari', note: 'Perlu approval HRD' }
  ],
  settingsLeave: [
    { k: 'Kuota Cuti Tahunan', v: '12 hari', note: 'Per tahun' },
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
  state = Object.assign({}, defaultData, saved);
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
    ['overview', 'Dashboard HRIS', 'layout'],
    ['dash-attendance', 'Dashboard Kehadiran', 'clock'],
    ['dash-recruitment', 'Dashboard Rekrutmen', 'briefcase']
  ] },
  { id: 'employee', label: 'EMPLOYEE MANAGEMENT', icon: 'users', items: [
    ['employee-directory', 'Direktori Karyawan', 'users'],
    ['employee-contracts', 'Kontrak Kerja', 'file'],
    ['employee-documents', 'Dokumen Karyawan', 'folder'],
    ['employee-history', 'Riwayat Kerja', 'history'],
    ['employee-onboarding', 'Penerimaan Karyawan', 'user-plus'],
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
    ['attendance-recap', 'Rekap Absensi', 'list']
  ] },
  { id: 'leave', label: 'LEAVE MANAGEMENT', icon: 'calendar', items: [
    ['leave-requests', 'Pengajuan Cuti & Izin', 'calendar'],
    ['leave-balance', 'Saldo Cuti', 'wallet'],
    ['leave-types', 'Jenis Cuti', 'layers'],
    ['leave-approval', 'Persetujuan Cuti', 'check'],
    ['leave-calendar', 'Kalender Cuti', 'calendar']
  ] },
  { id: 'timesheet', label: 'TIMESHEET & OVERTIME', icon: 'timer', items: [
    ['timesheet-daily', 'Timesheet Harian', 'clipboard'],
    ['overtime-requests', 'Pengajuan Lembur', 'timer'],
    ['timesheet-approval', 'Persetujuan Timesheet', 'check'],
    ['overtime-recap', 'Rekap Lembur', 'chart']
  ] },
  { id: 'payroll', label: 'SALARY MANAGEMENT', icon: 'wallet', items: [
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
  { id: 'settings', label: 'SETTINGS', icon: 'settings', items: [
    ['settings-hr', 'Konfigurasi HR', 'settings'],
    ['settings-attendance', 'Aturan Absensi', 'clock'],
    ['settings-leave', 'Kebijakan Cuti', 'calendar'],
    ['settings-calendar', 'Kalender Kerja', 'calendar'],
    ['settings-approval', 'Alur Persetujuan', 'git-branch']
  ] },
  { id: 'portal', label: 'PORTAL PENGGUNA', icon: 'user', items: [
    ['ess', 'Employee Self Service', 'user'],
    ['careers-portal', 'Public Recruitment Portal', 'globe']
  ] }
];
if (['admin', 'hrd'].includes(window.userRole)) {
  GROUPS.find(g => g.id === 'settings').items.push(['audit-log', 'Audit Log', 'history']);
}
if (window.userRole === 'admin') {
  GROUPS.find(g => g.id === 'settings').items.push(['accounts', 'Akun & Hak Akses', 'users']);
}
const meta = {};
GROUPS.forEach(g => g.items.forEach(it => { meta[it[0]] = { title: it[1], group: g.label, icon: it[2], gid: g.id }; }));

let current = 'overview';
let openGroups = new Set(GROUPS.map(g => g.id));
let filterText = '';
let payPeriod = 'Desember 2026';
let essEmp = 'EMP-001';

const $ = sel => document.querySelector(sel);
const $$ = sel => Array.from(document.querySelectorAll(sel));

/* --------------------------------------------------------------- helpers */
const emp = id => state.employees.find(e => e.id === id) || { id, name: id, position: '—', dept: '—', base: 0, p: 1 };
const app = code => state.applicants.find(a => a.id === code);
const vac = code => state.vacancies.find(v => v.code === code);
const leave = no => state.leaves.find(l => l.no === no);
const ot = no => state.overtimes.find(o => o.no === no);
const corr = no => state.corrections.find(c => c.no === no);
const ts = id => state.timesheets.find(t => t.id === id);
const warn = no => state.warnings.find(w => w.no === no);
const adj = id => state.adjustments.find(a => a.id === id);

function allowanceFor(e) { return Math.round(e.base * 0.05 / 1000) * 1000 + 1000000; }
function deductionFor(e) {
  const bpjs = Math.round(e.base * 0.03);
  const pph = Math.round(e.base * 0.025);
  return { bpjs, pph, total: bpjs + pph };
}
function payrollFor(e, period) {
  const allow = allowanceFor(e);
  const d = deductionFor(e);
  const gross = e.base + allow;
  return {
    base: e.base, allow, bpjs: d.bpjs, pph: d.pph, gross,
    deduction: d.total, net: gross - d.total,
    status: period === 'Desember 2026' ? 'Draft' : 'Dibayar'
  };
}
function payrollTotals(period) {
  let gross = 0, deduction = 0, net = 0;
  state.employees.forEach(e => { const p = payrollFor(e, period); gross += p.gross; deduction += p.deduction; net += p.net; });
  return { gross, deduction, net, count: state.employees.length };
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
  return `<div class="cell-main"><span class="avatar-sm p${e.p || 1}">${initials(e.name)}</span><div class="cell-txt"><b>${esc(e.name)}</b><span class="muted">${esc(e.id)} · ${esc(e.position)}</span></div></div>`;
}
function detailBtn(type, id, label) {
  return `<button class="link" data-action="detail:${type}:${esc(id)}">${label || 'Detail'}</button>`;
}
function header(title, sub, actions) {
  const g = meta[current] ? meta[current].group : '';
  return `<div class="page-head"><div>${g ? `<div class="crumb">${esc(g)}</div>` : ''}<h1>${title}</h1>${sub ? `<p class="subtitle">${sub}</p>` : ''}</div><div class="head-actions">${actions || '<span class="demo-watermark">Data simulasi untuk presentasi</span>'}</div></div>`;
}
function panel(title, sub, body, extra) {
  return `<section class="panel"><div class="section-head"><div><div class="panel-title">${title}</div>${sub ? `<div class="panel-sub">${sub}</div>` : ''}</div>${extra || ''}</div>${body}</section>`;
}
function table(cols, rows) {
  return `<div class="table-wrap"><table class="data-table"><thead><tr>${cols.map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${rows.length ? rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('') : `<tr><td colspan="${cols.length}" class="empty">Belum ada data dalam tampilan ini</td></tr>`}</tbody></table></div>`;
}
function searchBar(extra) {
  return `<div class="toolbar"><input id="rowSearch" class="input" type="search" placeholder="Cari nama, nomor, departemen, atau keterangan..." value="${esc(filterText)}"><div class="toolbar-right">${extra || ''}<button class="btn small" data-action="csv">${icon('download')} Export CSV</button><button class="btn small" data-action="print">${icon('printer')} Cetak</button></div></div>`;
}
function filterRows(rows) {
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
  return state.employees.map(e => `<option value="${e.id}" ${selected === e.id ? 'selected' : ''}>${esc(e.name)} — ${esc(e.position)}</option>`).join('');
}

/* --------------------------------------------------------------- modal */
function modal(title, body, footer) {
  const root = $('#modalRoot');
  root.innerHTML = `<div class="modalback" id="backdrop"><div class="modal" role="dialog" aria-modal="true"><div class="modal-head"><h2>${title}</h2><button class="small-icon" data-mclose aria-label="Tutup">${icon('x')}</button></div>${body}<div class="modal-foot"><button class="btn" data-mclose>Tutup</button>${footer || ''}</div></div></div>`;
  root.querySelectorAll('[data-mclose]').forEach(b => b.onclick = closeModal);
  root.querySelectorAll('[data-mact]').forEach(b => b.onclick = () => modalAct(b.dataset.mact));
  $('#backdrop').addEventListener('click', e => { if (e.target.id === 'backdrop') closeModal(); });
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
  for (const g of GROUPS) {
    const expanded = openGroups.has(g.id);
    html += `<div class="navgroup"><button class="group-title" data-group="${g.id}" aria-expanded="${expanded}"><span class="gicon">${icon(g.icon)}</span><span class="glabel">${g.label}</span><span class="arrow">${icon('chevron-down')}</span></button>`;
    if (expanded) {
      html += g.items.map(([id, label, ic]) => `<button class="navitem ${id === current ? 'active' : ''}" data-page="${id}" title="${esc(label)}"><span class="ni">${icon(ic)}</span><span class="nl">${esc(label)}</span></button>`).join('');
    }
    html += '</div>';
  }
  $('#nav').innerHTML = html;
  $$('[data-page]').forEach(el => el.addEventListener('click', () => go(el.dataset.page)));
  $$('[data-group]').forEach(el => el.addEventListener('click', () => {
    const g = el.dataset.group;
    openGroups.has(g) ? openGroups.delete(g) : openGroups.add(g);
    nav();
  }));
}
function go(id) {
  if (!meta[id]) return;
  current = id;
  filterText = '';
  openGroups.add(meta[id].gid);
  nav();
  render();
  if (window.innerWidth < 900) $('#sidebar').classList.remove('open');
  window.scrollTo({ top: 0, behavior: 'instant' });
  if (id.startsWith('employee-')) syncRecords().then(render).catch(err => toast(err.message));
  if (id.startsWith('attendance-')) syncAttendance().then(render).catch(err => toast(err.message));
  if (/^(leave-|report-leave|settings-leave|settings-calendar)/.test(id)) syncLeaves().then(render).catch(err => toast(err.message));
  if (/^(timesheet-|overtime-|report-overtime)/.test(id)) syncTimesheets().then(render).catch(err => toast(err.message));
  if (id === 'accounts') syncAccounts().then(render).catch(err => toast(err.message));
  if (id === 'audit-log') {
    window.api('/api/audit-logs').then(rows => { state.auditLogs = rows; render(); }).catch(err => toast(err.message));
  }
}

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
    default: html = listView(current);
  }
  $('#page').innerHTML = html;
  wire();
}

/* ------------------------------------------------------------- dashboard */
function pendingList(limit) {
  const items = [];
  state.leaves.filter(l => l.status === 'Menunggu').forEach(l => items.push({ icon: 'calendar', title: 'Pengajuan ' + l.type, meta: emp(l.emp).name + ' · ' + l.days + ' hari', page: 'leave-approval', color: 'orange' }));
  state.overtimes.filter(o => o.status === 'Menunggu').forEach(o => items.push({ icon: 'timer', title: 'Pengajuan Lembur', meta: emp(o.emp).name + ' · ' + o.hours + ' jam', page: 'timesheet-approval', color: 'purple' }));
  state.corrections.filter(c => c.status === 'Menunggu').forEach(c => items.push({ icon: 'edit', title: 'Koreksi Absensi', meta: emp(c.emp).name + ' · ' + c.type, page: 'attendance-correction', color: 'orange' }));
  state.timesheets.filter(t => t.status === 'Menunggu').forEach(t => items.push({ icon: 'clipboard', title: 'Timesheet Baru', meta: emp(t.emp).name + ' · ' + t.hours + ' jam', page: 'timesheet-approval', color: 'purple' }));
  state.adjustments.filter(a => a.status === 'Menunggu').forEach(a => items.push({ icon: 'sliders', title: 'Penyesuaian Gaji', meta: emp(a.emp).name + ' · ' + FMT(a.amount), page: 'salary-approval', color: 'orange' }));
  return items.slice(0, limit || items.length);
}
function dashboard() {
  const active = state.employees.filter(e => e.status === 'Aktif').length;
  const present = presentCount();
  const pending = pendingCount();
  const expiring = expiringEmployees();
  const pt = payrollTotals('Desember 2026');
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
  return header('Dashboard HRIS', 'Ringkasan karyawan, kehadiran, pengajuan tertunda, kontrak berakhir, dan rekrutmen.',
    `<label class="toolbar-right">${icon('calendar')}<select id="period" class="period"><option>Desember 2026</option><option>November 2026</option></select></label>`)
    + `<div class="kpis">
      ${kpi('TOTAL KARYAWAN', NUM(active), 'users', '↗ +2', 'bulan ini')}
      ${kpi('HADIR HARI INI', present + '/' + state.attendanceToday.length, 'clock', '● ' + Math.round(present / state.attendanceToday.length * 100) + '%', 'termasuk dinas luar', 'green')}
      ${kpi('PENGAJUAN TERTUNDA', NUM(pending), 'clipboard', 'Perlu tindakan', 'cuti, lembur, koreksi', 'orange')}
      ${kpi('KONTRAK BERAKHIR', NUM(expiring.length), 'file', '≤ 120 hari', 'perlu perpanjangan', 'red')}
      ${kpi('PAYROLL DESEMBER', short(pt.net), 'wallet', 'Draft', 'netto ' + pt.count + ' karyawan', 'purple')}
    </div>`
    + `<div class="cards-row">
      ${panel('Kehadiran 7 Hari Terakhir', 'Jumlah karyawan hadir per hari (simulasi).', weekly)}
      ${panel('Komposisi Karyawan', 'Distribusi karyawan per departemen.', `<div style="display:flex;align-items:center;gap:16px;flex-wrap:wrap">${donut}${legend}</div>`)}
      ${panel('Kontrak Akan Berakhir', 'Kontrak yang perlu ditindaklanjuti.', expiring.length ? expiring.map(e => `<div class="listrow"><div><strong>${esc(e.name)}</strong><small>${esc(e.position)} · ${fmtDate(e.contractEnd)}</small></div>${badge(daysLeft(e.contractEnd) + ' hari', 'orange')}</div>`).join('') : '<div class="muted">Tidak ada kontrak yang mendekati berakhir.</div>', `<button class="link" data-action="goto:employee-contracts">Lihat Semua →</button>`)}
      ${panel('Pengajuan Menunggu', 'Persetujuan yang belum diproses.', pendingList(4).map(x => `<div class="listrow"><span class="square-icon ${x.color}">${icon(x.icon)}</span><div style="flex:1"><strong>${x.title}</strong><small>${esc(x.meta)}</small></div>${badge('Menunggu')}</div>`).join('') || '<div class="muted">Tidak ada pengajuan tertunda.</div>', `<button class="link" data-action="goto:leave-approval">Lihat Semua →</button>`)}
    </div>`
    + `<div class="midgrid">
      ${panel('Karyawan Terbaru', 'Direktori karyawan berdasarkan tanggal bergabung.', table(['Karyawan', 'Departemen', 'Bergabung', 'Status'], newest.map(e => [avatarCell(e), esc(e.dept), fmtDate(e.join), badge(e.status)])), `<button class="link" data-action="goto:employee-directory">Direktori →</button>`)}
      ${panel('Aktivitas Persetujuan', 'Antrean approval lintas modul.', pendingList(5).map(x => `<div class="listrow"><span class="square-icon ${x.color}">${icon(x.icon)}</span><div style="flex:1"><strong>${x.title}</strong><small>${esc(x.meta)}</small></div>${badge('Menunggu')}</div>`).join('') || '<div class="muted">Tidak ada aktivitas.</div>', `<button class="link" data-action="goto:leave-approval">Buka Approval →</button>`)}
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
    avatarCell(emp(a.emp)), esc(a.shift), a.in === '-' ? '—' : a.in, a.out === '-' ? '—' : a.out, badge(a.status), esc(a.location)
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
      ${panel('Lokasi Kerja', 'Validasi radius absensi.', state.locations.map(l => `<div class="listrow"><span class="square-icon">${icon('map-pin')}</span><div style="flex:1"><strong>${esc(l.name)}</strong><small>Radius ${esc(l.radius)} · ${l.employees} karyawan</small></div>${badge(l.status)}</div>`).join(''), `<button class="link" data-action="goto:attendance-location">Kelola →</button>`)}
    </div>`
    + panel('Absensi Hari Ini', 'Senin, 7 Desember 2026 · data simulasi.', searchBar() + table(['Karyawan', 'Shift', 'Masuk', 'Keluar', 'Status', 'Lokasi'], filterRows(rows)))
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
      ${kpi('TOTAL PELAMAR', NUM(totalApp), 'users', '↗ +6', 'bulan ini')}
      ${kpi('TAHAP INTERVIEW', NUM(interview), 'user', 'Proses', 'perlu jadwal', 'orange')}
      ${kpi('OFFERING', NUM(offering), 'award', 'Proses', 'negosiasi', 'purple')}
      ${kpi('DITERIMA', NUM(hired), 'check', 'Selesai', 'kandidat lolos', 'green')}
    </div>`
    + `<div class="cards-row">
      ${panel('Pipeline Rekrutmen', 'Jumlah kandidat per tahap.', `<div style="display:grid;gap:10px">${['Screening', 'Interview', 'Test Teknis', 'Offering', 'Diterima'].map(st => { const n = state.applicants.filter(a => a.stage === st).length; const pct = totalApp ? Math.round(n / totalApp * 100) : 0; return `<div><div class="listrow" style="padding:6px 0"><strong>${st}</strong><b>${n}</b></div><div class="progress"><i style="width:${pct}%"></i></div></div>`; }).join('')}</div>`)}
      ${panel('Lowongan Aktif', 'Posisi yang sedang dibuka.', `<div style="display:grid;gap:12px">${open.map(v => `<div><div class="listrow" style="padding:6px 0"><div><strong>${esc(v.title)}</strong><small>${esc(v.dept)} · ${esc(v.location)}</small></div>${badge(v.status)}</div><div class="progress"><i style="width:${Math.min(100, Math.round(v.applicants / 30 * 100))}%"></i></div></div>`).join('') || '<div class="muted">Belum ada lowongan dibuka.</div>'}</div>`, `<button class="link" data-action="goto:job-vacancies">Kelola →</button>`)}
      ${panel('Pelamar Terbaru', 'Kandidat yang baru masuk.', state.applicants.slice(0, 5).map(a => `<div class="listrow"><span class="avatar-sm p${(a.id.charCodeAt(a.id.length - 1) % 6) + 1}">${initials(a.name)}</span><div style="flex:1"><strong>${esc(a.name)}</strong><small>${esc((vac(a.vacancy) || {}).title || '')} · ${a.stage}</small></div>${badge(a.status)}</div>`).join(''))}
    </div>`
    + panel('Lowongan Kerja', 'Daftar lowongan dan jumlah pelamar.', searchBar() + table(['Kode', 'Lowongan', 'Departemen', 'Tipe', 'Pelamar', 'Ditutup', 'Status'], filterRows(state.vacancies.map(v => [v.code, `<b>${esc(v.title)}</b>`, esc(v.dept), esc(v.type), NUM(v.applicants), fmtDate(v.closing), badge(v.status)]))))
    + `<p class="footnote">Data pelamar adalah simulasi. Portal publik tidak terhubung ke sistem eksternal.</p>`;
}
function attendanceToday() {
  const rows = state.attendanceToday.map(a => {
    const e = emp(a.emp);
    return [avatarCell(e), esc(a.shift), a.in === '-' ? '—' : a.in, a.out === '-' ? '—' : a.out, badge(a.status), esc(a.location), `<button class="link" data-action="detail:attendance:${a.emp}">Detail</button>`];
  });
  return header('Absensi Hari Ini', 'Senin, 7 Desember 2026 · clock in/out simulasi dengan validasi lokasi dan shift.',
    `<button class="btn primary" data-action="add:correction">${icon('edit')}Koreksi Absensi</button>`)
    + `<div class="kpis">
      ${kpi('HADIR', NUM(presentCount()), 'check', 'Tepat waktu', 'termasuk dinas luar', 'green')}
      ${kpi('TERLAMBAT', NUM(attendanceCount('Terlambat')), 'timer', '> 08:15', 'perlu tindak lanjut', 'orange')}
      ${kpi('CUTI / IZIN', NUM(attendanceCount('Cuti') + attendanceCount('Izin')), 'calendar', 'Terdata', 'pengajuan disetujui', 'purple')}
      ${kpi('SAKIT', NUM(attendanceCount('Sakit')), 'heart', 'Dokumen', 'surat dokter', 'red')}
      ${kpi('DINAS LUAR', NUM(attendanceCount('Dinas Luar')), 'map-pin', 'Site', 'lokasi terverifikasi')}
    </div>`
    + panel('Daftar Kehadiran', 'Klik detail untuk melihat riwayat singkat karyawan.', searchBar() + table(['Karyawan', 'Shift', 'Masuk', 'Keluar', 'Status', 'Lokasi', 'Aksi'], filterRows(rows)))
    + `<p class="footnote">Jam dan status bersifat ilustrasi. Pada sistem produksi, absensi akan berasal dari perangkat/mesin absensi dengan validasi lokasi.</p>`;
}

function leaveCalendar() {
  const year = 2026, month = 11;
  const first = new Date(year, month, 1);
  const offset = (first.getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const prevDays = new Date(year, month, 0).getDate();
  const cells = [];
  for (let i = offset - 1; i >= 0; i--) cells.push({ day: prevDays - i, other: true, iso: null });
  for (let d = 1; d <= daysInMonth; d++) {
    const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    cells.push({ day: d, other: false, iso });
  }
  let extra = 1;
  while (cells.length % 7 !== 0) cells.push({ day: extra++, other: true, iso: null });
  const typeClass = t => /Sakit/.test(t) ? 'sakit' : /Izin/.test(t) ? 'izin' : /Lembur/.test(t) ? 'lembur' : 'cuti';
  const grid = cells.map(c => {
    if (c.other) return `<div class="cal-day other"><div class="dnum">${c.day}</div></div>`;
    const events = state.leaves.filter(l => l.start <= c.iso && c.iso <= l.end && l.status !== 'Ditolak')
      .map(l => `<button class="calevent ${typeClass(l.type)}" data-action="detail:leave:${l.no}" title="${esc(emp(l.emp).name)} — ${esc(l.type)}">${esc(emp(l.emp).name)}</button>`);
    const hol = state.holidays.filter(h => h.date === c.iso && h.status === 'Aktif').map(h => `<span class="calevent lembur" title="${esc(h.name)}">${esc(h.name)}</span>`);
    return `<div class="cal-day ${c.iso === TODAY ? 'today' : ''}"><div class="dnum">${c.day}</div>${events.join('')}${hol.join('')}</div>`;
  }).join('');
  return header('Kalender Cuti', 'Kalender cuti dan hari libur Desember 2026 (simulasi).',
    `<select class="period"><option>Desember 2026</option><option>November 2026</option></select><button class="btn primary" data-action="add:leave">${icon('plus')}Ajukan Cuti</button>`)
    + panel('Kalender Desember 2026', 'Klik nama karyawan pada kalender untuk melihat detail pengajuan.',
      `<div class="toolbar"><div class="legend" style="justify-content:flex-start"><span><b style="background:var(--ok-tx)"></b>Cuti</span><span><b style="background:var(--warn-tx)"></b>Izin</span><span><b style="background:var(--bad-tx)"></b>Sakit</span><span><b style="background:var(--purple-tx)"></b>Libur</span></div></div><div class="cal"><div class="cal-week">${['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map(d => `<div>${d}</div>`).join('')}</div><div class="cal-grid">${grid}</div></div>`)
    + `<p class="footnote">Kalender hanya menampilkan pengajuan simulasi yang tidak ditolak.</p>`;
}
function orgStructure() {
  const director = `<div class="org-top"><div class="org-card head"><b>Direktur Utama</b><small>CV Teknologi Berjaya</small></div></div>`;
  const cards = state.departments.map(d => {
    const members = state.employees.filter(e => e.dept === d.name);
    return `<div class="org-unit"><div class="org-unit-head"><b>${esc(d.name)}</b><small>Kepala: ${esc(d.head)} · ${members.length} anggota</small></div><div class="org-unit-body">${members.map(e => `<span class="chip">${esc(initials(e.name))} · ${esc(e.name)}</span>`).join('') || '<span class="muted">Belum ada anggota</span>'}</div></div>`;
  }).join('');
  return header('Struktur Organisasi', 'Hierarki departemen dan anggota tim (simulasi).',
    `<button class="btn" data-action="goto:approval-hierarchy">${icon('git-branch')}Hierarki Persetujuan</button>`)
    + `<div class="statline"><div class="mini">Departemen<b>${state.departments.length}</b><small>unit organisasi</small></div><div class="mini">Divisi<b>${divisionNames().length}</b><small>${esc(divisionNames().join(', '))}</small></div><div class="mini">Total Karyawan<b>${state.employees.length}</b><small>aktif</small></div><div class="mini">Rasio Span<b>1 : ${(state.employees.length / state.departments.length).toFixed(1)}</b><small>rata-rata per departemen</small></div></div>`
    + director
    + panel('Departemen & Anggota', 'Kepala departemen dan anggota yang terdaftar.', `<div class="org-grid">${cards}</div>`)
    + `<p class="footnote">Struktur ini adalah representasi sederhana. Pada implementasi produksi, hierarki mengikuti data jabatan dan aturan approval.</p>`;
}
function selectionPipeline() {
  const stages = ['Screening', 'Interview', 'Test Teknis', 'Offering', 'Diterima', 'Ditolak'];
  const panels = stages.map(st => {
    const list = state.applicants.filter(a => a.stage === st);
    return panel(st + ` <span class="badge gray">${list.length}</span>`, '',
      list.length ? list.map(a => `<div class="listrow"><span class="avatar-sm p${(a.id.charCodeAt(a.id.length - 1) % 6) + 1}">${initials(a.name)}</span><div style="flex:1"><strong>${esc(a.name)}</strong><small>${esc((vac(a.vacancy) || {}).title || '')} · Skor ${a.score}</small></div>${st === 'Ditolak' ? badge('Ditolak') : `<button class="link" data-action="detail:applicant:${a.id}">Detail</button>`}</div>`).join('') : '<div class="muted" style="padding:8px 0">Tidak ada kandidat.</div>',
      `<button class="link" data-action="goto:applicants">Semua →</button>`);
  }).join('');
  return header('Tahapan Seleksi', 'Pipeline rekrutmen sederhana — pendaftaran mandiri dan kelanjutan tahapan seleksi.',
    `<button class="btn primary" data-action="add:applicant">${icon('plus')}Tambah Pelamar</button>`)
    + panel('Ringkasan Pipeline', 'Jumlah kandidat per tahap seleksi.', `<div class="statline">${stages.map(st => `<div class="mini">${st}<b>${state.applicants.filter(a => a.stage === st).length}</b><small>kandidat</small></div>`).join('')}</div>`)
    + `<div class="grid3">${panels}</div>`
    + `<p class="footnote">Tahapan seleksi bersifat manual. Tidak ada tes online otomatis atau AI screening pada MVP.</p>`;
}

function payslipHTML(e, period) {
  const p = payrollFor(e, period);
  return `<div class="payslip">
    <div class="payslip-head"><div><h3>SLIP GAJI KARYAWAN</h3><div class="muted">Periode ${esc(period)}</div><div class="muted">CV Teknologi Berjaya</div></div><img src="assets/logo-tekber.png" alt="TekBer"></div>
    <div class="payslip-meta">
      <div><span>Nama Karyawan</span><b>${esc(e.name)}</b></div>
      <div><span>NIK / ID</span><b>${esc(e.id)}</b></div>
      <div><span>Jabatan</span><b>${esc(e.position)}</b></div>
      <div><span>Departemen</span><b>${esc(e.dept)}</b></div>
      <div><span>Bank</span><b>${esc(e.bank)}</b></div>
      <div><span>Status</span><b>${esc(e.type)}</b></div>
    </div>
    <div class="payslip-cols">
      <div><div class="panel-title">Pendapatan</div><table class="payslip-table"><thead><tr><th>Komponen</th><th>Nominal</th></tr></thead><tbody>
        <tr><td>Gaji Pokok</td><td>${FMT(p.base)}</td></tr>
        <tr><td>Tunjangan Jabatan &amp; Tetap</td><td>${FMT(p.allow)}</td></tr>
        <tr><td><b>Total Bruto</b></td><td><b>${FMT(p.gross)}</b></td></tr>
      </tbody></table></div>
      <div><div class="panel-title">Potongan</div><table class="payslip-table"><thead><tr><th>Komponen</th><th>Nominal</th></tr></thead><tbody>
        <tr><td>BPJS Kesehatan &amp; Ketenagakerjaan</td><td>${FMT(p.bpjs)}</td></tr>
        <tr><td>PPh 21 (estimasi)</td><td>${FMT(p.pph)}</td></tr>
        <tr><td><b>Total Potongan</b></td><td><b>${FMT(p.deduction)}</b></td></tr>
      </tbody></table></div>
    </div>
    <div class="payslip-total"><span>GAJI BERSIH (TAKE HOME PAY)</span><b>${FMT(p.net)}</b></div>
    <p class="footnote">Slip gaji ini adalah simulasi presentasi. Nominal pajak dan BPJS bersifat estimasi dan bukan perhitungan resmi.</p>
  </div>`;
}
function payslipPage() {
  const rows = state.employees.map(e => {
    const p = payrollFor(e, payPeriod);
    return [avatarCell(e), esc(payPeriod), FMT(p.gross), FMT(p.deduction), `<b>${FMT(p.net)}</b>`, badge(p.status), `<button class="link" data-action="detail:payslip:${e.id}">Lihat Slip</button>`];
  });
  return header('Slip Gaji', 'Slip gaji simulasi per karyawan. Transfer gaji dilakukan manual di luar aplikasi.',
    `<button class="btn primary" data-action="process-payroll">${icon('calculator')}Hitung Gaji</button>`)
    + panel('Daftar Slip Gaji', 'Pilih periode lalu buka slip karyawan.',
      `<div class="toolbar"><div class="toolbar-right">${icon('calendar')}<select class="period" id="payslipPeriod">${options(['Desember 2026', 'November 2026', 'Oktober 2026'], payPeriod)}</select></div><div class="toolbar-right"><button class="btn small" data-action="print">${icon('printer')}Cetak</button></div></div>`
      + table(['Karyawan', 'Periode', 'Bruto', 'Potongan', 'Netto', 'Status', 'Aksi'], rows))
    + `<p class="footnote">Pada MVP, tidak ada transfer otomatis atau integrasi API perbankan. Finance melakukan pembayaran manual dan konfirmasi.</p>`;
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
  return header('Employee Self Service', 'Portal karyawan: kehadiran, cuti, lembur, timesheet, dan slip gaji.',
    `<select class="period" id="essEmployee">${empOptions(essEmp)}</select>`)
    + `<div class="ess-head"><div class="avatar-lg">${initials(e.name)}</div><div><h2>${esc(e.name)}</h2><p>${esc(e.position)} · ${esc(e.dept)} · ${esc(e.id)}</p></div><div class="ess-spacer"></div><div style="text-align:right"><div class="muted">Sisa Cuti</div><b style="font-size:18px;color:var(--blue)">${remain} hari</b></div></div>`
    + `<div class="kpis">
      ${kpi('SISA CUTI', remain + ' hari', 'calendar', 'dari ' + bal.quota, 'kuota tahunan', 'green')}
      ${kpi('HADIR BULAN INI', rec.hadir + ' hari', 'clock', rec.telat + ' terlambat', 'November 2026')}
      ${kpi('LEMBUR', NUM(myOt) + ' jam', 'timer', 'Total', 'pengajuan & disetujui', 'purple')}
      ${kpi('SLIP GAJI', short(p.net), 'wallet', p.status, 'periode November')}
      ${kpi('PENGAJUAN SAYA', NUM(myLeaves.length), 'clipboard', 'cuti & izin', 'total pengajuan', 'orange')}
    </div>`
    + `<div class="grid2">
      ${panel('Riwayat Kehadiran', '5 hari terakhir (simulasi).', table(['Tanggal', 'Masuk', 'Keluar', 'Status', 'Lokasi'], att.map(a => [fmtDate(a.date), a.in === '-' ? '—' : a.in, a.out === '-' ? '—' : a.out, badge(a.status), esc(a.location)])))}
      ${panel('Pengajuan Cuti & Izin', 'Status pengajuan milik karyawan.', myLeaves.length ? table(['Jenis', 'Periode', 'Hari', 'Status'], myLeaves.map(l => [esc(l.type), fmtDate(l.start) + ' – ' + fmtDate(l.end), l.days, badge(l.status)])) : '<div class="muted">Belum ada pengajuan.</div>', `<button class="link" data-action="add:leave">Ajukan →</button>`)}
    </div>`
    + `<div class="grid2">
      ${panel('Slip Gaji Terakhir', 'Periode November 2026.', `<div class="statline"><div class="mini">Bruto<b>${FMT(p.gross)}</b></div><div class="mini">Potongan<b>${FMT(p.deduction)}</b></div><div class="mini">Netto<b>${FMT(p.net)}</b><small>Take home pay</small></div></div><button class="btn primary" data-action="detail:payslip:${e.id}">${icon('file')}Lihat Slip Gaji</button>`)}
      ${panel('Pengumuman', 'Informasi terbaru dari HRD.', anns.map(a => `<div class="listrow"><span class="square-icon">${icon('megaphone')}</span><div style="flex:1"><strong>${esc(a.title)}</strong><small>${esc(a.category)} · ${fmtDate(a.date)}</small></div><button class="link" data-action="detail:announcement:${a.id}">Baca</button></div>`).join(''))}
    </div>`
    + panel('Aksi Cepat Karyawan', '', `<div class="quickgrid">${[
      ['calendar', 'Ajukan Cuti', 'add:leave'],
      ['timer', 'Ajukan Lembur', 'add:overtime'],
      ['clipboard', 'Isi Timesheet', 'add:timesheet'],
      ['file', 'Unduh Slip Gaji', 'detail:payslip:' + e.id],
      ['megaphone', 'Pengumuman', 'goto:announcements'],
      ['user', 'Profil Saya', 'detail:employee:' + e.id]
    ].map(([ic, label, action]) => `<button class="quickbtn" data-action="${action}"><span class="square-icon">${icon(ic)}</span>${label}</button>`).join('')}</div>`)
    + `<p class="footnote">Portal karyawan adalah simulasi. PWA/responsive menjadi pendekatan awal pada implementasi produksi.</p>`;
}

function careersPortal() {
  const open = openVacancies();
  return header('Portal Lowongan Publik', 'Halaman simulasi portal rekrutmen publik untuk melihat lowongan, melamar, dan mengecek status seleksi.',
    `<button class="btn" data-action="check-status">${icon('search')}Cek Status Lamaran</button><button class="btn primary" data-action="add:applicant">${icon('plus')}Lamar Sekarang</button>`)
    + `<div class="hero"><h2>Bergabung dengan TekBer</h2><p>Kami membangun solusi engineering dan automation. Temukan posisi yang sesuai dengan keahlian Anda dan ikuti proses seleksi secara transparan melalui portal ini.</p><div class="hero-tags"><span>Engineering</span><span>Finance & Tax</span><span>Produksi</span><span>People & Culture</span><span>Full-time · Kontrak</span></div></div>`
    + `<div class="statline"><div class="mini">Lowongan Dibuka<b>${open.length}</b><small>posisi tersedia</small></div><div class="mini">Total Pelamar<b>${state.applicants.length}</b><small>data simulasi</small></div><div class="mini">Kandidat Diterima<b>${state.applicants.filter(a => a.stage === 'Diterima').length}</b><small>proses selesai</small></div><div class="mini">Lokasi Kerja<b>${state.locations.filter(l => l.status === 'Aktif').length}</b><small>lokasi aktif</small></div></div>`
    + panel('Lowongan Tersedia', 'Klik lamar untuk mengisi formulir pendaftaran simulasi.',
      `<div class="vacancy-grid">${open.map(v => `<div class="vacancy"><h3>${esc(v.title)}</h3><div class="muted">${esc(v.code)} · ${esc(v.dept)}</div><div class="vmeta"><span>${esc(v.type)}</span><span>${esc(v.location)}</span><span>Ditutup ${fmtDate(v.closing)}</span><span>${v.applicants} pelamar</span></div><button class="btn primary small" data-action="apply:${v.code}">${icon('arrow-right')}Lamar Posisi Ini</button></div>`).join('') || '<div class="muted">Belum ada lowongan dibuka.</div>'}</div>`)
    + `<div class="grid2">
      ${panel('Alur Pendaftaran', 'Langkah sederhana pada portal publik.', `<div class="timeline">${[['Pilih lowongan', 'Lihat detail posisi dan kualifikasi.'], ['Isi formulir', 'Lengkapi data diri dan kontak.'], ['Unggah dokumen', 'CV dan dokumen pendukung (simulasi).'], ['Bukti pendaftaran', 'Nomor pendaftaran ditampilkan.'], ['Cek status', 'Pantau tahapan seleksi berikutnya.']].map(([t, d], i) => `<div class="titem"><b>${t}</b><small>Langkah ${i + 1}</small><p>${d}</p></div>`).join('')}</div>`)}
      ${panel('Kontak & Informasi', 'Pertanyaan seputar rekrutmen.', `<div class="listrow"><span class="square-icon">${icon('mail')}</span><div style="flex:1"><strong>rekrutmen@tekber.co.id</strong><small>Email rekrutmen (simulasi)</small></div></div><div class="listrow"><span class="square-icon">${icon('phone')}</span><div style="flex:1"><strong>021-5550-1234</strong><small>Senin–Jumat, 08.00–17.00 WIB</small></div></div><div class="listrow"><span class="square-icon">${icon('map-pin')}</span><div style="flex:1"><strong>Jakarta · Cikarang · Surabaya</strong><small>Lokasi penempatan</small></div></div><div class="notice warning">Portal ini hanya simulasi. Data pelamar disimpan di browser lokal dan tidak dikirim ke mana pun.</div>`)}
    </div>`
    + `<p class="footnote">Pada MVP, portal publik terhubung dengan data pelamar internal secara simulasi. Unggah dokumen dan verifikasi email belum tersedia.</p>`;
}

/* ------------------------------------------------------------ list pages */
const LIST_BUILDERS = {};
function listView(id) {
  const b = LIST_BUILDERS[id];
  if (!b) return dashboard();
  const def = b();
  let actions = def.actions || '';
  if (def.add) actions += `<button class="btn primary" data-action="add:${def.add.kind}">${icon('plus')}${def.add.label}</button>`;
  if (!actions) actions = '<span class="demo-watermark">Data simulasi untuk presentasi</span>';
  let html = header(def.title, def.sub, actions);
  if (def.stats) html += `<div class="statline">${def.stats.map(s => `<div class="mini">${s.label}<b>${s.value}</b>${s.sub ? `<small>${s.sub}</small>` : ''}</div>`).join('')}</div>`;
  html += panel(def.panelTitle || def.title, def.panelSub || 'Gunakan pencarian untuk memfilter data simulasi.', searchBar(def.extraToolbar) + table(def.cols, filterRows(def.rows)));
  if (def.note) html += `<p class="footnote">${def.note}</p>`;
  return html;
}

Object.assign(LIST_BUILDERS, {
  accounts: () => {
    const a = state.accounts || { users: [], unlinked: [] };
    const btn = (cmd, id, label) => `<button class="link" data-action="${cmd}-account:${id}">${label}</button>`;
    return {
      title: 'Akun & Hak Akses', sub: 'Akun login dan role pengguna.',
      cols: ['Nama', 'Email', 'Role', 'Aksi'],
      rows: [
        ...a.users.map(u => [`<b>${esc(u.name)}</b>`, esc(u.email), badge(u.role, 'gray'), btn('edit', u.id, 'Ubah') + ' · ' + btn('disable', u.id, 'Nonaktifkan')]),
        ...a.unlinked.map(e => [`<b>${esc(e.name)}</b>`, esc(e.email), badge('Belum punya akun', 'orange'), btn('add', e.id, 'Buat akun')])
      ]
    };
  },
  'audit-log': () => ({
    title: 'Audit Log', sub: '200 perubahan data terakhir.',
    cols: ['Waktu', 'Pengguna', 'Aksi', 'Data', 'Perubahan'],
    rows: (state.auditLogs || []).map(l => [
      esc(new Date(l.created_at).toLocaleString('id-ID')), esc(l.user?.name || '—'), esc(l.action),
      `<b>${esc(l.label)}</b><br><span class="muted">${esc(l.subject_type)}</span>`,
      Object.entries(l.changes).map(([k, v]) => `${esc(k)}: ${esc(v.lama ?? '—')} → ${esc(v.baru ?? '—')}`).join('<br>')
    ])
  }),
  'employee-directory': () => ({
    title: 'Direktori Karyawan', sub: 'Profil, kontrak, dokumen, dan riwayat kerja karyawan dalam satu direktori.',
    cols: ['Karyawan', 'Departemen', 'Jabatan', 'Tipe', 'Bergabung', 'Status', 'Aksi'],
    rows: state.employees.map(e => [avatarCell(e), esc(e.dept), esc(e.position), badge(e.type), fmtDate(e.join), badge(e.status), detailBtn('employee', e.id)]),
    add: { kind: 'employee', label: 'Tambah Karyawan' },
    stats: [
      { label: 'Total', value: state.employees.length, sub: 'karyawan' },
      { label: 'Tetap', value: state.employees.filter(e => e.type === 'Tetap').length, sub: 'karyawan' },
      { label: 'Kontrak', value: state.employees.filter(e => e.type === 'Kontrak').length, sub: 'karyawan' },
      { label: 'Magang', value: state.employees.filter(e => e.type === 'Magang').length, sub: 'karyawan' }
    ],
    note: 'Direktori hanya menampilkan data simulasi. Data pribadi pada implementasi produksi dibatasi sesuai kewenangan.'
  }),
  'employee-contracts': () => ({
    title: 'Kontrak Kerja', sub: 'Status kontrak, tanggal mulai, dan masa berlaku setiap karyawan.',
    cols: ['Karyawan', 'Tipe Kontrak', 'Mulai', 'Berakhir', 'Sisa Hari', 'Status', 'Aksi'],
    rows: state.employees.map(e => {
      const d = daysLeft(e.contractEnd);
      const st = e.contractEnd === '-' ? 'Permanen' : (d <= 90 ? 'Akan Berakhir' : 'Aktif');
      return [avatarCell(e), badge(e.type), fmtDate(e.join), e.contractEnd === '-' ? '—' : fmtDate(e.contractEnd), e.contractEnd === '-' ? '—' : d + ' hari', badge(st), detailBtn('employee', e.id)];
    }),
    actions: `<button class="btn" data-action="goto:employee-onboarding">${icon('user-plus')}Penerimaan</button>`,
    stats: [{ label: 'Akan Berakhir', value: expiringEmployees().length, sub: '≤ 90 hari' }, { label: 'Kontrak', value: state.employees.filter(e => e.type === 'Kontrak').length, sub: 'karyawan' }],
    note: 'Kontrak berakhir ≤ 90 hari perlu ditindaklanjuti HRD untuk perpanjangan atau pengakhiran.'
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
    rows: state.jobdesc.map(j => [`<b>${esc(j.title)}</b>`, esc(j.dept), esc(j.summary || '—'), esc(j.qualification || '—'), badge(j.status), editBtn('jobdesc', j._id)])
  }),
  'approval-hierarchy': () => ({
    title: 'Hierarki Persetujuan', sub: 'Alur persetujuan pengajuan lintas modul HRIS.',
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
  'leave-requests': () => ({
    title: 'Pengajuan Cuti & Izin', sub: 'Semua pengajuan cuti, izin, dan sakit beserta statusnya.',
    cols: ['No. Pengajuan', 'Karyawan', 'Jenis', 'Periode', 'Hari', 'Diajukan', 'Status', 'Aksi'],
    rows: state.leaves.map(l => [`<b>${esc(l.no)}</b>`, avatarCell(emp(l.emp)), esc(l.type), fmtDate(l.start) + ' – ' + fmtDate(l.end), l.days, fmtDate(l.requested), badge(l.status), detailBtn('leave', l.no)]),
    add: { kind: 'leave', label: 'Ajukan Cuti' },
    stats: [{ label: 'Menunggu', value: state.leaves.filter(l => l.status === 'Menunggu').length, sub: 'pengajuan' }, { label: 'Disetujui', value: state.leaves.filter(l => l.status === 'Disetujui').length, sub: 'pengajuan' }],
    note: 'Pengajuan cuti pada MVP disetujui manual melalui modul persetujuan.'
  }),
  'leave-balance': () => ({
    title: 'Saldo Cuti', sub: 'Kuota, pemakaian, dan sisa cuti tahunan karyawan.',
    cols: ['Karyawan', 'Kuota', 'Terpakai', 'Menunggu', 'Sisa', 'Status'],
    rows: state.balances.map(b => {
      const remain = Math.max(0, b.quota - b.used - b.pending);
      return [avatarCell(emp(b.emp)), b.quota + ' hari', b.used + ' hari', b.pending + ' hari', `<b>${remain} hari</b>`, badge(remain > 3 ? 'Aman' : 'Menipis', remain > 3 ? 'green' : 'orange')];
    }),
    stats: [{ label: 'Total Kuota', value: state.balances.reduce((s, b) => s + b.quota, 0), sub: 'hari' }, { label: 'Terpakai', value: state.balances.reduce((s, b) => s + b.used, 0), sub: 'hari' }, { label: 'Menunggu', value: state.balances.reduce((s, b) => s + b.pending, 0), sub: 'hari' }],
    note: 'Perhitungan saldo cuti bersifat sederhana: kuota − terpakai − menunggu.'
  }),
  'leave-types': () => ({
    title: 'Jenis Cuti', sub: 'Kategori cuti, durasi, sifat berbayar, dan dokumen wajib.',
    cols: ['Jenis Cuti', 'Durasi', 'Berbayar', 'Dokumen', 'Status'],
    rows: state.leaveTypes.map(t => [`<b>${esc(t.name)}</b>`, esc(t.duration), badge(t.paid, 'green'), esc(t.doc), badge(t.status)]),
    stats: [{ label: 'Jenis Aktif', value: state.leaveTypes.filter(t => t.status === 'Aktif').length, sub: 'kategori' }]
  }),
  'leave-approval': () => {
    const pend = state.leaves.filter(l => l.status === 'Menunggu');
    return {
      title: 'Persetujuan Cuti', sub: 'Antrean pengajuan cuti yang menunggu persetujuan atasan/HRD.',
      cols: ['No. Pengajuan', 'Karyawan', 'Jenis', 'Periode', 'Hari', 'Alasan', 'Aksi'],
      rows: pend.map(l => [`<b>${esc(l.no)}</b>`, avatarCell(emp(l.emp)), esc(l.type), fmtDate(l.start) + ' – ' + fmtDate(l.end), l.days, esc(l.reason), rowActions('leave', l.no)]),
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
    title: 'Pengajuan Lembur', sub: 'Pengajuan lembur beserta alasan dan status persetujuan.',
    cols: ['No. Lembur', 'Karyawan', 'Tanggal', 'Jam', 'Alasan', 'Status', 'Aksi'],
    rows: state.overtimes.map(o => [`<b>${esc(o.no)}</b>`, avatarCell(emp(o.emp)), fmtDate(o.date), o.hours + ' jam', esc(o.reason), badge(o.status), detailBtn('overtime', o.no)]),
    add: { kind: 'overtime', label: 'Ajukan Lembur' },
    stats: [{ label: 'Total Jam', value: NUM(state.overtimes.reduce((s, o) => s + o.hours, 0)), sub: 'jam' }, { label: 'Menunggu', value: state.overtimes.filter(o => o.status === 'Menunggu').length, sub: 'pengajuan' }],
    note: 'Perhitungan upah lembur belum dihitung otomatis pada MVP; rekap lembur bersifat informatif.'
  }),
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
  'overtime-recap': () => {
    const map = {};
    state.overtimes.filter(o => o.status === 'Disetujui').forEach(o => { map[o.emp] = (map[o.emp] || 0) + o.hours; });
    const rows = Object.entries(map).map(([id, hours]) => [avatarCell(emp(id)), NUM(hours) + ' jam', state.overtimes.filter(o => o.emp === id).length + ' pengajuan', badge('Disetujui', 'green')]);
    return {
      title: 'Rekap Lembur', sub: 'Akumulasi jam lembur yang disetujui per karyawan.',
      cols: ['Karyawan', 'Total Jam Disetujui', 'Pengajuan', 'Status'],
      rows,
      stats: [{ label: 'Total Jam', value: NUM(Object.values(map).reduce((s, v) => s + v, 0)), sub: 'jam disetujui' }, { label: 'Karyawan', value: Object.keys(map).length, sub: 'terlibat' }],
      note: 'Rekap hanya menghitung pengajuan berstatus Disetujui. Perhitungan tarif lembur belum tersedia.'
    };
  }
});

Object.assign(LIST_BUILDERS, {
  'salary-components': () => ({
    title: 'Komponen Gaji', sub: 'Komponen pendapatan dan potongan yang dipakai pada perhitungan gaji.',
    cols: ['Komponen', 'Tipe', 'Besaran', 'Kena Pajak', 'Status'],
    rows: state.components.map(c => [`<b>${esc(c.name)}</b>`, badge(c.type, c.type === 'Earning' ? 'green' : 'red'), esc(c.amount), esc(c.taxable), badge(c.status)]),
    stats: [{ label: 'Pendapatan', value: state.components.filter(c => c.type === 'Earning').length, sub: 'komponen' }, { label: 'Potongan', value: state.components.filter(c => c.type === 'Deduction').length, sub: 'komponen' }],
    note: 'Komponen gaji bersifat konfigurasi simulasi. Perhitungan pajak dan BPJS pada MVP hanya estimasi.'
  }),
  'salary-periods': () => ({
    title: 'Periode Penggajian', sub: 'Periode payroll, tanggal bayar, dan status proses.',
    cols: ['Periode', 'Tanggal Bayar', 'Jumlah Karyawan', 'Status'],
    rows: state.periods.map(p => [`<b>${esc(p.period)}</b>`, fmtDate(p.payDate), state.employees.length, badge(p.status)]),
    actions: `<button class="btn primary" data-action="process-payroll">${icon('calculator')}Hitung Periode</button>`,
    note: 'Status payroll berubah dari Draft menjadi Dibayar setelah Finance mengonfirmasi pembayaran manual.'
  }),
  'salary-calc': () => {
    const pt = payrollTotals(payPeriod);
    return {
      title: 'Perhitungan Gaji', sub: 'Simulasi perhitungan gaji bruto, potongan, dan netto per karyawan.',
      cols: ['Karyawan', 'Gaji Pokok', 'Tunjangan', 'Bruto', 'Potongan', 'Netto', 'Status', 'Aksi'],
      rows: state.employees.map(e => { const p = payrollFor(e, payPeriod); return [avatarCell(e), FMT(p.base), FMT(p.allow), FMT(p.gross), FMT(p.deduction), `<b>${FMT(p.net)}</b>`, badge(p.status), detailBtn('payslip', e.id)]; }),
      actions: `<button class="btn primary" data-action="process-payroll">${icon('calculator')}Proses Payroll</button>`,
      stats: [{ label: 'Periode', value: payPeriod, sub: 'aktif' }, { label: 'Total Bruto', value: FMT(pt.gross), sub: 'simulasi' }, { label: 'Total Netto', value: FMT(pt.net), sub: pt.count + ' karyawan' }],
      note: 'Perhitungan memakai formula tetap dan data simulasi. Tidak menggantikan perhitungan payroll resmi.'
    };
  },
  'salary-adjustments': () => ({
    title: 'Penyesuaian Gaji', sub: 'Tunjangan, bonus, dan potongan tambahan pada periode berjalan.',
    cols: ['No. Penyesuaian', 'Karyawan', 'Komponen', 'Nominal', 'Alasan', 'Status', 'Aksi'],
    rows: state.adjustments.map(a => [`<b>${esc(a.id)}</b>`, avatarCell(emp(a.emp)), esc(a.component), a.amount < 0 ? `<span class="neg">${FMT(a.amount)}</span>` : FMT(a.amount), esc(a.reason), badge(a.status), a.status === 'Menunggu' ? rowActions('adjustment', a.id) : '—']),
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
    state.employees.forEach(e => ['November 2026', 'Oktober 2026'].forEach(p => { const d = payrollFor(e, p); rows.push([avatarCell(e), esc(p), FMT(d.gross), FMT(d.deduction), `<b>${FMT(d.net)}</b>`, badge('Dibayar', 'green')]); }));
    return {
      title: 'Riwayat Gaji', sub: 'Riwayat pembayaran gaji karyawan per periode (simulasi).',
      cols: ['Karyawan', 'Periode', 'Bruto', 'Potongan', 'Netto', 'Status'],
      rows,
      extraToolbar: `<button class="btn small" data-action="export:salary-history">${icon('download')}CSV</button>`,
      stats: [{ label: 'Periode Tersedia', value: 2, sub: 'bulan' }, { label: 'Total Baris', value: rows.length, sub: 'catatan' }],
      note: 'Riwayat bersifat ilustratif dan menggunakan formula payroll yang sama dengan periode berjalan.'
    };
  }
});

Object.assign(LIST_BUILDERS, {
  'job-vacancies': () => ({
    title: 'Lowongan Kerja', sub: 'Lowongan yang dibuka, pelamar, dan tanggal penutupan.',
    cols: ['Kode', 'Lowongan', 'Departemen', 'Tipe', 'Lokasi', 'Pelamar', 'Ditutup', 'Status', 'Aksi'],
    rows: state.vacancies.map(v => [`<b>${esc(v.code)}</b>`, esc(v.title), esc(v.dept), esc(v.type), esc(v.location), NUM(v.applicants), fmtDate(v.closing), badge(v.status), detailBtn('vacancy', v.code)]),
    add: { kind: 'vacancy', label: 'Buka Lowongan' },
    stats: [{ label: 'Dibuka', value: state.vacancies.filter(v => v.status === 'Dibuka').length, sub: 'lowongan' }, { label: 'Total Pelamar', value: NUM(state.vacancies.reduce((s, v) => s + v.applicants, 0)), sub: 'kandidat' }],
    note: 'Lowongan aktif juga tampil pada portal rekrutmen publik (simulasi).'
  }),
  'applicants': () => ({
    title: 'Pelamar', sub: 'Data pelamar, tahapan seleksi, dan skor penilaian.',
    cols: ['ID', 'Nama Kandidat', 'Lowongan', 'Email', 'Melamar', 'Tahap', 'Skor', 'Status', 'Aksi'],
    rows: state.applicants.map(a => [`<b>${esc(a.id)}</b>`, esc(a.name), esc((vac(a.vacancy) || {}).title || a.vacancy), esc(a.email), fmtDate(a.applied), badge(a.stage, 'purple'), a.score, badge(a.status), detailBtn('applicant', a.id)]),
    add: { kind: 'applicant', label: 'Tambah Pelamar' },
    stats: [{ label: 'Total', value: state.applicants.length, sub: 'pelamar' }, { label: 'Proses', value: state.applicants.filter(a => a.status === 'Proses').length, sub: 'kandidat' }, { label: 'Selesai', value: state.applicants.filter(a => a.status === 'Selesai').length, sub: 'kandidat' }],
    note: 'Pelamar dapat berasal dari input manual HRD atau portal publik simulasi.'
  }),
  'recruitment-history': () => ({
    title: 'Riwayat Rekrutmen', sub: 'Kandidat yang diterima, ditolak, dan sumber lamaran.',
    cols: ['Kandidat', 'Posisi', 'Kode Lowongan', 'Tanggal Gabung', 'Sumber', 'Status'],
    rows: state.recruitHistory.map(r => [`<b>${esc(r.candidate)}</b>`, esc(r.position), esc(r.vacancy), r.join === '-' ? '—' : fmtDate(r.join), esc(r.source), badge(r.status)])
  }),
  'announcements': () => ({
    title: 'Pengumuman', sub: 'Informasi HRD yang dipublikasikan ke karyawan.',
    cols: ['ID', 'Judul', 'Kategori', 'Tanggal', 'Penulis', 'Status', 'Aksi'],
    rows: state.announcements.map(a => [`<b>${esc(a.id)}</b>`, esc(a.title), badge(a.category, 'gray'), fmtDate(a.date), esc(a.author), badge(a.status), detailBtn('announcement', a.id)]),
    add: { kind: 'announcement', label: 'Buat Pengumuman' },
    stats: [{ label: 'Publikasi', value: state.announcements.filter(a => a.status === 'Publikasi').length, sub: 'pengumuman' }, { label: 'Draft', value: state.announcements.filter(a => a.status === 'Draft').length, sub: 'draft' }],
    note: 'Pengumuman tampil pada Employee Self Service. Distribusi email belum tersedia.'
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
    rows: state.leaves.map(l => [avatarCell(emp(l.emp)), esc(l.type), fmtDate(l.start) + ' – ' + fmtDate(l.end), l.days, badge(l.status)]),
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

function openForm(kind, prefill) {
  prefill = prefill || {};
  const depts = state.departments.map(d => d.name);
  const positions = state.positions.map(p => p.title);
  let title, body, label, handler;
  if (kind === 'employee') {
    return employeeForm();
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
      ${fld('Jumlah Hari', txt('days', 1, 'number', 'min="1" required'))}
      ${fld('Status Awal', sel('status', ['Menunggu'], 'Menunggu'))}
      ${fld('Alasan', `<textarea class="textarea" name="reason" required></textarea>`, true)}
    </div>`;
    handler = d => {
      const no = nextId('LV-2026-', state.leaves, 'no');
      const days = parseInt(d.days, 10) || 1;
      state.leaves.unshift({ no, emp: d.emp, type: d.type, start: d.start, end: d.end, days, reason: d.reason, requested: TODAY, status: 'Menunggu' });
      const bal = state.balances.find(b => b.emp === d.emp);
      if (bal) bal.pending += days;
      done('Pengajuan cuti ' + no + ' terkirim.');
    };
  } else if (kind === 'overtime') {
    title = 'Ajukan Lembur'; label = 'Kirim Pengajuan';
    body = `<div class="formgrid">
      ${fld('Karyawan', `<select class="select" name="emp">${empOptions(prefill.emp || 'EMP-001')}</select>`)}
      ${fld('Tanggal', txt('date', TODAY, 'date', 'required'))}
      ${fld('Jumlah Jam', txt('hours', 2, 'number', 'min="1" max="12" required'))}
      ${fld('Alasan / Pekerjaan', `<textarea class="textarea" name="reason" required></textarea>`, true)}
    </div>`;
    handler = d => {
      const no = nextId('OT-2026-', state.overtimes, 'no');
      state.overtimes.unshift({ no, emp: d.emp, date: d.date, hours: parseInt(d.hours, 10) || 0, reason: d.reason, status: 'Menunggu' });
      done('Pengajuan lembur ' + no + ' terkirim.');
    };
  } else if (kind === 'timesheet') {
    title = 'Isi Timesheet'; label = 'Simpan Timesheet';
    body = `<div class="formgrid">
      ${fld('Karyawan', `<select class="select" name="emp">${empOptions(prefill.emp || 'EMP-001')}</select>`)}
      ${fld('Tanggal', txt('date', TODAY, 'date', 'required'))}
      ${fld('Proyek', txt('project', 'PRJ-2026-001', 'text', 'required'))}
      ${fld('Jam Kerja', txt('hours', 8, 'number', 'min="1" max="24" required'))}
      ${fld('Aktivitas', `<textarea class="textarea" name="activity" required></textarea>`, true)}
    </div>`;
    handler = d => {
      const id = nextId('TS-2026-', state.timesheets, 'id');
      state.timesheets.unshift({ id, date: d.date, emp: d.emp, project: d.project, activity: d.activity, hours: parseInt(d.hours, 10) || 0, status: 'Menunggu' });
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
    title = 'Tambah Pelamar'; label = 'Simpan Pelamar';
    body = `<div class="formgrid">
      ${fld('Nama Lengkap', txt('name', '', 'text', 'required'))}
      ${fld('Lowongan', `<select class="select" name="vacancy">${vacOpts.map(v => { const [code, t] = v.split('|'); return `<option value="${code}" ${prefill.vacancy === code ? 'selected' : ''}>${esc(code)} — ${esc(t)}</option>`; }).join('')}</select>`)}
      ${fld('Email', txt('email', '', 'email', 'required'))}
      ${fld('Telepon', txt('phone', '', 'tel', 'required'))}
      ${fld('Sumber', sel('source', ['Portal Karier', 'Referensi Internal', 'Job Fair', 'LinkedIn']))}
      ${fld('Skor Awal', txt('score', 70, 'number', 'min="0" max="100"'))}
    </div>`;
    handler = d => {
      const id = nextId('APL-2026-', state.applicants, 'id');
      state.applicants.unshift({ id, name: d.name, vacancy: d.vacancy, email: d.email, phone: d.phone, applied: TODAY, stage: 'Screening', score: Number(d.score) || 0, status: 'Proses' });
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
      const id = nextId('ADJ-2026-', state.adjustments, 'id');
      state.adjustments.unshift({ id, emp: d.emp, component: d.component, amount: Number(d.amount) || 0, reason: d.reason, status: 'Menunggu' });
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
    return modal('Absensi — ' + esc(e.name), `<div class="formgrid">${info('Karyawan', esc(e.name))}${info('Shift', esc(a.shift))}${info('Masuk', a.in)}${info('Keluar', a.out)}${info('Status', badge(a.status))}${info('Lokasi', esc(a.location))}</div><div class="notice warning" style="margin-top:16px">Detail ini adalah simulasi absensi harian. Tidak ada data GPS nyata.</div>`);
  }
  if (type === 'leave') {
    const l = leave(id); if (!l) return toast('Pengajuan tidak ditemukan.');
    const e = emp(l.emp);
    return modal('Pengajuan ' + esc(l.no),
      `<div class="formgrid">${info('Karyawan', esc(e.name))}${info('Jenis', esc(l.type))}${info('Mulai', fmtDate(l.start))}${info('Selesai', fmtDate(l.end))}${info('Jumlah Hari', l.days + ' hari')}${info('Diajukan', fmtDate(l.requested))}${info('Status', badge(l.status))}${info('Alasan', esc(l.reason))}</div>`,
      l.status === 'Menunggu' ? `<button class="btn" data-action="reject:leave:${l.no}">Tolak</button><button class="btn primary" data-action="approve:leave:${l.no}">Setujui</button>` : '');
  }
  if (type === 'overtime') {
    const o = ot(id); if (!o) return toast('Pengajuan tidak ditemukan.');
    return modal('Lembur ' + esc(o.no),
      `<div class="formgrid">${info('Karyawan', esc(emp(o.emp).name))}${info('Tanggal', fmtDate(o.date))}${info('Jumlah Jam', o.hours + ' jam')}${info('Status', badge(o.status))}${info('Alasan', esc(o.reason))}</div>`,
      o.status === 'Menunggu' ? `<button class="btn" data-action="reject:overtime:${o.no}">Tolak</button><button class="btn primary" data-action="approve:overtime:${o.no}">Setujui</button>` : '');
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
  if (type === 'payslip') {
    const e = emp(id); if (!e.base) return toast('Slip gaji tidak tersedia untuk karyawan ini.');
    return modal('Slip Gaji — ' + esc(e.name), payslipHTML(e, payPeriod), `<button class="btn primary" data-action="print">${icon('printer')}Cetak Slip</button>`);
  }
  if (type === 'announcement') {
    const a = state.announcements.find(x => x.id === id); if (!a) return toast('Pengumuman tidak ditemukan.');
    return modal(esc(a.title), `<div class="formgrid">${info('ID', esc(a.id))}${info('Kategori', badge(a.category, 'gray'))}${info('Tanggal', fmtDate(a.date))}${info('Penulis', esc(a.author))}${info('Status', badge(a.status))}</div><div class="notice" style="margin-top:16px;line-height:1.7">${esc(a.content)}</div>`);
  }
  if (type === 'applicant') {
    const a = app(id); if (!a) return toast('Pelamar tidak ditemukan.');
    return modal('Pelamar — ' + esc(a.name),
      `<div class="formgrid">${info('ID', esc(a.id))}${info('Lowongan', esc((vac(a.vacancy) || {}).title || a.vacancy))}${info('Email', esc(a.email))}${info('Telepon', esc(a.phone))}${info('Melamar', fmtDate(a.applied))}${info('Skor', a.score)}${info('Tahap', badge(a.stage, 'purple'))}${info('Status', badge(a.status))}</div>`
      + `<div class="panel-title" style="margin:18px 0 8px">Ubah Tahap Seleksi</div><div class="row-actions" style="flex-wrap:wrap">${['Screening', 'Interview', 'Test Teknis', 'Offering', 'Diterima', 'Ditolak'].map(st => `<button class="btn mini ${st === a.stage ? 'primary' : ''}" data-action="stage:${a.id}:${st}">${st}</button>`).join('')}</div>`);
  }
  if (type === 'vacancy') {
    const v = vac(id); if (!v) return toast('Lowongan tidak ditemukan.');
    const apps = state.applicants.filter(a => a.vacancy === v.code);
    return modal('Lowongan — ' + esc(v.title),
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
    if (bal) {
      bal.pending = Math.max(0, bal.pending - l.days);
      if (status === 'Disetujui') bal.used += l.days;
    }
    l.status = status;
  } else if (kind === 'overtime') {
    const o = ot(id); if (!o || o.status !== 'Menunggu') return toast('Pengajuan sudah diproses.');
    o.status = status;
  } else if (kind === 'timesheet') {
    const t = ts(id); if (!t || t.status !== 'Menunggu') return toast('Timesheet sudah diproses.');
    t.status = status;
  } else if (kind === 'correction') {
    const c = corr(id); if (!c || c.status !== 'Menunggu') return toast('Koreksi sudah diproses.');
    c.status = status;
  } else if (kind === 'adjustment') {
    const a = adj(id); if (!a || a.status !== 'Menunggu') return toast('Penyesuaian sudah diproses.');
    a.status = status;
  } else {
    return toast('Jenis persetujuan tidak dikenali.');
  }
  persist(); closeModal(); render();
  toast('Pengajuan ' + status.toLowerCase() + '.');
}
function setStage(id, stage) {
  const a = app(id); if (!a) return toast('Pelamar tidak ditemukan.');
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
  a.download = (meta[current] ? meta[current].title : 'data-hris').replace(/[^a-z0-9]+/gi, '-').toLowerCase() + '.csv';
  document.body.appendChild(a); a.click(); a.remove();
  toast('CSV diekspor.');
}
function act(a) {
  if (!a) return;
  const p = a.split(':');
  const cmd = p[0], x = p[1], y = p[2];
  if (cmd.startsWith('att-')) return attAct(cmd.slice(4), x);
  if (cmd.startsWith('lv-')) return leaveAct(cmd.slice(3), x);
  if (cmd.startsWith('tw-')) return tsAct(cmd.slice(3), x);
  if (cmd.startsWith('rec-')) return recordAct(cmd.slice(4), x);
  if (cmd === 'goto') return go(x);
  if (cmd === 'add') return openForm(x, y ? { emp: y } : {});
  if (cmd === 'apply') return openForm('applicant', { vacancy: x });
  if (cmd === 'detail') return openDetail(x, y);
  if (cmd === 'edit-employee') return employeeForm(x);
  if (cmd === 'edit-department') return departmentForm(x);
  if (cmd === 'edit-position') return positionForm(x);
  if (cmd === 'edit-jobdesc') return jobdescForm(x);
  if (cmd === 'edit-approval') return approvalForm(x);
  if (cmd === 'add-account') return accountForm(x, true);
  if (cmd === 'edit-account') return accountForm(x);
  if (cmd === 'disable-account') return disableAccount(x);
  if (cmd === 'approve') return decide(x, y, 'Disetujui');
  if (cmd === 'reject') return decide(x, y, 'Ditolak');
  if (cmd === 'stage') return setStage(x, y);
  if (cmd === 'csv' || cmd === 'export') return exportCSV();
  if (cmd === 'print') return window.print();
  if (cmd === 'process-payroll') return processPayroll();
  if (cmd === 'payroll-confirm') {
    const per = state.periods.find(z => z.period === payPeriod);
    if (per) per.status = 'Dibayar';
    persist(); closeModal(); render(); toast('Payroll ' + payPeriod + ' diproses (simulasi).');
    return;
  }
  if (cmd === 'check-status') return checkStatus();
  if (cmd === 'reset-demo') { localStorage.removeItem(KEY); location.reload(); return; }
  if (cmd === 'notifications') {
    const list = pendingList();
    return modal('Notifikasi', list.length ? list.map(it => `<div class="listrow"><span class="square-icon ${it.color}">${icon(it.icon)}</span><div style="flex:1"><strong>${it.title}</strong><small>${esc(it.meta)}</small></div><button class="link" data-action="goto:${it.page}">Buka</button></div>`).join('') : '<div class="muted">Tidak ada notifikasi baru.</div>');
  }
}

/* ------------------------------------------------------------------ wire */
function wire() {
  const s = $('#rowSearch');
  if (s) s.addEventListener('input', () => {
    filterText = s.value;
    render();
    const ns = $('#rowSearch');
    if (ns) { ns.focus(); ns.setSelectionRange(ns.value.length, ns.value.length); }
  });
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
    .map(e => `<button class="sr-item" data-action="detail:employee:${e.id}"><span class="sr-title">${esc(e.name)}</span><small>${esc(e.id)} · ${esc(e.position)}</small></button>`);
  const leaves = state.leaves.filter(l => l.no.toLowerCase().includes(q) || emp(l.emp).name.toLowerCase().includes(q)).slice(0, 3)
    .map(l => `<button class="sr-item" data-action="detail:leave:${l.no}"><span class="sr-title">${esc(l.no)} · ${esc(l.type)}</span><small>${esc(emp(l.emp).name)}</small></button>`);
  const vacs = state.vacancies.filter(v => v.title.toLowerCase().includes(q) || v.code.toLowerCase().includes(q)).slice(0, 3)
    .map(v => `<button class="sr-item" data-action="detail:vacancy:${v.code}"><span class="sr-title">${esc(v.title)}</span><small>${esc(v.code)} · ${esc(v.dept)}</small></button>`);
  let html = '';
  if (pages.length) html += `<div class="sr-label">MODUL</div>${pages.join('')}`;
  if (emps.length) html += `<div class="sr-label">KARYAWAN</div>${emps.join('')}`;
  if (leaves.length) html += `<div class="sr-label">PENGAJUAN</div>${leaves.join('')}`;
  if (vacs.length) html += `<div class="sr-label">LOWONGAN</div>${vacs.join('')}`;
  if (!html) html = `<div class="sr-empty">Tidak ada hasil untuk “${esc(raw)}”.</div>`;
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
  localStorage.setItem(THEME_KEY, dark ? 'dark' : 'light');
  updateThemeBtn();
}

/* ------------------------------------------------------------------- init */
/* --------------------------------------------------------------- karyawan (API) */
const canManageEmployees = () => ['admin', 'hrd'].includes(window.userRole);

// bentuk data API -> bentuk lama yang dipakai modul lain
function fromApi(r, i) {
  const pos = r.position || {}, dept = pos.department || {};
  return {
    _id: r.id, id: r.code, name: r.name, email: r.email, phone: r.phone || '',
    gender: r.gender || '', birth: r.birth_date || '', join: r.join_date,
    type: r.employment_type, status: r.status, contractEnd: r.contract_end || '-',
    location: r.work_location || '', position: pos.title || '—', dept: dept.name || '—',
    division: dept.division?.name || '—', manager: r.manager?.name || '—',
    base: Number(r.base_salary) || 0, bank: r.bank_account || '—', p: (i % 6) + 1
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
  const d = fromApi(r, e.p - 1);
  const show = v => esc(v || '—');
  const leaves = state.leaves.filter(l => l.emp === e.id);
  const secret = canManageEmployees()
    ? info('Gaji Pokok', FMT(d.base)) + info('Bank', show(r.bank_account)) + info('NPWP', show(r.npwp)) + info('No. BPJS', show(r.bpjs_number))
    : '';
  modal('Profil — ' + esc(d.name),
    `<div class="formgrid">
      ${info('ID Karyawan', esc(d.id))}${info('Status', badge(d.status))}
      ${info('Departemen', esc(d.dept))}${info('Jabatan', esc(d.position))}
      ${info('Email', esc(d.email))}${info('Telepon', show(d.phone))}
      ${info('Jenis Kelamin', show(d.gender))}${info('Tanggal Lahir', d.birth ? fmtDate(d.birth) : '—')}
      ${info('Atasan', esc(d.manager))}${info('Lokasi Kerja', show(d.location))}
      ${info('Tipe Kontrak', badge(d.type))}${info('Bergabung', fmtDate(d.join))}
      ${info('Kontrak Berakhir', d.contractEnd === '-' ? 'Permanen' : fmtDate(d.contractEnd))}
      ${secret}
    </div>`
    + `<div class="panel-title" style="margin:18px 0 8px">Riwayat Cuti Terakhir</div>`
    + (leaves.length ? table(['Jenis', 'Periode', 'Hari', 'Status'], leaves.slice(0, 3).map(l => [esc(l.type), fmtDate(l.start) + ' – ' + fmtDate(l.end), l.days, badge(l.status)])) : '<div class="muted">Belum ada pengajuan.</div>'),
    (canManageEmployees() ? `<button class="btn" data-action="edit-employee:${esc(d.id)}">${icon('edit')}Ubah</button>` : '')
    + `<button class="btn" data-action="add:leave:${esc(d.id)}">${icon('calendar')}Ajukan Cuti</button><button class="btn primary" data-action="detail:payslip:${esc(d.id)}">${icon('file')}Slip Gaji</button>`);
}

async function employeeForm(code) {
  if (!canManageEmployees()) return toast('Hanya admin/HRD yang bisa mengubah data karyawan.');
  const old = code && state.employees.find(x => x.id === code);
  let positions, r = {};
  try {
    positions = await window.api('/api/positions');
    if (old) r = await window.api('/api/employees/' + old._id);
  } catch (err) { return toast(err.message); }

  const opts = (list, selected) => list.map(([v, label]) => `<option value="${esc(v)}" ${String(v) === String(selected ?? '') ? 'selected' : ''}>${esc(label)}</option>`).join('');
  const pick = (name, list, selected, attrs) => `<select class="select" name="${name}" ${attrs || ''}>${opts(list, selected)}</select>`;
  const same = arr => arr.map(v => [v, v]);
  const today = new Date().toLocaleDateString('en-CA');

  const body = `<div class="formgrid">
    ${fld('Nama Lengkap', txt('name', r.name, 'text', 'required'))}
    ${fld('Email', txt('email', r.email, 'email', 'required'))}
    ${fld('Telepon', txt('phone', r.phone))}
    ${fld('Jenis Kelamin', pick('gender', [['', '—'], ...same(['Laki-laki', 'Perempuan'])], r.gender))}
    ${fld('Tanggal Lahir', txt('birth_date', r.birth_date, 'date'))}
    ${fld('Jabatan', pick('position_id', [['', 'Pilih jabatan'], ...positions.map(p => [p.id, p.title + ' — ' + p.department.name])], r.position_id, 'required'))}
    ${fld('Atasan', pick('manager_id', [['', 'Tidak ada'], ...state.employees.filter(x => x.id !== code).map(x => [x._id, x.name])], r.manager_id))}
    ${fld('Lokasi Kerja', txt('work_location', r.work_location))}
    ${fld('Tipe Kontrak', pick('employment_type', same(['Tetap', 'Kontrak', 'Magang']), r.employment_type))}
    ${fld('Status', pick('status', same(['Aktif', 'Cuti Panjang', 'Nonaktif']), r.status))}
    ${fld('Tanggal Bergabung', txt('join_date', r.join_date || today, 'date', 'required'))}
    ${fld('Akhir Kontrak (Kontrak/Magang)', txt('contract_end', r.contract_end, 'date'))}
    ${fld('Gaji Pokok (Rp)', txt('base_salary', r.base_salary ?? '', 'number', 'min="0" step="1" required'))}
    ${fld('NPWP', txt('npwp', r.npwp))}
    ${fld('No. BPJS', txt('bpjs_number', r.bpjs_number))}
    ${fld('Rekening Bank', txt('bank_account', r.bank_account))}
  </div>`;

  let saving = false;
  formModal(old ? 'Ubah Karyawan' : 'Tambah Karyawan', body, 'Simpan Karyawan', async form => {
    if (saving) return;
    saving = true;
    const data = Object.fromEntries(Object.entries(form).map(([k, v]) => [k, v === '' ? null : v]));
    try {
      await window.api(old ? '/api/employees/' + old._id : '/api/employees', { method: old ? 'PUT' : 'POST', body: data });
      await Promise.all([syncEmployees(), syncOrganization()]);
      done('Data ' + data.name + ' tersimpan.');
    } catch (err) {
      toast(err.message);
    } finally {
      saving = false;
    }
  });
}

/* --------------------------------------------------------------- organisasi (API) */
const divisionNames = () => state.divisions || [...new Set(state.departments.map(d => d.division))];
const editBtn = (type, id) => canManageEmployees() && id ? `<button class="link" data-action="edit-${type}:${id}">Ubah</button>` : '—';

async function syncOrganization() {
  const o = await window.api('/api/organization');
  state.divisions = o.divisions.map(d => d.name);
  state.departments = o.departments.map(d => ({
    _id: d.id, name: d.name, division: d.division.name, head: d.head?.name || '—', head_id: d.head_id,
    count: d.employees_count, location: d.location || '—', status: d.status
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
    _id: a.id, type: a.type, l1: a.level1, l2: a.level2 || '—', l3: a.level3 || '—', status: a.status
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
    + fld('Lokasi', txt('location', r.location === '—' ? '' : r.location))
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
  orgForm('Job Description — ' + esc(old.title), i => '/api/positions/' + i + '/jobdesc', old,
    fld('Ringkasan Tugas', area('job_summary', old.summary), true)
    + fld('Kualifikasi', area('qualification', old.qualification), true));
}

function approvalForm(id) {
  const old = state.approvals.find(a => String(a._id) === String(id));
  if (!old) return;
  const list = [['', '—'], ...['Atasan Langsung', 'Project Manager', 'User Departemen', 'HRD', 'Finance', 'Manajemen', 'Direktur'].map(v => [v, v])];
  const val = v => v === '—' ? '' : v;
  orgForm('Alur Persetujuan — ' + esc(old.type), '/api/approval-flows', old,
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
  accountSubmit((isNew ? 'Buat Akun — ' : 'Ubah Akun — ') + esc(row.name),
    `<div class="formgrid">
      ${fld('Email login', txt('email_view', row.email, 'text', 'disabled'))}
      ${fld('Role', selectHtml('role', roles, row.role || 'karyawan'))}
      ${fld(isNew ? 'Password awal (min. 8)' : 'Password baru (kosongkan jika tetap)', txt('password', '', 'password', 'minlength="8" autocomplete="new-password"' + (isNew ? ' required' : '')), true)}
    </div>`,
    'Simpan', isNew ? '/api/accounts' : '/api/accounts/' + row.id, isNew ? 'POST' : 'PUT',
    f => ({ role: f.role, password: f.password || null, ...(isNew && { employee_id: row.id }) }),
    'Akun tersimpan.');
}

function disableAccount(id) {
  const u = state.accounts?.users.find(x => String(x.id) === String(id));
  if (!u) return;
  accountSubmit('Nonaktifkan Akun', `<p>${esc(u.name)} tidak bisa login sampai diberi password baru.</p>`,
    'Nonaktifkan', '/api/accounts/' + u.id + '/disable', 'POST', () => ({}), 'Akun dinonaktifkan.');
}

function init() {
  try { if (localStorage.getItem(THEME_KEY) === 'dark') document.documentElement.classList.add('dark'); } catch (e) { /* ignore */ }
  $$('[data-icon]').forEach(el => { el.innerHTML = iconSvg(el.dataset.icon); });
  updateThemeBtn();
  nav();
  render();
  Promise.all([syncEmployees(), syncOrganization()]).then(render).catch(err => toast('Data karyawan masih demo: ' + err.message));

  document.addEventListener('click', e => {
    const b = e.target.closest('[data-action]');
    if (b) { e.preventDefault(); act(b.dataset.action); return; }
    if (!e.target.closest('.globalsearch')) { const r = $('#searchResults'); if (r) r.hidden = true; }
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeModal(); const r = $('#searchResults'); if (r) r.hidden = true; } });

  const themeBtn = $('#themeBtn'); if (themeBtn) themeBtn.addEventListener('click', toggleTheme);
  const collapseBtn = $('#collapseBtn'); if (collapseBtn) collapseBtn.addEventListener('click', () => $('#sidebar').classList.toggle('collapsed'));
  const openMenu = $('#openMenu'); if (openMenu) openMenu.addEventListener('click', () => $('#sidebar').classList.toggle('open'));
  const notifBtn = $('#notifBtn'); if (notifBtn) notifBtn.addEventListener('click', () => act('notifications'));
  const logoutBtn = $('#logoutBtn');
  if (logoutBtn) logoutBtn.addEventListener('click', () => modal('Demo Keluar', `<p style="line-height:1.7">Anda menggunakan demo offline HRIS TekBer. Tidak ada sesi atau autentikasi nyata pada demo ini.</p><div class="notice warning" style="margin-top:14px">Data yang Anda tambahkan tersimpan hanya di browser ini (localStorage).</div>`, `<button class="btn" data-action="reset-demo">${icon('history')}Reset Data Demo</button>`));

  const gs = $('#globalSearch');
  if (gs) {
    gs.addEventListener('input', () => searchGlobal(gs.value));
    gs.addEventListener('focus', () => { if (gs.value.trim()) searchGlobal(gs.value); });
  }
}

document.addEventListener('DOMContentLoaded', init);
















/* ------------------------------------- dokumen, kontrak, riwayat, on/offboarding (API) */
let records = { documents: [], contracts: [], histories: [], processes: [] };

async function syncRecords() {
  if (!canManageEmployees()) return;
  await syncEmployees();
  records = await window.api('/api/records');
}

const recBtn = (action, label) => `<button class="link" data-action="rec-${action}">${label}</button>`;
const addBtn = (action, label) => canManageEmployees() ? `<button class="btn primary" data-action="rec-${action}">${label}</button>` : '';
const who = r => `<b>${esc(r.employee.name)}</b><div class="muted">${esc(r.employee.code)}</div>`;
const day = v => v ? fmtDate(v.slice(0, 10)) : '—';

LIST_BUILDERS['employee-documents'] = () => ({
  title: 'Dokumen Karyawan', sub: 'Dokumen karyawan dan status verifikasi.',
  cols: ['Karyawan', 'Dokumen', 'Nomor', 'Diunggah', 'Status', 'Aksi'],
  rows: records.documents.map(d => [who(d), esc(d.type), esc(d.number || '—'), day(d.created_at), badge(d.status),
    `<a class="link" href="/api/documents/${d.id}/download">Unduh</a> ${recBtn('status:' + d.id, 'Status')} ${recBtn('delete:' + d.id, 'Hapus')}`]),
  actions: addBtn('document', 'Unggah Dokumen'),
  note: 'File PDF/JPG/PNG maksimal 2 MB, hanya untuk admin dan HRD.'
});
LIST_BUILDERS['employee-contracts'] = () => ({
  title: 'Kontrak Kerja', sub: 'Riwayat kontrak setiap karyawan.',
  cols: ['Karyawan', 'Nomor', 'Tipe', 'Mulai', 'Berakhir', 'Sisa Hari'],
  rows: records.contracts.map(c => [who(c), esc(c.number), badge(c.employment_type), day(c.start_date), day(c.end_date),
    c.end_date ? daysLeft(c.end_date.slice(0, 10)) + ' hari' : '—']),
  actions: addBtn('contract', 'Tambah Kontrak')
});
LIST_BUILDERS['employee-history'] = () => ({
  title: 'Riwayat Kerja', sub: 'Penempatan, promosi, mutasi, dan kontrak.',
  cols: ['Karyawan', 'Tanggal', 'Jabatan', 'Departemen', 'Jenis', 'Catatan'],
  rows: records.histories.map(h => [who(h), day(h.date), esc(h.position_name), esc(h.department_name), badge(h.type, 'gray'), esc(h.note || '—')]),
  actions: addBtn('history', 'Tambah Riwayat')
});
['onboarding', 'offboarding'].forEach(type => {
  LIST_BUILDERS['employee-' + type] = () => ({
    title: type === 'onboarding' ? 'Penerimaan Karyawan' : 'Pengakhiran Kerja',
    sub: type === 'onboarding' ? 'Checklist karyawan baru (tambahkan dulu di Data Karyawan).' : 'Setelah checklist selesai, karyawan dan akunnya dinonaktifkan.',
    cols: ['Karyawan', 'Posisi', 'Tanggal', 'Alasan', 'Checklist', 'Status', 'Aksi'],
    rows: records.processes.filter(p => p.type === type).map(p => [who(p), esc(p.employee.position.title), day(p.date), esc(p.reason || '—'),
      p.checklist.filter(c => c.done).length + '/' + p.checklist.length, badge(p.status),
      p.status === 'Selesai' ? '—' : [recBtn('check:' + p.id, 'Checklist'), recBtn('date:' + p.id, 'Ubah Tanggal'), recBtn('cancel:' + p.id, 'Batalkan')].join(' · ')]),
    actions: addBtn(type, 'Mulai Proses')
  });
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
  const employee = field('Karyawan', selectHtml('employee_id', state.employees.map(e => [e._id, e.id + ' - ' + e.name]), '', 'required'));

  if (kind === 'document') {
    return recordForm('Unggah Dokumen', employee + field('Jenis Dokumen', input('type', 'text', 'required'))
      + field('Nomor', input('number')) + field('File', input('file', 'file', 'required accept=".pdf,.jpg,.jpeg,.png"')),
    '/api/documents', 'POST', () => new FormData($('#appForm')));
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
      + field('Jenis', selectHtml('type', options(['Penempatan', 'Promosi', 'Rotasi', 'Mutasi']))) + field('Catatan', input('note')),
    '/api/histories', 'POST');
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
let att = { attendances: [], corrections: [], shifts: [], locations: [], today: '', month: '', me: null };

async function syncAttendance(month) {
  att = await window.api('/api/attendance' + (month || att.month ? '?month=' + (month || att.month) : ''));
}

const attBtn = (action, label, cls) => `<button class="${cls || 'link'}" data-action="att-${action}">${label}</button>`;
const attAdd = (action, label) => canManageEmployees() ? attBtn(action, label, 'btn primary') : '';
const attRow = a => [who(a), day(a.date), a.clock_in || '—', a.clock_out || '—', a.late_minutes ? a.late_minutes + ' mnt' : '—', esc(a.location_name || 'Koreksi')];
const attCols = ['Karyawan', 'Tanggal', 'Masuk', 'Pulang', 'Terlambat', 'Lokasi'];

attendanceToday = function () {
  return header('Absensi Hari Ini', 'Absen memakai lokasi perangkat dan harus di dalam radius lokasi kerja.',
    att.me ? attBtn('clock', 'Absen Masuk / Pulang', 'btn primary') : '')
    + panel('Kehadiran ' + day(att.today), 'Data dari server (WIB).', table(attCols, att.attendances.filter(a => a.date.slice(0, 10) === att.today).map(attRow)));
};
LIST_BUILDERS['attendance-schedule'] = () => ({
  title: 'Jadwal & Shift', sub: 'Shift kerja. Karyawan tanpa pilihan memakai shift pertama.',
  cols: ['Shift', 'Masuk', 'Pulang', 'Toleransi', 'Aksi'],
  rows: att.shifts.map(s => [esc(s.name), s.start_time.slice(0, 5), s.end_time.slice(0, 5), s.tolerance + ' mnt', canManageEmployees() ? attBtn('shift:' + s.id, 'Ubah') : '—']),
  actions: attAdd('assign', 'Atur Shift Karyawan') + attAdd('shift', 'Tambah Shift')
});
LIST_BUILDERS['attendance-location'] = () => ({
  title: 'Lokasi Kerja', sub: 'Titik koordinat dan radius absensi.',
  cols: ['Lokasi', 'Koordinat', 'Radius', 'Status', 'Aksi'],
  rows: att.locations.map(l => [esc(l.name), l.latitude + ', ' + l.longitude, l.radius + ' m', badge(l.status), canManageEmployees() ? attBtn('location:' + l.id, 'Ubah') : '—']),
  actions: attAdd('location', 'Tambah Lokasi')
});
LIST_BUILDERS['attendance-correction'] = () => ({
  title: 'Koreksi Absensi', sub: 'Diputuskan atasan langsung atau HRD.',
  cols: ['Karyawan', 'Tanggal', 'Masuk', 'Pulang', 'Alasan', 'Status', 'Aksi'],
  rows: att.corrections.map(c => [who(c), day(c.date), c.clock_in, c.clock_out || '—', esc(c.reason), badge(c.status),
    c.status === 'Menunggu' && c.employee_id !== att.me && (canManageEmployees() || c.employee.manager_id === att.me)
      ? attBtn('approve:' + c.id, 'Setujui') + ' · ' + attBtn('reject:' + c.id, 'Tolak') : '—']),
  actions: att.me ? attBtn('correction', 'Ajukan Koreksi', 'btn primary') : ''
});
LIST_BUILDERS['attendance-recap'] = () => {
  const sum = {};
  att.attendances.forEach(a => {
    const s = sum[a.employee_id] || (sum[a.employee_id] = { a, days: 0, late: 0, minutes: 0, open: 0 });
    s.days++; s.minutes += a.late_minutes; if (a.late_minutes) s.late++; if (!a.clock_out) s.open++;
  });
  return {
    title: 'Rekap Absensi', sub: 'Periode ' + esc(att.month),
    cols: ['Karyawan', 'Hadir', 'Kali Terlambat', 'Total Menit', 'Belum Absen Pulang'],
    rows: Object.values(sum).map(s => [who(s.a), s.days, s.late, s.minutes, s.open]),
    actions: attBtn('month', 'Pilih Bulan', 'btn')
  };
};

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

function attAct(kind, id) {
  const input = (label, name, type, value) => `<label>${label}<br><input class="input" name="${name}" type="${type}" value="${esc(value ?? '')}" ${name === 'clock_out' ? '' : 'required'} ${type === 'number' ? 'step="any"' : ''}></label>`;
  if (kind === 'clock') {
    return getPosition(async c => {
      try {
        const res = await window.api('/api/attendance/clock', { method: 'POST', body: { latitude: c.latitude, longitude: c.longitude } });
        await syncAttendance(att.today.slice(0, 7));
        render();
        toast(res.message);
      } catch (err) { toast(err.message); }
    });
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
  if (kind === 'location') {
    const l = att.locations.find(x => String(x.id) === id) || {};
    attForm('Lokasi Kerja', input('Nama', 'name', 'text', l.name) + input('Latitude', 'latitude', 'number', l.latitude)
      + input('Longitude', 'longitude', 'number', l.longitude) + input('Radius (meter)', 'radius', 'number', l.radius ?? 100)
      + '<label>Status<br>' + selectHtml('status', STATUS_UNIT, l.status) + '</label>', '/api/locations' + (id ? '/' + id : ''), id ? 'PUT' : 'POST');
    // lokasi baru: isi otomatis dengan posisi perangkat
    if (!id && window.isSecureContext) getPosition(c => {
      const f = $('#appForm');
      if (f) { f.elements.latitude.value = c.latitude.toFixed(7); f.elements.longitude.value = c.longitude.toFixed(7); }
    });
    return;
  }
  if (kind === 'correction') {
    return attForm('Ajukan Koreksi', input('Tanggal', 'date', 'date') + input('Jam Masuk', 'clock_in', 'time') + input('Jam Pulang', 'clock_out', 'time') + input('Alasan', 'reason', 'text'), '/api/corrections', 'POST');
  }
  if (kind === 'approve' || kind === 'reject') {
    const status = kind === 'approve' ? 'Disetujui' : 'Ditolak';
    return attForm('Koreksi Absensi', `<p>Tandai pengajuan sebagai ${status}?</p>`, '/api/corrections/' + id, 'PUT', { status });
  }
  if (kind === 'month') {
    formModal('Pilih Bulan', '<input class="input" type="month" name="month" required>', 'Tampilkan', async f => {
      try { await syncAttendance(f.month); closeModal(); render(); } catch (err) { toast(err.message); }
    });
  }
}

/* ------------------------------------------------------------- cuti (API) */
// Data dari /api/leaves disalin ke bentuk lama (state.leaves, state.leaveTypes, state.holidays, state.balances)
// supaya dashboard, ESS, kalender, laporan, dan pencarian ikut memakai data asli.
let leaveApi = { year: 0, today: '', me: null, types: [], holidays: [], requests: [], balances: [] };

async function syncLeaves(year) {
  leaveApi = await window.api('/api/leaves' + (year ? '?year=' + year : ''));
  const d10 = v => String(v || '').slice(0, 10);
  state.leaveTypes = leaveApi.types.map(t => ({
    id: t.id, name: t.name, duration: t.duration_note || (t.max_days ? 'Maks. ' + t.max_days + ' hari' : '—'),
    paid: t.paid ? 'Berbayar' : 'Tidak berbayar', doc: t.doc_requirement || '—', status: t.status, raw: t
  }));
  state.holidays = leaveApi.holidays.map(h => ({ id: h.id, date: d10(h.date), name: h.name, type: h.type, status: h.status }));
  state.leaves = leaveApi.requests.map(r => ({
    id: r.id, no: r.number, emp: r.employee.code, employee_id: r.employee_id, type: r.type.name,
    start: d10(r.start_date), end: d10(r.end_date), days: r.days, reason: r.reason,
    requested: d10(r.created_at), status: r.status, label: r.pending_label, can: r.can_decide, steps: r.steps || []
  }));
  state.balances = leaveApi.balances.map(b => ({ emp: b.code, employee_id: b.employee_id, quota: b.quota, used: b.used, pending: b.pending }));
}

const lvBtn = (action, label, cls) => `<button class="${cls || 'link'}" data-action="lv-${action}">${label}</button>`;
const lvAdd = (action, label) => canManageEmployees() ? lvBtn(action, label, 'btn primary') : '';
const lvPeriod = l => fmtDate(l.start) + ' – ' + fmtDate(l.end);

function lvForm(title, body, url, method, extra) {
  let saving = false;
  formModal(title, `<div class="formgrid">${body}</div>`, 'Simpan', async form => {
    if (saving) return;
    saving = true;
    try {
      await window.api(url, { method, body: { ...form, ...extra } });
      await syncLeaves();
      done('Data tersimpan.');
    } catch (err) {
      toast(err.message);
    } finally {
      saving = false;
    }
  });
}

// pengajuan cuti: menggantikan form simulasi
const _openForm = openForm;
openForm = function (kind, prefill) {
  if (kind !== 'leave') return _openForm(kind, prefill);
  const types = leaveApi.types.filter(t => t.status === 'Aktif').map(t => [t.id, t.name]);
  const hr = canManageEmployees();
  const pre = prefill && prefill.emp ? leaveApi.balances.find(b => b.code === prefill.emp) : null;
  let saving = false;
  const body = '<div class="formgrid">'
    + (hr ? fld('Karyawan', selectHtml('employee_id', leaveApi.balances.map(b => [b.employee_id, b.code + ' — ' + b.name]), (pre && pre.employee_id) || leaveApi.me)) : '')
    + fld('Jenis Cuti', selectHtml('leave_type_id', types))
    + fld('Tanggal Mulai', txt('start_date', leaveApi.today, 'date', 'required'))
    + fld('Tanggal Selesai', txt('end_date', leaveApi.today, 'date', 'required'))
    + fld('Alasan', '<textarea class="textarea" name="reason" required maxlength="500"></textarea>', true)
    + '</div><p class="footnote">Jumlah hari dihitung otomatis oleh server (hari kerja, tanpa libur). Cuti tahunan minimal H-3.</p>';
  formModal('Ajukan Cuti / Izin', body, 'Kirim Pengajuan', async f => {
    if (saving) return;
    saving = true;
    try {
      await window.api('/api/leaves', { method: 'POST', body: f });
      await syncLeaves();
      done('Pengajuan cuti terkirim.');
    } catch (err) {
      toast(err.message);
    } finally {
      saving = false;
    }
  });
};

// setujui / tolak: tombol lama (approve:leave:NO dan reject:leave:NO) memanggil decide()
const _decide = decide;
decide = function (kind, id, status) {
  if (kind !== 'leave') return _decide(kind, id, status);
  const l = leave(id);
  if (!l) return toast('Pengajuan tidak ditemukan.');
  window.api('/api/leaves/' + l.id + '/decision', { method: 'PUT', body: { status } })
    .then(() => syncLeaves())
    .then(() => { closeModal(); render(); toast('Pengajuan ' + l.no + ' ' + status.toLowerCase() + '.'); })
    .catch(err => toast(err.message));
};

LIST_BUILDERS['leave-requests'] = () => ({
  title: 'Pengajuan Cuti & Izin', sub: 'Pengajuan ' + leaveApi.year + ' beserta tahap persetujuannya.',
  cols: ['No. Pengajuan', 'Karyawan', 'Jenis', 'Periode', 'Hari', 'Diajukan', 'Status', 'Aksi'],
  rows: state.leaves.map(l => [`<b>${esc(l.no)}</b>`, avatarCell(emp(l.emp)), esc(l.type), lvPeriod(l), l.days, fmtDate(l.requested),
    badge(l.status) + (l.label ? `<div class="muted">Menunggu: ${esc(l.label)}</div>` : ''),
    detailBtn('leave', l.no) + (l.status === 'Menunggu' && (l.employee_id === leaveApi.me || canManageEmployees()) ? ' · ' + lvBtn('cancel:' + l.id, 'Batalkan') : '')]),
  add: { kind: 'leave', label: 'Ajukan Cuti' },
  stats: [{ label: 'Menunggu', value: state.leaves.filter(l => l.status === 'Menunggu').length, sub: 'pengajuan' }, { label: 'Disetujui', value: state.leaves.filter(l => l.status === 'Disetujui').length, sub: 'pengajuan' }],
  note: 'Alur persetujuan mengikuti Settings > Approval (Cuti & Izin).'
});

LIST_BUILDERS['leave-approval'] = () => {
  const pend = state.leaves.filter(l => l.status === 'Menunggu');
  return {
    title: 'Persetujuan Cuti', sub: 'Pengajuan yang menunggu. Tombol hanya muncul jika giliran Anda.',
    cols: ['No. Pengajuan', 'Karyawan', 'Jenis', 'Periode', 'Hari', 'Alasan', 'Tahap', 'Aksi'],
    rows: pend.map(l => [`<b>${esc(l.no)}</b>`, avatarCell(emp(l.emp)), esc(l.type), lvPeriod(l), l.days, esc(l.reason), esc(l.label || '—'),
      l.can ? rowActions('leave', l.no) : '—']),
    stats: [{ label: 'Menunggu', value: pend.length, sub: 'pengajuan' }, { label: 'Giliran Anda', value: pend.filter(l => l.can).length, sub: 'pengajuan' }]
  };
};

LIST_BUILDERS['leave-balance'] = () => ({
  title: 'Saldo Cuti', sub: 'Tahun ' + leaveApi.year + '. Hanya Cuti Tahunan yang memotong saldo.',
  cols: ['Karyawan', 'Kuota', 'Terpakai', 'Menunggu', 'Sisa', 'Status', 'Aksi'],
  rows: state.balances.map(b => {
    const remain = b.quota - b.used - b.pending;
    return [avatarCell(emp(b.emp)), b.quota + ' hari', b.used + ' hari', b.pending + ' hari', `<b>${remain} hari</b>`,
      badge(remain > 3 ? 'Aman' : 'Menipis', remain > 3 ? 'green' : 'orange'), canManageEmployees() ? lvBtn('balance:' + b.employee_id, 'Ubah Kuota') : '—'];
  }),
  stats: [{ label: 'Total Kuota', value: state.balances.reduce((s, b) => s + b.quota, 0), sub: 'hari' }, { label: 'Terpakai', value: state.balances.reduce((s, b) => s + b.used, 0), sub: 'hari' }, { label: 'Menunggu', value: state.balances.reduce((s, b) => s + b.pending, 0), sub: 'hari' }],
  note: 'Sisa = kuota − disetujui − menunggu.'
});

LIST_BUILDERS['leave-types'] = () => ({
  title: 'Jenis Cuti', sub: 'Kategori cuti, durasi, sifat berbayar, dan dokumen wajib.',
  cols: ['Jenis Cuti', 'Durasi', 'Berbayar', 'Potong Saldo', 'Dokumen', 'Status', 'Aksi'],
  rows: state.leaveTypes.map(t => [`<b>${esc(t.name)}</b>`, esc(t.duration), badge(t.paid, t.raw.paid ? 'green' : 'gray'), t.raw.deducts_balance ? 'Ya' : 'Tidak', esc(t.doc), badge(t.status),
    canManageEmployees() ? lvBtn('type:' + t.id, 'Ubah') : '—']),
  actions: lvAdd('type', 'Tambah Jenis'),
  stats: [{ label: 'Jenis Aktif', value: state.leaveTypes.filter(t => t.status === 'Aktif').length, sub: 'kategori' }]
});

LIST_BUILDERS['settings-calendar'] = () => ({
  title: 'Kalender Kerja', sub: 'Libur Nasional dan Cuti Bersama (status Aktif) tidak dihitung sebagai hari cuti.',
  cols: ['Tanggal', 'Nama', 'Jenis', 'Status', 'Aksi'],
  rows: state.holidays.map(h => [fmtDate(h.date), `<b>${esc(h.name)}</b>`, badge(h.type, 'gray'), badge(h.status),
    canManageEmployees() ? lvBtn('holiday:' + h.id, 'Ubah') + ' · ' + lvBtn('delholiday:' + h.id, 'Hapus') : '—']),
  actions: lvAdd('holiday', 'Tambah Hari Libur'),
  stats: [{ label: 'Libur Nasional', value: state.holidays.filter(h => h.type === 'Libur Nasional').length, sub: 'hari' }, { label: 'Cuti Bersama', value: state.holidays.filter(h => h.type === 'Cuti Bersama').length, sub: 'hari' }]
});

// kebijakan: nilai ini adalah aturan yang benar-benar dijalankan server (konstanta di LeaveController)
LIST_BUILDERS['settings-leave'] = () => ({
  title: 'Kebijakan Cuti', sub: 'Aturan yang dijalankan sistem saat ini.',
  cols: ['Parameter', 'Nilai', 'Keterangan'],
  rows: [
    ['Kuota Cuti Tahunan', '12 hari', 'Per tahun; Magang 0. Bisa diubah per karyawan di Saldo Cuti'],
    ['Min. Pengajuan', 'H-3', 'Hanya Cuti Tahunan, dihitung hari kalender'],
    ['Pengajuan Mundur', 'Maks. 14 hari', 'Untuk jenis yang tidak memotong saldo (sakit, izin, dll.)'],
    ['Hari Dihitung', 'Senin–Jumat', 'Tanpa Libur Nasional/Cuti Bersama aktif; Cuti Melahirkan memakai hari kalender'],
    ['Approval Cuti', 'Sesuai Settings > Approval', 'Default: Atasan Langsung → HRD']
  ].map(([k, v, n]) => [`<b>${esc(k)}</b>`, esc(v), esc(n)]),
  note: 'Pindah kuota/H-3 ke pengaturan yang bisa diedit direncanakan pada tahap Settings.'
});

function leaveAct(kind, id) {
  const input = (label, name, type, value, req) => `<label>${label}<br><input class="input" name="${name}" type="${type}" value="${esc(value ?? '')}" ${req === false ? '' : 'required'}></label>`;
  const yn = (name, label, v) => `<label>${label}<br>${selectHtml(name, [['1', 'Ya'], ['0', 'Tidak']], v ? '1' : '0')}</label>`;
  if (kind === 'cancel') {
    if (!window.confirm('Batalkan pengajuan ini?')) return;
    return window.api('/api/leaves/' + id + '/cancel', { method: 'PUT' })
      .then(() => syncLeaves()).then(() => { render(); toast('Pengajuan dibatalkan.'); }).catch(err => toast(err.message));
  }
  if (kind === 'delholiday') {
    if (!window.confirm('Hapus hari libur ini?')) return;
    return window.api('/api/holidays/' + id, { method: 'DELETE' })
      .then(() => syncLeaves()).then(() => { render(); toast('Hari libur dihapus.'); }).catch(err => toast(err.message));
  }
  if (kind === 'holiday') {
    const h = state.holidays.find(x => String(x.id) === id) || {};
    return lvForm('Hari Libur', input('Tanggal', 'date', 'date', h.date) + input('Nama', 'name', 'text', h.name)
      + `<label>Jenis<br>${selectHtml('type', [['Libur Nasional', 'Libur Nasional'], ['Cuti Bersama', 'Cuti Bersama'], ['Khusus', 'Khusus']], h.type)}</label>`
      + `<label>Status<br>${selectHtml('status', [['Aktif', 'Aktif'], ['Draft', 'Draft']], h.status)}</label>`,
    '/api/holidays' + (id ? '/' + id : ''), id ? 'PUT' : 'POST');
  }
  if (kind === 'type') {
    const t = (state.leaveTypes.find(x => String(x.id) === id) || {}).raw || { paid: true, status: 'Aktif' };
    return lvForm('Jenis Cuti', input('Nama', 'name', 'text', t.name) + input('Maks. hari per pengajuan (kosong = bebas)', 'max_days', 'number', t.max_days, false)
      + input('Keterangan durasi', 'duration_note', 'text', t.duration_note, false) + input('Dokumen wajib', 'doc_requirement', 'text', t.doc_requirement, false)
      + yn('paid', 'Berbayar', t.paid) + yn('deducts_balance', 'Potong saldo tahunan', t.deducts_balance) + yn('calendar_days', 'Hitung hari kalender', t.calendar_days)
      + `<label>Status<br>${selectHtml('status', STATUS_UNIT, t.status)}</label>`,
    '/api/leave-types' + (id ? '/' + id : ''), id ? 'PUT' : 'POST');
  }
  if (kind === 'balance') {
    const b = state.balances.find(x => String(x.employee_id) === id) || {};
    return lvForm('Kuota Cuti ' + leaveApi.year + ' — ' + esc(emp(b.emp).name), input('Kuota (hari)', 'quota', 'number', b.quota),
      '/api/leave-balances', 'PUT', { employee_id: Number(id), year: leaveApi.year });
  }
}

// muat data cuti sekali setelah aplikasi siap (dashboard dan ESS membutuhkannya)
if (typeof window.init === 'function') {
  const _init = window.init;
  window.init = function (...a) {
    const r = _init.apply(this, a);
    syncLeaves().then(render).catch(() => {});
    return r;
  };
}

/* ------------------------------------------------- timesheet & lembur (API) */
// Data dari /api/timesheets dan /api/overtimes disalin ke bentuk lama (state.timesheets, state.overtimes)
// supaya dashboard, ESS, rekap, laporan, dan pencarian ikut memakai data asli.
let twApi = { today: '', me: null, employees: [] };

async function syncTimesheets() {
  const [t, o] = await Promise.all([window.api('/api/timesheets'), window.api('/api/overtimes')]);
  const d10 = v => String(v || '').slice(0, 10);
  twApi = { today: t.today, me: t.me, employees: t.employees || [] };
  state.timesheets = t.requests.map(r => ({
    id: r.number, rid: r.id, emp: r.employee.code, employee_id: r.employee_id, date: d10(r.work_date), type: r.type,
    project: r.project || '—', activity: r.activity, hours: r.hours, status: r.status, label: r.pending_label, can: r.can_decide, steps: r.steps || []
  }));
  state.overtimes = o.requests.map(r => ({
    no: r.number, rid: r.id, emp: r.employee.code, employee_id: r.employee_id, date: d10(r.work_date),
    hours: r.hours, reason: r.reason, status: r.status, label: r.pending_label, can: r.can_decide, steps: r.steps || []
  }));
}

const twBtn = (action, label) => `<button class="link" data-action="tw-${action}">${label}</button>`;
const twMine = r => r.employee_id === twApi.me || canManageEmployees();
const twWait = r => (r.label ? `<div class="muted">Menunggu: ${esc(r.label)}</div>` : '');

function twForm(title, fields, url, label) {
  let saving = false;
  const pick = twApi.employees.length
    ? fld('Karyawan', selectHtml('employee_id', twApi.employees.map(e => [e.id, e.code + ' — ' + e.name]), twApi.me))
    : '';
  formModal(title, `<div class="formgrid">${pick}${fields}</div>`, label, async f => {
    if (saving) return;
    saving = true;
    try {
      await window.api(url, { method: 'POST', body: f });
      await syncTimesheets();
      done(title + ' berhasil dikirim.');
    } catch (err) {
      toast(err.message);
    } finally {
      saving = false;
    }
  });
}

// form pengajuan lembur dan timesheet: menggantikan form simulasi
const _openForm2 = openForm;
openForm = function (kind, prefill) {
  if (kind === 'overtime') {
    return twForm('Pengajuan Lembur',
      fld('Tanggal', txt('work_date', twApi.today, 'date', 'required'))
      + fld('Jumlah Jam', txt('hours', 2, 'number', 'min="0.5" max="12" step="0.5" required'))
      + fld('Alasan / Pekerjaan', '<textarea class="textarea" name="reason" required maxlength="500"></textarea>', true)
      + '<p class="footnote">Satu pengajuan per tanggal. Persetujuan mengikuti Settings > Approval (Lembur).</p>',
      '/api/overtimes', 'Kirim Pengajuan');
  }
  if (kind === 'timesheet') {
    return twForm('Timesheet',
      fld('Jenis', selectHtml('type', [['Proyek', 'Proyek'], ['Harian', 'Harian'], ['Produksi', 'Produksi']], 'Proyek'))
      + fld('Tanggal', txt('work_date', twApi.today, 'date', 'required'))
      + fld('Proyek / Referensi', txt('project', '', 'text', 'maxlength="100" placeholder="wajib untuk jenis Proyek"'))
      + fld('Jam Kerja', txt('hours', 8, 'number', 'min="0.5" max="24" step="0.5" required'))
      + fld('Aktivitas', '<textarea class="textarea" name="activity" required maxlength="500"></textarea>', true)
      + '<p class="footnote">Total maksimal 24 jam per hari. Tanggal tidak boleh di masa depan.</p>',
      '/api/timesheets', 'Simpan Timesheet');
  }
  return _openForm2(kind, prefill);
};

// setujui / tolak: tombol lama (approve:overtime:NO, reject:timesheet:ID) memanggil decide()
const _decide2 = decide;
decide = function (kind, id, status) {
  if (kind !== 'overtime' && kind !== 'timesheet') return _decide2(kind, id, status);
  const row = kind === 'overtime' ? ot(id) : ts(id);
  if (!row) return toast('Data tidak ditemukan.');
  window.api((kind === 'overtime' ? '/api/overtimes/' : '/api/timesheets/') + row.rid + '/decision', { method: 'PUT', body: { status } })
    .then(() => syncTimesheets())
    .then(() => { closeModal(); render(); toast('Pengajuan ' + id + ' ' + status.toLowerCase() + '.'); })
    .catch(err => toast(err.message));
};

LIST_BUILDERS['timesheet-daily'] = () => ({
  title: 'Timesheet Harian', sub: 'Catatan aktivitas dan jam kerja (bulan ini dan yang masih menunggu).',
  cols: ['No. Timesheet', 'Tanggal', 'Karyawan', 'Jenis', 'Proyek', 'Aktivitas', 'Jam', 'Status', 'Aksi'],
  rows: state.timesheets.map(t => [`<b>${esc(t.id)}</b>`, fmtDate(t.date), avatarCell(emp(t.emp)), esc(t.type), esc(t.project), esc(t.activity),
    t.hours + ' jam', badge(t.status) + twWait(t),
    detailBtn('timesheet', t.id) + (t.status === 'Menunggu' && twMine(t) ? ' · ' + twBtn('cancel-ts:' + t.rid, 'Batalkan') : '')]),
  add: { kind: 'timesheet', label: 'Isi Timesheet' },
  stats: [{ label: 'Total Jam', value: NUM(state.timesheets.reduce((s, t) => s + t.hours, 0)), sub: 'jam tercatat' }, { label: 'Menunggu', value: state.timesheets.filter(t => t.status === 'Menunggu').length, sub: 'timesheet' }],
  note: 'Alur persetujuan mengikuti Settings > Approval (Timesheet). Timesheet bukan pengganti absensi.'
});

LIST_BUILDERS['overtime-requests'] = () => ({
  title: 'Pengajuan Lembur', sub: 'Pengajuan lembur beserta tahap persetujuannya.',
  cols: ['No. Lembur', 'Karyawan', 'Tanggal', 'Jam', 'Alasan', 'Status', 'Aksi'],
  rows: state.overtimes.map(o => [`<b>${esc(o.no)}</b>`, avatarCell(emp(o.emp)), fmtDate(o.date), o.hours + ' jam', esc(o.reason), badge(o.status) + twWait(o),
    detailBtn('overtime', o.no) + (o.status === 'Menunggu' && twMine(o) ? ' · ' + twBtn('cancel-ot:' + o.rid, 'Batalkan') : '')]),
  add: { kind: 'overtime', label: 'Ajukan Lembur' },
  stats: [{ label: 'Total Jam', value: NUM(state.overtimes.reduce((s, o) => s + o.hours, 0)), sub: 'jam' }, { label: 'Menunggu', value: state.overtimes.filter(o => o.status === 'Menunggu').length, sub: 'pengajuan' }],
  note: 'Alur: Atasan Langsung → HRD → Finance (Settings > Approval). Upah lembur belum dihitung otomatis pada MVP.'
});

// satu antrean untuk timesheet dan lembur (menu lama hanya punya "Persetujuan Timesheet"; dashboard juga menautkan lembur ke sini)
LIST_BUILDERS['timesheet-approval'] = () => {
  const pt = state.timesheets.filter(t => t.status === 'Menunggu');
  const po = state.overtimes.filter(o => o.status === 'Menunggu');
  const rows = [
    ...pt.map(t => [badge('Timesheet', 'purple'), `<b>${esc(t.id)}</b>`, avatarCell(emp(t.emp)), fmtDate(t.date), esc(t.type + ' · ' + t.project + ' · ' + t.activity), t.hours + ' jam', esc(t.label || '—'),
      t.can ? rowActions('timesheet', t.id) : '—']),
    ...po.map(o => [badge('Lembur', 'orange'), `<b>${esc(o.no)}</b>`, avatarCell(emp(o.emp)), fmtDate(o.date), esc(o.reason), o.hours + ' jam', esc(o.label || '—'),
      o.can ? rowActions('overtime', o.no) : '—'])
  ];
  return {
    title: 'Persetujuan Timesheet & Lembur', sub: 'Tombol hanya muncul jika giliran Anda.',
    cols: ['Jenis', 'No.', 'Karyawan', 'Tanggal', 'Keterangan', 'Jam', 'Tahap', 'Aksi'],
    rows,
    stats: [{ label: 'Timesheet', value: pt.length, sub: 'menunggu' }, { label: 'Lembur', value: po.length, sub: 'menunggu' }, { label: 'Giliran Anda', value: pt.filter(t => t.can).length + po.filter(o => o.can).length, sub: 'pengajuan' }],
    note: 'Project Manager sementara dijalankan oleh HRD sampai integrasi PROJECT tersedia.'
  };
};

function tsAct(kind, id) {
  if (kind === 'cancel-ts' || kind === 'cancel-ot') {
    if (!window.confirm('Batalkan pengajuan ini?')) return;
    return window.api((kind === 'cancel-ts' ? '/api/timesheets/' : '/api/overtimes/') + id + '/cancel', { method: 'PUT' })
      .then(() => syncTimesheets()).then(() => { render(); toast('Pengajuan dibatalkan.'); }).catch(err => toast(err.message));
  }
}

// muat data sekali setelah aplikasi siap (dashboard dan ESS membutuhkannya)
if (typeof window.init === 'function') {
  const _init2 = window.init;
  window.init = function (...a) {
    const r = _init2.apply(this, a);
    syncTimesheets().then(render).catch(() => {});
    return r;
  };
}
