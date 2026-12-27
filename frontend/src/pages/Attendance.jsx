import { useState } from 'react';

const name = row => row.employee?.name || 'Karyawan';
const date = value => String(value || '').slice(0, 10);
const time = value => value ? String(value).slice(0, 5) : '—';

function Attendance({ kind }) {
  const [query, setQuery] = useState('');
  const data = window.hcmAttendanceSnapshot();
  const permission = kind === 'schedule' ? 'schedules' : kind === 'location' ? 'work-locations' : kind === 'correction' ? 'attendance-corrections' : 'attendance-recap';
  const manage = window.hcmCan?.(permission) === true;
  const button = (action, label, id) => <button type="button" className="btn" onClick={() => window.hcmAttendanceAction(action, id)}>{label}</button>;
  let title, headers, rows, actions;
  switch (kind) {
    case 'today':
      title = 'Absensi Hari Ini';
      headers = ['Karyawan', 'Tanggal', 'Masuk', 'Pulang', 'Terlambat', 'Lokasi', 'Aksi'];
      rows = (data.attendances || []).filter(row => date(row.date) === data.today).map(row => [name(row), date(row.date), time(row.clock_in), time(row.clock_out), row.late_minutes || '—', row.location_name || 'Koreksi', manage && button('attendance-delete', 'Hapus', row.id)]);
      actions = data.me && button('clock', 'Absen Masuk / Pulang');
      break;
    case 'schedule':
      title = 'Jadwal & Shift';
      headers = ['Shift', 'Masuk', 'Pulang', 'Toleransi (menit)', 'Aksi'];
      rows = (data.shifts || []).map(row => [row.name, time(row.start_time), time(row.end_time), row.tolerance, manage && button('shift', 'Ubah', row.id)]);
      actions = manage && <>{button('assign','Atur Shift Karyawan')}{button('shift','Tambah Shift')}</>;
      break;
    case 'location':
      title = 'Lokasi Kerja';
      headers = ['Lokasi / Pengaju', 'Koordinat', 'Radius', 'Kategori Payroll', 'Status', 'Aksi'];
      rows = [
        ...(data.locations || []).map(row => [row.name, [row.latitude,row.longitude].join(', '), row.radius + ' m', row.payroll_location || 'WS', row.status, manage && <>{button('location','Ubah',row.id)}{button('location-delete','Hapus',row.id)}</>]),
        ...(data.location_requests || []).map(row => [row.name + ' · ' + name(row), [row.latitude,row.longitude].join(', ') + (row.accuracy ? ' (±' + Math.round(row.accuracy) + ' m)' : ''), '—','—',row.status,<>{button('location-view','Lihat Peta',row.id)}{manage && row.status === 'Menunggu' && <>{button('location-approve','Setujui',row.id)}{button('location-reject','Tolak',row.id)}</>}</>]),
      ];
      actions = <>{manage && button('location','Tambah Lokasi')}{data.me && button('location-request','Ajukan Titik Lokasi')}</>;
      break;
    case 'correction':
      title = 'Koreksi Absensi';
      headers = ['Karyawan','Jenis','Tanggal','Masuk','Pulang','Alasan','Status','Aksi'];
      rows = (data.corrections || []).map(row => {
        const mine = String(row.employee_id) === String(data.me);
        const pending = row.status === 'Menunggu';
        const approve = pending && (manage || (!mine && String(row.employee?.manager_id) === String(data.me)));
        const period = date(row.date) + (row.end_date && date(row.end_date) !== date(row.date) ? ' – ' + date(row.end_date) : '');
        const late = row.type === 'Terlambat';
        const status = late ? (row.status === 'Selesai' || row.status === 'Toleransi' || row.status === 'Disetujui' ? 'Selesai' : row.status === 'Terlambat' || row.status === 'Ditolak' ? 'Tetap terlambat' : 'Menunggu review') : row.status;
        return [name(row),row.type || 'Koreksi',period,time(row.clock_in),time(row.clock_out),row.reason || '—',status,<>{approve && <>{button('approve',late ? 'Hapus status telat' : 'Setujui',row.id)}{button('reject',late ? 'Pertahankan status telat' : 'Tolak',row.id)}</>}{manage && !late && button('correction-delete','Hapus koreksi',row.id)}</>];
      });
      actions = data.me && button('correction','Ajukan Koreksi / Dinas');
      break;
    default: {
      title = 'Rekap Absensi';
      headers = ['Karyawan','Hadir','Hari WS','Hari LK','Kali Terlambat','Total Menit','Belum Absen Pulang','SPR','LP'];
      const totals = new Map();
      function total(row) {
        if (!totals.has(row.employee_id)) totals.set(row.employee_id, [name(row),0,0,0,0,0,0,0,0]);
        return totals.get(row.employee_id);
      }
      for (const row of data.attendances || []) {
        const values = total(row);
        values[1]++;
        if (row.payroll_location === 'WS') values[2]++;
        if (row.payroll_location === 'LK') values[3]++;
        const minutes = Number(row.late_minutes || 0);
        if (minutes) values[4]++;
        values[5] += minutes;
        if (!row.clock_out) values[6]++;
      }
      for (const row of data.daily_payroll_inputs || []) {
        const values = total(row);
        values[7] += Number(row.spr || 0);
        values[8] += Number(row.lp || 0);
      }
      rows = Array.from(totals.values(), values => [...values.slice(0,7),values[7].toFixed(0),values[8].toFixed(0)]);
      actions = <>{manage && <>{button('payroll-input','Input SPR / LP')}{button('payroll-range','Input SPR / LP Rentang')}</>}{button('month','Pilih Bulan')}{button('annual-report','Laporan Tahunan')}</>;
    }
  }
  const visible = rows.filter(row => row.some(value => (typeof value === 'string' || typeof value === 'number') && String(value).toLowerCase().includes(query.trim().toLowerCase())));
  return <section className="panel">
    <h2>{title}</h2>
    {kind === 'recap' && data.month && <p>Periode {data.month}</p>}
    <div className="row-actions">{actions}<input className="input" aria-label={'Cari ' + title} placeholder="Cari data…" value={query} onChange={event => setQuery(event.target.value)}/></div>
    <div style={{ overflowX: 'auto' }}><table><thead><tr>{headers.map(label => <th key={label} scope="col">{label}</th>)}</tr></thead><tbody>
      {visible.map((row, index) => <tr key={index}>{row.map((cell, column) => <td key={column}>{cell === false || cell == null ? '—' : cell}</td>)}</tr>)}
      {!visible.length && <tr><td colSpan={headers.length}>{data.today ? 'Tidak ada data.' : 'Memuat absensi…'}</td></tr>}
    </tbody></table></div>
  </section>;
}

export const AttendanceToday = () => <Attendance kind="today"/>;
export const AttendanceSchedule = () => <Attendance kind="schedule"/>;
export const AttendanceLocation = () => <Attendance kind="location"/>;
export const AttendanceCorrection = () => <Attendance kind="correction"/>;
export const AttendanceRecap = () => <Attendance kind="recap"/>;
