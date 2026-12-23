import React, { useState } from 'react';
import { request } from '../lib/api.js';
import { getPendingJob, setToken } from '../lib/session.js';
export default function Masuk() {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault();
    const body = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true); setError('');
    try {
      const data = await request('/login', { method: 'POST', body });
      setToken(data.token);
      location.assign(getPendingJob() ? '/profil.html' : '/beranda.html');
    } catch (err) { setError(err.message); setBusy(false); }
  }
  return <section className="s auth-page"><div className="wrap"><form className="card auth-form" onSubmit={submit}>
    <h1>Masuk</h1><label>Email<input name="email" type="email" required autoComplete="email" /></label>
    <label>Kata sandi<input name="password" type="password" minLength={8} required autoComplete="current-password" /></label>
    <button className="btn b" disabled={busy}>Masuk</button>{error && <p className="msg show er" role="alert">{error}</p>}
    <a href="/daftar.html">Belum punya akun? Daftar</a>
  </form></div></section>;
}