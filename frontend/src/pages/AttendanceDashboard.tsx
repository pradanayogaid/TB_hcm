import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CalendarDays, Clock3, MapPin, RefreshCw, Search, Timer, UserCheck, UsersRound } from 'lucide-react';
import { api } from '../api';
import type { DashboardAttendance } from './dashboardApi';
import './dashboard-isolated.css';

type AttendanceRow = DashboardAttendance & {
  location_name?: string | null;
  shift?: { name?: string } | null;
  clock_in_location?: { name?: string } | null;
};
type WorkLocation = { id: number; name: string; radius?: number; status?: string };
type AttendanceData = { today: string; attendances: AttendanceRow[]; locations: WorkLocation[] };

const readableTime = (value?: string | null) => value ? String(value).slice(0, 5) : '—';

export default function AttendanceDashboard() {
  const [data, setData] = useState<AttendanceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);
  const [query, setQuery] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    api<AttendanceData>('/api/attendance').then(result => {
      if (!active) return;
      setData({
        today: result?.today || new Date().toISOString().slice(0, 10),
        attendances: Array.isArray(result?.attendances) ? result.attendances : [],
        locations: Array.isArray(result?.locations) ? result.locations : [],
      });
    }).catch((failure: unknown) => {
      if (active) setError(failure instanceof Error ? failure.message : 'Data kehadiran gagal dimuat.');
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [reload]);

  const todayRows = useMemo(() => (data?.attendances || []).filter(row => String(row.date || '').slice(0, 10) === data?.today), [data]);
  const present = new Set(todayRows.filter(row => row.clock_in).map(row => row.employee_id)).size;
  const late = new Set(todayRows.filter(row => Number(row.late_minutes) > 0).map(row => row.employee_id)).size;
  const notClockedOut = todayRows.filter(row => row.clock_in && !row.clock_out).length;
  const activeLocations = (data?.locations || []).filter(row => row.status === 'Aktif').length;
  const filteredRows = todayRows.filter(row => `${row.employee?.name || ''} ${row.employee?.code || ''} ${row.location_name || ''}`.toLocaleLowerCase('id').includes(query.trim().toLocaleLowerCase('id')));
  const dateLabel = data?.today ? new Date(`${data.today}T00:00:00`).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : '';
  const stats = [
    { label: 'Hadir Hari Ini', value: present, detail: 'Karyawan sudah absen masuk', icon: UserCheck, color: 'green' },
    { label: 'Terlambat', value: late, detail: 'Karyawan tercatat terlambat', icon: Timer, color: 'amber' },
    { label: 'Belum Absen Pulang', value: notClockedOut, detail: 'Dari catatan hari ini', icon: Clock3, color: 'blue' },
    { label: 'Lokasi Aktif', value: activeLocations, detail: 'Titik kerja terdaftar', icon: MapPin, color: 'violet' },
  ] as const;

  return <main className="hcm-dashboard hcm-attendance-dashboard">
    <header className="hcm-dashboard-heading">
      <div><span className="hcm-dashboard-eyebrow">ATTENDANCE / DASHBOARD</span><h1>Dashboard Kehadiran</h1><p>Pantau absensi dan lokasi kerja berdasarkan data hari ini.</p></div>
      {dateLabel && <div className="hcm-dashboard-date"><CalendarDays size={17} aria-hidden="true" /><span>{dateLabel}</span></div>}
    </header>

    {loading ? <div className="hcm-dashboard-loading" role="status"><RefreshCw size={19} className="hcm-dashboard-spin" /> Memuat data kehadiran…</div> :
      error ? <div className="hcm-dashboard-error" role="alert"><p>{error}</p><button type="button" onClick={() => setReload(value => value + 1)}>Coba lagi</button></div> : <>
        <section className="hcm-dashboard-stats" aria-label="Ringkasan kehadiran">
          {stats.map(stat => <article key={stat.label} className="hcm-dashboard-stat">
            <div className={`hcm-dashboard-stat-icon is-${stat.color}`}><stat.icon size={20} strokeWidth={1.8} aria-hidden="true" /></div>
            <span className="hcm-dashboard-stat-label">{stat.label}</span><strong>{stat.value}</strong><small>{stat.detail}</small>
          </article>)}
        </section>

        <div className="hcm-dashboard-columns">
          <section className="hcm-dashboard-card hcm-attendance-status-card">
            <div className="hcm-dashboard-card-head"><div><h2>Status Kehadiran Hari Ini</h2><p>Ringkasan absensi masuk yang tercatat</p></div><UsersRound size={19} aria-hidden="true" /></div>
            <div className="hcm-attendance-status-list">
              <div><span>Hadir tepat waktu</span><strong>{Math.max(0, present - late)} karyawan</strong><i><b style={{ width: `${present ? Math.max(0, present - late) / present * 100 : 0}%` }} /></i></div>
              <div><span>Terlambat</span><strong>{late} karyawan</strong><i><b className="is-amber" style={{ width: `${present ? late / present * 100 : 0}%` }} /></i></div>
              <div><span>Belum absen pulang</span><strong>{notClockedOut} catatan</strong><i><b className="is-violet" style={{ width: `${todayRows.length ? notClockedOut / todayRows.length * 100 : 0}%` }} /></i></div>
            </div>
          </section>
          <section className="hcm-dashboard-card hcm-attendance-location-card">
            <div className="hcm-dashboard-card-head"><div><h2>Lokasi Kerja</h2><p>Daftar lokasi yang tercatat di sistem</p></div><Link to="/attendance-location">Kelola <ArrowRight size={15} /></Link></div>
            <div className="hcm-attendance-location-list">{(data?.locations || []).slice(0, 5).map(location => <div key={location.id}><span className="hcm-attendance-location-icon"><MapPin size={17} /></span><span><strong>{location.name}</strong><small>{location.radius ? `Radius ${location.radius} m` : 'Radius belum diatur'}</small></span><em className={location.status === 'Aktif' ? 'is-active' : ''}>{location.status || '—'}</em></div>)}
              {!data?.locations.length && <p className="hcm-dashboard-empty">Belum ada lokasi kerja.</p>}</div>
          </section>
        </div>

        <section className="hcm-dashboard-card hcm-attendance-table-card">
          <div className="hcm-dashboard-card-head"><div><h2>Absensi Hari Ini</h2><p>{todayRows.length} catatan kehadiran</p></div><Link to="/attendance-today">Buka absensi <ArrowRight size={15} /></Link></div>
          <div className="hcm-attendance-table-toolbar"><label><Search size={16} aria-hidden="true" /><input aria-label="Cari karyawan atau lokasi" placeholder="Cari karyawan atau lokasi…" value={query} onChange={event => setQuery(event.target.value)} /></label></div>
          <div className="hcm-dashboard-table-wrap"><table><thead><tr><th>Karyawan</th><th>Shift</th><th>Masuk</th><th>Pulang</th><th>Status</th><th>Lokasi</th></tr></thead><tbody>
            {filteredRows.map(row => <tr key={row.id}><td><strong>{row.employee?.name || 'Karyawan'}</strong><small>{row.employee?.code || '—'}</small></td><td>{row.shift?.name || '—'}</td><td>{readableTime(row.clock_in)}</td><td>{readableTime(row.clock_out)}</td><td>{Number(row.late_minutes) > 0 ? <span className="hcm-dashboard-late">Telat {row.late_minutes} menit</span> : row.clock_in ? <span className="hcm-dashboard-ontime">Tepat waktu</span> : '—'}</td><td>{row.location_name || row.clock_in_location?.name || '—'}</td></tr>)}
            {!filteredRows.length && <tr><td colSpan={6} className="hcm-dashboard-empty">{query ? 'Tidak ada hasil yang cocok.' : 'Belum ada absensi hari ini.'}</td></tr>}
          </tbody></table></div>
        </section>
      </>}
  </main>;
}
