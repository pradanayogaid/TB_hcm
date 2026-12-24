export default function LeaveRecap() {
  const data = window.hcmLeaveSnapshot?.() || { leaves: [], employees: [] };
  const employees = new Map((data.employees || []).map(employee => [employee.id, employee]));
  const summaries = new Map();

  for (const leave of data.leaves || []) {
    const summary = summaries.get(leave.emp) || {
      employeeCode: leave.emp,
      total: 0,
      approved: 0,
      pending: 0,
      rejected: 0,
      approvedDays: 0,
    };
    summary.total += 1;
    if (leave.status === 'Disetujui') {
      summary.approved += 1;
      summary.approvedDays += Number(leave.days) || 0;
    } else if (leave.status === 'Menunggu') {
      summary.pending += 1;
    } else if (leave.status === 'Ditolak') {
      summary.rejected += 1;
    }
    summaries.set(leave.emp, summary);
  }

  const rows = [...summaries.values()].sort((a, b) =>
    String(a.employeeCode).localeCompare(String(b.employeeCode))
  );
  const approved = (data.leaves || []).filter(leave => leave.status === 'Disetujui');
  const pending = (data.leaves || []).filter(leave => leave.status === 'Menunggu');

  return (
    <main className="attendance-today-page">
      <header className="attendance-today-heading">
        <div>
          <span className="attendance-eyebrow">MANAJEMEN CUTI</span>
          <h1>Rekap Cuti</h1>
          <p>Ringkasan pengajuan dan hari cuti yang disetujui.</p>
        </div>
      </header>
      <section className="attendance-summary">
        <div><span>Total pengajuan</span><strong>{data.leaves?.length || 0}</strong></div>
        <div><span>Menunggu</span><strong>{pending.length}</strong></div>
        <div><span>Hari disetujui</span><strong>{approved.reduce((sum, leave) => sum + (Number(leave.days) || 0), 0)}</strong></div>
      </section>
      <section className="attendance-card">
        <div className="attendance-card-heading"><div><h2>Rekap per karyawan</h2><p>{rows.length} karyawan memiliki pengajuan cuti.</p></div></div>
        <div className="attendance-table-scroll">
          <table className="attendance-table">
            <thead><tr><th>Karyawan</th><th>Total pengajuan</th><th>Disetujui</th><th>Menunggu</th><th>Ditolak</th><th>Hari disetujui</th></tr></thead>
            <tbody>
              {rows.map(row => {
                const employee = employees.get(row.employeeCode);
                return <tr key={row.employeeCode}><td><strong>{employee?.name || row.employeeCode}</strong><small>{row.employeeCode}</small></td><td>{row.total}</td><td>{row.approved}</td><td>{row.pending}</td><td>{row.rejected}</td><td>{row.approvedDays} hari</td></tr>;
              })}
              {!rows.length && <tr><td colSpan="6" className="attendance-empty">Belum ada pengajuan cuti.</td></tr>}
            </tbody>
          </table>
        </div>
        <footer className="attendance-card-footer">Menampilkan {rows.length} karyawan</footer>
      </section>
    </main>
  );
}
