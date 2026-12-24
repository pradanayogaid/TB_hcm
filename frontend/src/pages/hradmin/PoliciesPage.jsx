import ListPageLayout from '../../components/common/ListPageLayout';
import Badge from '../../components/common/Badge';
import { useHcm } from '../../context/HcmContext';
import { fmtDate } from '../../utils/dates';

export default function PoliciesPage() {
  const { state } = useHcm();

  return (
    <ListPageLayout
      group="HR ADMINISTRATION"
      title="Kebijakan Perusahaan"
      sub="Dokumen kebijakan HRD dan status peninjauan."
      stats={[
        { label: 'Aktif', value: state.policies.filter((p) => p.status === 'Aktif').length, sub: 'kebijakan' },
        { label: 'Review', value: state.policies.filter((p) => p.status === 'Review').length, sub: 'kebijakan' },
      ]}
      cols={['Nama Kebijakan', 'Kategori', 'Pemilik', 'Diperbarui', 'Status']}
      rows={state.policies.map((p) => [
        <b key="n">{p.name || p.title}</b>,
        <Badge key="c" color="gray">{p.category}</Badge>,
        p.owner || 'People & Culture',
        fmtDate(p.updated || p.updated_at),
        <Badge key="s">{p.status}</Badge>,
      ])}
    />
  );
}
