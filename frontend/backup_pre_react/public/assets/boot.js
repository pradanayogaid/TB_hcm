/* Boot HCM statis: window.api (Sanctum SPA cookie), login, lalu memuat app.js > hcm.js > init(). */
(function () {
  'use strict';
  const $ = s => document.querySelector(s);

  try { if (localStorage.getItem('tekber_hcm_theme') === 'dark') document.documentElement.classList.add('dark'); } catch (e) { /* abaikan */ }

  function cookie(name) {
    const m = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'));
    return m ? decodeURIComponent(m[1]) : null;
  }

  async function api(path, opts) {
    opts = opts || {};
    const method = (opts.method || 'GET').toUpperCase();
    const headers = { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' };
    if (method !== 'GET' && method !== 'HEAD') {
      if (!cookie('XSRF-TOKEN')) await fetch('/sanctum/csrf-cookie', { credentials: 'include' });
      headers['X-XSRF-TOKEN'] = cookie('XSRF-TOKEN') || '';
    }
    let body;
    if (opts.body instanceof FormData) body = opts.body;
    else if (opts.body !== undefined) { headers['Content-Type'] = 'application/json'; body = JSON.stringify(opts.body); }
    const res = await fetch(path, { method, headers, body, credentials: 'include' });
    if (res.status === 204) return null;
    const text = await res.text();
    let data = null;
    try { data = text ? JSON.parse(text) : null; } catch (e) { /* bukan JSON */ }
    if (!res.ok) {
      const firstErr = data && data.errors ? Object.values(data.errors).flat()[0] : null;
      const err = new Error(firstErr || (data && data.message) || res.statusText || 'Terjadi kesalahan');
      err.status = res.status; err.data = data;
      throw err;
    }
    return data;
  }
  window.api = api;

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const el = document.createElement('script');
      el.src = src; el.async = false;
      el.onload = resolve;
      el.onerror = () => reject(new Error('Gagal memuat ' + src));
      document.body.appendChild(el);
    });
  }

  let started = false;
  async function startApp(user) {
    if (started) return;
    started = true;
    $('#loadingView').hidden = true;
    $('#loginView').hidden = true;
    $('#appView').hidden = false;
    window.userRole = user.role;
    $('#userAvatar').textContent = String(user.name || '?').split(' ').map(w => w[0]).slice(0, 2).join('');
    $('#userName').textContent = user.name || '';
    $('#userTitle').textContent = (user.employee && user.employee.position && user.employee.position.title) || user.role || '';
    $('#apiLogoutBtn').addEventListener('click', async () => {
      try { await api('/api/logout', { method: 'POST' }); location.reload(); } catch (err) { alert(err.message); }
    });
    try {
      await loadScript('/assets/app.js');
      await loadScript('/assets/hcm.js');
      window.init();
    } catch (err) { alert(err.message); }
  }

  function showLogin() {
    $('#loadingView').hidden = true;
    $('#appView').hidden = true;
    $('#loginView').hidden = false;
  }

  $('#loginForm').addEventListener('submit', async ev => {
    ev.preventDefault();
    const btn = $('#loginBtn'), box = $('#loginError');
    box.hidden = true; btn.disabled = true;
    try {
      await api('/api/login', { method: 'POST', body: { email: $('#loginEmail').value.trim(), password: $('#loginPassword').value } });
      const user = await api('/api/me');
      await startApp(user);
    } catch (err) {
      box.textContent = err.message; box.hidden = false;
    } finally { btn.disabled = false; }
  });

  api('/api/me').then(startApp).catch(showLogin);
})();
