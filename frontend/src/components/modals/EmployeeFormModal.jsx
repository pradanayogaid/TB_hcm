import { useEffect, useRef, useState } from 'react';
import {
  createEmployee,
  deleteEmployeeDraft,
  getEmployee,
  getEmployeeDraft,
  getEmployeePositions,
  importEmployees,
  saveEmployeeDraft,
  updateEmployee,
} from '../../api/employees';
import { todayLocalIso } from '../../utils/dates';
import { useHcm } from '../../context/HcmContext';
import { useToast } from '../../context/ToastContext';
import InfoField from '../common/InfoField';

function generateRandomPassword() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%';
  const bytes = new Uint32Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (n) => chars[n % chars.length]).join('');
}

export default function EmployeeFormContent({ employeeCode, onSaved, onClose }) {
  const { state, syncEmployees, syncOrganization } = useHcm();
  const { showToast } = useToast();

  const existing = employeeCode ? state.employees.find((e) => e.id === employeeCode) : null;
  const isEdit = !!existing;

  const [mode, setMode] = useState('manual');
  const [positions, setPositions] = useState([]);
  const [draftAt, setDraftAt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [createdInfo, setCreatedInfo] = useState(null);
  const [importFile, setImportFile] = useState(null);
  const [importResult, setImportResult] = useState(null);
  const draftTimerRef = useRef(null);

  const [form, setForm] = useState({
    name: '',
    company: '',
    employment_type: 'Tetap',
    position_id: '',
    join_date: todayLocalIso(),
    coretax: '',
    ptkp: '',
    gender: '',
    nik: '',
    birth_place: '',
    birth_date: '',
    address: '',
    phone: '',
    email: '',
    bank_name: '',
    bank_account: '',
    education: '',
    major: '',
    blood_type: '',
    disc_character: '',
    note: '',
  });

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const posList = await getEmployeePositions();
        if (!active) return;
        setPositions(Array.isArray(posList) ? posList : []);

        let raw = {};
        if (isEdit && existing._id) {
          raw = await getEmployee(existing._id);
        } else {
          try {
            const d = await getEmployeeDraft();
            if (d?.payload && Object.values(d.payload).some((v) => v !== '' && v != null)) {
              raw = d.payload;
              setDraftAt(d.updated_at);
            }
          } catch {
            // belum ada draft
          }
        }
        if (!active) return;

        const bankSource = String(raw.bank_account || '').trim();
        const bankParts = bankSource.split(/\s+/);
        const bankName = raw.bank_name ?? (bankParts.length > 1 ? bankParts[0] : '');
        const bankNumber = raw.bank_account_number ?? (bankParts.length > 1 ? bankParts.slice(1).join('') : bankSource);

        setForm((prev) => ({
          ...prev,
          name: raw.name || '',
          company: raw.company || '',
          employment_type: raw.employment_type || 'Tetap',
          position_id: raw.position_id ? String(raw.position_id) : '',
          join_date: raw.join_date || todayLocalIso(),
          coretax: raw.coretax || '',
          ptkp: raw.ptkp || '',
          gender: raw.gender || '',
          nik: raw.nik || '',
          birth_place: raw.birth_place || '',
          birth_date: raw.birth_date || '',
          address: raw.address || '',
          phone: raw.phone || '',
          email: raw.email || '',
          bank_name: bankName,
          bank_account: bankNumber,
          education: raw.education || '',
          major: raw.major || '',
          blood_type: raw.blood_type || '',
          disc_character: raw.disc_character || '',
          note: raw.note || '',
        }));
      } catch (err) {
        showToast(err.message);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
      if (draftTimerRef.current) clearTimeout(draftTimerRef.current);
    };
  }, [isEdit, existing, showToast]);

  const updateField = (key, value) => {
    setForm((prev) => {
      const next = { ...prev, [key]: value };
      if (!isEdit) {
        if (draftTimerRef.current) clearTimeout(draftTimerRef.current);
        draftTimerRef.current = setTimeout(() => {
          saveEmployeeDraft(next).catch(() => {});
        }, 600);
      }
      return next;
    });
  };

  const handleDiscardDraft = async () => {
    await deleteEmployeeDraft().catch(() => {});
    setDraftAt(null);
    setForm({
      name: '', company: '', employment_type: 'Tetap', position_id: '', join_date: todayLocalIso(),
      coretax: '', ptkp: '', gender: '', nik: '', birth_place: '', birth_date: '', address: '',
      phone: '', email: '', bank_name: '', bank_account: '', education: '', major: '',
      blood_type: '', disc_character: '', note: '',
    });
    showToast('Draft dihapus.');
  };

  const handlePickApplicant = (indexStr) => {
    if (indexStr === '') return;
    const a = state.applicants[Number(indexStr)];
    if (!a) return;
    const matchedPos = positions.find(
      (p) => p.title.toLowerCase() === String(a.vacancy_title || '').toLowerCase()
    );
    setForm((prev) => ({
      ...prev,
      name: a.name || prev.name,
      email: a.email || prev.email,
      phone: a.phone || prev.phone,
      position_id: matchedPos ? String(matchedPos.id) : prev.position_id,
    }));
    setMode('manual');
    showToast(`Data pelamar ${a.name} terisi. Lengkapi jabatan lalu Simpan Karyawan.`);
  };

  const handleImport = async () => {
    if (!importFile) return showToast('Pilih file dulu.');
    if (!/\.(xlsx|xls|csv)$/i.test(importFile.name)) {
      return showToast('Format file harus .xlsx, .xls, atau .csv.');
    }
    if (importFile.size > 5 * 1024 * 1024) return showToast('Ukuran file maksimal 5 MB.');
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('file', importFile);
      const res = await importEmployees(fd);
      await deleteEmployeeDraft().catch(() => {});
      setImportResult(res);
      await Promise.all([syncEmployees(), syncOrganization()]);
      if (onSaved) onSaved();
    } catch (err) {
      if (err.data && typeof err.data.imported === 'number') {
        setImportResult(err.data);
      } else {
        showToast(err.message);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    const data = Object.fromEntries(
      Object.entries(form).map(([k, v]) => [k, v === '' ? null : v])
    );
    data.bank_account = [String(form.bank_name || '').trim(), String(form.bank_account || '').trim()]
      .filter(Boolean)
      .join(' ') || null;
    delete data.bank_name;

    let generatedPassword = null;
    if (!isEdit) {
      generatedPassword = generateRandomPassword();
      data.password = generatedPassword;
      data.status = 'Aktif';
      data.base_salary = 0;
      if (data.employment_type === 'Tetap') data.contract_end = null;
    }

    try {
      const result = isEdit
        ? await updateEmployee(existing._id, data)
        : await createEmployee(data);

      if (!isEdit) await deleteEmployeeDraft().catch(() => {});
      await Promise.all([syncEmployees(), syncOrganization()]);
      if (onSaved) onSaved(result);

      if (isEdit) {
        showToast(`Data ${data.name} tersimpan.`);
        onClose();
      } else {
        setCreatedInfo({
          name: data.name,
          code: result?.code || '—',
          email: data.email,
          password: generatedPassword,
        });
      }
    } catch (err) {
      showToast(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="muted">Memuat formulir karyawan...</div>;

  if (createdInfo) {
    return (
      <div>
        <div className="formgrid">
          <InfoField label="Nama Karyawan" value={createdInfo.name} />
          <InfoField label="NO INDUK" value={createdInfo.code} />
          <InfoField label="Email Login" value={createdInfo.email} />
          <InfoField label="Password Login" value={createdInfo.password} />
        </div>
        <p className="muted" style={{ marginTop: 12 }}>
          Sampaikan informasi login ini kepada karyawan. Password tersimpan dalam bentuk hash.
        </p>
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 12 }}>
          <button type="button" className="btn primary" onClick={onClose}>Selesai</button>
        </div>
      </div>
    );
  }

  if (importResult) {
    const failed = Array.isArray(importResult.failed) ? importResult.failed : [];
    const imported = importResult.imported ?? 0;
    const total = importResult.total ?? imported + failed.length;
    return (
      <div>
        <div className="formgrid">
          <InfoField label="Berhasil Diimport" value={`${imported} dari ${total} baris`} />
          <InfoField label="Gagal" value={String(failed.length)} />
        </div>
        {failed.length > 0 ? (
          <div style={{ marginTop: 16 }}>
            <div className="panel-title">Baris yang Gagal</div>
            <table className="data-table">
              <thead>
                <tr><th>Baris</th><th>Email</th><th>Error</th></tr>
              </thead>
              <tbody>
                {failed.map((f, idx) => (
                  <tr key={idx}>
                    <td>{f.row ?? '—'}</td>
                    <td>{f.email || '—'}</td>
                    <td>{(f.errors || []).join('; ')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="muted" style={{ marginTop: 12 }}>Semua baris berhasil diimport.</p>
        )}
      </div>
    );
  }

  return (
    <div>
      {draftAt && !isEdit && (
        <div className="notice warning" style={{ marginBottom: 16 }}>
          Draft sebelumnya dipulihkan ({new Date(draftAt).toLocaleString('id-ID')}).{' '}
          <button type="button" className="btn small" onClick={handleDiscardDraft}>
            Hapus Draft
          </button>
        </div>
      )}

      {!isEdit && (
        <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
          <button
            type="button"
            className={`btn ${mode === 'manual' ? 'primary' : ''}`}
            onClick={() => setMode('manual')}
          >
            Input Manual
          </button>
          <button
            type="button"
            className={`btn ${mode === 'excel' ? 'primary' : ''}`}
            onClick={() => setMode('excel')}
          >
            Import Excel / CSV
          </button>
          <button
            type="button"
            className={`btn ${mode === 'pelamar' ? 'primary' : ''}`}
            onClick={() => setMode('pelamar')}
          >
            Ambil dari Pelamar
          </button>
        </div>
      )}

      {mode === 'manual' && (
        <form onSubmit={handleSubmit}>
          <div className="formgrid">
            <label className="field">
              NO.
              <input className="input" type="text" value="otomatis" disabled />
            </label>
            <label className="field">
              NAMA
              <input className="input" required value={form.name} onChange={(e) => updateField('name', e.target.value)} />
            </label>
            <label className="field">
              Company
              <input className="input" value={form.company} onChange={(e) => updateField('company', e.target.value)} />
            </label>
            <label className="field">
              Jenis Karyawan
              <select className="select" value={form.employment_type} onChange={(e) => updateField('employment_type', e.target.value)}>
                <option value="Tetap">Tetap</option>
                <option value="Kontrak">Kontrak</option>
                <option value="Magang">Magang</option>
              </select>
            </label>
            <label className="field">
              JABATAN
              <select className="select" required value={form.position_id} onChange={(e) => updateField('position_id', e.target.value)}>
                <option value="">Pilih jabatan</option>
                {positions.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title} — {p.department?.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              NO INDUK
              <input className="input" disabled value={isEdit ? existing.id : 'otomatis (tahun + bulan gabung + urutan)'} />
            </label>
            <label className="field">
              Tanggal Bergabung
              <input className="input" type="date" required value={form.join_date} onChange={(e) => updateField('join_date', e.target.value)} />
            </label>
            <label className="field">
              CEK CORETAX
              <input className="input" value={form.coretax} onChange={(e) => updateField('coretax', e.target.value)} />
            </label>
            <label className="field">
              PTKP
              <input className="input" value={form.ptkp} onChange={(e) => updateField('ptkp', e.target.value)} />
            </label>
            <label className="field">
              Gender
              <select className="select" value={form.gender} onChange={(e) => updateField('gender', e.target.value)}>
                <option value="">—</option>
                <option value="Laki-laki">Laki-laki</option>
                <option value="Perempuan">Perempuan</option>
              </select>
            </label>
            <label className="field">
              NIK
              <input className="input" value={form.nik} onChange={(e) => updateField('nik', e.target.value)} />
            </label>
            <label className="field">
              TEMPAT LAHIR
              <input className="input" value={form.birth_place} onChange={(e) => updateField('birth_place', e.target.value)} />
            </label>
            <label className="field">
              TANGGAL LAHIR
              <input className="input" type="date" value={form.birth_date} onChange={(e) => updateField('birth_date', e.target.value)} />
            </label>
            <label className="field full">
              ALAMAT
              <textarea className="textarea" value={form.address} onChange={(e) => updateField('address', e.target.value)} />
            </label>
            <label className="field">
              NO. HP
              <input className="input" value={form.phone} onChange={(e) => updateField('phone', e.target.value)} />
            </label>
            <label className="field">
              Email
              <input className="input" type="email" required value={form.email} onChange={(e) => updateField('email', e.target.value)} />
            </label>
            <label className="field">
              BANK
              <input className="input" placeholder="contoh: Mandiri" value={form.bank_name} onChange={(e) => updateField('bank_name', e.target.value)} />
            </label>
            <label className="field">
              NO REKENING
              <input className="input" value={form.bank_account} onChange={(e) => updateField('bank_account', e.target.value)} />
            </label>
            <label className="field">
              Pendidikan
              <input className="input" value={form.education} onChange={(e) => updateField('education', e.target.value)} />
            </label>
            <label className="field">
              Jurusan
              <input className="input" value={form.major} onChange={(e) => updateField('major', e.target.value)} />
            </label>
            <label className="field">
              Golongan Darah
              <input className="input" value={form.blood_type} onChange={(e) => updateField('blood_type', e.target.value)} />
            </label>
            <label className="field">
              KARAKTER (DISC)
              <input className="input" value={form.disc_character} onChange={(e) => updateField('disc_character', e.target.value)} />
            </label>
            <label className="field full">
              KETERANGAN
              <textarea className="textarea" value={form.note} onChange={(e) => updateField('note', e.target.value)} />
            </label>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 14 }}>
            <button type="submit" className="btn primary" disabled={saving}>
              {saving ? 'Menyimpan...' : 'Simpan Karyawan'}
            </button>
          </div>
        </form>
      )}

      {mode === 'excel' && (
        <div>
          <div className="notice warning" style={{ marginBottom: 16 }}>
            Format mengikuti <b>DATA KARYAWAN.xlsx</b>. Kolom wajib: NAMA, Email, JABATAN. Maksimal 5 MB / 2000 baris.{' '}
            <a href="/api/employees/import-template" target="_blank" rel="noopener noreferrer">
              Unduh template CSV
            </a>
          </div>
          <label className="field">
            File (.xlsx, .xls, .csv · maks 5 MB)
            <input
              className="input"
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={(e) => setImportFile(e.target.files?.[0] || null)}
            />
          </label>
          <div style={{ marginTop: 12 }}>
            <button type="button" className="btn primary" disabled={saving} onClick={handleImport}>
              {saving ? 'Mengimport...' : 'Import Sekarang'}
            </button>
          </div>
        </div>
      )}

      {mode === 'pelamar' && (
        <div>
          <div className="notice warning" style={{ marginBottom: 16 }}>
            Pilih pelamar dari menu Recruitment/Pelamar — nama, email, telepon (dan jabatan bila cocok) terisi otomatis.
          </div>
          <label className="field">
            Pilih Pelamar
            <select className="select" defaultValue="" onChange={(e) => handlePickApplicant(e.target.value)}>
              <option value="">— Pilih pelamar —</option>
              {(state.applicants || []).map((a, idx) => (
                <option key={a.id || idx} value={idx}>
                  {a.name} — {a.vacancy_title || a.vacancy || ''} ({a.stage || ''})
                </option>
              ))}
            </select>
          </label>
        </div>
      )}
    </div>
  );
}
