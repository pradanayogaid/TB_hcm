import { useMemo, useState } from 'react';

const dateLabel = value => value
  ? new Date(String(value).slice(0, 10) + 'T00:00:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
  : '—';

function useData() {
  const data = window.hcmTimesheetSnapshot?.() || {};
  const employees = new Map((data.employees || []).map(employee => [employee.id, employee]));
  const projects = new Map((data.projects || []).map(project => [project.id, project]));
  return { ...data, employees, projects };
}

export function OvertimeRecap() {
  const data = useData();
  const [query, setQuery] = useState('');
  const approved = (data.overtimes || []).filter(row => row.status === 'Disetujui');
  const totals = new Map();
  for (const row of approved) {
    const total = totals.get(row.emp) || { emp: row.emp, hours: 0, count: 0 };
    total.hours += Number(row.hours || 0);
    total.count += 1;
    totals.set(row.emp, total);
  }
  const rows = useMemo(() => [...totals.values()].filter(row =>
    [row.emp, data.employees.get(row.emp)?.name].some(value => String(value || '').toLowerCase().includes(query.trim().toLowerCase()))
  ), [data.overtimes, data.employees, query]);
  const totalHours = approved.reduce((sum, row) => sum + Number(row.hours || 0), 0);

  return <main className="attendance-today-page"><header className="attendance-today-heading"><div><span className="attendance-eyebrow">TIMESHEET &amp; LEMBUR</span><h1>Rekap Lembur</h1><p>Akumulasi jam lembur yang disetujui per karyawan.</p></div></header>
    <section className="attendance-summary"><div><span>Total jam disetujui</span><strong>{totalHours}</strong></div><div><span>Karyawan terlibat</span><strong>{totals.size}</strong></div><div><span>Pengajuan disetujui</span><strong>{approved.length}</strong></div></section>
    <section className="attendance-card"><div className="attendance-card-heading"><div><h2>Rekap per karyawan</h2><p>{rows.length} karyawan</p></div><label className="attendance-search"><span aria-hidden="true">⌕</span><input aria-label="Cari rekap lembur" placeholder="Cari nama atau kode karyawan" value={query} onChange={event => setQuery(event.target.value)} /></label></div>
      <div className="attendance-table-scroll"><table className="attendance-table"><thead><tr><th>Karyawan</th><th>Total jam disetujui</th><th>Pengajuan disetujui</th><th>Status</th></tr></thead><tbody>{rows.map(row => <tr key={row.emp}><td><strong>{data.employees.get(row.emp)?.name || row.emp}</strong><small>{row.emp}</small></td><td>{row.hours} jam</td><td>{row.count}</td><td><span className="attendance-status attendance-status-ok">Disetujui</span></td></tr>)}{!rows.length&&<tr><td colSpan="4" className="attendance-empty">{query?'Tidak ada hasil pencarian.':'Belum ada lembur disetujui.'}</td></tr>}</tbody></table></div><footer className="attendance-card-footer">Rekap hanya menghitung pengajuan berstatus Disetujui</footer>
    </section>
  </main>;
}

export function ProjectTimesheet() {
  const data = useData();
  const [query, setQuery] = useState('');
  const projectRows = (data.timesheets || []).filter(row => data.projects.get(row.project)?.kind === 'Proyek');
  const rows = useMemo(() => projectRows.filter(row =>
    [row.id, row.emp, data.employees.get(row.emp)?.name, row.project, row.activity, row.status]
      .some(value => String(value || '').toLowerCase().includes(query.trim().toLowerCase()))
  ), [data.timesheets, data.projects, data.employees, query]);
  const hours = projectRows.reduce((sum, row) => sum + Number(row.hours || 0), 0);
  const pending = projectRows.filter(row => row.status === 'Menunggu').length;

  return <main className="attendance-today-page"><header className="attendance-today-heading"><div><span className="attendance-eyebrow">TIMESHEET &amp; LEMBUR</span><h1>Timesheet Proyek</h1><p>Aktivitas dan jam kerja yang dicatat untuk proyek.</p></div><button className="attendance-primary" onClick={() => window.openForm('timesheet')}>Isi Timesheet</button></header>
    <section className="attendance-summary"><div><span>Total jam proyek</span><strong>{hours}</strong></div><div><span>Timesheet menunggu</span><strong>{pending}</strong></div><div><span>Total catatan</span><strong>{projectRows.length}</strong></div></section>
    <section className="attendance-card"><div className="attendance-card-heading"><div><h2>Catatan Timesheet Proyek</h2><p>{rows.length} timesheet</p></div><label className="attendance-search"><span aria-hidden="true">⌕</span><input aria-label="Cari timesheet proyek" placeholder="Cari karyawan, proyek, aktivitas, atau status" value={query} onChange={event => setQuery(event.target.value)} /></label></div>
      <div className="attendance-table-scroll"><table className="attendance-table"><thead><tr><th>No. timesheet</th><th>Tanggal</th><th>Karyawan</th><th>Proyek</th><th>Aktivitas</th><th>Jam</th><th>Status</th><th>Aksi</th></tr></thead><tbody>{rows.map(row => <tr key={row.id}><td><strong>{row.id}</strong></td><td>{dateLabel(row.date)}</td><td>{data.employees.get(row.emp)?.name || row.emp}</td><td>{row.project}</td><td>{row.activity}</td><td>{row.hours} jam</td><td><span className={'attendance-status ' + (row.status === 'Disetujui' ? 'attendance-status-ok' : row.status === 'Menunggu' ? 'attendance-status-wait' : '')}>{row.status}</span></td><td><button className="attendance-row-action attendance-row-action-neutral" onClick={() => window.openDetail('timesheet', row.id)}>Detail</button></td></tr>)}{!rows.length&&<tr><td colSpan="8" className="attendance-empty">{query?'Tidak ada hasil pencarian.':'Belum ada timesheet proyek.'}</td></tr>}</tbody></table></div><footer className="attendance-card-footer">Menampilkan {rows.length} dari {projectRows.length} timesheet</footer>
    </section>
  </main>;
}

export function ProductionTimesheet() {
  const data = useData();
  const [query, setQuery] = useState('');
  const production = (data.timesheets || []).filter(row => data.projects.get(row.project)?.kind === 'Produksi');
  const rows = useMemo(() => production.filter(row =>
    [row.id, row.emp, data.employees.get(row.emp)?.name, row.project, row.activity, row.status]
      .some(value => String(value || '').toLowerCase().includes(query.trim().toLowerCase()))
  ), [data.timesheets, data.projects, data.employees, query]);
  const hours = production.reduce((sum, row) => sum + Number(row.hours || 0), 0);

  return <main className="attendance-today-page"><header className="attendance-today-heading"><div><span className="attendance-eyebrow">TIMESHEET &amp; LEMBUR</span><h1>Timesheet Produksi</h1><p>Aktivitas dan jam kerja yang dicatat untuk proyek kategori produksi.</p></div><button className="attendance-primary" onClick={() => window.openForm('timesheet')}>Isi Timesheet</button></header>
    <section className="attendance-summary"><div><span>Total jam produksi</span><strong>{hours}</strong></div><div><span>Menunggu persetujuan</span><strong>{production.filter(row => row.status === 'Menunggu').length}</strong></div><div><span>Total catatan</span><strong>{production.length}</strong></div></section>
    <section className="attendance-card"><div className="attendance-card-heading"><div><h2>Catatan Timesheet Produksi</h2><p>{rows.length} timesheet</p></div><label className="attendance-search"><span aria-hidden="true">⌕</span><input aria-label="Cari timesheet produksi" placeholder="Cari karyawan, proyek, aktivitas, atau status" value={query} onChange={event => setQuery(event.target.value)} /></label></div>
      <div className="attendance-table-scroll"><table className="attendance-table"><thead><tr><th>No. timesheet</th><th>Tanggal</th><th>Karyawan</th><th>Proyek</th><th>Aktivitas</th><th>Jam</th><th>Status</th><th>Aksi</th></tr></thead><tbody>{rows.map(row => <tr key={row.id}><td><strong>{row.id}</strong></td><td>{dateLabel(row.date)}</td><td>{data.employees.get(row.emp)?.name || row.emp}</td><td>{row.project}</td><td>{row.activity}</td><td>{row.hours} jam</td><td><span className={'attendance-status ' + (row.status === 'Disetujui' ? 'attendance-status-ok' : row.status === 'Menunggu' ? 'attendance-status-wait' : '')}>{row.status}</span></td><td><button className="attendance-row-action attendance-row-action-neutral" onClick={() => window.openDetail('timesheet', row.id)}>Detail</button></td></tr>)}{!rows.length&&<tr><td colSpan="8" className="attendance-empty">{query?'Tidak ada hasil pencarian.':'Belum ada timesheet produksi.'}</td></tr>}</tbody></table></div><footer className="attendance-card-footer">Menampilkan {rows.length} dari {production.length} timesheet</footer>
    </section>
  </main>;
}

export function OvertimeApproval() {
  const data = useData();
  const [query, setQuery] = useState('');
  const pending = (data.overtimes || []).filter(row => row.status === 'Menunggu');
  const rows = useMemo(() => pending.filter(row =>
    [row.no, data.employees.get(row.emp)?.name, row.emp, row.reason]
      .some(value => String(value || '').toLowerCase().includes(query.trim().toLowerCase()))
  ), [data.overtimes, data.employees, query]);

  return <main className="attendance-today-page"><header className="attendance-today-heading"><div><span className="attendance-eyebrow">PERSETUJUAN</span><h1>Persetujuan Lembur</h1><p>Tinjau pengajuan lembur yang menunggu keputusan.</p></div></header>
    <section className="attendance-summary"><div><span>Menunggu keputusan</span><strong>{pending.length}</strong></div><div><span>Total jam diajukan</span><strong>{pending.reduce((sum, row) => sum + Number(row.hours || 0), 0)}</strong></div><div><span>Karyawan mengajukan</span><strong>{new Set(pending.map(row => row.emp)).size}</strong></div></section>
    <section className="attendance-card"><div className="attendance-card-heading"><div><h2>Antrean Persetujuan</h2><p>{rows.length} pengajuan menunggu</p></div><label className="attendance-search"><span aria-hidden="true">⌕</span><input aria-label="Cari pengajuan lembur" placeholder="Cari nomor, karyawan, atau alasan" value={query} onChange={event => setQuery(event.target.value)} /></label></div>
      <div className="attendance-table-scroll"><table className="attendance-table"><thead><tr><th>No. lembur</th><th>Karyawan</th><th>Tanggal</th><th>Jam</th><th>Alasan</th><th>Aksi</th></tr></thead><tbody>{rows.map(row => <tr key={row.no}><td><strong>{row.no}</strong></td><td>{data.employees.get(row.emp)?.name || row.emp}</td><td>{dateLabel(row.date)}</td><td>{row.hours} jam</td><td>{row.reason}</td><td><div className="attendance-row-actions"><button className="attendance-row-action attendance-row-action-neutral" onClick={() => window.openDetail('overtime', row.no)}>Detail</button><button className="attendance-row-action attendance-row-action-neutral" onClick={() => window.decide('overtime', row.no, 'Ditolak')}>Tolak</button><button className="attendance-row-action attendance-row-action-danger" onClick={() => window.decide('overtime', row.no, 'Disetujui')}>Setujui</button></div></td></tr>)}{!rows.length&&<tr><td colSpan="6" className="attendance-empty">{query?'Tidak ada hasil pencarian.':'Tidak ada pengajuan yang menunggu.'}</td></tr>}</tbody></table></div><footer className="attendance-card-footer">Menampilkan {rows.length} dari {pending.length} pengajuan menunggu</footer>
    </section>
  </main>;
}
