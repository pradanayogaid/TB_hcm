import { useMemo, useState } from 'react';

const money = value => new Intl.NumberFormat('id-ID', {
  style: 'currency', currency: 'IDR', maximumFractionDigits: 0
}).format(Number(value || 0));

export default function Payslips() {
  const snapshot = window.hcmPayslipsSnapshot?.() || { period: '', periods: [], items: [] };
  const [period, setPeriod] = useState(snapshot.period);
  const [query, setQuery] = useState('');
  const items = snapshot.items || [];
  const rows = useMemo(() => items.filter(item => {
    const employee = item.employee || {};
    return [employee.name, employee.code, employee.position?.title, item.payment_status]
      .some(value => String(value ?? '').toLowerCase().includes(query.trim().toLowerCase()));
  }), [items, query]);
  const gross = items.reduce((sum, item) => sum + Number(item.gross || 0), 0);
  const deduction = items.reduce((sum, item) => sum + Number(item.deduction || 0), 0);
  const net = items.reduce((sum, item) => sum + Number(item.net || 0), 0);
  const paid = items.filter(item => item.payment_status === 'Dibayar').length;
  const privileged = ['admin', 'hrd', 'finance', 'manajemen'].includes(window.userRole);

  const changePeriod = event => {
    const value = event.target.value;
    setPeriod(value);
    window.hcmSelectSalaryCalcPeriod?.(value);
  };

  return <main className="attendance-today-page">
    <header className="attendance-today-heading">
      <div><span className="attendance-eyebrow">PAYROLL</span><h1>Slip Gaji</h1><p>Lihat rincian penghasilan, potongan, dan status pembayaran payroll.</p></div>
      <label className="attendance-period-select">Periode
        <select aria-label="Pilih periode slip gaji" value={period} onChange={changePeriod}>
          {(snapshot.periods || []).map(item => <option key={item.period} value={item.period}>{item.period}</option>)}
        </select>
      </label>
    </header>
    <section className="attendance-summary">
      <div><span>Total bruto</span><strong>{money(gross)}</strong></div>
      <div><span>Total potongan</span><strong>{money(deduction)}</strong></div>
      <div><span>Slip dibayar</span><strong>{paid} / {items.length}</strong></div>
    </section>
    <section className="attendance-card">
      <div className="attendance-card-heading">
        <div><h2>Daftar slip gaji</h2><p>{period || 'Pilih periode'} · {rows.length} dari {items.length} karyawan</p></div>
        <label className="attendance-search"><span aria-hidden="true">⌕</span><input aria-label="Cari slip gaji" placeholder="Cari nama atau NIK karyawan" value={query} onChange={event => setQuery(event.target.value)} /></label>
      </div>
      <div className="attendance-table-scroll"><table className="attendance-table">
        <thead><tr><th>Karyawan</th><th>Periode</th><th>Bruto</th><th>Potongan</th><th>Netto</th><th>Status pembayaran</th><th>Aksi</th></tr></thead>
        <tbody>{rows.map((item, index) => {
          const employee = item.employee || {};
          const status = item.payment_status || 'Belum Dibayar';
          const canOpen = privileged || status === 'Dibayar';
          return <tr key={item.id || index}>
            <td><strong>{employee.name || '—'}</strong><small>{employee.code || ''}</small></td>
            <td>{item.period?.name || period}</td>
            <td>{money(item.gross)}</td><td>{money(item.deduction)}</td><td><strong>{money(item.net)}</strong></td>
            <td><span className={'attendance-status ' + (status === 'Dibayar' ? 'attendance-status-ok' : 'attendance-status-wait')}>{status}</span></td>
            <td>{canOpen ? <button className="attendance-row-action attendance-row-action-neutral" onClick={() => window.openDetail?.('payslip', item.id)}>Lihat slip</button> : <span className="attendance-muted">Belum tersedia</span>}</td>
          </tr>;
        })}{!rows.length && <tr><td colSpan="7" className="attendance-empty">{query ? 'Tidak ada slip yang cocok.' : 'Belum ada slip untuk periode ini.'}</td></tr>}</tbody>
      </table></div>
      <footer className="attendance-card-footer">Rincian slip dibuka dari data payroll server. Slip yang belum dibayar hanya dapat dilihat oleh role payroll yang berwenang.</footer>
    </section>
  </main>;
}
