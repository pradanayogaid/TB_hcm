import Icon from '../common/Icon';
import { moneyValue } from '../../utils/format';

export default function PayslipContent({ slip }) {
  if (!slip) return <div className="muted">Data slip tidak ditemukan.</div>;
  const e = slip.employee || {};
  const period = slip.period || {};
  const lines = Array.isArray(slip.lines) ? slip.lines : [];
  const earnings = lines.filter((x) => String(x.type || '').toLowerCase() === 'earning');
  const deductions = lines.filter((x) => String(x.type || '').toLowerCase() === 'deduction');
  const payment = slip.payment || {};

  return (
    <div className="payslip">
      <div className="payslip-head">
        <div>
          <h3>SLIP GAJI KARYAWAN</h3>
          <div className="muted">Periode {period.name || '—'}</div>
          <div className="muted">CV Teknologi Berjaya</div>
        </div>
        <img src="/assets/logo-tekber.png" alt="TekBer" />
      </div>

      <div className="payslip-meta">
        <div><span>Nama Karyawan</span><b>{e.name || '—'}</b></div>
        <div><span>NIK / ID</span><b>{e.code || '—'}</b></div>
        <div><span>Jabatan</span><b>{e.position?.title || '—'}</b></div>
        <div><span>Departemen</span><b>{e.position?.department?.name || '—'}</b></div>
        <div><span>Status Pembayaran</span><b>{slip.payment_status || '—'}</b></div>
        <div>
          <span>Tanggal Pembayaran</span>
          <b>{slip.payment_status === 'Dibayar' ? payment.paid_on || '—' : 'Belum dibayar'}</b>
        </div>
      </div>

      <div className="payslip-cols">
        <div>
          <div className="panel-title">Pendapatan</div>
          <table className="payslip-table">
            <thead>
              <tr><th>Komponen</th><th>Nominal</th></tr>
            </thead>
            <tbody>
              {earnings.length > 0 ? (
                earnings.map((x, idx) => (
                  <tr key={idx}>
                    <td>{x.name || 'Komponen'}</td>
                    <td>{moneyValue(x.amount)}</td>
                  </tr>
                ))
              ) : (
                <tr><td colSpan={2}>Tidak ada rincian.</td></tr>
              )}
              <tr>
                <td><b>Total Bruto</b></td>
                <td><b>{moneyValue(slip.gross)}</b></td>
              </tr>
            </tbody>
          </table>
        </div>

        <div>
          <div className="panel-title">Potongan</div>
          <table className="payslip-table">
            <thead>
              <tr><th>Komponen</th><th>Nominal</th></tr>
            </thead>
            <tbody>
              {deductions.length > 0 ? (
                deductions.map((x, idx) => (
                  <tr key={idx}>
                    <td>{x.name || 'Komponen'}</td>
                    <td>{moneyValue(x.amount)}</td>
                  </tr>
                ))
              ) : (
                <tr><td colSpan={2}>Tidak ada rincian.</td></tr>
              )}
              <tr>
                <td><b>Total Potongan</b></td>
                <td><b>{moneyValue(slip.deduction)}</b></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div className="payslip-total">
        <span>GAJI BERSIH</span>
        <b>{moneyValue(slip.net)}</b>
      </div>
      <p className="footnote">Referensi pembayaran: {payment.reference || '—'}</p>
    </div>
  );
}

export function PayslipPrintFooter() {
  return (
    <button type="button" className="btn primary" onClick={() => window.print()}>
      <Icon name="printer" /> Cetak Slip
    </button>
  );
}
