import './salary-components.css';
import { useEffect, useMemo, useState } from 'react';
import { api } from '../api';

const formatAmount = value => {
  if (typeof value === 'number') return 'Rp ' + new Intl.NumberFormat('id-ID').format(value);
  return String(value ?? '—');
};

const EMPTY_FORM = {
  id: null,
  name: '',
  type: 'Earning',
  calc: 'Tetap',
  value: '0',
  daily_rates: { Workshop: { weekday: '', weekend: '' }, 'Luar Kota': { weekday: '', weekend: '' }, 'Luar Pulau': { weekday: '', weekend: '' } },
  payroll_group: 'Tetap',
  taxable: 'Ya',
  status: 'Aktif',
};

const OVERTIME_SLOTS = ['20:00', '20:30', '21:00', '21:30', '22:00', '22:30', '23:00', '23:30'];
const overtimeKey = time => `overtime_point_${time.replace(':', '')}`;
const KKB_OVERTIME_SLOTS = ['17:00', '17:30', '18:00', '18:30', '19:00', '19:30', '20:00', '20:30', '21:00', '21:30', '22:00', '22:30', '23:00', '23:30', '24:00'];
const kkbOvertimeKey = time => `overtime_kkb_point_${time.replace(':', '')}`;
const OVERTIME_COMPANIES = [{ key: 'overtime_rate_tb', label: 'TB' }, { key: 'overtime_rate_kkb', label: 'KKB' }];

