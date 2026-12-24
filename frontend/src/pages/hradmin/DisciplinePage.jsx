import ListPageLayout from '../../components/common/ListPageLayout';
import AvatarCell from '../../components/common/AvatarCell';
import Badge from '../../components/common/Badge';
import { useHcm } from '../../context/HcmContext';
import { fmtDate } from '../../utils/dates';

export default function DisciplinePage() {
  const { state, emp } = useHcm();

  return (
    <ListPageLayout
      group="HR ADMINISTRATION"
      title="Riwayat Kedisiplinan"
      sub="Catatan kedisiplinan, pelanggaran, dan penghargaan karyawan."
      stats={[
        { label: 'Kedisiplinan', value: state.discipline.filter((d) => d.category === 'Kedisiplinan').length, sub: 'catatan' },
        { label: 'Administrasi', value: state.discipline.filter((d) => d.category === 'Administrasi').length, sub: 'catatan' },
        { label: 'Penghargaan', value: state.discipline.filter((d) => d.category === 'Penghargaan').length, sub: 'catatan' },
      ]}
      cols={['Karyawan', 'Kejadian', 'Kategori', 'Tanggal', 'Tindakan', 'Status']}
      rows={state.discipline.map((d) => [
        <AvatarCell employee={emp(d.emp || d.employee?.code)} key="e" />,
        d.event || d.title,
        <Badge key="c" color="gray">{d.category}</Badge>,
        fmtDate(d.date || d.occurred_on),
        d.action,
        <Badge key="s">{d.status}</Badge>,
      ])}
    />
  );
}
