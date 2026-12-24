import { useState } from 'react';
import ListPageLayout from '../../components/common/ListPageLayout';
import AvatarCell from '../../components/common/AvatarCell';
import Badge from '../../components/common/Badge';
import PeriodPicker from '../../components/common/PeriodPicker';
import InfoField from '../../components/common/InfoField';
import { confirmPayrollPayments } from '../../api/payroll';
import { useHcm } from '../../context/HcmContext';
import { useModal } from '../../context/ModalContext';
import { useToast } from '../../context/ToastContext';
import { FMT } from '../../utils/format';
import { TODAY, fmtDate } from '../../utils/dates';

function ConfirmPaymentForm({ employee, row, periodId, onDone }) {
  const { showToast } = useToast();
  const [paidOn, setPaidOn] = useState(TODAY);
  const [reference, setReference] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!reference.trim()) return showToast('Referensi wajib diisi.');
    setSaving(true);
    try {
      await confirmPayrollPayments(periodId, {
        paid_on: paidOn,
        reference: reference.trim(),
        employee_ids: [row.employee_id],
      });
      showToast('Pembayaran karyawan berhasil dikonfirmasi.');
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
        <InfoField label="Karyawan" value={employee.name} />
        <InfoField label="Netto" value={FMT(row.net)} />
        <label className="field">Tanggal pembayaran<input className="input" type="date" required value={paidOn} onChange={(e) => setPaidOn(e.target.value)} /></label>
        <label className="field">Referensi transaksi<input className="input" required value={reference} onChange={(e) => setReference(e.target.value)} /></label>
      </div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 14 }}>
        <button type="submit" className="btn primary" disabled={saving}>Konfirmasi</button>
      </div>
    </form>
  );
}

export default function SalaryPaymentsPage() {
  const { state, emp, payPeriod, periodsByName, syncPayroll } = useHcm();
  const { openModal, closeModal } = useModal();
  const { showToast } = useToast();

  const batch = state.batches[payPeriod];
  const periodObj = periodsByName[payPeriod];

  const rows = batch
    ? Object.entries(batch.rows || {}).map(([id, r]) => {
        const paidInfo = batch.paid?.[id];
        return [
          <AvatarCell employee={emp(id)} key="e" />,
          FMT(r.net),
          paidInfo ? fmtDate(paidInfo.date) : '—',
          paidInfo?.ref || '—',
          <Badge key="s">{paidInfo ? 'Dibayar' : 'Belum dibayar'}</Badge>,
          !paidInfo && batch.journal === 'POSTED (MOCK)' ? (
            <button
              key="a"
              type="button"
              className="btn small"
              onClick={() => {
                if (!periodObj) return showToast('Periode belum tersedia di server.');
                openModal({
                  title: 'Konfirmasi Pembayaran Manual',
                  body: (
                    <ConfirmPaymentForm
                      employee={emp(id)}
                      row={r}
                      periodId={periodObj.id}
                      onDone={async () => {
                        closeModal();
                        await syncPayroll();
                      }}
                    />
                  ),
                });
              }}
            >
              Konfirmasi
            </button>
          ) : (
            '—'
          ),
        ];
      })
    : [];

  return (
    <ListPageLayout
      group="PAYROLL MANAGEMENT"
      title="Catatan Pembayaran"
      sub="Finance mencatat pembayaran manual per karyawan setelah posting mock."
      actions={<PeriodPicker />}
      cols={['Karyawan', 'Netto', 'Tanggal', 'Referensi', 'Status', 'Aksi']}
      rows={rows}
      note="Status pembayaran per karyawan dicatat terpisah dari status payroll."
    />
  );
}
