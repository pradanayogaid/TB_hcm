import ListPageLayout from '../../components/common/ListPageLayout';
import PeriodPicker from '../../components/common/PeriodPicker';
import { useHcm } from '../../context/HcmContext';
import { FMT, NUM } from '../../utils/format';
import { getAllocRows } from '../../utils/payrollCalc';

export default function ReportLaborPage() {
  const { state, project, payPeriod } = useHcm();
  const rows = getAllocRows(state, payPeriod);
  const map = {};
  rows.forEach((r) => {
    const z = map[r.project] || (map[r.project] = { hours: 0, amount: 0 });
    z.hours += r.hours;
    z.amount += r.amount;
  });

  return (
    <ListPageLayout
      group="REPORTS & ANALYTICS"
      title="Biaya Tenaga Kerja Proyek"
      sub={`Distribusi gross salary + iuran perusahaan. Periode ${payPeriod}`}
      actions={<PeriodPicker />}
      stats={[
        { label: 'Total biaya', value: FMT(rows.reduce((a, r) => a + r.amount, 0)), sub: 'gross + employer contribution' },
        { label: 'Basis demo', value: '160 jam', sub: 'per karyawan, selisih ke overhead' },
        { label: 'Status', value: state.batches[payPeriod] ? 'Snapshot' : 'Pratinjau', sub: 'Mock / bukan jurnal' },
      ]}
      cols={['Proyek / Cost center', 'Jam basis', 'Biaya dialokasikan']}
      rows={Object.entries(map).map(([p, r]) => [
        <div key="p"><b>{p}</b><br /><small className="muted">{project(p).name}</small></div>,
        NUM(r.hours),
        FMT(r.amount),
      ])}
    />
  );
}
