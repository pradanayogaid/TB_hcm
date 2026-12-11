import { useState } from 'react';
import { api } from './api';

const input = { width: '100%', padding: 10, marginBottom: 12, border: '1px solid #ccd', borderRadius: 8, boxSizing: 'border-box' };

export default function Login({ onLogin }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api('/sanctum/csrf-cookie');
      onLogin(await api('/api/login', { method: 'POST', body: { email, password } }));
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 16 }}>
      <form onSubmit={submit} style={{ width: '100%', maxWidth: 340 }}>
        <img src="/assets/logo-tekber.png" alt="TekBer ERP" style={{ maxWidth: 180, marginBottom: 20 }} />
        <input style={input} type="email" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} required />
        <input style={input} type="password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} required />
        {error && <p role="alert" style={{ color: '#c0392b' }}>{error}</p>}
        <button disabled={busy} style={{ ...input, background: '#0b70ea', color: '#fff', cursor: 'pointer' }}>
          {busy ? 'Memproses...' : 'Masuk'}
        </button>
      </form>
    </div>
  );
}
