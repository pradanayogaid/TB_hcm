import { createElement } from 'react';
import { createRoot } from 'react-dom/client';

/**
 * Jalur pemindahan bertahap: mesin HCM memanggil render() setiap kali halaman/state berubah.
 * Jika halaman aktif (`current`) terdaftar sebagai komponen React, render dialihkan ke React;
 * selain itu render lama berjalan seperti biasa. Alur HCM tidak berubah.
 */
export function installReactPages(pages) {
  const legacyRender = window.render;
  // Khusus uji/pembandingan: gambar halaman aktif dengan render HCM lama (komponen React dilepas dulu).
  window.__legacyRender = () => {
    if (root) { root.unmount(); root = null; mountedEl = null; }
    const el = document.getElementById('page');
    if (el) el.innerHTML = '';
    legacyRender();
  };

  let root = null;
  let mountedEl = null;
  let tick = 0;

  const currentPage = () => {
    try { return current; } catch { return undefined; } // `current` = let global milik app.js
  };

  window.render = function render() {
    const el = document.getElementById('page');
    const Page = pages[currentPage()];
    if (Page && el) {
      if (!root || mountedEl !== el) {
        if (root) root.unmount();
        root = createRoot(el);
        mountedEl = el;
        el.innerHTML = '';
      }
      root.render(createElement(Page, { tick: ++tick }));
      return;
    }
    if (root) {
      root.unmount();
      root = null;
      mountedEl = null;
      if (el) el.innerHTML = '';
    }
    legacyRender();
  };
}
