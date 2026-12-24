import { useEffect, useMemo, useState } from 'react';
import ListPageLayout from '../../components/common/ListPageLayout';
import AnnualAttendanceContent from '../../components/modals/AnnualAttendanceModal';
import { savePayrollInput } from '../../api/attendance';
import { useHcm } from '../../context/HcmContext';
import { useModal } from '../../context/ModalContext';
import { useToast } from '../../context/ToastContext';
import { todayLocalIso } from '../../utils/dates';

function PayrollInputForm({ employees, defaultDate, isRange = false, onDone }) {
  const { showToast } = useToast();
  const [employeeId, setEmployeeId] = useState(String(employees[0]?._id || ''));
  const [date, setDate] = useState(defaultDate);
  const [endDate, setEndDate] = useState(defaultDate);
  const [spr, setSpr] = useState(0);
  const [lp, setLp] = useState(0);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await savePayrollInput({
        employee_id: employeeId,
        date,
        ...(isRange ? { end_date: endDate } : {}),
        spr: Number(spr),
        lp: Number(lp),
      });
      showToast(isRange ? 'Input SPR / LP rentang tersimpan.' : 'Input SPR / LP tersimpan.');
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
          <select className="select" value={employeeId} onChange={(e) => setEmployeeId(e.target.value)}>
            {employees.map((e) => <option key={e._id} value={e._id}>{e.id} - {e.name}</option>)}
          </select>
        </label>
        <label className="field">
          {isRange ? 'Tanggal Mulai' : 'Tanggal'}
          <input className="input" type="date" required value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
        {isRange && (
          <label className="field">
            Tanggal Selesai
            <input className="input" type="date" required value={endDate} onChange={(e) => setEndDate(e.target.value)} />
          </label>
        )}
        <label className="field">
          {isRange ? 'SPR per hari (angka bulat, contoh 1)' : 'SPR (angka bulat)'}
          <input className="input" type="number" min="0" step="1" required value={spr} onChange={(e) => setSpr(e.target.value)} />
        </label>
        <label className="field">
          {isRange ? 'LP per hari (angka bulat, contoh 1)' : 'LP (angka bulat)'}
          <input className="input" type="number" min="0" step="1" required value={lp} onChange={(e) => setLp(e.target.value)} />
        </label>
        {isRange && (
          <p className="muted serlok-wrap">
            Nilai SPR/LP yang sama diterapkan ke setiap hari dalam rentang (misal perjalanan sopir beberapa hari).
          </p>
        )}
      </div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 14 }}>
        <button type="submit" className="btn primary" disabled={saving}>Simpan</button>
      </div>
    </form>
  );
}

export default function AttendanceRecapPage() {
  const { state, att, canManage, syncAttendance } = useHcm();
  const { openModal, closeModal } = useModal();
  const { showToast } = useToast();

  useEffect(() => {
    syncAttendance().catch(() => {});
  }, [syncAttendance]);

  const rows = useMemo(() => {
    const sum = {};
    (att.attendances || []).forEach((a) => {
      const s = sum[a.employee_id] || (sum[a.employee_id] = {
        a, days: 0, ws: 0, lk: 0, late: 0, minutes: 0, open: 0, spr: 0, lp: 0,
      });
      s.days++;
      if (a.payroll_location === 'WS') s.ws++;
      if (a.payroll_location === 'LK') s.lk++;
      s.minutes += Number(a.late_minutes || 0);
      if (a.late_minutes) s.late++;
      if (!a.clock_out) s.open++;
    });

    (att.daily_payroll_inputs || []).forEach((item) => {
      const s = sum[item.employee_id] || (sum[item.employee_id] = {
        a: { employee: item.employee }, days: 0, ws: 0, lk: 0, late: 0, minutes: 0, open: 0, spr: 0, lp: 0,
      });
      s.spr += Number(item.spr || 0);
      s.lp += Number(item.lp || 0);
    });

    return Object.values(sum).map((s) => [
      <div key="w"><b>{s.a.employee?.name}</b><div className="muted">{s.a.employee?.code}</div></div>,
      s.days,
      s.ws,
      s.lk,
      s.late,
      s.minutes,
      s.open,
      s.spr.toFixed(0),
      s.lp.toFixed(0),
    ]);
  }, [att]);

  const openPayrollInput = (isRange) => {
    const active = state.employees.filter((e) => e.status === 'Aktif' && e._id);
    if (!active.length) return showToast('Data karyawan aktif belum tersedia.');
    openModal({
      title: isRange ? 'Input SPR / LP Rentang' : 'Input SPR / LP Harian',
      body: (
        <PayrollInputForm
          employees={active}
          defaultDate={att.today || todayLocalIso()}
          isRange={isRange}
          onDone={async () => {
            closeModal();
            await syncAttendance();
          }}
        />
      ),
    });
  };

  const openMonthPicker = () => {
    const cur = att.month || new Date().toISOString().slice(0, 7);
    let [yr, mo] = cur.split('-').map(Number);
    openModal({
      title: 'Pilih Bulan',
      body: (
        <div className="formgrid">
          <label className="field">Bulan<input className="input" type="number" min="1" max="12" defaultValue={mo || 1} onChange={(e) => { mo = Number(e.target.value); }} /></label>
          <label className="field">Tahun<input className="input" type="number" min="2000" max="2100" defaultValue={yr || new Date().getFullYear()} onChange={(e) => { yr = Number(e.target.value); }} /></label>
        </div>
      ),
      footer: (
        <button
          type="button"
          className="btn primary"
          onClick={async () => {
            const period = `${yr}-${String(mo).padStart(2, '0')}`;
            try {
              await syncAttendance(period);
              closeModal();
              showToast(`Rekap absensi periode ${period} berhasil ditampilkan.`);
            } catch (err) {
              showToast(err.message);
            }
          }}
        >
          Tampilkan
        </button>
      ),
    });
  };

  return (
    <ListPageLayout
      group="ATTENDANCE"
      title="Rekap Absensi"
      sub={`Periode ${att.month || '—'}`}
      actions={
        <>
          {canManage && (
            <>
              <button type="button" className="btn primary" onClick={() => openPayrollInput(false)}>
                Input SPR / LP
              </button>
              <button type="button" className="btn primary" onClick={() => openPayrollInput(true)}>
                Input SPR / LP Rentang
              </button>
            </>
          )}
          <button type="button" className="btn" onClick={openMonthPicker}>Pilih Bulan</button>
          <button
            type="button"
            className="btn primary"
            onClick={() =>
              openModal({
                title: 'Laporan Absensi Tahunan',
                body: <AnnualAttendanceContent />,
              })
            }
          >
            Laporan Tahunan
          </button>
        </>
      }
      cols={['Karyawan', 'Hadir', 'Hari WS', 'Hari LK', 'Kali Terlambat', 'Total Menit', 'Belum Absen Pulang', 'SPR', 'LP']}
      rows={rows}
    />
  );
}
