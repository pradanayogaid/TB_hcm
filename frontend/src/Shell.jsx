import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { api } from './api';
import { bootLegacy } from './legacy/loader';
import './design-system.css';
import './profile.css';
import './sidebar-accounting.css';
import './header-accounting.css';

async function logout() {
  try {
    await api('/api/logout', { method: 'POST' });
    location.reload();
  } catch (err) {
    alert(err.message);
  }
}

// Peta halaman legacy <-> URL React Router (legacy go() tetap mesin render).
const PAGE_PATH = {
  overview: '/dashboard',
  'employee-directory': '/direktori-karyawan',
};

function pathFor(page, param) {
  if (page === 'employee-detail') return param ? '/direktori-karyawan/' + encodeURIComponent(param) : '/direktori-karyawan';
  return PAGE_PATH[page] || '/' + page;
}

function pageForPath(path) {
  const parts = String(path || '/').split('/').filter(Boolean).map(s => {
    try { return decodeURIComponent(s); } catch { return s; }
  });
  if (parts.length === 0 || parts[0] === 'dashboard') return { page: 'overview' };
  if (parts[0] === 'direktori-karyawan') {
    return parts[1] ? { page: 'employee-detail', param: parts[1] } : { page: 'employee-directory' };
  }
  return { page: parts[0] };
}

