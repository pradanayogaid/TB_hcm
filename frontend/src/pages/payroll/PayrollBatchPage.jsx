import { useNavigate } from 'react-router-dom';
import ListPageLayout from '../../components/common/ListPageLayout';
import Badge from '../../components/common/Badge';
import PeriodPicker from '../../components/common/PeriodPicker';
import { calculatePayrollPeriod, createPayrollBatch, decidePayrollBatch, postPayrollBatchMock } from '../../api/payroll';
import { useHcm } from '../../context/HcmContext';
import { useToast } from '../../context/ToastContext';
import { pageToPath } from '../../utils/navigation';

export default function PayrollBatchPage() {
  const { state, payPeriod, periodsByName, syncPayroll } = useHcm();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const b = state.batches[payPeriod];

  const handleCreateSnapshot = async () => {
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

  const handleApprove = async () => {
    if (!b?.pk || !b.canDecide) return showToast('Batch ini belum menunggu persetujuan Anda.');
    if (!window.confirm(`Setujui payroll periode ${payPeriod}?`)) return;
    try {
      await decidePayrollBatch(b.pk, true);
      await syncPayroll();
      showToast('Persetujuan payroll berhasil dicatat.');
    } catch (err) {
      showToast(err.message);
    }
  };

  const handlePostMock = async () => {
    if (!b?.pk) return showToast('Batch tidak ditemukan.');
    try {
      await postPayrollBatchMock(b.pk);
      await syncPayroll();
      showToast('Posting Accounting (MOCK) berhasil dicatat.');
    } catch (err) {
      showToast(err.message);
    }
  };

  const actionButton = !b ? (
    <button type="button" className="btn primary" onClick={handleCreateSnapshot}>Buat Snapshot</button>
  ) : b.status === 'Direview' ? (
    <button type="button" className="btn primary" onClick={handleApprove}>Setujui Payroll</button>
  ) : b.journal === 'Belum dikirim' ? (
    <button type="button" className="btn primary" onClick={handlePostMock}>Simulasi Posting Accounting</button>
  ) : (
    <button type="button" className="btn primary" onClick={() => navigate(pageToPath('salary-payments'))}>
      Konfirmasi Pembayaran
    </button>
  );

  return (
    <ListPageLayout
      group="PAYROLL MANAGEMENT"
      title="Approval & Integrasi Payroll"
      sub="Review → Approval → Posting Accounting (MOCK) → Pembayaran manual."
      actions={
        <>
          <PeriodPicker />
          {actionButton}
        </>
      }
      cols={['Periode', 'Status review', 'Posting Accounting', 'Pembayaran']}
      rows={[
        [
          payPeriod,
          <Badge key="s">{b?.status || 'Draft'}</Badge>,
          b?.journal || 'Belum dikirim',
          b ? `${Object.keys(b.paid || {}).length}/${Object.keys(b.rows || {}).length} dibayar` : '0',
        ],
      ]}
    />
  );
}
