import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api';
import type { SessionUser } from '../session';
import { Bell, BriefcaseBusiness, Calculator, CalendarDays, Check, ChevronDown, ChevronUp, Clock3, FileText, Folder, History, LayoutDashboard, List, LogOut, MapPin, PanelLeft, Pencil, Search, Settings, ShieldCheck, Smartphone, UserRound, UsersRound, type LucideIcon } from 'lucide-react';
import Dashboard from './Dashboard';
import AttendanceDashboard from './AttendanceDashboard';
import RecruitmentDashboard from './RecruitmentDashboard';
import AccountsPage from './AccountsPage';
import RolesPage from './RolesPage';
import AnnouncementsPage from './AnnouncementsPage';
import BroadcastMailSettingsPage from './BroadcastMailSettingsPage';
import SystemSettingsPage from './SystemSettingsPage';
import './dashboard-shell.css';

type MenuItem = { label: string; path: string; icon: string };
type MenuGroup = { label: string; items: MenuItem[] };

const groups: MenuGroup[] = [
  { label: 'DASHBOARD', items: [
    { label: 'Dashboard HCM', path: '/dashboard', icon: 'grid' },
    { label: 'Dashboard Kehadiran', path: '/dash-attendance', icon: 'clock' },
    { label: 'Dashboard Rekrutmen', path: '/dash-recruitment', icon: 'briefcase' },
  ] },
  { label: 'EMPLOYEE MANAGEMENT', items: [
    { label: 'Direktori Karyawan', path: '/direktori-karyawan', icon: 'users' },
    { label: 'Offering Letter', path: '/offering-letters', icon: 'file' },
    { label: 'Kontrak Kerja', path: '/employee-contracts', icon: 'file' },
    { label: 'Dokumen Karyawan', path: '/employee-documents', icon: 'folder' },
    { label: 'Riwayat Kerja', path: '/employee-history', icon: 'history' },
    { label: 'Pengakhiran Kerja', path: '/employee-offboarding', icon: 'users' },
  ] },
  { label: 'ATTENDANCE', items: [
    { label: 'Absensi Hari Ini', path: '/attendance-today', icon: 'clock' },
    { label: 'Jadwal & Shift', path: '/attendance-schedule', icon: 'calendar' },
    { label: 'Lokasi Kerja', path: '/attendance-location', icon: 'pin' },
    { label: 'Koreksi Absensi', path: '/attendance-correction', icon: 'edit' },
    { label: 'Rekap Absensi', path: '/attendance-recap', icon: 'list' },
  ] },
  { label: 'LEAVE MANAGEMENT', items: [
    { label: 'Pengajuan Cuti & Izin', path: '/leave-requests', icon: 'calendar' },
    { label: 'Jenis Cuti', path: '/leave-types', icon: 'list' },
    { label: 'Rekap Cuti', path: '/leave-recap', icon: 'list' },
  ] },
  { label: 'TIMESHEET & OVERTIME', items: [
    { label: 'Pengajuan Lembur', path: '/overtime-requests', icon: 'clock' },
    { label: 'Persetujuan Lembur', path: '/overtime-approval', icon: 'check' },
    { label: 'Rekap Lembur', path: '/overtime-recap', icon: 'list' },
  ] },
  { label: 'PAYROLL MANAGEMENT', items: [
    { label: 'Komponen Gaji', path: '/salary-components', icon: 'list' },
    { label: 'Gaji Karyawan', path: '/employee-salary-components', icon: 'users' },
    { label: 'Periode Penggajian', path: '/salary-periods', icon: 'calendar' },
    { label: 'Perhitungan Gaji', path: '/salary-calc', icon: 'calculator' },
    { label: 'Slip Gaji', path: '/payslips', icon: 'file' },
    { label: 'Riwayat Gaji', path: '/salary-history', icon: 'history' },
  ] },
  { label: 'RECRUITMENT', items: [
    { label: 'Lowongan Kerja', path: '/lowongan', icon: 'briefcase' },
    { label: 'Pelamar', path: '/pelamar', icon: 'users' },
    { label: 'Tahapan Seleksi', path: '/recruitment-selections', icon: 'check' },
    { label: 'Riwayat Rekrutmen', path: '/recruitment-history', icon: 'history' },
  ] },
  { label: 'HR ADMINISTRATION', items: [
    { label: 'Pengumuman', path: '/announcements', icon: 'file' },
    { label: 'Surat Peringatan', path: '/warnings', icon: 'file' },
    { label: 'Riwayat Kedisiplinan', path: '/discipline', icon: 'history' },
    { label: 'Kebijakan Perusahaan', path: '/policies', icon: 'file' },
  ] },
];

const icons: Record<string, LucideIcon> = {
  grid: LayoutDashboard,
  clock: Clock3,
  briefcase: BriefcaseBusiness,
  users: UsersRound,
  file: FileText,
  folder: Folder,
  history: History,
  calendar: CalendarDays,
  pin: MapPin,
  edit: Pencil,
  list: List,
  search: Search,
  bell: Bell,
  check: Check,
  calculator: Calculator,
  sidebar: PanelLeft,
};

