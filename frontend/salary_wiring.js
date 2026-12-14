
/* ---------------------------------------------------------- salary (API) */
// Data dari /api/salary, /api/salary-adjustments, /api/my-payslips dipakai menggantikan hitungan simulasi.
// payrollFor/payrollTotals dipertahankan bentuknya supaya dashboard, ESS, laporan, dan riwayat ikut data asli.
const sal = { role: '', components: [], periods: [], items: {}, byEmp: {}, byId: {}, slips: {}, adjEmployees: [] };
const SAL_MONTHS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const salIsHr = () => sal.role === 'admin' || sal.role === 'hrd';
const salIsFin = () => sal.role === 'admin' || sal.role === 'finance';
const salPeriod = name => sal.periods.find(p => p.name === name);
const salToday = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
function salDefaultPeriod() {
  const open = sal.periods.find(p => p.status !== 'Dibayar');
  return (open || sal.periods[0] || {}).name || 'Desember 2026';
}
function salDashPeriod() { return salDefaultPeriod(); }
function salEssPeriod() { const p = sal.periods.find(z => z.status === 'Dibayar'); return p ? p.name : 'November 2026'; }
function salCalcText(c) {
  if (c.calc === 'Gaji Pokok') return 'Sesuai kontrak';
  if (c.calc === 'Tetap') return FMT(Number(c.value));
  if (c.calc === 'Persen') return Number(c.value) + '% gaji pokok';
  return 'Manual (lewat penyesuaian)';
}
const salBtn = (action, label) => `<button class="link" data-action="sw-${action}">${label}</button>`;
const salWait = a => (a.label ? `<div class="muted">Menunggu: ${esc(a.label)}</div>` : '') + (a.calc ? '<div class="muted">Perlu hitung ulang</div>' : '');
const salPayBadge = it => badge(it.payment_status === 'Dibayar' ? 'Dibayar' : 'Belum Dibayar', it.payment_status === 'Dibayar' ? 'green' : 'orange');
function salWho(it) {
  const c = it.employee || {};
  const e = emp(c.code);
  return avatarCell(e && e.name ? e : { id: c.code, name: c.name, position: (c.position || {}).title || '', dept: ((c.position || {}).department || {}).name || '' });
}
function salStore(name, list) {
  sal.items[name] = list;
  list.forEach(it => { it.period_name = name; sal.byId[it.id] = it; sal.byEmp[name + '|' + it.employee.code] = it; });
}
const salPeriodSelect = () => sal.periods.length
  ? `<label class="toolbar-right">${icon('calendar')}<select class="period" id="payslipPeriod">${options(sal.periods.map(p => p.name), payPeriod)}</select></label>` : '';

async function syncSalary() {
  let main = null;
  try { main = await window.api('/api/salary'); } catch (e) { main = null; }
  sal.items = {}; sal.byEmp = {}; sal.byId = {}; sal.slips = {};
  if (main) {
    sal.role = main.role; sal.components = main.components; sal.periods = main.periods;
    const lists = await Promise.all(main.periods.map(p => (p.id === main.selected ? Promise.resolve(main.items) : window.api('/api/salary?period=' + p.id).then(r => r.items))));
    main.periods.forEach((p, i) => salStore(p.name, lists[i]));
    try {
      const a = await window.api('/api/salary-adjustments');
      sal.adjEmployees = a.employees || [];
      state.adjustments = a.requests.map(r => ({
        id: r.code, rid: r.id, emp: r.employee.code, employee_id: r.employee_id, component: r.component, amount: r.amount, reason: r.reason,
        status: r.status, period: r.period ? r.period.name : '', period_id: r.payroll_period_id, label: r.pending_label, can: r.can_decide, calc: r.needs_calc
      }));
    } catch (e) { state.adjustments = []; }
  } else {
    // karyawan/atasan: hanya slip sendiri yang sudah dibayar
    sal.role = 'karyawan'; sal.components = []; sal.adjEmployees = []; state.adjustments = [];
    const mine = await window.api('/api/my-payslips').catch(() => []);
    const by = {};
    mine.forEach(s => { const n = s.period.name; (by[n] = by[n] || []).push(s); });
    sal.periods = Object.keys(by).map((n, i) => ({ id: by[n][0].payroll_period_id, name: n, status: by[n][0].period.status, pay_date: by[n][0].period.pay_date, items_count: 1, paid_count: 1 }));
    Object.keys(by).forEach(n => salStore(n, by[n]));
  }
  // bentuk lama untuk bagian app.js yang masih membaca state
  state.components = sal.components.map(c => ({ name: c.name, type: c.type, amount: salCalcText(c), taxable: c.taxable, status: c.status }));
  state.periods = sal.periods.map(p => ({ period: p.name, payDate: String(p.pay_date).slice(0, 10), status: p.status }));
  state.payments = sal.periods.filter(p => p.status !== 'Draft').map(p => ({ period: p.name, date: String(p.pay_date).slice(0, 10), method: 'Transfer Bank', reference: p.paid_count + '/' + p.items_count + ' dibayar', status: p.status === 'Dibayar' ? 'Selesai' : 'Menunggu' }));
  if (!salPeriod(payPeriod)) payPeriod = salDefaultPeriod();
}

