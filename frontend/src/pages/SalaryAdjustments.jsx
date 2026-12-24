import { useMemo, useState } from 'react';

const money = value => new Intl.NumberFormat('id-ID', {
  style: 'currency', currency: 'IDR', maximumFractionDigits: 0
}).format(Number(value || 0));

const statusClass = status => status === 'Disetujui'
  ? 'attendance-status-ok'
  : status === 'Menunggu'
    ? 'attendance-status-wait'
    : '';

export default function SalaryAdjustments() {
  const snapshot = window.hcmSalaryAdjustmentsSnapshot?.() || { adjustments: [], employees: [] };
  const [query, setQuery] = useState('');
  const employees = new Map((snapshot.employees || []).map(employee => [String(employee.id), employee]));
  const adjustments = snapshot.adjustments || [];
  const rows = useMemo(() => adjustments.filter(row => {
    const employee = employees.get(String(row.emp));
    return [row.id, employee?.name, row.emp, row.period, row.component, row.amount, row.reason, row.status]
      .some(value => String(value ?? '').toLowerCase().includes(query.trim().toLowerCase()));
  }), [adjustments, snapshot.employees, query]);
  const pending = adjustments.filter(row => row.status === 'Menunggu');
  const approved = adjustments.filter(row => row.status === 'Disetujui');
  const netAmount = adjustments.reduce((sum, row) => sum + Number(row.amount || 0), 0);
  const canDecideLocally = !window.__payrollLive && ['admin', 'hrd', 'finance'].includes(window.userRole);

  return <main className="attendance-today-page">
    <header className="attendance-today-heading">
      <div><span className="attendance-eyebrow">PAYROLL</span><h1>Penyesuaian Gaji</h1><p>Kelola tunjangan, bonus, dan potongan tambahan pada periode berjalan.</p></div>
      <button className="attendance-primary" onClick={() => window.openForm?.('adjustment')}>Tambah Penyesuaian</button>
    </header>
    <section className="attendance-summary">
      <div><span>Menunggu keputusan</span><strong>{pending.length}</strong></div>
      <div><span>Disetujui</span><strong>{approved.length}</strong></div>
      <div><span>Nilai bersih penyesuaian</span><strong>{money(netAmount)}</strong></div>
    </section>
    <section className="attendance-card">
      <div className="attendance-card-heading">
        <div><h2>Daftar penyesuaian</h2><p>{rows.length} dari {adjustments.length} catatan</p></div>
        <label className="attendance-search"><span aria-hidden="true">⌕</span><input aria-label="Cari penyesuaian gaji" placeholder="Cari karyawan, komponen, atau status" value={query} onChange={event => setQuery(event.target.value)} /></label>
      </div>
      <div className="attendance-table-scroll"><table className="attendance-table">
        <thead><tr><th>No. penyesuaian</th><th>Karyawan</th><th>Periode</th><th>Komponen</th><th>Nominal</th><th>Alasan</th><th>Status</th><th>Aksi</th></tr></thead>
        <tbody>{rows.map((row, index) => {
          const employee = employees.get(String(row.emp));
          const canDecide = row.status === 'Menunggu' && (row.canDecide === true || canDecideLocally);
          return <tr key={row.id || index}>
            <td><strong>{row.id}</strong></td>
            <td><strong>{employee?.name || row.emp}</strong><small>{row.emp}</small></td>
            <td>{row.period || '—'}</td>
            <td>{row.component}</td>
            <td className={Number(row.amount) < 0 ? 'attendance-amount-negative' : ''}>{money(row.amount)}</td>
            <td className="attendance-reason">{row.reason || '—'}</td>
            <td><span className={'attendance-status ' + statusClass(row.status)}>{row.status}</span></td>
            <td>{canDecide ? <div className="attendance-row-actions"><button className="attendance-row-action attendance-row-action-neutral" onClick={() => window.decide?.('adjustment', row.id, 'Ditolak')}>Tolak</button><button className="attendance-row-action attendance-row-action-danger" onClick={() => window.decide?.('adjustment', row.id, 'Disetujui')}>Setujui</button></div> : <span className="attendance-muted">—</span>}</td>
          </tr>;
        })}{!rows.length && <tr><td colSpan="8" className="attendance-empty">{query ? 'Tidak ada penyesuaian yang cocok.' : 'Belum ada penyesuaian gaji.'}</td></tr>}</tbody>
      </table></div>
      <footer className="attendance-card-footer">Penyesuaian yang disetujui memengaruhi perhitungan payroll selama periode belum memiliki snapshot.</footer>
    </section>
  </main>;
}
