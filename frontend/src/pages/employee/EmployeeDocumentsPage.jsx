import { useEffect, useState } from 'react';
import ListPageLayout from '../../components/common/ListPageLayout';
import Icon from '../../components/common/Icon';
import { deleteDocument, uploadDocument } from '../../api/records';
import { useHcm } from '../../context/HcmContext';
import { useModal } from '../../context/ModalContext';
import { useToast } from '../../context/ToastContext';
import { day } from '../../utils/dates';

const DEFAULT_DOC_TYPES = ['KTP', 'KARTU KELUARGA', 'NPWP', 'BPJS KETENAGAKERJAAN', 'BPJS KESEHATAN'];

function DocumentUploadForm({ employees, onDone }) {
  const { showToast } = useToast();
  const [saving, setSaving] = useState(false);
  const [employeeId, setEmployeeId] = useState(String(employees[0]?._id || ''));
  const [customTypes, setCustomTypes] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('hcm_doc_types') || '[]');
    } catch {
      return [];
    }
  });
  const [docType, setDocType] = useState(DEFAULT_DOC_TYPES[0]);
  const [customInput, setCustomInput] = useState('');
  const [file, setFile] = useState(null);

  const allTypes = [...DEFAULT_DOC_TYPES, ...customTypes.filter((t) => !DEFAULT_DOC_TYPES.includes(t))];

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;
    const finalType = (docType === '__new' ? customInput : docType).trim().toUpperCase();
    if (!finalType || finalType.startsWith('__')) {
      return showToast('Pilih jenis dokumen atau ketik jenis baru.');
    }
    if (!file) return showToast('Pilih file dokumen terlebih dahulu.');

    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('employee_id', employeeId);
      fd.append('type', finalType);
      fd.append('file', file);
      await uploadDocument(fd);
      if (docType === '__new' && !DEFAULT_DOC_TYPES.includes(finalType)) {
        const next = [...customTypes.filter((t) => t !== finalType), finalType];
        setCustomTypes(next);
        try {
          localStorage.setItem('hcm_doc_types', JSON.stringify(next));
        } catch {
          // ignore
        }
      }
      showToast('Dokumen berhasil diunggah.');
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
          <select className="select" required value={employeeId} onChange={(e) => setEmployeeId(e.target.value)}>
            {employees.map((e) => (
              <option key={e._id} value={e._id}>{e.id} - {e.name}</option>
            ))}
          </select>
        </label>
        <label className="field">
          Jenis Dokumen
          {docType === '__new' ? (
            <input
              className="input"
              required
              placeholder="Ketik jenis dokumen baru"
              value={customInput}
              onChange={(e) => setCustomInput(e.target.value)}
            />
          ) : (
            <select className="select" required value={docType} onChange={(e) => setDocType(e.target.value)}>
              {allTypes.map((t) => <option key={t} value={t}>{t}</option>)}
              <option value="__new">EDIT TAMBAH MENU BARU</option>
            </select>
          )}
        </label>
        <label className="field full">
          File (PDF/JPG/PNG · maks 2 MB)
          <input className="input" type="file" required accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => setFile(e.target.files?.[0] || null)} />
        </label>
      </div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 14 }}>
        <button type="submit" className="btn primary" disabled={saving}>Simpan</button>
      </div>
    </form>
  );
}

export default function EmployeeDocumentsPage() {
  const { state, records, canManage, syncRecords } = useHcm();
  const { openModal, closeModal } = useModal();
  const { showToast } = useToast();

  useEffect(() => {
    syncRecords().catch(() => {});
  }, [syncRecords]);

  const handleShare = async (d) => {
    try {
      const res = await fetch(`/api/documents/${d.id}/download`, { credentials: 'include' });
      if (!res.ok) throw new Error('Gagal mengambil dokumen.');
      const blob = await res.blob();
      const file = new File([blob], d.type || 'dokumen', { type: blob.type || 'application/octet-stream' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: `Dokumen ${d.type || ''}`, text: 'Dokumen karyawan' });
        return;
      }
      const digits = String(d.employee?.phone || '').replace(/\D/g, '');
      const wa = digits.startsWith('0') ? '62' + digits.slice(1) : digits.startsWith('62') ? digits : digits.startsWith('8') ? '62' + digits : '';
      const shareText = `Dokumen ${d.type}${d.number ? ` (${d.number})` : ''}${d.employee ? ` - ${d.employee.name}` : ''}${d.share_url ? `: ${d.share_url}` : ''}`;
      window.open(`https://wa.me/${wa}?text=${encodeURIComponent(shareText)}`, '_blank', 'noopener');
    } catch (err) {
      if (err?.name !== 'AbortError') showToast(err.message || 'Gagal membagikan dokumen.');
    }
  };

  const handleDelete = (d) => {
    openModal({
      title: 'Hapus Dokumen',
      body: <p>File akan dihapus permanen. Lanjutkan?</p>,
      footer: (
        <button
          type="button"
          className="btn primary"
          onClick={async () => {
            try {
              await deleteDocument(d.id);
              closeModal();
              await syncRecords();
              showToast('Dokumen dihapus.');
            } catch (err) {
              showToast(err.message);
            }
          }}
        >
          Hapus
        </button>
      ),
    });
  };

  return (
    <ListPageLayout
      group="EMPLOYEE MANAGEMENT"
      title="Dokumen Karyawan"
      sub="Dokumen karyawan dan status verifikasi."
      actions={
        canManage ? (
          <button
            type="button"
            className="btn primary"
            onClick={() =>
              openModal({
                title: 'Unggah Dokumen',
                body: (
                  <DocumentUploadForm
                    employees={state.employees.filter((e) => e._id)}
                    onDone={async () => {
                      closeModal();
                      await syncRecords();
                    }}
                  />
                ),
              })
            }
          >
            Unggah Dokumen
          </button>
        ) : null
      }
      cols={['Karyawan', 'Dokumen', 'Nomor', 'Diunggah', 'Aksi']}
      rows={records.documents.map((d) => [
        <div key="w"><b>{d.employee?.name}</b><div className="muted">{d.employee?.code}</div></div>,
        d.type,
        d.number || '—',
        day(d.created_at),
        <div key="a" style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
          <a className="btn small" href={`/api/documents/${d.id}/view`} target="_blank" rel="noopener noreferrer">
            <Icon name="eye" /> Lihat
          </a>
          <a className="btn small" href={`/api/documents/${d.id}/download`}>
            <Icon name="download" /> Unduh
          </a>
          <button type="button" className="btn small" onClick={() => handleShare(d)}>
            <Icon name="phone" /> Bagikan WA
          </button>
          <button type="button" className="btn small" onClick={() => handleDelete(d)}>
            Hapus
          </button>
        </div>,
      ])}
      note="File PDF/JPG/PNG maksimal 2 MB, hanya untuk admin dan HRD."
    />
  );
}