payrollFor = function (e, period) {
  const it = sal.byEmp[period + '|' + e.id];
  if (!it) return { base: e.base || 0, allow: 0, bpjs: 0, pph: 0, gross: 0, deduction: 0, net: 0, status: (salPeriod(period) || {}).status || 'Draft', none: true };
  return { base: it.base, allow: it.gross - it.base, bpjs: 0, pph: 0, gross: it.gross, deduction: it.deduction, net: it.net, status: it.payment_status === 'Dibayar' ? 'Dibayar' : ((salPeriod(period) || {}).status || 'Dihitung'), item: it };
};
payrollTotals = function (period) {
  const list = sal.items[period] || [];
  return { gross: list.reduce((s, i) => s + i.gross, 0), deduction: list.reduce((s, i) => s + i.deduction, 0), net: list.reduce((s, i) => s + i.net, 0), count: list.length };
};

/* ------------------------------------------------------------------ slip */
function salSlipRender(d) {
  const e = d.employee || {}, pos = e.position || {};
  const row = l => `<tr><td>${esc(l.name)}${l.source === 'Penyesuaian' ? ' <span class="muted">(penyesuaian)</span>' : ''}</td><td>${FMT(l.amount)}</td></tr>`;
  const earn = d.lines.filter(l => l.type === 'Earning'), ded = d.lines.filter(l => l.type === 'Deduction');
  const pay = d.payment
    ? `Dibayar ${fmtDate(String(d.payment.paid_on).slice(0, 10))} via ${esc(d.payment.method)}${d.payment.reference ? ' · ' + esc(d.payment.reference) : ''}${d.payment.confirmer ? ' · dikonfirmasi ' + esc(d.payment.confirmer.name) : ''}.`
    : 'Belum dibayar. Pembayaran dilakukan manual di luar aplikasi dan dikonfirmasi Finance.';
  return `<div class="payslip" id="slip-${d.id}">
    <div class="payslip-head"><div><h3>SLIP GAJI KARYAWAN</h3><div class="muted">Periode ${esc(d.period.name)}</div><div class="muted">CV Teknologi Berjaya</div></div><img src="assets/logo-tekber.png" alt="TekBer"></div>
    <div class="payslip-meta">
      <div><span>Nama Karyawan</span><b>${esc(e.name)}</b></div>
      <div><span>NIK / ID</span><b>${esc(e.code)}</b></div>
      <div><span>Jabatan</span><b>${esc(pos.title || '—')}</b></div>
      <div><span>Departemen</span><b>${esc((pos.department || {}).name || '—')}</b></div>
      <div><span>Bank</span><b>${esc(e.bank_account || '—')}</b></div>
      <div><span>Status</span><b>${esc(e.employment_type || '—')}</b></div>
    </div>
    <div class="payslip-cols">
      <div><div class="panel-title">Pendapatan</div><table class="payslip-table"><thead><tr><th>Komponen</th><th>Nominal</th></tr></thead><tbody>
        ${earn.map(row).join('')}<tr><td><b>Total Bruto</b></td><td><b>${FMT(d.gross)}</b></td></tr>
      </tbody></table></div>
      <div><div class="panel-title">Potongan</div><table class="payslip-table"><thead><tr><th>Komponen</th><th>Nominal</th></tr></thead><tbody>
        ${ded.length ? ded.map(row).join('') : '<tr><td colspan="2" class="muted">Tidak ada potongan</td></tr>'}<tr><td><b>Total Potongan</b></td><td><b>${FMT(d.deduction)}</b></td></tr>
      </tbody></table></div>
    </div>
    <div class="payslip-total"><span>GAJI BERSIH (TAKE HOME PAY)</span><b>${FMT(d.net)}</b></div>
    <p class="footnote">${pay}</p>
  </div>`;
}
// kerangka slip: terisi setelah data slip (dengan baris rincian) selesai diambil
function salSlipShell(it) {
  if (sal.slips[it.id]) return salSlipRender(sal.slips[it.id]);
  window.api('/api/payroll-items/' + it.id).then(d => {
    sal.slips[it.id] = d;
    const el = document.getElementById('slip-' + it.id);
    if (el) el.outerHTML = salSlipRender(d);
  }).catch(err => {
    const el = document.getElementById('slip-' + it.id);
    if (el) el.innerHTML = '<div class="muted">' + esc(err.message) + '</div>';
  });
  return `<div class="payslip" id="slip-${it.id}"><div class="muted">Memuat slip...</div></div>`;
}
function salSlip(itemId) {
  const it = sal.byId[itemId];
  if (!it) return toast('Slip tidak ditemukan.');
  modal('Slip Gaji — ' + esc(it.employee.name) + ' · ' + esc(it.period_name), salSlipShell(it),
    `<button class="btn primary" data-action="print">${icon('printer')}Cetak Slip</button>`);
}
payslipHTML = function (e, period) {
  const it = sal.byEmp[period + '|' + e.id];
  return it ? salSlipShell(it) : '<div class="payslip"><div class="muted">Slip belum tersedia untuk periode ini.</div></div>';
};
payslipPage = function () {
  const list = sal.items[payPeriod] || [];
  const rows = list.map(it => [salWho(it), esc(payPeriod), FMT(it.gross), FMT(it.deduction), `<b>${FMT(it.net)}</b>`, salPayBadge(it), salBtn('slip:' + it.id, 'Lihat Slip')]);
  return header('Slip Gaji', salIsHr() || sal.role === 'finance' || sal.role === 'manajemen' ? 'Slip gaji per karyawan dari hasil perhitungan. Transfer gaji dilakukan manual di luar aplikasi.' : 'Slip gaji Anda yang sudah dibayar.',
    salIsHr() ? `<button class="btn primary" data-action="process-payroll">${icon('calculator')}Hitung Gaji</button>` : '')
    + panel('Daftar Slip Gaji', 'Pilih periode lalu buka slip karyawan.',
      `<div class="toolbar"><div class="toolbar-right">${icon('calendar')}<select class="period" id="payslipPeriod">${options(sal.periods.map(p => p.name), payPeriod)}</select></div><div class="toolbar-right"><button class="btn small" data-action="print">${icon('printer')}Cetak</button></div></div>`
      + table(['Karyawan', 'Periode', 'Bruto', 'Potongan', 'Netto', 'Pembayaran', 'Aksi'], rows))
    + '<p class="footnote">Pada MVP, tidak ada transfer otomatis atau integrasi API perbankan. Finance melakukan pembayaran manual dan konfirmasi.</p>';
};

