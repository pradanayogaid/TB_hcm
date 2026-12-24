import { useState } from 'react';
import ListPageLayout from '../../components/common/ListPageLayout';
import Badge from '../../components/common/Badge';
import Icon from '../../components/common/Icon';
import { createManpowerRequest, decideManpowerRequest } from '../../api/workforce';
import { useHcm } from '../../context/HcmContext';
import { useModal } from '../../context/ModalContext';
import { useToast } from '../../context/ToastContext';
import { TODAY, fmtDate } from '../../utils/dates';
import { SKILL_CATALOG } from '../../utils/defaultData';

function ManpowerForm({ projects, onDone }) {
  const { showToast } = useToast();
  const nonInternal = projects.filter((p) => p.id !== 'INT-2026');
  const [project, setProject] = useState(nonInternal[0]?.id || '');
  const [role, setRole] = useState('');
  const [count, setCount] = useState(1);
  const [start, setStart] = useState(TODAY);
  const [end, setEnd] = useState('2026-12-18');
  const [skill, setSkill] = useState(SKILL_CATALOG[0]);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (end < start) return showToast('Rentang tanggal tidak valid.');
    setSaving(true);
    try {
      await createManpowerRequest({ project, role, count: Number(count), start, end, skill: skill || null });
      showToast('Kebutuhan personel diajukan.');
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
          Proyek
          <select className="select" value={project} onChange={(e) => setProject(e.target.value)}>
            {nonInternal.map((p) => <option key={p.id} value={p.id}>{p.id}</option>)}
          </select>
        </label>
        <label className="field">Posisi / Peran<input className="input" required value={role} onChange={(e) => setRole(e.target.value)} /></label>
        <label className="field">Jumlah personel<input className="input" type="number" min="1" required value={count} onChange={(e) => setCount(e.target.value)} /></label>
        <label className="field">Mulai<input className="input" type="date" required value={start} onChange={(e) => setStart(e.target.value)} /></label>
        <label className="field">Selesai<input className="input" type="date" required value={end} onChange={(e) => setEnd(e.target.value)} /></label>
        <label className="field">
          Kompetensi
          <select className="select" value={skill} onChange={(e) => setSkill(e.target.value)}>
            {SKILL_CATALOG.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
      </div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 14 }}>
        <button type="submit" className="btn primary" disabled={saving}>Simpan</button>
      </div>
    </form>
  );
}

export default function WorkforceRequestsPage() {
  const { state, project, canManage, syncWorkforce } = useHcm();
  const { openModal, closeModal } = useModal();
  const { showToast } = useToast();

  const handleDecision = async (r, status) => {
    if (r.pk == null) return showToast('Data belum tersinkron dengan server. Muat ulang halaman.');
    try {
      await decideManpowerRequest(r.pk, status);
      await syncWorkforce();
      showToast(`Kebutuhan personel ${status}.`);
    } catch (err) {
      showToast(err.message);
    }
  };

  return (
    <ListPageLayout
      group="PROJECT WORKFORCE"
      title="Kebutuhan Personel"
      sub="Pengajuan kebutuhan teknisi dari proyek; alur Project Manager → HR."
      actions={
        <button
          type="button"
          className="btn primary"
          onClick={() =>
            openModal({
              title: 'Ajukan Kebutuhan Personel',
              body: (
                <ManpowerForm
                  projects={state.projects}
                  onDone={async () => {
                    closeModal();
                    await syncWorkforce();
                  }}
                />
              ),
            })
          }
        >
          <Icon name="plus" /> Ajukan Kebutuhan
        </button>
      }
      cols={['ID', 'Proyek', 'Posisi', 'Jumlah', 'Mulai', 'Selesai', 'Kompetensi', 'Status', 'Aksi']}
      rows={state.requests.map((r) => [
        r.id,
        <div key="p"><b>{r.project}</b><br /><small className="muted">{project(r.project).name}</small></div>,
        r.role,
        r.count,
        fmtDate(r.start),
        fmtDate(r.end),
        r.skill,
        <Badge key="s">{r.status}</Badge>,
        r.status === 'Menunggu' && canManage ? (
          <div key="a" className="row-actions">
            <button type="button" className="btn primary" onClick={() => handleDecision(r, 'Disetujui')}>Setujui</button>
            <button type="button" className="btn small" onClick={() => handleDecision(r, 'Ditolak')}>Tolak</button>
          </div>
        ) : (
          '—'
        ),
      ])}
    />
  );
}
