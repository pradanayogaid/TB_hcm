import ListPageLayout from '../../components/common/ListPageLayout';
import AvatarCell from '../../components/common/AvatarCell';
import Badge from '../../components/common/Badge';
import { decideOvertime } from '../../api/timesheet';
import { useHcm } from '../../context/HcmContext';
import { useToast } from '../../context/ToastContext';
import { fmtDate, periodFromDate } from '../../utils/dates';

export default function OvertimeApprovalPage() {
  const { state, emp, syncTimesheets } = useHcm();
  const { showToast } = useToast();

  const pending = state.overtimes.filter((o) => o.status === 'Menunggu');

  const handleDecision = async (o, status) => {
    if (state.batches?.[periodFromDate(o.date)]) return showToast('Periode payroll terkunci.');
    if (!o.pk) return showToast('Data belum tersinkron. Muat ulang halaman.');
    try {
      await decideOvertime(o.pk, status);
      await syncTimesheets();
      showToast(`Lembur ${status.toLowerCase()}.`);
    } catch (err) {
      showToast(err.message);
    }
  };

  return (
    <ListPageLayout
      group="TIMESHEET & OVERTIME"
      title="Persetujuan Lembur"
      sub="Pengajuan lembur yang menunggu persetujuan."
      cols={['No. Lembur', 'Karyawan', 'Tanggal', 'Jam', 'Alasan', 'Status', 'Aksi']}
      rows={pending.map((o) => [
        <b key="n">{o.no}</b>,
        <AvatarCell employee={emp(o.emp)} key="e" />,
        fmtDate(o.date),
        `${o.hours} jam`,
        o.reason,
        <Badge key="s">{o.status}</Badge>,
        <div key="a" className="row-actions">
          <button type="button" className="btn mini primary" onClick={() => handleDecision(o, 'Disetujui')}>Setujui</button>
          <button type="button" className="btn mini" onClick={() => handleDecision(o, 'Ditolak')}>Tolak</button>
        </div>,
      ])}
    />
  );
}
