import { useMemo, useState } from 'react';

const dateLabel = value => value
  ? new Date(String(value).slice(0, 10) + 'T00:00:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
  : '—';

function useTimesheetData() {
  const data = window.hcmTimesheetSnapshot?.() || {};
  const employees = new Map((data.employees || []).map(employee => [employee.id, employee]));
  return { ...data, employees };
}

export function TimesheetDaily() {
  const data = useTimesheetData();
  const [query, setQuery] = useState('');
  const rows = useMemo(() => (data.timesheets || []).filter(row =>
    [row.id, data.employees.get(row.emp)?.name, row.emp, row.project, row.activity, row.status]
      .some(value => String(value || '').toLowerCase().includes(query.trim().toLowerCase()))
  ), [data.timesheets, data.employees, query]);
  const pending = (data.timesheets || []).filter(row => row.status === 'Menunggu').length;
  const hours = (data.timesheets || []).reduce((sum, row) => sum + Number(row.hours || 0), 0);

  return <main className="attendance-today-page">
    <header className="attendance-today-heading"><div><span className="attendance-eyebrow">TIMESHEET &amp; LEMBUR</span><h1>Timesheet Harian</h1><p>Catatan aktivitas dan jam kerja per proyek.</p></div><button className="attendance-primary" onClick={() => window.openForm('timesheet')}>Isi Timesheet</button></header>
    <section className="attendance-summary"><div><span>Total jam</span><strong>{hours}</strong></div><div><span>Menunggu</span><strong>{pending}</strong></div><div><span>Total catatan</span><strong>{data.timesheets?.length || 0}</strong></div></section>
    <section className="attendance-card"><div className="attendance-card-heading"><div><h2>Catatan Timesheet</h2><p>{rows.length} timesheet</p></div><label className="attendance-search"><span aria-hidden="true">⌕</span><input aria-label="Cari timesheet" placeholder="Cari nomor, karyawan, proyek, aktivitas, atau status" value={query} onChange={event => setQuery(event.target.value)} /></label></div>
      <div className="attendance-table-scroll"><table className="attendance-table"><thead><tr><th>No. timesheet</th><th>Tanggal</th><th>Karyawan</th><th>Proyek</th><th>Aktivitas</th><th>Jam</th><th>Status</th><th>Aksi</th></tr></thead><tbody>{rows.map(row => <tr key={row.id}><td><strong>{row.id}</strong></td><td>{dateLabel(row.date)}</td><td>{data.employees.get(row.emp)?.name || row.emp}</td><td>{row.project}</td><td>{row.activity}</td><td>{row.hours} jam</td><td><span className={'attendance-status ' + (row.status === 'Disetujui' ? 'attendance-status-ok' : row.status === 'Menunggu' ? 'attendance-status-wait' : '')}>{row.status}</span></td><td><button className="attendance-row-action attendance-row-action-neutral" onClick={() => window.openDetail('timesheet', row.id)}>Detail</button></td></tr>)}{!rows.length&&<tr><td colSpan="8" className="attendance-empty">{query?'Tidak ada hasil pencarian.':'Belum ada timesheet.'}</td></tr>}</tbody></table></div><footer className="attendance-card-footer">Menampilkan {rows.length} dari {data.timesheets?.length || 0} timesheet</footer>
    </section>
  </main>;
}

export function OvertimeRequests() {
  const data = useTimesheetData();
  const [query, setQuery] = useState('');
  const projects = useMemo(() => new Map((data.projects || []).map(project => [project.id, project.name || project.id])), [data.projects]);
  const hrd = window.hcmCan?.('overtime-approval') === true;
  const visibleOvertimes = !data.loaded ? [] : hrd ? (data.overtimes || []) : (data.overtimes || []).filter(row => row.emp === data.me);
  const rows = useMemo(() => visibleOvertimes.filter(row =>
    [row.no, data.employees.get(row.emp)?.name, row.emp, row.overtime_type, projects.get(row.project), row.reason, row.status]
      .some(value => String(value || '').toLowerCase().includes(query.trim().toLowerCase()))
  ), [visibleOvertimes, data.employees, projects, query]);
  const pending = visibleOvertimes.filter(row => row.status === 'Menunggu').length;
  const approvedHours = visibleOvertimes.filter(row => row.status === 'Disetujui').reduce((sum, row) => sum + Number(row.hours || 0), 0);

  return <main className="attendance-today-page">
    <header className="attendance-today-heading"><div><span className="attendance-eyebrow">TIMESHEET &amp; LEMBUR</span><h1>Pengajuan Lembur</h1><p>{hrd ? 'Daftar pengajuan lembur staf.' : 'Hanya menampilkan pengajuan lembur milik Anda.'}</p></div><button className="attendance-primary" onClick={() => window.openForm(hrd ? 'overtime-manual' : 'overtime')}>{hrd ? 'Tambah Lembur' : 'Ajukan Lembur'}</button></header>
    <section className="attendance-summary"><div><span>Total pengajuan</span><strong>{visibleOvertimes.length}</strong></div><div><span>Menunggu</span><strong>{pending}</strong></div><div><span>Jam disetujui</span><strong>{approvedHours}</strong></div></section>
    <section className="attendance-card"><div className="attendance-card-heading"><div><h2>Daftar Pengajuan</h2><p>{rows.length} pengajuan</p></div><label className="attendance-search"><span aria-hidden="true">⌕</span><input aria-label="Cari pengajuan lembur" placeholder="Cari nomor, karyawan, proyek, alasan, atau status" value={query} onChange={event => setQuery(event.target.value)} /></label></div>
      <div className="attendance-table-scroll"><table className="attendance-table"><thead><tr><th>No. lembur</th><th>Karyawan</th><th>Tanggal</th><th>Perusahaan</th><th>Proyek</th><th>Alasan</th><th>Status</th><th>Aksi</th></tr></thead><tbody>{rows.map(row => <tr key={row.no}><td><strong>{row.no}</strong></td><td>{data.employees.get(row.emp)?.name || row.emp}</td><td>{dateLabel(row.date)}</td><td><strong>{['TB', 'KKB'].includes(row.overtime_type) ? row.overtime_type : '—'}</strong></td><td>{row.project_name || projects.get(row.project) || row.project || '—'}</td><td>{row.reason}</td><td><span className={'attendance-status ' + (row.status === 'Disetujui' ? 'attendance-status-ok' : row.status === 'Menunggu' ? 'attendance-status-wait' : '')}>{row.status}</span></td><td><button className="attendance-row-action attendance-row-action-neutral" onClick={() => window.openDetail('overtime', row.no)}>Detail</button></td></tr>)}{!rows.length&&<tr><td colSpan="8" className="attendance-empty">{!data.loaded?'Memuat pengajuan dari database…':!data.live?'Data lembur tidak dapat dimuat dari database.':query?'Tidak ada hasil pencarian.':'Belum ada pengajuan lembur.'}</td></tr>}</tbody></table></div><footer className="attendance-card-footer">{!data.loaded ? 'Memuat data dari database…' : !data.live ? 'Data server tidak tersedia.' : <>Menampilkan {rows.length} dari {visibleOvertimes.length} pengajuan</>}</footer>
    </section>
  </main>;
}
