import ListPageLayout from '../../components/common/ListPageLayout';
import PeriodPicker from '../../components/common/PeriodPicker';
import { useHcm } from '../../context/HcmContext';
import { NUM } from '../../utils/format';
import { periodFromDate } from '../../utils/dates';

export default function ReportManhourPage() {
  const { state, payPeriod } = useHcm();

  return (
    <ListPageLayout
      group="REPORTS & ANALYTICS"
      title="Laporan Man-hour"
      sub="Jam kerja normal approved per proyek, terpisah dari lembur."
      actions={<PeriodPicker />}
      cols={['Proyek', 'Personel', 'Jam approved']}
      rows={state.projects.map((p) => {
        const list = state.timesheets.filter(
          (t) => t.project === p.id && t.status === 'Disetujui' && periodFromDate(t.date) === payPeriod
        );
        return [
          <div key="p"><b>{p.id}</b><br /><small className="muted">{p.name}</small></div>,
          new Set(list.map((t) => t.emp)).size,
          NUM(list.reduce((a, r) => a + Number(r.hours || 0), 0)),
        ];
      })}
    />
  );
}
