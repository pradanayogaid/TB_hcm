import { useState } from 'react';
import { api } from './api';
import './login.css';

export default function Login({ onLogin }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(ev) {
    ev.preventDefault();
    setError('');
    setBusy(true);
    try {
      await api('/api/login', { method: 'POST', body: { email: email.trim(), password } });
      onLogin(await api('/api/me'));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="login-wrap">
      <form className="login-card" onSubmit={submit} autoComplete="on">
        <img src="/assets/logo-tekber.png" alt="TekBer ERP" />
        <h1>Masuk ke HCM</h1>
        <p>Human Capital Management • TekBer</p>
        <label htmlFor="loginEmail">Email</label>
        <input id="loginEmail" type="email" required autoComplete="username" value={email} onChange={e => setEmail(e.target.value)} />
        <label htmlFor="loginPassword">Password</label>
        <input id="loginPassword" type="password" required autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} />
        {error && <div className="login-error" role="alert">{error}</div>}
        <button type="submit" disabled={busy}>Masuk</button>
      </form>
    </div>
  );
}