export default function SalaryComponents({ userRole }) {
  const [snapshot, setSnapshot] = useState({});
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState('');
  const [notice, setNotice] = useState('');
  const components = snapshot.components || [];
  const canManage = ['admin', 'hrd'].includes(snapshot.role || userRole || window.userRole);

  async function refresh() {
    setLoading(true);
    setListError('');
    try {
      const data = await api('/api/salary');
      if (!Array.isArray(data?.components)) throw new Error('Data komponen gaji tidak valid.');
      setSnapshot(data);
    } catch (err) {
      setListError(err.message || 'Gagal memuat komponen gaji.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void refresh(); }, []);
  const [query, setQuery] = useState('');
  const [activePayrollGroup, setActivePayrollGroup] = useState('Tetap');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [ptkpSettings, setPtkpSettings] = useState({});
  const [ptkpLoading, setPtkpLoading] = useState(false);
  const [ptkpSaving, setPtkpSaving] = useState(false);
  const [ptkpError, setPtkpError] = useState('');
  const [ptkpNotice, setPtkpNotice] = useState('');
  const [ptkpModalOpen, setPtkpModalOpen] = useState(false);
  const [ptkpForm, setPtkpForm] = useState({});
  const [taxBrackets, setTaxBrackets] = useState([]);
  const [bracketForm, setBracketForm] = useState([]);
  const [overtimePoints, setOvertimePoints] = useState({});
  const [overtimeForm, setOvertimeForm] = useState({});
  const [overtimeSaving, setOvertimeSaving] = useState(false);
  const [overtimeError, setOvertimeError] = useState('');
  const [overtimeNotice, setOvertimeNotice] = useState('');
  const [overtimeEditing, setOvertimeEditing] = useState(false);

  const groupComponents = components.filter(item => (item.payroll_group || 'Tetap') === activePayrollGroup);
  const earnings = groupComponents.filter(item => item.type === 'Earning');
  const deductions = groupComponents.filter(item => item.type === 'Deduction');
  const rows = useMemo(() => groupComponents.filter(item =>
    [item.name, item.type, item.value, item.taxable, item.employee_count, item.status]
      .some(value => String(value ?? '').toLowerCase().includes(query.trim().toLowerCase()))
  ), [groupComponents, query]);
  function openCreateForm() {
    setForm({ ...EMPTY_FORM, payroll_group: activePayrollGroup });
    setError('');
    setModalOpen(true);
  }

  function openEditForm(item) {
    setForm({
      id: item.id || null,
      name: item.name || '',
      type: item.type || 'Earning',
      calc: item.calc || 'Tetap',
      value: item.value == null ? '' : String(Number(item.value)),
      daily_rates: Object.fromEntries(['Workshop', 'Luar Kota', 'Luar Pulau'].map(location => [location, {
        weekday: item.daily_rates?.[location]?.weekday ?? '',
        weekend: item.daily_rates?.[location]?.weekend ?? '',
      }])),
      payroll_group: item.payroll_group || 'Tetap',
      taxable: item.taxable || '—',
      status: item.status || 'Aktif',
    });
    setError('');
    setModalOpen(true);
  }

  async function submitForm(ev) {
    ev.preventDefault();
    if (saving) return;
    setError('');


    if (!form.name.trim()) {
      setError('Nama komponen wajib diisi.');
      return;
    }
    const needsValue = form.calc === 'Tetap' || form.calc === 'Persen';
    const numericValue = needsValue ? Number(form.value) : 0;
    if (needsValue && (!Number.isFinite(numericValue) || numericValue < 0 || (form.calc === 'Persen' && (form.value === '' || numericValue > 100)))) {
      setError('Isi besaran yang valid untuk metode perhitungan ini.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        type: form.type,
        calc: form.calc,
        value: numericValue,
        daily_rates: Object.fromEntries(Object.entries(form.daily_rates).map(([location, rates]) => [location, {
          weekday: rates.weekday === '' ? null : Number(rates.weekday),
          weekend: rates.weekday === '' ? null : Number(rates.weekday) * 2,
        }])),
        payroll_group: form.payroll_group,
        taxable: form.taxable,
        status: form.status,
      };
      const path = form.id ? `/api/salary-components/${form.id}` : '/api/salary-components';
      const method = form.id ? 'PUT' : 'POST';
      await api(path, { method, body: payload });
      setActivePayrollGroup(form.payroll_group);
      setModalOpen(false);
      setNotice(form.id ? 'Komponen gaji diperbarui.' : 'Komponen gaji berhasil ditambahkan.');
      await refresh();
    } catch (err) {
      setError(err?.message || 'Gagal menyimpan komponen gaji.');
    } finally {
      setSaving(false);
    }
  }

  async function deleteComponent(item) {
    if (saving || !window.confirm(`Hapus komponen gaji "${item.name}"?`)) return;
    setSaving(true);
    setListError('');
    setNotice('');
    try {
      await api(`/api/salary-components/${item.id}`, { method: 'DELETE' });
      setSnapshot(current => ({
        ...current,
        components: current.components.filter(component => component.id !== item.id),
      }));
      setNotice('Komponen gaji berhasil dihapus.');
      await refresh();
    } catch (err) {
      setListError(err.message || 'Gagal menghapus komponen gaji.');
    } finally {
      setSaving(false);
    }
  }


  async function refreshPtkp() {
    setPtkpLoading(true);
    setPtkpError('');
    try {
      const data = await api('/api/payroll-settings');
      const values = {};
      (Array.isArray(data?.settings) ? data.settings : []).forEach(setting => {
        if (String(setting.key).startsWith('ptkp_')) values[setting.key] = setting.value;
      });
      const overtime = {};
      (Array.isArray(data?.settings) ? data.settings : []).forEach(setting => {
        if (String(setting.key).startsWith('overtime_point_') || String(setting.key).startsWith('overtime_kkb_point_') || String(setting.key).startsWith('overtime_rate_')) overtime[setting.key] = setting.value;
      });
      setOvertimePoints(overtime);
      setPtkpSettings(values);
      setTaxBrackets(Array.isArray(data?.tax_brackets) ? data.tax_brackets : []);
    } catch (err) {
      setPtkpError(err.message || 'Gagal memuat pengaturan PTKP.');
    } finally {
      setPtkpLoading(false);
    }
  }

  useEffect(() => {
    if (canManage) void refreshPtkp();
  }, [canManage]);

  const ptkpRows = ['TK', 'K'].flatMap(status => [0, 1, 2, 3].map(dependents => ({
    status,
    dependents,
    key: `ptkp_${status.toLowerCase()}_${dependents}`,
  })));

  function openPtkpForm() {
    setPtkpForm(Object.fromEntries(ptkpRows.map(row => [row.key, String(Number(ptkpSettings[row.key] ?? 0))])));
    setBracketForm(taxBrackets.map(bracket => ({
      upper_amount: String(Number(bracket.upper_amount ?? 0)),
      rate: String(Number(bracket.rate ?? 0)),
    })));
    setPtkpError('');
    setPtkpNotice('');
    setPtkpModalOpen(true);
  }

  async function submitPtkpForm(event) {
    event.preventDefault();
    if (ptkpSaving) return;
    const values = {};
    for (const row of ptkpRows) {
      const value = Number(ptkpForm[row.key]);
      if (!Number.isFinite(value) || value < 0) {
        setPtkpError('Semua nilai PTKP harus berupa angka nol atau lebih.');
        return;
      }
      values[row.key] = value;
    }
    if (!bracketForm.length) {
      setPtkpError('Minimal harus ada satu lapisan tarif pajak.');
      return;
    }
    let previousUpper = 0;
    const brackets = [];
    for (let index = 0; index < bracketForm.length; index += 1) {
      const upper = Number(bracketForm[index].upper_amount);
      const rate = Number(bracketForm[index].rate);
      if (!Number.isFinite(upper) || upper <= previousUpper || !Number.isFinite(rate) || rate < 0 || rate > 100) {
        setPtkpError(`Periksa rentang dan tarif lapisan ${index + 1}. Batas atas harus lebih besar dari batas bawah dan tarif 0–100%.`);
        return;
      }
      brackets.push({ lower_amount: previousUpper, upper_amount: upper, rate });
      previousUpper = upper;
    }
    setPtkpSaving(true);
    setPtkpError('');
    try {
      const data = await api('/api/payroll-settings', { method: 'PUT', body: { settings: values, tax_brackets: brackets } });
      const updated = {};
      (Array.isArray(data?.settings) ? data.settings : []).forEach(setting => {
        if (String(setting.key).startsWith('ptkp_')) updated[setting.key] = setting.value;
      });
      setPtkpSettings(updated);
      setTaxBrackets(Array.isArray(data?.tax_brackets) ? data.tax_brackets : brackets);
      setPtkpModalOpen(false);
      setPtkpNotice('Pengaturan PTKP berhasil disimpan.');
    } catch (err) {
      setPtkpError(err.message || 'Gagal menyimpan pengaturan PTKP.');
    } finally {
      setPtkpSaving(false);
    }
  }

  function addTaxBracket() {
    const previousUpper = bracketForm.length ? Number(bracketForm[bracketForm.length - 1].upper_amount || 0) : 0;
    setBracketForm(current => [...current, { upper_amount: String(previousUpper + 60000000), rate: '5' }]);
  }

  async function submitOvertime(event) {
    event.preventDefault();
    if (overtimeSaving) return;
    const values = {};
    let previous = 0;
    for (const time of OVERTIME_SLOTS) {
      const key = overtimeKey(time);
      const raw = overtimeForm[key];
      const points = Number(raw);
      if (raw === '' || !Number.isFinite(points) || points <= previous || points > 100) {
        setOvertimeError('Poin tiap jam harus berupa angka positif dan naik dari jam sebelumnya.');
        return;
      }
      values[key] = points;
      previous = points;
    }
    for (const time of KKB_OVERTIME_SLOTS) {
      const key = kkbOvertimeKey(time);
      const raw = overtimeForm[key];
      const points = Number(raw);
      if (raw === '' || !Number.isFinite(points) || points < 0 || points > 100) {
        setOvertimeError('Poin lembur KKB harus berupa angka 0 sampai 100.');
        return;
      }
      values[key] = points;
    }
    for (const company of OVERTIME_COMPANIES) {
      const raw = overtimeForm[company.key];
      const rate = Number(raw);
      if (raw === '' || !Number.isFinite(rate) || rate < 0 || rate > 99999999999) {
        setOvertimeError(`Tarif lembur ${company.label} harus berupa nominal rupiah yang valid.`);
        return;
      }
      values[company.key] = rate;
    }
    setOvertimeSaving(true);
    setOvertimeError('');
    setOvertimeNotice('');
    try {
      const data = await api('/api/payroll-settings', { method: 'PUT', body: { settings: values } });
      const updated = {};
      (Array.isArray(data?.settings) ? data.settings : []).forEach(setting => {
        if (String(setting.key).startsWith('overtime_point_') || String(setting.key).startsWith('overtime_kkb_point_') || String(setting.key).startsWith('overtime_rate_')) updated[setting.key] = setting.value;
      });
      setOvertimePoints(updated);
      setOvertimeEditing(false);
      setOvertimeNotice('Tarif dan poin lembur berhasil disimpan.');
    } catch (err) {
      setOvertimeError(err.message || 'Gagal menyimpan poin lembur.');
    } finally {
      setOvertimeSaving(false);
    }
  }

  return <main className="attendance-today-page">
    <header className="attendance-today-heading">
      <div><span className="attendance-eyebrow">PAYROLL</span><h1>Komponen Gaji</h1><p>Komponen pendapatan dan potongan yang dipakai pada perhitungan gaji.</p></div>
      {canManage && <button className="attendance-primary" disabled={saving || loading || !snapshot.role} onClick={openCreateForm}>Tambah Komponen Gaji</button>}
    </header>
    <div className="salary-list-tabs" role="tablist" aria-label="Jenis penggajian">
      {[
        ['Tetap', 'Pegawai Tetap'],
        ['Kontrak', 'Pegawai Kontrak'],
        ['Magang', 'Pegawai Magang'],
      ].map(([group, label]) => {
        const active = group === 'Kontrak' ? activePayrollGroup.startsWith('Kontrak') : activePayrollGroup === group;
        return <button key={group} type="button" role="tab" aria-selected={active} className={active ? 'is-active' : ''} onClick={() => setActivePayrollGroup(group === 'Kontrak' ? activePayrollGroup.startsWith('Kontrak') ? activePayrollGroup : 'Kontrak 1 Tahun' : group)}>{label}</button>;
      })}
    </div>
    {activePayrollGroup.startsWith('Kontrak') && <div className="salary-list-contract-tabs" role="group" aria-label="Durasi kontrak">
      {['Kontrak 1 Tahun', 'Kontrak 3 Bulan'].map(duration => <button key={duration} type="button" aria-pressed={activePayrollGroup === duration} className={activePayrollGroup === duration ? 'is-active' : ''} onClick={() => setActivePayrollGroup(duration)}>{duration.replace('Kontrak ', '')}</button>)}
    </div>}
    <section className="attendance-summary">
      <div><span>Komponen pendapatan</span><strong>{earnings.length}</strong></div>
      <div><span>Komponen potongan</span><strong>{deductions.length}</strong></div>
      <div><span>Total komponen</span><strong>{groupComponents.length}</strong></div>
    </section>
    <section className="attendance-card">
      {notice && <p role="status" className="attendance-review-note">{notice}</p>}
      {listError && <div className="attendance-tolerance-error"><p role="alert">{listError}</p><button type="button" className="btn" disabled={saving || loading} onClick={refresh}>Muat ulang</button></div>}
      <div className="attendance-card-heading">
        <div><h2>Daftar komponen · {activePayrollGroup}</h2><p>{rows.length} dari {groupComponents.length} komponen</p></div>
        <label className="attendance-search"><span aria-hidden="true">⌕</span><input aria-label="Cari komponen gaji" placeholder="Cari nama, tipe, atau status" value={query} onChange={event => setQuery(event.target.value)} /></label>
      </div>
      <div className="attendance-table-scroll"><table className="attendance-table salary-component-table">
        <thead><tr>
          <th rowSpan="2">Komponen</th>
          <th rowSpan="2">Tipe</th>
          <th colSpan="3" className="salary-amount-heading">Besaran</th>
          <th rowSpan="2">Kena pajak</th>
          <th rowSpan="2">Jumlah</th>
          <th rowSpan="2">Status</th>
          {canManage && <th rowSpan="2">Aksi</th>}
        </tr><tr><th>Nominal Tetap</th><th>Weekday</th><th>Weekend</th></tr></thead>
        <tbody>{rows.map((item, index) => <tr key={item.id || item.name || index}>
          <td><strong>{item.name}</strong></td>
          <td><span className={'attendance-status ' + (item.type === 'Earning' ? 'attendance-status-ok' : 'attendance-status-wait')}>{item.type === 'Earning' ? 'Pendapatan' : 'Potongan'}</span></td>
          <td>{item.calc === 'Persen' ? `${Number(item.value || 0)}%` : item.calc === 'Tetap' ? formatAmount(Number(item.value || 0)) : item.calc}</td>
          {['weekday', 'weekend'].map(dayType => <td key={dayType} className="salary-rate-cell">
            {['Workshop', 'Luar Kota', 'Luar Pulau'].map(location => item.daily_rates?.[location]?.[dayType] == null ? null : <div key={location}><span>{location}</span><strong>{formatAmount(Number(item.daily_rates[location][dayType]))}</strong></div>)}
            {!['Workshop', 'Luar Kota', 'Luar Pulau'].some(location => item.daily_rates?.[location]?.[dayType] != null) && '—'}
          </td>)}
          <td>{item.taxable || '—'}</td>
          <td><strong>{Number(item.employee_count ?? 0)}</strong> karyawan</td>
          <td><span className={'attendance-status ' + (item.status === 'Aktif' ? 'attendance-status-ok' : '')}>{item.status || '—'}</span></td>
          {canManage && <td><div className="attendance-row-actions">
            <button type="button" className="attendance-row-action attendance-row-action-neutral" disabled={saving || loading} onClick={() => openEditForm(item)}>Ubah</button>
            <button type="button" className="attendance-row-action attendance-row-action-danger" disabled={saving || loading} onClick={() => deleteComponent(item)}>Hapus</button>
          </div></td>}
        </tr>)}{!rows.length && <tr><td colSpan={canManage ? 9 : 8} className="attendance-empty">{loading ? 'Memuat komponen gaji…' : listError ? 'Daftar komponen tidak tersedia.' : query ? 'Tidak ada komponen yang cocok.' : 'Belum ada komponen gaji.'}</td></tr>}</tbody>
      </table></div>
      <footer className="attendance-card-footer">Komponen gaji bersifat konfigurasi simulasi. Pajak dan BPJS menggunakan nominal input; kebijakan resmi perlu divalidasi.</footer>
    </section>

    <section className="attendance-card">
      <div className="attendance-card-heading">
        <div><h2>Tarif Lembur</h2><p>TB dan KKB memiliki jadwal poin terpisah. Tarif rupiah diatur per perusahaan.</p></div>
        {canManage && !overtimeEditing && <button type="button" className="attendance-primary" disabled={ptkpLoading} onClick={() => { setOvertimeForm(Object.fromEntries([...OVERTIME_SLOTS.map(time => [overtimeKey(time), String(Number(overtimePoints[overtimeKey(time)] ?? 0))]), ...KKB_OVERTIME_SLOTS.map(time => [kkbOvertimeKey(time), String(Number(overtimePoints[kkbOvertimeKey(time)] ?? 0))]), ...OVERTIME_COMPANIES.map(company => [company.key, overtimePoints[company.key] == null ? '' : String(Number(overtimePoints[company.key]))])])); setOvertimeError(''); setOvertimeEditing(true); }}>Atur Tarif Lembur</button>}
      </div>
      {overtimeNotice && <p role="status" className="attendance-review-note">{overtimeNotice}</p>}
      {overtimeError && <p role="alert" className="attendance-tolerance-error">{overtimeError}</p>}
      <form onSubmit={submitOvertime}>
        <div className="salary-overtime-rates">
          {OVERTIME_COMPANIES.map(company => <label className="salary-overtime-rate" key={company.key}>
            <span>Tarif {company.label} per poin</span>
            {overtimeEditing ? <input className="input" aria-label={`Tarif lembur ${company.label} per poin`} type="number" min="0" max="99999999999" step="0.01" required value={overtimeForm[company.key] ?? ''} onChange={event => setOvertimeForm(current => ({ ...current, [company.key]: event.target.value }))} /> : <strong>{overtimePoints[company.key] == null ? 'Belum diatur' : formatAmount(Number(overtimePoints[company.key]))}</strong>}
          </label>)}
        </div>
        <p className="salary-overtime-hint">Nominal lembur = poin waktu pulang × tarif per poin sesuai perusahaan.</p>
        <div className="salary-overtime-tables"><div><h3>Poin lembur TB</h3><div className="attendance-table-scroll"><table className="attendance-table salary-overtime-table">
          <thead><tr><th>Absen pulang mulai</th><th>Sampai sebelum</th><th>Poin lembur</th></tr></thead>
          <tbody><tr><td>Sebelum 20:00</td><td>20:00</td><td>0</td></tr>{OVERTIME_SLOTS.map((time, index) => <tr key={time}>
            <td>{time}</td><td>{OVERTIME_SLOTS[index + 1] || '24:00'}</td>
            <td>{overtimeEditing ? <input className="input" aria-label={`Poin lembur mulai ${time}`} type="number" min="0.01" max="100" step="0.01" required value={overtimeForm[overtimeKey(time)] ?? ''} onChange={event => setOvertimeForm(current => ({ ...current, [overtimeKey(time)]: event.target.value }))} /> : overtimePoints[overtimeKey(time)] === undefined ? (ptkpLoading ? 'Memuat...' : 'Belum diatur') : Number(overtimePoints[overtimeKey(time)]).toLocaleString('id-ID')}</td>
          </tr>)}</tbody>
        </table></div></div>
        <div><h3>Poin lembur KKB</h3><div className="attendance-table-scroll"><table className="attendance-table salary-overtime-table">
          <thead><tr><th>Absen pulang</th><th>Poin lembur</th></tr></thead>
          <tbody><tr><td>Sebelum 17:00</td><td>0</td></tr>{KKB_OVERTIME_SLOTS.map(time => <tr key={time}>
            <td>{time}</td>
            <td>{overtimeEditing ? <input className="input" aria-label={`Poin lembur KKB pada ${time}`} type="number" min="0" max="100" step="0.01" required value={overtimeForm[kkbOvertimeKey(time)] ?? ''} onChange={event => setOvertimeForm(current => ({ ...current, [kkbOvertimeKey(time)]: event.target.value }))} /> : overtimePoints[kkbOvertimeKey(time)] === undefined ? (ptkpLoading ? 'Memuat...' : 'Belum diatur') : Number(overtimePoints[kkbOvertimeKey(time)]).toLocaleString('id-ID')}</td>
          </tr>)}</tbody>
        </table></div></div></div>
        {overtimeEditing && <div className="salary-overtime-actions"><button type="button" className="btn" disabled={overtimeSaving} onClick={() => setOvertimeEditing(false)}>Batal</button><button type="submit" className="btn primary" disabled={overtimeSaving}>{overtimeSaving ? 'Menyimpan...' : 'Simpan Tarif Lembur'}</button></div>}
      </form>
    </section>

    <section className="attendance-card">
      <div className="attendance-card-heading">
        <div><h2>Pengaturan PTKP &amp; Tarif Pajak</h2><p>Nilai PTKP tahunan dan lapisan tarif progresif yang dapat disesuaikan.</p></div>
        {canManage && <button type="button" className="attendance-primary" disabled={ptkpLoading || ptkpSaving} onClick={openPtkpForm}>Atur PTKP</button>}
      </div>
      {ptkpNotice && <p role="status" className="attendance-review-note">{ptkpNotice}</p>}
      {ptkpError && <p role="alert" className="attendance-tolerance-error">{ptkpError}</p>}
      <h3>Nilai PTKP</h3>
      <div className="attendance-table-scroll"><table className="attendance-table">
        <thead><tr><th>Status PTKP</th><th>Jumlah tanggungan</th><th>Nilai per tahun</th></tr></thead>
        <tbody>{ptkpRows.map(row => <tr key={row.key}>
          <td><strong>{row.status}/{row.dependents}</strong></td>
          <td>{row.dependents} orang</td>
          <td>{ptkpSettings[row.key] === undefined ? (ptkpLoading ? 'Memuat…' : 'Belum diatur') : formatAmount(Number(ptkpSettings[row.key]))}</td>
        </tr>)}</tbody>
      </table></div>
      <h3 style={{ marginTop: '24px' }}>Lapisan tarif progresif</h3>
      <div className="attendance-table-scroll"><table className="attendance-table">
        <thead><tr><th>Lapisan</th><th>Rentang PKP tahunan</th><th>Tarif</th></tr></thead>
        <tbody>{taxBrackets.map((bracket, index) => <tr key={bracket.id || index}>
          <td><strong>{index + 1}</strong></td>
          <td>{formatAmount(Number(bracket.lower_amount))} – {formatAmount(Number(bracket.upper_amount))}</td>
          <td>{Number(bracket.rate)}%</td>
        </tr>)}{!taxBrackets.length && <tr><td colSpan="3" className="attendance-empty">{ptkpLoading ? 'Memuat lapisan tarif…' : 'Belum ada lapisan tarif.'}</td></tr>}</tbody>
      </table></div>
      {!canManage && <footer className="attendance-card-footer">Hubungi Admin atau HRD untuk mengubah nilai PTKP.</footer>}
    </section>

    {modalOpen && <div className="modalback" onClick={e => { if (e.target === e.currentTarget && !saving) setModalOpen(false); }}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="salaryCompModalTitle">
        <div className="modal-head">
          <h2 id="salaryCompModalTitle">{form.id ? 'Ubah Komponen Gaji' : 'Tambah Komponen Gaji'}</h2>
          <button type="button" className="btn" onClick={() => !saving && setModalOpen(false)}>Tutup</button>
        </div>
        <form onSubmit={submitForm}>
          <div className="salary-group-tabs" role="tablist" aria-label="Jenis penggajian">
            {[
              ['Tetap', 'Pegawai Tetap'],
              ['Kontrak', 'Pegawai Kontrak'],
              ['Magang', 'Pegawai Magang'],
            ].map(([group, label]) => {
              const active = group === 'Kontrak' ? form.payroll_group.startsWith('Kontrak') : form.payroll_group === group;
              return <button key={group} type="button" role="tab" aria-selected={active} className={active ? 'is-active' : ''} onClick={() => setForm({ ...form, payroll_group: group === 'Kontrak' ? 'Kontrak 1 Tahun' : group })}>{label}</button>;
            })}
          </div>
          {form.payroll_group.startsWith('Kontrak') && <div className="salary-contract-tabs" role="group" aria-label="Durasi kontrak">
            {['Kontrak 1 Tahun', 'Kontrak 3 Bulan'].map(duration => <button key={duration} type="button" aria-pressed={form.payroll_group === duration} className={form.payroll_group === duration ? 'is-active' : ''} onClick={() => setForm({ ...form, payroll_group: duration })}>{duration.replace('Kontrak ', '')}</button>)}
          </div>}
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
            {(form.calc === 'Tetap' || form.calc === 'Persen') && <label className="field">
              <span>{form.calc === 'Persen' ? 'Besaran (%)' : 'Besaran (Rp)'}</span>
              <input className="input" type="number" min="0" max={form.calc === 'Persen' ? 100 : 999999999} step="0.01" required={form.calc === 'Persen'} value={form.value} onChange={e => setForm({ ...form, value: e.target.value })} />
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
          </div>
          {form.calc === 'Tetap' && <section className="salary-daily-rates">
            <h3>Tarif harian</h3>
            <div className="salary-daily-rates-grid">
              {Object.entries(form.daily_rates).map(([location, rates]) => <div className="salary-daily-rate-row" key={location}>
                <strong>{location}</strong>
                {['weekday', 'weekend'].map(dayType => <label key={dayType}>
                  <span>{dayType === 'weekday' ? 'Weekday (Rp)' : 'Weekend (Rp)'}</span>
                  <input type="number" min="0" max={dayType === 'weekend' ? 1999999998 : 999999999} step="0.01" disabled={dayType === 'weekend'} value={dayType === 'weekend' ? rates.weekday === '' ? '' : String(Number(rates.weekday) * 2) : rates.weekday} onChange={event => setForm(current => ({ ...current, daily_rates: { ...current.daily_rates, [location]: { ...current.daily_rates[location], weekday: event.target.value } } }))} />
                </label>)}
              </div>)}
            </div>
          </section>}
          {error && <div className="notice warning" style={{ marginTop: '12px' }}>{error}</div>}
          <div className="modal-foot">
            <button type="button" className="btn" disabled={saving} onClick={() => setModalOpen(false)}>Batal</button>
            <button type="submit" className="btn primary" disabled={saving}>{saving ? 'Menyimpan...' : 'Simpan Komponen'}</button>
          </div>
        </form>
      </div>
    </div>}

    {ptkpModalOpen && <div className="modalback" onClick={event => { if (event.target === event.currentTarget && !ptkpSaving) setPtkpModalOpen(false); }}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="ptkpModalTitle">
        <div className="modal-head">
          <h2 id="ptkpModalTitle">Atur Nilai PTKP</h2>
          <button type="button" className="btn" disabled={ptkpSaving} onClick={() => setPtkpModalOpen(false)}>Tutup</button>
        </div>
        <form onSubmit={submitPtkpForm}>
          <p className="attendance-card-footer">Atur nilai PTKP tahunan untuk setiap status, lalu tentukan batas PKP dan tarif pada setiap lapisan.</p>
          <h3>Nilai PTKP per tahun</h3>
          <div className="formgrid">
            {ptkpRows.map(row => <label className="field" key={row.key}>
              <span>PTKP {row.status}/{row.dependents} (Rp/tahun)</span>
              <input className="input" type="number" min="0" max="99999999999" step="1" required value={ptkpForm[row.key] ?? ''} onChange={event => setPtkpForm(current => ({ ...current, [row.key]: event.target.value }))} />
            </label>)}
          </div>
          <div className="attendance-card-heading" style={{ marginTop: '24px' }}>
            <div><h3>Lapisan tarif progresif</h3><p>Batas bawah tiap lapisan mengikuti batas atas lapisan sebelumnya.</p></div>
            <button type="button" className="btn" onClick={addTaxBracket}>Tambah Lapisan</button>
          </div>
          <div className="attendance-table-scroll"><table className="attendance-table">
            <thead><tr><th>Lapisan</th><th>Dari (Rp)</th><th>Sampai (Rp)</th><th>Tarif (%)</th><th>Aksi</th></tr></thead>
            <tbody>{bracketForm.map((bracket, index) => {
              const lower = index === 0 ? 0 : Number(bracketForm[index - 1].upper_amount || 0);
              return <tr key={index}>
                <td>{index + 1}</td>
                <td>{formatAmount(lower)}</td>
                <td><input className="input" aria-label={`Batas atas lapisan ${index + 1}`} type="number" min={lower + 1} step="1" required value={bracket.upper_amount} onChange={event => setBracketForm(current => current.map((item, itemIndex) => itemIndex === index ? { ...item, upper_amount: event.target.value } : item))} /></td>
                <td><input className="input" aria-label={`Tarif lapisan ${index + 1}`} type="number" min="0" max="100" step="0.01" required value={bracket.rate} onChange={event => setBracketForm(current => current.map((item, itemIndex) => itemIndex === index ? { ...item, rate: event.target.value } : item))} /></td>
                <td><button type="button" className="attendance-row-action attendance-row-action-danger" disabled={bracketForm.length <= 1} onClick={() => setBracketForm(current => current.filter((_, itemIndex) => itemIndex !== index))}>Hapus</button></td>
              </tr>;
            })}</tbody>
          </table></div>
          {ptkpError && <div className="notice warning" style={{ marginTop: '12px' }}>{ptkpError}</div>}
          <div className="modal-foot">
            <button type="button" className="btn" disabled={ptkpSaving} onClick={() => setPtkpModalOpen(false)}>Batal</button>
            <button type="submit" className="btn primary" disabled={ptkpSaving}>{ptkpSaving ? 'Menyimpan...' : 'Simpan PTKP'}</button>
          </div>
        </form>
      </div>
    </div>}
  </main>;
}
