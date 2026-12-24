import { useMemo, useState } from 'react';

const dateLabel = value => value
  ? new Date(String(value).slice(0, 10) + 'T00:00:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
  : '—';

const statusClass = status => {
  if (status === 'Dibayar' || status === 'Disetujui') return 'attendance-status-ok';
  if (status === 'Draft' || status === 'Menunggu') return 'attendance-status-wait';
  return '';
};

export default function SalaryPeriods() {
  const periods = window.hcmSalaryPeriodsSnapshot?.().periods || [];
  const [query, setQuery] = useState('');
  const rows = useMemo(() => periods.filter(period =>
    [period.period, period.payDate, period.status]
      .some(value => String(value ?? '').toLowerCase().includes(query.trim().toLowerCase()))
  ), [periods, query]);
  const totalEmployees = periods.reduce((sum, period) => sum + Number(period.employeeCount || 0), 0);
  const drafts = periods.filter(period => period.status === 'Draft').length;
  const processed = periods.filter(period => !['Draft', 'Menunggu'].includes(period.status)).length;

  return <main className="attendance-today-page">
    <header className="attendance-today-heading">
      <div><span className="attendance-eyebrow">PAYROLL</span><h1>Periode Penggajian</h1><p>Kelola periode payroll, tanggal pembayaran, dan status proses.</p></div>
      <div className="attendance-heading-actions">
        <button className="attendance-secondary" onClick={() => window.addPayrollPeriod?.()}>Tambah Periode</button>
      </div>
    </header>
    <section className="attendance-summary">
      <div><span>Total periode</span><strong>{periods.length}</strong></div>
      <div><span>Periode draft</span><strong>{drafts}</strong></div>
      <div><span>Karyawan pada periode</span><strong>{totalEmployees}</strong></div>
    </section>
    <section className="attendance-card">
      <div className="attendance-card-heading">
        <div><h2>Daftar periode</h2><p>{rows.length} dari {periods.length} periode · {processed} periode sudah diproses</p></div>
        <label className="attendance-search"><span aria-hidden="true">⌕</span><input aria-label="Cari periode penggajian" placeholder="Cari periode atau status" value={query} onChange={event => setQuery(event.target.value)} /></label>
      </div>
      <div className="attendance-table-scroll"><table className="attendance-table">
        <thead><tr><th>Periode</th><th>Tanggal bayar</th><th>Jumlah karyawan</th><th>Status</th><th>Aksi</th></tr></thead>
        <tbody>{rows.map((period, index) => <tr key={period.id || period.period || index}>
          <td><strong>{period.period}</strong></td>
          <td>{dateLabel(period.payDate)}</td>
          <td>{period.employeeCount}</td>
          <td><span className={'attendance-status ' + statusClass(period.status)}>{period.status}</span></td>
          <td><button className="attendance-row-action attendance-row-action-neutral" onClick={() => window.hcmOpenPayrollProcess?.(period.period)}>Hitung periode</button></td>
        </tr>)}{!rows.length && <tr><td colSpan="5" className="attendance-empty">{query ? 'Tidak ada periode yang cocok.' : 'Belum ada periode penggajian.'}</td></tr>}</tbody>
      </table></div>
      <footer className="attendance-card-footer">Proses payroll membuat snapshot per periode. Review, persetujuan, posting, dan pembayaran dicatat pada alur payroll berikutnya.</footer>
    </section>
  </main>;
}
