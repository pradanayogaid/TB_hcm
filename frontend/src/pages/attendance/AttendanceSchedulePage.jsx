import { useEffect, useState } from 'react';
import ListPageLayout from '../../components/common/ListPageLayout';
import { assignShift, saveShift } from '../../api/attendance';
import { useHcm } from '../../context/HcmContext';
import { useModal } from '../../context/ModalContext';
import { useToast } from '../../context/ToastContext';

function ShiftForm({ existing, onDone }) {
  const { showToast } = useToast();
  const [name, setName] = useState(existing?.name || '');
  const [startTime, setStartTime] = useState(existing?.start_time?.slice(0, 5) || '08:00');
  const [endTime, setEndTime] = useState(existing?.end_time?.slice(0, 5) || '17:00');
  const [tolerance, setTolerance] = useState(existing?.tolerance ?? 15);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveShift({ name, start_time: startTime, end_time: endTime, tolerance: Number(tolerance) }, existing?.id);
      showToast('Shift tersimpan.');
      onDone();
    } catch (err) {
      showToast(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="formgrid">
        <label className="field">Nama<input className="input" required value={name} onChange={(e) => setName(e.target.value)} /></label>
        <label className="field">Jam Masuk<input className="input" type="time" required value={startTime} onChange={(e) => setStartTime(e.target.value)} /></label>
        <label className="field">Jam Pulang<input className="input" type="time" required value={endTime} onChange={(e) => setEndTime(e.target.value)} /></label>
        <label className="field">Toleransi (menit)<input className="input" type="number" required value={tolerance} onChange={(e) => setTolerance(e.target.value)} /></label>
      </div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 14 }}>
        <button type="submit" className="btn primary" disabled={saving}>Simpan</button>
      </div>
    </form>
  );
}

function AssignShiftForm({ employees, shifts, onDone }) {
  const { showToast } = useToast();
  const [employeeId, setEmployeeId] = useState(String(employees[0]?._id || ''));
  const [shiftId, setShiftId] = useState(String(shifts[0]?.id || ''));
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await assignShift({ employee_id: employeeId, shift_id: shiftId });
      showToast('Shift karyawan diperbarui.');
      onDone();
    } catch (err) {
      showToast(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="formgrid">
        <label className="field">
          Karyawan
          <select className="select" value={employeeId} onChange={(e) => setEmployeeId(e.target.value)}>
            {employees.map((e) => <option key={e._id} value={e._id}>{e.id} - {e.name}</option>)}
          </select>
        </label>
        <label className="field">
          Shift
          <select className="select" value={shiftId} onChange={(e) => setShiftId(e.target.value)}>
            {shifts.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </label>
      </div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 14 }}>
        <button type="submit" className="btn primary" disabled={saving}>Simpan</button>
      </div>
    </form>
  );
}

export default function AttendanceSchedulePage() {
  const { state, att, canManage, syncAttendance } = useHcm();
  const { openModal, closeModal } = useModal();

  useEffect(() => {
    syncAttendance().catch(() => {});
  }, [syncAttendance]);

  const openShiftForm = (shift = null) => {
    openModal({
      title: shift ? 'Ubah Shift' : 'Tambah Shift',
      body: (
        <ShiftForm
          existing={shift}
          onDone={async () => {
            closeModal();
            await syncAttendance();
          }}
        />
      ),
    });
  };

  return (
    <ListPageLayout
      group="ATTENDANCE"
      title="Jadwal & Shift"
      sub="Shift kerja. Karyawan tanpa pilihan memakai shift pertama."
      actions={
        canManage ? (
          <>
            <button
              type="button"
              className="btn primary"
              onClick={() =>
                openModal({
                  title: 'Atur Shift Karyawan',
                  body: (
                    <AssignShiftForm
                      employees={state.employees.filter((e) => e._id)}
                      shifts={att.shifts || []}
                      onDone={async () => {
                        closeModal();
                        await syncAttendance();
                      }}
                    />
                  ),
                })
              }
            >
              Atur Shift Karyawan
            </button>
            <button type="button" className="btn primary" onClick={() => openShiftForm()}>
              Tambah Shift
            </button>
          </>
        ) : null
      }
      cols={['Shift', 'Masuk', 'Pulang', 'Toleransi', 'Aksi']}
      rows={(att.shifts || []).map((s) => [
        s.name,
        s.start_time?.slice(0, 5),
        s.end_time?.slice(0, 5),
        `${s.tolerance} mnt`,
        canManage ? (
          <button key="e" type="button" className="link" onClick={() => openShiftForm(s)}>Ubah</button>
        ) : (
          '—'
        ),
      ])}
    />
  );
}
