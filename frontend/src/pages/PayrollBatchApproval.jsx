import { useState } from 'react';

export default function PayrollBatchApproval() {
  const [period, setPeriod] = useState('');
  const batches = window.hcmPayrollApprovalRows();
  const periods = [...new Set(batches.map(batch => batch.period))];
  const rows = batches.filter(batch => !period || batch.period === period);

  return (
    <main className="attendance-today-page">
      <header className="attendance-today-heading">
        <div>
          <h1>Approval Payroll Batch</h1>
          <p>Persetujuan dilakukan berurutan oleh HRD, Finance, lalu Manajemen.</p>
        </div>
        <div className="attendance-heading-actions">
          <button type="button" className="attendance-secondary" disabled={!rows.length}
            onClick={() => window.act('export:csv')}>Ekspor CSV</button>
          <button type="button" className="attendance-secondary" onClick={() => window.print()}>Cetak</button>
        </div>
      </header>
      <section className="attendance-card" aria-label="Daftar persetujuan payroll">
        <div className="attendance-card-heading">
          <p>{rows.length} batch payroll</p>
          <label className="attendance-period-select">Periode
            <select value={period} onChange={event => setPeriod(event.target.value)}>
              <option value="">Semua periode</option>
              {periods.map(name => <option key={name} value={name}>{name}</option>)}
            </select>
          </label>
        </div>
        <div className="attendance-table-scroll">
          <table className="data-table attendance-table">
            <thead><tr><th>Periode</th><th>Status batch</th><th>Tahap menunggu</th><th>Progres persetujuan</th><th>Aksi</th></tr></thead>
            <tbody>
              {rows.map(batch => (
                <tr key={batch.id}>
                  <td><strong>{batch.period}</strong></td>
                  <td><span className="attendance-status">{batch.status}</span></td>
                  <td>{batch.pendingApproval || '—'}</td>
                  <td>{batch.progress.length ? (
                    <div className="attendance-heading-actions">
                      {batch.progress.map((stage, index) => (
                        <span className="attendance-status" key={index}>{stage.label}: {stage.status}</span>
                      ))}
                    </div>
                  ) : 'Belum ada data tahapan'}</td>
                  <td>{batch.canDecide ? (
                    <button type="button" className="attendance-row-action attendance-row-action-neutral"
                      onClick={() => window.act('hcm:approvepay:' + batch.id)}>Setujui</button>
                  ) : '—'}</td>
                </tr>
              ))}
              {!rows.length && <tr><td colSpan={5} className="attendance-empty">Belum ada batch payroll untuk ditampilkan.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
