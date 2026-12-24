import { useEffect, useState } from 'react';
import ListPageLayout from '../../components/common/ListPageLayout';
import Badge from '../../components/common/Badge';
import { createContract } from '../../api/records';
import { useHcm } from '../../context/HcmContext';
import { useModal } from '../../context/ModalContext';
import { useToast } from '../../context/ToastContext';
import { contractRemaining, day } from '../../utils/dates';

function ContractForm({ employees, onDone }) {
  const { showToast } = useToast();
  const [saving, setSaving] = useState(false);
  const [employeeId, setEmployeeId] = useState(String(employees[0]?._id || ''));
  const [number, setNumber] = useState('');
  const [employmentType, setEmploymentType] = useState('Kontrak');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      await createContract({
        employee_id: employeeId,
        number,
        employment_type: employmentType,
        start_date: startDate,
        end_date: endDate || null,
      });
      showToast('Kontrak tersimpan.');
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
          <select className="select" required value={employeeId} onChange={(e) => setEmployeeId(e.target.value)}>
            {employees.map((e) => (
              <option key={e._id} value={e._id}>{e.id} - {e.name}</option>
            ))}
          </select>
        </label>
        <label className="field">
          Nomor Kontrak
          <input className="input" required value={number} onChange={(e) => setNumber(e.target.value)} />
        </label>
        <label className="field">
          Tipe
          <select className="select" value={employmentType} onChange={(e) => setEmploymentType(e.target.value)}>
            {['Kontrak', 'Magang', 'Tetap'].map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </label>
        <label className="field">
          Mulai
          <input className="input" type="date" required value={startDate} onChange={(e) => setStartDate(e.target.value)} />
        </label>
        <label className="field">
          Berakhir (kosongkan jika Tetap)
          <input className="input" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
        </label>
      </div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 14 }}>
        <button type="submit" className="btn primary" disabled={saving}>Simpan</button>
      </div>
    </form>
  );
}

export default function EmployeeContractsPage() {
  const { state, records, canManage, syncRecords } = useHcm();
  const { openModal, closeModal } = useModal();

  useEffect(() => {
    syncRecords().catch(() => {});
  }, [syncRecords]);

  return (
    <ListPageLayout
      group="EMPLOYEE MANAGEMENT"
      title="Kontrak Kerja"
      sub="Riwayat kontrak dan sisa masa berlaku setiap karyawan."
      actions={
        canManage ? (
          <button
            type="button"
            className="btn primary"
            onClick={() =>
              openModal({
                title: 'Tambah Kontrak',
                body: (
                  <ContractForm
                    employees={state.employees.filter((e) => e._id)}
                    onDone={async () => {
                      closeModal();
                      await syncRecords();
                    }}
                  />
                ),
              })
            }
          >
            Tambah Kontrak
          </button>
        ) : null
      }
      cols={['Karyawan', 'Tipe', 'Mulai', 'Berakhir', 'Sisa Masa Kontrak']}
      rows={records.contracts.map((c) => {
        const remaining = contractRemaining(c.end_date);
        return [
          <div key="w"><b>{c.employee?.name}</b><div className="muted">{c.employee?.code}</div></div>,
          <Badge key="t">{c.employment_type}</Badge>,
          day(c.start_date),
          day(c.end_date),
          <Badge key="r" color={remaining.tone}>{remaining.label}</Badge>,
        ];
      })}
    />
  );
}
