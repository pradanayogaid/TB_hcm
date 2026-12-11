import { useEffect, useState } from 'react';
import { api } from './api';
import Login from './Login.jsx';

/**
 * React entry shell for the existing TekBer HRIS presentation app.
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

function Shell({ user }) {
  useEffect(() => {
    // dipakai app.js (script biasa, tidak bisa import)
    window.api = api;
    window.userRole = user.role;
    const script = document.createElement('script');
    script.src = '/assets/app.js';
    script.async = false;
    // Vite loads this module after DOMContentLoaded, so the legacy renderer's
    // DOMContentLoaded listener has already missed its event.
    script.onload = () => window.init?.();
    document.body.appendChild(script);
    return () => script.remove();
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
          <div className="navscroll" id="nav" />
          <div className="sidefoot"><span className="dot" /> MVP Presentasi Offline<small>HRIS • V1.0 • Data Simulasi</small></div>
        </aside>
        <div className="workspace">
          <header className="topbar">
            <div className="top-left">
              <button className="small-icon hamburger" id="openMenu" aria-label="Buka menu"><span className="ico" data-icon="menu" /></button>
              <div className="globalsearch"><span className="ico" data-icon="search" /><input id="globalSearch" type="search" autoComplete="off" placeholder="Cari karyawan, pengajuan, atau modul..." /><div id="searchResults" className="search-results" hidden /></div>
            </div>
            <div className="topright">
              <span className="demo-tag">● DEMO OFFLINE</span>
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
