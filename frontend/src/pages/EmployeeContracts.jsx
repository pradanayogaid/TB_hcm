import { useMemo, useState } from 'react';

const dateLabel = value => !value || value === '-'
  ? '—'
  : new Date(String(value).slice(0, 10) + 'T00:00:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });

function contractState(employee, today) {
  if (!employee.contractEnd || employee.contractEnd === '-') return 'Permanen';
  const end = new Date(String(employee.contractEnd).slice(0, 10) + 'T00:00:00');
  const remaining = Math.ceil((end - today) / 86400000);
  return remaining <= 90 ? 'Akan Berakhir' : 'Aktif';
}

export default function EmployeeContracts() {
  const { employees = [] } = window.hcmContractsSnapshot?.() || {};
  const [query, setQuery] = useState('');
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const rows = useMemo(() => employees.map(employee => ({
    ...employee,
    contractState: contractState(employee, today),
  })).filter(employee =>
    [employee.name, employee.id, employee.type, employee.contractState]
      .some(value => String(value || '').toLowerCase().includes(query.trim().toLowerCase()))
  ), [employees, query]);
  const expiring = employees.filter(employee => contractState(employee, today) === 'Akan Berakhir').length;
  const fixedTerm = employees.filter(employee => employee.type === 'Kontrak').length;

  return (
    <main className="attendance-today-page">
      <header className="attendance-today-heading"><div><span className="attendance-eyebrow">KEPEGAWAIAN</span><h1>Kontrak Kerja</h1><p>Status kontrak, tanggal mulai, dan masa berlaku setiap karyawan.</p></div></header>
      <section className="attendance-summary"><div><span>Akan berakhir</span><strong>{expiring}</strong></div><div><span>Karyawan kontrak</span><strong>{fixedTerm}</strong></div><div><span>Total karyawan</span><strong>{employees.length}</strong></div></section>
      <section className="attendance-card">
        <div className="attendance-card-heading"><div><h2>Daftar Kontrak</h2><p>{rows.length} karyawan</p></div><label className="attendance-search"><span aria-hidden="true">⌕</span><input aria-label="Cari kontrak" placeholder="Cari nama, kode, tipe, atau status" value={query} onChange={event => setQuery(event.target.value)} /></label></div>
        <div className="attendance-table-scroll"><table className="attendance-table"><thead><tr><th>Karyawan</th><th>Tipe kontrak</th><th>Mulai</th><th>Berakhir</th><th>Status</th><th>Aksi</th></tr></thead><tbody>
          {rows.map(employee => <tr key={employee.id}><td><strong>{employee.name}</strong><small>{employee.id}</small></td><td>{employee.type || '—'}</td><td>{dateLabel(employee.join)}</td><td>{dateLabel(employee.contractEnd)}</td><td><span className={'attendance-status ' + (employee.contractState === 'Aktif' || employee.contractState === 'Permanen' ? 'attendance-status-ok' : 'attendance-status-wait')}>{employee.contractState}</span></td><td><button className="attendance-row-action attendance-row-action-neutral" onClick={() => window.openEmployee(employee.id)}>Detail</button></td></tr>)}
          {!rows.length && <tr><td colSpan="6" className="attendance-empty">{query ? 'Tidak ada hasil pencarian.' : 'Belum ada data kontrak.'}</td></tr>}
        </tbody></table></div><footer className="attendance-card-footer">Menampilkan {rows.length} dari {employees.length} karyawan</footer>
      </section>
    </main>
  );
}
