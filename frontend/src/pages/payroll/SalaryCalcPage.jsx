import { useNavigate } from 'react-router-dom';
import ListPageLayout from '../../components/common/ListPageLayout';
import AvatarCell from '../../components/common/AvatarCell';
import Badge from '../../components/common/Badge';
import PeriodPicker from '../../components/common/PeriodPicker';
import Icon from '../../components/common/Icon';
import PayslipContent, { PayslipPrintFooter } from '../../components/modals/PayslipModal';
import { calculatePayrollPeriod, createPayrollBatch, getPayrollItem } from '../../api/payroll';
import { useHcm } from '../../context/HcmContext';
import { useModal } from '../../context/ModalContext';
import { useToast } from '../../context/ToastContext';
import { FMT } from '../../utils/format';
import { pageToPath } from '../../utils/navigation';

export default function SalaryCalcPage() {
  const { state, payPeriod, payrollItemsByPeriod, periodsByName, syncPayroll } = useHcm();
  const { openModal } = useModal();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const items = payrollItemsByPeriod[payPeriod] || [];
  const totalGross = items.reduce((s, i) => s + Number(i.gross || 0), 0);
  const totalDeduction = items.reduce((s, i) => s + Number(i.deduction || 0), 0);
  const totalNet = items.reduce((s, i) => s + Number(i.net || 0), 0);

  const openSlip = async (itemId) => {
    try {
      const slip = await getPayrollItem(itemId);
      openModal({
        title: `Slip Gaji — ${slip.employee?.name || ''}`,
        body: <PayslipContent slip={slip} />,
        footer: <PayslipPrintFooter />,
      });
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleProcess = async () => {
    if (state.batches[payPeriod]) return navigate(pageToPath('payroll-batch-approval'));
    const p = periodsByName[payPeriod];
    if (!p) return showToast(`Periode ${payPeriod} belum tersedia di server.`);
    try {
      if (p.status === 'Draft') await calculatePayrollPeriod(p.id);
      await createPayrollBatch(p.id);
      await syncPayroll();
      showToast('Snapshot payroll berhasil dibuat.');
    } catch (err) {
      showToast(err.message);
    }
  };

  return (
    <ListPageLayout
      group="PAYROLL MANAGEMENT"
      title="Perhitungan Gaji"
      sub="Perhitungan gaji berdasarkan hasil payroll server."
      actions={
        <>
          <PeriodPicker />
          <button type="button" className="btn primary" onClick={handleProcess}>
            <Icon name="calculator" /> Proses Payroll
          </button>
        </>
      }
      stats={[
        { label: 'Total Bruto', value: FMT(totalGross), sub: 'data payroll server' },
        { label: 'Total Potongan', value: FMT(totalDeduction), sub: 'data payroll server' },
        { label: 'Total Netto', value: FMT(totalNet), sub: `${items.length} karyawan` },
      ]}
      cols={['Karyawan', 'Bruto', 'Potongan', 'Netto', 'Status', 'Aksi']}
      rows={items.map((item) => {
        const employee = item.employee || {};
        return [
          <AvatarCell
            key="e"
            employee={{
              id: employee.code || '—',
              name: employee.name || 'Tanpa Nama',
              position: employee.position?.title || '—',
            }}
          />,
          FMT(Number(item.gross || 0)),
          FMT(Number(item.deduction || 0)),
          <b key="n">{FMT(Number(item.net || 0))}</b>,
          <Badge key="s">{item.payment_status || 'Belum Dibayar'}</Badge>,
          <button key="a" type="button" className="link" onClick={() => openSlip(item.id)}>Detail</button>,
        ];
      })}
      note="Data bruto, potongan, dan netto diambil dari payroll server."
    />
  );
}
