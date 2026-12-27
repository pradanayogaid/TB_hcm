// Klien API untuk Laravel Sanctum (SPA cookie), termasuk deployment lintas subdomain.
const API_BASE = (import.meta.env.VITE_API_BASE_URL || import.meta.env.VITE_API_BASE || (import.meta.env.PROD ? 'https://apihcm.tekber.co.id' : '')).replace(/\/+$/, '');

export function apiUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  return `${API_BASE}${path.startsWith('/') ? path : `/${path}`}`;
}

function cookie(name: string) {
  const m = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'));
  return m ? decodeURIComponent(m[1]) : null;
}

export async function api<T = unknown>(path: string, opts: { method?: string; body?: unknown } = {}): Promise<T> {
  const method = (opts.method || 'GET').toUpperCase();
  const headers: Record<string, string> = { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' };
  if (method !== 'GET' && method !== 'HEAD') {
    if (!cookie('XSRF-TOKEN')) await fetch(apiUrl('/sanctum/csrf-cookie'), { credentials: 'include' });
    headers['X-XSRF-TOKEN'] = cookie('XSRF-TOKEN') || '';
  }
  let body;
  if (opts.body instanceof FormData) body = opts.body;
  else if (opts.body !== undefined) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(opts.body);
  }
  const res = await fetch(apiUrl(path), { method, headers, body, credentials: 'include' });
  if (res.status === 204) return null as T;
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { /* bukan JSON */ }
  if (!res.ok) {
    if (res.status === 401 && path !== '/api/me' && path !== '/api/login') {
      window.dispatchEvent(new Event('hcm:session-expired'));
    }
    const firstErr = data && data.errors ? Object.values(data.errors).flat()[0] : null;
    const err = new Error(String(res.status === 401 ? 'Sesi login berakhir. Silakan masuk kembali.' : firstErr || data?.message || res.statusText || 'Terjadi kesalahan')) as Error & { status: number; data: unknown };
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}