const pathPermission: Record<string, string> = {
  '/dashboard': 'dashboard', '/dash-attendance': 'dashboard-attendance', '/dash-recruitment': 'dashboard-recruitment', '/accounts': 'accounts', '/settings-roles': 'settings-roles', '/settings-email': 'settings-roles', '/settings-hr': 'settings-roles',
  '/direktori-karyawan': 'employees', '/offering-letters': 'offering-letters', '/employee-contracts': 'contracts',
  '/employee-documents': 'employee-documents', '/employee-history': 'work-history', '/employee-offboarding': 'termination',
  '/attendance-today': 'attendance-today', '/attendance-schedule': 'schedules', '/attendance-location': 'work-locations',
  '/attendance-correction': 'attendance-corrections', '/attendance-recap': 'attendance-recap',
  '/leave-requests': 'leave-requests', '/leave-types': 'leave-types', '/leave-recap': 'leave-recap',
  '/overtime-requests': 'overtime-requests', '/overtime-approval': 'overtime-approval', '/overtime-recap': 'overtime-recap',
  '/salary-components': 'salary-components', '/employee-salary-components': 'employee-salary-components',
  '/salary-periods': 'salary-periods', '/salary-calc': 'salary-calc', '/payslips': 'payslips', '/salary-history': 'salary-history',
  '/lowongan': 'recruitment-jobs', '/pelamar': 'applicants', '/recruitment-selections': 'recruitment-stages', '/recruitment-history': 'recruitment-history',
  '/announcements': 'announcements', '/warnings': 'warning-letters', '/discipline': 'discipline-history', '/policies': 'company-policies',
};

function Icon({ name }: { name: string }) {
  const Component = icons[name] || List;
  return <Component size={17} strokeWidth={1.8} aria-hidden="true" />;
}