/* ----------------------------------------------------------------- hitung */
function salCalc(id) {
  window.api('/api/payroll-periods/' + id + '/calculate', { method: 'POST' })
    .then(r => syncSalary().then(() => { closeModal(); render(); toast('Gaji dihitung untuk ' + r.items + ' karyawan.'); }))
    .catch(err => toast(err.message));
}
processPayroll = function () {
  if (!salIsHr()) return toast('Hanya HRD yang bisa menghitung gaji.');
  const p = salPeriod(payPeriod);
  if (!p) return toast('Periode belum dibuat. Tambahkan di Periode Penggajian.');
  const adj = state.adjustments.filter(a => a.period_id === p.id);
  modal('Hitung Gaji ' + esc(p.name),
    `<div class="formgrid">${info('Periode', esc(p.name))}${info('Status', badge(p.status))}${info('Penyesuaian disetujui', adj.filter(a => a.status === 'Disetujui').length)}${info('Penyesuaian menunggu', adj.filter(a => a.status === 'Menunggu').length)}</div>
     <div class="notice warning" style="margin-top:16px">Hasil hitungan sebelumnya untuk periode ini akan diganti. Hanya komponen aktif dan penyesuaian yang sudah disetujui yang ikut. Periode yang sudah punya pembayaran terkonfirmasi tidak bisa dihitung ulang.</div>`,
    `<button class="btn primary" data-action="sw-calc:${p.id}">${icon('calculator')}Hitung Sekarang</button>`);
};

