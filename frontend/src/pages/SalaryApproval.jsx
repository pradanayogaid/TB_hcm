import { useMemo, useState } from 'react';

const money = value => new Intl.NumberFormat('id-ID', {
  style: 'currency', currency: 'IDR', maximumFractionDigits: 0
}).format(Number(value || 0));

export default function SalaryApproval() {
  const snapshot = window.hcmSalaryAdjustmentsSnapshot?.() || { adjustments: [], employees: [] };
  const [query, setQuery] = useState('');
  const employees = new Map((snapshot.employees || []).map(employee => [String(employee.id), employee]));
  const pending = (snapshot.adjustments || []).filter(row => row.status === 'Menunggu');
  const rows = useMemo(() => pending.filter(row => {
    const employee = employees.get(String(row.emp));
    return [row.id, employee?.name, row.emp, row.period, row.component, row.amount, row.reason]
      .some(value => String(value ?? '').toLowerCase().includes(query.trim().toLowerCase()));
  }), [pending, snapshot.employees, query]);
  const total = pending.reduce((sum, row) => sum + Number(row.amount || 0), 0);
  const increases = pending.filter(row => Number(row.amount) > 0).length;
  const deductions = pending.filter(row => Number(row.amount) < 0).length;
  const canDecideLocally = !window.__payrollLive && ['admin', 'hrd', 'finance'].includes(window.userRole);

  return <main className="attendance-today-page">
    <header className="attendance-today-heading">
      <div><span className="attendance-eyebrow">PAYROLL</span><h1>Persetujuan Gaji</h1><p>Tinjau penyesuaian gaji yang masih menunggu keputusan.</p></div>
    </header>
    <section className="attendance-summary">
      <div><span>Menunggu keputusan</span><strong>{pending.length}</strong></div>
      <div><span>Penambahan</span><strong>{increases}</strong></div>
      <div><span>Potongan</span><strong>{deductions}</strong></div>
    </section>
    <section className="attendance-card">
      <div className="attendance-card-heading">
        <div><h2>Antrean persetujuan</h2><p>{rows.length} penyesuaian menunggu · nilai bersih {money(total)}</p></div>
        <label className="attendance-search"><span aria-hidden="true">⌕</span><input aria-label="Cari antrean persetujuan gaji" placeholder="Cari karyawan, komponen, atau alasan" value={query} onChange={event => setQuery(event.target.value)} /></label>
      </div>
      <div className="attendance-table-scroll"><table className="attendance-table">
        <thead><tr><th>No. penyesuaian</th><th>Karyawan</th><th>Periode</th><th>Komponen</th><th>Nominal</th><th>Alasan</th><th>Aksi</th></tr></thead>
        <tbody>{rows.map((row, index) => {
          const employee = employees.get(String(row.emp));
          const canDecide = row.canDecide === true || canDecideLocally;
          return <tr key={row.id || index}>
            <td><strong>{row.id}</strong></td>
            <td><strong>{employee?.name || row.emp}</strong><small>{row.emp}</small></td>
            <td>{row.period || '—'}</td><td>{row.component}</td>
            <td className={Number(row.amount) < 0 ? 'attendance-amount-negative' : ''}>{money(row.amount)}</td>
            <td className="attendance-reason">{row.reason || '—'}</td>
            <td>{canDecide ? <div className="attendance-row-actions"><button className="attendance-row-action attendance-row-action-neutral" onClick={() => window.decide?.('adjustment', row.id, 'Ditolak')}>Tolak</button><button className="attendance-row-action attendance-row-action-danger" onClick={() => window.decide?.('adjustment', row.id, 'Disetujui')}>Setujui</button></div> : <span className="attendance-muted">Menunggu hak persetujuan</span>}</td>
          </tr>;
        })}{!rows.length && <tr><td colSpan="7" className="attendance-empty">{query ? 'Tidak ada penyesuaian yang cocok.' : 'Tidak ada penyesuaian gaji yang menunggu persetujuan.'}</td></tr>}</tbody>
      </table></div>
      <footer className="attendance-card-footer">Penyesuaian hanya dapat diputuskan sebelum payroll periode terkait memiliki snapshot.</footer>
    </section>
  </main>;
}
