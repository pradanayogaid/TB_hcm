import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader';
import Panel from '../../components/common/Panel';
import KpiCard from '../../components/common/KpiCard';
import BarChart from '../../components/common/BarChart';
import Badge from '../../components/common/Badge';
import AvatarCell from '../../components/common/AvatarCell';
import SearchToolbar from '../../components/common/SearchToolbar';
import DataTable from '../../components/common/DataTable';
import Icon from '../../components/common/Icon';
import { useHcm } from '../../context/HcmContext';
import { NUM, extractText } from '../../utils/format';
import { pageToPath } from '../../utils/navigation';

export default function DashboardAttendancePage() {
  const { state, att, emp } = useHcm();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');

  const todayRows = useMemo(() => {
    if (att.attendances?.length) {
      return att.attendances
        .filter((a) => String(a.date).slice(0, 10) === String(att.today).slice(0, 10))
        .map((a) => ({
          empObj: { id: a.employee?.code || '—', name: a.employee?.name || '—', position: '' },
          shift: a.shift_name || 'Shift',
          inTime: a.clock_in || '—',
          outTime: a.clock_out || '—',
          status: a.late_minutes ? 'Terlambat' : 'Hadir',
          location: a.location_name || 'Koreksi',
        }));
    }
    return state.attendanceToday.map((a) => ({
      empObj: emp(a.emp),
      shift: a.shift,
      inTime: a.in === '-' ? '—' : a.in,
      outTime: a.out === '-' ? '—' : a.out,
      status: a.status,
      location: a.location,
    }));
  }, [att, state.attendanceToday, emp]);

  const total = todayRows.length || 1;
  const countStatus = (st) => todayRows.filter((r) => r.status === st).length;
  const present = todayRows.filter((r) => ['Hadir', 'Terlambat', 'Dinas Luar'].includes(r.status)).length;
  const late = countStatus('Terlambat');
  const leaveN = countStatus('Cuti') + countStatus('Sakit');
  const dinas = countStatus('Dinas Luar');
  const locations = att.locations?.length ? att.locations : state.locations;

  const tableRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return todayRows
      .map((r) => [
        <AvatarCell employee={r.empObj} key="e" />,
        r.shift,
        r.inTime,
        r.outTime,
        <Badge key="s">{r.status}</Badge>,
        r.location,
      ])
      .filter((row) => !q || row.map(extractText).join(' ').toLowerCase().includes(q));
  }, [todayRows, search]);

  return (
    <>
      <PageHeader
        group="DASHBOARD"
        title="Dashboard Kehadiran"
        sub="Ringkasan kehadiran harian, keterlambatan, dan validasi lokasi kerja."
        actions={
          <button type="button" className="btn primary" onClick={() => navigate(pageToPath('attendance-today'))}>
            <Icon name="clock" /> Absensi Hari Ini
          </button>
        }
      />

      <div className="kpis">
        <KpiCard label="HADIR" value={`${present}/${todayRows.length}`} icon="check" delta={`${Math.round((present / total) * 100)}%`} desc="dari total kehadiran" tone="green" />
        <KpiCard label="TERLAMBAT" value={NUM(late)} icon="timer" delta="Perlu perhatian" desc="melewati batas shift" tone="orange" />
        <KpiCard label="IZIN / SAKIT" value={NUM(leaveN)} icon="heart" delta="Terdata" desc="dengan dokumen" tone="red" />
        <KpiCard label="DINAS LUAR" value={NUM(dinas)} icon="map-pin" delta="Terverifikasi" desc="lokasi site" tone="purple" />
        <KpiCard label="LOKASI AKTIF" value={NUM(locations.filter((l) => l.status === 'Aktif').length)} icon="map-pin" delta="Validasi GPS" desc="radius terdaftar" />
      </div>

      <div className="cards-row">
        <Panel title="Tren Kehadiran Mingguan" sub="Hadir vs terlambat.">
          <BarChart values={[11, 12, 10, 13, 12]} labels={['Sen', 'Sel', 'Rab', 'Kam', 'Jum']} secondary={[1, 2, 1, 2, 1]} />
          <div className="legend" style={{ marginTop: 10 }}>
            <span><b />Hadir</span>
            <span><b className="light" />Terlambat</span>
          </div>
        </Panel>

        <Panel title="Rekap Status Hari Ini" sub="Distribusi status absensi.">
          <div className="statline" style={{ flexDirection: 'column', gap: 10 }}>
            {[
              ['Hadir', countStatus('Hadir'), 'green'],
              ['Terlambat', late, 'orange'],
              ['Dinas Luar', dinas, 'purple'],
              ['Cuti', countStatus('Cuti'), ''],
              ['Sakit', countStatus('Sakit'), 'red'],
            ].map(([label, val, color]) => (
              <div className="listrow" style={{ padding: '8px 0' }} key={label}>
                <span><Badge color={color}>{label}</Badge></span>
                <b>{val} karyawan</b>
              </div>
            ))}
          </div>
        </Panel>

        <Panel
          title="Lokasi Kerja"
          sub="Validasi radius absensi."
          extra={
            <button type="button" className="link" onClick={() => navigate(pageToPath('attendance-location'))}>
              Kelola →
            </button>
          }
        >
          {locations.map((l, idx) => (
            <div className="listrow" key={l.id || idx}>
              <span className="square-icon"><Icon name="map-pin" /></span>
              <div style={{ flex: 1 }}>
                <strong>{l.name}</strong>
                <small>Radius {l.radius} m</small>
              </div>
              <Badge>{l.status}</Badge>
            </div>
          ))}
        </Panel>
      </div>

      <Panel title="Absensi Hari Ini" sub="Data kehadiran harian.">
        <SearchToolbar value={search} onChange={setSearch} csvName="dashboard-kehadiran" />
        <DataTable cols={['Karyawan', 'Shift', 'Masuk', 'Keluar', 'Status', 'Lokasi']} rows={tableRows} />
      </Panel>
    </>
  );
}
