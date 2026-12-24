import ListPageLayout from '../../components/common/ListPageLayout';
import AvatarCell from '../../components/common/AvatarCell';
import Badge from '../../components/common/Badge';
import PeriodPicker from '../../components/common/PeriodPicker';
import { useHcm } from '../../context/HcmContext';
import { NUM } from '../../utils/format';
import { approvedHours, availability } from '../../utils/payrollCalc';

export default function ReportUtilizationPage() {
  const { state, payPeriod } = useHcm();

  return (
    <ListPageLayout
      group="REPORTS & ANALYTICS"
      title="Ketersediaan & Utilisasi"
      sub="Jam proyek approved dibanding basis 160 jam ilustratif. Bukan penilaian kinerja."
      actions={<PeriodPicker />}
      cols={['Karyawan', 'Status penugasan', 'Jam proyek / produksi', 'Utilisasi']}
      rows={state.employees.map((e) => {
        const h = approvedHours(state, e.id, payPeriod)
          .filter((t) => t.project !== 'INT-2026')
          .reduce((a, t) => a + Number(t.hours || 0), 0);
        return [
          <AvatarCell employee={e} key="e" />,
          <Badge key="st">{availability(state, e)}</Badge>,
          NUM(h),
          `${((100 * h) / 160).toFixed(1)}%`,
        ];
      })}
    />
  );
}
