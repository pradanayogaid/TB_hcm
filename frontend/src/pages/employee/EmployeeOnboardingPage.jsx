import { useEffect, useState } from 'react';
import ListPageLayout from '../../components/common/ListPageLayout';
import Badge from '../../components/common/Badge';
import { cancelProcess, createProcess, rescheduleProcess, updateProcessChecklist } from '../../api/records';
import { useHcm } from '../../context/HcmContext';
import { useModal } from '../../context/ModalContext';
import { useToast } from '../../context/ToastContext';
import { day } from '../../utils/dates';

function ProcessStartForm({ employees, type, onDone }) {
  const { showToast } = useToast();
  const [employeeId, setEmployeeId] = useState(String(employees[0]?._id || ''));
  const [date, setDate] = useState('');
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      await createProcess({ employee_id: employeeId, date, reason: reason || undefined, type });
      showToast('Proses dimulai.');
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
          <select className="select" required value={employeeId} onChange={(e) => setEmployeeId(e.target.value)}>
            {employees.map((e) => <option key={e._id} value={e._id}>{e.id} - {e.name}</option>)}
          </select>
        </label>
        <label className="field">
          {type === 'offboarding' ? 'Tanggal Keluar' : 'Tanggal Masuk'}
          <input className="input" type="date" required value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
        {type === 'offboarding' && (
          <label className="field full">
            Alasan
            <input className="input" required value={reason} onChange={(e) => setReason(e.target.value)} />
          </label>
        )}
      </div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 14 }}>
        <button type="submit" className="btn primary" disabled={saving}>Simpan</button>
      </div>
    </form>
  );
}

function ChecklistForm({ process, onDone }) {
  const { showToast } = useToast();
  const [checked, setChecked] = useState(() =>
    (process.checklist || []).map((c) => !!c.done)
  );
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const done = checked.map((v, idx) => (v ? idx : -1)).filter((idx) => idx >= 0);
      await updateProcessChecklist(process.id, done);
      showToast('Checklist diperbarui.');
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
        {(process.checklist || []).map((c, idx) => (
          <label key={idx} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <input
              type="checkbox"
              checked={checked[idx]}
              onChange={(e) => setChecked((prev) => prev.map((v, i) => (i === idx ? e.target.checked : v)))}
            />
            {c.item}
          </label>
        ))}
      </div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 14 }}>
        <button type="submit" className="btn primary" disabled={saving}>Simpan</button>
      </div>
    </form>
  );
}

export default function EmployeeOnboardingPage() {
  const { state, records, canManage, syncRecords } = useHcm();
  const { openModal, closeModal } = useModal();
  const { showToast } = useToast();

  useEffect(() => {
    syncRecords().catch(() => {});
  }, [syncRecords]);

  const processes = records.processes.filter((p) => p.type === 'onboarding');

  const openReschedule = (p) => {
    let nextDate = p.date ? String(p.date).slice(0, 10) : '';
    openModal({
      title: 'Ubah Tanggal',
      body: (
        <div className="formgrid">
          <label className="field">
            Tanggal
            <input className="input" type="date" defaultValue={nextDate} onChange={(e) => { nextDate = e.target.value; }} />
          </label>
        </div>
      ),
      footer: (
        <button
          type="button"
          className="btn primary"
          onClick={async () => {
            try {
              await rescheduleProcess(p.id, nextDate);
              closeModal();
              await syncRecords();
              showToast('Tanggal diperbarui.');
            } catch (err) {
              showToast(err.message);
            }
          }}
        >
          Simpan
        </button>
      ),
    });
  };

  return (
    <ListPageLayout
      group="EMPLOYEE MANAGEMENT"
      title="Penerimaan Karyawan"
      sub="Checklist karyawan baru (tambahkan dulu di Data Karyawan)."
      actions={
        canManage ? (
          <button
            type="button"
            className="btn primary"
            onClick={() =>
              openModal({
                title: 'Mulai Proses',
                body: (
                  <ProcessStartForm
                    employees={state.employees.filter((e) => e._id)}
                    type="onboarding"
                    onDone={async () => {
                      closeModal();
                      await syncRecords();
                    }}
                  />
                ),
              })
            }
          >
            Mulai Proses
          </button>
        ) : null
      }
      cols={['Karyawan', 'Posisi', 'Tanggal', 'Alasan', 'Checklist', 'Status', 'Aksi']}
      rows={processes.map((p) => [
        <div key="w"><b>{p.employee?.name}</b><div className="muted">{p.employee?.code}</div></div>,
        p.employee?.position?.title || '—',
        day(p.date),
        p.reason || '—',
        `${p.checklist.filter((c) => c.done).length}/${p.checklist.length}`,
        <Badge key="s">{p.status}</Badge>,
        p.status === 'Selesai' ? (
          '—'
        ) : (
          <span key="a">
            <button
              type="button"
              className="link"
              onClick={() =>
                openModal({
                  title: `Checklist: ${p.employee?.name}`,
                  body: (
                    <ChecklistForm
                      process={p}
                      onDone={async () => {
                        closeModal();
                        await syncRecords();
                      }}
                    />
                  ),
                })
              }
            >
              Checklist
            </button>
            {' · '}
            <button type="button" className="link" onClick={() => openReschedule(p)}>Ubah Tanggal</button>
            {' · '}
            <button
              type="button"
              className="link"
              onClick={async () => {
                if (!window.confirm('Batalkan proses dan hapus checklist-nya?')) return;
                try {
                  await cancelProcess(p.id);
                  await syncRecords();
                  showToast('Proses dibatalkan.');
                } catch (err) {
                  showToast(err.message);
                }
              }}
            >
              Batalkan
            </button>
          </span>
        ),
      ])}
    />
  );
}
