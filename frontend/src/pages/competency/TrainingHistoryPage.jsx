import { useState } from 'react';
import ListPageLayout from '../../components/common/ListPageLayout';
import AvatarCell from '../../components/common/AvatarCell';
import Icon from '../../components/common/Icon';
import { createTraining } from '../../api/workforce';
import { useHcm } from '../../context/HcmContext';
import { useModal } from '../../context/ModalContext';
import { useToast } from '../../context/ToastContext';
import { NUM } from '../../utils/format';
import { TODAY, fmtDate } from '../../utils/dates';

function TrainingForm({ employees, onDone }) {
  const { showToast } = useToast();
  const [empCode, setEmpCode] = useState(employees[0]?.id || '');
  const [name, setName] = useState('');
  const [date, setDate] = useState(TODAY);
  const [provider, setProvider] = useState('');
  const [hours, setHours] = useState(8);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await createTraining({ emp: empCode, name, date, provider, hours: Number(hours) });
      showToast('Riwayat pelatihan tersimpan.');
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
          <select className="select" value={empCode} onChange={(e) => setEmpCode(e.target.value)}>
            {employees.map((e) => <option key={e.id} value={e.id}>{e.name} — {e.position}</option>)}
          </select>
        </label>
        <label className="field">Nama pelatihan<input className="input" required value={name} onChange={(e) => setName(e.target.value)} /></label>
        <label className="field">Tanggal<input className="input" type="date" required value={date} onChange={(e) => setDate(e.target.value)} /></label>
        <label className="field">Penyelenggara<input className="input" required value={provider} onChange={(e) => setProvider(e.target.value)} /></label>
        <label className="field">Durasi (jam)<input className="input" type="number" min="1" required value={hours} onChange={(e) => setHours(e.target.value)} /></label>
      </div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 14 }}>
        <button type="submit" className="btn primary" disabled={saving}>Simpan</button>
      </div>
    </form>
  );
}

export default function TrainingHistoryPage() {
  const { state, emp, canManage, syncWorkforce } = useHcm();
  const { openModal, closeModal } = useModal();

  return (
    <ListPageLayout
      group="COMPETENCY & CERTIFICATION"
      title="Riwayat Pelatihan"
      sub="Riwayat pelatihan sederhana, bukan LMS."
      actions={
        canManage ? (
          <button
            type="button"
            className="btn primary"
            onClick={() =>
              openModal({
                title: 'Tambah Pelatihan',
                body: (
                  <TrainingForm
                    employees={state.employees}
                    onDone={async () => {
                      closeModal();
                      await syncWorkforce();
                    }}
                  />
                ),
              })
            }
          >
            <Icon name="plus" /> Tambah Pelatihan
          </button>
        ) : null
      }
      cols={['Karyawan', 'Pelatihan', 'Tanggal', 'Penyelenggara', 'Jam']}
      rows={state.trainings.map((t) => [
        <AvatarCell employee={emp(t.emp)} key="e" />,
        t.name,
        fmtDate(t.date),
        t.provider,
        NUM(t.hours),
      ])}
    />
  );
}