// Kerangka halaman. Isi #nav dan #page digambar mesin HCM / komponen halaman, jadi jangan beri children di keduanya.
export default function Shell({ user }) {
  const [profileOpen, setProfileOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const accountMenuRef = useRef(null);
  const [pageTitle, setPageTitle] = useState('Dashboard HCM');

  useEffect(() => {
    const updateTitle = event => {
      setPageTitle(event.detail?.title || 'Dashboard HCM');
      setProfileOpen(false);
      setAccountMenuOpen(false);
    };
    window.addEventListener('hcm:page-change', updateTitle);
    return () => window.removeEventListener('hcm:page-change', updateTitle);
  }, []);

  useEffect(() => {
    if (!accountMenuOpen) return;
    const closeOnOutsideClick = event => {
      if (!accountMenuRef.current?.contains(event.target)) setAccountMenuOpen(false);
    };
    const closeOnEscape = event => {
      if (event.key === 'Escape') setAccountMenuOpen(false);
    };
    document.addEventListener('pointerdown', closeOnOutsideClick);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsideClick);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [accountMenuOpen]);

  const location = useLocation();
  const navigate = useNavigate();
  const pathRef = useRef(location.pathname);
  pathRef.current = location.pathname;
  const syncedRef = useRef('');

  const syncFromPath = (path) => {
    if (path === '/' || path === '/dashboard') return;
    if (syncedRef.current === path) return;
    const t = pageForPath(path);
    if (t.page === 'employee-detail') {
      if (typeof window.__hcmOpenEmployee !== 'function' || !t.param) return;
      syncedRef.current = path;
      window.__hcmOpenEmployee(t.param);
      return;
    }
    if (typeof window.__hcmCurrentPage === 'function' && window.__hcmCurrentPage() === t.page) {
      syncedRef.current = path;
      return;
    }
    if (typeof window.go === 'function') {
      syncedRef.current = path;
      window.go(t.page);
    }
  };

  useEffect(() => {
    window.__hcmNavigate = (page, param) => {
      // Pindah menu menutup halaman Profil Saya supaya tidak menutupi halaman lain.
      setProfileOpen(false);
      setAccountMenuOpen(false);
      const p = pathFor(page, param);
      if (p && p !== pathRef.current) navigate(p);
    };
    return () => { delete window.__hcmNavigate; };
  }, [navigate]);

  useEffect(() => {
    bootLegacy(user)
      .then(() => syncFromPath(pathRef.current))
      .catch(err => alert(err.message));
  }, [user]);

  useEffect(() => {
    syncFromPath(location.pathname);
  }, [location.pathname]);

  const initials = String(user.name || '?').split(' ').map(w => w[0]).slice(0, 2).join('');

  return (
    <>
      <div className="app">
        <aside className="sidebar hcm-sidebar" id="sidebar">
          <div className="brand">
            <div className="brand-logo-wrap">
              <img id="sidebarBrandLogo" src="/assets/brand/Logo ERP Tekber.png" alt="TekBer ERP" />
            </div>
            <div className="sidebar-header-actions">
              <button className="small-icon sidebar-search-toggle" id="sidebarSearchBtn" type="button" title="Cari menu" aria-label="Cari menu" aria-expanded="false"><span className="ico" data-icon="search" /></button>
              <button className="small-icon sidebar-collapse-toggle" id="collapseBtn" type="button" title="Perkecil sidebar" aria-label="Perkecil sidebar" aria-expanded="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M9 4v16" /></svg>
              </button>
            </div>
            <button className="small-icon sidebar-close" id="closeSidebar" type="button" aria-label="Tutup sidebar"><span className="ico" data-icon="x" /></button>
          </div>
          <div className="navscroll">
            <div className="sidebar-search-wrap" id="sidebarSearchWrap" hidden>
              <input id="sidebarSearchInput" className="sidebar-menu-search" type="search" autoComplete="off" placeholder="Cari menu..." aria-label="Cari menu aplikasi" />
            </div>
            <div id="nav" />
          </div>
        </aside>
        <button className="sidebar-overlay" id="sidebarOverlay" type="button" aria-label="Tutup sidebar" />
        <div className="workspace">
          <header className="topbar hcm-topbar">
            <div className="top-left">
              <button className="header-page-title header-page-trigger" id="openMenu" type="button" title="Buka sidebar" aria-label="Buka sidebar">{profileOpen ? 'Profil Saya' : pageTitle}</button>
            </div>
            <div className="topright">
              <button className="small-icon header-icon-button" id="notifBtn" title="Notifikasi" aria-label="Notifikasi"><span className="ico" data-icon="bell" /><i /></button>
              <div className="account-menu" ref={accountMenuRef}>
                <button
                  className={`account-menu-trigger profile-trigger ${accountMenuOpen ? 'is-open' : ''}`}
                  type="button"
                  onClick={() => {
                    if (profileOpen) {
                      setProfileOpen(false);
                      setAccountMenuOpen(false);
                    } else {
                      setAccountMenuOpen(open => !open);
                    }
                  }}
                  aria-expanded={accountMenuOpen}
                  aria-label="Menu akun"
                >
                  <span className="avatar avatar-profile">{initials.toUpperCase()}</span>
                  <span className="account">{user.name}<small>{user.employee?.position?.title ?? user.role_name ?? user.role}</small></span>
                  <span className="account-menu-chevron"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg></span>
                </button>
                {accountMenuOpen && (
                  <div className="account-menu-dropdown">
                    <button
                      type="button"
                      className="account-menu-item"
                      onClick={() => {
                        setAccountMenuOpen(false);
                        setProfileOpen(true);
                      }}
                    >
                      <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.5"/><path d="M5 20c.6-3.5 2.9-5.5 7-5.5s6.4 2 7 5.5"/></svg>
                      <span>Profil Saya</span>
                    </button>
                    <button type="button" className="account-menu-item" onClick={() => { setAccountMenuOpen(false); window.go?.('settings-roles'); }}>
                      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 19 6v5c0 4.6-2.8 7.7-7 10-4.2-2.3-7-5.4-7-10V6l7-3Z"/><path d="m9 12 2 2 4-4"/></svg><span>Roles &amp; Permissions</span>
                    </button>
                    <button type="button" className="account-menu-item" onClick={() => { setAccountMenuOpen(false); window.go?.('settings-hr'); }}>
                      <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19 13.5 20 15l-2 3-2-.5-2 1-.5 2h-3L10 19l-2-1-2 .5-2-3 1-1.5v-3L4 10l2-3 2 .5 2-1 .5-2h3L14 6.5l2 1 2-.5 2 3-1 1.5v2Z"/></svg><span>Pengaturan System</span>
                    </button>
                    <button type="button" className="account-menu-item" onClick={() => { setAccountMenuOpen(false); window.go?.('ess'); }}>
                      <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="3" width="12" height="18" rx="2"/><path d="M10 6h4M11 18h2"/></svg><span>TB Mobile</span>
                    </button>
                    {(user.role === 'admin' || user.permissions?.includes('accounts')) && (
                      <button type="button" className="account-menu-item" onClick={() => { setAccountMenuOpen(false); setProfileOpen(false); navigate('/accounts'); }}>
                        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3"/><path d="M3 19c.5-3.2 2.5-5 6-5 2.1 0 3.7.7 4.8 2M16 11a3 3 0 1 0 0-6M17 14c2.5.6 3.8 2.2 4 5"/></svg><span>Manajemen User</span>
                      </button>
                    )}
                    <button type="button" id="apiLogoutBtn" onClick={logout} className="account-menu-item account-menu-logout">
                      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 5H5v14h5M14 8l4 4-4 4M18 12H9"/></svg>
                      <span>Logout</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </header>
          <main className="main">
            <div id="page" hidden={profileOpen} />
            <section className="profile-page" hidden={!profileOpen}>
              <div className="profile-page-heading">
                <div>
                  <div className="profile-breadcrumb">Pengaturan / Profil Saya</div>
                  <h1>Profil Saya</h1>
                  <p>Informasi akun dan kepegawaian Anda.</p>
                </div>
              </div>
              <div className="profile-panel">
            <div className="profile-details">
              <div className="profile-section-title">Informasi Akun</div>
              <div><small>Nama Lengkap</small><strong>{user.name || '-'}</strong></div>
              <div><small>Email</small><strong>{user.email || '-'}</strong></div>
              <div><small>Status Akun</small><strong>{user.is_active ? 'ACTIVE' : 'INACTIVE'}</strong></div>
              <div><small>Role Aktif</small><strong>{user.role_name || user.role || '-'}</strong></div>
              <div><small>Tanggal Akun Dibuat</small><strong>{user.account_created_at || '-'}</strong></div>

              {user.employee && (
                <>
                  <div className="profile-section-title">Informasi Kepegawaian</div>
                  <div><small>Kode Karyawan</small><strong>{user.employee.code || '-'}</strong></div>
                  <div><small>Jabatan</small><strong>{user.employee.position?.title || '-'}</strong></div>
                  <div><small>Level Jabatan</small><strong>{user.employee.position?.level || '-'}</strong></div>
                  <div><small>Departemen</small><strong>{user.employee.position?.department?.name || '-'}</strong></div>
                  <div><small>Atasan Langsung</small><strong>{user.employee.manager?.name || '-'}</strong></div>
                  <div><small>Tanggal Bergabung</small><strong>{user.employee.join_date || '-'}</strong></div>
                  <div><small>Jenis Pekerjaan</small><strong>{user.employee.employment_type || '-'}</strong></div>
                  <div><small>Status Kepegawaian</small><strong>{user.employee.status || '-'}</strong></div>
                  <div><small>Lokasi Kerja</small><strong>{user.employee.work_location || '-'}</strong></div>
                </>
              )}
            </div>
              </div>
            </section>
          </main>
        </div>
      </div>
      <div id="modalRoot" /><div className="toast" id="toast" />
    </>
  );
}
