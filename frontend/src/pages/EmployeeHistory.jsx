import { useMemo, useState } from 'react';

const dateLabel = value => value
  ? new Date(String(value).slice(0, 10) + 'T00:00:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
  : '—';

export default function EmployeeHistory() {
  const { histories = [] } = window.hcmHistorySnapshot?.() || {};
  const [query, setQuery] = useState('');
  const rows = useMemo(() => histories.filter(history =>
    [history.employee?.name, history.employee?.code, history.position_name, history.department_name, history.type, history.note]
      .some(value => String(value || '').toLowerCase().includes(query.trim().toLowerCase()))
  ), [histories, query]);

  return (
    <main className="attendance-today-page">
      <header className="attendance-today-heading"><div><span className="attendance-eyebrow">KEPEGAWAIAN</span><h1>Riwayat Kerja</h1><p>Catatan penempatan, promosi, rotasi, dan mutasi karyawan.</p></div><button className="attendance-primary" onClick={() => window.recordAct('history')}>Tambah Riwayat</button></header>
      <section className="attendance-summary"><div><span>Total catatan</span><strong>{histories.length}</strong></div><div><span>Promosi</span><strong>{histories.filter(history => history.type === 'Promosi').length}</strong></div><div><span>Mutasi</span><strong>{histories.filter(history => history.type === 'Mutasi' || history.type === 'Rotasi').length}</strong></div></section>
      <section className="attendance-card">
        <div className="attendance-card-heading"><div><h2>Riwayat Karyawan</h2><p>{rows.length} catatan</p></div><label className="attendance-search"><span aria-hidden="true">⌕</span><input aria-label="Cari riwayat kerja" placeholder="Cari karyawan, jabatan, jenis, atau catatan" value={query} onChange={event => setQuery(event.target.value)} /></label></div>
        <div className="attendance-table-scroll"><table className="attendance-table"><thead><tr><th>Karyawan</th><th>Tanggal</th><th>Jabatan</th><th>Departemen</th><th>Jenis</th><th>Catatan</th></tr></thead><tbody>
          {rows.map(history => <tr key={history.id}><td><strong>{history.employee?.name || '—'}</strong><small>{history.employee?.code || ''}</small></td><td>{dateLabel(history.date)}</td><td>{history.position_name || '—'}</td><td>{history.department_name || '—'}</td><td><span className="attendance-status">{history.type || '—'}</span></td><td>{history.note || '—'}</td></tr>)}
          {!rows.length && <tr><td colSpan="6" className="attendance-empty">{query ? 'Tidak ada hasil pencarian.' : 'Belum ada riwayat kerja.'}</td></tr>}
        </tbody></table></div><footer className="attendance-card-footer">Menampilkan {rows.length} dari {histories.length} catatan</footer>
      </section>
    </main>
  );
}
