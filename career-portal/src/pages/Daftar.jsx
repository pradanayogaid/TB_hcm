import React, { useState } from 'react';
import { request } from '../lib/api.js';
import { setToken } from '../lib/session.js';
export default function Daftar() {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault();
    const body = Object.fromEntries(new FormData(event.currentTarget));
    if (body.password !== body.password_confirmation) { setError('Kata sandi dan pengulangannya tidak sama.'); return; }
    body.privacy = Boolean(body.privacy);
    setBusy(true); setError('');
    try {
      const data = await request('/register', { method: 'POST', body });
      setToken(data.token); location.assign('/profil.html');
    } catch (err) { setError(err.message); setBusy(false); }
  }
  return <section className="s auth-page"><div className="wrap"><form className="card auth-form" onSubmit={submit}>
    <h1>Daftar akun pelamar</h1>
    <label>Nama lengkap<input name="name" required autoComplete="name" /></label>
    <label>Nomor telepon<input name="phone" type="tel" required autoComplete="tel" /></label>
    <label>Email<input name="email" type="email" required autoComplete="email" /></label>
    <label>Kata sandi<input name="password" type="password" minLength={8} required autoComplete="new-password" /></label>
    <label>Ulangi kata sandi<input name="password_confirmation" type="password" minLength={8} required autoComplete="new-password" /></label>
    <label className="chk"><input name="privacy" type="checkbox" required /> Saya menyetujui pemrosesan data untuk rekrutmen.</label>
    <button className="btn b" disabled={busy}>Buat akun</button>{error && <p className="msg show er" role="alert">{error}</p>}
    <a href="/masuk.html">Sudah punya akun? Masuk</a>
  </form></div></section>;
}