import { useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../api';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

type Amount = number | string;
interface Slip {
  id: number;
  source?: 'issued';
  employee?: { name?: string; code?: string; position?: { title?: string } };
  period?: { name: string };
  gross: Amount;
  deduction: Amount;
  net: Amount;
  payment_status?: string;
  lines?: { id: number; name: string; type: string; amount: Amount }[];
  payment?: { paid_on?: string; reference?: string };
  employee_id?: number;
}
interface Snapshot {
  period: string;
  periods: { period: string }[];
  items: Slip[];
}
const payroll = window as Window & {
  hcmPayslipsSnapshot?: () => Snapshot;
  hcmSelectSalaryCalcPeriod?: (period: string) => void;
  userRole?: string;
};
const money = (value: Amount) => new Intl.NumberFormat('id-ID', {
  style: 'currency', currency: 'IDR', maximumFractionDigits: 0
}).format(Number(value || 0));

function SlipDocument({ slip }: { slip: Slip }) {
  const earnings = (slip.lines || []).filter(line => line.type?.toLowerCase() === 'earning');
  const deductions = (slip.lines || []).filter(line => line.type?.toLowerCase() === 'deduction');
  const employee = slip.employee || {};
  const table = (rows: NonNullable<Slip['lines']>, total: Amount, label: string) => <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: 18 }}>
    <thead><tr style={{ background: '#16548c', color: '#fff' }}><th style={{ padding: 9, textAlign: 'left' }}>{label}</th><th style={{ padding: 9, textAlign: 'right' }}>Nominal</th></tr></thead>
    <tbody>{rows.map((line, index) => <tr key={line.id || index}><td style={{ padding: 8, borderBottom: '1px solid #d5dee6' }}>{line.name}</td><td style={{ padding: 8, borderBottom: '1px solid #d5dee6', textAlign: 'right' }}>{money(line.amount)}</td></tr>)}
      <tr style={{ background: '#eaf5fc', fontWeight: 700 }}><td style={{ padding: 9 }}>Total {label}</td><td style={{ padding: 9, textAlign: 'right' }}>{money(total)}</td></tr></tbody>
  </table>;
  return <div style={{ width: 794, minHeight: 1123, background: '#fff', color: '#1f2933', fontFamily: 'Arial, sans-serif', fontSize: 13, position: 'relative', paddingBottom: 110 }}>
    <img src="/assets/kop-laporan.jpg" alt="Kop laporan" style={{ width: '100%', display: 'block' }} />
    <div style={{ padding: '30px 55px' }}>
      <h2 style={{ textAlign: 'center', color: '#16548c', margin: '0 0 8px' }}>SLIP GAJI KARYAWAN</h2>
      <p style={{ textAlign: 'center', margin: '0 0 28px' }}>Periode {slip.period?.name || '—'}</p>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px 25px', marginBottom: 28 }}>
        <div><b>Nama</b><br />{employee.name || '—'}</div><div><b>Jabatan</b><br />{employee.position?.title || '—'}</div>
        <div><b>NIK / Kode</b><br />{employee.code || '—'}</div><div><b>Status pembayaran</b><br />{slip.payment_status || 'Belum Dibayar'}</div>
      </div>
      {table(earnings, slip.gross, 'Pendapatan')}{table(deductions, slip.deduction, 'Potongan')}
      <div style={{ display: 'flex', justifyContent: 'space-between', background: '#16548c', color: '#fff', padding: 18, fontSize: 18, fontWeight: 700 }}><span>GAJI BERSIH</span><span>{money(slip.net)}</span></div>
      <p style={{ marginTop: 20 }}>Referensi pembayaran: {slip.payment?.reference || '—'}</p>
      <div style={{ marginTop: 35, textAlign: 'right' }}><div style={{ display: 'inline-block', textAlign: 'center', width: 210 }}>Disetujui oleh,<br /><img src="/assets/ttd-stampel.jpg" alt="Tanda tangan" style={{ width: 95, height: 85, objectFit: 'contain', display: 'block', margin: '5px auto' }} /><b>CV. Teknologi Berjaya</b></div></div>
    </div>
    <img src="/assets/footer-laporan.png" alt="Footer laporan" style={{ position: 'absolute', bottom: 0, width: '100%' }} />
  </div>;
}

