import { useState } from 'react';
import ListPageLayout from '../../components/common/ListPageLayout';
import Badge from '../../components/common/Badge';
import InfoField from '../../components/common/InfoField';
import Icon from '../../components/common/Icon';
import { createApplicant, updateApplicantStage } from '../../api/recruitment';
import { useHcm } from '../../context/HcmContext';
import { useModal } from '../../context/ModalContext';
import { useToast } from '../../context/ToastContext';
import { fmtDate } from '../../utils/dates';

const STAGES = ['Screening', 'Interview', 'Offering', 'Diterima', 'Ditolak'];

function ApplicantCreateForm({ vacancies, defaultVacancy, onDone }) {
  const { showToast } = useToast();
  const [name, setName] = useState('');
  const [vacancy, setVacancy] = useState(defaultVacancy || vacancies[0]?.code || '');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [source, setSource] = useState('Portal Karier');
  const [score, setScore] = useState(70);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await createApplicant({ name, vacancy, email, phone, source, score: Number(score) || 0 });
      showToast('Pelamar berhasil ditambahkan.');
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
        <label className="field">Nama Lengkap<input className="input" required value={name} onChange={(e) => setName(e.target.value)} /></label>
        <label className="field">
          Lowongan
          <select className="select" required value={vacancy} onChange={(e) => setVacancy(e.target.value)}>
            {vacancies.map((v) => <option key={v.code} value={v.code}>{v.code} — {v.title}</option>)}
          </select>
        </label>
        <label className="field">Email<input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <label className="field">Telepon<input className="input" type="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} /></label>
        <label className="field">
          Sumber
          <select className="select" value={source} onChange={(e) => setSource(e.target.value)}>
            {['Portal Karier', 'Referensi Internal', 'Job Fair', 'LinkedIn'].map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
        <label className="field">Skor Awal<input className="input" type="number" min="0" max="100" value={score} onChange={(e) => setScore(e.target.value)} /></label>
      </div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 14 }}>
        <button type="submit" className="btn primary" disabled={saving}>Simpan Pelamar</button>
      </div>
    </form>
  );
}

export default function ApplicantsPage() {
  const { state, vac, openVacancies, canManage, syncRecruitment } = useHcm();
  const { openModal, closeModal } = useModal();
  const { showToast } = useToast();

  const handleStageChange = async (a, nextStage) => {
    if (!a.serverId) return showToast('Data pelamar belum tersinkron.');
    try {
      await updateApplicantStage(a.serverId, nextStage);
      closeModal();
      await syncRecruitment();
      showToast(`Tahap pelamar diubah menjadi ${nextStage}.`);
    } catch (err) {
      showToast(err.message);
    }
  };

  const openDetail = (a) => {
    openModal({
      title: `Pelamar — ${a.name}`,
      body: (
        <div>
          <div className="formgrid">
            <InfoField label="ID" value={a.id} />
            <InfoField label="Lowongan" value={vac(a.vacancy)?.title || a.vacancy_title || a.vacancy} />
            <InfoField label="Email" value={a.email} />
            <InfoField label="Telepon" value={a.phone || '—'} />
            <InfoField label="Melamar" value={fmtDate(a.applied)} />
            <InfoField label="Tahap" value={<Badge color="purple">{a.stage}</Badge>} />
            <InfoField label="Skor" value={a.score} />
            <InfoField label="Status" value={<Badge>{a.status}</Badge>} />
          </div>
          {canManage && (
            <div style={{ marginTop: 16 }}>
              <div className="panel-title" style={{ marginBottom: 8 }}>Ubah Tahap Seleksi</div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {STAGES.map((st) => (
                  <button
                    key={st}
                    type="button"
                    className={`btn small ${a.stage === st ? 'primary' : ''}`}
                    onClick={() => handleStageChange(a, st)}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      ),
    });
  };

  const openList = openVacancies();
  const vacancyChoices = openList.length ? openList : state.vacancies;

  return (
    <ListPageLayout
      group="RECRUITMENT"
      title="Pelamar"
      sub="Data pelamar, tahapan seleksi, dan skor penilaian."
      actions={
        canManage ? (
          <button
            type="button"
            className="btn primary"
            onClick={() =>
              openModal({
                title: 'Tambah Pelamar',
                body: (
                  <ApplicantCreateForm
                    vacancies={vacancyChoices}
                    onDone={async () => {
                      closeModal();
                      await syncRecruitment();
                    }}
                  />
                ),
              })
            }
          >
            <Icon name="plus" /> Tambah Pelamar
          </button>
        ) : null
      }
      stats={[
        { label: 'Total', value: state.applicants.length, sub: 'pelamar' },
        { label: 'Proses', value: state.applicants.filter((a) => a.status === 'Proses').length, sub: 'kandidat' },
        { label: 'Selesai', value: state.applicants.filter((a) => a.status === 'Selesai').length, sub: 'kandidat' },
      ]}
      cols={['ID', 'Nama Kandidat', 'Lowongan', 'Email', 'Melamar', 'Tahap', 'Skor', 'Status', 'Aksi']}
      rows={state.applicants.map((a) => [
        <b key="i">{a.id}</b>,
        <span key="n">
          {a.photo_url && (
            <img
              src={a.photo_url}
              alt=""
              style={{ width: 22, height: 22, objectFit: 'cover', borderRadius: '50%', verticalAlign: 'middle', marginRight: 6 }}
            />
          )}
          {a.name}
        </span>,
        vac(a.vacancy)?.title || a.vacancy_title || a.vacancy,
        a.email,
        fmtDate(a.applied),
        <Badge key="st" color="purple">{a.stage}</Badge>,
        a.score,
        <Badge key="s">{a.status}</Badge>,
        <button key="a" type="button" className="link" onClick={() => openDetail(a)}>Detail</button>,
      ])}
    />
  );
}
