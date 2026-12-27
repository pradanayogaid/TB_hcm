import { useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../api';
import './salary-calc.css';

const LOCATIONS = [
  { name: 'Workshop', code: 'WS' },
  { name: 'Luar Kota', code: 'LK' },
  { name: 'Luar Pulau', code: 'LP' },
];
const ALLOWANCES = ['Tunjangan Makan', 'Tunjangan Sopir', 'Tunjangan Telpon'];
const COMPANIES = ['TB', 'KKB'];
const currency = amount => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(Number(amount || 0));
const nameKey = value => String(value || '').toLocaleLowerCase('id-ID').replace(/[^a-z0-9]/g, '');
const groupFor = employee => employee?.employment_type === 'Kontrak' ? employee.payroll_scheme : employee?.employment_type;
const dateKey = value => String(value || '').slice(0, 10);
const weekend = date => [0, 6].includes(new Date(`${dateKey(date)}T00:00:00`).getDay());
const aliases = {
  'Tunjangan Sopir': ['Tunjangan Sopir', 'Tunjangan Supir', 'SPR'],
  'Tunjangan Telpon': ['Tunjangan Telpon', 'Tunjangan Telepon'],
  'Tunjangan Lembur': ['Tunjangan Lembur', 'Lembur'],
};

function monthsBetween(start, end) {
  const months = [];
  const cursor = new Date(`${dateKey(start)}T00:00:00`);
  const last = new Date(`${dateKey(end)}T00:00:00`);
  cursor.setDate(1);
  last.setDate(1);
  while (cursor <= last) {
    months.push(`${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}`);
    cursor.setMonth(cursor.getMonth() + 1);
  }
  return months;
}

function matchesName(component, name) {
  return (aliases[name] || [name]).some(alias => nameKey(alias) === nameKey(component.name));
}

export default function SalaryCalc() {
  const [periods, setPeriods] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [components, setComponents] = useState([]);
  const [draft, setDraft] = useState({ periodId: '', type: '' });
  const [applied, setApplied] = useState({ periodId: '', type: '', employeeId: '' });
  const attendanceCache = useRef(new Map());
  const requestId = useRef(0);
  const [attendance, setAttendance] = useState({ attendances: [], daily_payroll_inputs: [] });
  const [overtimeRows, setOvertimeRows] = useState([]);
  const [includeBonus, setIncludeBonus] = useState(false);
  const [includeKasbon, setIncludeKasbon] = useState(false);
  const [bonusAmount, setBonusAmount] = useState('0');
  const [kasbonAmount, setKasbonAmount] = useState('0');
  const [loading, setLoading] = useState(true);
  const [loadingAttendance, setLoadingAttendance] = useState(false);
  const [error, setError] = useState('');
  const [issuedId, setIssuedId] = useState(null);
  const [issuing, setIssuing] = useState(false);
  const [issueMessage, setIssueMessage] = useState('');

  useEffect(() => {
    let active = true;
    api('/api/salary').then(data => {
      if (!active) return;
      setPeriods(data.periods || []);
      setEmployees(data.active_employees || []);
      setComponents((data.components || []).filter(item => item.status === 'Aktif'));
    }).catch(failure => { if (active) setError(failure.message || 'Data penggajian gagal dimuat.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const period = periods.find(item => String(item.id) === applied.periodId);
  const employee = employees.find(item => String(item.id) === applied.employeeId);
  const assigned = useMemo(() => employee ? components.filter(component =>
    component.payroll_group === groupFor(employee) && component.employee_ids?.some(id => String(id) === String(employee.id))
  ) : [], [components, employee]);
  const employeeChoices = employees.filter(item => item.employment_type === draft.type);
  const appliedChoices = employees.filter(item => item.employment_type === applied.type);
  const employeeIndex = appliedChoices.findIndex(item => String(item.id) === applied.employeeId);

  async function loadEmployee(periodId, type, employeeId) {
    setError('');
    const chosenPeriod = periods.find(item => String(item.id) === periodId);
    if (!chosenPeriod) {
      setError('Periode tidak ditemukan.');
      return;
    }
    const startDate = chosenPeriod.attendance_start_date
      || (chosenPeriod.year && chosenPeriod.month
        ? new Date(Number(chosenPeriod.year), Number(chosenPeriod.month) - 2, 26).toISOString().slice(0, 10)
        : '');
    const endDate = chosenPeriod.attendance_end_date
      || (chosenPeriod.year && chosenPeriod.month
        ? new Date(Number(chosenPeriod.year), Number(chosenPeriod.month) - 1, 25).toISOString().slice(0, 10)
        : '');
    if (!startDate || !endDate) {
      setError('Rentang tanggal absensi periode belum diatur.');
      return;
    }
    setLoadingAttendance(true);
    setAttendance({ attendances: [], daily_payroll_inputs: [] });
    setOvertimeRows([]);
    setIncludeBonus(false);
    setIncludeKasbon(false);
    setBonusAmount('0');
    setKasbonAmount('0');
    setApplied({ periodId: '', type: '', employeeId: '' });
    setIssuedId(null);
    setIssueMessage('');
    const currentRequest = ++requestId.current;
    try {
      let snapshotsPromise = attendanceCache.current.get(periodId);
      if (!snapshotsPromise) {
        snapshotsPromise = Promise.all(monthsBetween(startDate, endDate)
          .map(month => api(`/api/attendance?month=${encodeURIComponent(month)}`)));
        attendanceCache.current.set(periodId, snapshotsPromise);
        snapshotsPromise.catch(() => attendanceCache.current.delete(periodId));
      }
      const [snapshots, overtime, issued] = await Promise.all([
        snapshotsPromise,
        api(`/api/salary/overtime-calculation?period_id=${encodeURIComponent(periodId)}&employee_id=${encodeURIComponent(employeeId)}`).catch(() => ({ rows: [] })),
        api(`/api/issued-payslips?period_id=${encodeURIComponent(periodId)}`),
      ]);
      if (requestId.current !== currentRequest) return;
      const inPeriod = row => dateKey(row.date) >= dateKey(startDate)
        && dateKey(row.date) <= dateKey(endDate)
        && String(row.employee_id) === employeeId;
      const unique = key => [...new Map(snapshots.flatMap(snapshot => snapshot[key] || []).filter(inPeriod)
        .map(row => [String(row.id), row])).values()];
      const validAttendances = unique('attendances').filter(row => row.review_status === 'Valid' && row.clock_in && row.clock_out);
      const validDates = new Set(validAttendances.map(row => dateKey(row.date)));
      setAttendance({ attendances: validAttendances, daily_payroll_inputs: unique('daily_payroll_inputs').filter(row => validDates.has(dateKey(row.date))) });
      setOvertimeRows(Array.isArray(overtime?.rows) ? overtime.rows.filter(row => validDates.has(dateKey(row.date))) : []);
      setIncludeBonus(false);
      setIncludeKasbon(false);
      setBonusAmount('0');
      setKasbonAmount('0');
      setApplied({ periodId, type, employeeId });
      setIssuedId(issued.find(item => String(item.employee_id) === employeeId)?.id || null);
    } catch (failure) {
      if (requestId.current === currentRequest) setError(failure.message || 'Rekap absensi gagal dimuat.');
    } finally {
      if (requestId.current === currentRequest) setLoadingAttendance(false);
    }
  }

  function applyFilters() {
    if (!draft.periodId || !draft.type) {
      setError('Pilih periode dan tipe karyawan.');
      return;
    }
    if (!employeeChoices.length) {
      setError('Tidak ada karyawan aktif untuk tipe yang dipilih.');
      return;
    }
    attendanceCache.current.delete(draft.periodId);
    loadEmployee(draft.periodId, draft.type, String(employeeChoices[0].id));
  }

  function moveEmployee(step) {
    if (loadingAttendance || issuing || employeeIndex < 0) return;
    const next = appliedChoices[employeeIndex + step];
    if (next) loadEmployee(applied.periodId, applied.type, String(next.id));
  }

  function resetFilters() {
    ++requestId.current;
    setLoadingAttendance(false);
    setDraft({ periodId: '', type: '' });
    setApplied({ periodId: '', type: '', employeeId: '' });
    setAttendance({ attendances: [], daily_payroll_inputs: [] });
    setOvertimeRows([]);
    setIncludeBonus(false);
    setIncludeKasbon(false);
    setBonusAmount('0');
    setKasbonAmount('0');
    setError('');
    setIssuedId(null);
    setIssueMessage('');
  }

  const locationRows = LOCATIONS.map(location => {
    const days = attendance.attendances.filter(row => row.payroll_location === location.code);
    const component = assigned.find(item => matchesName(item, location.name))
      || assigned.find(item => item.daily_rates?.[location.name]?.weekday != null);
    const weekdayQty = days.filter(row => !weekend(row.date)).length;
    const weekendQty = days.length - weekdayQty;
    const weekdayRate = Number(component?.daily_rates?.[location.name]?.weekday || 0);
    const weekendRate = Number(component?.daily_rates?.[location.name]?.weekend || 0);
    return { name: location.name, weekdayQty, weekendQty, weekdayRate, weekendRate,
      total: weekdayQty * weekdayRate + weekendQty * weekendRate };
  });

  const allowanceRows = ALLOWANCES.map(name => {
    const component = assigned.find(item => matchesName(item, name));
    const qty = name === 'Tunjangan Makan'
      ? attendance.attendances.filter(row => row.clock_in).length
      : name === 'Tunjangan Sopir'
        ? attendance.daily_payroll_inputs.reduce((sum, row) => sum + Number(row.spr || 0), 0) : 0;
    const price = component?.calc === 'Tetap' ? Number(component.value || 0) : 0;
    return { name, qty, price, total: qty * price };
  });
  const companyRows = COMPANIES.map(name => {
    const component = assigned.find(item => matchesName(item, name));
    const qty = attendance.attendances.filter(row => row.company === name).length;
    const price = component?.calc === 'Tetap' ? Number(component.value || 0) : 0;
    return { name, qty, price, total: qty * price };
  });
  const usedIds = new Set([
    ...[...ALLOWANCES, 'Tunjangan Lembur', ...COMPANIES].flatMap(name => assigned.filter(item => matchesName(item, name)).map(item => item.id)),
  ]);
  const baseSalary = assigned.some(item => item.calc === 'Gaji Pokok') ? Number(employee?.base_salary || 0) : 0;
  const fixedRows = assigned.filter(item => item.calc === 'Tetap' && Number(item.value || 0) > 0 && !usedIds.has(item.id));
  const fixedEarnings = fixedRows.filter(item => item.type === 'Earning');
  const fixedDeductions = fixedRows.filter(item => item.type === 'Deduction');
  const fixedTotal = baseSalary + fixedEarnings.reduce((sum, item) => sum + Number(item.value || 0), 0);
  const deductionTotal = fixedDeductions.reduce((sum, item) => sum + Number(item.value || 0), 0);
  const locationTotal = locationRows.reduce((sum, row) => sum + row.total, 0);
  const allowanceTotal = allowanceRows.reduce((sum, row) => sum + row.total, 0);
  const companyTotal = companyRows.reduce((sum, row) => sum + row.total, 0);
  const overtimeTotal = overtimeRows.reduce((sum, row) => sum + Number(row.total || 0), 0);
  const appliedBonus = includeBonus ? Math.max(0, Number(bonusAmount || 0)) : 0;
  const appliedKasbon = includeKasbon ? Math.max(0, Number(kasbonAmount || 0)) : 0;
  const total = locationTotal + allowanceTotal + companyTotal + overtimeTotal + fixedTotal + appliedBonus - deductionTotal - appliedKasbon;

  const hasSelection = Boolean(period && employee);
  const attendedDays = attendance.attendances.length;
  const totalDeductions = deductionTotal + appliedKasbon;
  const currencyCompact = amount => currency(amount).replace(',00', '');
  const moneyCell = amount => <span className="salary-money">{currencyCompact(amount)}</span>;
  const sectionTitle = (eyebrow, title, detail) => <div className="salary-section-title"><span>{eyebrow}</span><div><h2>{title}</h2><p>{detail}</p></div></div>;

  async function issueSlip() {
    if (!period || !employee || issuedId || issuing) return;
    const earnings = [
      { name: 'Gaji Pokok', amount: fixedTotal },
      ...locationRows.map(row => ({ name: row.name, amount: row.total })),
      ...allowanceRows.map(row => ({ name: row.name, amount: row.total })),
      ...companyRows.map(row => ({ name: `Perusahaan ${row.name}`, amount: row.total })),
      ...overtimeRows.map(row => ({ name: `Lembur ${row.company || ''}`, amount: Number(row.total || 0) })),
      { name: 'Bonus', amount: appliedBonus },
    ].filter(line => line.amount > 0).map(line => ({ ...line, type: 'Earning', amount: Math.round(line.amount) }));
    const deductions = [
      ...fixedDeductions.map(item => ({ name: item.name, amount: Number(item.value || 0) })),
      { name: 'Kasbon', amount: appliedKasbon },
    ].filter(line => line.amount > 0).map(line => ({ ...line, type: 'Deduction', amount: Math.round(line.amount) }));
    if (earnings.length === 0) { setError('Belum ada pendapatan yang bisa diterbitkan sebagai slip gaji.'); return; }
    setIssuing(true); setError(''); setIssueMessage('');
    try {
      const result = await api('/api/issued-payslips', { method: 'POST', body: {
        payroll_period_id: period.id, employee_id: employee.id, lines: [...earnings, ...deductions],
      } });
      setIssuedId(result.id);
      setIssueMessage('Slip gaji berhasil diterbitkan dan tersimpan di database.');
    } catch (failure) { setError(failure.message || 'Slip gaji gagal diterbitkan.'); }
    finally { setIssuing(false); }
  }

  return <main className="salary-calc-page">
    <header className="salary-calc-hero">
      <div className="salary-calc-hero-copy"><span className="attendance-eyebrow">PAYROLL MANAGEMENT</span><h1>Perhitungan Gaji</h1><p>Rincian gaji, tunjangan, dan lembur karyawan berdasarkan periode terpilih.</p></div>
      {hasSelection && <div className="salary-calc-period-chip"><span>Periode penggajian</span><strong>{period.name}</strong></div>}
    </header>

    <section className="salary-calc-filter-card">
      <div className="salary-calc-filter-heading"><div className="salary-calc-step">01</div><div><h2>Pilih data perhitungan</h2><p>Pilih periode dan tipe karyawan sekali, lalu telusuri karyawan dengan tombol navigasi.</p></div></div>
      <div className="salary-calc-filter-fields">
        <label><span>Periode penggajian</span><select value={draft.periodId} onChange={event => setDraft(current => ({ ...current, periodId: event.target.value }))}><option value="">Pilih periode</option>{periods.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
        <label><span>Tipe karyawan</span><select value={draft.type} onChange={event => setDraft(current => ({ ...current, type: event.target.value }))}><option value="">Pilih tipe karyawan</option>{[...new Set(employees.map(item => item.employment_type).filter(Boolean))].map(type => <option key={type} value={type}>{type}</option>)}</select></label>
        <div className="salary-calc-filter-actions"><button type="button" className="attendance-secondary" disabled={issuing} onClick={resetFilters}>Reset</button><button type="button" className="attendance-primary salary-calc-apply" disabled={loading || loadingAttendance || issuing} onClick={applyFilters}>{loadingAttendance ? 'Menghitung…' : 'Terapkan'}</button></div>
      </div>
      {error && <p className="salary-calc-error" role="alert">{error}</p>}
      {loading && <p className="salary-calc-loading">Memuat data payroll…</p>}
    </section>

    {loadingAttendance && <section className="salary-calc-loading-panel" role="status"><span className="salary-calc-spinner"/><div><strong>Menghitung rincian payroll</strong><p>Data absensi, tunjangan, dan lembur sedang dimuat.</p></div></section>}
    {!hasSelection && !loading && !loadingAttendance && <section className="salary-calc-empty-state"><div className="salary-calc-empty-icon">₨</div><h2>Mulai perhitungan gaji</h2><p>Pilih periode dan tipe karyawan. Karyawan pertama akan tampil setelah kamu menekan Terapkan.</p></section>}

    {hasSelection && <>
      <section className="salary-calc-employee-banner"><div className="salary-calc-avatar">{employee.name?.trim()?.[0]?.toUpperCase() || 'K'}</div><div className="salary-calc-employee-info"><span>KARYAWAN {employeeIndex + 1} DARI {appliedChoices.length}</span><h2>{employee.name}</h2><p>{employee.code} <i>·</i> {groupFor(employee) || 'Tipe belum diatur'} <i>·</i> {period.name}</p></div><div className="salary-calc-days"><strong>{attendedDays}</strong><span>hari tercatat</span></div><nav className="salary-calc-employee-nav" aria-label="Navigasi karyawan"><button type="button" className="attendance-secondary" disabled={employeeIndex <= 0 || loadingAttendance || issuing} onClick={() => moveEmployee(-1)}>← Sebelumnya</button><button type="button" className="attendance-secondary" disabled={employeeIndex >= appliedChoices.length - 1 || loadingAttendance || issuing} onClick={() => moveEmployee(1)}>Berikutnya →</button></nav></section>
      <section className="salary-calc-totals">
        <article className="salary-total-card salary-total-primary"><span>Total diterima sebelum potongan</span><strong>{currencyCompact(total + totalDeductions)}</strong><small>Akumulasi pendapatan pada periode ini</small></article>
        <article className="salary-total-card"><span>Total tunjangan</span><strong>{currencyCompact(allowanceTotal + overtimeTotal)}</strong><small>Tunjangan reguler dan lembur</small></article>
        <article className="salary-total-card"><span>Total potongan</span><strong>{currencyCompact(totalDeductions)}</strong><small>Potongan tetap yang diterapkan</small></article>
        <article className="salary-total-card salary-total-net"><span>Estimasi gaji bersih</span><strong>{currencyCompact(total)}</strong><small>Setelah potongan tetap</small></article>
      </section>

      <div className="salary-calc-detail-heading"><div><span>02</span><div><h2>Rincian perhitungan</h2><p>Komponen di bawah dihitung dari data dan pengaturan payroll karyawan.</p></div></div><span className="salary-calc-component-count">{assigned.length} komponen diterapkan</span></div>
      <section className="salary-calc-detail-grid">
        <article className="salary-detail-card salary-detail-location">
          {sectionTitle('BERDASARKAN KEHADIRAN','Lokasi','Tarif weekday dan weekend sesuai lokasi kerja.')}
          <div className="salary-calc-table-wrap"><table className="salary-calc-table"><thead><tr><th>Lokasi</th><th>Qty weekday</th><th>Harga weekday</th><th>Qty weekend</th><th>Harga weekend</th><th className="is-number">Total</th></tr></thead><tbody>{locationRows.map(row=><tr key={row.name}><td><strong>{row.name}</strong></td><td>{row.weekdayQty}</td><td>{moneyCell(row.weekdayRate)}</td><td>{row.weekendQty}</td><td>{moneyCell(row.weekendRate)}</td><td className="is-number salary-cell-total">{moneyCell(row.total)}</td></tr>)}</tbody><tfoot><tr><th colSpan="5">Total lokasi</th><th className="is-number">{moneyCell(locationTotal)}</th></tr></tfoot></table></div>
        </article>
        <article className="salary-detail-card">
          {sectionTitle('BERDASARKAN PERUSAHAAN','Perusahaan','Rekap hari kerja berdasarkan perusahaan.')}
          <div className="salary-calc-table-wrap"><table className="salary-calc-table"><thead><tr><th>Perusahaan</th><th>Qty</th><th>Harga</th><th className="is-number">Total</th></tr></thead><tbody>{companyRows.map(row=><tr key={row.name}><td><span className={'salary-company-tag '+(row.name==='KKB'?'is-kkb':'')}>{row.name}</span></td><td>{row.qty}</td><td>{moneyCell(row.price)}</td><td className="is-number salary-cell-total">{moneyCell(row.total)}</td></tr>)}</tbody><tfoot><tr><th colSpan="3">Total perusahaan</th><th className="is-number">{moneyCell(companyTotal)}</th></tr></tfoot></table></div>
        </article>
        <article className="salary-detail-card salary-detail-allowance">
          {sectionTitle('BERDASARKAN INPUT HARIAN','Tunjangan','Jumlah mengikuti input pada Rekap Absensi.')}
          <div className="salary-calc-table-wrap"><table className="salary-calc-table"><thead><tr><th>Jenis tunjangan</th><th>Qty</th><th>Harga</th><th className="is-number">Total</th></tr></thead><tbody>{allowanceRows.map(row=><tr key={row.name}><td><strong>{row.name}</strong></td><td>{row.qty}</td><td>{moneyCell(row.price)}</td><td className="is-number salary-cell-total">{moneyCell(row.total)}</td></tr>)}</tbody><tfoot><tr><th colSpan="3">Total tunjangan</th><th className="is-number">{moneyCell(allowanceTotal)}</th></tr></tfoot></table></div>
        </article>
        <article className="salary-detail-card salary-detail-overtime">
          {sectionTitle('PENGAJUAN DISETUJUI','Tunjangan lembur','Poin dan tarif mengikuti perusahaan lembur.')}
          <div className="salary-calc-table-wrap"><table className="salary-calc-table"><thead><tr><th>Perusahaan</th><th>Poin</th><th>Tarif per poin</th><th className="is-number">Total</th></tr></thead><tbody>{overtimeRows.map(row=><tr key={row.id}><td><span className={'salary-company-tag '+(row.company==='KKB'?'is-kkb':'')}>{row.company||'—'}</span></td><td>{Number(row.points).toLocaleString('id-ID')}</td><td>{moneyCell(row.rate)}</td><td className="is-number salary-cell-total">{moneyCell(row.total)}</td></tr>)}{!overtimeRows.length&&<tr><td colSpan="4" className="salary-calc-empty-row">Belum ada lembur disetujui pada periode ini.</td></tr>}</tbody><tfoot><tr><th colSpan="3">Total lembur</th><th className="is-number">{moneyCell(overtimeTotal)}</th></tr></tfoot></table></div>
        </article>

        <article className="salary-detail-card salary-recap-card">
          {sectionTitle('RINGKASAN','Rekap Perhitungan','Ringkasan nilai gaji berdasarkan komponen, tunjangan, dan potongan.')}
          <div className="salary-recap-content">
            <div className="salary-recap-row"><span>Gaji Pokok</span><strong>{currencyCompact(fixedTotal)}</strong></div>
            <div className="salary-recap-row"><span>Total Lokasi</span><strong>{currencyCompact(locationTotal)}</strong></div>
            <div className="salary-recap-row"><span>Total Tunjangan</span><strong>{currencyCompact(allowanceTotal)}</strong></div>
            <div className="salary-recap-row"><span>Total Tunjangan Lembur</span><strong>{currencyCompact(overtimeTotal)}</strong></div>
            <div className="salary-recap-row"><span>Total Perusahaan</span><strong>{currencyCompact(companyTotal)}</strong></div>
            <label className="salary-recap-row is-toggle"><span><input type="checkbox" checked={includeBonus} onChange={event => setIncludeBonus(event.target.checked)} /> Bonus</span>{includeBonus ? <span className="salary-recap-manual"><span>Rp</span><input aria-label="Nominal bonus" type="number" min="0" step="1000" value={bonusAmount} onChange={event => setBonusAmount(event.target.value)} /></span> : <strong>Rp 0</strong>}</label>
            <div className="salary-recap-row is-deduction"><span>Potongan tetap</span><strong>−{currencyCompact(deductionTotal)}</strong></div>
            <label className="salary-recap-row is-toggle is-deduction"><span><input type="checkbox" checked={includeKasbon} onChange={event => setIncludeKasbon(event.target.checked)} /> Kasbon</span>{includeKasbon ? <span className="salary-recap-manual"><span aria-hidden="true">−Rp</span><input aria-label="Nominal kasbon (potongan)" type="number" min="0" step="1000" value={kasbonAmount} onChange={event => setKasbonAmount(event.target.value)} /></span> : <strong>−Rp 0</strong>}</label>
            <div className="salary-recap-row is-grand-total"><span>Estimasi Gaji Bersih</span><strong>{currencyCompact(total)}</strong></div>
            <div className="salary-calc-issue-actions">
              {issueMessage && <span role="status">{issueMessage}</span>}
              <button type="button" className="attendance-primary" disabled={issuing || Boolean(issuedId) || total < 0} onClick={issueSlip}>{issuing ? 'Menerbitkan…' : issuedId ? 'Slip sudah terbit' : 'Slip Gaji'}</button>
              {issuedId && <a className="attendance-secondary" href={`/payslips?period=${encodeURIComponent(period.name)}`}>Lihat slip gaji</a>}
            </div>
          </div>
        </article>
      </section>
    </>}
  </main>;
}
