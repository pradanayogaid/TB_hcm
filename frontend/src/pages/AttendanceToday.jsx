import { useState } from 'react';

export default function AttendanceToday() {
  const data = window.hcmAttendanceSnapshot();
  const manage = window.hcmCan?.('attendance-recap') === true;
  const [query, setQuery] = useState('');
  const rows = (data.attendances || []).filter(row => String(row.date || '').slice(0, 10) === data.today);
  const filtered = rows.filter(row => [row.employee?.name, row.employee?.code, row.location_name]
    .some(value => String(value || '').toLowerCase().includes(query.trim().toLowerCase())));
  const action = (name, id) => window.hcmAttendanceAction(name, id);
  const tm = value => value ? String(value).slice(0, 5) : '—';
  const attendanceStatus = row => row.review_status === 'Ditolak' ? 'Tidak hadir' : row.review_status === 'Menunggu' ? 'Perlu review' : !row.clock_in || !row.clock_out ? 'Belum lengkap' : row.has_approved_overtime ? 'Lembur' : 'Reguler';

  return <main className="attendance-today-page">
    <header className="attendance-today-heading"><div><span className="attendance-eyebrow">KEHADIRAN</span><h1>Absensi Hari Ini</h1><p>Rekap kehadiran karyawan untuk {data.today || 'hari ini'}.</p></div>{data.me && <button className="attendance-primary" onClick={() => action('clock')}>Absen Masuk / Pulang</button>}</header>
    <section className="attendance-summary"><div><span>Total tercatat</span><strong>{rows.length}</strong></div><div><span>Sudah pulang</span><strong>{rows.filter(row => row.clock_out).length}</strong></div><div><span>Terlambat</span><strong>{rows.filter(row => Number(row.late_minutes) > 0).length}</strong></div></section>
    <section className="attendance-card"><div className="attendance-card-heading"><div><h2>Daftar Kehadiran</h2><p>{rows.length} catatan untuk hari ini</p></div><label className="attendance-search"><span aria-hidden="true">⌕</span><input aria-label="Cari karyawan" placeholder="Cari nama atau lokasi" value={query} onChange={event => setQuery(event.target.value)} /></label></div>
      <div className="attendance-table-scroll"><table className="attendance-table"><thead><tr><th>Karyawan</th><th>Jam masuk</th><th>Jam pulang</th><th>Keterlambatan</th><th>Lokasi</th><th>Status</th>{manage && <th>Aksi</th>}</tr></thead><tbody>{filtered.map(row => <tr key={row.id}><td><strong>{row.employee?.name || 'Karyawan'}</strong><small>{row.employee?.code || ''}</small></td><td>{tm(row.clock_in)}</td><td>{tm(row.clock_out)}</td><td>{Number(row.late_minutes) > 0 ? <span className="attendance-late">{row.late_minutes} menit</span> : '—'}</td><td>{row.location_name || 'Koreksi'}</td><td>{attendanceStatus(row)}</td>{manage && <td><button className="attendance-row-action" onClick={() => action('attendance-delete', row.id)}>Hapus</button></td>}</tr>)}{!filtered.length && <tr><td colSpan={manage ? 7 : 6} className="attendance-empty">{query ? 'Tidak ada hasil pencarian.' : 'Belum ada catatan kehadiran hari ini.'}</td></tr>}</tbody></table></div><footer className="attendance-card-footer">Menampilkan {filtered.length} dari {rows.length} catatan</footer>
    </section>
  </main>;
}
