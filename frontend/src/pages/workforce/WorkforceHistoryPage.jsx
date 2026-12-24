import ListPageLayout from '../../components/common/ListPageLayout';
import AvatarCell from '../../components/common/AvatarCell';
import Badge from '../../components/common/Badge';
import { useHcm } from '../../context/HcmContext';
import { TODAY, fmtDate } from '../../utils/dates';

export default function WorkforceHistoryPage() {
  const { state, emp, project } = useHcm();
  const historyRows = state.assignments.filter((a) => a.status === 'Selesai' || a.end < TODAY);

  return (
    <ListPageLayout
      group="PROJECT WORKFORCE"
      title="Riwayat Penugasan"
      sub="Daftar penugasan personel yang telah selesai."
      cols={['ID', 'Personel', 'Proyek', 'Lokasi', 'Mulai', 'Selesai', 'Peran', 'Status']}
      rows={historyRows.map((a) => [
        a.id,
        <AvatarCell employee={emp(a.emp)} key="e" />,
        <div key="p"><b>{a.project}</b><br /><small className="muted">{project(a.project).name}</small></div>,
        project(a.project).site,
        fmtDate(a.start),
        fmtDate(a.end),
        a.role,
        <Badge key="s">{a.status}</Badge>,
      ])}
    />
  );
}
