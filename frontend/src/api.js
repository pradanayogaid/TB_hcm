export async function api(path, { method = 'GET', body } = {}) {
  const token = document.cookie.match(/(?:^|; )XSRF-TOKEN=([^;]*)/)?.[1];
  const res = await fetch(path, {
    method,
    credentials: 'same-origin',
    headers: {
      Accept: 'application/json',
      ...(!(body instanceof FormData) && { 'Content-Type': 'application/json' }),
      ...(token && { 'X-XSRF-TOKEN': decodeURIComponent(token) }),
    },
    body: body instanceof FormData ? body : body && JSON.stringify(body),
  });
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.message || `Gagal (HTTP ${res.status})`);
  return data;
}
