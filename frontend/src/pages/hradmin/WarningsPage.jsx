import { useState } from 'react';
import ListPageLayout from '../../components/common/ListPageLayout';
import AvatarCell from '../../components/common/AvatarCell';
import Badge from '../../components/common/Badge';
import Icon from '../../components/common/Icon';
import { createWarning } from '../../api/hrAdmin';
import { useHcm } from '../../context/HcmContext';
import { useModal } from '../../context/ModalContext';
import { useToast } from '../../context/ToastContext';
import { TODAY, fmtDate } from '../../utils/dates';

function WarningForm({ employees, onDone }) {
  const { showToast } = useToast();
  const [empCode, setEmpCode] = useState(employees[0]?.id || '');
  const [type, setType] = useState('SP 1');
  const [date, setDate] = useState(TODAY);
  const [valid, setValid] = useState('2027-06-07');
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const target = employees.find((x) => x.id === empCode);
      await createWarning({
        employee_id: target?._id,
        type,
        issued_date: date,
        valid_until: valid,
        reason,
      });
      showToast('Surat Peringatan diterbitkan.');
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
          <select className="select" value={empCode} onChange={(e) => setEmpCode(e.target.value)}>
            {employees.map((e) => <option key={e.id} value={e.id}>{e.name} — {e.position}</option>)}
          </select>
        </label>
        <label className="field">
          Jenis
          <select className="select" value={type} onChange={(e) => setType(e.target.value)}>
            {['Teguran', 'SP 1', 'SP 2', 'SP 3'].map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </label>
        <label className="field">Tanggal<input className="input" type="date" required value={date} onChange={(e) => setDate(e.target.value)} /></label>
        <label className="field">Berlaku Hingga<input className="input" type="date" required value={valid} onChange={(e) => setValid(e.target.value)} /></label>
        <label className="field full">Alasan<textarea className="textarea" required value={reason} onChange={(e) => setReason(e.target.value)} /></label>
      </div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 14 }}>
        <button type="submit" className="btn primary" disabled={saving}>Simpan</button>
      </div>
    </form>
  );
}

export default function WarningsPage() {
  const { state, emp, canManage, syncHrAdmin } = useHcm();
  const { openModal, closeModal } = useModal();

  return (
    <ListPageLayout
      group="HR ADMINISTRATION"
      title="Surat Peringatan"
      sub="Surat peringatan dan teguran yang diterbitkan HRD."
      actions={
        canManage ? (
          <button
            type="button"
            className="btn primary"
            onClick={() =>
              openModal({
                title: 'Terbitkan SP',
                body: (
                  <WarningForm
                    employees={state.employees}
                    onDone={async () => {
                      closeModal();
                      await syncHrAdmin();
                    }}
                  />
                ),
              })
            }
          >
            <Icon name="plus" /> Terbitkan SP
          </button>
        ) : null
      }
      stats={[
        { label: 'Aktif', value: state.warnings.filter((w) => w.status === 'Aktif').length, sub: 'surat' },
        { label: 'Selesai', value: state.warnings.filter((w) => w.status === 'Selesai').length, sub: 'surat' },
      ]}
      cols={['No. SP', 'Karyawan', 'Jenis', 'Tanggal', 'Alasan', 'Berlaku Hingga', 'Status']}
      rows={state.warnings.map((w) => [
        <b key="n">{w.no || w.number}</b>,
        <AvatarCell employee={emp(w.emp || w.employee?.code)} key="e" />,
        <Badge key="t" color="orange">{w.type}</Badge>,
        fmtDate(w.date || w.issued_date),
        w.reason,
        fmtDate(w.valid || w.valid_until),
        <Badge key="s">{w.status}</Badge>,
      ])}
    />
  );
}
