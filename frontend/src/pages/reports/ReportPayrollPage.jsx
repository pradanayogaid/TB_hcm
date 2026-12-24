import ListPageLayout from '../../components/common/ListPageLayout';
import AvatarCell from '../../components/common/AvatarCell';
import Badge from '../../components/common/Badge';
import PeriodPicker from '../../components/common/PeriodPicker';
import { useHcm } from '../../context/HcmContext';
import { FMT } from '../../utils/format';
import { payrollFor, payrollTotals } from '../../utils/payrollCalc';

export default function ReportPayrollPage() {
  const { state, payPeriod } = useHcm();
  const pt = payrollTotals(state, payPeriod);

  return (
    <ListPageLayout
      group="REPORTS & ANALYTICS"
      title="Laporan Gaji"
      sub={`Rekapitulasi payroll per karyawan untuk periode ${payPeriod}.`}
      actions={<PeriodPicker />}
      stats={[
        { label: 'Total Bruto', value: FMT(pt.gross), sub: 'periode terpilih' },
        { label: 'Total Potongan', value: FMT(pt.deduction), sub: 'periode terpilih' },
        { label: 'Total Netto', value: FMT(pt.net), sub: `${pt.count} karyawan` },
      ]}
      cols={['Karyawan', 'Departemen', 'Bruto', 'Potongan', 'Netto', 'Status']}
      rows={state.employees.map((e) => {
        const p = payrollFor(state, e, payPeriod);
        return [
          <AvatarCell employee={e} key="e" />,
          e.dept,
          FMT(p.gross),
          FMT(p.deduction),
          <b key="n">{FMT(p.net)}</b>,
          <Badge key="s">{p.status}</Badge>,
        ];
      })}
    />
  );
}
