import { useState } from 'react';
import ListPageLayout from '../../components/common/ListPageLayout';
import AvatarCell from '../../components/common/AvatarCell';
import Badge from '../../components/common/Badge';
import Icon from '../../components/common/Icon';
import { createAssignment, finishAssignment } from '../../api/workforce';
import { useHcm } from '../../context/HcmContext';
import { useModal } from '../../context/ModalContext';
import { useToast } from '../../context/ToastContext';
import { TODAY, fmtDate } from '../../utils/dates';

function AssignmentForm({ employees, projects, assignments, onDone }) {
  const { showToast } = useToast();
  const nonInternal = projects.filter((p) => p.id !== 'INT-2026');
  const [empCode, setEmpCode] = useState(employees[0]?.id || '');
  const [proj, setProj] = useState(nonInternal[0]?.id || '');
  const [role, setRole] = useState('Teknisi');
  const [start, setStart] = useState(TODAY);
  const [end, setEnd] = useState('2026-12-18');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (end < start) return showToast('Rentang tanggal tidak valid.');
    const targetEmp = employees.find((x) => x.id === empCode);
    if (targetEmp && targetEmp.status !== 'Aktif') return showToast('Karyawan tidak aktif.');
    if (assignments.some((a) => a.emp === empCode && a.status === 'Aktif' && a.start <= end && a.end >= start)) {
      return showToast('Penugasan bertabrakan dengan jadwal existing.');
    }
    setSaving(true);
    try {
      await createAssignment({ emp: empCode, project: proj, role, start, end });
      showToast('Penugasan tersimpan.');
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
        <label className="field">
          Proyek
          <select className="select" value={proj} onChange={(e) => setProj(e.target.value)}>
            {nonInternal.map((p) => <option key={p.id} value={p.id}>{p.id}</option>)}
          </select>
        </label>
        <label className="field">Peran<input className="input" required value={role} onChange={(e) => setRole(e.target.value)} /></label>
        <label className="field">Mulai<input className="input" type="date" required value={start} onChange={(e) => setStart(e.target.value)} /></label>
        <label className="field">Selesai<input className="input" type="date" required value={end} onChange={(e) => setEnd(e.target.value)} /></label>
      </div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 14 }}>
        <button type="submit" className="btn primary" disabled={saving}>Simpan</button>
      </div>
    </form>
  );
}

export default function WorkforceAssignmentsPage() {
  const { state, emp, project, canManage, syncWorkforce } = useHcm();
  const { openModal, closeModal } = useModal();
  const { showToast } = useToast();

  const openFinishModal = (a) => {
    if (a.pk == null) return showToast('Data belum tersinkron dengan server. Muat ulang halaman.');
    let finishDate = a.end;
    openModal({
      title: 'Selesaikan Penugasan',
      body: (
        <div>
          <p className="notice">{emp(a.emp).name} — {project(a.project).name}</p>
          <label className="field" style={{ marginTop: 12 }}>
            Tanggal penyelesaian
            <input className="input" type="date" defaultValue={finishDate} onChange={(e) => { finishDate = e.target.value; }} />
          </label>
        </div>
      ),
      footer: (
        <button
          type="button"
          className="btn primary"
          onClick={async () => {
            if (finishDate < a.start || finishDate > a.end) {
              return showToast('Tanggal harus dalam rentang penugasan.');
            }
            try {
              await finishAssignment(a.pk, finishDate);
              closeModal();
              await syncWorkforce();
              showToast('Penugasan selesai.');
            } catch (err) {
              showToast(err.message);
            }
          }}
        >
          Konfirmasi
        </button>
      ),
    });
  };

  return (
    <ListPageLayout
      group="PROJECT WORKFORCE"
      title="Penugasan Personel"
      sub="Referensi proyek dan penugasan personel."
      actions={
        canManage ? (
          <button
            type="button"
            className="btn primary"
            onClick={() =>
              openModal({
                title: 'Tambah Penugasan',
                body: (
                  <AssignmentForm
                    employees={state.employees}
                    projects={state.projects}
                    assignments={state.assignments}
                    onDone={async () => {
                      closeModal();
                      await syncWorkforce();
                    }}
                  />
                ),
              })
            }
          >
            <Icon name="plus" /> Tambah Penugasan
          </button>
        ) : null
      }
      cols={['ID', 'Personel', 'Proyek', 'Lokasi', 'Mulai', 'Selesai', 'Peran', 'Status', 'Aksi']}
      rows={state.assignments.map((a) => [
        a.id,
        <AvatarCell employee={emp(a.emp)} key="e" />,
        <div key="p"><b>{a.project}</b><br /><small className="muted">{project(a.project).name}</small></div>,
        project(a.project).site,
        fmtDate(a.start),
        fmtDate(a.end),
        a.role,
        <Badge key="s">{a.status}</Badge>,
        a.status === 'Aktif' ? (
          <button key="f" type="button" className="btn small" onClick={() => openFinishModal(a)}>
            Selesaikan
          </button>
        ) : (
          '—'
        ),
      ])}
      note="Konflik jadwal dan cuti approved dicek saat penugasan. Sertifikasi wajib perlu verifikasi QHSE."
    />
  );
}
