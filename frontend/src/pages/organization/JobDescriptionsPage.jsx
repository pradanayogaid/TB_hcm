import { useState } from 'react';
import ListPageLayout from '../../components/common/ListPageLayout';
import Badge from '../../components/common/Badge';
import { saveJobDescription } from '../../api/organization';
import { useHcm } from '../../context/HcmContext';
import { useModal } from '../../context/ModalContext';
import { useToast } from '../../context/ToastContext';

function JobdescForm({ item, onDone }) {
  const { showToast } = useToast();
  const [summary, setSummary] = useState(item.summary || '');
  const [qualification, setQualification] = useState(item.qualification || '');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveJobDescription(item._id, {
        job_summary: summary || null,
        qualification: qualification || null,
      });
      showToast('Job Description tersimpan.');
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
        <label className="field full">
          Ringkasan Tugas
          <textarea className="input" rows={4} maxLength={2000} value={summary} onChange={(e) => setSummary(e.target.value)} />
        </label>
        <label className="field full">
          Kualifikasi
          <textarea className="input" rows={4} maxLength={2000} value={qualification} onChange={(e) => setQualification(e.target.value)} />
        </label>
      </div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 14 }}>
        <button type="submit" className="btn primary" disabled={saving}>Simpan</button>
      </div>
    </form>
  );
}

export default function JobDescriptionsPage() {
  const { state, canManage, syncOrganization } = useHcm();
  const { openModal, closeModal } = useModal();

  return (
    <ListPageLayout
      group="ORGANIZATION"
      title="Job Description"
      sub="Ringkasan tugas dan kualifikasi setiap jabatan."
      cols={['Jabatan', 'Departemen', 'Ringkasan Tugas', 'Kualifikasi', 'Status', 'Aksi']}
      rows={state.jobdesc.map((j) => [
        <b key="t">{j.title}</b>,
        j.dept,
        j.summary || '—',
        j.qualification || '—',
        <Badge key="s">{j.status}</Badge>,
        canManage && j._id ? (
          <button
            key="a"
            type="button"
            className="link"
            onClick={() =>
              openModal({
                title: `Job Description — ${j.title}`,
                body: (
                  <JobdescForm
                    item={j}
                    onDone={async () => {
                      closeModal();
                      await syncOrganization();
                    }}
                  />
                ),
              })
            }
          >
            Ubah
          </button>
        ) : (
          '—'
        ),
      ])}
    />
  );
}
