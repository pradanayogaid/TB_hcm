import { useMemo, useState } from 'react';

const dateLabel = value => value
  ? new Date(String(value).slice(0, 10) + 'T00:00:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
  : '—';

const money = value => new Intl.NumberFormat('id-ID', {
  style: 'currency', currency: 'IDR', maximumFractionDigits: 0
}).format(Number(value || 0));

export default function SalaryPayments() {
  const payments = window.hcmSalaryPaymentsSnapshot?.().payments || [];
  const [query, setQuery] = useState('');
  const rows = useMemo(() => payments.filter(payment =>
    [payment.period, payment.employee, payment.employeeCode, payment.date, payment.reference, payment.method, payment.status]
      .some(value => String(value ?? '').toLowerCase().includes(query.trim().toLowerCase()))
  ), [payments, query]);
  const completed = payments.filter(payment => payment.status === 'Selesai');
  const pending = payments.filter(payment => payment.status === 'Menunggu');
  const totalPaid = completed.reduce((sum, payment) => sum + Number(payment.amount || 0), 0);

  return <main className="attendance-today-page">
    <header className="attendance-today-heading">
      <div><span className="attendance-eyebrow">PAYROLL</span><h1>Catatan Pembayaran</h1><p>Riwayat pembayaran gaji yang dicatat setelah payroll disetujui.</p></div>
    </header>
    <section className="attendance-summary">
      <div><span>Pembayaran selesai</span><strong>{completed.length}</strong></div>
      <div><span>Menunggu pembayaran</span><strong>{pending.length}</strong></div>
      <div><span>Total tercatat dibayar</span><strong>{money(totalPaid)}</strong></div>
    </section>
    <section className="attendance-card">
      <div className="attendance-card-heading">
        <div><h2>Riwayat pembayaran</h2><p>{rows.length} dari {payments.length} catatan</p></div>
        <label className="attendance-search"><span aria-hidden="true">⌕</span><input aria-label="Cari catatan pembayaran" placeholder="Cari periode, karyawan, atau referensi" value={query} onChange={event => setQuery(event.target.value)} /></label>
      </div>
      <div className="attendance-table-scroll"><table className="attendance-table">
        <thead><tr><th>Periode</th><th>Karyawan</th><th>Tanggal bayar</th><th>Jumlah</th><th>Metode</th><th>Referensi</th><th>Status</th></tr></thead>
        <tbody>{rows.map((payment, index) => <tr key={payment.id || `${payment.period}-${payment.reference}-${index}`}>
          <td><strong>{payment.period}</strong></td>
          <td>{payment.employee || '—'}{payment.employeeCode && <small>{payment.employeeCode}</small>}</td>
          <td>{dateLabel(payment.date)}</td>
          <td>{payment.amount === undefined ? '—' : money(payment.amount)}</td>
          <td>{payment.method || '—'}</td>
          <td>{payment.reference || '—'}</td>
          <td><span className={'attendance-status ' + (payment.status === 'Selesai' ? 'attendance-status-ok' : 'attendance-status-wait')}>{payment.status || '—'}</span></td>
        </tr>)}{!rows.length && <tr><td colSpan="7" className="attendance-empty">{query ? 'Tidak ada catatan yang cocok.' : 'Belum ada catatan pembayaran.'}</td></tr>}</tbody>
      </table></div>
      <footer className="attendance-card-footer">Catatan ini merekam pembayaran manual dan tidak mengirim transfer ke bank.</footer>
    </section>
  </main>;
}
