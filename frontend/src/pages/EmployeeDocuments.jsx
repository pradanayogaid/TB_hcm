import { useMemo, useState } from 'react';
import { apiUrl } from '../api';

const dateLabel = value => value
  ? new Date(String(value).slice(0, 10) + 'T00:00:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
  : '—';

export default function EmployeeDocuments() {
  const { documents = [] } = window.hcmDocumentsSnapshot?.() || {};
  const [query, setQuery] = useState('');
  const rows = useMemo(() => documents.filter(document =>
    [document.employee?.name, document.employee?.code, document.type, document.number]
      .some(value => String(value || '').toLowerCase().includes(query.trim().toLowerCase()))
  ), [documents, query]);

  return (
    <main className="attendance-today-page">
      <header className="attendance-today-heading"><div><span className="attendance-eyebrow">KEPEGAWAIAN</span><h1>Dokumen Karyawan</h1><p>Dokumen karyawan dan status verifikasi.</p></div><button className="attendance-primary" onClick={() => window.recordAct('document')}>Unggah Dokumen</button></header>
      <section className="attendance-summary"><div><span>Total dokumen</span><strong>{documents.length}</strong></div><div><span>Menunggu verifikasi</span><strong>{documents.filter(document => document.status === 'Menunggu').length}</strong></div><div><span>Terverifikasi</span><strong>{documents.filter(document => document.status === 'Terverifikasi').length}</strong></div></section>
      <section className="attendance-card">
        <div className="attendance-card-heading"><div><h2>Daftar Dokumen</h2><p>{rows.length} dokumen</p></div><label className="attendance-search"><span aria-hidden="true">⌕</span><input aria-label="Cari dokumen" placeholder="Cari karyawan, jenis, atau nomor dokumen" value={query} onChange={event => setQuery(event.target.value)} /></label></div>
        <div className="attendance-table-scroll"><table className="attendance-table"><thead><tr><th>Karyawan</th><th>Dokumen</th><th>Nomor</th><th>Status</th><th>Diunggah</th><th>Aksi</th></tr></thead><tbody>
          {rows.map(document => <tr key={document.id}><td><strong>{document.employee?.name || '—'}</strong><small>{document.employee?.code || ''}</small></td><td>{document.type}</td><td>{document.number || '—'}</td><td><span className={'attendance-status ' + (document.status === 'Terverifikasi' ? 'attendance-status-ok' : 'attendance-status-wait')}>{document.status || 'Menunggu'}</span></td><td>{dateLabel(document.created_at)}</td><td><div className="attendance-row-actions"><a className="attendance-row-action attendance-row-action-neutral" href={apiUrl('/api/documents/' + document.id + '/view')} target="_blank" rel="noreferrer">Lihat</a><a className="attendance-row-action attendance-row-action-neutral" href={apiUrl('/api/documents/' + document.id + '/download')}>Unduh</a><button className="attendance-row-action attendance-row-action-neutral" onClick={() => window.shareDocument(document.id)}>Bagikan</button><button className="attendance-row-action attendance-row-action-danger" onClick={() => window.recordAct('delete', document.id)}>Hapus</button></div></td></tr>)}
          {!rows.length && <tr><td colSpan="6" className="attendance-empty">{query ? 'Tidak ada hasil pencarian.' : 'Belum ada dokumen karyawan.'}</td></tr>}
        </tbody></table></div><footer className="attendance-card-footer">Menampilkan {rows.length} dari {documents.length} dokumen</footer>
      </section>
    </main>
  );
}
