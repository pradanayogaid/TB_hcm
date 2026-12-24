import { useEffect, useState } from 'react';
import { getAnnualAttendance } from '../../api/attendance';
import { exportAnnualAttendanceCsv } from '../../utils/csv';
import { useToast } from '../../context/ToastContext';

const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

export default function AnnualAttendanceContent({ initialYear }) {
  const { showToast } = useToast();
  const [year, setYear] = useState(initialYear || new Date().getFullYear());
  const [data, setData] = useState(null);
  const [selectedEmpId, setSelectedEmpId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const loadData = async (targetYear) => {
    setLoading(true);
    setError('');
    try {
      const res = await getAnnualAttendance(targetYear);
      setData(res);
      if (res.employees && res.employees.length > 0) {
        setSelectedEmpId(String(res.employees[0].id));
      } else {
        setSelectedEmpId('');
      }
    } catch (err) {
      setError(err.message || 'Gagal memuat laporan tahunan.');
      showToast(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(year);
  }, []);

  const employee = data?.employees?.find((e) => String(e.id) === String(selectedEmpId));

  return (
    <div>
      <div className="formgrid" style={{ marginBottom: 16 }}>
        <label className="field">
          Tahun
          <div style={{ display: 'flex', gap: 8 }}>
            <input
              className="input"
              type="number"
              min="2000"
              max="2100"
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
            />
            <button type="button" className="btn primary" onClick={() => loadData(year)}>
              Tampilkan
            </button>
          </div>
        </label>
        <label className="field">
          Karyawan
          <select
            className="select"
            value={selectedEmpId}
            onChange={(e) => setSelectedEmpId(e.target.value)}
          >
            {data?.employees?.length ? (
              data.employees.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.code || ''} - {e.name}
                </option>
              ))
            ) : (
              <option value="">{loading ? 'Memuat data...' : 'Tidak ada data karyawan'}</option>
            )}
          </select>
        </label>
      </div>

      {loading && <p className="muted">Memuat laporan tahunan...</p>}
      {error && <p className="notice warning">{error}</p>}

      {!loading && employee && (
        <div>
          <div className="statline">
            <div className="mini">Persentase Kehadiran<b>{employee.percentage}%</b></div>
            <div className="mini">Total Hadir<b>{employee.total_present}</b></div>
            <div className="mini">Hari Kerja Dihitung<b>{employee.total_expected}</b></div>
            <div className="mini">Keterlambatan<b>{employee.late} kali</b></div>
          </div>

          <section className="panel" style={{ marginBottom: 16 }}>
            <div className="panel-title">Grafik Kehadiran {data.year}</div>
            <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end', marginTop: 15 }}>
              {employee.months.map((m, i) => {
                const pct = Math.max(0, Math.min(100, Number(m.percentage || 0)));
                return (
                  <div key={i} style={{ flex: 1, minWidth: 0, textAlign: 'center' }}>
                    <div
                      style={{
                        height: 140,
                        display: 'flex',
                        alignItems: 'flex-end',
                        justifyContent: 'center',
                        borderBottom: '1px solid var(--line)',
                      }}
                    >
                      <div
                        title={`${pct}%`}
                        style={{
                          width: '65%',
                          height: `${Math.max(2, pct)}%`,
                          background: 'var(--blue)',
                          borderRadius: '4px 4px 0 0',
                        }}
                      />
                    </div>
                    <div style={{ fontSize: 11, marginTop: 6 }}>{MONTH_SHORT[i]}</div>
                    <div style={{ fontSize: 10, color: 'var(--muted)' }}>{pct}%</div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="panel">
            <div className="panel-title">Rincian Bulanan</div>
            <div className="table-wrap" style={{ marginTop: 10 }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Bulan</th>
                    <th>Hari Kerja</th>
                    <th>Hadir</th>
                    <th>Persentase</th>
                    <th>Terlambat</th>
                    <th>Menit Terlambat</th>
                  </tr>
                </thead>
                <tbody>
                  {employee.months.map((m, i) => (
                    <tr key={i}>
                      <td>{MONTH_SHORT[i]}</td>
                      <td>{m.expected}</td>
                      <td>{m.present}</td>
                      <td>{m.percentage}%</td>
                      <td>{m.late}</td>
                      <td>{m.late_minutes} menit</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <th>Total</th>
                    <th>{employee.total_expected}</th>
                    <th>{employee.total_present}</th>
                    <th>{employee.percentage}%</th>
                    <th>{employee.late}</th>
                    <th>{employee.late_minutes} menit</th>
                  </tr>
                </tfoot>
              </table>
            </div>
          </section>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 14 }}>
            <button
              type="button"
              className="btn"
              onClick={() => {
                exportAnnualAttendanceCsv(data, employee);
                showToast('CSV laporan tahunan berhasil dibuat.');
              }}
            >
              Export CSV
            </button>
            <button type="button" className="btn" onClick={() => window.print()}>
              Cetak / Simpan PDF
            </button>
          </div>
          <p className="footnote">
            Hari kerja dihitung Senin–Jumat, tidak termasuk hari libur aktif dan cuti disetujui. Data tahun berjalan dihitung sampai tanggal {data.as_of}.
          </p>
        </div>
      )}
    </div>
  );
}
