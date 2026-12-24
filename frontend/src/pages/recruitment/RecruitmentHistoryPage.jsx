import ListPageLayout from '../../components/common/ListPageLayout';
import Badge from '../../components/common/Badge';
import { useHcm } from '../../context/HcmContext';
import { fmtDate } from '../../utils/dates';

export default function RecruitmentHistoryPage() {
  const { state } = useHcm();

  return (
    <ListPageLayout
      group="RECRUITMENT"
      title="Riwayat Rekrutmen"
      sub="Kandidat yang diterima, ditolak, dan sumber lamaran."
      cols={['Kandidat', 'Posisi', 'Kode Lowongan', 'Tanggal Gabung', 'Sumber', 'Status']}
      rows={state.recruitHistory.map((r) => [
        <b key="c">{r.candidate}</b>,
        r.position,
        r.vacancy,
        r.join === '-' ? '—' : fmtDate(r.join),
        r.source,
        <Badge key="s">{r.status}</Badge>,
      ])}
    />
  );
}
