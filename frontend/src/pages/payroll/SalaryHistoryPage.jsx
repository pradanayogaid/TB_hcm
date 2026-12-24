import ListPageLayout from '../../components/common/ListPageLayout';
import AvatarCell from '../../components/common/AvatarCell';
import Badge from '../../components/common/Badge';
import { useHcm } from '../../context/HcmContext';
import { FMT } from '../../utils/format';
import { payrollFor } from '../../utils/payrollCalc';

export default function SalaryHistoryPage() {
  const { state } = useHcm();
  const targetPeriods = state.periods.slice(0, 3).map((p) => p.period);
  const rows = [];

  state.employees.forEach((e) => {
    targetPeriods.forEach((p) => {
      const d = payrollFor(state, e, p);
      rows.push([
        <AvatarCell employee={e} key="e" />,
        p,
        FMT(d.gross),
        FMT(d.deduction),
        <b key="n">{FMT(d.net)}</b>,
        <Badge key="s">{d.status}</Badge>,
      ]);
    });
  });

  return (
    <ListPageLayout
      group="PAYROLL MANAGEMENT"
      title="Riwayat Gaji"
      sub="Riwayat pembayaran gaji karyawan per periode."
      stats={[
        { label: 'Periode Tersedia', value: targetPeriods.length, sub: 'bulan' },
        { label: 'Total Baris', value: rows.length, sub: 'catatan' },
      ]}
      cols={['Karyawan', 'Periode', 'Bruto', 'Potongan', 'Netto', 'Status']}
      rows={rows}
    />
  );
}