export default function Payslips() {
  const snapshot = payroll.hcmPayslipsSnapshot?.() || { period: '', periods: [], items: [] };
  const [period, setPeriod] = useState(new URLSearchParams(window.location.search).get('period') || snapshot.period);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<Slip | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [issued, setIssued] = useState<Slip[]>([]);
  const documentRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let active = true;
    api<Slip[]>('/api/issued-payslips').then(data => { if (active) setIssued(data); })
      .catch(cause => { if (active) setError(cause instanceof Error ? cause.message : 'Gagal memuat slip terbit.'); });
    return () => { active = false; };
  }, []);
  const issuedForPeriod = issued.filter(item => item.period?.name === period).map(item => ({ ...item, source: 'issued' as const }));
  const issuedEmployees = new Set(issuedForPeriod.map(item => item.employee_id));
  const items = [...issuedForPeriod, ...(snapshot.items || []).filter(item => !issuedEmployees.has(item.employee_id))];
  const rows = useMemo(() => items.filter(item => {
    const employee = item.employee || {};
    return [employee.name, employee.code, employee.position?.title]
      .some(value => String(value ?? '').toLowerCase().includes(query.trim().toLowerCase()));
  }), [items, query]);
  const gross = items.reduce((sum, item) => sum + Number(item.gross || 0), 0);
  const deduction = items.reduce((sum, item) => sum + Number(item.deduction || 0), 0);
  const net = items.reduce((sum, item) => sum + Number(item.net || 0), 0);
  const privileged = window.hcmCan?.('salary-calc') === true || window.hcmCan?.('salary-history') === true;

  const changePeriod = (event: React.ChangeEvent<HTMLSelectElement>) => {
    const value = event.target.value;
    setPeriod(value);
    setSelected(null);
    payroll.hcmSelectSalaryCalcPeriod?.(value);
  };

  const preview = async (item: Slip) => {
    setBusy(true); setError('');
    try { setSelected(await api<Slip>(item.source === 'issued' ? `/api/issued-payslips/${encodeURIComponent(item.id)}` : `/api/payroll-items/${encodeURIComponent(item.id)}`)); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Gagal memuat slip gaji.'); }
    finally { setBusy(false); }
  };

  const download = async () => {
    if (!selected || !documentRef.current) return;
    setBusy(true); setError('');
    try {
      await Promise.all(Array.from(documentRef.current.querySelectorAll('img')).map(image => image.decode().catch(() => undefined)));
      const canvas = await html2canvas(documentRef.current, { scale: 2, useCORS: true, backgroundColor: '#fff' });
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pageHeight = pdf.internal.pageSize.getHeight();
      const imageHeight = canvas.height * 210 / canvas.width;
      const image = canvas.toDataURL('image/png');
      for (let offset = 0; offset < imageHeight; offset += pageHeight) {
        if (offset) pdf.addPage();
        pdf.addImage(image, 'PNG', 0, -offset, 210, imageHeight);
      }
      pdf.save(`slip-gaji-${selected.employee?.code || selected.id}-${selected.period?.name || period}.pdf`.replace(/[\\/:*?"<>|]/g, '-'));
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Gagal membuat PDF.'); }
    finally { setBusy(false); }
  };

  return <main className="attendance-today-page">
    <header className="attendance-today-heading">
      <div><span className="attendance-eyebrow">PAYROLL</span><h1>Slip Gaji</h1><p>Rincian penghasilan dan potongan per periode.</p></div>
      <label className="attendance-period-select">Periode
        <select aria-label="Pilih periode slip gaji" value={period} onChange={changePeriod}>
          {(snapshot.periods || []).map(item => <option key={item.period} value={item.period}>{item.period}</option>)}
        </select>
      </label>
    </header>
    <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4 [&>div]:rounded-xl [&>div]:border [&>div]:border-slate-200 [&>div]:bg-white [&>div]:p-4 [&_span]:block [&_span]:text-sm [&_strong]:text-lg [&_strong]:tabular-nums">
      <div><span>Jumlah karyawan</span><strong>{items.length}</strong></div>
      <div><span>Total bruto</span><strong>{money(gross)}</strong></div>
      <div><span>Total potongan</span><strong>{money(deduction)}</strong></div>
      <div><span>Total netto</span><strong>{money(net)}</strong></div>
    </section>
    {error && <p role="alert" className="text-red-600">{error}</p>}
    <section className="attendance-card">
      <div className="attendance-card-heading">
        <div><h2>Daftar slip gaji</h2><p>{period || 'Pilih periode'} · {rows.length} dari {items.length} karyawan</p></div>
        <label className="attendance-search"><span aria-hidden="true">⌕</span><input aria-label="Cari slip gaji" placeholder="Cari nama atau NIK karyawan" value={query} onChange={event => setQuery(event.target.value)} /></label>
      </div>
      <div className="attendance-table-scroll"><table className="attendance-table">
        <thead><tr><th>Karyawan</th><th>Periode</th><th>Bruto</th><th>Potongan</th><th>Netto</th><th>Aksi</th></tr></thead>
        <tbody>{rows.map((item, index) => {
          const employee = item.employee || {};
          const status = item.payment_status || 'Belum Dibayar';
          const canOpen = privileged || status === 'Dibayar';
          return <tr key={item.id || index}>
            <td><strong>{employee.name || '—'}</strong><small>{employee.code || ''}</small></td>
            <td>{item.period?.name || period}</td>
            <td>{money(item.gross)}</td><td>{money(item.deduction)}</td><td><strong>{money(item.net)}</strong></td>
            <td>{canOpen ? <button disabled={busy} className="attendance-row-action attendance-row-action-neutral" onClick={() => preview(item)}>Preview / Unduh PDF</button> : <span className="attendance-muted">Belum tersedia</span>}</td>
          </tr>;
        })}{!rows.length && <tr><td colSpan={6} className="attendance-empty">{query ? 'Tidak ada slip yang cocok.' : 'Belum ada slip untuk periode ini.'}</td></tr>}</tbody>
      </table></div>
    </section>
    {selected && <div role="dialog" aria-modal="true" aria-label="Preview slip gaji" className="fixed inset-0 z-50 overflow-auto bg-slate-900/70 p-4">
      <div className="mx-auto mb-3 flex max-w-[794px] justify-end gap-2 rounded-lg bg-white p-3"><button type="button" className="attendance-secondary" onClick={() => setSelected(null)}>Tutup</button><button type="button" disabled={busy} className="attendance-primary" onClick={download}>{busy ? 'Memproses…' : 'Unduh PDF'}</button></div>
      <div ref={documentRef} className="mx-auto w-fit shadow-xl"><SlipDocument slip={selected} /></div>
    </div>}
  </main>;
}
