import ListPageLayout from '../../components/common/ListPageLayout';
import Badge from '../../components/common/Badge';
import { useHcm } from '../../context/HcmContext';

export default function LeaveTypesPage() {
  const { state } = useHcm();

  return (
    <ListPageLayout
      group="LEAVE MANAGEMENT"
      title="Jenis Cuti"
      sub="Kategori cuti, durasi, sifat berbayar, dan dokumen wajib."
      stats={[
        { label: 'Jenis Aktif', value: state.leaveTypes.filter((t) => t.status === 'Aktif').length, sub: 'kategori' },
      ]}
      cols={['Jenis Cuti', 'Durasi', 'Berbayar', 'Dokumen', 'Status']}
      rows={state.leaveTypes.map((t) => [
        <b key="n">{t.name}</b>,
        t.duration,
        <Badge key="p" color="green">{t.paid}</Badge>,
        t.doc,
        <Badge key="s">{t.status}</Badge>,
      ])}
    />
  );
}
