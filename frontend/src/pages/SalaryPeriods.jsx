import { useEffect, useMemo, useState } from 'react';
import { api } from '../api';

const MONTHS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const dateLabel = value => {
  if (!value) return '—';
  const [year, month, day] = String(value).slice(0, 10).split('-');
  return `${day}-${month}-${year}`;
};
const dateInputValue = date => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const statusClass = status => status === 'Dibayar' || status === 'Disetujui'
  ? 'attendance-status-ok'
  : status === 'Draft' || status === 'Menunggu' ? 'attendance-status-wait' : '';

function cutoffFor(year, month) {
  const numericYear = Number(year);
  const numericMonth = Number(month);
  return {
    attendance_start_date: dateInputValue(new Date(numericYear, numericMonth - 2, 26)),
    attendance_end_date: dateInputValue(new Date(numericYear, numericMonth - 1, 25)),
    pay_date: dateInputValue(new Date(numericYear, numericMonth - 1, 26)),
  };
}

function nextPeriodForm() {
  const date = new Date();
  date.setDate(1);
  date.setMonth(date.getMonth() + 1);
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  return { year: String(year), month: String(month), ...cutoffFor(year, month) };
}

export default function SalaryPeriods() {
  const [periods, setPeriods] = useState([]);
  const [canManage, setCanManage] = useState(['admin', 'hrd'].includes(window.userRole));
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [query, setQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function refresh() {
    setLoading(true);
    setError('');
    try {
      const data = await api('/api/salary');
      setCanManage(['admin', 'hrd'].includes(data.role || window.userRole));
      setPeriods((data.periods || []).map(period => ({
        id: period.id,
        period: period.name,
        year: Number(period.year),
        month: Number(period.month),
        payDate: period.pay_date,
        attendanceStartDate: period.attendance_start_date,
        attendanceEndDate: period.attendance_end_date,
        status: period.status,
        employeeCount: Number(period.items_count || 0),
      })));
    } catch (failure) {
      setError(failure.message || 'Daftar periode gaji gagal dimuat.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void refresh(); }, []);

  const rows = useMemo(() => periods.filter(period =>
    [period.period, period.payDate, period.status]
      .some(value => String(value ?? '').toLowerCase().includes(query.trim().toLowerCase()))
  ), [periods, query]);
  const totalEmployees = periods.reduce((sum, period) => sum + Number(period.employeeCount || 0), 0);
  const drafts = periods.filter(period => period.status === 'Draft').length;
  const processed = periods.filter(period => !['Draft', 'Menunggu'].includes(period.status)).length;

  function openCreate() {
    setForm({ id: null, ...nextPeriodForm() });
    setError('');
    setModalOpen(true);
  }

  function openEdit(period) {
    setForm({
      id: period.id,
      year: String(period.year),
      month: String(period.month),
      attendance_start_date: String(period.attendanceStartDate).slice(0, 10),
      attendance_end_date: String(period.attendanceEndDate).slice(0, 10),
      pay_date: String(period.payDate).slice(0, 10),
    });
    setError('');
    setModalOpen(true);
  }

  async function submit(event) {
    event.preventDefault();
    if (!form || saving) return;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const payload = {
        year: Number(form.year),
        month: Number(form.month),
        attendance_start_date: form.attendance_start_date,
        attendance_end_date: form.attendance_end_date,
        pay_date: form.pay_date,
      };
      if (form.id) {
        await api(`/api/payroll-periods/${form.id}`, { method: 'PUT', body: payload });
      } else {
        await api('/api/payroll-periods', { method: 'POST', body: payload });
      }
      setModalOpen(false);
      setForm(null);
      setNotice(form.id ? 'Periode payroll berhasil diperbarui.' : 'Periode payroll berhasil ditambahkan.');
      await refresh();
    } catch (failure) {
      setError(failure.message || 'Periode payroll gagal disimpan.');
    } finally {
      setSaving(false);
    }
  }

  async function removePeriod(period) {
    if (saving || !window.confirm(`Hapus periode ${period.period}? Periode hanya bisa dihapus jika masih Draft dan belum memiliki payroll.`)) return;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      await api(`/api/payroll-periods/${period.id}`, { method: 'DELETE' });
      setNotice(`Periode ${period.period} berhasil dihapus.`);
      await refresh();
    } catch (failure) {
      setError(failure.message || 'Periode payroll gagal dihapus.');
    } finally {
      setSaving(false);
    }
  }

  function changePeriodDate(year, month) {
    setForm(current => ({
      ...current,
      year,
      month,
      ...cutoffFor(year, month),
    }));
  }

  return <main className="attendance-today-page">
    <header className="attendance-today-heading">
      <div><span className="attendance-eyebrow">PAYROLL</span><h1>Periode Penggajian</h1><p>Kelola periode payroll, tanggal pembayaran, dan status proses.</p></div>
      {canManage && <div className="attendance-heading-actions"><button className="attendance-primary" disabled={loading || saving} onClick={openCreate}>Tambah Periode</button></div>}
    </header>
    <section className="attendance-summary">
      <div><span>Total periode</span><strong>{periods.length}</strong></div>
      <div><span>Periode draft</span><strong>{drafts}</strong></div>
      <div><span>Karyawan pada periode</span><strong>{totalEmployees}</strong></div>
    </section>
    <section className="attendance-card">
      {notice && <p role="status" className="attendance-review-note">{notice}</p>}
      {error && <div className="attendance-tolerance-error"><p role="alert">{error}</p><button type="button" className="btn" disabled={loading || saving} onClick={refresh}>Muat ulang</button></div>}
      <div className="attendance-card-heading">
        <div><h2>Daftar periode</h2><p>{rows.length} dari {periods.length} periode · {processed} periode sudah diproses</p></div>
        <label className="attendance-search"><span aria-hidden="true">⌕</span><input aria-label="Cari periode penggajian" placeholder="Cari periode atau status" value={query} onChange={event => setQuery(event.target.value)} /></label>
      </div>
      <div className="attendance-table-scroll"><table className="attendance-table">
        <thead><tr><th>Periode</th><th>Rentang absensi</th><th>Tanggal bayar</th><th>Jumlah karyawan</th><th>Status</th><th>Aksi</th></tr></thead>
        <tbody>{rows.map(period => <tr key={period.id}>
          <td><strong>{period.period}</strong></td>
          <td>{dateLabel(period.attendanceStartDate)} – {dateLabel(period.attendanceEndDate)}</td>
          <td>{dateLabel(period.payDate)}</td>
          <td>{period.employeeCount}</td>
          <td><span className={'attendance-status ' + statusClass(period.status)}>{period.status}</span></td>
          <td><div className="attendance-row-actions">
            {period.status === 'Draft' && canManage && <>
              <button type="button" className="attendance-row-action attendance-row-action-neutral" disabled={saving || loading} onClick={() => openEdit(period)}>Ubah</button>
              <button type="button" className="attendance-row-action attendance-row-action-danger" disabled={saving || loading} onClick={() => removePeriod(period)}>Hapus</button>
              <button type="button" className="attendance-row-action attendance-row-action-neutral" disabled={saving || loading} onClick={() => window.hcmOpenPayrollProcess?.(period.period)}>Hitung</button>
            </>}
          </div></td>
        </tr>)}{!rows.length && <tr><td colSpan="6" className="attendance-empty">{loading ? 'Memuat periode…' : query ? 'Tidak ada periode yang cocok.' : 'Belum ada periode penggajian.'}</td></tr>}</tbody>
      </table></div>
      <footer className="attendance-card-footer">Hanya periode Draft yang belum memiliki hasil payroll, approval, atau penyesuaian gaji yang dapat dihapus.</footer>
    </section>

    {modalOpen && form && <div className="modalback" onClick={event => { if (event.target === event.currentTarget && !saving) setModalOpen(false); }}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="salary-period-modal-title">
        <div className="modal-head"><h2 id="salary-period-modal-title">{form.id ? 'Ubah Periode Payroll' : 'Tambah Periode Payroll'}</h2><button type="button" className="btn" disabled={saving} onClick={() => setModalOpen(false)}>Tutup</button></div>
        <form onSubmit={submit}>
          <div className="formgrid">
            <label className="field"><span>Bulan</span><select className="select" required value={form.month} disabled={saving} onChange={event => changePeriodDate(form.year, event.target.value)}>{MONTHS.map((month, index) => <option key={month} value={index + 1}>{month}</option>)}</select></label>
            <label className="field"><span>Tahun</span><select className="select" required value={form.year} disabled={saving} onChange={event => changePeriodDate(event.target.value, form.month)}>{Array.from({ length: 81 }, (_, index) => 2020 + index).map(year => <option key={year} value={year}>{year}</option>)}</select></label>
            <label className="field"><span>Tanggal Awal Absensi</span><input className="input" type="date" required value={form.attendance_start_date} disabled={saving} onChange={event => setForm(current => ({ ...current, attendance_start_date: event.target.value }))} /></label>
            <label className="field"><span>Tanggal Akhir Absensi</span><input className="input" type="date" required value={form.attendance_end_date} disabled={saving} onChange={event => setForm(current => ({ ...current, attendance_end_date: event.target.value }))} /></label>
            <label className="field full"><span>Tanggal Bayar</span><input className="input" type="date" required value={form.pay_date} disabled={saving} onChange={event => setForm(current => ({ ...current, pay_date: event.target.value }))} /></label>
          </div>
          <p className="attendance-card-footer">Periode baru berstatus Draft. Periode yang sudah dihitung tidak dapat diubah atau dihapus.</p>
          {error && <div className="notice warning" role="alert">{error}</div>}
          <div className="modal-foot"><button type="button" className="btn" disabled={saving} onClick={() => setModalOpen(false)}>Batal</button><button type="submit" className="btn primary" disabled={saving}>{saving ? 'Menyimpan…' : form.id ? 'Simpan Perubahan' : 'Simpan Periode'}</button></div>
        </form>
      </div>
    </div>}
  </main>;
}