/* ----------------------------------------------------------- pembayaran */
function salPayModal(p) {
  const list = sal.items[p.name] || [];
  const unpaid = list.filter(i => i.payment_status !== 'Dibayar');
  const canPay = salIsFin() && p.status === 'Dihitung' && unpaid.length;
  const rows = list.map(it => `<tr><td>${it.payment_status === 'Dibayar' ? '✓' : (canPay ? `<input type="checkbox" name="emp" value="${it.employee_id}" checked>` : '·')}</td><td>${esc(it.employee.name)}</td><td>${FMT(it.net)}</td><td>${it.payment_status === 'Dibayar' ? 'Dibayar' : 'Belum'}</td></tr>`).join('');
  const form = canPay ? `<div class="formgrid" style="margin-top:12px">
      ${fld('Tanggal Bayar', txt('paid_on', salToday(), 'date', 'required'))}
      ${fld('Metode', selectHtml('method', [['Transfer Bank', 'Transfer Bank'], ['Tunai', 'Tunai'], ['Lainnya', 'Lainnya']], 'Transfer Bank'))}
      ${fld('Referensi', txt('reference', '', 'text', 'maxlength="100" placeholder="no. referensi transfer"'))}
      ${fld('Catatan Bukti (opsional)', txt('proof_note', '', 'text', 'maxlength="200"'))}
    </div>` : `<div class="muted" style="margin-top:12px">${p.status === 'Draft' ? 'Periode belum dihitung.' : (salIsFin() ? 'Semua karyawan sudah dibayar.' : 'Konfirmasi pembayaran dilakukan oleh Finance.')}</div>`;
  modal('Pembayaran ' + esc(p.name),
    `<div id="swpay"><table class="payslip-table"><thead><tr><th></th><th>Karyawan</th><th>Netto</th><th>Status</th></tr></thead><tbody>${rows || '<tr><td colspan="4" class="muted">Belum ada hasil hitungan.</td></tr>'}</tbody></table>${form}</div>`,
    canPay ? `<button class="btn primary" data-action="sw-paysubmit:${p.id}">${icon('check')}Konfirmasi Pembayaran</button>` : '');
}
function salPaySubmit(pid) {
  const root = document.getElementById('swpay');
  if (!root) return;
  const val = n => { const el = root.querySelector('[name="' + n + '"]'); return el ? el.value : ''; };
  const ids = [...root.querySelectorAll('input[name="emp"]:checked')].map(x => parseInt(x.value, 10));
  if (!ids.length) return toast('Pilih minimal satu karyawan.');
  window.api('/api/payroll-periods/' + pid + '/payments', { method: 'POST', body: { employee_ids: ids, paid_on: val('paid_on'), method: val('method'), reference: val('reference'), proof_note: val('proof_note') } })
    .then(r => syncSalary().then(() => { closeModal(); render(); toast(r.paid + ' pembayaran dikonfirmasi.'); }))
    .catch(err => toast(err.message));
}

