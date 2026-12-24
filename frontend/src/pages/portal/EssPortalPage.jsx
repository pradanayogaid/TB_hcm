import { useNavigate } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader';
import Panel from '../../components/common/Panel';
import KpiCard from '../../components/common/KpiCard';
import DataTable from '../../components/common/DataTable';
import Badge from '../../components/common/Badge';
import Icon from '../../components/common/Icon';
import PayslipContent, { PayslipPrintFooter } from '../../components/modals/PayslipModal';
import { LeaveCreateForm } from '../leave/LeaveRequestsPage';
import { OvertimeCreateForm } from '../timesheet/OvertimeRequestsPage';
import { TimesheetCreateForm } from '../timesheet/TimesheetDailyPage';
import { getPayrollItem } from '../../api/payroll';
import { useHcm } from '../../context/HcmContext';
import { useModal } from '../../context/ModalContext';
import { useToast } from '../../context/ToastContext';
import { NUM, initials, moneyValue, short } from '../../utils/format';
import { fmtDate } from '../../utils/dates';
import { activeAssignment, certStatus, payrollFor } from '../../utils/payrollCalc';
import { pageToPath } from '../../utils/navigation';

export default function EssPortalPage() {
  const { state, att, emp, project, essEmp, setEssEmp, myPayslips, syncLeaves, syncTimesheets } = useHcm();
  const { openModal, closeModal } = useModal();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const e = emp(essEmp);
  const bal = state.balances.find((b) => b.emp === e.id) || { quota: 12, used: 0, pending: 0 };
  const remain = Math.max(0, Number(bal.quota || 0) - Number(bal.used || 0) - Number(bal.pending || 0));
  const rec = state.recap.find((r) => r.emp === e.id) || { hadir: 0, telat: 0, hours: 0 };
  const myOt = state.overtimes.filter((o) => o.emp === e.id).reduce((s, o) => s + Number(o.hours || 0), 0);
  const p = payrollFor(state, e, 'November 2026');
  const anns = state.announcements.filter((a) => a.status === 'Publikasi').slice(0, 3);
  const myLeaves = state.leaves.filter((l) => l.emp === e.id);
  const myAssignments = activeAssignment(state, e.id);
  const myCerts = state.certificates.filter((c) => c.emp === e.id);

  const openSlip = async (itemId) => {
    try {
      const slip = await getPayrollItem(itemId);
      openModal({
        title: `Slip Gaji — ${slip.employee?.name || ''}`,
        body: <PayslipContent slip={slip} />,
        footer: <PayslipPrintFooter />,
      });
    } catch (err) {
      showToast(err.message);
    }
  };

  return (
    <>
      <PageHeader
        group="PORTAL PENGGUNA"
        title="Employee Self Service"
        sub="Portal karyawan untuk melihat cuti, absensi, slip gaji, penugasan, dan pengumuman."
        actions={
          <select
            id="essEmployee"
            className="period"
            value={essEmp}
            onChange={(eObj) => setEssEmp(eObj.target.value)}
          >
            {state.employees.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name} — {item.position}
              </option>
            ))}
          </select>
        }
      />

      <div className="ess-head">
        <div className="avatar-lg">{initials(e.name)}</div>
        <div>
          <h2>{e.name}</h2>
          <p>{e.position} · {e.dept} · {e.id}</p>
        </div>
        <div className="ess-spacer" />
        <div style={{ textAlign: 'right' }}>
          <div className="muted">Sisa Cuti</div>
          <b style={{ fontSize: 18, color: 'var(--blue)' }}>{remain} hari</b>
        </div>
      </div>

      <div className="kpis">
        <KpiCard label="SISA CUTI" value={`${remain} hari`} icon="calendar" delta={`dari ${bal.quota}`} desc="kuota tahunan" tone="green" />
        <KpiCard label="HADIR BULAN INI" value={`${rec.hadir} hari`} icon="clock" delta={`${rec.telat} terlambat`} desc="periode berjalan" />
        <KpiCard label="LEMBUR" value={`${NUM(myOt)} jam`} icon="timer" delta="Total" desc="pengajuan & disetujui" tone="purple" />
        <KpiCard label="SLIP GAJI" value={short(p.net)} icon="wallet" delta={p.status} desc="periode terakhir" />
        <KpiCard label="PENGAJUAN SAYA" value={NUM(myLeaves.length)} icon="clipboard" delta="cuti & izin" desc="total pengajuan" tone="orange" />
      </div>

      <div className="grid2">
        <Panel
          title="Pengajuan Cuti & Izin"
          sub="Status pengajuan milik karyawan."
          extra={
            <button
              type="button"
              className="link"
              onClick={() =>
                openModal({
                  title: 'Ajukan Cuti / Izin',
                  body: (
                    <LeaveCreateForm
                      employees={state.employees}
                      leaveTypes={state.leaveTypes}
                      balances={state.balances}
                      holidays={state.holidays}
                      defaultEmp={e.id}
                      onDone={async () => {
                        closeModal();
                        await syncLeaves();
                      }}
                    />
                  ),
                })
              }
            >
              Ajukan →
            </button>
          }
        >
          {myLeaves.length > 0 ? (
            <DataTable
              cols={['Jenis', 'Periode', 'Hari', 'Status']}
              rows={myLeaves.map((l) => [l.type, `${fmtDate(l.start)} – ${fmtDate(l.end)}`, l.days, <Badge key="s">{l.status}</Badge>])}
            />
          ) : (
            <div className="muted">Belum ada pengajuan.</div>
          )}
        </Panel>

        <Panel title="Slip Gaji Saya" sub="Slip yang sudah dibayar dan terhubung dengan akun Anda.">
          {myPayslips.length > 0 ? (
            <DataTable
              cols={['Periode', 'Bruto', 'Potongan', 'Netto', 'Aksi']}
              rows={myPayslips.map((slip) => [
                slip.period?.name || '—',
                moneyValue(slip.gross),
                moneyValue(slip.deduction),
                <b key="n">{moneyValue(slip.net)}</b>,
                <button key="a" type="button" className="link" onClick={() => openSlip(slip.id)}>Lihat Slip</button>,
              ])}
            />
          ) : (
            <div className="muted">Belum ada slip gaji berstatus Dibayar.</div>
          )}
        </Panel>
      </div>

      {att?.me && (
        <Panel
          title="Absensi Saya"
          sub="Serlok dari GPS perangkat; absen masuk harus di dalam radius lokasi kerja yang disetujui HRD."
        >
          <div className="row-actions">
            <button
              type="button"
              className="btn primary"
              onClick={() => navigate(pageToPath('attendance-today'))}
            >
              Absen Masuk / Pulang
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => navigate(pageToPath('attendance-location'))}
            >
              Ajukan Titik Lokasi
            </button>
          </div>
        </Panel>
      )}

      <div className="grid2">
        <Panel title="Penugasan Saya" sub="Penugasan proyek aktif.">
          {myAssignments.length > 0 ? (
            myAssignments.map((a) => (
              <div className="listrow" key={a.id}>
                <div>
                  <strong>{project(a.project).name}</strong>
                  <small>{fmtDate(a.start)} — {fmtDate(a.end)} · {project(a.project).site}</small>
                </div>
                <Badge>{a.status}</Badge>
              </div>
            ))
          ) : (
            <p className="muted">Tidak ada penugasan aktif.</p>
          )}
        </Panel>

        <Panel title="Pengumuman" sub="Informasi terbaru dari HRD.">
          {anns.length > 0 ? (
            anns.map((a) => (
              <div className="listrow" key={a.id}>
                <span className="square-icon"><Icon name="megaphone" /></span>
                <div style={{ flex: 1 }}>
                  <strong>{a.title}</strong>
                  <small>{a.category} · {fmtDate(a.date)}</small>
                </div>
                <button type="button" className="link" onClick={() => navigate(pageToPath('announcements'))}>Baca</button>
              </div>
            ))
          ) : (
            <p className="muted">Belum ada pengumuman.</p>
          )}
        </Panel>
      </div>

      <Panel title="Sertifikasi Saya" sub="Data kompetensi dan sertifikat.">
        {myCerts.length > 0 ? (
          myCerts.map((c) => (
            <div className="listrow" key={c.id}>
              <div>
                <strong>{c.name}</strong>
                <small>{fmtDate(c.expiry)}</small>
              </div>
              <Badge>{certStatus(c)}</Badge>
            </div>
          ))
        ) : (
          <p className="muted">Belum ada sertifikasi.</p>
        )}
      </Panel>

      <Panel title="Aksi Cepat Karyawan">
        <div className="quickgrid">
          <button
            type="button"
            className="quickbtn"
            onClick={() =>
              openModal({
                title: 'Ajukan Cuti / Izin',
                body: (
                  <LeaveCreateForm
                    employees={state.employees}
                    leaveTypes={state.leaveTypes}
                    balances={state.balances}
                    holidays={state.holidays}
                    defaultEmp={e.id}
                    onDone={async () => {
                      closeModal();
                      await syncLeaves();
                    }}
                  />
                ),
              })
            }
          >
            <span className="square-icon"><Icon name="calendar" /></span>Ajukan Cuti
          </button>
          <button
            type="button"
            className="quickbtn"
            onClick={() =>
              openModal({
                title: 'Ajukan Lembur',
                body: (
                  <OvertimeCreateForm
                    employees={state.employees}
                    defaultEmp={e.id}
                    onDone={async () => {
                      closeModal();
                      await syncTimesheets();
                    }}
                  />
                ),
              })
            }
          >
            <span className="square-icon"><Icon name="timer" /></span>Ajukan Lembur
          </button>
          <button
            type="button"
            className="quickbtn"
            onClick={() =>
              openModal({
                title: 'Isi Timesheet',
                body: (
                  <TimesheetCreateForm
                    state={state}
                    defaultEmp={e.id}
                    onDone={async () => {
                      closeModal();
                      await syncTimesheets();
                    }}
                  />
                ),
              })
            }
          >
            <span className="square-icon"><Icon name="clipboard" /></span>Isi Timesheet
          </button>
          <button type="button" className="quickbtn" onClick={() => navigate(pageToPath('payslips'))}>
            <span className="square-icon"><Icon name="file" /></span>Slip Gaji
          </button>
          <button type="button" className="quickbtn" onClick={() => navigate(pageToPath('announcements'))}>
            <span className="square-icon"><Icon name="megaphone" /></span>Pengumuman
          </button>
          <button type="button" className="quickbtn" onClick={() => navigate(pageToPath('employee-detail', e.id))}>
            <span className="square-icon"><Icon name="user" /></span>Profil Saya
          </button>
        </div>
      </Panel>
    </>
  );
}
