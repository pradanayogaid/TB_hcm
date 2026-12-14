import { useEffect, useState } from 'react';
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
  if (!user) return <Login onLogin={setUser} />;
  return <Shell user={user} />;
}