export default function DashboardShell({ user }: { user: SessionUser }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [openGroups, setOpenGroups] = useState<string[]>(['DASHBOARD']);
  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const accountMenuRef = useRef<HTMLDivElement>(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const can = (permission: string) => user.role === 'admin' || user.permissions?.includes(permission) === true;
  const visibleGroups = useMemo(() => groups.map(group => ({
    ...group,
    items: group.items.filter(item => item.label.toLowerCase().includes(query.toLowerCase()) && can(pathPermission[item.path] || 'dashboard')),
  })).filter(group => group.items.length), [query, user.permissions, user.role]);
  const initials = user.name.split(' ').map(word => word[0]).slice(0, 2).join('').toUpperCase();
  const currentPermission = pathPermission[location.pathname] || (location.pathname.startsWith('/announcements/') ? 'announcements' : 'dashboard');
  const currentPageAllowed = can(currentPermission);
  const dashboardDenied = location.pathname === '/dashboard' && !can('dashboard');
  const profileRoute = location.pathname === '/profile';
  const showOwnProfile = profileOpen || profileRoute || dashboardDenied;

  useEffect(() => {
    if (!accountOpen) return;
    const closeOutside = (event: PointerEvent) => {
      if (!accountMenuRef.current?.contains(event.target as Node)) setAccountOpen(false);
    };
    const closeEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setAccountOpen(false);
    };
    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('keydown', closeEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOutside);
      document.removeEventListener('keydown', closeEscape);
    };
  }, [accountOpen]);

  function toggleGroup(label: string) {
    setOpenGroups(current => current.includes(label) ? current.filter(item => item !== label) : [...current, label]);
  }

  async function logout() {
    try {
      await api('/api/logout', { method: 'POST' });
      window.location.assign('/login');
    } catch {
      setAccountOpen(false);
    }
  }

  return <div className={`hcm-react-shell${collapsed ? ' is-collapsed' : ''}${mobileOpen ? ' is-mobile-open' : ''}`}>
    <aside className="hcm-react-sidebar" aria-label="Navigasi HCM">
      <div className="hcm-react-brand">
        <Link to="/dashboard" aria-label="Dashboard HCM"><img src="/assets/brand/Logo ERP Tekber.png" alt="TekBer ERP" /></Link>
        <button type="button" aria-label="Cari menu" aria-expanded={searchOpen} onClick={() => setSearchOpen(value => !value)}><Icon name="search" /></button>
        <button type="button" aria-label={collapsed ? 'Perluas sidebar' : 'Perkecil sidebar'} onClick={() => setCollapsed(value => !value)}><Icon name="sidebar" /></button>
      </div>
      {searchOpen && <input className="hcm-react-search" autoFocus placeholder="Cari menu…" aria-label="Cari menu aplikasi" value={query} onChange={event => setQuery(event.target.value)} />}
      <nav className="hcm-react-nav">
        {visibleGroups.map(group => <section key={group.label}>
          <button type="button" className="hcm-react-group" aria-expanded={query ? true : openGroups.includes(group.label)} onClick={() => toggleGroup(group.label)}>{group.label}<ChevronDown size={14} aria-hidden="true" /></button>
          {(query || openGroups.includes(group.label)) && group.items.map(item =>
            <Link key={item.path} to={item.path} className={item.path === location.pathname ? 'is-active' : ''} title={item.label} onClick={() => setMobileOpen(false)}><Icon name={item.icon} /><span>{item.label}</span></Link>)}
        </section>)}
      </nav>
    </aside>
    {mobileOpen && <button className="hcm-react-overlay" aria-label="Tutup sidebar" onClick={() => setMobileOpen(false)} />}
    <div className="hcm-react-workspace">
      <header className="hcm-react-topbar">
        <button className="hcm-react-page-title" onClick={() => setMobileOpen(true)}>{showOwnProfile ? 'Profil Saya' : location.pathname === '/dash-attendance' ? 'Dashboard Kehadiran' : location.pathname === '/dash-recruitment' ? 'Dashboard Rekrutmen' : location.pathname === '/accounts' ? 'Manajemen User' : location.pathname === '/settings-roles' ? 'Hak Akses & Role' : location.pathname === '/settings-email' ? 'Email Broadcast' : location.pathname === '/settings-hr' ? 'Pengaturan System' : location.pathname.startsWith('/announcements') ? 'Pengumuman' : 'Dashboard HCM'}</button>
        <div className="hcm-react-account" ref={accountMenuRef}>
          <button type="button" className="hcm-react-notification" aria-label="Notifikasi" onClick={() => navigate('/notifications')}><Icon name="bell" /></button>
          <button type="button" className="hcm-react-profile" aria-expanded={accountOpen} onClick={() => setAccountOpen(value => !value)}><span className="hcm-react-avatar">{initials}</span><span><strong>{user.name}</strong><small>{user.employee?.position?.title || user.role_name || user.role}</small></span>{accountOpen ? <ChevronUp size={14} aria-hidden="true" /> : <ChevronDown size={14} aria-hidden="true" />}</button>
          {accountOpen && <div className="hcm-react-account-menu">
            <button type="button" onClick={() => { setProfileOpen(true); setAccountOpen(false); }}><UserRound size={15} />Profil Saya</button>
            {can('settings-roles') && <Link to="/settings-roles" onClick={() => setAccountOpen(false)}><ShieldCheck size={15} />Roles &amp; Permissions</Link>}
            <Link to="/settings-hr" onClick={() => setAccountOpen(false)}><Settings size={15} />Pengaturan System</Link>
            {user.role === 'admin' && <Link to="/settings-email" onClick={() => setAccountOpen(false)}><Settings size={15} />Email Broadcast</Link>}
            <Link to="/ess" onClick={() => setAccountOpen(false)}><Smartphone size={15} />TB Mobile</Link>
            {can('accounts') && <Link to="/accounts" onClick={() => setAccountOpen(false)}><UsersRound size={15} />Manajemen User</Link>}
            <button type="button" className="hcm-react-logout" onClick={logout}><LogOut size={15} />Logout</button>
          </div>}
        </div>
      </header>
      <div className="hcm-react-content">{!currentPageAllowed && !showOwnProfile ? <section className="hcm-react-profile-page"><div className="hcm-react-profile-page-heading"><div><span>AKSES SISTEM</span><h1>Akses ditolak</h1></div></div><p>Role akun ini belum diberi permission untuk membuka halaman tersebut.</p></section> : location.pathname === '/accounts' ? <AccountsPage user={user} /> : location.pathname === '/settings-roles' ? <RolesPage user={user} /> : location.pathname === '/settings-email' ? <BroadcastMailSettingsPage /> : location.pathname === '/settings-hr' ? <SystemSettingsPage user={user} /> : location.pathname.startsWith('/announcements') ? <AnnouncementsPage user={user} /> : showOwnProfile ? <section className="hcm-react-profile-page">
        <div className="hcm-react-profile-page-heading"><div><span>PENGATURAN / PROFIL SAYA</span><h1>Profil Saya</h1></div>{!dashboardDenied && !profileRoute && <button type="button" onClick={() => setProfileOpen(false)}>Kembali ke Dashboard</button>}</div>
        <div className="hcm-react-profile-details"><div><span>Nama Lengkap</span><strong>{user.name}</strong></div><div><span>Email</span><strong>{user.email || '—'}</strong></div><div><span>Role Akun</span><strong>{user.role_name || user.role}</strong></div><div><span>Jabatan</span><strong>{user.employee?.position?.title || '—'}</strong></div></div>
      </section> : location.pathname === '/dash-attendance' ? <AttendanceDashboard /> : location.pathname === '/dash-recruitment' ? <RecruitmentDashboard /> : <Dashboard />}</div>
    </div>
  </div>;
}
