import { useState, useEffect } from 'react';
import { api } from '../api';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';

const money = value => new Intl.NumberFormat('id-ID', {
  style: 'currency', currency: 'IDR', maximumFractionDigits: 0
}).format(Number(value || 0));

function generateSlipHTML(employee, period, gross, deduction, net, components = []) {
  const monthNames = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  const monthName = monthNames[period.month - 1] || '';
  const backendUrl = '';
  const kopUrl = backendUrl + '/assets/kop-laporan.jpg';
  const footerUrl = backendUrl + '/assets/footer-laporan.png';
  const ttdUrl = backendUrl + '/assets/ttd-stampel.jpg';

  const formatRupiah = (num) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(Number(num || 0));

  const formatTerbilang = (num) => {
    const bilangan = ['nol', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas'];
    const x = Math.floor(Number(num || 0));
    if (x < 12) return bilangan[x];
    if (x < 20) return formatTerbilang(x - 10) + ' belas';
    if (x < 100) return formatTerbilang(Math.floor(x / 10)) + ' puluh ' + (x % 10 === 0 ? '' : formatTerbilang(x % 10));
    if (x < 200) return 'seratus ' + formatTerbilang(x - 100);
    if (x < 1000) return formatTerbilang(Math.floor(x / 100)) + ' ratus ' + (x % 100 === 0 ? '' : formatTerbilang(x % 100));
    if (x < 2000) return 'seribu ' + formatTerbilang(x - 1000);
    if (x < 1000000) return formatTerbilang(Math.floor(x / 1000)) + ' ribu ' + (x % 1000 === 0 ? '' : formatTerbilang(x % 1000));
    if (x < 1000000000) return formatTerbilang(Math.floor(x / 1000000)) + ' juta ' + (x % 1000000 === 0 ? '' : formatTerbilang(x % 1000000));
    return x.toString();
  };

  const pendapatanRows = components.filter(c => c.type === 'Earning').map(c => ({ name: c.name, amount: Number(c.value || 0) }));
  const totalPendapatan = pendapatanRows.reduce((sum, r) => sum + r.amount, 0);
  const potonganRows = components.filter(c => c.type === 'Deduction').map(c => ({ name: c.name, amount: Math.abs(Number(c.value || 0)) }));
  const totalPotongan = potonganRows.reduce((sum, r) => sum + r.amount, 0);
  const finalGross = gross || totalPendapatan;
  const finalDeduction = deduction || totalPotongan;
  const finalNet = net || (finalGross - finalDeduction);

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>Slip Gaji - ${employee?.name || 'Karyawan'}</title>
  <style>
    @page { size: A4 portrait; margin: 0; }
    * { margin: 0; padding: 0; box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    body { font-family: 'Segoe UI', Arial, sans-serif; font-size: 11px; color: #1F2933; background: #f5f5f5; padding: 0; }
    .page { width: 210mm; min-height: 297mm; margin: 0 auto; background: white; position: relative; }
    .header-img { width: 100%; height: auto; display: block; }
    .footer-img { width: 100%; height: auto; display: block; position: absolute; bottom: 0; left: 0; }
    .content { padding: 15mm 15mm 20mm; }
    .title { text-align: center; font-size: 16px; font-weight: bold; color: #16548C; margin-bottom: 8px; letter-spacing: 1px; }
    .title-line { width: 60px; height: 2px; background: #C62128; margin: 0 auto 15px; }
    .period-text { text-align: center; font-size: 12px; color: #666; margin-bottom: 20px; }
    .employee-info { display: table; width: 100%; margin-bottom: 20px; border-collapse: collapse; }
    .employee-info td { padding: 4px 8px; }
    .employee-info .label { font-weight: 600; color: #16548C; width: 120px; }
    .employee-info .value { color: #1F2933; }
    .table-section { margin-bottom: 15px; }
    .table-header { background: #16548C; color: white; padding: 8px 12px; font-weight: 600; font-size: 11px; }
    .salary-table { width: 100%; border-collapse: collapse; border: 1px solid #D5DEE6; }
    .salary-table td { padding: 8px 10px; border: 1px solid #D5DEE6; font-size: 11px; }
    .salary-table .col-name { width: 65%; }
    .salary-table .col-amount { width: 35%; text-align: right; }
    .salary-table .row-total { background: #EAF5FC; font-weight: 600; }
    .salary-table .row-total td { color: #16548C; }
    .take-home-box { background: #16548C; color: white; padding: 15px 20px; margin: 20px 0; border-radius: 4px; display: flex; justify-content: space-between; align-items: center; }
    .take-home-label { font-size: 12px; font-weight: 500; }
    .take-home-amount { font-size: 24px; font-weight: bold; }
    .terbilang { font-size: 10px; color: #666; font-style: italic; margin-bottom: 25px; }
    .signature-section { display: flex; justify-content: flex-end; margin-top: 30px; }
    .signature-box { text-align: center; width: 200px; }
    .signature-label { font-size: 11px; color: #1F2933; margin-bottom: 8px; }
    .signature-img { width: 70px; height: auto; mix-blend-mode: multiply; display: block; margin: 0 auto 5px; }
    .signature-line { border-top: 1px solid #1F2933; margin-bottom: 5px; }
    .signature-name { font-size: 11px; font-weight: 600; color: #1F2933; }
    @media print { body { background: white; } .page { box-shadow: none; margin: 0; } }
  </style>
</head>
<body>
  <div class="page">
    <img src="${kopUrl}" alt="Kop Laporan" class="header-img" />
    <div class="content">
      <div class="title">SLIP GAJI KARYAWAN</div>
      <div class="title-line"></div>
      <div class="period-text">Periode: ${monthName} ${period.year}</div>
      <table class="employee-info">
        <tr><td class="label">Nama</td><td class="value">: ${employee?.name || '-'}</td><td class="label">Jabatan</td><td class="value">: ${employee?.position || '-'}</td></tr>
        <tr><td class="label">NIK / Kode</td><td class="value">: ${employee?.code || '-'}</td><td class="label">Periode</td><td class="value">: ${monthName} ${period.year}</td></tr>
      </table>
      <div class="table-section">
        <div class="table-header">PENDAPATAN</div>
        <table class="salary-table">
          <tbody>
            ${pendapatanRows.length > 0 ? pendapatanRows.map(row => `<tr><td class="col-name">${row.name}</td><td class="col-amount">${formatRupiah(row.amount)}</td></tr>`).join('') : `<tr><td class="col-name">Total Pendapatan</td><td class="col-amount">${formatRupiah(finalGross)}</td></tr>`}
            <tr class="row-total"><td class="col-name">TOTAL PENDAPATAN</td><td class="col-amount">${formatRupiah(finalGross)}</td></tr>
          </tbody>
        </table>
      </div>
      <div class="table-section">
        <div class="table-header">POTONGAN</div>
        <table class="salary-table">
          <tbody>
            ${potonganRows.length > 0 ? potonganRows.map(row => `<tr><td class="col-name">${row.name}</td><td class="col-amount">${formatRupiah(row.amount)}</td></tr>`).join('') : `<tr><td class="col-name">Total Potongan</td><td class="col-amount">${formatRupiah(finalDeduction)}</td></tr>`}
            <tr class="row-total"><td class="col-name">TOTAL POTONGAN</td><td class="col-amount">${formatRupiah(finalDeduction)}</td></tr>
          </tbody>
        </table>
      </div>
      <div class="take-home-box">
        <span class="take-home-label">TAKE HOME PAY</span>
        <span class="take-home-amount">${formatRupiah(finalNet)}</span>
      </div>
      <div class="terbilang">Terbilang: ${formatTerbilang(finalNet)} rupiah</div>
      <div class="signature-section">
        <div class="signature-box">
          <div class="signature-label">Disetujui oleh,</div>
          <img src="${ttdUrl}" alt="Tanda Tangan" class="signature-img" />
          <div class="signature-line"></div>
          <div class="signature-name">CV. Teknologi Berjaya</div>
        </div>
      </div>
    </div>
    <img src="${footerUrl}" alt="Footer Laporan" class="footer-img" />
  </div>
</body>
</html>`;
}

function previewSlip(html) {
  const win = window.open('', '', 'width=800,height=600');
  win.document.write(html);
  win.document.close();
}

function toDataURL(url) {
  return fetch(url)
    .then(res => res.blob())
    .then(blob => new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    }))
    .catch(() => url);
}

function downloadSlip(html, fileName) {
  const container = document.createElement('div');
  container.style.position = 'absolute';
  container.style.top = '0';
  container.style.left = '-9999px';
  container.style.width = '210mm';
  container.innerHTML = html;
  document.body.appendChild(container);

  const images = Array.from(container.querySelectorAll('img'));
  const conversions = images.map(img => toDataURL(img.src).then(dataUrl => { img.src = dataUrl; }));

  Promise.all(conversions).then(() => {
    html2canvas(container, { scale: 2, useCORS: true, allowTaint: true, logging: false })
      .then(canvas => {
        const imgData = canvas.toDataURL('image/png');
        const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
        const pageWidth = pdf.internal.pageSize.getWidth();
        const pageHeight = pdf.internal.pageSize.getHeight();
        const imgWidth = pageWidth;
        const imgHeight = (canvas.height * imgWidth) / canvas.width;
        let heightLeft = imgHeight;
        let position = 0;
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
        while (heightLeft >= 0) {
          position = heightLeft - imgHeight;
          pdf.addPage();
          pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
          heightLeft -= pageHeight;
        }
        pdf.save(fileName.replace(/\.html$/, '.pdf'));
        document.body.removeChild(container);
      })
      .catch(err => {
        console.error('Gagal generate PDF:', err);
        document.body.removeChild(container);
      });
  });
}

const dateKey = value => String(value || '').slice(0, 10);
const weekend = date => [0, 6].includes(new Date(`${dateKey(date)}T00:00:00`).getDay());
const groupFor = employee => employee?.employment_type === 'Kontrak' ? employee.payroll_scheme : employee?.employment_type;

const LOCATIONS = [
  { name: 'Workshop', code: 'WS' },
  { name: 'Luar Kota', code: 'LK' },
  { name: 'Luar Pulau', code: 'LP' },
];

function monthsBetween(start, end) {
  const months = [];
  const cursor = new Date(`${dateKey(start)}T00:00:00`);
  const last = new Date(`${dateKey(end)}T00:00:00`);
  cursor.setDate(1);
  last.setDate(1);
  while (cursor <= last) {
    months.push(`${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}`);
    cursor.setMonth(cursor.getMonth() + 1);
  }
  return months;
}

async function calculateSalaryForPeriod(period, employee, components, assignedComponents) {
  if (!period.attendance_start_date || !period.attendance_end_date) return { gross: 0, deduction: 0, net: 0, components: [] };

  try {
    const [snapshots, overtime] = await Promise.all([
      Promise.all(monthsBetween(period.attendance_start_date, period.attendance_end_date)
        .map(month => api(`/api/attendance?month=${encodeURIComponent(month)}`))),
      api(`/api/salary/overtime-calculation?period_id=${encodeURIComponent(period.id)}&employee_id=${encodeURIComponent(employee.id)}`).catch(() => ({ rows: [] })),
    ]);

    const inPeriod = row => dateKey(row.date) >= dateKey(period.attendance_start_date)
      && dateKey(row.date) <= dateKey(period.attendance_end_date)
      && String(row.employee_id) === String(employee.id);

    const unique = key => [...new Map(snapshots.flatMap(snapshot => snapshot[key] || []).filter(inPeriod)
      .map(row => [String(row.id), row])).values()];

    const attendances = unique('attendances');
    const overtimeRows = Array.isArray(overtime?.rows) ? overtime.rows : [];

    const baseSalary = assignedComponents.some(item => item.calc === 'Gaji Pokok') ? Number(employee.base_salary || 0) : 0;

    let locationTotal = 0;
    for (const location of LOCATIONS) {
      const days = attendances.filter(row => row.payroll_location === location.code);
      const component = assignedComponents.find(item => item.daily_rates?.[location.name]?.weekday != null);
      if (component) {
        const weekdayQty = days.filter(row => !weekend(row.date)).length;
        const weekendQty = days.length - weekdayQty;
        const weekdayRate = Number(component.daily_rates?.[location.name]?.weekday || 0);
        const weekendRate = Number(component.daily_rates?.[location.name]?.weekend || 0);
        locationTotal += weekdayQty * weekdayRate + weekendQty * weekendRate;
      }
    }

    let allowanceTotal = 0;
    const mealComponent = assignedComponents.find(item => String(item.name || '').toLowerCase().includes('makan'));
    if (mealComponent) {
      const qty = attendances.filter(row => row.clock_in).length;
      allowanceTotal += qty * Number(mealComponent.value || 0);
    }

    const overtimeTotal = overtimeRows.reduce((sum, row) => sum + Number(row.total || 0), 0);

    const deductionTotal = assignedComponents.filter(item => item.calc === 'Tetap' && item.type === 'Deduction').reduce((sum, item) => sum + Number(item.value || 0), 0);

    const gross = baseSalary + locationTotal + allowanceTotal + overtimeTotal;
    const net = Math.max(0, gross - deductionTotal);

    return { gross, deduction: deductionTotal, net, components: assignedComponents };
  } catch (err) {
    console.error('Error calculating salary:', err);
    return { gross: 0, deduction: 0, net: 0, components: [] };
  }
}

export default function Payslips() {
  const [periods, setPeriods] = useState([]);
  const [employee, setEmployee] = useState(null);
  const [allComponents, setAllComponents] = useState([]);
  const [salaryData, setSalaryData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

  useEffect(() => {
    setLoading(true);
    api('/api/salary')
      .then((salaryData) => {
        const allPeriods = salaryData.periods || [];
        const allComps = (salaryData.components || []).filter(item => item.status === 'Aktif');
        const empData = salaryData.active_employees?.find(e => String(e.id) === String(salaryData.active_employees?.[0]?.id));

        setPeriods(allPeriods);
        setAllComponents(allComps);
        setSelectedYear(allPeriods.length > 0 ? allPeriods[0].year : new Date().getFullYear());

        if (empData) {
          setEmployee(empData);
          const assignedComponents = allComps.filter(component =>
            component.payroll_group === groupFor(empData) && component.employee_ids?.some(id => String(id) === String(empData.id))
          );

          Promise.all(allPeriods.map(period =>
            calculateSalaryForPeriod(period, empData, allComps, assignedComponents)
              .then(salaryInfo => ({ period, ...salaryInfo, status: 'Dibayar' }))
              .catch(() => ({ period, gross: 0, deduction: 0, net: 0, components: [], status: 'Error' }))
          ))
            .then(setSalaryData)
            .finally(() => setLoading(false));
        } else {
          setLoading(false);
        }
      })
      .catch(err => {
        console.error('Gagal memuat gaji:', err);
        setLoading(false);
      });
  }, []);

  if (loading) {
    return <main className="attendance-today-page"><p style={{ padding: 24 }}>Memuat slip gaji...</p></main>;
  }

  const availableYears = [...new Set(periods.map(p => p.year))].sort((a, b) => b - a);

  const displayRows = salaryData
    .filter(item => item.period?.year === selectedYear)
    .filter(item => [item.period?.name].some(value => String(value ?? '').toLowerCase().includes(query.trim().toLowerCase())));

  const totalNet = displayRows.reduce((sum, item) => sum + Number(item.net || 0), 0);

  const getMonthName = (month) => {
    const months = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
    return months[month - 1] || '';
  };

  return <main className="attendance-today-page">
    <header className="attendance-today-heading">
      <div><span className="attendance-eyebrow">PAYROLL</span><h1>Slip Gaji</h1><p>Lihat slip gaji Anda.</p></div>
    </header>
    <section className="attendance-summary">
      <div><span>Total slip tersedia</span><strong>{salaryData.length}</strong></div>
      <div><span>Total gaji diterima</span><strong>{money(totalNet)}</strong></div>
    </section>
    <section className="attendance-card">
      <div className="attendance-card-heading">
        <div><h2>Daftar slip gaji</h2><p>{displayRows.length} dari {salaryData.length} slip</p></div>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          <label className="attendance-search"><span aria-hidden="true">⌕</span><input aria-label="Cari slip gaji" placeholder="Cari periode bulan" value={query} onChange={event => setQuery(event.target.value)} /></label>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', whiteSpace: 'nowrap' }}>
            <span style={{ fontSize: '14px', fontWeight: '500' }}>Tahun</span>
            <select value={selectedYear} onChange={e => setSelectedYear(Number(e.target.value))} style={{ padding: '8px 12px', borderRadius: '4px', border: '1px solid #ddd', fontSize: '14px', cursor: 'pointer' }}>
              {availableYears.map(year => <option key={year} value={year}>{year}</option>)}
            </select>
          </label>
        </div>
      </div>
      <div className="attendance-table-scroll"><table className="attendance-table">
        <thead><tr><th>Karyawan</th><th>Periode</th><th>Jabatan</th><th>Gaji</th><th>Status</th><th>Aksi</th></tr></thead>
        <tbody>{displayRows.map((item, index) => {
          const statusLabel = item.status === 'Dibayar' ? 'Dilihat' : 'Belum Dilihat';
          const monthName = getMonthName(item.period?.month);
          const slipHtml = generateSlipHTML(employee, item.period, item.gross, item.deduction, item.net, item.components || []);
          const fileName = `Slip_Gaji_${employee?.code}_${monthName}_${item.period?.year}.pdf`;
          return <tr key={index}>
            <td><strong>{employee?.name || '—'}</strong><small>{employee?.code || ''}</small></td>
            <td>{monthName || '—'}</td>
            <td>{employee?.position || '—'}</td>
            <td><strong>{money(item.net)}</strong></td>
            <td><span className={'attendance-status ' + (item.status === 'Dibayar' ? 'attendance-status-ok' : 'attendance-status-wait')}>{statusLabel}</span></td>
            <td><button className="attendance-row-action attendance-row-action-neutral" onClick={() => previewSlip(slipHtml)}>Preview</button> <button className="attendance-row-action attendance-row-action-neutral" onClick={() => downloadSlip(slipHtml, fileName)}>Download</button></td>
          </tr>;
        })}{!displayRows.length && <tr><td colSpan="6" className="attendance-empty">{query ? 'Tidak ada slip yang cocok.' : 'Belum ada slip gaji untuk tahun ini.'}</td></tr>}</tbody>
      </table></div>
      <footer className="attendance-card-footer">Slip gaji dihitung berdasarkan data absensi dan komponen gaji Anda.</footer>
    </section>
  </main>;
}