/* ------------------------------------------------------------------ form */
const _openForm3 = openForm;
openForm = function (kind, prefill) {
  if (kind === 'adjustment') return salAdjForm();
  if (kind === 'component') return salCompForm(prefill);
  if (kind === 'period') return salPeriodForm();
  return _openForm3(kind, prefill);
};
function salSave(title, url, method, f, doneMsg) {
  return window.api(url, { method, body: f })
    .then(() => syncSalary())
    .then(() => { done(doneMsg); })
    .catch(err => toast(err.message));
}
function salAdjForm() {
  if (!salIsHr()) return toast('Hanya HRD yang bisa menambah penyesuaian.');
  const open = sal.periods.filter(p => p.status !== 'Dibayar');
  if (!open.length) return toast('Belum ada periode yang terbuka. Tambahkan di Periode Penggajian.');
  const cur = salPeriod(payPeriod);
  const selected = cur && cur.status !== 'Dibayar' ? cur.id : open[0].id;
  const comps = sal.components.filter(c => c.status === 'Aktif' && c.calc === 'Manual').map(c => c.name);
  formModal('Tambah Penyesuaian Gaji', `<div class="formgrid">
    ${fld('Karyawan', selectHtml('employee_id', sal.adjEmployees.map(e => [e.id, e.code + ' — ' + e.name]), sal.adjEmployees[0] ? sal.adjEmployees[0].id : ''))}
    ${fld('Periode', selectHtml('payroll_period_id', open.map(p => [p.id, p.name]), selected))}
    ${fld('Komponen', txt('component', '', 'text', 'required maxlength="100" list="salComps"') + `<datalist id="salComps">${comps.map(c => `<option value="${esc(c)}">`).join('')}</datalist>`)}
    ${fld('Nominal (Rp, negatif untuk potongan)', txt('amount', 500000, 'number', 'step="1000" required'))}
    ${fld('Alasan', '<textarea class="textarea" name="reason" required maxlength="300"></textarea>', true)}
  </div>`, 'Simpan', f => salSave('Penyesuaian', '/api/salary-adjustments', 'POST', { employee_id: f.employee_id, payroll_period_id: f.payroll_period_id, component: f.component, amount: Math.round(Number(f.amount)), reason: f.reason }, 'Penyesuaian diajukan dan menunggu persetujuan.'));
}
function salCompForm(c) {
  if (!salIsHr()) return toast('Hanya HRD yang bisa mengubah komponen gaji.');
  c = c || { name: '', type: 'Earning', calc: 'Tetap', value: 0, taxable: 'Tidak', status: 'Aktif' };
  formModal(c.id ? 'Ubah Komponen Gaji' : 'Tambah Komponen Gaji', `<div class="formgrid">
    ${fld('Nama', txt('name', c.name, 'text', 'required maxlength="100"'))}
    ${fld('Tipe', selectHtml('type', [['Earning', 'Pendapatan (Earning)'], ['Deduction', 'Potongan (Deduction)']], c.type))}
    ${fld('Cara Hitung', selectHtml('calc', [['Tetap', 'Tetap (nominal Rp)'], ['Persen', 'Persen dari gaji pokok'], ['Manual', 'Manual (lewat penyesuaian)'], ['Gaji Pokok', 'Gaji Pokok (sesuai kontrak)']], c.calc))}
    ${fld('Nilai (Rp atau %)', txt('value', Number(c.value) || 0, 'number', 'min="0" step="0.01"'))}
    ${fld('Kena Pajak', selectHtml('taxable', [['Ya', 'Ya'], ['Tidak', 'Tidak'], ['—', '—']], c.taxable))}
    ${fld('Status', selectHtml('status', [['Aktif', 'Aktif'], ['Nonaktif', 'Nonaktif']], c.status))}
  </div>`, 'Simpan', f => salSave('Komponen', c.id ? '/api/salary-components/' + c.id : '/api/salary-components', c.id ? 'PUT' : 'POST', f, 'Komponen gaji disimpan. Hitung ulang periode agar berlaku.'));
}
function salPeriodForm() {
  if (!salIsHr()) return toast('Hanya HRD yang bisa menambah periode.');
  const now = new Date(Date.now() + 7 * 3600e3);
  formModal('Tambah Periode Penggajian', `<div class="formgrid">
    ${fld('Tahun', txt('year', now.getUTCFullYear(), 'number', 'min="2020" max="2100" required'))}
    ${fld('Bulan', selectHtml('month', SAL_MONTHS.map((m, i) => [i + 1, m]), now.getUTCMonth() + 1))}
    ${fld('Tanggal Bayar', txt('pay_date', salToday(), 'date', 'required'))}
  </div>`, 'Simpan', f => salSave('Periode', '/api/payroll-periods', 'POST', { year: parseInt(f.year, 10), month: parseInt(f.month, 10), pay_date: f.pay_date }, 'Periode ditambahkan.'));
}

