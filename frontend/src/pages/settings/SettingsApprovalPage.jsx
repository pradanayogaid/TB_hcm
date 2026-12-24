import ListPageLayout from '../../components/common/ListPageLayout';
import Badge from '../../components/common/Badge';
import { useHcm } from '../../context/HcmContext';

export default function SettingsApprovalPage() {
  const { state } = useHcm();

  return (
    <ListPageLayout
      group="SETTINGS & INTEGRATION"
      title="Alur Persetujuan"
      sub="Konfigurasi tingkat persetujuan untuk setiap jenis pengajuan."
      cols={['Jenis Pengajuan', 'Penyetuju 1', 'Penyetuju 2', 'Penyetuju 3', 'Status']}
      rows={state.approvals.map((a) => [
        <b key="t">{a.type}</b>,
        a.l1,
        a.l2,
        a.l3,
        <Badge key="s">{a.status}</Badge>,
      ])}
    />
  );
}
