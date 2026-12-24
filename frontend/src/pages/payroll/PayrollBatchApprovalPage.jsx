import ListPageLayout from '../../components/common/ListPageLayout';
import Badge from '../../components/common/Badge';
import PeriodPicker from '../../components/common/PeriodPicker';
import { decidePayrollBatch } from '../../api/payroll';
import { useHcm } from '../../context/HcmContext';
import { useToast } from '../../context/ToastContext';
import { FMT } from '../../utils/format';

export default function PayrollBatchApprovalPage() {
  const { state, syncPayroll } = useHcm();
  const { showToast } = useToast();

  const batches = Object.entries(state.batches || {})
    .filter(([, b]) => b && b.pk)
    .map(([period, b]) => ({ period, b }));

  const handleApprove = async (period, b) => {
    const total = Object.values(b.rows || {}).reduce((s, r) => s + Number(r.net || 0), 0);
    if (!window.confirm(`Setujui Payroll Batch periode ${period} (${FMT(total)} netto)?`)) return;
    try {
      await decidePayrollBatch(b.pk, true);
      await syncPayroll();
      showToast('Persetujuan payroll berhasil dicatat.');
    } catch (err) {
      showToast(err.message);
    }
  };

  return (
    <ListPageLayout
      group="PAYROLL MANAGEMENT"
      title="Approval Payroll Batch"
      panelTitle="Approval Payroll Batch"
      panelSub="Persetujuan berurutan HRD → Finance → Manajemen. Status dan progres ditampilkan dari server."
      extraToolbar={<PeriodPicker />}
      cols={['Periode', 'Status Batch', 'Tahap Menunggu', 'Progres Persetujuan', 'Aksi']}
      rows={batches.map(({ period, b }) => [
        period,
        <Badge key="s">{b.status}</Badge>,
        b.pendingApproval || '—',
        <span key="p" style={{ display: 'inline-flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
          {(b.approvalProgress || []).length > 0
            ? b.approvalProgress.map((s, idx) => (
                <span key={idx}>
                  {s.label}: <Badge>{s.status}</Badge>
                </span>
              ))
            : 'Belum ada data tahapan'}
        </span>,
        b.canDecide && b.status === 'Direview' ? (
          <button key="a" type="button" className="btn primary" onClick={() => handleApprove(period, b)}>
            Setujui
          </button>
        ) : (
          '—'
        ),
      ])}
    />
  );
}
