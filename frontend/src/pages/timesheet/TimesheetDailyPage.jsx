import { useState } from 'react';
import ListPageLayout from '../../components/common/ListPageLayout';
import AvatarCell from '../../components/common/AvatarCell';
import Badge from '../../components/common/Badge';
import InfoField from '../../components/common/InfoField';
import Icon from '../../components/common/Icon';
import { createTimesheet } from '../../api/timesheet';
import { useHcm } from '../../context/HcmContext';
import { useModal } from '../../context/ModalContext';
import { useToast } from '../../context/ToastContext';
import { NUM } from '../../utils/format';
import { TODAY, fmtDate, periodFromDate } from '../../utils/dates';

export function TimesheetCreateForm({ state, defaultEmp, onDone }) {
  const { showToast } = useToast();
  const [empCode, setEmpCode] = useState(defaultEmp || state.employees[0]?.id || 'EMP-001');
  const [date, setDate] = useState(TODAY);
  const [project, setProject] = useState(state.projects[0]?.id || 'PRJ-2026-001');
  const [hours, setHours] = useState(8);
  const [activity, setActivity] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!state.projects.some((p) => p.id === project && p.status === 'Aktif')) {
      return showToast('Proyek tidak aktif.');
    }
    if (
      project !== 'INT-2026' &&
      !state.assignments.some((a) => a.emp === empCode && a.project === project && a.start <= date && a.end >= date && a.status === 'Aktif')
    ) {
      return showToast('Personel belum ditugaskan pada proyek ini.');
    }
    const existingHours = state.timesheets
      .filter((t) => t.emp === empCode && t.date === date && t.status !== 'Ditolak')
      .reduce((a, t) => a + Number(t.hours || 0), 0);
    if (existingHours + Number(hours) > 8) {
      return showToast('Total jam normal melebihi 8 jam; gunakan pengajuan lembur terpisah.');
    }
    if (state.batches?.[periodFromDate(date)]) {
      return showToast('Periode payroll sudah memiliki snapshot.');
    }

    setSaving(true);
    try {
      const res = await createTimesheet({ emp: empCode, work_date: date, project, activity, hours: Number(hours) });
      showToast(`Timesheet ${res?.number || ''} tersimpan.`);
      onDone();
    } catch (err) {
      showToast(err.message || 'Timesheet gagal disimpan.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="formgrid">
        <label className="field">
          Karyawan
          <select className="select" value={empCode} onChange={(e) => setEmpCode(e.target.value)}>
            {state.employees.map((e) => <option key={e.id} value={e.id}>{e.name} — {e.position}</option>)}
          </select>
        </label>
        <label className="field">Tanggal<input className="input" type="date" required value={date} onChange={(e) => setDate(e.target.value)} /></label>
        <label className="field">
          Proyek / Aktivitas
          <select className="select" value={project} onChange={(e) => setProject(e.target.value)}>
            {state.projects.map((p) => <option key={p.id} value={p.id}>{p.id}</option>)}
          </select>
        </label>
        <label className="field">Jam Kerja<input className="input" type="number" min="0.5" max="8" step="0.5" required value={hours} onChange={(e) => setHours(e.target.value)} /></label>
        <label className="field full">Aktivitas<textarea className="textarea" required value={activity} onChange={(e) => setActivity(e.target.value)} /></label>
      </div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 14 }}>
        <button type="submit" className="btn primary" disabled={saving}>Simpan Timesheet</button>
      </div>
    </form>
  );
}

export default function TimesheetDailyPage() {
  const { state, emp, syncTimesheets } = useHcm();
  const { openModal, closeModal } = useModal();

  const openDetail = (t) => {
    openModal({
      title: `Timesheet — ${t.id}`,
      body: (
        <div className="formgrid">
          <InfoField label="Karyawan" value={emp(t.emp).name} />
          <InfoField label="Tanggal" value={fmtDate(t.date)} />
          <InfoField label="Proyek" value={t.project} />
          <InfoField label="Jam" value={`${t.hours} jam`} />
          <InfoField label="Status" value={<Badge>{t.status}</Badge>} />
          <InfoField label="Aktivitas" value={t.activity} />
        </div>
      ),
    });
  };

  return (
    <ListPageLayout
      group="TIMESHEET & OVERTIME"
      title="Timesheet Harian"
      sub="Catatan aktivitas dan jam kerja per proyek."
      actions={
        <button
          type="button"
          className="btn primary"
          onClick={() =>
            openModal({
              title: 'Isi Timesheet',
              body: (
                <TimesheetCreateForm
                  state={state}
                  onDone={async () => {
                    closeModal();
                    await syncTimesheets();
                  }}
                />
              ),
            })
          }
        >
          <Icon name="plus" /> Isi Timesheet
        </button>
      }
      stats={[
        { label: 'Total Jam', value: NUM(state.timesheets.reduce((s, t) => s + Number(t.hours || 0), 0)), sub: 'jam tercatat' },
        { label: 'Menunggu', value: state.timesheets.filter((t) => t.status === 'Menunggu').length, sub: 'timesheet' },
      ]}
      cols={['No. Timesheet', 'Tanggal', 'Karyawan', 'Proyek', 'Aktivitas', 'Jam', 'Status', 'Aksi']}
      rows={state.timesheets.map((t) => [
        <b key="i">{t.id}</b>,
        fmtDate(t.date),
        <AvatarCell employee={emp(t.emp)} key="e" />,
        t.project,
        t.activity,
        `${t.hours} jam`,
        <Badge key="s">{t.status}</Badge>,
        <button key="d" type="button" className="link" onClick={() => openDetail(t)}>Detail</button>,
      ])}
    />
  );
}
