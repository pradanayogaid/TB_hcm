import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BriefcaseBusiness, CalendarDays, Clock3, LayoutDashboard, RefreshCw, UsersRound } from 'lucide-react';
import { loadDashboardData } from './dashboardApi';
import type { DashboardEmployee, DashboardAttendanceResponse } from './dashboardApi';
import './dashboard-isolated.css';

export default function Dashboard() {
  const [employees, setEmployees] = useState<DashboardEmployee[]>([]);
  const [attendance, setAttendance] = useState<DashboardAttendanceResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    loadDashboardData()
      .then(({ employees: people, attendance: records }) => {
        if (!active) return;
        setEmployees(Array.isArray(people) ? people : []);
        setAttendance(records && Array.isArray(records.attendances)
          ? records
          : { today: new Date().toISOString().slice(0, 10), attendances: [] });
      })
      .catch((failure: unknown) => {
        if (active) setError(failure instanceof Error ? failure.message : 'Dashboard gagal dimuat.');
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [reload]);

  const activeEmployees = employees.filter(employee => employee.status === 'Aktif');
  const today = attendance?.attendances.filter(row => String(row.date || '').slice(0, 10) === attendance.today) || [];
  const present = new Set(today.filter(row => row.clock_in).map(row => row.employee_id)).size;
  const late = new Set(today.filter(row => Number(row.late_minutes) > 0).map(row => row.employee_id)).size;
  const departments = new Map<string, number>();
  activeEmployees.forEach(employee => {
    const department = employee.position?.department?.name || 'Belum diatur';
    departments.set(department, (departments.get(department) || 0) + 1);
  });
  const departmentRows = [...departments].sort((a, b) => b[1] - a[1]);
  const attendanceRate = activeEmployees.length ? Math.min(100, Math.round(present / activeEmployees.length * 100)) : 0;
  const dateLabel = attendance?.today
    ? new Date(`${attendance.today}T00:00:00`).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
    : '';
  const stats = [
    { label: 'Karyawan Aktif', value: activeEmployees.length, detail: 'Terdaftar sebagai aktif', icon: UsersRound, color: 'blue' },
    { label: 'Hadir Hari Ini', value: present, detail: `${attendanceRate}% dari karyawan aktif`, icon: Clock3, color: 'green' },
    { label: 'Terlambat', value: late, detail: 'Catatan kehadiran hari ini', icon: CalendarDays, color: 'amber' },
    { label: 'Departemen', value: departments.size, detail: 'Memiliki karyawan aktif', icon: BriefcaseBusiness, color: 'violet' },
  ] as const;

  return <main className="hcm-dashboard">
    <header className="hcm-dashboard-heading">
      <div><span className="hcm-dashboard-eyebrow">DASHBOARD HCM</span><h1>Ringkasan Karyawan</h1><p>Pantau kehadiran dan sebaran karyawan dalam satu tampilan.</p></div>
      {dateLabel && <div className="hcm-dashboard-date"><CalendarDays size={17} aria-hidden="true" /><span>{dateLabel}</span></div>}
    </header>

    {loading ? <div className="hcm-dashboard-loading" role="status"><RefreshCw size={19} className="hcm-dashboard-spin" /> Memuat data dashboard…</div> :
      error ? <div className="hcm-dashboard-error" role="alert"><p>{error}</p><button type="button" onClick={() => setReload(value => value + 1)}>Coba lagi</button></div> : <>
        <section className="hcm-dashboard-stats" aria-label="Ringkasan HCM">
          {stats.map(stat => <article key={stat.label} className="hcm-dashboard-stat">
            <div className={`hcm-dashboard-stat-icon is-${stat.color}`}><stat.icon size={20} strokeWidth={1.8} aria-hidden="true" /></div>
            <span className="hcm-dashboard-stat-label">{stat.label}</span>
            <strong>{stat.value}</strong>
            <small>{stat.detail}</small>
          </article>)}
        </section>

        <div className="hcm-dashboard-columns">
          <section className="hcm-dashboard-card hcm-dashboard-attendance">
            <div className="hcm-dashboard-card-head"><div><h2>Kehadiran Hari Ini</h2><p>{today.length} catatan pada periode hari ini</p></div><Link to="/attendance-today">Lihat semua <ArrowRight size={15} /></Link></div>
            <div className="hcm-dashboard-table-wrap"><table><thead><tr><th>Karyawan</th><th>Masuk</th><th>Pulang</th><th>Telat</th></tr></thead><tbody>
              {today.slice(0, 7).map(row => <tr key={row.id}><td><strong>{row.employee?.name || 'Karyawan'}</strong><small>{row.employee?.code || '—'}</small></td><td>{row.clock_in?.slice(0, 5) || '—'}</td><td>{row.clock_out?.slice(0, 5) || '—'}</td><td>{Number(row.late_minutes) > 0 ? <span className="hcm-dashboard-late">{row.late_minutes} menit</span> : <span className="hcm-dashboard-ontime">Tepat waktu</span>}</td></tr>)}
              {!today.length && <tr><td colSpan={4} className="hcm-dashboard-empty">Belum ada absensi hari ini.</td></tr>}
            </tbody></table></div>
          </section>

          <section className="hcm-dashboard-card hcm-dashboard-departments">
            <div className="hcm-dashboard-card-head"><div><h2>Sebaran Departemen</h2><p>Karyawan aktif per departemen</p></div><LayoutDashboard size={19} aria-hidden="true" /></div>
            <div className="hcm-dashboard-department-list">{departmentRows.map(([name, count]) => <div className="hcm-dashboard-department" key={name}>
              <div><span>{name}</span><strong>{count} orang</strong></div><div className="hcm-dashboard-bar"><span style={{ width: `${count / Math.max(activeEmployees.length, 1) * 100}%` }} /></div>
            </div>)}{!departmentRows.length && <p className="hcm-dashboard-empty">Belum ada karyawan aktif.</p>}</div>
          </section>
        </div>

        <section className="hcm-dashboard-card hcm-dashboard-shortcuts"><div className="hcm-dashboard-card-head"><div><h2>Akses Cepat</h2><p>Buka pekerjaan yang sering digunakan</p></div></div><div className="hcm-dashboard-shortcut-list">
          {[['Direktori Karyawan', '/direktori-karyawan'], ['Rekap Absensi', '/attendance-recap'], ['Perhitungan Gaji', '/salary-calc'], ['Slip Gaji', '/payslips']].map(([label, path]) => <Link key={path} to={path}>{label}<ArrowRight size={16} /></Link>)}
        </div></section>
      </>}
  </main>;
}
