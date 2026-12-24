import ListPageLayout from '../../components/common/ListPageLayout';
import AvatarCell from '../../components/common/AvatarCell';
import Badge from '../../components/common/Badge';
import { useHcm } from '../../context/HcmContext';
import { NUM } from '../../utils/format';

export default function OvertimeRecapPage() {
  const { state, emp } = useHcm();

  const map = {};
  state.overtimes
    .filter((o) => o.status === 'Disetujui')
    .forEach((o) => {
      map[o.emp] = (map[o.emp] || 0) + Number(o.hours || 0);
    });

  const rows = Object.entries(map).map(([id, hours]) => [
    <AvatarCell employee={emp(id)} key="e" />,
    `${NUM(hours)} jam`,
    `${state.overtimes.filter((o) => o.emp === id).length} pengajuan`,
    <Badge key="s" color="green">Disetujui</Badge>,
  ]);

  return (
    <ListPageLayout
      group="TIMESHEET & OVERTIME"
      title="Rekap Lembur"
      sub="Akumulasi jam lembur yang disetujui per karyawan."
      stats={[
        { label: 'Total Jam', value: NUM(Object.values(map).reduce((s, v) => s + v, 0)), sub: 'jam disetujui' },
        { label: 'Karyawan', value: Object.keys(map).length, sub: 'terlibat' },
      ]}
      cols={['Karyawan', 'Total Jam Disetujui', 'Pengajuan', 'Status']}
      rows={rows}
      note="Rekap hanya menghitung pengajuan berstatus Disetujui."
    />
  );
}
