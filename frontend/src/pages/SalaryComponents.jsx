import { useMemo, useState } from 'react';

const formatAmount = value => {
  if (typeof value === 'number') return 'Rp ' + new Intl.NumberFormat('id-ID').format(value);
  return String(value ?? '—');
};

const EMPTY_FORM = {
  id: null,
  name: '',
  type: 'Earning',
  calc: 'Tetap',
  value: '',
  taxable: 'Ya',
  status: 'Aktif',
  scope: 'auto',
  employee_ids: [],
};

export default function SalaryComponents() {
  const snapshot = window.hcmSalaryComponentsSnapshot?.() || {};
  const components = snapshot.components || [];
  const activeEmployees = snapshot.employees || [];
  const [query, setQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [empSearch, setEmpSearch] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const earnings = components.filter(item => item.type === 'Earning');
  const deductions = components.filter(item => item.type === 'Deduction');
  const rows = useMemo(() => components.filter(item =>
    [item.name, item.type, item.amount, item.taxable, item.employee_count, item.status]
      .some(value => String(value ?? '').toLowerCase().includes(query.trim().toLowerCase()))
  ), [components, query]);
  const filteredEmployees = useMemo(() => {
    const q = empSearch.trim().toLowerCase();
    if (!q) return activeEmployees;
    return activeEmployees.filter(emp =>
      [emp.code, emp.name, emp.position, emp.employment_type]
        .some(value => String(value ?? '').toLowerCase().includes(q))
    );
  }, [activeEmployees, empSearch]);
  const canManage = ['admin', 'hrd'].includes(window.userRole);

  function openCreateForm() {
    setForm(EMPTY_FORM);
    setEmpSearch('');
    setError('');
    setModalOpen(true);
  }

  function openEditForm(item) {
    const ids = Array.isArray(item.employee_ids) ? item.employee_ids : [];
    setForm({
      id: item.id || null,
      name: item.name || '',
      type: item.type || 'Earning',
      calc: item.calc || 'Tetap',
      value: item.value !== undefined && item.value !== null ? String(Number(item.value)) : '',
      taxable: item.taxable || '—',
      status: item.status || 'Aktif',
      scope: ids.length > 0 ? 'selected' : 'auto',
      employee_ids: ids,
    });
    setEmpSearch('');
    setError('');
    setModalOpen(true);
  }

  function toggleEmployee(id) {
    setForm(prev => {
      const exists = prev.employee_ids.includes(id);
      return {
        ...prev,
        employee_ids: exists
          ? prev.employee_ids.filter(item => item !== id)
          : [...prev.employee_ids, id],
      };
    });
  }

  async function submitForm(ev) {
    ev.preventDefault();
    if (saving) return;
    setError('');

    const needsValue = form.calc === 'Tetap' || form.calc === 'Persen';
    const numericValue = needsValue ? Number(form.value || 0) : 0;

    if (!form.name.trim()) {
      setError('Nama komponen wajib diisi.');
      return;
    }
    if (form.calc === 'Persen' && (numericValue < 0 || numericValue > 100)) {
      setError('Persentase harus antara 0 sampai 100.');
      return;
    }
    if (form.scope === 'selected' && form.employee_ids.length === 0) {
      setError('Pilih minimal satu karyawan atau gunakan cakupan otomatis.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        type: form.type,
        calc: form.calc,
        value: numericValue,
        taxable: form.taxable,
        status: form.status,
        employee_ids: form.scope === 'selected' ? form.employee_ids : [],
      };
      const path = form.id ? `/api/salary-components/${form.id}` : '/api/salary-components';
      const method = form.id ? 'PUT' : 'POST';
      await window.api(path, { method, body: payload });
      if (window.hcmReloadPayroll) {
        await window.hcmReloadPayroll();
      }
      setModalOpen(false);
      window.toast?.(form.id ? 'Komponen gaji diperbarui.' : 'Komponen gaji berhasil ditambahkan.');
    } catch (err) {
      setError(err?.message || 'Gagal menyimpan komponen gaji.');
    } finally {
      setSaving(false);
    }
  }

  const needsValue = form.calc === 'Tetap' || form.calc === 'Persen';

  return <main className="attendance-today-page">
    <header className="attendance-today-heading">
      <div><span className="attendance-eyebrow">PAYROLL</span><h1>Komponen Gaji</h1><p>Komponen pendapatan dan potongan yang dipakai pada perhitungan gaji.</p></div>
      {canManage && <button className="attendance-primary" onClick={openCreateForm}>Komponen Gaji</button>}
    </header>
    <section className="attendance-summary">
      <div><span>Komponen pendapatan</span><strong>{earnings.length}</strong></div>
      <div><span>Komponen potongan</span><strong>{deductions.length}</strong></div>
      <div><span>Total komponen</span><strong>{components.length}</strong></div>
    </section>
    <section className="attendance-card">
      <div className="attendance-card-heading">
        <div><h2>Daftar komponen</h2><p>{rows.length} dari {components.length} komponen</p></div>
        <label className="attendance-search"><span aria-hidden="true">⌕</span><input aria-label="Cari komponen gaji" placeholder="Cari nama, tipe, atau status" value={query} onChange={event => setQuery(event.target.value)} /></label>
      </div>
      <div className="attendance-table-scroll"><table className="attendance-table">
        <thead><tr>
          <th>Komponen</th>
          <th>Tipe</th>
          <th>Besaran</th>
          <th>Kena pajak</th>
          <th>Jumlah</th>
          <th>Status</th>
          {canManage && <th>Aksi</th>}
        </tr></thead>
        <tbody>{rows.map((item, index) => <tr key={item.id || item.name || index}>
          <td><strong>{item.name}</strong></td>
          <td><span className={'attendance-status ' + (item.type === 'Earning' ? 'attendance-status-ok' : 'attendance-status-wait')}>{item.type === 'Earning' ? 'Pendapatan' : 'Potongan'}</span></td>
          <td>{formatAmount(item.amount)}</td>
          <td>{item.taxable || '—'}</td>
          <td><strong>{Number(item.employee_count ?? 0)}</strong> karyawan</td>
          <td><span className={'attendance-status ' + (item.status === 'Aktif' ? 'attendance-status-ok' : '')}>{item.status || '—'}</span></td>
          {canManage && <td>{item.id ? <button type="button" className="attendance-row-action attendance-row-action-neutral" onClick={() => openEditForm(item)}>Ubah</button> : '—'}</td>}
        </tr>)}{!rows.length && <tr><td colSpan={canManage ? 7 : 6} className="attendance-empty">{query ? 'Tidak ada komponen yang cocok.' : 'Belum ada komponen gaji.'}</td></tr>}</tbody>
      </table></div>
      <footer className="attendance-card-footer">Komponen gaji bersifat konfigurasi simulasi. Pajak dan BPJS menggunakan nominal input; kebijakan resmi perlu divalidasi.</footer>
    </section>

    {modalOpen && <div className="modalback" onClick={e => { if (e.target === e.currentTarget && !saving) setModalOpen(false); }}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="salaryCompModalTitle">
        <div className="modal-head">
          <h2 id="salaryCompModalTitle">{form.id ? 'Ubah Komponen Gaji' : 'Tambah Komponen Gaji'}</h2>
          <button type="button" className="btn" onClick={() => !saving && setModalOpen(false)}>Tutup</button>
        </div>
        <form onSubmit={submitForm}>
          <div className="formgrid">
            <label className="field full">
              <span>Nama Komponen</span>
              <input className="input" type="text" required maxLength={100} placeholder="Contoh: Tunjangan Kehadiran" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
            </label>
            <label className="field">
              <span>Tipe</span>
              <select className="select" value={form.type} onChange={e => setForm({ ...form, type: e.target.value })}>
                <option value="Earning">Pendapatan (Earning)</option>
                <option value="Deduction">Potongan (Deduction)</option>
              </select>
            </label>
            <label className="field">
              <span>Metode Perhitungan</span>
              <select className="select" value={form.calc} onChange={e => setForm({ ...form, calc: e.target.value })}>
                <option value="Tetap">Nominal Tetap (Rp)</option>
                <option value="Persen">Persentase (%)</option>
                <option value="Gaji Pokok">Gaji Pokok</option>
                <option value="Manual">Input Manual</option>
              </select>
            </label>
            {needsValue && <label className="field">
              <span>{form.calc === 'Persen' ? 'Persentase (%)' : 'Besaran (Rp)'}</span>
              <input className="input" type="number" min="0" max={form.calc === 'Persen' ? 100 : 999999999} step={form.calc === 'Persen' ? '0.01' : '1000'} required value={form.value} onChange={e => setForm({ ...form, value: e.target.value })} placeholder={form.calc === 'Persen' ? 'Contoh: 5' : 'Contoh: 500000'} />
            </label>}
            <label className="field">
              <span>Kena Pajak</span>
              <select className="select" value={form.taxable} onChange={e => setForm({ ...form, taxable: e.target.value })}>
                <option value="Ya">Ya</option>
                <option value="Tidak">Tidak</option>
                <option value="—">—</option>
              </select>
            </label>
            <label className="field">
              <span>Status</span>
              <select className="select" value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>
                <option value="Aktif">Aktif</option>
                <option value="Nonaktif">Nonaktif</option>
              </select>
            </label>
            <div className="field full" style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <span style={{ fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Karyawan / Staff yang Sesuai</span>
              <div style={{ display: 'flex', gap: '14px', flexWrap: 'wrap', fontSize: '13px' }}>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                  <input type="radio" name="compScope" checked={form.scope === 'auto'} onChange={() => setForm({ ...form, scope: 'auto', employee_ids: [] })} />
                  <span>Semua karyawan aktif / otomatis ({activeEmployees.length})</span>
                </label>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                  <input type="radio" name="compScope" checked={form.scope === 'selected'} onChange={() => setForm({ ...form, scope: 'selected' })} />
                  <span>Pilih karyawan tertentu ({form.employee_ids.length} dipilih)</span>
                </label>
              </div>
              {form.scope === 'selected' && <div style={{ border: '1px solid #e2e8f0', borderRadius: '8px', padding: '10px', background: '#f8fafc' }}>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '8px', flexWrap: 'wrap' }}>
                  <input className="input" type="text" placeholder="Cari nama atau NIK karyawan..." value={empSearch} onChange={e => setEmpSearch(e.target.value)} style={{ flex: 1, minWidth: '180px' }} />
                  <button type="button" className="btn" onClick={() => setForm(prev => ({ ...prev, employee_ids: activeEmployees.map(e => e.id) }))}>Pilih semua</button>
                  <button type="button" className="btn" onClick={() => setForm(prev => ({ ...prev, employee_ids: [] }))}>Kosongkan</button>
                </div>
                <div style={{ maxHeight: '180px', overflowY: 'auto', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '6px' }}>
                  {filteredEmployees.map(emp => <label key={emp.id} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', padding: '4px 6px', borderRadius: '6px', background: form.employee_ids.includes(emp.id) ? '#eff6ff' : '#fff', border: '1px solid #e2e8f0', cursor: 'pointer' }}>
                    <input type="checkbox" checked={form.employee_ids.includes(emp.id)} onChange={() => toggleEmployee(emp.id)} />
                    <span><strong>{emp.code}</strong> · {emp.name}</span>
                  </label>)}
                  {!filteredEmployees.length && <span style={{ fontSize: '12px', color: '#64748b' }}>Tidak ada karyawan yang cocok.</span>}
                </div>
              </div>}
            </div>
          </div>
          {error && <div className="notice warning" style={{ marginTop: '12px' }}>{error}</div>}
          <div className="modal-foot">
            <button type="button" className="btn" disabled={saving} onClick={() => setModalOpen(false)}>Batal</button>
            <button type="submit" className="btn primary" disabled={saving}>{saving ? 'Menyimpan...' : 'Simpan Komponen'}</button>
          </div>
        </form>
      </div>
    </div>}
  </main>;
}
