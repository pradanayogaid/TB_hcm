import { useState } from 'react';
import ListPageLayout from '../../components/common/ListPageLayout';
import Badge from '../../components/common/Badge';
import InfoField from '../../components/common/InfoField';
import DataTable from '../../components/common/DataTable';
import Icon from '../../components/common/Icon';
import { saveVacancy } from '../../api/recruitment';
import { useHcm } from '../../context/HcmContext';
import { useModal } from '../../context/ModalContext';
import { useToast } from '../../context/ToastContext';
import { NUM } from '../../utils/format';
import { fmtDate } from '../../utils/dates';

function VacancyForm({ existing, departments, onDone }) {
  const { showToast } = useToast();
  const [title, setTitle] = useState(existing?.title || '');
  const [dept, setDept] = useState(existing?.dept || departments[0]?.name || '');
  const [type, setType] = useState(existing?.type || 'Full-time');
  const [location, setLocation] = useState(existing?.location || 'Jakarta');
  const [closing, setClosing] = useState(existing?.closing || '2027-01-31');
  const [status, setStatus] = useState(existing?.status || 'Dibuka');
  const [summary, setSummary] = useState(existing?.summary || '');
  const [description, setDescription] = useState(existing?.description || '');
  const [requirements, setRequirements] = useState(existing?.requirements || '');
  const [benefits, setBenefits] = useState(existing?.benefits || '');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveVacancy(
        { title, dept, type, location, closing, status, summary, description, requirements, benefits },
        existing?.id
      );
      showToast(existing ? 'Konten lowongan berhasil diperbarui.' : `Lowongan ${title} berhasil disimpan.`);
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
        <label className="field">Judul Lowongan<input className="input" required value={title} onChange={(e) => setTitle(e.target.value)} /></label>
        <label className="field">
          Departemen
          <select className="select" value={dept} onChange={(e) => setDept(e.target.value)}>
            {departments.map((d) => <option key={d.name} value={d.name}>{d.name}</option>)}
          </select>
        </label>
        <label className="field">
          Tipe
          <select className="select" value={type} onChange={(e) => setType(e.target.value)}>
            {['Full-time', 'Kontrak', 'Magang'].map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </label>
        <label className="field">Lokasi<input className="input" required value={location} onChange={(e) => setLocation(e.target.value)} /></label>
        <label className="field">Tanggal Ditutup<input className="input" type="date" required value={closing} onChange={(e) => setClosing(e.target.value)} /></label>
        <label className="field">
          Status
          <select className="select" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="Dibuka">Dibuka</option>
            <option value="Ditutup">Ditutup</option>
          </select>
        </label>
      </div>
      <div className="panel-title" style={{ margin: '20px 0 10px' }}>Konten CMS</div>
      <div className="formgrid">
        <label className="field full">Ringkasan Lowongan<textarea className="textarea" value={summary} onChange={(e) => setSummary(e.target.value)} /></label>
        <label className="field full">Deskripsi Pekerjaan<textarea className="textarea" required value={description} onChange={(e) => setDescription(e.target.value)} /></label>
        <label className="field full">Persyaratan<textarea className="textarea" value={requirements} onChange={(e) => setRequirements(e.target.value)} /></label>
        <label className="field full">Benefit dan Fasilitas<textarea className="textarea" value={benefits} onChange={(e) => setBenefits(e.target.value)} /></label>
      </div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 14 }}>
        <button type="submit" className="btn primary" disabled={saving}>
          {existing ? 'Simpan Perubahan' : 'Publikasikan'}
        </button>
      </div>
    </form>
  );
}

export default function JobVacanciesPage() {
  const { state, canManage, syncRecruitment } = useHcm();
  const { openModal, closeModal } = useModal();

  const openForm = (v = null) => {
    openModal({
      title: v ? 'Edit Konten Lowongan' : 'Buka Lowongan — CMS',
      body: (
        <VacancyForm
          existing={v}
          departments={state.departments}
          onDone={async () => {
            closeModal();
            await syncRecruitment();
          }}
        />
      ),
    });
  };

  const openDetail = (v) => {
    const apps = state.applicants.filter((a) => a.vacancy === v.code);
    openModal({
      title: `Lowongan — ${v.title}`,
      body: (
        <div>
          <div className="formgrid">
            <InfoField label="Kode" value={v.code} />
            <InfoField label="Departemen" value={v.dept} />
            <InfoField label="Tipe" value={v.type} />
            <InfoField label="Lokasi" value={v.location} />
            <InfoField label="Dibuka" value={fmtDate(v.opened)} />
            <InfoField label="Ditutup" value={fmtDate(v.closing)} />
            <InfoField label="Pelamar" value={NUM(v.applicants)} />
            <InfoField label="Status" value={<Badge>{v.status}</Badge>} />
          </div>
          <div className="panel-title" style={{ margin: '18px 0 8px' }}>Kandidat Terkait</div>
          {apps.length > 0 ? (
            <DataTable
              cols={['Nama', 'Tahap', 'Skor']}
              rows={apps.map((a) => [a.name, <Badge key="s" color="purple">{a.stage}</Badge>, a.score])}
            />
          ) : (
            <div className="muted">Belum ada pelamar terdata.</div>
          )}
        </div>
      ),
      footer:
        v.id && canManage ? (
          <button type="button" className="btn primary" onClick={() => openForm(v)}>
            Edit Konten CMS
          </button>
        ) : null,
    });
  };

  return (
    <ListPageLayout
      group="RECRUITMENT"
      title="Lowongan Kerja"
      sub="Lowongan yang dibuka, pelamar, dan tanggal penutupan."
      actions={
        canManage ? (
          <button type="button" className="btn primary" onClick={() => openForm()}>
            <Icon name="plus" /> Buka Lowongan
          </button>
        ) : null
      }
      stats={[
        { label: 'Dibuka', value: state.vacancies.filter((v) => v.status === 'Dibuka').length, sub: 'lowongan' },
        { label: 'Total Pelamar', value: NUM(state.vacancies.reduce((s, v) => s + Number(v.applicants || 0), 0)), sub: 'kandidat' },
      ]}
      cols={['Kode', 'Lowongan', 'Departemen', 'Tipe', 'Lokasi', 'Pelamar', 'Ditutup', 'Status', 'Aksi']}
      rows={state.vacancies.map((v) => [
        <b key="c">{v.code}</b>,
        v.title,
        v.dept,
        v.type,
        v.location,
        NUM(v.applicants),
        fmtDate(v.closing),
        <Badge key="s">{v.status}</Badge>,
        <button key="a" type="button" className="link" onClick={() => openDetail(v)}>Detail</button>,
      ])}
    />
  );
}
