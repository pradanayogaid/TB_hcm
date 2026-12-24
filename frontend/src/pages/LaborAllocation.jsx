import { useState } from 'react';

const currency = new Intl.NumberFormat('id-ID', {
  style: 'currency', currency: 'IDR', maximumFractionDigits: 0,
});
const hours = new Intl.NumberFormat('id-ID');

export default function LaborAllocation() {
  const [selected, setSelected] = useState('');
  const [query, setQuery] = useState('');
  const { periods, period, rows, fromSnapshot } = window.hcmLaborAllocation(selected);
  const search = query.trim().toLowerCase();
  const visible = rows.filter(row => [row.emp, row.employeeName, row.project, row.projectName]
    .some(value => String(value ?? '').toLowerCase().includes(search)));
  const total = rows.reduce((sum, row) => sum + row.amount, 0);

  return (
    <main className="attendance-today-page">
      <header className="attendance-today-heading">
        <div>
          <h1>Alokasi Biaya Tenaga Kerja</h1>
          <p>Distribusi gaji bruto dan iuran perusahaan ke proyek dan overhead.</p>
        </div>
        <label className="attendance-period-select">Periode
          <select value={period} onChange={event => setSelected(event.target.value)}>
            {periods.map(name => <option key={name}>{name}</option>)}
          </select>
        </label>
      </header>
      <section className="attendance-summary">
        <div><span>Total biaya periode</span><strong>{currency.format(total)}</strong></div>
        <div><span>Basis minimum simulasi</span><strong>160 jam</strong></div>
        <div><span>Status alokasi</span><strong>{fromSnapshot ? 'Snapshot' : 'Pratinjau'}</strong></div>
      </section>
      <section className="attendance-card" aria-label="Rincian alokasi">
        <div className="attendance-card-heading">
          <p>{visible.length} dari {rows.length} alokasi</p>
          <label className="attendance-search">
            <input aria-label="Cari karyawan atau proyek" placeholder="Cari karyawan atau proyek"
              value={query} onChange={event => setQuery(event.target.value)} />
          </label>
        </div>
        <div className="attendance-table-scroll">
          <table className="attendance-table">
            <thead><tr><th>Karyawan</th><th>Proyek / Cost center</th><th>Jam basis</th><th>Biaya dialokasikan</th></tr></thead>
            <tbody>
              {visible.map(row => (
                <tr key={JSON.stringify([row.emp, row.project])}>
                  <td><strong>{row.employeeName}</strong><small>{row.emp}</small></td>
                  <td><strong>{row.projectName}</strong><small>{row.project}</small></td>
                  <td>{hours.format(row.hours)}</td>
                  <td>{currency.format(row.amount)}</td>
                </tr>
              ))}
              {!visible.length && <tr><td colSpan={4} className="attendance-empty">
                {search ? 'Tidak ada alokasi yang cocok.' : 'Belum ada alokasi untuk periode ini.'}
              </td></tr>}
            </tbody>
          </table>
        </div>
        <footer className="attendance-card-footer">Jam basis yang tidak dialokasikan ke proyek masuk ke overhead. Alokasi ini bersifat simulasi.</footer>
      </section>
    </main>
  );
}
