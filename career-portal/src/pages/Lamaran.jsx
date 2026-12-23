import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { getAccount, getApplications } from '../lib/career.js';
import { clearSession, getToken } from '../lib/session.js';
import { formatDate } from '../lib/ui.js';
import Offering from '../components/Offering.jsx';
export default function Lamaran() {
  const [account, setAccount] = useState(null);
  const [apps, setApps] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState(new URLSearchParams(location.search).has('submitted') ? 'Lamaran berhasil dikirim.' : '');
  const dialog = useRef(null);
  async function load() {
    try {
      const [user, rows] = await Promise.all([getAccount(), getApplications()]);
      setAccount(user); setApps(Array.isArray(rows) ? rows : []);
    } catch (err) {
      if ([401, 403].includes(err.status)) { clearSession(); location.replace('/masuk.html'); return; }
      setNotice(err.message);
    } finally { setLoading(false); }
  }
  useEffect(() => {
    if (!getToken()) { location.replace('/masuk.html'); return; }
    load();
  }, []);
  useEffect(() => { if (selected && !dialog.current.open) dialog.current.showModal(); }, [selected]);
  async function update(decision) {
    dialog.current.close(); setSelected(null);
    await load();
    setNotice(decision === 'terima' ? 'Penawaran berhasil disetujui.' : 'Penawaran berhasil ditolak.');
  }
  return <section className="pf"><div className="wrap"><h1>Lamaran saya</h1>
    {notice && <p className="msg show ok" role="status">{notice}</p>}
    <div id="application-list" className="stack">
      {loading ? <p>Memuat lamaran...</p> : apps.length ? apps.map(app => <article className="card application-card" key={app.code}>
        <h2>{app.vacancy_title}</h2><p>{app.code} · {app.stage} · {app.status}</p>
        <button className="btn o s" onClick={() => setSelected(app)}>Lihat detail</button>
      </article>) : <p className="empty">Belum ada lamaran. <a href="/lowongan.html">Cari lowongan</a></p>}
    </div>
    <dialog id="application-dialog" ref={dialog} onClose={() => setSelected(null)}>
      <div className="dialog-head"><h2>Detail lamaran</h2><button aria-label="Tutup" onClick={() => dialog.current.close()}>×</button></div>
      {selected && <div id="application-detail"><h3>{selected.vacancy_title}</h3>
        <dl className="dl"><dt>Nomor lamaran</dt><dd>{selected.code}</dd><dt>Tanggal melamar</dt><dd>{formatDate(selected.applied)}</dd>
          <dt>Tahap</dt><dd>{selected.stage}</dd><dt>Status</dt><dd>{selected.status}</dd></dl>
        <Offering offering={selected.offering} onUpdate={update} />
        <button className="btn o s" onClick={() => window.print()}>Cetak bukti</button>
      </div>}
    </dialog>
    {selected && createPortal(<div id="printArea"><><h1>Bukti Pendaftaran Lamaran</h1><dl className="dl">
      <dt>Nomor</dt><dd>{selected.code}</dd><dt>Nama</dt><dd>{account?.name}</dd><dt>Email</dt><dd>{account?.email}</dd>
      <dt>Posisi</dt><dd>{selected.vacancy_title}</dd><dt>Tanggal</dt><dd>{formatDate(selected.applied)}</dd>
    </dl></></div>, document.body)}
  </div></section>;
}