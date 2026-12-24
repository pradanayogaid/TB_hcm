import { useState } from 'react';
import ListPageLayout from '../../components/common/ListPageLayout';
import AvatarCell from '../../components/common/AvatarCell';
import Badge from '../../components/common/Badge';
import PeriodPicker from '../../components/common/PeriodPicker';
import Icon from '../../components/common/Icon';
import { createSalaryAdjustment, decideSalaryAdjustment } from '../../api/payroll';
import { useHcm } from '../../context/HcmContext';
import { useModal } from '../../context/ModalContext';
import { useToast } from '../../context/ToastContext';
import { FMT } from '../../utils/format';

function AdjustmentForm({ employees, adjustmentEmployees, period, onDone }) {
  const { showToast } = useToast();
  const [empCode, setEmpCode] = useState(employees[0]?.id || '');
  const [component, setComponent] = useState('');
  const [amount, setAmount] = useState(500000);
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!period) return showToast('Periode payroll belum tersedia di server.');
    const targetEmp = adjustmentEmployees.find((x) => String(x.code) === String(empCode));
    if (!targetEmp) return showToast('Karyawan belum terpetakan ke backend.');
    if (!component.trim() || !reason.trim() || !Number(amount)) {
      return showToast('Komponen, nominal, dan alasan wajib diisi.');
    }
    setSaving(true);
    try {
      await createSalaryAdjustment({
        employee_id: Number(targetEmp.id),
        payroll_period_id: Number(period.id),
        component: component.trim(),
        amount: Number(amount),
        reason: reason.trim(),
      });
      showToast('Penyesuaian gaji tersimpan dan masuk alur approval.');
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
        <label className="field">Komponen<input className="input" required value={component} onChange={(e) => setComponent(e.target.value)} /></label>
        <label className="field">Nominal (Rp, negatif untuk potongan)<input className="input" type="number" step="1000" required value={amount} onChange={(e) => setAmount(e.target.value)} /></label>
        <label className="field full">Alasan<textarea className="textarea" required value={reason} onChange={(e) => setReason(e.target.value)} /></label>
      </div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 14 }}>
        <button type="submit" className="btn primary" disabled={saving}>Simpan</button>
      </div>
    </form>
  );
}

export default function SalaryAdjustmentsPage() {
  const { state, emp, payPeriod, periodsByName, adjustmentEmployees, canManage, syncPayroll } = useHcm();
  const { openModal, closeModal } = useModal();
  const { showToast } = useToast();

  const handleDecision = async (a, status) => {
    if (!a.pk) return showToast('Penyesuaian belum tersinkron.');
    if (state.batches?.[a.period || payPeriod]) return showToast('Periode payroll sudah memiliki snapshot.');
    try {
      await decideSalaryAdjustment(a.pk, status);
      await syncPayroll();
      showToast('Keputusan penyesuaian gaji dikirim ke backend.');
    } catch (err) {
      showToast(err.message);
    }
  };

  return (
    <ListPageLayout
      group="PAYROLL MANAGEMENT"
      title="Penyesuaian Gaji"
      sub="Tunjangan, bonus, dan potongan tambahan pada periode berjalan."
      actions={
        <>
          <PeriodPicker />
          {canManage && (
            <button
              type="button"
              className="btn primary"
              onClick={() =>
                openModal({
                  title: 'Tambah Penyesuaian Gaji',
                  body: (
                    <AdjustmentForm
                      employees={state.employees}
                      adjustmentEmployees={adjustmentEmployees}
                      period={periodsByName[payPeriod]}
                      onDone={async () => {
                        closeModal();
                        await syncPayroll();
                      }}
                    />
                  ),
                })
              }
            >
              <Icon name="plus" /> Tambah Penyesuaian
            </button>
          )}
        </>
      }
      stats={[
        { label: 'Menunggu', value: state.adjustments.filter((a) => a.status === 'Menunggu').length, sub: 'pengajuan' },
        { label: 'Net Nominal', value: FMT(state.adjustments.reduce((s, a) => s + Number(a.amount || 0), 0)), sub: 'total' },
      ]}
      cols={['No. Penyesuaian', 'Karyawan', 'Komponen', 'Nominal', 'Alasan', 'Status', 'Aksi']}
      rows={state.adjustments.map((a) => [
        <b key="i">{a.id}</b>,
        <AvatarCell employee={emp(a.emp)} key="e" />,
        a.component,
        a.amount < 0 ? <span key="m" className="neg">{FMT(a.amount)}</span> : FMT(a.amount),
        a.reason,
        <Badge key="s">{a.status}</Badge>,
        a.status === 'Menunggu' ? (
          <div key="a" className="row-actions">
            <button type="button" className="btn mini primary" onClick={() => handleDecision(a, 'Disetujui')}>Setujui</button>
            <button type="button" className="btn mini" onClick={() => handleDecision(a, 'Ditolak')}>Tolak</button>
          </div>
        ) : (
          '—'
        ),
      ])}
    />
  );
}
