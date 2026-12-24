import ListPageLayout from '../../components/common/ListPageLayout';
import AvatarCell from '../../components/common/AvatarCell';
import PeriodPicker from '../../components/common/PeriodPicker';
import { useHcm } from '../../context/HcmContext';
import { FMT, NUM } from '../../utils/format';
import { getAllocRows } from '../../utils/payrollCalc';

export default function LaborAllocationPage() {
  const { state, emp, project, payPeriod } = useHcm();
  const rows = getAllocRows(state, payPeriod);

  return (
    <ListPageLayout
      group="PAYROLL MANAGEMENT"
      title="Alokasi Biaya Tenaga Kerja"
      sub={`Distribusi gross salary + iuran perusahaan; bukan beban tambahan. Periode ${payPeriod}`}
      actions={<PeriodPicker />}
      stats={[
        { label: 'Total biaya', value: FMT(rows.reduce((a, r) => a + r.amount, 0)), sub: 'gross + employer contribution' },
        { label: 'Basis demo', value: '160 jam', sub: 'per karyawan, selisih ke overhead' },
        { label: 'Status', value: state.batches[payPeriod] ? 'Snapshot' : 'Pratinjau', sub: 'Mock / bukan jurnal' },
      ]}
      cols={['Karyawan', 'Proyek / Cost center', 'Jam basis', 'Biaya dialokasikan']}
      rows={rows.map((r) => [
        <AvatarCell employee={emp(r.emp)} key="e" />,
        <div key="p"><b>{r.project}</b><br /><small className="muted">{project(r.project).name}</small></div>,
        NUM(r.hours),
        FMT(r.amount),
      ])}
      note="Basis alokasi 160 jam ilustratif. Jam tanpa timesheet proyek masuk overhead."
    />
  );
}
