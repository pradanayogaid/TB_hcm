import { useState } from 'react';
import ListPageLayout from '../../components/common/ListPageLayout';
import AvatarCell from '../../components/common/AvatarCell';
import Badge from '../../components/common/Badge';
import Icon from '../../components/common/Icon';
import { createEmployeeSkill } from '../../api/workforce';
import { useHcm } from '../../context/HcmContext';
import { useModal } from '../../context/ModalContext';
import { useToast } from '../../context/ToastContext';
import { SKILL_CATALOG } from '../../utils/defaultData';

const LEVEL_NAMES = ['', 'Basic', 'Intermediate', 'Advanced', 'Expert'];

function SkillForm({ employees, skills, onDone }) {
  const { showToast } = useToast();
  const [empCode, setEmpCode] = useState(employees[0]?.id || '');
  const [skill, setSkill] = useState(SKILL_CATALOG[0]);
  const [level, setLevel] = useState('1');
  const [verified, setVerified] = useState('Review');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (skills.some((s) => s.emp === empCode && s.skill === skill)) {
      return showToast('Kompetensi sudah tercatat.');
    }
    setSaving(true);
    try {
      await createEmployeeSkill({ emp: empCode, skill, level: Number(level), verified });
      showToast('Kompetensi tersimpan.');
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
          Kompetensi
          <select className="select" value={skill} onChange={(e) => setSkill(e.target.value)}>
            {SKILL_CATALOG.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
        <label className="field">
          Level
          <select className="select" value={level} onChange={(e) => setLevel(e.target.value)}>
            {['1', '2', '3', '4'].map((l) => <option key={l} value={l}>{l} — {LEVEL_NAMES[Number(l)]}</option>)}
          </select>
        </label>
        <label className="field">Catatan verifikasi<input className="input" required value={verified} onChange={(e) => setVerified(e.target.value)} /></label>
      </div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 14 }}>
        <button type="submit" className="btn primary" disabled={saving}>Simpan</button>
      </div>
    </form>
  );
}

export default function CompetencyRegisterPage() {
  const { state, emp, canManage, syncWorkforce } = useHcm();
  const { openModal, closeModal } = useModal();

  return (
    <ListPageLayout
      group="COMPETENCY & CERTIFICATION"
      title="Kompetensi Karyawan"
      sub="Register keterampilan dan level kompetensi teknis."
      actions={
        canManage ? (
          <button
            type="button"
            className="btn primary"
            onClick={() =>
              openModal({
                title: 'Tambah Kompetensi',
                body: (
                  <SkillForm
                    employees={state.employees}
                    skills={state.skills}
                    onDone={async () => {
                      closeModal();
                      await syncWorkforce();
                    }}
                  />
                ),
              })
            }
          >
            <Icon name="plus" /> Tambah Kompetensi
          </button>
        ) : null
      }
      cols={['Karyawan', 'Kompetensi', 'Level', 'Verifikasi']}
      rows={state.skills.map((x) => [
        <AvatarCell employee={emp(x.emp)} key="e" />,
        x.skill,
        <Badge key="l" color="blue">{LEVEL_NAMES[x.level] || x.level}</Badge>,
        x.verified,
      ])}
    />
  );
}
