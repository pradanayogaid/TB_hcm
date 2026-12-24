import { useEffect, useState } from 'react';
import ListPageLayout from '../../components/common/ListPageLayout';
import Badge from '../../components/common/Badge';
import { createHistory } from '../../api/records';
import { useHcm } from '../../context/HcmContext';
import { useModal } from '../../context/ModalContext';
import { useToast } from '../../context/ToastContext';
import { day } from '../../utils/dates';

function HistoryForm({ employees, onDone }) {
  const { showToast } = useToast();
  const [saving, setSaving] = useState(false);
  const [employeeId, setEmployeeId] = useState(String(employees[0]?._id || ''));
  const [date, setDate] = useState('');
  const [type, setType] = useState('Penempatan');
  const [note, setNote] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      await createHistory({ employee_id: employeeId, date, type, note });
      showToast('Riwayat kerja tersimpan.');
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
          Tanggal
          <input className="input" type="date" required value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
        <label className="field">
          Jenis
          <select className="select" value={type} onChange={(e) => setType(e.target.value)}>
            {['Penempatan', 'Promosi', 'Rotasi', 'Mutasi'].map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </label>
        <label className="field full">
          Catatan
          <textarea className="input" rows={2} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />
        </label>
      </div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 14 }}>
        <button type="submit" className="btn primary" disabled={saving}>Simpan</button>
      </div>
    </form>
  );
}

export default function EmployeeHistoryPage() {
  const { state, records, canManage, syncRecords } = useHcm();
  const { openModal, closeModal } = useModal();

  useEffect(() => {
    syncRecords().catch(() => {});
  }, [syncRecords]);

  return (
    <ListPageLayout
      group="EMPLOYEE MANAGEMENT"
      title="Riwayat Kerja"
      sub="Penempatan, promosi, mutasi, dan kontrak."
      actions={
        canManage ? (
          <button
            type="button"
            className="btn primary"
            onClick={() =>
              openModal({
                title: 'Tambah Riwayat',
                body: (
                  <HistoryForm
                    employees={state.employees.filter((e) => e._id)}
                    onDone={async () => {
                      closeModal();
                      await syncRecords();
                    }}
                  />
                ),
              })
            }
          >
            Tambah Riwayat
          </button>
        ) : null
      }
      cols={['Karyawan', 'Tanggal', 'Jabatan', 'Departemen', 'Jenis', 'Catatan']}
      rows={records.histories.map((h) => [
        <div key="w"><b>{h.employee?.name}</b><div className="muted">{h.employee?.code}</div></div>,
        day(h.date),
        h.position_name,
        h.department_name,
        <Badge key="t" color="gray">{h.type}</Badge>,
        h.note || '—',
      ])}
    />
  );
}
