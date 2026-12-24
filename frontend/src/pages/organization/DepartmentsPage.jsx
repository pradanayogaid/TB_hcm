import { useState } from 'react';
import ListPageLayout from '../../components/common/ListPageLayout';
import Badge from '../../components/common/Badge';
import Icon from '../../components/common/Icon';
import { saveDepartment } from '../../api/organization';
import { useHcm } from '../../context/HcmContext';
import { useModal } from '../../context/ModalContext';
import { useToast } from '../../context/ToastContext';
import { NUM } from '../../utils/format';

function DepartmentForm({ existing, divisions, employees, onDone }) {
  const { showToast } = useToast();
  const [name, setName] = useState(existing?.name || '');
  const [division, setDivision] = useState(existing?.division || '');
  const [headId, setHeadId] = useState(existing?.head_id ? String(existing.head_id) : '');
  const [location, setLocation] = useState(existing?.location === '—' ? '' : existing?.location || '');
  const [status, setStatus] = useState(existing?.status || 'Aktif');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveDepartment(
        {
          name,
          division,
          head_id: headId || null,
          location: location || null,
          status,
        },
        existing?._id
      );
      showToast('Departemen tersimpan.');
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
          Nama Departemen
          <input className="input" required value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="field">
          Divisi
          <input className="input" required list="divisionList" value={division} onChange={(e) => setDivision(e.target.value)} />
          <datalist id="divisionList">
            {divisions.map((d) => <option key={d} value={d} />)}
          </datalist>
        </label>
        <label className="field">
          Kepala
          <select className="select" value={headId} onChange={(e) => setHeadId(e.target.value)}>
            <option value="">Belum ada</option>
            {employees.filter((e) => e._id).map((e) => (
              <option key={e._id} value={e._id}>{e.name}</option>
            ))}
          </select>
        </label>
        <label className="field">
          Lokasi
          <input className="input" value={location} onChange={(e) => setLocation(e.target.value)} />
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

export default function DepartmentsPage() {
  const { state, canManage, syncEmployees, syncOrganization } = useHcm();
  const { openModal, closeModal } = useModal();

  const divisions = state.divisions.length
    ? state.divisions
    : [...new Set(state.departments.map((d) => d.division))];

  const openForm = (dept = null) => {
    openModal({
      title: dept ? 'Ubah Departemen' : 'Tambah Departemen',
      body: (
        <DepartmentForm
          existing={dept}
          divisions={divisions}
          employees={state.employees}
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
      title="Departemen & Divisi"
      sub="Struktur departemen, divisi, dan kepala unit."
      actions={
        canManage ? (
          <button type="button" className="btn primary" onClick={() => openForm()}>
            <Icon name="plus" /> Tambah Departemen
          </button>
        ) : null
      }
      stats={[
        { label: 'Departemen', value: state.departments.length, sub: 'unit' },
        { label: 'Divisi', value: divisions.length, sub: 'kelompok' },
        { label: 'Karyawan', value: state.employees.length, sub: 'aktif' },
      ]}
      cols={['Departemen', 'Divisi', 'Kepala', 'Jumlah Karyawan', 'Lokasi', 'Status', 'Aksi']}
      rows={state.departments.map((d) => [
        <b key="n">{d.name}</b>,
        d.division,
        d.head,
        NUM(d.count),
        d.location,
        <Badge key="s">{d.status}</Badge>,
        canManage && d._id ? (
          <button key="a" type="button" className="link" onClick={() => openForm(d)}>Ubah</button>
        ) : (
          '—'
        ),
      ])}
    />
  );
}
