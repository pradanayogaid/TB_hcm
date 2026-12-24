import { useCallback, useEffect, useState } from 'react';
import ListPageLayout from '../../components/common/ListPageLayout';
import { getAnnualAttendance } from '../../api/attendance';
import { getOvertimeRecap } from '../../api/timesheet';

export default function PerformanceAnalysisPage() {
  const [cache, setCache] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const year = new Date().getFullYear();
      const [attendance, overtime] = await Promise.all([
        getAnnualAttendance(year),
        getOvertimeRecap(),
      ]);
      if (!attendance || !Array.isArray(attendance.employees)) {
        throw new Error('Format laporan absensi tahunan tidak sesuai.');
      }
      if (!overtime || !Array.isArray(overtime.rows)) {
        throw new Error('Format rekap lembur tidak sesuai.');
      }
      setCache({ attendance, overtime });
    } catch (err) {
      setError(err?.message || 'Gagal memuat analisis performa.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (loading) {
    return (
      <ListPageLayout
        group="ATTENDANCE"
        title="Analisis Performa Kerja"
        sub="Mengambil data absensi dan lembur dari server."
        cols={['Status']}
        rows={[['Memuat data...']]}
      />
    );
  }

  if (error || !cache) {
    return (
      <ListPageLayout
        group="ATTENDANCE"
        title="Analisis Performa Kerja"
        sub="Data belum berhasil dimuat."
        actions={
          <button type="button" className="btn primary" onClick={loadData}>
            Coba Lagi
          </button>
        }
        cols={['Informasi']}
        rows={[[error || 'Menunggu data...']]}
      />
    );
  }

  const overtimeByCode = {};
  const overtimeById = {};
  cache.overtime.rows.forEach((row) => {
    overtimeByCode[String(row.code || '')] = row;
    overtimeById[String(row.employee_id || '')] = row;
  });

  const rows = cache.attendance.employees.map((item) => {
    const employee = item.employee || item;
    const code = String(employee.code || item.code || '');
    const id = String(employee.id || item.employee_id || '');
    const ot = overtimeByCode[code] || overtimeById[id] || {};
    return [
      <b key="n">{employee.name || item.name || code || '—'}</b>,
      code || '—',
      Number(item.total_present || 0),
      `${Number(item.percentage || 0).toFixed(1)}%`,
      Number(item.late || 0),
      `${Number(item.late_minutes || 0)} menit`,
      `${Number(ot.hours || 0)} jam`,
      Number(ot.total || 0),
    ];
  });

  return (
    <ListPageLayout
      group="ATTENDANCE"
      title="Analisis Performa Kerja"
      sub={`Tahun ${cache.attendance.year} · Lembur disetujui periode ${cache.overtime.month}`}
      actions={<span className="muted">Sumber: API Absensi &amp; Lembur</span>}
      panelSub="Data absensi tahunan dan lembur yang disetujui dari server."
      stats={[
        { label: 'Karyawan', value: rows.length, sub: 'dianalisis' },
        { label: 'Total Jam Lembur', value: Number(cache.overtime.total_hours || 0), sub: 'jam disetujui' },
      ]}
      cols={['Karyawan', 'Kode', 'Hadir', 'Kehadiran', 'Terlambat', 'Menit Terlambat', 'Lembur Disetujui', 'Pengajuan Lembur']}
      rows={rows}
      note="Analisis menggunakan data absensi tahunan dan lembur disetujui. Belum ada perhitungan otomatis potongan keterlambatan atau bonus lembur."
    />
  );
}
