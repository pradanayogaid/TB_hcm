const rupiah = new Intl.NumberFormat('id-ID', {
  style: 'currency', currency: 'IDR', maximumFractionDigits: 0,
});

export default function PayrollBatch() {
  const batch = window.hcmPayrollBatch();
  const act = action => window.hcmPayrollBatchAction(batch.period, action);
  const posted = batch.journal === 'POSTED (MOCK)';
  const paid = batch.employees.filter(employee => employee.paid).length;
  const actions = [];
  if (!batch.exists && batch.period) {
    actions.push(['process-payroll', 'Buat Snapshot']);
  }
  if (batch.canApprove) actions.push(['hcm:approvepay', 'Setujui Payroll']);
  if (batch.status === 'Disetujui' && batch.journal === 'Belum dikirim') {
    actions.push(['hcm:postpay', 'Simulasi Posting Accounting']);
  }
  if (posted) actions.push(['goto:salary-payments', 'Catatan Pembayaran']);

  return (
    <main className="attendance-today-page">
      <header className="attendance-today-heading">
        <div><h1>Approval &amp; Integrasi Payroll</h1><p>Tinjau batch, simulasikan posting, dan catat pembayaran manual.</p></div>
        <div className="attendance-heading-actions">
          <label className="attendance-period-select">Periode
            <select value={batch.period} onChange={event => window.hcmPayrollBatchSelect(event.target.value)}>
              {batch.periods.map(period => <option key={period}>{period}</option>)}
            </select>
          </label>
          {actions.map(([action, label]) => (
            <button key={action} type="button" className="attendance-primary" onClick={() => act(action)}>{label}</button>
          ))}
        </div>
      </header>
      <section className="attendance-summary">
        <div><span>Status batch</span><strong>{batch.status}</strong>{batch.pendingApproval && <span>{batch.pendingApproval}</span>}</div>
        <div><span>Posting Accounting</span><strong>{batch.journal}</strong></div>
        <div><span>Karyawan dibayar</span><strong>{paid} / {batch.employees.length}</strong></div>
      </section>
      <section className="attendance-card" aria-label="Pembayaran per karyawan">
        <div className="attendance-table-scroll">
          <table className="attendance-table">
            <thead><tr><th>Karyawan</th><th>Netto</th><th>Status pembayaran</th><th>Aksi</th></tr></thead>
            <tbody>
              {batch.employees.map(employee => (
                <tr key={employee.id}>
                  <td><strong>{employee.name}</strong><small>{employee.id}</small></td>
                  <td>{rupiah.format(employee.net ?? 0)}</td>
                  <td>{employee.paid ? 'Dibayar' : 'Belum dibayar'}</td>
                  <td>{posted && !employee.paid ? (
                    <button type="button" className="attendance-row-action attendance-row-action-neutral"
                      onClick={() => act('hcm:pay:' + employee.id)}>Konfirmasi pembayaran</button>
                  ) : '—'}</td>
                </tr>
              ))}
              {!batch.employees.length && <tr><td colSpan={4} className="attendance-empty">
                {batch.exists ? 'Belum ada rincian karyawan.' : 'Belum ada snapshot untuk periode ini.'}
              </td></tr>}
            </tbody>
          </table>
        </div>
        <footer className="attendance-card-footer">Posting Accounting bersifat simulasi. Konfirmasi pembayaran mencatat transfer manual.</footer>
      </section>
    </main>
  );
}
