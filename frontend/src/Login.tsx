import { useState } from 'react';
import { Eye, EyeOff, LockKeyhole, Mail, ShieldCheck } from 'lucide-react';
import { api } from './api';
import type { FormEvent } from 'react';
import type { SessionUser } from './session';
import './login.css';

export default function Login({ onLogin }: { onLogin: (user: SessionUser) => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      await api('/api/login', { method: 'POST', body: { email: email.trim(), password } });
      onLogin(await api<SessionUser>('/api/me'));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Gagal masuk ke HCM.');
    } finally {
      setBusy(false);
    }
  }

  return <main className="login-wrap">
    <section className="login-welcome" aria-label="Tentang TekBer ERP">
      <img className="login-welcome-logo" src="/assets/brand/Logo%20ERP%20Tekber%20White.png" alt="ERP TekBer" />
      <h1>Selamat Datang!</h1>
      <h2>Masuk ke workspace operasional TekBer.</h2>
      <p>Kelola sumber daya manusia, kehadiran, penggajian, dan kebutuhan operasional dalam satu sistem internal yang rapi.</p>
    </section>
    <form className="login-card" onSubmit={submit} autoComplete="on">
      <div className="login-card-heading"><h2>Welcome Back</h2><p>Login untuk melanjutkan pekerjaan hari ini.</p></div>
      <label className="login-input-wrap" htmlFor="loginEmail"><Mail size={17} aria-hidden="true" /><input id="loginEmail" type="email" placeholder="Email" required autoComplete="username" value={email} onChange={event => setEmail(event.target.value)} /></label>
      <label className="login-input-wrap" htmlFor="loginPassword"><LockKeyhole size={17} aria-hidden="true" /><input id="loginPassword" type={showPassword ? 'text' : 'password'} placeholder="Password" required autoComplete="current-password" value={password} onChange={event => setPassword(event.target.value)} /><button type="button" className="login-password-toggle" aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'} onClick={() => setShowPassword(value => !value)}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></label>
      <button className="login-forgot" type="button" onClick={() => setError('Hubungi administrator untuk mengatur ulang kata sandi.')}>Forgot Password?</button>
      {error && <div className="login-error" role="alert">{error}</div>}
      <button type="submit" className="login-submit" disabled={busy}>{busy ? 'Memproses…' : 'Login'}</button>
      <div className="login-brand-heading"><span />OUR BRAND<span /></div>
      <div className="login-brands"><img src="/assets/brand/tbbox.png" alt="Tech Box" /><img src="/assets/brand/tbleader.png" alt="TB Leader" /><img src="/assets/brand/tbpower.png" alt="TB Power" /></div>
      <div className="login-access"><ShieldCheck size={15} />TekBer internal access</div>
      <footer className="login-footer"><span>© 2026 TekBer ERP. All rights reserved. · Beta Version</span><span>Support by <b>TEKNOLAB</b></span></footer>
    </form>
  </main>;
}
