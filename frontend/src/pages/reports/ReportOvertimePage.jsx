import ListPageLayout from '../../components/common/ListPageLayout';
import AvatarCell from '../../components/common/AvatarCell';
import Badge from '../../components/common/Badge';
import { useHcm } from '../../context/HcmContext';
import { NUM } from '../../utils/format';
import { fmtDate } from '../../utils/dates';

export default function ReportOvertimePage() {
  const { state, emp } = useHcm();

  return (
    <ListPageLayout
      group="REPORTS & ANALYTICS"
      title="Laporan Lembur"
      sub="Rekap pengajuan dan realisasi lembur per karyawan."
      stats={[
        { label: 'Total Jam', value: NUM(state.overtimes.reduce((s, o) => s + Number(o.hours || 0), 0)), sub: 'jam' },
        { label: 'Disetujui', value: state.overtimes.filter((o) => o.status === 'Disetujui').length, sub: 'pengajuan' },
      ]}
      cols={['Karyawan', 'Tanggal', 'Jam', 'Alasan', 'Status']}
      rows={state.overtimes.map((o) => [
        <AvatarCell employee={emp(o.emp)} key="e" />,
        fmtDate(o.date),
        o.hours,
        o.reason,
        <Badge key="s">{o.status}</Badge>,
      ])}
    />
  );
}
