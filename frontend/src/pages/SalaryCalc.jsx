import { useMemo, useState } from 'react';

const money = value => new Intl.NumberFormat('id-ID', {
  style: 'currency', currency: 'IDR', maximumFractionDigits: 0
}).format(Number(value || 0));

export default function SalaryCalc() {
  const snapshot = window.hcmSalaryCalcSnapshot?.() || { periods: [], items: [], period: '' };
  const [period, setPeriod] = useState(snapshot.period);
  const [query, setQuery] = useState('');
  const items = snapshot.items || [];
  const rows = useMemo(() => items.filter(item => {
    const employee = item.employee || {};
    return [employee.name, employee.code, employee.position?.title, item.payment_status]
      .some(value => String(value ?? '').toLowerCase().includes(query.trim().toLowerCase()));
  }), [items, query]);
  const gross = items.reduce((sum, item) => sum + Number(item.gross || 0), 0);
  const deductions = items.reduce((sum, item) => sum + Number(item.deduction || 0), 0);
  const net = items.reduce((sum, item) => sum + Number(item.net || 0), 0);
  const paid = items.filter(item => item.payment_status === 'Dibayar').length;

  const changePeriod = event => {
    const value = event.target.value;
    setPeriod(value);
    window.hcmSelectSalaryCalcPeriod?.(value);
  };

  return <main className="attendance-today-page">
    <header className="attendance-today-heading">
      <div><span className="attendance-eyebrow">PAYROLL</span><h1>Perhitungan Gaji</h1><p>Rincian bruto, potongan, dan netto berdasarkan hasil payroll server.</p></div>
      <div className="attendance-heading-actions">
        <label className="attendance-period-select">Periode
          <select aria-label="Pilih periode payroll" value={period} onChange={changePeriod}>
            {(snapshot.periods || []).map(item => <option key={item.period} value={item.period}>{item.period}</option>)}
          </select>
        </label>
        <button className="attendance-primary" onClick={() => window.hcmOpenPayrollProcess?.(period)} disabled={!period}>Proses Payroll</button>
      </div>
    </header>
    <section className="attendance-summary">
      <div><span>Total bruto</span><strong>{money(gross)}</strong></div>
      <div><span>Total potongan</span><strong>{money(deductions)}</strong></div>
      <div><span>Total netto</span><strong>{money(net)}</strong></div>
    </section>
    <section className="attendance-card">
      <div className="attendance-card-heading">
        <div><h2>Rincian gaji karyawan</h2><p>{period || 'Pilih periode'} · {items.length} karyawan · {paid} sudah dibayar</p></div>
        <label className="attendance-search"><span aria-hidden="true">⌕</span><input aria-label="Cari karyawan di rincian gaji" placeholder="Cari nama atau kode karyawan" value={query} onChange={event => setQuery(event.target.value)} /></label>
      </div>
      <div className="attendance-table-scroll"><table className="attendance-table">
        <thead><tr><th>Karyawan</th><th>Bruto</th><th>Potongan</th><th>Netto</th><th>Status pembayaran</th><th>Aksi</th></tr></thead>
        <tbody>{rows.map((item, index) => {
          const employee = item.employee || {};
          const code = employee.code || '—';
          const status = item.payment_status || 'Belum Dibayar';
          return <tr key={item.id || index}>
            <td><strong>{employee.name || 'Tanpa Nama'}</strong><small>{code}{employee.position?.title ? ` · ${employee.position.title}` : ''}</small></td>
            <td>{money(item.gross)}</td><td>{money(item.deduction)}</td><td><strong>{money(item.net)}</strong></td>
            <td><span className={'attendance-status ' + (status === 'Dibayar' ? 'attendance-status-ok' : 'attendance-status-wait')}>{status}</span></td>
            <td><button className="attendance-row-action attendance-row-action-neutral" onClick={() => window.openDetail?.('payslip', item.id)}>Lihat slip</button></td>
          </tr>;
        })}{!rows.length && <tr><td colSpan="6" className="attendance-empty">{query ? 'Tidak ada karyawan yang cocok.' : 'Belum ada hasil payroll untuk periode ini.'}</td></tr>}</tbody>
      </table></div>
      <footer className="attendance-card-footer">Nilai gaji diambil dari payroll server. Proses Payroll membuat snapshot untuk periode terpilih.</footer>
    </section>
  </main>;
}
