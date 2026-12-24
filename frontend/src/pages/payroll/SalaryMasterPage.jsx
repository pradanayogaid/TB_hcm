import { useState } from 'react';
import ListPageLayout from '../../components/common/ListPageLayout';
import AvatarCell from '../../components/common/AvatarCell';
import { useHcm } from '../../context/HcmContext';
import { useModal } from '../../context/ModalContext';
import { useToast } from '../../context/ToastContext';
import { FMT } from '../../utils/format';
import { allowanceFor, deductionFor } from '../../utils/payrollCalc';

function SalaryEditForm({ employee, onSave }) {
  const [base, setBase] = useState(employee.base ?? 0);
  const [allowance, setAllowance] = useState(allowanceFor(employee));
  const [demoPph, setDemoPph] = useState(deductionFor(employee).pph);
  const [demoBpjs, setDemoBpjs] = useState(deductionFor(employee).bpjs);
  const [employer, setEmployer] = useState(employee.employer ?? 250000);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({
      base: Number(base),
      allowance: Number(allowance),
      demoPph: Number(demoPph),
      demoBpjs: Number(demoBpjs),
      employer: Number(employer),
    });
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="formgrid">
        <label className="field">Gaji pokok<input className="input" type="number" min="0" required value={base} onChange={(e) => setBase(e.target.value)} /></label>
        <label className="field">Tunjangan<input className="input" type="number" min="0" required value={allowance} onChange={(e) => setAllowance(e.target.value)} /></label>
        <label className="field">PPh 21<input className="input" type="number" min="0" required value={demoPph} onChange={(e) => setDemoPph(e.target.value)} /></label>
        <label className="field">Iuran karyawan<input className="input" type="number" min="0" required value={demoBpjs} onChange={(e) => setDemoBpjs(e.target.value)} /></label>
        <label className="field">Iuran perusahaan<input className="input" type="number" min="0" required value={employer} onChange={(e) => setEmployer(e.target.value)} /></label>
      </div>
      <p className="footnote">Perubahan hanya memengaruhi payroll yang belum memiliki snapshot.</p>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 14 }}>
        <button type="submit" className="btn primary">Simpan</button>
      </div>
    </form>
  );
}

export default function SalaryMasterPage() {
  const { state, setState } = useHcm();
  const { openModal, closeModal } = useModal();
  const { showToast } = useToast();

  const openEdit = (e) => {
    openModal({
      title: `Ubah Nominal Gaji — ${e.name}`,
      body: (
        <SalaryEditForm
          employee={e}
          onSave={(vals) => {
            setState((prev) => ({
              ...prev,
              employees: prev.employees.map((x) => (x.id === e.id ? { ...x, ...vals } : x)),
            }));
            closeModal();
            showToast('Master gaji diperbarui.');
          }}
        />
      ),
    });
  };

  return (
    <ListPageLayout
      group="PAYROLL MANAGEMENT"
      title="Gaji Karyawan"
      sub="Master nominal gaji. Perubahan tidak mengubah snapshot payroll historis."
      cols={['Karyawan', 'Gaji pokok', 'Tunjangan', 'PPh 21', 'Iuran karyawan', 'Iuran perusahaan', 'Aksi']}
      rows={state.employees.map((e) => [
        <AvatarCell employee={e} key="e" />,
        FMT(e.base),
        FMT(allowanceFor(e)),
        FMT(deductionFor(e).pph),
        FMT(deductionFor(e).bpjs),
        FMT(e.employer ?? 250000),
        <button key="a" type="button" className="btn small" onClick={() => openEdit(e)}>Ubah nominal</button>,
      ])}
    />
  );
}
