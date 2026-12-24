import { useMemo, useState } from 'react';

const dateLabel = value => value
  ? new Date(String(value).slice(0, 10) + 'T00:00:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
  : '—';
const money = value => 'Rp ' + Number(value || 0).toLocaleString('id-ID');

export default function OfferingLetters() {
  const { letters = [] } = window.hcmOfferingSnapshot?.() || {};
  const [query, setQuery] = useState('');
  const visible = useMemo(() => letters.filter(letter =>
    [letter.number, letter.applicant?.name, letter.position_title, letter.status]
      .some(value => String(value || '').toLowerCase().includes(query.trim().toLowerCase()))
  ), [letters, query]);
  const action = (name, id) => name === 'offering-detail' ? window.openOfferingLetter(id) : window.sendOfferingLetter(id);

  return (
    <main className="attendance-today-page">
      <header className="attendance-today-heading">
        <div><span className="attendance-eyebrow">REKRUTMEN</span><h1>Offering Letter</h1><p>Kelola penawaran kerja untuk kandidat yang lolos seleksi.</p></div>
        <button className="attendance-primary" onClick={() => window.openForm('offering')}>Buat Offering Letter</button>
      </header>
      <section className="attendance-summary">
        <div><span>Total surat</span><strong>{letters.length}</strong></div>
        <div><span>Terkirim</span><strong>{letters.filter(letter => letter.status === 'Terkirim').length}</strong></div>
        <div><span>Disetujui</span><strong>{letters.filter(letter => letter.status === 'Disetujui').length}</strong></div>
      </section>
      <section className="attendance-card">
        <div className="attendance-card-heading"><div><h2>Daftar Offering Letter</h2><p>{visible.length} surat</p></div><label className="attendance-search"><span aria-hidden="true">⌕</span><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Cari nomor, kandidat, posisi, atau status" aria-label="Cari offering letter" /></label></div>
        <div className="attendance-table-scroll"><table className="attendance-table"><thead><tr><th>Nomor</th><th>Pelamar</th><th>Posisi</th><th>Tanggal surat</th><th>Bergabung</th><th>Gaji</th><th>Status</th><th>Aksi</th></tr></thead><tbody>
          {visible.map(letter => <tr key={letter.id}><td><strong>{letter.number}</strong></td><td>{letter.applicant?.name || '—'}</td><td>{letter.position_title || '—'}</td><td>{dateLabel(letter.letter_date)}</td><td>{dateLabel(letter.join_date)}</td><td>{money(letter.salary)}</td><td><span className={'attendance-status ' + (letter.status === 'Disetujui' ? 'attendance-status-ok' : letter.status === 'Terkirim' ? 'attendance-status-wait' : '')}>{letter.status}</span></td><td><div className="attendance-row-actions"><button className="attendance-row-action attendance-row-action-neutral" onClick={() => action('offering-detail', letter.id)}>Detail</button>{letter.status === 'Draft' && <button className="attendance-row-action" onClick={() => action('offering-send', letter.id)}>Kirim</button>}</div></td></tr>)}
          {!visible.length && <tr><td colSpan="8" className="attendance-empty">{query ? 'Tidak ada hasil pencarian.' : 'Belum ada offering letter.'}</td></tr>}
        </tbody></table></div><footer className="attendance-card-footer">Menampilkan {visible.length} dari {letters.length} surat</footer>
      </section>
    </main>
  );
}