/* ---------------------------------------------------------- persetujuan */
const _decide3 = decide;
decide = function (kind, id, status) {
  if (kind !== 'adjustment') return _decide3(kind, id, status);
  const a = adj(id);
  if (!a) return toast('Penyesuaian tidak ditemukan.');
  window.api('/api/salary-adjustments/' + a.rid + '/decision', { method: 'PUT', body: { status } })
    .then(() => syncSalary())
    .then(() => { closeModal(); render(); toast('Penyesuaian ' + id + ' ' + status.toLowerCase() + '.'); })
    .catch(err => toast(err.message));
};

/* ---------------------------------------------------------------- daftar */
Object.assign(LIST_BUILDERS, {
  'salary-components': () => ({
    title: 'Komponen Gaji', sub: 'Komponen pendapatan dan potongan yang dipakai pada perhitungan gaji (dapat diatur HRD).',
    cols: ['Komponen', 'Tipe', 'Besaran', 'Kena Pajak', 'Status', 'Aksi'],
    rows: sal.components.map(c => [`<b>${esc(c.name)}</b>`, badge(c.type, c.type === 'Earning' ? 'green' : 'red'), esc(salCalcText(c)), esc(c.taxable), badge(c.status), salIsHr() ? salBtn('edit-comp:' + c.id, 'Ubah') : '—']),
    add: salIsHr() ? { kind: 'component', label: 'Tambah Komponen' } : undefined,
    stats: [{ label: 'Pendapatan', value: sal.components.filter(c => c.type === 'Earning').length, sub: 'komponen' }, { label: 'Potongan', value: sal.components.filter(c => c.type === 'Deduction').length, sub: 'komponen' }],
    note: 'BPJS dan PPh 21 tidak dihitung otomatis oleh sistem: atur sebagai persen/tetap, atau Manual lalu isi lewat Penyesuaian Gaji. Perubahan berlaku setelah periode dihitung ulang.'
  }),
  'salary-periods': () => ({
    title: 'Periode Penggajian', sub: 'Periode payroll, tanggal bayar, dan status proses.',
    cols: ['Periode', 'Tanggal Bayar', 'Karyawan', 'Dibayar', 'Netto', 'Status', 'Aksi'],
    rows: sal.periods.map(p => [`<b>${esc(p.name)}</b>`, fmtDate(String(p.pay_date).slice(0, 10)), p.items_count, p.paid_count + '/' + p.items_count, p.net_total ? FMT(Number(p.net_total)) : '—', badge(p.status),
      (salIsHr() && p.status !== 'Dibayar' ? salBtn('calc:' + p.id, 'Hitung') + ' · ' : '') + salBtn('pay:' + p.id, 'Pembayaran')]),
    add: salIsHr() ? { kind: 'period', label: 'Tambah Periode' } : undefined,
    note: 'Status: Draft (belum dihitung), Dihitung, Dibayar. Menjadi Dibayar otomatis setelah Finance mengonfirmasi semua karyawan.'
  }),
  'salary-calc': () => {
    const pt = payrollTotals(payPeriod);
    const list = sal.items[payPeriod] || [];
    return {
      title: 'Perhitungan Gaji', sub: 'Hasil perhitungan gaji bruto, potongan, dan netto per karyawan.',
      cols: ['Karyawan', 'Gaji Pokok', 'Tunjangan & Tambahan', 'Bruto', 'Potongan', 'Netto', 'Lembur (jam)', 'Aksi'],
      rows: list.map(it => [salWho(it), FMT(it.base), FMT(it.gross - it.base), FMT(it.gross), FMT(it.deduction), `<b>${FMT(it.net)}</b>`, Number(it.overtime_hours) || 0, salBtn('slip:' + it.id, 'Slip')]),
      extraToolbar: salPeriodSelect(),
      actions: salIsHr() ? `<button class="btn primary" data-action="process-payroll">${icon('calculator')}Hitung Gaji</button>` : '',
      stats: [{ label: 'Periode', value: payPeriod, sub: (salPeriod(payPeriod) || {}).status || '—' }, { label: 'Total Bruto', value: FMT(pt.gross), sub: pt.count + ' karyawan' }, { label: 'Total Netto', value: FMT(pt.net), sub: 'setelah potongan' }],
      note: 'Jam lembur disetujui hanya informasi; upah lembur dimasukkan lewat Penyesuaian Gaji (di luar MVP: tarif otomatis).'
    };
  },
  'salary-adjustments': () => ({
    title: 'Penyesuaian Gaji', sub: 'Tunjangan, bonus, potongan, uang lembur, BPJS/PPh 21/THR manual per periode.',
    cols: ['No.', 'Karyawan', 'Periode', 'Komponen', 'Nominal', 'Alasan', 'Status', 'Aksi'],
    rows: state.adjustments.map(a => [`<b>${esc(a.id)}</b>`, avatarCell(emp(a.emp)), esc(a.period), esc(a.component), a.amount < 0 ? `<span class="neg">${FMT(a.amount)}</span>` : FMT(a.amount), esc(a.reason), badge(a.status) + salWait(a),
      a.can ? rowActions('adjustment', a.id) : (a.status === 'Menunggu' && salIsHr() ? salBtn('cancel-adj:' + a.rid, 'Batalkan') : '—')]),
    add: salIsHr() ? { kind: 'adjustment', label: 'Tambah Penyesuaian' } : undefined,
    stats: [{ label: 'Menunggu', value: state.adjustments.filter(a => a.status === 'Menunggu').length, sub: 'penyesuaian' }, { label: 'Perlu Hitung Ulang', value: state.adjustments.filter(a => a.calc).length, sub: 'sudah disetujui' }],
    note: 'Alur persetujuan mengikuti Settings > Approval (Penggajian). Hanya yang Disetujui ikut hitungan setelah periode dihitung ulang.'
  }),
  'salary-approval': () => {
    const pend = state.adjustments.filter(a => a.status === 'Menunggu');
    return {
      title: 'Persetujuan Gaji', sub: 'Penyesuaian gaji yang menunggu persetujuan. Tombol hanya muncul jika giliran Anda.',
      cols: ['No.', 'Karyawan', 'Periode', 'Komponen', 'Nominal', 'Alasan', 'Tahap', 'Aksi'],
      rows: pend.map(a => [`<b>${esc(a.id)}</b>`, avatarCell(emp(a.emp)), esc(a.period), esc(a.component), FMT(a.amount), esc(a.reason), esc(a.label || '—'), a.can ? rowActions('adjustment', a.id) : '—']),
      stats: [{ label: 'Menunggu', value: pend.length, sub: 'penyesuaian' }, { label: 'Giliran Anda', value: pend.filter(a => a.can).length, sub: 'penyesuaian' }],
      note: 'Setelah semua tahap menyetujui, HRD menghitung ulang periode agar penyesuaian masuk ke gaji.'
    };
  },
  'salary-payments': () => ({
    title: 'Catatan Pembayaran', sub: 'Pembayaran gaji manual per periode dan per karyawan, dikonfirmasi Finance.',
    cols: ['Periode', 'Tanggal Bayar', 'Dibayar', 'Status', 'Aksi'],
    rows: sal.periods.map(p => [`<b>${esc(p.name)}</b>`, fmtDate(String(p.pay_date).slice(0, 10)), p.paid_count + '/' + p.items_count, badge(p.status), salBtn('pay:' + p.id, salIsFin() && p.status === 'Dihitung' ? 'Konfirmasi / Detail' : 'Detail')]),
    stats: [{ label: 'Dibayar', value: sal.periods.filter(p => p.status === 'Dibayar').length, sub: 'periode' }, { label: 'Berjalan', value: sal.periods.filter(p => p.status !== 'Dibayar').length, sub: 'periode' }],
    note: 'Tidak ada integrasi bank. Finance mentransfer manual, lalu mengonfirmasi di sini (nominal, tanggal, metode, referensi).'
  }),
  'salary-history': () => {
    const rows = [];
    sal.periods.forEach(p => (sal.items[p.name] || []).filter(i => i.payment_status === 'Dibayar').forEach(it => rows.push([salWho(it), esc(p.name), FMT(it.gross), FMT(it.deduction), `<b>${FMT(it.net)}</b>`, badge('Dibayar', 'green')])));
    return {
      title: 'Riwayat Gaji', sub: 'Riwayat gaji yang sudah dibayar per karyawan dan periode.',
      cols: ['Karyawan', 'Periode', 'Bruto', 'Potongan', 'Netto', 'Status'],
      rows,
      extraToolbar: `<button class="btn small" data-action="export:salary-history">${icon('download')}CSV</button>`,
      stats: [{ label: 'Periode Dibayar', value: sal.periods.filter(p => p.status === 'Dibayar').length, sub: 'bulan' }, { label: 'Total Baris', value: rows.length, sub: 'catatan' }],
      note: 'Rincian komponen tersimpan per periode sehingga tidak berubah walau komponen diedit kemudian.'
    };
  },
  'report-payroll': () => {
    const pt = payrollTotals(payPeriod);
    const list = sal.items[payPeriod] || [];
    return {
      title: 'Laporan Gaji', sub: 'Rekapitulasi payroll per karyawan untuk periode ' + payPeriod + '.',
      cols: ['Karyawan', 'Departemen', 'Bruto', 'Potongan', 'Netto', 'Pembayaran'],
      rows: list.map(it => [salWho(it), esc(((it.employee.position || {}).department || {}).name || '—'), FMT(it.gross), FMT(it.deduction), `<b>${FMT(it.net)}</b>`, salPayBadge(it)]),
      extraToolbar: salPeriodSelect() + `<button class="btn small" data-action="export:report-payroll">${icon('download')}CSV</button>`,
      stats: [{ label: 'Total Bruto', value: FMT(pt.gross), sub: pt.count + ' karyawan' }, { label: 'Total Potongan', value: FMT(pt.deduction), sub: 'periode' }, { label: 'Total Netto', value: FMT(pt.net), sub: 'periode' }],
      note: 'Pajak dan BPJS mengikuti komponen/penyesuaian yang diatur HRD, bukan perhitungan resmi otomatis.'
    };
  }
});

function salAct(kind, id) {
  const n = parseInt(id, 10);
  if (kind === 'calc') return salCalc(n);
  if (kind === 'slip') return salSlip(n);
  if (kind === 'pay') { const p = sal.periods.find(z => z.id === n); return p ? salPayModal(p) : null; }
  if (kind === 'paysubmit') return salPaySubmit(n);
  if (kind === 'edit-comp') return openForm('component', sal.components.find(c => c.id === n));
  if (kind === 'cancel-adj') {
    if (!window.confirm('Batalkan penyesuaian ini?')) return;
    return window.api('/api/salary-adjustments/' + n + '/cancel', { method: 'PUT' })
      .then(() => syncSalary()).then(() => { render(); toast('Penyesuaian dibatalkan.'); }).catch(err => toast(err.message));
  }
}

// muat data gaji sekali setelah aplikasi siap (dashboard dan ESS membutuhkannya)
if (typeof window.init === 'function') {
  const _init3 = window.init;
  window.init = function (...a) {
    const r = _init3.apply(this, a);
    syncSalary().then(render).catch(() => {});
    return r;
  };
}
