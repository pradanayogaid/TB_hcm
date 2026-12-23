import React, { useEffect, useState } from 'react';
import { request } from '../lib/api.js';
import { getAccount, profileComplete, submitApplication } from '../lib/career.js';
import { clearPendingJob, clearSession, getPendingJob, getToken } from '../lib/session.js';
const required = ['phone', 'dob', 'city', 'edu', 'school', 'major', 'exp'];
export default function Profil() {
  const [account, setAccount] = useState(null);
  const [notice, setNotice] = useState('');
  const [kind, setKind] = useState('er');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!getToken()) { location.replace('/masuk.html'); return; }
    getAccount().then(setAccount).catch(error => {
      if ([401, 403].includes(error.status)) { clearSession(); location.replace('/masuk.html'); }
      else setNotice(error.message);
    });
  }, []);
  async function finish(user) {
    const code = getPendingJob();
    if (!code || !profileComplete(user)) return false;
    await submitApplication(code);
    clearPendingJob();
    location.assign('/lamaran.html?submitted=1');
    return true;
  }
  async function sendPending() {
    setBusy(true); setNotice('');
    try { await finish(account); }
    catch (error) { setKind('er'); setNotice(error.message); }
    finally { setBusy(false); }
  }
  async function save(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const file = data.get('cv');
    if (file?.size > 2 * 1024 * 1024) { setKind('er'); setNotice('Ukuran CV maksimal 2 MB.'); return; }
    if (!file?.size) data.delete('cv');
    data.append('_method', 'PUT');
    setBusy(true); setNotice('');
    try {
      const result = await request('/profile', { method: 'POST', authenticated: true, body: data });
      const user = result.user || await getAccount();
      setAccount(user);
      if (await finish(user)) return;
      setKind('ok'); setNotice('Profil berhasil disimpan.');
    } catch (error) { setKind('er'); setNotice(error.message); }
    finally { setBusy(false); }
  }
  const p = account?.profile || {};
  const percent = Math.round((required.filter(key => String(p[key] || '').trim()).length + (p.has_cv ? 1 : 0)) / (required.length + 1) * 100);
  return <section className="pf"><div className="wrap"><h1>Profil saya</h1><p className="note">Lengkapi profil agar bisa melamar.</p>
    {!account ? <p role="status">{notice || 'Memuat profil...'}</p> : <div className="pg">
      <aside className="card side"><div className="av">{(account.name || 'P').trim().charAt(0).toUpperCase()}</div>
        <b>{account.name}</b><small>{account.email}</small><div className="prog"><i style={{ width: percent + '%' }} /></div>
        <div className="pc">Kelengkapan profil {percent}%</div>
        <nav className="sn"><a href="#data-diri">Data diri</a><a href="#pendidikan">Pendidikan dan pengalaman</a><a href="#dokumen">Dokumen</a><a href="/lamaran.html">Lamaran saya</a></nav>
      </aside>
      <div className="stack">
        {getPendingJob() && <p className="pend">Ada posisi yang akan dilamar. Lengkapi profil dan simpan untuk melanjutkan.</p>}
        {getPendingJob() && profileComplete(account) && <button className="btn b" disabled={busy} onClick={sendPending}>Kirim lamaran untuk posisi terpilih</button>}
        <form className="card" id="profile-form" onSubmit={save} key={account.email}>
          <h3 id="data-diri">Data diri</h3><div className="g2">
            <label>Nama lengkap<input name="name" required defaultValue={account.name} /></label>
            <label>Email<input name="email" disabled value={account.email || ''} /></label>
            <label>Nomor telepon<input name="phone" type="tel" defaultValue={p.phone} /></label>
            <label>Tanggal lahir<input name="dob" type="date" defaultValue={p.dob?.slice(0, 10)} /></label>
            <label className="full">Kota domisili<input name="city" defaultValue={p.city} /></label>
          </div>
          <h3 id="pendidikan">Pendidikan dan pengalaman</h3><div className="g2">
            <label>Pendidikan terakhir<select name="edu" defaultValue={p.edu || ''}><option value="">Pilih</option>
              {['SMA/SMK', 'D3', 'S1', 'S2'].map(edu => <option key={edu}>{edu}</option>)}</select></label>
            <label>Institusi<input name="school" defaultValue={p.school} /></label>
            <label>Jurusan<input name="major" defaultValue={p.major} /></label>
            <label>Sertifikasi (opsional)<input name="cert" defaultValue={p.cert} /></label>
            <label className="full">Ringkasan pengalaman<textarea name="exp" rows="4" defaultValue={p.exp} placeholder="Isi Fresh graduate bila belum ada." /></label>
          </div>
          <h3 id="dokumen">Dokumen</h3><label>CV (PDF atau Word, maksimal 2 MB)<input name="cv" type="file" accept=".pdf,.doc,.docx" /></label>
          <p className="note">{p.has_cv ? 'File tersimpan: ' + (p.cv_original_name || '') : 'Belum ada CV tersimpan.'}</p>
          <button className="btn b" disabled={busy}>Simpan profil</button>
          {notice && <p className={'msg show ' + kind} role="status">{notice}</p>}
        </form>
      </div>
    </div>}
  </div></section>;
}