import { useMemo, useState } from 'react';

const formatAmount = value => {
  if (typeof value === 'number') return new Intl.NumberFormat('id-ID').format(value);
  return String(value ?? '—');
};

export default function SalaryComponents() {
  const components = window.hcmSalaryComponentsSnapshot?.().components || [];
  const [query, setQuery] = useState('');
  const earnings = components.filter(item => item.type === 'Earning');
  const deductions = components.filter(item => item.type === 'Deduction');
  const rows = useMemo(() => components.filter(item =>
    [item.name, item.type, item.amount, item.taxable, item.status]
      .some(value => String(value ?? '').toLowerCase().includes(query.trim().toLowerCase()))
  ), [components, query]);
  const canManage = ['admin', 'hrd'].includes(window.userRole);

  return <main className="attendance-today-page">
    <header className="attendance-today-heading">
      <div><span className="attendance-eyebrow">PAYROLL</span><h1>Komponen Gaji</h1><p>Komponen pendapatan dan potongan yang dipakai pada perhitungan gaji.</p></div>
      {canManage && <button className="attendance-primary" onClick={() => window.bpjsSettings?.()}>Pengaturan BPJS</button>}
    </header>
    <section className="attendance-summary">
      <div><span>Komponen pendapatan</span><strong>{earnings.length}</strong></div>
      <div><span>Komponen potongan</span><strong>{deductions.length}</strong></div>
      <div><span>Total komponen</span><strong>{components.length}</strong></div>
    </section>
    <section className="attendance-card">
      <div className="attendance-card-heading">
        <div><h2>Daftar komponen</h2><p>{rows.length} dari {components.length} komponen</p></div>
        <label className="attendance-search"><span aria-hidden="true">⌕</span><input aria-label="Cari komponen gaji" placeholder="Cari nama, tipe, atau status" value={query} onChange={event => setQuery(event.target.value)} /></label>
      </div>
      <div className="attendance-table-scroll"><table className="attendance-table">
        <thead><tr><th>Komponen</th><th>Tipe</th><th>Besaran</th><th>Kena pajak</th><th>Status</th></tr></thead>
        <tbody>{rows.map((item, index) => <tr key={item.id || item.name || index}>
          <td><strong>{item.name}</strong></td>
          <td><span className={'attendance-status ' + (item.type === 'Earning' ? 'attendance-status-ok' : 'attendance-status-wait')}>{item.type === 'Earning' ? 'Pendapatan' : 'Potongan'}</span></td>
          <td>{formatAmount(item.amount)}</td>
          <td>{item.taxable || '—'}</td>
          <td><span className={'attendance-status ' + (item.status === 'Aktif' ? 'attendance-status-ok' : '')}>{item.status || '—'}</span></td>
        </tr>)}{!rows.length && <tr><td colSpan="5" className="attendance-empty">{query ? 'Tidak ada komponen yang cocok.' : 'Belum ada komponen gaji.'}</td></tr>}</tbody>
      </table></div>
      <footer className="attendance-card-footer">Komponen gaji bersifat konfigurasi simulasi. Pajak dan BPJS menggunakan nominal input; kebijakan resmi perlu divalidasi.</footer>
    </section>
  </main>;
}
