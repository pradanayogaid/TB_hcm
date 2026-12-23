import React, { useState } from 'react';
import { request } from '../lib/api.js';
import { clearSession, getToken } from '../lib/session.js';

const logo = '/images/0cf48804eef1.png';
function Header() {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const loggedIn = Boolean(getToken());
  async function logout() {
    setBusy(true);
    try { await request('/logout', { method: 'POST', authenticated: true }); }
    catch { /* Sesi lokal tetap dihapus. */ }
    clearSession();
    location.assign('/beranda.html');
  }
  return <header><div className="wrap">
    <a href="/beranda.html" aria-label="Beranda"><img className="logo" src={logo} alt="Teknologi Berjaya" /></a>
    <nav id="nav" className={open ? 'open' : ''} aria-label="Navigasi utama">
      <a href="/beranda.html">Beranda</a><a href="/lowongan.html">Lowongan Kerja</a><a href="/beranda.html#tentang">Tentang</a>
      {loggedIn ? <><a className="mobile-link" href="/profil.html">Profil saya</a><a className="mobile-link" href="/lamaran.html">Lamaran saya</a></>
        : <><a className="mobile-link" href="/daftar.html">Daftar</a><a className="mobile-link" href="/masuk.html">Masuk</a></>}
      {loggedIn && <button className="mobile-link btn s" disabled={busy} onClick={logout}>Keluar</button>}
    </nav>
    <div className="auth">{loggedIn ? <>
      <a className="btn o s" href="/profil.html">Profil saya</a><a className="btn o s" href="/lamaran.html">Lamaran saya</a>
      <button className="btn s" disabled={busy} onClick={logout}>Keluar</button>
    </> : <><a className="btn o s" href="/daftar.html">Daftar</a><a className="btn s" href="/masuk.html">Masuk</a></>}</div>
    <button id="burger" type="button" aria-label="Menu" aria-expanded={open} onClick={() => setOpen(!open)}>☰</button>
  </div></header>;
}
function Footer() {
  return <footer><div className="wrap"><div className="cols">
    <div><span className="lg"><img src={logo} alt="Teknologi Berjaya" /></span><p>Portal karir resmi CV Teknologi Berjaya. Kami tidak memungut biaya apa pun dalam proses rekrutmen.</p></div>
    <div><h4>Karir</h4><a href="/lowongan.html">Lowongan Kerja</a></div>
    <div><h4>Informasi</h4><a href="https://www.tekber.co.id/" target="_blank" rel="noopener noreferrer">tekber.co.id</a><a href="https://www.tekber.co.id/p/faq-cv-teknologi-berjaya.html" target="_blank" rel="noopener noreferrer">FAQ</a><a href="https://www.tekber.co.id/p/privacy-policy-cv-teknologi-berjaya.html" target="_blank" rel="noopener noreferrer">Kebijakan Privasi</a></div>
    <div><h4>Hubungi kami</h4><p>Griya Pesona Asri Blok J No. 34, Medokan Ayu, Rungkut, Surabaya 60295</p><p>+62 821-3145-9821</p><p>Senin sampai Jumat 09.00 sampai 19.00</p></div>
  </div><p className="cp">© 2026 CV Teknologi Berjaya. Informasi rekrutmen resmi.</p></div></footer>;
}
function CookieNotice() {
  const [show, setShow] = useState(() => !localStorage.getItem('tb_ck'));
  function dismiss() { localStorage.setItem('tb_ck', '1'); setShow(false); }
  return <div className={'ck' + (show ? ' show' : '')}>
    <span>Kami memakai cookie untuk mendukung fungsi situs dan meningkatkan pengalaman Anda.</span>
    <div><button className="btn o s" onClick={dismiss}>Hanya esensial</button> <button className="btn s" onClick={dismiss}>Terima semua</button></div>
  </div>;
}
export default function Shell({ children }) {
  return <><Header /><main>{children}</main><Footer /><CookieNotice /></>;
}