function getCookie(name) {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = document.cookie.match(new RegExp('(?:^|;\\s*)' + escaped + '=([^;]*)'));
  return match ? decodeURIComponent(match[1]) : null;
}

export async function apiRequest(path, options = {}) {
  const method = (options.method || 'GET').toUpperCase();
  const headers = {
    Accept: 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
    ...(options.headers || {}),
  };

  if (method !== 'GET' && method !== 'HEAD') {
    if (!getCookie('XSRF-TOKEN')) {
      await fetch('/sanctum/csrf-cookie', { credentials: 'include' });
    }
    headers['X-XSRF-TOKEN'] = getCookie('XSRF-TOKEN') || '';
  }

  let body;
  if (options.body instanceof FormData) {
    body = options.body;
  } else if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(options.body);
  }

  const response = await fetch(path, {
    method,
    headers,
    body,
    credentials: 'include',
  });

  if (response.status === 204) return null;

  const text = await response.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }

  if (!response.ok) {
    const firstError = data && data.errors ? Object.values(data.errors).flat()[0] : null;
    const error = new Error(firstError || (data && data.message) || response.statusText || 'Terjadi kesalahan');
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}
