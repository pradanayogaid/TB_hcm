import ListPageLayout from '../../components/common/ListPageLayout';
import AvatarCell from '../../components/common/AvatarCell';
import Badge from '../../components/common/Badge';
import { useHcm } from '../../context/HcmContext';
import { fmtDate } from '../../utils/dates';

export default function TimesheetProductionPage() {
  const { state, emp, project } = useHcm();
  const filtered = state.timesheets.filter((t) => project(t.project).kind === 'Produksi');

  return (
    <ListPageLayout
      group="TIMESHEET & OVERTIME"
      title="Timesheet Produksi"
      sub="Catatan aktivitas dan jam kerja khusus produksi."
      cols={['No. Timesheet', 'Tanggal', 'Karyawan', 'Proyek', 'Aktivitas', 'Jam', 'Status']}
      rows={filtered.map((t) => [
        <b key="i">{t.id}</b>,
        fmtDate(t.date),
        <AvatarCell employee={emp(t.emp)} key="e" />,
        t.project,
        t.activity,
        `${t.hours} jam`,
        <Badge key="s">{t.status}</Badge>,
      ])}
    />
  );
}
