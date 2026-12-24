import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ListPageLayout from '../../components/common/ListPageLayout';
import Badge from '../../components/common/Badge';
import PeriodPicker from '../../components/common/PeriodPicker';
import Icon from '../../components/common/Icon';
import { calculatePayrollPeriod, createPayrollBatch, createPayrollPeriod } from '../../api/payroll';
import { useHcm } from '../../context/HcmContext';
import { useModal } from '../../context/ModalContext';
import { useToast } from '../../context/ToastContext';
import { MONTHS_FULL, fmtDate } from '../../utils/dates';
import { payrollTotals } from '../../utils/payrollCalc';
import { pageToPath } from '../../utils/navigation';

function AddPeriodForm({ onDone }) {
  const { showToast } = useToast();
  const nxt = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1);
  const [month, setMonth] = useState(nxt.getMonth() + 1);
  const [year, setYear] = useState(nxt.getFullYear());
  const [payDate, setPayDate] = useState(`${nxt.getFullYear()}-${String(nxt.getMonth() + 1).padStart(2, '0')}-26`);
  const [saving, setSaving] = useState(false);

  const syncPayDate = (y, m) => setPayDate(`${y}-${String(m).padStart(2, '0')}-26`);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await createPayrollPeriod({ year: Number(year), month: Number(month), pay_date: payDate });
      showToast('Periode payroll berhasil ditambahkan.');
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
          Bulan
          <select
            className="select"
            value={month}
            onChange={(e) => {
              const m = Number(e.target.value);
              setMonth(m);
              syncPayDate(year, m);
            }}
          >
            {MONTHS_FULL.map((n, i) => <option key={n} value={i + 1}>{n}</option>)}
          </select>
        </label>
        <label className="field">
          Tahun
          <select
            className="select"
            value={year}
            onChange={(e) => {
              const y = Number(e.target.value);
              setYear(y);
              syncPayDate(y, month);
            }}
          >
            {[year - 1, year, year + 1, year + 2].map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
        </label>
        <label className="field">
          Tanggal Bayar
          <input className="input" type="date" required value={payDate} onChange={(e) => setPayDate(e.target.value)} />
        </label>
      </div>
      <p className="muted" style={{ marginTop: 10 }}>
        Periode baru berstatus Draft. Tanggal bayar default tanggal 26 dan boleh diubah.
      </p>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 14 }}>
        <button type="submit" className="btn primary" disabled={saving}>Simpan Periode</button>
      </div>
    </form>
  );
}

export default function SalaryPeriodsPage() {
  const { state, payPeriod, periodsByName, canManage, syncPayroll } = useHcm();
  const { openModal, closeModal } = useModal();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const handleProcessPeriod = async () => {
    if (state.batches[payPeriod]) {
      return navigate(pageToPath('payroll-batch-approval'));
    }
    const p = periodsByName[payPeriod];
    if (!p) return showToast(`Periode ${payPeriod} belum tersedia di server.`);
    try {
      if (p.status === 'Draft') {
        await calculatePayrollPeriod(p.id);
      }
      await createPayrollBatch(p.id);
      await syncPayroll();
      showToast('Snapshot payroll berhasil dibuat.');
    } catch (err) {
      showToast(err.message);
    }
  };

  return (
    <ListPageLayout
      group="PAYROLL MANAGEMENT"
      title="Periode Penggajian"
      sub="Periode payroll, tanggal bayar, dan status proses."
      actions={
        <>
          <PeriodPicker />
          {canManage && (
            <>
              <button type="button" className="btn primary" onClick={handleProcessPeriod}>
                <Icon name="calculator" /> Hitung Periode
              </button>
              <button
                type="button"
                className="btn"
                onClick={() =>
                  openModal({
                    title: 'Tambah Periode Payroll',
                    body: (
                      <AddPeriodForm
                        onDone={async () => {
                          closeModal();
                          await syncPayroll();
                        }}
                      />
                    ),
                  })
                }
              >
                <Icon name="calendar" /> Tambah Periode
              </button>
            </>
          )}
        </>
      }
      cols={['Periode', 'Tanggal Bayar', 'Jumlah Karyawan', 'Status']}
      rows={state.periods.map((p) => [
        <b key="p">{p.period}</b>,
        fmtDate(p.payDate),
        payrollTotals(state, p.period).count,
        <Badge key="s">{p.status}</Badge>,
      ])}
      note="Snapshot, approval, posting mock, dan pembayaran dicatat terpisah."
    />
  );
}
