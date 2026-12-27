import { useState } from 'react';
import { apiUrl } from '../api';

const dateLabel = value => value ? new Date(String(value).slice(0, 10) + 'T00:00:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';

export default function EmployeeOffboarding() {
  const data = window.hcmOffboardingSnapshot?.() || { processes: [], documents: [], paklarings: [] };
  const [query, setQuery] = useState('');
  const processes = data.processes.filter(process =>
    [process.employee?.name, process.employee?.code, process.reason, process.status]
      .some(value => String(value || '').toLowerCase().includes(query.trim().toLowerCase()))
  );
  const offeringDocs = data.documents.filter(document => document.type === 'Offering Letter');
  const action = (kind, id) => window.recordAct(kind, String(id));

  return (
    <main className="attendance-today-page">
      <header className="attendance-today-heading"><div><span className="attendance-eyebrow">KEPEGAWAIAN</span><h1>Pengakhiran Kerja</h1><p>Kelola proses offboarding, dokumen, dan checklist karyawan.</p></div><button className="attendance-primary" onClick={() => window.openForm('offboarding')}>Mulai Proses</button></header>
      <section className="attendance-summary"><div><span>Total proses</span><strong>{data.processes.length}</strong></div><div><span>Berjalan</span><strong>{data.processes.filter(process => process.status !== 'Selesai').length}</strong></div><div><span>Selesai</span><strong>{data.processes.filter(process => process.status === 'Selesai').length}</strong></div></section>
      <section className="attendance-card"><div className="attendance-card-heading"><div><h2>Proses Offboarding</h2><p>{processes.length} proses</p></div><label className="attendance-search"><span aria-hidden="true">⌕</span><input aria-label="Cari proses offboarding" placeholder="Cari karyawan, alasan, atau status" value={query} onChange={event => setQuery(event.target.value)} /></label></div>
        <div className="attendance-table-scroll"><table className="attendance-table"><thead><tr><th>Karyawan</th><th>Posisi</th><th>Tanggal keluar</th><th>Alasan</th><th>Checklist</th><th>Status</th><th>Aksi</th></tr></thead><tbody>
          {processes.map(process => <tr key={process.id}><td><strong>{process.employee?.name || '—'}</strong><small>{process.employee?.code || ''}</small></td><td>{process.employee?.position?.title || '—'}</td><td>{dateLabel(process.date)}</td><td>{process.reason || '—'}</td><td>{process.checklist?.filter(item => item.done).length || 0}/{process.checklist?.length || 0}</td><td><span className={'attendance-status ' + (process.status === 'Selesai' ? 'attendance-status-ok' : 'attendance-status-wait')}>{process.status}</span></td><td><div className="attendance-row-actions">{process.status !== 'Selesai' && <><button className="attendance-row-action attendance-row-action-neutral" onClick={() => action('check', process.id)}>Checklist</button><button className="attendance-row-action attendance-row-action-neutral" onClick={() => action('date', process.id)}>Ubah tanggal</button><button className="attendance-row-action attendance-row-action-danger" onClick={() => action('cancel', process.id)}>Batalkan</button></>}</div></td></tr>)}
          {!processes.length && <tr><td colSpan="7" className="attendance-empty">{query ? 'Tidak ada hasil pencarian.' : 'Belum ada proses offboarding.'}</td></tr>}
        </tbody></table></div><footer className="attendance-card-footer">Menampilkan {processes.length} proses</footer>
      </section>
      <section className="attendance-card"><div className="attendance-card-heading"><div><h2>Offering Letter</h2><p>Dokumen penawaran kerja terkait proses karyawan.</p></div><button className="attendance-secondary" onClick={() => action('document-offering')}>Unggah Offering Letter</button></div>
        <div className="attendance-table-scroll"><table className="attendance-table"><thead><tr><th>Karyawan</th><th>Nomor</th><th>Diunggah</th><th>Status</th><th>Aksi</th></tr></thead><tbody>{offeringDocs.map(document => <tr key={document.id}><td>{document.employee?.name || '—'}</td><td>{document.number || '—'}</td><td>{dateLabel(document.created_at)}</td><td>{document.status}</td><td><a className="attendance-row-action attendance-row-action-neutral" href={'/api/documents/' + document.id + '/download'}>Unduh</a></td></tr>)}{!offeringDocs.length&&<tr><td colSpan="5" className="attendance-empty">Belum ada Offering Letter.</td></tr>}</tbody></table></div>
      </section>
      <section className="attendance-card"><div className="attendance-card-heading"><div><h2>Paklaring</h2><p>Surat keterangan kerja yang terkait offboarding.</p></div><button className="attendance-secondary" onClick={() => action('paklaring')}>Buat Paklaring</button></div>
        <div className="attendance-table-scroll"><table className="attendance-table"><thead><tr><th>Karyawan</th><th>Nomor</th><th>Tanggal</th><th>Masa kerja</th><th>Status</th><th>Aksi</th></tr></thead><tbody>{data.paklarings.map(letter => <tr key={letter.id}><td>{letter.employee?.name || '—'}</td><td>{letter.number || '—'}</td><td>{dateLabel(letter.issue_date)}</td><td>{letter.masa_kerja || '—'}</td><td>{letter.status}</td><td><div className="attendance-row-actions"><a className="attendance-row-action attendance-row-action-neutral" href={apiUrl(letter.document_url)} target="_blank" rel="noreferrer">Lihat</a>{letter.status === 'Draft'&&<button className="attendance-row-action" onClick={() => window.sendPaklaring(letter.id)}>Kirim</button>}<button className="attendance-row-action attendance-row-action-danger" onClick={() => window.deletePaklaring(letter.id)}>Hapus</button></div></td></tr>)}{!data.paklarings.length&&<tr><td colSpan="6" className="attendance-empty">Belum ada Paklaring.</td></tr>}</tbody></table></div>
      </section>
    </main>
  );
}
