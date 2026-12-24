import ListPageLayout from '../../components/common/ListPageLayout';
import Badge from '../../components/common/Badge';
import { useHcm } from '../../context/HcmContext';
import { NUM } from '../../utils/format';

export default function ReportRecruitmentPage() {
  const { state } = useHcm();

  return (
    <ListPageLayout
      group="REPORTS & ANALYTICS"
      title="Laporan Rekrutmen"
      sub="Rekap lowongan, pelamar, dan hasil seleksi."
      stats={[
        { label: 'Lowongan', value: state.vacancies.length, sub: 'total' },
        { label: 'Pelamar', value: state.applicants.length, sub: 'kandidat' },
        { label: 'Diterima', value: state.applicants.filter((a) => a.stage === 'Diterima').length, sub: 'kandidat' },
      ]}
      cols={['Kode', 'Lowongan', 'Pelamar', 'Interview', 'Diterima', 'Status']}
      rows={state.vacancies.map((v) => {
        const apps = state.applicants.filter((a) => a.vacancy === v.code);
        return [
          v.code,
          v.title,
          NUM(v.applicants),
          apps.filter((a) => a.stage === 'Interview').length,
          apps.filter((a) => a.stage === 'Diterima').length,
          <Badge key="s">{v.status}</Badge>,
        ];
      })}
    />
  );
}
