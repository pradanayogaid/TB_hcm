export const FMT = (n) => 'Rp ' + Math.round(Number(n) || 0).toLocaleString('id-ID');

export const NUM = (n) => (Number(n) || 0).toLocaleString('id-ID');

export const moneyValue = (v) => FMT(Number(v || 0));

export const short = (n) => {
  const num = Number(n) || 0;
  if (Math.abs(num) >= 1e9) {
    return 'Rp ' + (num / 1e9).toLocaleString('id-ID', { maximumFractionDigits: 2 }) + ' M';
  }
  if (Math.abs(num) >= 1e6) {
    return 'Rp ' + (num / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' Jt';
  }
  return FMT(num);
};

export const initials = (name) =>
  String(name || '?')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => (w[0] ? w[0].toUpperCase() : ''))
    .join('');

export const nextId = (prefix, arr, key, pad = 3) => {
  const max = (arr || []).reduce((m, item) => {
    const val = parseInt(String(item[key] || '').split('-').pop(), 10);
    return Number.isNaN(val) ? m : Math.max(m, val);
  }, 0);
  return prefix + String(max + 1).padStart(pad, '0');
};

export function extractText(node) {
  if (node == null || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(extractText).join(' ');
  if (typeof node === 'object' && node.props && node.props.children !== undefined) {
    return extractText(node.props.children);
  }
  return '';
}
