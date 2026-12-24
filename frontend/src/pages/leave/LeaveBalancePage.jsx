import ListPageLayout from '../../components/common/ListPageLayout';
import AvatarCell from '../../components/common/AvatarCell';
import Badge from '../../components/common/Badge';
import { useHcm } from '../../context/HcmContext';

export default function LeaveBalancePage() {
  const { state, emp } = useHcm();

  return (
    <ListPageLayout
      group="LEAVE MANAGEMENT"
      title="Saldo Cuti"
      sub="Kuota, pemakaian, dan sisa cuti tahunan karyawan."
      stats={[
        { label: 'Total Kuota', value: state.balances.reduce((s, b) => s + Number(b.quota || 0), 0), sub: 'hari' },
        { label: 'Terpakai', value: state.balances.reduce((s, b) => s + Number(b.used || 0), 0), sub: 'hari' },
        { label: 'Menunggu', value: state.balances.reduce((s, b) => s + Number(b.pending || 0), 0), sub: 'hari' },
      ]}
      cols={['Karyawan', 'Kuota', 'Terpakai', 'Menunggu', 'Sisa', 'Status']}
      rows={state.balances.map((b) => {
        const remain = Math.max(0, Number(b.quota || 0) - Number(b.used || 0) - Number(b.pending || 0));
        return [
          <AvatarCell employee={emp(b.emp)} key="e" />,
          `${b.quota} hari`,
          `${b.used} hari`,
          `${b.pending} hari`,
          <b key="r">{remain} hari</b>,
          <Badge key="s" color={remain > 3 ? 'green' : 'orange'}>{remain > 3 ? 'Aman' : 'Menipis'}</Badge>,
        ];
      })}
      note="Perhitungan saldo cuti: kuota − terpakai − menunggu."
    />
  );
}
