import React, { useEffect, useState } from 'react';
import { request } from '../lib/api.js';
import { formatDate } from '../lib/ui.js';
import { transparentSignature } from '../lib/signature.js';
export default function Offering({ offering: o, onUpdate }) {
  const [signature, setSignature] = useState(null);
  const [preview, setPreview] = useState('');
  const [processing, setProcessing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);
  if (!o) return null;
  async function documentView(signed) {
    const popup = window.open('', '_blank');
    if (!popup) { setError('Izinkan pop-up untuk melihat surat.'); return; }
    popup.opener = null;
    try {
      const html = await request('/applications/offering-document?offering_id=' + encodeURIComponent(o.id) + '&signed=' + signed,
        { authenticated: true, responseType: 'text' });
      const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
      popup.location.href = url;
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (err) { popup.close(); setError(err.message); }
  }
  async function choose(event) {
    const file = event.target.files[0];
    setSignature(null); setPreview(''); setError('');
    if (!file) return;
    setProcessing(true);
    try {
      const image = await transparentSignature(file);
      setSignature(image); setPreview(URL.createObjectURL(image));
    } catch (err) { setError(err.message); }
    finally { setProcessing(false); }
  }
  async function respond(event) {
    event.preventDefault();
    const decision = event.nativeEvent.submitter?.value;
    const reason = new FormData(event.currentTarget).get('reason').trim();
    if (!decision || processing) return;
    if (decision === 'tolak' && !reason) { setError('Alasan penolakan wajib diisi.'); return; }
    if (!window.confirm(decision === 'terima' ? 'Setujui penawaran ini?' : 'Tolak penawaran ini?')) return;
    const body = new FormData();
    body.append('offering_id', o.id); body.append('decision', decision); body.append('reason', reason);
    if (decision === 'terima' && signature) body.append('signature', signature);
    setBusy(true); setError('');
    try {
      await request('/applications/offering-response', { method: 'POST', authenticated: true, body });
      await onUpdate(decision);
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }
  const fields = [
    ['Posisi', o.position_title], ['Tanggal bergabung', formatDate(o.join_date)],
    ['Gaji', 'Rp ' + Number(o.salary || 0).toLocaleString('id-ID')],
    ['Tunjangan', o.allowance], ['Kontrak', o.contract_type], ['Lokasi', o.work_location],
    ['Waktu kerja', o.work_time], ['Berlaku hingga', formatDate(o.valid_until)], ['Status', o.status]
  ];
  return <section className="offering-card"><h3>Offering Letter {o.number}</h3>
    <dl className="dl">{fields.filter(([, value]) => value).map(([label, value]) => <React.Fragment key={label}><dt>{label}</dt><dd>{value}</dd></React.Fragment>)}</dl>
    {o.rejection_reason && <p>Alasan: {o.rejection_reason}</p>}
    {o.id && <div className="acts"><button className="btn o s" onClick={() => documentView(0)}>Lihat surat</button>
      {o.has_signature && <button className="btn o s" onClick={() => documentView(1)}>Surat bertanda tangan</button>}</div>}
    {o.status === 'Terkirim' && o.id && <form id="offering-form" onSubmit={respond}>
      <label>Tanda tangan PNG/JPG (opsional)<input type="file" accept=".png,.jpg,.jpeg" onChange={choose} /></label>
      {preview && <img id="signature-preview" src={preview} alt="Pratinjau tanda tangan" />}
      <label>Alasan penolakan<textarea name="reason" rows="2" /></label>
      <div className="acts"><button className="btn b s" value="terima" disabled={busy || processing}>Setujui penawaran</button>
        <button className="btn o s" value="tolak" disabled={busy || processing}>Tolak penawaran</button></div>
    </form>}
    {error && <p className="msg show er" role="alert">{error}</p>}
  </section>;
}