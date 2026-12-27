import { api, apiUrl } from '../api';
import { installReactPages } from './seam.jsx';
import pages from '../pages';

// Naikkan angka ini setiap kali app.js / hcm.js di public/legacy diganti, agar browser tidak memakai cache lama.
const LEGACY_VERSION = '115';

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const el = document.createElement('script');
    el.src = src + '?v=' + LEGACY_VERSION;
    el.async = false;
    el.onload = resolve;
    el.onerror = () => reject(new Error('Gagal memuat ' + src));
    document.body.appendChild(el);
  });
}

// Mesin HCM adalah script biasa (fungsi global, saling menimpa), jadi urutan wajib: app.js > hcm.js > seam > init.
export async function bootLegacy(user) {
  if (window.__hcmBoot) {
    // React/Vite dapat memasang ulang Shell saat HMR. Mesin legacy tidak perlu
    // dimuat ulang, tetapi node #nav dan #page yang baru perlu dirender lagi.
    if (typeof window.nav === 'function') window.nav();
    if (typeof window.render === 'function') window.render();
    return;
  }
  window.__hcmBoot = true;
  window.api = api;
  window.apiUrl = apiUrl;
  document.addEventListener('click', event => {
    const anchor = event.target instanceof Element ? event.target.closest('a[href^="/api/"]') : null;
    if (anchor) anchor.href = apiUrl(anchor.getAttribute('href'));
  }, true);
  window.userRole = user.role;
  window.userPermissions = user.permissions || [];
  window.hcmCan = permission => user.role === 'admin' || window.userPermissions.includes(permission);
  await loadScript('/legacy/app.js');
  await loadScript('/legacy/hcm.js');
  await loadScript('/legacy/hcm_api.js');
  await loadScript('/legacy/hcm_leave_api.js');
  await loadScript('/legacy/hcm_ts_api.js');
  await loadScript('/legacy/hcm_payroll_api.js');
  await loadScript('/legacy/hcm_recruitment_api.js');
  await loadScript('/legacy/hcm_hradmin_api.js');
  installReactPages(pages);
  window.init();
}
