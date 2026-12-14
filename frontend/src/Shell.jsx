import { useEffect } from 'react';
import { api } from './api';
import { bootLegacy } from './legacy/loader';

async function logout() {
  try {
    await api('/api/logout', { method: 'POST' });
    location.reload();
  } catch (err) {
    alert(err.message);
  }
}

// Kerangka halaman. Isi #nav dan #page digambar mesin HCM / komponen halaman, jadi jangan beri children di keduanya.
export default function Shell({ user }) {
  useEffect(() => {
    bootLegacy(user).catch(err => alert(err.message));
  }, [user]);

  const initials = String(user.name || '?').split(' ').map(w => w[0]).slice(0, 2).join('');

  return (
    <>
      <div className="app">
        <aside className="sidebar" id="sidebar">
          <div className="brand">
            <img src="/assets/logo-tekber.png" alt="TekBer ERP" />
            <button className="small-icon" id="collapseBtn" title="Sembunyikan sidebar" aria-label="Sembunyikan sidebar"><span className="ico" data-icon="chevron-left" /></button>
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
              <span className="vbar" /><span className="avatar">{initials}</span>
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
