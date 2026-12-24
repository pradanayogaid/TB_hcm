import ListPageLayout from '../../components/common/ListPageLayout';
import AvatarCell from '../../components/common/AvatarCell';
import { decideTimesheet } from '../../api/timesheet';
import { useHcm } from '../../context/HcmContext';
import { useToast } from '../../context/ToastContext';
import { fmtDate, periodFromDate } from '../../utils/dates';

export default function TimesheetApprovalPage() {
  const { state, emp, syncTimesheets } = useHcm();
  const { showToast } = useToast();

  const pending = state.timesheets.filter((t) => t.status === 'Menunggu');

  const handleDecision = async (t, status) => {
    if (state.batches?.[periodFromDate(t.date)]) return showToast('Periode payroll terkunci.');
    if (!t.pk) return showToast('Data belum tersinkron. Muat ulang halaman.');
    try {
      await decideTimesheet(t.pk, status);
      await syncTimesheets();
      showToast(`Timesheet ${status.toLowerCase()}.`);
    } catch (err) {
      showToast(err.message);
    }
  };

  return (
    <ListPageLayout
      group="TIMESHEET & OVERTIME"
      title="Persetujuan Timesheet"
      sub="Timesheet yang menunggu persetujuan atasan proyek."
      stats={[
        { label: 'Menunggu', value: pending.length, sub: 'timesheet' },
        { label: 'Total Jam', value: pending.reduce((s, t) => s + Number(t.hours || 0), 0), sub: 'jam' },
      ]}
      cols={['No. Timesheet', 'Karyawan', 'Tanggal', 'Proyek', 'Aktivitas', 'Jam', 'Aksi']}
      rows={pending.map((t) => [
        <b key="i">{t.id}</b>,
        <AvatarCell employee={emp(t.emp)} key="e" />,
        fmtDate(t.date),
        t.project,
        t.activity,
        `${t.hours} jam`,
        <div key="a" className="row-actions">
          <button type="button" className="btn mini primary" onClick={() => handleDecision(t, 'Disetujui')}>Setujui</button>
          <button type="button" className="btn mini" onClick={() => handleDecision(t, 'Ditolak')}>Tolak</button>
        </div>,
      ])}
    />
  );
}
