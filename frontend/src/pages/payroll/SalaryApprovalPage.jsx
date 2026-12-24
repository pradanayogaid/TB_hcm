import { useNavigate } from 'react-router-dom';
import ListPageLayout from '../../components/common/ListPageLayout';
import AvatarCell from '../../components/common/AvatarCell';
import PeriodPicker from '../../components/common/PeriodPicker';
import { decideSalaryAdjustment } from '../../api/payroll';
import { useHcm } from '../../context/HcmContext';
import { useToast } from '../../context/ToastContext';
import { FMT } from '../../utils/format';
import { pageToPath } from '../../utils/navigation';

export default function SalaryApprovalPage() {
  const { state, emp, payPeriod, syncPayroll } = useHcm();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const pending = state.adjustments.filter((a) => a.status === 'Menunggu');

  const handleDecision = async (a, status) => {
    if (!a.pk) return showToast('Penyesuaian belum tersinkron.');
    if (state.batches?.[a.period || payPeriod]) return showToast('Periode payroll sudah memiliki snapshot.');
    try {
      await decideSalaryAdjustment(a.pk, status);
      await syncPayroll();
      showToast(`Penyesuaian gaji ${status.toLowerCase()}.`);
    } catch (err) {
      showToast(err.message);
    }
  };

  return (
    <ListPageLayout
      group="PAYROLL MANAGEMENT"
      title="Persetujuan Gaji"
      sub="Penyesuaian gaji yang menunggu persetujuan."
      actions={
        <>
          <PeriodPicker />
          <button
            type="button"
            className="btn primary"
            onClick={() => navigate(pageToPath('payroll-batch-approval'))}
          >
            Approval Payroll Batch
          </button>
        </>
      }
      stats={[
        { label: 'Menunggu', value: pending.length, sub: 'penyesuaian' },
        { label: 'Total Nominal', value: FMT(pending.reduce((s, a) => s + Number(a.amount || 0), 0)), sub: 'nilai' },
      ]}
      cols={['No. Penyesuaian', 'Karyawan', 'Komponen', 'Nominal', 'Alasan', 'Aksi']}
      rows={pending.map((a) => [
        <b key="i">{a.id}</b>,
        <AvatarCell employee={emp(a.emp)} key="e" />,
        a.component,
        FMT(a.amount),
        a.reason,
        <div key="a" className="row-actions">
          <button type="button" className="btn mini primary" onClick={() => handleDecision(a, 'Disetujui')}>Setujui</button>
          <button type="button" className="btn mini" onClick={() => handleDecision(a, 'Ditolak')}>Tolak</button>
        </div>,
      ])}
    />
  );
}
