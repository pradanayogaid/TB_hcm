import { useEffect, useState } from 'react';
import { api } from './api';
import Login from './Login.jsx';

/**
 * React entry shell for the TekBer HCM app.
 * The legacy renderer is intentionally mounted after React renders the DOM
 * contract it expects; this keeps every existing module and interaction intact.
 */
export default function App() {
  // undefined = masih dicek, null = belum login
  const [user, setUser] = useState(undefined);

  useEffect(() => {
    api('/api/me').then(setUser).catch(() => setUser(null));
  }, []);

  if (user === undefined) return <p style={{ padding: 24 }}>Memuat...</p>;
  if (!user) return <Login onLogin={setUser} />;
  return <Shell user={user} />;
}

async function logout() {
  try {
    await api('/api/logout', { method: 'POST' });
    location.reload();
  } catch (err) {
    alert(err.message);
  }
}

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const el = document.createElement('script');
    el.src = src;
    el.async = false;
    el.onload = resolve;
    el.onerror = () => reject(new Error('Gagal memuat ' + src));
    document.body.appendChild(el);
  });
}

function Shell({ user }) {
  useEffect(() => {
    // dipakai app.js dan hcm.js (script biasa, tidak bisa import)
    window.api = api;
    window.userRole = user.role;
    // cegah muat ganda (React StrictMode menjalankan effect dua kali saat dev)
    if (window.__hcmBoot) return;
    window.__hcmBoot = true;
    // Urutan wajib: app.js, lalu hcm.js (memperluas app.js), baru init.
    // DOMContentLoaded sudah lewat saat modul ini jalan, jadi init dipanggil manual.
    loadScript('/assets/app.js')
      .then(() => loadScript('/assets/hcm.js'))
      .then(() => window.init?.())
      .catch(err => alert(err.message));
  }, []);

  return (
    <>
      <div className="app">
        <aside className="sidebar" id="sidebar">
          <div className="brand">
            <img src="/assets/logo-tekber.png" alt="TekBer ERP" />
            <button className="small-icon" id="collapseBtn" title="Sembunyikan sidebar" aria-label="Sembunyikan sidebar">
              <span className="ico" data-icon="chevron-left" />
            </button>
          </div>
          <div className="hcm-brand-label">HUMAN CAPITAL MANAGEMENT</div>
          <div className="navscroll" id="nav" />
          <div className="sidefoot"><span className="dot" /> MVP Presentasi Offline<small>HCM • V2.0 • Sebagian Modul Demo</small></div>
        </aside>
        <div className="workspace">
          <header className="topbar">
            <div className="top-left">
              <button className="small-icon hamburger" id="openMenu" aria-label="Buka menu"><span className="ico" data-icon="menu" /></button>
              <div className="globalsearch"><span className="ico" data-icon="search" /><input id="globalSearch" type="search" autoComplete="off" placeholder="Cari karyawan, pengajuan, atau modul..." /><div id="searchResults" className="search-results" hidden /></div>
            </div>
            <div className="topright">
              <span className="demo-tag">● SEBAGIAN MODUL DEMO</span>
              <button className="small-icon" id="themeBtn" title="Ganti tema terang / gelap" aria-label="Ganti tema"><span className="ico" data-icon="moon" /></button>
              <button className="small-icon" id="notifBtn" title="Notifikasi" aria-label="Notifikasi"><span className="ico" data-icon="bell" /><i /></button>
              <span className="vbar" /><span className="avatar">{user.name.split(' ').map(w => w[0]).slice(0, 2).join('')}</span>
              <div className="account">{user.name}<small>{user.employee?.position?.title ?? user.role}</small></div>
              <button className="small-icon" id="apiLogoutBtn" onClick={logout} title="Keluar" aria-label="Keluar"><span className="ico" data-icon="logout" /></button>
            </div>
          </header>
          <main className="main"><div id="page" /></main>
        </div>
      </div>
      <div id="modalRoot" /><div className="toast" id="toast" />
    </>
  );
}
