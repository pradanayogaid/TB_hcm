import { useState } from 'react';
import ListPageLayout from '../../components/common/ListPageLayout';
import Badge from '../../components/common/Badge';
import Icon from '../../components/common/Icon';
import { savePosition } from '../../api/organization';
import { useHcm } from '../../context/HcmContext';
import { useModal } from '../../context/ModalContext';
import { useToast } from '../../context/ToastContext';
import { NUM } from '../../utils/format';

function PositionForm({ existing, departments, levels, onDone }) {
  const { showToast } = useToast();
  const [title, setTitle] = useState(existing?.title || '');
  const [level, setLevel] = useState(existing?.level || '');
  const [departmentId, setDepartmentId] = useState(existing?.department_id ? String(existing.department_id) : '');
  const [status, setStatus] = useState(existing?.status || 'Aktif');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await savePosition(
        { title, level, department_id: departmentId, status },
        existing?._id
      );
      showToast('Jabatan tersimpan.');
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
          Nama Jabatan
          <input className="input" required value={title} onChange={(e) => setTitle(e.target.value)} />
        </label>
        <label className="field">
          Level
          <input className="input" required maxLength={30} list="levelList" value={level} onChange={(e) => setLevel(e.target.value)} />
          <datalist id="levelList">
            {levels.map((l) => <option key={l} value={l} />)}
          </datalist>
        </label>
        <label className="field">
          Departemen
          <select className="select" required value={departmentId} onChange={(e) => setDepartmentId(e.target.value)}>
            <option value="">Pilih departemen</option>
            {departments.filter((d) => d._id).map((d) => (
              <option key={d._id} value={d._id}>{d.name}</option>
            ))}
          </select>
        </label>
        <label className="field">
          Status
          <select className="select" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="Aktif">Aktif</option>
            <option value="Nonaktif">Nonaktif</option>
          </select>
        </label>
      </div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 14 }}>
        <button type="submit" className="btn primary" disabled={saving}>Simpan</button>
      </div>
    </form>
  );
}

export default function PositionsPage() {
  const { state, canManage, syncEmployees, syncOrganization } = useHcm();
  const { openModal, closeModal } = useModal();

  const levels = [...new Set(state.positions.map((p) => p.level).filter(Boolean))];

  const openForm = (pos = null) => {
    openModal({
      title: pos ? 'Ubah Jabatan' : 'Tambah Jabatan',
      body: (
        <PositionForm
          existing={pos}
          departments={state.departments}
          levels={levels}
          onDone={async () => {
            closeModal();
            await Promise.all([syncEmployees(), syncOrganization()]);
          }}
        />
      ),
    });
  };

  return (
    <ListPageLayout
      group="ORGANIZATION"
      title="Jabatan & Level"
      sub="Daftar jabatan, level, dan jumlah pemegang posisi."
      actions={
        canManage ? (
          <button type="button" className="btn primary" onClick={() => openForm()}>
            <Icon name="plus" /> Tambah Jabatan
          </button>
        ) : null
      }
      cols={['Jabatan', 'Level', 'Departemen', 'Jumlah Posisi', 'Status', 'Aksi']}
      rows={state.positions.map((p) => [
        <b key="t">{p.title}</b>,
        <Badge key="l" color="gray">{p.level}</Badge>,
        p.dept,
        NUM(p.count),
        <Badge key="s">{p.status}</Badge>,
        canManage && p._id ? (
          <button key="a" type="button" className="link" onClick={() => openForm(p)}>Ubah</button>
        ) : (
          '—'
        ),
      ])}
      note="Level jabatan menjadi dasar hierarki persetujuan dan struktur organisasi."
    />
  );
}
