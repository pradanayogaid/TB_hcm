import { useNavigate } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader';
import Panel from '../../components/common/Panel';
import KpiCard from '../../components/common/KpiCard';
import DataTable from '../../components/common/DataTable';
import AvatarCell from '../../components/common/AvatarCell';
import Badge from '../../components/common/Badge';
import BarChart from '../../components/common/BarChart';
import DeptDonut from '../../components/common/DeptDonut';
import PeriodPicker from '../../components/common/PeriodPicker';
import Icon from '../../components/common/Icon';
import { useHcm } from '../../context/HcmContext';
import { useModal } from '../../context/ModalContext';
import { NUM, short } from '../../utils/format';
import { daysLeft, fmtDate } from '../../utils/dates';
import { availability, certStatus, payrollTotals } from '../../utils/payrollCalc';
import { pageToPath } from '../../utils/navigation';
import EmployeeFormContent from '../../components/modals/EmployeeFormModal';

export default function DashboardOverviewPage() {
  const { state, payPeriod, expiringEmployees, pendingList, pendingCount, canManage } = useHcm();
  const { openModal, closeModal } = useModal();
  const navigate = useNavigate();

  const active = state.employees.filter((e) => e.status === 'Aktif').length;
  const present = state.attendanceToday.filter((a) =>
    ['Hadir', 'Terlambat', 'Dinas Luar'].includes(a.status)
  ).length;
  const totalToday = state.attendanceToday.length || 1;
  const expiring = expiringEmployees();
  const pt = payrollTotals(state, payPeriod);
  const newest = [...state.employees].sort((a, b) => String(b.join || '').localeCompare(String(a.join || ''))).slice(0, 5);
  const pending4 = pendingList(4);
  const pending5 = pendingList(5);

  const openAddEmployee = () => {
    openModal({
      title: 'Tambah Karyawan',
      body: <EmployeeFormContent onClose={closeModal} />,
    });
  };

  return (
    <>
      <PageHeader
        group="DASHBOARD"
        title="Dashboard HCM"
        sub="Ringkasan karyawan, kehadiran, pengajuan tertunda, kontrak berakhir, dan rekrutmen."
        actions={
          <label className="toolbar-right">
            <Icon name="calendar" />
            <PeriodPicker />
          </label>
        }
      />

      <div className="kpis">
        <KpiCard label="TOTAL KARYAWAN" value={NUM(active)} icon="users" delta="↗ +2" desc="bulan ini" />
        <KpiCard
          label="HADIR HARI INI"
          value={`${present}/${state.attendanceToday.length}`}
          icon="clock"
          delta={`● ${Math.round((present / totalToday) * 100)}%`}
          desc="termasuk dinas luar"
          tone="green"
        />
        <KpiCard
          label="PENGAJUAN TERTUNDA"
          value={NUM(pendingCount)}
          icon="clipboard"
          delta="Perlu tindakan"
          desc="cuti, lembur, koreksi"
          tone="orange"
        />
        <KpiCard
          label="KONTRAK BERAKHIR"
          value={NUM(expiring.length)}
          icon="file"
          delta="≤ 120 hari"
          desc="perlu perpanjangan"
          tone="red"
        />
        <KpiCard
          label={`PAYROLL ${payPeriod.toUpperCase()}`}
          value={short(pt.net)}
          icon="wallet"
          delta={state.batches[payPeriod]?.status || 'Draft'}
          desc={`netto ${pt.count} karyawan`}
          tone="purple"
        />
      </div>

      <div className="cards-row">
        <Panel title="Kehadiran 7 Hari Terakhir" sub="Jumlah karyawan hadir per hari.">
          <BarChart values={[11, 12, 10, 13, 12, 9, 2]} labels={['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min']} />
        </Panel>

        <Panel title="Komposisi Karyawan" sub="Distribusi karyawan per departemen.">
          <DeptDonut employees={state.employees} />
        </Panel>

        <Panel
          title="Kontrak Akan Berakhir"
          sub="Kontrak yang perlu ditindaklanjuti."
          extra={
            <button type="button" className="link" onClick={() => navigate(pageToPath('employee-contracts'))}>
              Lihat Semua →
            </button>
          }
        >
          {expiring.length > 0 ? (
            expiring.map((e) => (
              <div className="listrow" key={e.id}>
                <div>
                  <strong>{e.name}</strong>
                  <small>
                    {e.position} · {fmtDate(e.contractEnd)}
                  </small>
                </div>
                <Badge color="orange">{daysLeft(e.contractEnd)} hari</Badge>
              </div>
            ))
          ) : (
            <div className="muted">Tidak ada kontrak yang mendekati berakhir.</div>
          )}
        </Panel>

        <Panel
          title="Pengajuan Menunggu"
          sub="Persetujuan yang belum diproses."
          extra={
            <button type="button" className="link" onClick={() => navigate(pageToPath('leave-requests'))}>
              Lihat Semua →
            </button>
          }
        >
          {pending4.length > 0 ? (
            pending4.map((x, idx) => (
              <div className="listrow" key={idx}>
                <span className={`square-icon ${x.color}`}>
                  <Icon name={x.icon} />
                </span>
                <div style={{ flex: 1 }}>
                  <strong>{x.title}</strong>
                  <small>{x.meta}</small>
                </div>
                <Badge>Menunggu</Badge>
              </div>
            ))
          ) : (
            <div className="muted">Tidak ada pengajuan tertunda.</div>
          )}
        </Panel>
      </div>

      <div className="midgrid">
        <Panel
          title="Karyawan Terbaru"
          sub="Direktori karyawan berdasarkan tanggal bergabung."
          extra={
            <button type="button" className="link" onClick={() => navigate(pageToPath('employee-directory'))}>
              Direktori →
            </button>
          }
        >
          <DataTable
            cols={['Karyawan', 'Departemen', 'Bergabung', 'Status']}
            rows={newest.map((e) => [<AvatarCell employee={e} key="a" />, e.dept, fmtDate(e.join), <Badge key="s">{e.status}</Badge>])}
          />
        </Panel>

        <Panel
          title="Aktivitas Persetujuan"
          sub="Antrean approval lintas modul."
          extra={
            <button type="button" className="link" onClick={() => navigate(pageToPath('leave-requests'))}>
              Buka Approval →
            </button>
          }
        >
          {pending5.length > 0 ? (
            pending5.map((x, idx) => (
              <div className="listrow" key={idx}>
                <span className={`square-icon ${x.color}`}>
                  <Icon name={x.icon} />
                </span>
                <div style={{ flex: 1 }}>
                  <strong>{x.title}</strong>
                  <small>{x.meta}</small>
                </div>
                <Badge>Menunggu</Badge>
              </div>
            ))
          ) : (
            <div className="muted">Tidak ada aktivitas.</div>
          )}
        </Panel>
      </div>

      <Panel title="Akses Cepat">
        <div className="quickgrid">
          {canManage && (
            <button type="button" className="quickbtn" onClick={openAddEmployee}>
              <span className="square-icon"><Icon name="user-plus" /></span>Tambah Karyawan
            </button>
          )}
          <button type="button" className="quickbtn" onClick={() => navigate(pageToPath('attendance-today'))}>
            <span className="square-icon"><Icon name="clock" /></span>Absensi Hari Ini
          </button>
          <button type="button" className="quickbtn" onClick={() => navigate(pageToPath('leave-requests'))}>
            <span className="square-icon"><Icon name="calendar" /></span>Pengajuan Cuti
          </button>
          <button type="button" className="quickbtn" onClick={() => navigate(pageToPath('overtime-requests'))}>
            <span className="square-icon"><Icon name="timer" /></span>Ajukan Lembur
          </button>
          <button type="button" className="quickbtn" onClick={() => navigate(pageToPath('salary-calc'))}>
            <span className="square-icon"><Icon name="calculator" /></span>Hitung Gaji
          </button>
          <button type="button" className="quickbtn" onClick={() => navigate(pageToPath('job-vacancies'))}>
            <span className="square-icon"><Icon name="briefcase" /></span>Buka Lowongan
          </button>
        </div>
      </Panel>

      <div className="grid2">
        <Panel title="Project Workforce Overview" sub="Ketersediaan personel saat ini.">
          <div className="statline">
            {['Ditugaskan', 'Tersedia', 'Cuti'].map((label) => (
              <div className="mini" key={label}>
                {label}
                <b>{state.employees.filter((e) => availability(state, e) === label).length}</b>
              </div>
            ))}
          </div>
          <button
            type="button"
            className="btn primary"
            onClick={() => navigate(pageToPath('workforce-assignments'))}
          >
            Lihat penugasan
          </button>
        </Panel>

        <Panel title="Kompetensi & Sertifikasi" sub="Monitoring kesiapan personel teknis.">
          <div className="statline">
            <div className="mini">
              Sertifikat tercatat
              <b>{state.certificates.length}</b>
            </div>
            <div className="mini">
              Perlu perhatian
              <b>{state.certificates.filter((c) => certStatus(c) !== 'Valid').length}</b>
            </div>
          </div>
          <button
            type="button"
            className="btn small"
            onClick={() => navigate(pageToPath('certification-expiry'))}
          >
            Lihat sertifikasi
          </button>
        </Panel>
      </div>
    </>
  );
}
