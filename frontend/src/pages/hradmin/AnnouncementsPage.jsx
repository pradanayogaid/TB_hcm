import { useState } from 'react';
import ListPageLayout from '../../components/common/ListPageLayout';
import Badge from '../../components/common/Badge';
import InfoField from '../../components/common/InfoField';
import Icon from '../../components/common/Icon';
import { saveAnnouncement } from '../../api/hrAdmin';
import { useHcm } from '../../context/HcmContext';
import { useModal } from '../../context/ModalContext';
import { useToast } from '../../context/ToastContext';
import { fmtDate } from '../../utils/dates';

function AnnouncementForm({ item, onDone }) {
  const { showToast } = useToast();
  const [title, setTitle] = useState(item?.title || '');
  const [category, setCategory] = useState(item?.category || 'Umum');
  const [status, setStatus] = useState(item?.status || 'Draft');
  const [content, setContent] = useState(item?.content || '');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveAnnouncement({ title, category, status, content }, item?.id);
      showToast(item ? 'Pengumuman berhasil diperbarui.' : 'Pengumuman berhasil disimpan.');
      onDone();
    } catch (err) {
      showToast(err.message || 'Gagal menyimpan pengumuman.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="formgrid">
        <label className="field full">Judul<input className="input" required maxLength={150} value={title} onChange={(e) => setTitle(e.target.value)} /></label>
        <label className="field">
          Kategori
          <select className="select" value={category} onChange={(e) => setCategory(e.target.value)}>
            {['Kebijakan', 'Payroll', 'Kesehatan', 'Operasional', 'Umum'].map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </label>
        <label className="field">
          Status
          <select className="select" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="Draft">Draft</option>
            <option value="Publikasi">Publikasi</option>
          </select>
        </label>
        <label className="field full">Isi Pengumuman<textarea className="textarea" maxLength={5000} required value={content} onChange={(e) => setContent(e.target.value)} /></label>
      </div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 14 }}>
        <button type="submit" className="btn primary" disabled={saving}>
          {item ? 'Simpan Perubahan' : 'Simpan'}
        </button>
      </div>
    </form>
  );
}

export default function AnnouncementsPage() {
  const { state, canManage, syncHrAdmin } = useHcm();
  const { openModal, closeModal } = useModal();

  const openForm = (item = null) => {
    openModal({
      title: item ? 'Edit Pengumuman' : 'Buat Pengumuman',
      body: (
        <AnnouncementForm
          item={item}
          onDone={async () => {
            closeModal();
            await syncHrAdmin();
          }}
        />
      ),
    });
  };

  const openDetail = (item) => {
    openModal({
      title: 'Detail Pengumuman',
      body: (
        <div className="formgrid">
          <InfoField label="Nomor" value={item.number || item.id} />
          <InfoField label="Kategori" value={item.category} />
          <InfoField label="Tanggal" value={item.date || '—'} />
          <InfoField label="Penulis" value={item.author || '—'} />
          <InfoField label="Status" value={item.status} />
          <div className="field full">
            <small className="muted">Isi Pengumuman</small>
            <div style={{ whiteSpace: 'pre-wrap' }}>{item.content || ''}</div>
          </div>
        </div>
      ),
      footer: canManage ? (
        <button type="button" className="btn primary" onClick={() => openForm(item)}>
          Edit Pengumuman
        </button>
      ) : null,
    });
  };

  return (
    <ListPageLayout
      group="HR ADMINISTRATION"
      title="Pengumuman"
      sub="Informasi HRD yang dipublikasikan ke karyawan."
      actions={
        canManage ? (
          <button type="button" className="btn primary" onClick={() => openForm()}>
            <Icon name="plus" /> Buat Pengumuman
          </button>
        ) : null
      }
      stats={[
        { label: 'Publikasi', value: state.announcements.filter((a) => a.status === 'Publikasi').length, sub: 'pengumuman' },
        { label: 'Draft', value: state.announcements.filter((a) => a.status === 'Draft').length, sub: 'draft' },
      ]}
      cols={['ID', 'Judul', 'Kategori', 'Tanggal', 'Penulis', 'Status', 'Aksi']}
      rows={state.announcements.map((a) => [
        <b key="i">{a.id}</b>,
        a.title,
        <Badge key="c" color="gray">{a.category}</Badge>,
        fmtDate(a.date),
        a.author || '—',
        <Badge key="s">{a.status}</Badge>,
        <button key="a" type="button" className="link" onClick={() => openDetail(a)}>Detail</button>,
      ])}
      note="Pengumuman tampil pada Employee Self Service dan email karyawan aktif saat publikasi pertama."
    />
  );
}
