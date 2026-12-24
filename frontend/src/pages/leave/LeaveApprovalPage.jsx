import ListPageLayout from '../../components/common/ListPageLayout';
import AvatarCell from '../../components/common/AvatarCell';
import { decideLeave } from '../../api/leave';
import { useHcm } from '../../context/HcmContext';
import { useToast } from '../../context/ToastContext';
import { fmtDate } from '../../utils/dates';

export default function LeaveApprovalPage() {
  const { state, emp, syncLeaves } = useHcm();
  const { showToast } = useToast();

  const pending = state.leaves.filter((l) => l.status === 'Menunggu');

  const handleDecision = async (l, status) => {
    if (!l.pk) return showToast('Data belum tersinkron.');
    try {
      await decideLeave(l.pk, status);
      await syncLeaves();
      showToast(`Pengajuan ${status.toLowerCase()}.`);
    } catch (err) {
      showToast(err.message);
    }
  };

  return (
    <ListPageLayout
      group="LEAVE MANAGEMENT"
      title="Persetujuan Cuti"
      sub="Antrean pengajuan cuti yang menunggu persetujuan atasan/HRD."
      stats={[
        { label: 'Menunggu', value: pending.length, sub: 'pengajuan' },
        { label: 'Total Hari', value: pending.reduce((s, l) => s + Number(l.days || 0), 0), sub: 'hari' },
      ]}
      cols={['No. Pengajuan', 'Karyawan', 'Jenis', 'Periode', 'Hari', 'Alasan', 'Aksi']}
      rows={pending.map((l) => [
        <b key="n">{l.no}</b>,
        <AvatarCell employee={emp(l.emp)} key="e" />,
        l.type,
        `${fmtDate(l.start)} – ${fmtDate(l.end)}`,
        l.days,
        l.reason,
        <div key="a" className="row-actions">
          <button type="button" className="btn mini primary" onClick={() => handleDecision(l, 'Disetujui')}>Setujui</button>
          <button type="button" className="btn mini" onClick={() => handleDecision(l, 'Ditolak')}>Tolak</button>
        </div>,
      ])}
    />
  );
}
