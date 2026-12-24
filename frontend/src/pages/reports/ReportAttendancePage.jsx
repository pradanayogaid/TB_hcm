import ListPageLayout from '../../components/common/ListPageLayout';
import AvatarCell from '../../components/common/AvatarCell';
import { useHcm } from '../../context/HcmContext';
import { NUM } from '../../utils/format';

export default function ReportAttendancePage() {
  const { state, emp } = useHcm();
  const totalHadir = state.recap.reduce((s, r) => s + Number(r.hadir || 0), 0);
  const totalTelat = state.recap.reduce((s, r) => s + Number(r.telat || 0), 0);

  return (
    <ListPageLayout
      group="REPORTS & ANALYTICS"
      title="Laporan Absensi"
      sub="Rekap kehadiran dan keterlambatan karyawan."
      stats={[
        { label: 'Total Hadir', value: NUM(totalHadir), sub: 'hari-orang' },
        { label: 'Total Terlambat', value: NUM(totalTelat), sub: 'kejadian' },
      ]}
      cols={['Karyawan', 'Hadir', 'Terlambat', 'Izin', 'Sakit', 'Cuti', 'Persentase']}
      rows={state.recap.map((r) => [
        <AvatarCell employee={emp(r.emp)} key="e" />,
        r.hadir,
        r.telat,
        r.izin,
        r.sakit,
        r.cuti,
        `${Math.round((Number(r.hadir || 0) / 22) * 100)}%`,
      ])}
    />
  );
}
