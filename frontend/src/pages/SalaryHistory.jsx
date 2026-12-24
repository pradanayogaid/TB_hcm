import { useMemo, useState } from 'react';

const money = value => new Intl.NumberFormat('id-ID', {
  style: 'currency', currency: 'IDR', maximumFractionDigits: 0
}).format(Number(value || 0));

const csvCell = value => `"${String(value ?? '').replaceAll('"', '""')}"`;

export default function SalaryHistory() {
  const rows = window.hcmSalaryHistorySnapshot?.().rows || [];
  const [query, setQuery] = useState('');
  const visibleRows = useMemo(() => rows.filter(row =>
    [row.employee, row.employeeCode, row.period, row.status]
      .some(value => String(value ?? '').toLowerCase().includes(query.trim().toLowerCase()))
  ), [rows, query]);
  const periods = new Set(rows.map(row => row.period));
  const paid = rows.filter(row => row.status === 'Dibayar').length;
  const net = rows.reduce((sum, row) => sum + Number(row.net || 0), 0);

  const exportCsv = () => {
    const columns = ['Karyawan', 'NIK / ID', 'Periode', 'Bruto', 'Potongan', 'Netto', 'Status'];
    const lines = [columns, ...visibleRows.map(row => [row.employee, row.employeeCode, row.period, row.gross, row.deduction, row.net, row.status])]
      .map(line => line.map(csvCell).join(','));
    const url = URL.createObjectURL(new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'riwayat-gaji.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  return <main className="attendance-today-page">
    <header className="attendance-today-heading">
      <div><span className="attendance-eyebrow">PAYROLL</span><h1>Riwayat Gaji</h1><p>Rangkuman payroll karyawan per periode.</p></div>
      <button className="attendance-secondary" onClick={exportCsv} disabled={!visibleRows.length}>Ekspor CSV</button>
    </header>
    <section className="attendance-summary">
      <div><span>Periode tersedia</span><strong>{periods.size}</strong></div>
      <div><span>Total catatan</span><strong>{rows.length}</strong></div>
      <div><span>Slip berstatus dibayar</span><strong>{paid}</strong></div>
    </section>
    <section className="attendance-card">
      <div className="attendance-card-heading">
        <div><h2>Riwayat per karyawan</h2><p>{visibleRows.length} dari {rows.length} catatan · total netto {money(net)}</p></div>
        <label className="attendance-search"><span aria-hidden="true">⌕</span><input aria-label="Cari riwayat gaji" placeholder="Cari karyawan, periode, atau status" value={query} onChange={event => setQuery(event.target.value)} /></label>
      </div>
      <div className="attendance-table-scroll"><table className="attendance-table">
        <thead><tr><th>Karyawan</th><th>Periode</th><th>Bruto</th><th>Potongan</th><th>Netto</th><th>Status</th></tr></thead>
        <tbody>{visibleRows.map((row, index) => <tr key={row.id || index}>
          <td><strong>{row.employee || '—'}</strong><small>{row.employeeCode || ''}</small></td>
          <td>{row.period}</td><td>{money(row.gross)}</td><td>{money(row.deduction)}</td><td><strong>{money(row.net)}</strong></td>
          <td><span className={'attendance-status ' + (row.status === 'Dibayar' ? 'attendance-status-ok' : row.status === 'Draft' || row.status === 'Belum Dibayar' ? 'attendance-status-wait' : '')}>{row.status}</span></td>
        </tr>)}{!visibleRows.length && <tr><td colSpan="6" className="attendance-empty">{query ? 'Tidak ada riwayat yang cocok.' : 'Belum ada riwayat gaji.'}</td></tr>}</tbody>
      </table></div>
      <footer className="attendance-card-footer">Riwayat diambil dari payroll server. Saat server belum aktif, halaman memakai data payroll lokal yang tersedia.</footer>
    </section>
  </main>;
}
