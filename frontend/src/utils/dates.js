export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
export const MONTHS_FULL = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];
export const TODAY = '2026-12-07';

export function fmtDate(iso) {
  if (!iso || iso === '-') return '—';
  const [y, m, d] = String(iso).slice(0, 10).split('-');
  if (!y || !m || !d) return iso;
  return `${+d} ${MONTHS[+m - 1] || m} ${y}`;
}

export function fmtDateTime(value) {
  if (!value || value === '-') return '—';
  const match = String(value).match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/);
  if (!match) return fmtDate(value);
  return `${+match[3]} ${MONTHS[+match[2] - 1]} ${match[1]} · ${match[4]}:${match[5]}`;
}

export function day(v) {
  return v ? fmtDate(String(v).slice(0, 10)) : '—';
}

export function daysLeft(iso) {
  if (!iso || iso === '-') return null;
  const a = Date.parse(TODAY + 'T00:00:00Z');
  const b = Date.parse(String(iso).slice(0, 10) + 'T00:00:00Z');
  if (Number.isNaN(b)) return null;
  return Math.round((b - a) / 86400000);
}

export function contractReminderDaysLeft(iso) {
  if (!iso || iso === '-') return null;
  const match = String(iso).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  const now = new Date();
  const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const endUtc = Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  if (Number.isNaN(endUtc) || new Date(endUtc).toISOString().slice(0, 10) !== iso) return null;
  return Math.round((endUtc - todayUtc) / 86400000);
}

export function contractRemaining(endDate) {
  if (!endDate) return { label: 'Tanpa batas', tone: 'gray' };
  const parts = String(endDate).slice(0, 10).split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) {
    return { label: 'Tanggal tidak valid', tone: 'gray' };
  }
  const [year, month, date] = parts;
  const target = Date.UTC(year, month - 1, date);
  const now = new Date();
  const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const remaining = Math.round((target - todayUtc) / 86400000);
  if (remaining < 0) return { label: `Lewat ${Math.abs(remaining)} hari`, tone: 'red' };
  if (remaining === 0) return { label: 'Berakhir hari ini', tone: 'orange' };
  if (remaining <= 90) return { label: `${remaining} hari lagi`, tone: 'orange' };
  return { label: `${remaining} hari lagi`, tone: 'green' };
}

export function periodFromDate(d) {
  if (!d) return '';
  return `${MONTHS_FULL[Number(String(d).slice(5, 7)) - 1] || ''} ${String(d).slice(0, 4)}`.trim();
}

export function workDays(startIso, endIso, holidays = []) {
  let n = 0;
  const start = new Date(startIso + 'T00:00:00Z');
  const end = new Date(endIso + 'T00:00:00Z');
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 0;
  for (let d = new Date(start); d <= end; d.setUTCDate(d.getUTCDate() + 1)) {
    const dow = d.getUTCDay();
    const iso = d.toISOString().slice(0, 10);
    if (dow !== 0 && dow !== 6 && !holidays.some((h) => h.date === iso && h.status === 'Aktif')) {
      n++;
    }
    if (n > 366) return 0;
  }
  return n;
}

export function dmy(iso) {
  const s = String(iso || '');
  return `${s.slice(8, 10)}-${s.slice(5, 7)}-${s.slice(0, 4)}`;
}

export function todayLocalIso() {
  return new Date().toLocaleDateString('en-CA');
}
