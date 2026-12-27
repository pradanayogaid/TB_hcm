import { useEffect, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { api } from './api';
import Login from './Login.jsx';
import Shell from './Shell.jsx';

export default function App() {
  // undefined = masih dicek, null = belum login
  const [user, setUser] = useState(undefined);

  useEffect(() => {
    api('/api/me').then(setUser).catch(() => setUser(null));
  }, []);

  if (user === undefined) return <p style={{ padding: 24 }}>Memuat...</p>;
  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" replace /> : <Login onLogin={setUser} />} />
      <Route path="/salary-history" element={<Navigate to="/payslips" replace />} />
      <Route path="/*" element={user ? <Shell user={user} /> : <Navigate to="/login" replace />} />
    </Routes>
  );
}
