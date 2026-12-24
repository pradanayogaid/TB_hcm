import ListPageLayout from '../../components/common/ListPageLayout';
import Badge from '../../components/common/Badge';
import PeriodPicker from '../../components/common/PeriodPicker';
import Icon from '../../components/common/Icon';
import PayslipContent, { PayslipPrintFooter } from '../../components/modals/PayslipModal';
import { getPayrollItem } from '../../api/payroll';
import { useHcm } from '../../context/HcmContext';
import { useModal } from '../../context/ModalContext';
import { useToast } from '../../context/ToastContext';
import { moneyValue } from '../../utils/format';

export default function PayslipsPage() {
  const { payPeriod, payrollItemsByPeriod, isPrivilegedPayroll, myPayslips } = useHcm();
  const { openModal } = useModal();
  const { showToast } = useToast();

  const items = isPrivilegedPayroll
    ? payrollItemsByPeriod[payPeriod] || []
    : myPayslips;

  const openSlip = async (itemId) => {
    try {
      const slip = await getPayrollItem(itemId);
      if (!slip || !slip.id) throw new Error('Data slip tidak ditemukan.');
      if (!isPrivilegedPayroll && slip.payment_status !== 'Dibayar') {
        throw new Error('Slip belum dibayar atau tidak tersedia.');
      }
      openModal({
        title: `Slip Gaji — ${slip.employee?.name || ''}`,
        body: <PayslipContent slip={slip} />,
        footer: <PayslipPrintFooter />,
      });
    } catch (err) {
      showToast(err.message || 'Gagal memuat slip gaji.');
    }
  };

  return (
    <ListPageLayout
      group="PAYROLL MANAGEMENT"
      title="Slip Gaji"
      sub="Slip gaji berdasarkan data payroll server."
      panelTitle="Daftar Slip Gaji"
      panelSub="Pilih periode di kanan atas, lalu cari nama atau NIK karyawan."
      actions={
        <label className="toolbar-right">
          <Icon name="calendar" />
          <PeriodPicker id="payslipPeriod" />
        </label>
      }
      cols={['Karyawan', 'Periode', 'Bruto', 'Potongan', 'Netto', 'Status Pembayaran', 'Aksi']}
      rows={items.map((item) => {
        const e = item.employee || {};
        return [
          <span key="e"><b>{e.name || '—'}</b> <span className="muted">{e.code || ''}</span></span>,
          item.period?.name || payPeriod,
          moneyValue(item.gross),
          moneyValue(item.deduction),
          <b key="n">{moneyValue(item.net)}</b>,
          <Badge key="s">{item.payment_status || 'Belum Dibayar'}</Badge>,
          <button key="a" type="button" className="link" onClick={() => openSlip(item.id)}>Lihat Slip</button>,
        ];
      })}
    />
  );
}
