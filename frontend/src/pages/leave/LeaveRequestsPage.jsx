import { useState } from 'react';
import ListPageLayout from '../../components/common/ListPageLayout';
import AvatarCell from '../../components/common/AvatarCell';
import Badge from '../../components/common/Badge';
import InfoField from '../../components/common/InfoField';
import Icon from '../../components/common/Icon';
import { createLeave, decideLeave } from '../../api/leave';
import { useHcm } from '../../context/HcmContext';
import { useModal } from '../../context/ModalContext';
import { useToast } from '../../context/ToastContext';
import { TODAY, fmtDate, fmtDateTime, workDays } from '../../utils/dates';

export function LeaveCreateForm({ employees, leaveTypes, balances, holidays, defaultEmp, onDone }) {
  const { showToast } = useToast();
  const activeTypes = leaveTypes.filter((t) => t.status === 'Aktif');
  const [empCode, setEmpCode] = useState(defaultEmp || employees[0]?.id || 'EMP-001');
  const [type, setType] = useState(activeTypes[0]?.name || 'Cuti Tahunan');
  const [start, setStart] = useState(TODAY);
  const [end, setEnd] = useState(TODAY);
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);

  const bal = balances.find((b) => b.emp === empCode);
  const quota = Number(bal?.quota || 0);
  const used = Number(bal?.used || 0);
  const pending = Number(bal?.pending || 0);
  const remaining = Math.max(0, quota - used - pending);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;
    if (end < start) return showToast('Tanggal selesai harus setelah atau sama dengan tanggal mulai.');
    const tObj = leaveTypes.find((x) => x.name === type) || {};
    const days = workDays(start, end, holidays);
    if (!days && !tObj.calendar) return showToast('Tidak ada hari kerja pada rentang ini.');
    if (tObj.deducts && bal && days > remaining) return showToast('Saldo cuti tahunan tidak mencukupi.');

    setSaving(true);
    try {
      const res = await createLeave({ emp: empCode, type, start_date: start, end_date: end, reason });
      showToast(`Pengajuan cuti ${res?.number || ''} terkirim.`);
      onDone();
    } catch (err) {
      showToast(err.message || 'Pengajuan gagal dikirim.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="formgrid">
        <label className="field">
          Karyawan
          <select className="select" value={empCode} onChange={(e) => setEmpCode(e.target.value)}>
            {employees.map((e) => (
              <option key={e.id} value={e.id}>{e.name} — {e.position}</option>
            ))}
          </select>
        </label>
        <label className="field">
          Jenis Cuti
          <select className="select" value={type} onChange={(e) => setType(e.target.value)}>
            {activeTypes.map((t) => <option key={t.name} value={t.name}>{t.name}</option>)}
          </select>
        </label>
        <div className="field full">
          Informasi Saldo Cuti
          <div className="muted">
            {bal
              ? `Jatah: ${quota} hari | Terpakai: ${used} hari | Menunggu: ${pending} hari | Sisa: ${remaining} hari`
              : 'Data saldo cuti karyawan ini tidak tersedia.'}
          </div>
        </div>
        <label className="field">
          Tanggal Mulai
          <input className="input" type="date" required value={start} onChange={(e) => setStart(e.target.value)} />
        </label>
        <label className="field">
          Tanggal Selesai
          <input className="input" type="date" required value={end} onChange={(e) => setEnd(e.target.value)} />
        </label>
        <label className="field full">
          Alasan
          <textarea className="textarea" required value={reason} onChange={(e) => setReason(e.target.value)} />
        </label>
      </div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 14 }}>
        <button type="submit" className="btn primary" disabled={saving}>Kirim Pengajuan</button>
      </div>
    </form>
  );
}

export default function LeaveRequestsPage() {
  const { state, emp, liveFlags, syncLeaves } = useHcm();
  const { openModal, closeModal } = useModal();
  const { showToast } = useToast();

  const handleDecision = async (l, status) => {
    if (!l.pk) return showToast('Data belum tersinkron. Muat ulang halaman.');
    try {
      await decideLeave(l.pk, status);
      await syncLeaves();
      closeModal();
      showToast(`Pengajuan ${status.toLowerCase()}.`);
    } catch (err) {
      showToast(err.message || 'Keputusan gagal diproses.');
    }
  };

  const openDetail = (l) => {
    openModal({
      title: `Pengajuan Cuti — ${l.no}`,
      body: (
        <div className="formgrid">
          <InfoField label="Karyawan" value={emp(l.emp).name} />
          <InfoField label="Jenis" value={l.type} />
          <InfoField label="Periode" value={`${fmtDate(l.start)} – ${fmtDate(l.end)}`} />
          <InfoField label="Jumlah Hari" value={`${l.days} hari`} />
          <InfoField label="Status" value={<Badge>{l.status}</Badge>} />
          <InfoField label="Alasan" value={l.reason} />
        </div>
      ),
    });
  };

  return (
    <ListPageLayout
      group="LEAVE MANAGEMENT"
      title="Pengajuan Cuti & Izin"
      sub="Semua pengajuan cuti, izin, dan sakit beserta statusnya."
      actions={
        <button
          type="button"
          className="btn primary"
          onClick={() =>
            openModal({
              title: 'Ajukan Cuti / Izin',
              body: (
                <LeaveCreateForm
                  employees={state.employees}
                  leaveTypes={state.leaveTypes}
                  balances={state.balances}
                  holidays={state.holidays}
                  onDone={async () => {
                    closeModal();
                    await syncLeaves();
                  }}
                />
              ),
            })
          }
        >
          <Icon name="plus" /> Ajukan Cuti
        </button>
      }
      stats={[
        { label: 'Menunggu', value: state.leaves.filter((l) => l.status === 'Menunggu').length, sub: 'pengajuan' },
        { label: 'Disetujui', value: state.leaves.filter((l) => l.status === 'Disetujui').length, sub: 'pengajuan' },
      ]}
      cols={['No. Pengajuan', 'Karyawan', 'Jenis', 'Periode', 'Hari', 'Diajukan', 'Status', 'Aksi']}
      rows={state.leaves.map((l) => {
        const canDecide = l.status === 'Menunggu' && (liveFlags.leave ? l.canDecide : true);
        return [
          <b key="n">{l.no}</b>,
          <AvatarCell employee={emp(l.emp)} key="e" />,
          l.type,
          `${fmtDate(l.start)} – ${fmtDate(l.end)}`,
          l.days,
          fmtDateTime(l.requested),
          <Badge key="s">{l.status}</Badge>,
          <div key="a" className="row-actions">
            <button type="button" className="link" onClick={() => openDetail(l)}>Detail</button>
            {canDecide && (
              <>
                <button type="button" className="btn mini primary" onClick={() => handleDecision(l, 'Disetujui')}>Setujui</button>
                <button type="button" className="btn mini" onClick={() => handleDecision(l, 'Ditolak')}>Tolak</button>
              </>
            )}
          </div>,
        ];
      })}
    />
  );
}
