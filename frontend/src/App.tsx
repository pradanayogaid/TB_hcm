import { lazy, Suspense, useEffect, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { api } from './api';
import Login from './Login';
import DashboardShell from './pages/DashboardShell';
import RolesPage from './pages/RolesPage';

import type { SessionUser } from './session';

const Shell = lazy(() => import('./Shell.jsx'));

export default function App() {
  // undefined = masih dicek, null = belum login
  const [user, setUser] = useState<SessionUser | null | undefined>(undefined);

  useEffect(() => {
    api<SessionUser>('/api/me').then(setUser).catch(() => setUser(null));
  }, []);

  useEffect(() => {
    const handleExpiredSession = () => {
      setUser(null);
      if (window.location.pathname !== '/login') window.location.assign('/login');
    };
    window.addEventListener('hcm:session-expired', handleExpiredSession);
    return () => window.removeEventListener('hcm:session-expired', handleExpiredSession);
  }, []);

  if (user === undefined) return <p role="status" className="p-6 text-sm text-slate-600">Memuat...</p>;
  const canViewDashboard = Boolean(user && (user.role === 'admin' || user.permissions?.includes('dashboard')));
  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" replace /> : <Login onLogin={setUser} />} />
      <Route path="/salary-history" element={<Navigate to="/payslips" replace />} />
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="/dashboard" element={user ? canViewDashboard ? <DashboardShell user={user} /> : <Navigate to="/profile" replace /> : <Navigate to="/login" replace />} />
      <Route path="/profile" element={user ? <DashboardShell user={user} /> : <Navigate to="/login" replace />} />
      <Route path="/dash-attendance" element={user ? <DashboardShell user={user} /> : <Navigate to="/login" replace />} />
      <Route path="/dash-recruitment" element={user ? <DashboardShell user={user} /> : <Navigate to="/login" replace />} />
      <Route path="/accounts" element={user ? <DashboardShell user={user} /> : <Navigate to="/login" replace />} />
      <Route path="/settings-roles" element={user ? <DashboardShell user={user} /> : <Navigate to="/login" replace />} />
      <Route path="/settings-email" element={user ? <DashboardShell user={user} /> : <Navigate to="/login" replace />} />
      <Route path="/settings-hr" element={user ? <DashboardShell user={user} /> : <Navigate to="/login" replace />} />
      <Route path="/announcements/*" element={user ? <DashboardShell user={user} /> : <Navigate to="/login" replace />} />
      <Route path="/*" element={user ? <Suspense fallback={<p className="p-6">Memuat halaman…</p>}><Shell user={user} /></Suspense> : <Navigate to="/login" replace />} />
    </Routes>
  );
}
