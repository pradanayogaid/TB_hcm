import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Icon from '../common/Icon';
import { useHcm } from '../../context/HcmContext';
import { useModal } from '../../context/ModalContext';
import { useToast } from '../../context/ToastContext';
import { buildNavMeta, pageToPath } from '../../utils/navigation';
import { logout } from '../../api/auth';

const THEME_KEY = 'tekber_hcm_theme';

export default function Topbar({ onOpenMenu, onOpenProfile }) {
  const { user, userRole, state, emp, pendingList, syncContractReminders } = useHcm();
  const { openModal, closeModal } = useModal();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [menuOpen, setMenuOpen] = useState(false);
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'));
  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const searchRef = useRef(null);

  const meta = useMemo(() => buildNavMeta(userRole), [userRole]);

  useEffect(() => {
    const onDocClick = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener('click', onDocClick);
    return () => document.removeEventListener('click', onDocClick);
  }, []);

  const toggleTheme = () => {
    const isDark = document.documentElement.classList.toggle('dark');
    setDark(isDark);
    try {
      localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light');
    } catch {
      // ignore storage error
    }
  };

  const handleNotifications = async () => {
    try {
      await syncContractReminders();
    } catch (err) {
      showToast('Pengingat kontrak tidak dapat diperbarui: ' + err.message);
      return;
    }
    const list = pendingList();
    openModal({
      title: 'Notifikasi',
      body: list.length ? (
        <div>
          {list.map((it, idx) => (
            <div className="listrow" key={idx}>
              <span className={`square-icon ${it.color}`}>
                <Icon name={it.icon} />
              </span>
              <div style={{ flex: 1 }}>
                <strong>{it.title}</strong>
                <small>{it.meta}</small>
              </div>
              <button
                type="button"
                className="link"
                onClick={() => {
                  closeModal();
                  navigate(pageToPath(it.page));
                }}
              >
                Buka
              </button>
            </div>
          ))}
        </div>
      ) : (
        <div className="muted">Tidak ada notifikasi baru.</div>
      ),
    });
  };

  const handleLogout = async () => {
    try {
      await logout();
      window.location.reload();
    } catch (err) {
      showToast(err.message || 'Gagal logout.');
    }
  };

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return null;
    const pages = Object.entries(meta)
      .filter(([, m]) => m.title.toLowerCase().includes(q))
      .slice(0, 5);
    const emps = (state.employees || [])
      .filter((e) => e.name.toLowerCase().includes(q) || String(e.id).toLowerCase().includes(q))
      .slice(0, 5);
    const leaves = (state.leaves || [])
      .filter((l) => String(l.no).toLowerCase().includes(q) || emp(l.emp).name.toLowerCase().includes(q))
      .slice(0, 3);
    const vacs = (state.vacancies || [])
      .filter((v) => String(v.title).toLowerCase().includes(q) || String(v.code).toLowerCase().includes(q))
      .slice(0, 3);
    return { pages, emps, leaves, vacs };
  }, [query, meta, state.employees, state.leaves, state.vacancies, emp]);

  const hasResults =
    searchResults &&
    (searchResults.pages.length ||
      searchResults.emps.length ||
      searchResults.leaves.length ||
      searchResults.vacs.length);

  return (
    <header className="topbar">
      <div className="top-left">
        <button
          type="button"
          className="small-icon hamburger"
          id="openMenu"
          aria-label="Buka menu"
          onClick={onOpenMenu}
        >
          <Icon name="menu" />
        </button>
        <div className="globalsearch" ref={searchRef}>
          <Icon name="search" />
          <input
            id="globalSearch"
            type="search"
            autoComplete="off"
            placeholder="Cari karyawan, pengajuan, atau modul..."
            value={query}
            onFocus={() => query.trim() && setSearchOpen(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setSearchOpen(!!e.target.value.trim());
            }}
          />
          {searchOpen && searchResults && (
            <div id="searchResults" className="search-results">
              {searchResults.pages.length > 0 && (
                <>
                  <div className="sr-label">MODUL</div>
                  {searchResults.pages.map(([id, m]) => (
                    <button
                      type="button"
                      key={id}
                      className="sr-item"
                      onClick={() => {
                        setSearchOpen(false);
                        navigate(pageToPath(id));
                      }}
                    >
                      <span className="sr-title">{m.title}</span>
                      <small>{m.group}</small>
                    </button>
                  ))}
                </>
              )}
              {searchResults.emps.length > 0 && (
                <>
                  <div className="sr-label">KARYAWAN</div>
                  {searchResults.emps.map((e) => (
                    <button
                      type="button"
                      key={e.id}
                      className="sr-item"
                      onClick={() => {
                        setSearchOpen(false);
                        navigate(pageToPath('employee-detail', e.id));
                      }}
                    >
                      <span className="sr-title">{e.name}</span>
                      <small>
                        {e.id} · {e.position}
                      </small>
                    </button>
                  ))}
                </>
              )}
              {searchResults.leaves.length > 0 && (
                <>
                  <div className="sr-label">PENGAJUAN</div>
                  {searchResults.leaves.map((l) => (
                    <button
                      type="button"
                      key={l.no}
                      className="sr-item"
                      onClick={() => {
                        setSearchOpen(false);
                        navigate(pageToPath('leave-requests'));
                      }}
                    >
                      <span className="sr-title">
                        {l.no} · {l.type}
                      </span>
                      <small>{emp(l.emp).name}</small>
                    </button>
                  ))}
                </>
              )}
              {searchResults.vacs.length > 0 && (
                <>
                  <div className="sr-label">LOWONGAN</div>
                  {searchResults.vacs.map((v) => (
                    <button
                      type="button"
                      key={v.code}
                      className="sr-item"
                      onClick={() => {
                        setSearchOpen(false);
                        navigate(pageToPath('job-vacancies'));
                      }}
                    >
                      <span className="sr-title">{v.title}</span>
                      <small>
                        {v.code} · {v.dept}
                      </small>
                    </button>
                  ))}
                </>
              )}
              {!hasResults && <div className="sr-empty">Tidak ada hasil untuk “{query}”.</div>}
            </div>
          )}
        </div>
      </div>

      <div className="topright">
        <span className="demo-tag">● SEBAGIAN MODUL DEMO</span>
        <button
          type="button"
          className="small-icon"
          id="themeBtn"
          title="Ganti tema terang / gelap"
          aria-label="Ganti tema"
          onClick={toggleTheme}
        >
          <Icon name={dark ? 'sun' : 'moon'} />
        </button>
        <button
          type="button"
          className="small-icon"
          id="notifBtn"
          title="Notifikasi"
          aria-label="Notifikasi"
          onClick={handleNotifications}
        >
          <Icon name="bell" />
          <i />
        </button>
        <span className="vbar" />
        <div className="account-menu">
          <button
            type="button"
            className="account-menu-trigger"
            aria-expanded={menuOpen}
            aria-label="Menu akun"
            onClick={() => setMenuOpen((o) => !o)}
          >
            <span className="avatar avatar-profile">
              <Icon name="user" />
            </span>
            <span className="account">
              {user.name}
              <small>{user.employee?.position?.title ?? user.role}</small>
            </span>
            <span className="account-menu-chevron">⌄</span>
          </button>
          {menuOpen && (
            <div className="account-menu-dropdown">
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenProfile();
                }}
              >
                <Icon name="user" />
                <span>Profil Saya</span>
              </button>
              {['admin', 'hrd'].includes(user.role) && (
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    navigate(pageToPath('accounts'));
                  }}
                >
                  <Icon name="users" />
                  <span>Manajemen User</span>
                </button>
              )}
              <button
                type="button"
                id="apiLogoutBtn"
                onClick={handleLogout}
                className="account-menu-logout"
              >
                <Icon name="logout" />
                <span>Logout</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
