import { useEffect, useState } from 'react';
import { getPayrollSettings, updateBpjsMembership, updatePayrollSettings } from '../../api/payroll';
import { useToast } from '../../context/ToastContext';

const REQUIRED_KEYS = ['jp_wage_cap', 'jkk_rate', 'jkm_rate'];

export default function BpjsSettingsContent({ onClose }) {
  const { showToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [settingsList, setSettingsList] = useState([]);
  const [values, setValues] = useState({});
  const [members, setMembers] = useState([]);
  const [memberChecks, setMemberChecks] = useState({});

  useEffect(() => {
    getPayrollSettings()
      .then((data) => {
        setSettingsList(data.settings || []);
        const initVals = {};
        (data.settings || []).forEach((r) => {
          initVals[r.key] = r.value === null ? '' : String(Number(r.value));
        });
        setValues(initVals);
        setMembers(data.members || []);
        const initChecks = {};
        (data.members || []).forEach((m) => {
          initChecks[m.id] = !!m.bpjs_tk_member;
        });
        setMemberChecks(initChecks);
      })
      .catch((err) => showToast(err.message))
      .finally(() => setLoading(false));
  }, [showToast]);

  const missing = settingsList.filter(
    (r) => REQUIRED_KEYS.includes(r.key) && (values[r.key] === '' || values[r.key] == null)
  );

  const handleSave = async () => {
    if (saving) return;
    setSaving(true);
    try {
      const payload = {};
      settingsList.forEach((r) => {
        payload[r.key] = values[r.key] === '' ? null : Number(values[r.key]);
      });
      await updatePayrollSettings(payload);

      const changes = members.filter(
        (m) => m.eligible && Boolean(memberChecks[m.id]) !== Boolean(m.bpjs_tk_member)
      );
      for (const m of changes) {
        await updateBpjsMembership(m.id, !!memberChecks[m.id]);
      }

      showToast(`Pengaturan BPJS tersimpan (${changes.length} perubahan peserta).`);
      onClose();
    } catch (err) {
      showToast(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="muted">Memuat pengaturan BPJS...</div>;

  return (
    <div>
      {missing.length > 0 && (
        <div className="notice warning" style={{ marginBottom: 12 }}>
          Belum diatur: {missing.map((r) => r.label).join(', ')}. Iuran yang belum diatur tidak dihitung pada payroll.
        </div>
      )}

      <div className="panel-title" style={{ margin: '12px 0 8px' }}>
        Tarif dan batas (diisi admin)
      </div>
      <table className="data-table">
        <thead>
          <tr><th>Pengaturan</th><th>Nilai</th></tr>
        </thead>
        <tbody>
          {settingsList.map((r) => (
            <tr key={r.key}>
              <td>{r.label}</td>
              <td>
                <input
                  className="input"
                  type="number"
                  min="0"
                  step="any"
                  placeholder="Belum diisi"
                  value={values[r.key] ?? ''}
                  onChange={(e) => setValues((prev) => ({ ...prev, [r.key]: e.target.value }))}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="panel-title" style={{ margin: '18px 0 8px' }}>
        Peserta BPJS Ketenagakerjaan (hanya karyawan Tetap)
      </div>
      <div style={{ maxHeight: 260, overflow: 'auto' }}>
        <table className="data-table">
          <thead>
            <tr><th>Ikut</th><th>NIK/Kode</th><th>Nama</th><th>Jabatan</th><th>Tipe</th></tr>
          </thead>
          <tbody>
            {members.map((m) => (
              <tr key={m.id}>
                <td>
                  <input
                    type="checkbox"
                    disabled={!m.eligible}
                    checked={!!memberChecks[m.id]}
                    onChange={(e) =>
                      setMemberChecks((prev) => ({ ...prev, [m.id]: e.target.checked }))
                    }
                  />
                </td>
                <td>{m.code}</td>
                <td>{m.name}</td>
                <td>{m.position || '—'}</td>
                <td>{m.employment_type}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="muted" style={{ marginTop: 10 }}>
        Kosongkan kolom nilai bila belum ada informasi. BPJS Kesehatan ditunda dan belum dihitung.
      </p>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 14 }}>
        <button type="button" className="btn primary" disabled={saving} onClick={handleSave}>
          {saving ? 'Menyimpan...' : 'Simpan Pengaturan BPJS'}
        </button>
      </div>
    </div>
  );
}
