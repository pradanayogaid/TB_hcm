import { useState } from 'react';
import ListPageLayout from '../../components/common/ListPageLayout';
import AvatarCell from '../../components/common/AvatarCell';
import Badge from '../../components/common/Badge';
import InfoField from '../../components/common/InfoField';
import Icon from '../../components/common/Icon';
import { createOvertime } from '../../api/timesheet';
import { useHcm } from '../../context/HcmContext';
import { useModal } from '../../context/ModalContext';
import { useToast } from '../../context/ToastContext';
import { NUM } from '../../utils/format';
import { TODAY, fmtDate } from '../../utils/dates';

export function OvertimeCreateForm({ employees, defaultEmp, onDone }) {
  const { showToast } = useToast();
  const [empCode, setEmpCode] = useState(defaultEmp || employees[0]?.id || 'EMP-001');
  const [date, setDate] = useState(TODAY);
  const [hours, setHours] = useState(2);
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await createOvertime({
        emp: empCode,
        work_date: date,
        hours: parseInt(hours, 10) || 0,
        reason,
      });
      showToast(`Pengajuan lembur ${res?.number || ''} terkirim.`);
      onDone();
    } catch (err) {
      showToast(err.message || 'Pengajuan lembur gagal dikirim.');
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
            {employees.map((e) => <option key={e.id} value={e.id}>{e.name} — {e.position}</option>)}
          </select>
        </label>
        <label className="field">Tanggal<input className="input" type="date" required value={date} onChange={(e) => setDate(e.target.value)} /></label>
        <label className="field">Jumlah Jam<input className="input" type="number" min="1" max="12" required value={hours} onChange={(e) => setHours(e.target.value)} /></label>
        <label className="field full">Alasan / Pekerjaan<textarea className="textarea" required value={reason} onChange={(e) => setReason(e.target.value)} /></label>
      </div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 14 }}>
        <button type="submit" className="btn primary" disabled={saving}>Kirim Pengajuan</button>
      </div>
    </form>
  );
}

export default function OvertimeRequestsPage() {
  const { state, emp, syncTimesheets } = useHcm();
  const { openModal, closeModal } = useModal();

  const openDetail = (o) => {
    openModal({
      title: `Pengajuan Lembur — ${o.no}`,
      body: (
        <div className="formgrid">
          <InfoField label="Karyawan" value={emp(o.emp).name} />
          <InfoField label="Tanggal" value={fmtDate(o.date)} />
          <InfoField label="Jam" value={`${o.hours} jam`} />
          <InfoField label="Status" value={<Badge>{o.status}</Badge>} />
          <InfoField label="Alasan" value={o.reason} />
        </div>
      ),
    });
  };

  return (
    <ListPageLayout
      group="TIMESHEET & OVERTIME"
      title="Pengajuan Lembur"
      sub="Pengajuan lembur beserta alasan dan status persetujuan."
      actions={
        <button
          type="button"
          className="btn primary"
          onClick={() =>
            openModal({
              title: 'Ajukan Lembur',
              body: (
                <OvertimeCreateForm
                  employees={state.employees}
                  onDone={async () => {
                    closeModal();
                    await syncTimesheets();
                  }}
                />
              ),
            })
          }
        >
          <Icon name="plus" /> Ajukan Lembur
        </button>
      }
      stats={[
        { label: 'Total Jam', value: NUM(state.overtimes.reduce((s, o) => s + Number(o.hours || 0), 0)), sub: 'jam' },
        { label: 'Menunggu', value: state.overtimes.filter((o) => o.status === 'Menunggu').length, sub: 'pengajuan' },
      ]}
      cols={['No. Lembur', 'Karyawan', 'Tanggal', 'Jam', 'Alasan', 'Status', 'Aksi']}
      rows={state.overtimes.map((o) => [
        <b key="n">{o.no}</b>,
        <AvatarCell employee={emp(o.emp)} key="e" />,
        fmtDate(o.date),
        `${o.hours} jam`,
        o.reason,
        <Badge key="s">{o.status}</Badge>,
        <button key="d" type="button" className="link" onClick={() => openDetail(o)}>Detail</button>,
      ])}
    />
  );
}
