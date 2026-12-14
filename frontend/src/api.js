// Klien API untuk Laravel Sanctum (SPA cookie). Dipakai React dan dibagikan ke mesin HCM lewat window.api.
function cookie(name) {
  const m = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'));
  return m ? decodeURIComponent(m[1]) : null;
}

export async function api(path, opts = {}) {
  const method = (opts.method || 'GET').toUpperCase();
  const headers = { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' };
  if (method !== 'GET' && method !== 'HEAD') {
    if (!cookie('XSRF-TOKEN')) await fetch('/sanctum/csrf-cookie', { credentials: 'include' });
    headers['X-XSRF-TOKEN'] = cookie('XSRF-TOKEN') || '';
  }
  let body;
  if (opts.body instanceof FormData) body = opts.body;
  else if (opts.body !== undefined) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(opts.body);
  }
  const res = await fetch(path, { method, headers, body, credentials: 'include' });
  if (res.status === 204) return null;
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { /* bukan JSON */ }
  if (!res.ok) {
    const firstErr = data && data.errors ? Object.values(data.errors).flat()[0] : null;
    const err = new Error(firstErr || (data && data.message) || res.statusText || 'Terjadi kesalahan');
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}
