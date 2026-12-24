import ListPageLayout from '../../components/common/ListPageLayout';
import AvatarCell from '../../components/common/AvatarCell';
import Badge from '../../components/common/Badge';
import { useHcm } from '../../context/HcmContext';
import { fmtDate } from '../../utils/dates';

export default function ReportLeavePage() {
  const { state, emp } = useHcm();

  return (
    <ListPageLayout
      group="REPORTS & ANALYTICS"
      title="Laporan Cuti"
      sub="Rekap pengajuan cuti dan izin seluruh karyawan."
      stats={[
        { label: 'Total Pengajuan', value: state.leaves.length, sub: 'pengajuan' },
        { label: 'Total Hari', value: state.leaves.reduce((s, l) => s + Number(l.days || 0), 0), sub: 'hari' },
      ]}
      cols={['Karyawan', 'Jenis', 'Periode', 'Hari', 'Status']}
      rows={state.leaves.map((l) => [
        <AvatarCell employee={emp(l.emp)} key="e" />,
        l.type,
        `${fmtDate(l.start)} – ${fmtDate(l.end)}`,
        l.days,
        <Badge key="s">{l.status}</Badge>,
      ])}
    />
  );
}
