import { useEffect, useMemo, useState } from 'react';
import { api } from '../api';
import './employee-salary-components.css';

const payrollGroupFor = employee => employee.employment_type === 'Kontrak'
  ? ['Kontrak 1 Tahun', 'Kontrak 3 Bulan'].includes(employee.payroll_scheme) ? employee.payroll_scheme : null
  : employee.employment_type;
const money = value => `Rp ${new Intl.NumberFormat('id-ID').format(Number(value || 0))}`;
const rateDetails = (component, dayType) => {
  const locations = ['Workshop', 'Luar Kota', 'Luar Pulau'];
  const rates = locations.filter(location => component.daily_rates?.[location]?.[dayType] != null);
  return rates.length ? rates.map(location => <div key={location}><span>{location}</span><strong>{money(component.daily_rates[location][dayType])}</strong></div>) : '—';
};

export default function EmployeeSalaryComponents({ userRole }) {
  const [employees, setEmployees] = useState([]);
  const [components, setComponents] = useState([]);
  const [ptkpSettings, setPtkpSettings] = useState({});
  const [query, setQuery] = useState('');
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [baseSalary, setBaseSalary] = useState('0');
  const [selectedComponents, setSelectedComponents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const canManage = ['admin', 'hrd'].includes(userRole || window.userRole);

  async function load() {
    setLoading(true);
    setError('');
    try {
      const [data, payrollSettings] = await Promise.all([
        api('/api/salary'),
        api('/api/payroll-settings'),
      ]);
      setEmployees(data.active_employees || []);
      setComponents((data.components || []).filter(component => component.status === 'Aktif'));
      setPtkpSettings(Object.fromEntries((payrollSettings.settings || [])
        .filter(setting => String(setting.key).startsWith('ptkp_'))
        .map(setting => [setting.key, Number(setting.value || 0)])));
    } catch (failure) {
      setError(failure.message || 'Data gaji karyawan gagal dimuat.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, []);

  const visibleEmployees = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase('id-ID');
    if (!needle) return employees;
    return employees.filter(employee => [employee.code, employee.name, employee.position]
      .some(value => String(value || '').toLocaleLowerCase('id-ID').includes(needle)));
  }, [employees, query]);
  const selectedSet = useMemo(() => new Set(selectedComponents), [selectedComponents]);
  const selectedGroup = selectedEmployee ? payrollGroupFor(selectedEmployee) : null;
  const eligibleComponents = components.filter(component => component.payroll_group === selectedGroup);
  const selectedPtkp = useMemo(() => {
    const match = String(selectedEmployee?.ptkp || '').toUpperCase().replace(/\s/g, '').match(/^(TK|K)\/?([0-3])$/);
    if (!match) return null;
    const code = `${match[1]}/${match[2]}`;
    const key = `ptkp_${match[1].toLowerCase()}_${match[2]}`;
    return { code, amount: ptkpSettings[key] };
  }, [selectedEmployee, ptkpSettings]);

  function editEmployee(employee) {
    setSelectedEmployee(employee);
    setBaseSalary(String(Number(employee.base_salary || 0)));
    setSelectedComponents(components.filter(component => component.payroll_group === payrollGroupFor(employee) &&
      Array.isArray(component.employee_ids) && component.employee_ids.some(id => String(id) === String(employee.id))
    ).map(component => Number(component.id)));
    setError('');
    setNotice('');
  }

  function toggle(componentId) {
    setSelectedComponents(current => current.includes(componentId)
      ? current.filter(id => id !== componentId)
      : [...current, componentId]);
  }

  async function save() {
    if (!selectedEmployee || !selectedGroup || saving) return;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const baseSalaryComponent = eligibleComponents.find(component => component.calc === 'Gaji Pokok');
      const baseSalarySelected = baseSalaryComponent && selectedSet.has(Number(baseSalaryComponent.id));
      const salaryValue = baseSalarySelected ? Number(baseSalary) : 0;
      if (baseSalarySelected && (String(baseSalary).trim() === '' || !Number.isSafeInteger(salaryValue) || salaryValue < 0)) {
        throw new Error('Gaji pokok harus berupa angka rupiah nol atau lebih.');
      }
      if (baseSalaryComponent) {
        await api(`/api/salary-employees/${selectedEmployee.id}/base-salary`, {
          method: 'PUT',
          body: { base_salary: salaryValue },
        });
      }
      for (const component of components) {
        const assigned = Array.isArray(component.employee_ids) ? component.employee_ids.map(Number) : [];
        const shouldAssign = component.payroll_group === selectedGroup && selectedSet.has(Number(component.id));
        const isAssigned = assigned.includes(Number(selectedEmployee.id));
        if (shouldAssign === isAssigned) continue;
        const employeeIds = shouldAssign
          ? [...new Set([...assigned, Number(selectedEmployee.id)])]
          : assigned.filter(id => id !== Number(selectedEmployee.id));
        await api('/api/salary-components/' + component.id, {
          method: 'PUT',
          body: {
            name: component.name,
            type: component.type,
            calc: component.calc,
            payroll_group: component.payroll_group,
            value: Number(component.value || 0),
            daily_rates: component.daily_rates,
            taxable: component.taxable || '—',
            status: component.status,
            employee_ids: employeeIds,
          },
        });
      }
      setSelectedEmployee(null);
      setNotice(`Komponen gaji ${selectedEmployee.name} berhasil diperbarui.`);
      await load();
    } catch (failure) {
      setError(failure.message || 'Komponen gaji karyawan gagal disimpan.');
      await load();
    } finally {
      setSaving(false);
    }
  }

  function assignedNames(employee) {
    return components.filter(component => component.payroll_group === payrollGroupFor(employee) &&
      Array.isArray(component.employee_ids) && component.employee_ids.some(id => String(id) === String(employee.id))
    ).map(component => component.name);
  }

  if (!canManage) return <main className="attendance-today-page"><section className="attendance-card"><p role="alert">Hanya Admin dan HRD yang dapat mengatur komponen gaji karyawan.</p></section></main>;

  return <main className="attendance-today-page">
    <header className="attendance-today-heading">
      <div><span className="attendance-eyebrow">PAYROLL</span><h1>Gaji Karyawan</h1><p>Atur komponen gaji untuk setiap karyawan.</p></div>
    </header>
    <section className="attendance-card">
      {error && !selectedEmployee && <p className="attendance-tolerance-error" role="alert">{error}</p>}
      {notice && <p className="attendance-review-note" role="status">{notice}</p>}
      <div className="attendance-card-heading">
        <div><h2>Daftar karyawan</h2><p>{visibleEmployees.length} dari {employees.length} karyawan aktif</p></div>
        <label className="attendance-search"><span aria-hidden="true">⌕</span><input aria-label="Cari karyawan" placeholder="Cari nama, kode, atau jabatan" value={query} onChange={event => setQuery(event.target.value)} /></label>
      </div>
      <div className="attendance-table-scroll"><table className="attendance-table">
        <thead><tr><th>Kode karyawan</th><th>Nama</th><th>Jabatan</th><th>Jenis penggajian</th><th>Gaji pokok</th><th>Komponen tambahan</th><th>Aksi</th></tr></thead>
        <tbody>
          {visibleEmployees.map(employee => {
            const names = assignedNames(employee);
            return <tr key={employee.id}>
              <td>{employee.code || '—'}</td>
              <td><strong>{employee.name}</strong></td>
              <td>{employee.position || '—'}</td>
              <td>{payrollGroupFor(employee) || 'Tipe kontrak belum diatur'}</td>
              <td><strong>Rp {new Intl.NumberFormat('id-ID').format(Number(employee.base_salary || 0))}</strong></td>
              <td>{names.length ? names.join(', ') : <span className="attendance-muted">Belum ditetapkan</span>}</td>
              <td><button className="attendance-row-action attendance-row-action-neutral" type="button" disabled={loading || saving} onClick={() => editEmployee(employee)}>Atur komponen</button></td>
            </tr>;
          })}
          {!visibleEmployees.length && <tr><td colSpan="7" className="attendance-empty">{loading ? 'Memuat karyawan…' : query ? 'Tidak ada karyawan yang cocok.' : 'Belum ada karyawan aktif.'}</td></tr>}
        </tbody>
      </table></div>
    </section>

    {selectedEmployee && <div className="modalback" onClick={event => { if (event.target === event.currentTarget && !saving) setSelectedEmployee(null); }}>
      <section className="modal employee-salary-modal" role="dialog" aria-modal="true" aria-labelledby="employee-salary-title">
        <div className="modal-head"><div><h2 id="employee-salary-title">Komponen Gaji Karyawan</h2><p>{selectedEmployee.code} · {selectedEmployee.name} · {selectedGroup || 'Tipe kontrak belum diatur'}</p></div><button type="button" className="btn" disabled={saving} onClick={() => setSelectedEmployee(null)}>Tutup</button></div>
        {error && <div className="notice warning" role="alert">{error}</div>}
        <div className="formgrid" style={{ marginBottom: '18px' }}>
          <label className="field">
            <span>PTKP (otomatis dari Direktori Karyawan)</span>
            <input className="input" type="text" readOnly value={selectedPtkp?.code || selectedEmployee.ptkp || 'Belum diatur'} />
          </label>
          <label className="field">
            <span>Nilai PTKP per tahun</span>
            <input className="input" type="text" readOnly value={selectedPtkp?.amount === undefined ? 'Nilai PTKP belum dikonfigurasi' : `Rp ${new Intl.NumberFormat('id-ID').format(selectedPtkp.amount)}`} />
          </label>
        </div>
        <div className="attendance-table-scroll"><table className="attendance-table employee-salary-component-table">
          <thead><tr><th>Diterapkan</th><th>Komponen</th><th>Tipe</th><th>Perhitungan</th><th>Nominal Tetap</th><th>Weekday</th><th>Weekend</th></tr></thead>
          <tbody>{eligibleComponents.map(component => <tr key={component.id}>
            <td><input aria-label={`Terapkan ${component.name}`} type="checkbox" checked={selectedSet.has(Number(component.id))} disabled={saving} onChange={() => toggle(Number(component.id))} /></td>
            <td>{component.name}</td><td>{component.type === 'Earning' ? 'Pendapatan' : 'Potongan'}</td><td>{component.calc}</td>
            <td>{component.calc === 'Gaji Pokok'
              ? selectedSet.has(Number(component.id))
                ? <input className="input" aria-label="Besaran gaji pokok per bulan" type="number" min="0" max="99999999999" step="1" required value={baseSalary} disabled={saving} onChange={event => setBaseSalary(event.target.value)} />
                : 'Rp 0'
              : component.calc === 'Persen' ? `${Number(component.value)}%` : component.calc === 'Tetap' ? `Rp ${new Intl.NumberFormat('id-ID').format(Number(component.value || 0))}` : '—'}</td>
            <td className="employee-salary-rate-cell">{rateDetails(component, 'weekday')}</td>
            <td className="employee-salary-rate-cell">{rateDetails(component, 'weekend')}</td>
          </tr>)}
          {!eligibleComponents.length && <tr><td colSpan="7" className="attendance-empty">{selectedGroup ? 'Belum ada komponen aktif untuk jenis penggajian ini.' : 'Atur tipe kontrak karyawan di Direktori Karyawan.'}</td></tr>}</tbody>
        </table></div>
        <div className="modal-foot"><button className="btn" type="button" disabled={saving} onClick={() => setSelectedEmployee(null)}>Batal</button><button className="btn primary" type="button" disabled={saving || !selectedGroup} onClick={save}>{saving ? 'Menyimpan…' : 'Simpan'}</button></div>
      </section>
    </div>}
  </main>;
}
