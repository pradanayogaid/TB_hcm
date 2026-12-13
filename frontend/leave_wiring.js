
/* ------------------------------------------------------------- cuti (API) */
// Data dari /api/leaves disalin ke bentuk lama (state.leaves, state.leaveTypes, state.holidays, state.balances)
// supaya dashboard, ESS, kalender, laporan, dan pencarian ikut memakai data asli.
let leaveApi = { year: 0, today: '', me: null, types: [], holidays: [], requests: [], balances: [] };

async function syncLeaves(year) {
  leaveApi = await window.api('/api/leaves' + (year ? '?year=' + year : ''));
  const d10 = v => String(v || '').slice(0, 10);
  state.leaveTypes = leaveApi.types.map(t => ({
    id: t.id, name: t.name, duration: t.duration_note || (t.max_days ? 'Maks. ' + t.max_days + ' hari' : '—'),
    paid: t.paid ? 'Berbayar' : 'Tidak berbayar', doc: t.doc_requirement || '—', status: t.status, raw: t
  }));
  state.holidays = leaveApi.holidays.map(h => ({ id: h.id, date: d10(h.date), name: h.name, type: h.type, status: h.status }));
  state.leaves = leaveApi.requests.map(r => ({
    id: r.id, no: r.number, emp: r.employee.code, employee_id: r.employee_id, type: r.type.name,
    start: d10(r.start_date), end: d10(r.end_date), days: r.days, reason: r.reason,
    requested: d10(r.created_at), status: r.status, label: r.pending_label, can: r.can_decide, steps: r.steps || []
  }));
  state.balances = leaveApi.balances.map(b => ({ emp: b.code, employee_id: b.employee_id, quota: b.quota, used: b.used, pending: b.pending }));
}

const lvBtn = (action, label, cls) => `<button class="${cls || 'link'}" data-action="lv-${action}">${label}</button>`;
const lvAdd = (action, label) => canManageEmployees() ? lvBtn(action, label, 'btn primary') : '';
const lvPeriod = l => fmtDate(l.start) + ' – ' + fmtDate(l.end);

function lvForm(title, body, url, method, extra) {
  let saving = false;
  formModal(title, `<div class="formgrid">${body}</div>`, 'Simpan', async form => {
    if (saving) return;
    saving = true;
    try {
      await window.api(url, { method, body: { ...form, ...extra } });
      await syncLeaves();
      done('Data tersimpan.');
    } catch (err) {
      toast(err.message);
    } finally {
      saving = false;
    }
  });
}

// pengajuan cuti: menggantikan form simulasi
const _openForm = openForm;
openForm = function (kind, prefill) {
  if (kind !== 'leave') return _openForm(kind, prefill);
  const types = leaveApi.types.filter(t => t.status === 'Aktif').map(t => [t.id, t.name]);
  const hr = canManageEmployees();
  const pre = prefill && prefill.emp ? leaveApi.balances.find(b => b.code === prefill.emp) : null;
  let saving = false;
  const body = '<div class="formgrid">'
    + (hr ? fld('Karyawan', selectHtml('employee_id', leaveApi.balances.map(b => [b.employee_id, b.code + ' — ' + b.name]), (pre && pre.employee_id) || leaveApi.me)) : '')
    + fld('Jenis Cuti', selectHtml('leave_type_id', types))
    + fld('Tanggal Mulai', txt('start_date', leaveApi.today, 'date', 'required'))
    + fld('Tanggal Selesai', txt('end_date', leaveApi.today, 'date', 'required'))
    + fld('Alasan', '<textarea class="textarea" name="reason" required maxlength="500"></textarea>', true)
    + '</div><p class="footnote">Jumlah hari dihitung otomatis oleh server (hari kerja, tanpa libur). Cuti tahunan minimal H-3.</p>';
  formModal('Ajukan Cuti / Izin', body, 'Kirim Pengajuan', async f => {
    if (saving) return;
    saving = true;
    try {
      await window.api('/api/leaves', { method: 'POST', body: f });
      await syncLeaves();
      done('Pengajuan cuti terkirim.');
    } catch (err) {
      toast(err.message);
    } finally {
      saving = false;
    }
  });
};

// setujui / tolak: tombol lama (approve:leave:NO dan reject:leave:NO) memanggil decide()
const _decide = decide;
decide = function (kind, id, status) {
  if (kind !== 'leave') return _decide(kind, id, status);
  const l = leave(id);
  if (!l) return toast('Pengajuan tidak ditemukan.');
  window.api('/api/leaves/' + l.id + '/decision', { method: 'PUT', body: { status } })
    .then(() => syncLeaves())
    .then(() => { closeModal(); render(); toast('Pengajuan ' + l.no + ' ' + status.toLowerCase() + '.'); })
    .catch(err => toast(err.message));
};

LIST_BUILDERS['leave-requests'] = () => ({
  title: 'Pengajuan Cuti & Izin', sub: 'Pengajuan ' + leaveApi.year + ' beserta tahap persetujuannya.',
  cols: ['No. Pengajuan', 'Karyawan', 'Jenis', 'Periode', 'Hari', 'Diajukan', 'Status', 'Aksi'],
  rows: state.leaves.map(l => [`<b>${esc(l.no)}</b>`, avatarCell(emp(l.emp)), esc(l.type), lvPeriod(l), l.days, fmtDate(l.requested),
    badge(l.status) + (l.label ? `<div class="muted">Menunggu: ${esc(l.label)}</div>` : ''),
    detailBtn('leave', l.no) + (l.status === 'Menunggu' && (l.employee_id === leaveApi.me || canManageEmployees()) ? ' · ' + lvBtn('cancel:' + l.id, 'Batalkan') : '')]),
  add: { kind: 'leave', label: 'Ajukan Cuti' },
  stats: [{ label: 'Menunggu', value: state.leaves.filter(l => l.status === 'Menunggu').length, sub: 'pengajuan' }, { label: 'Disetujui', value: state.leaves.filter(l => l.status === 'Disetujui').length, sub: 'pengajuan' }],
  note: 'Alur persetujuan mengikuti Settings > Approval (Cuti & Izin).'
});

LIST_BUILDERS['leave-approval'] = () => {
  const pend = state.leaves.filter(l => l.status === 'Menunggu');
  return {
    title: 'Persetujuan Cuti', sub: 'Pengajuan yang menunggu. Tombol hanya muncul jika giliran Anda.',
    cols: ['No. Pengajuan', 'Karyawan', 'Jenis', 'Periode', 'Hari', 'Alasan', 'Tahap', 'Aksi'],
    rows: pend.map(l => [`<b>${esc(l.no)}</b>`, avatarCell(emp(l.emp)), esc(l.type), lvPeriod(l), l.days, esc(l.reason), esc(l.label || '—'),
      l.can ? rowActions('leave', l.no) : '—']),
    stats: [{ label: 'Menunggu', value: pend.length, sub: 'pengajuan' }, { label: 'Giliran Anda', value: pend.filter(l => l.can).length, sub: 'pengajuan' }]
  };
};

LIST_BUILDERS['leave-balance'] = () => ({
  title: 'Saldo Cuti', sub: 'Tahun ' + leaveApi.year + '. Hanya Cuti Tahunan yang memotong saldo.',
  cols: ['Karyawan', 'Kuota', 'Terpakai', 'Menunggu', 'Sisa', 'Status', 'Aksi'],
  rows: state.balances.map(b => {
    const remain = b.quota - b.used - b.pending;
    return [avatarCell(emp(b.emp)), b.quota + ' hari', b.used + ' hari', b.pending + ' hari', `<b>${remain} hari</b>`,
      badge(remain > 3 ? 'Aman' : 'Menipis', remain > 3 ? 'green' : 'orange'), canManageEmployees() ? lvBtn('balance:' + b.employee_id, 'Ubah Kuota') : '—'];
  }),
  stats: [{ label: 'Total Kuota', value: state.balances.reduce((s, b) => s + b.quota, 0), sub: 'hari' }, { label: 'Terpakai', value: state.balances.reduce((s, b) => s + b.used, 0), sub: 'hari' }, { label: 'Menunggu', value: state.balances.reduce((s, b) => s + b.pending, 0), sub: 'hari' }],
  note: 'Sisa = kuota − disetujui − menunggu.'
});

LIST_BUILDERS['leave-types'] = () => ({
  title: 'Jenis Cuti', sub: 'Kategori cuti, durasi, sifat berbayar, dan dokumen wajib.',
  cols: ['Jenis Cuti', 'Durasi', 'Berbayar', 'Potong Saldo', 'Dokumen', 'Status', 'Aksi'],
  rows: state.leaveTypes.map(t => [`<b>${esc(t.name)}</b>`, esc(t.duration), badge(t.paid, t.raw.paid ? 'green' : 'gray'), t.raw.deducts_balance ? 'Ya' : 'Tidak', esc(t.doc), badge(t.status),
    canManageEmployees() ? lvBtn('type:' + t.id, 'Ubah') : '—']),
  actions: lvAdd('type', 'Tambah Jenis'),
  stats: [{ label: 'Jenis Aktif', value: state.leaveTypes.filter(t => t.status === 'Aktif').length, sub: 'kategori' }]
});

LIST_BUILDERS['settings-calendar'] = () => ({
  title: 'Kalender Kerja', sub: 'Libur Nasional dan Cuti Bersama (status Aktif) tidak dihitung sebagai hari cuti.',
  cols: ['Tanggal', 'Nama', 'Jenis', 'Status', 'Aksi'],
  rows: state.holidays.map(h => [fmtDate(h.date), `<b>${esc(h.name)}</b>`, badge(h.type, 'gray'), badge(h.status),
    canManageEmployees() ? lvBtn('holiday:' + h.id, 'Ubah') + ' · ' + lvBtn('delholiday:' + h.id, 'Hapus') : '—']),
  actions: lvAdd('holiday', 'Tambah Hari Libur'),
  stats: [{ label: 'Libur Nasional', value: state.holidays.filter(h => h.type === 'Libur Nasional').length, sub: 'hari' }, { label: 'Cuti Bersama', value: state.holidays.filter(h => h.type === 'Cuti Bersama').length, sub: 'hari' }]
});

// kebijakan: nilai ini adalah aturan yang benar-benar dijalankan server (konstanta di LeaveController)
LIST_BUILDERS['settings-leave'] = () => ({
  title: 'Kebijakan Cuti', sub: 'Aturan yang dijalankan sistem saat ini.',
  cols: ['Parameter', 'Nilai', 'Keterangan'],
  rows: [
    ['Kuota Cuti Tahunan', '12 hari', 'Per tahun; Magang 0. Bisa diubah per karyawan di Saldo Cuti'],
    ['Min. Pengajuan', 'H-3', 'Hanya Cuti Tahunan, dihitung hari kalender'],
    ['Pengajuan Mundur', 'Maks. 14 hari', 'Untuk jenis yang tidak memotong saldo (sakit, izin, dll.)'],
    ['Hari Dihitung', 'Senin–Jumat', 'Tanpa Libur Nasional/Cuti Bersama aktif; Cuti Melahirkan memakai hari kalender'],
    ['Approval Cuti', 'Sesuai Settings > Approval', 'Default: Atasan Langsung → HRD']
  ].map(([k, v, n]) => [`<b>${esc(k)}</b>`, esc(v), esc(n)]),
  note: 'Pindah kuota/H-3 ke pengaturan yang bisa diedit direncanakan pada tahap Settings.'
});

function leaveAct(kind, id) {
  const input = (label, name, type, value, req) => `<label>${label}<br><input class="input" name="${name}" type="${type}" value="${esc(value ?? '')}" ${req === false ? '' : 'required'}></label>`;
  const yn = (name, label, v) => `<label>${label}<br>${selectHtml(name, [['1', 'Ya'], ['0', 'Tidak']], v ? '1' : '0')}</label>`;
  if (kind === 'cancel') {
    if (!window.confirm('Batalkan pengajuan ini?')) return;
    return window.api('/api/leaves/' + id + '/cancel', { method: 'PUT' })
      .then(() => syncLeaves()).then(() => { render(); toast('Pengajuan dibatalkan.'); }).catch(err => toast(err.message));
  }
  if (kind === 'delholiday') {
    if (!window.confirm('Hapus hari libur ini?')) return;
    return window.api('/api/holidays/' + id, { method: 'DELETE' })
      .then(() => syncLeaves()).then(() => { render(); toast('Hari libur dihapus.'); }).catch(err => toast(err.message));
  }
  if (kind === 'holiday') {
    const h = state.holidays.find(x => String(x.id) === id) || {};
    return lvForm('Hari Libur', input('Tanggal', 'date', 'date', h.date) + input('Nama', 'name', 'text', h.name)
      + `<label>Jenis<br>${selectHtml('type', [['Libur Nasional', 'Libur Nasional'], ['Cuti Bersama', 'Cuti Bersama'], ['Khusus', 'Khusus']], h.type)}</label>`
      + `<label>Status<br>${selectHtml('status', [['Aktif', 'Aktif'], ['Draft', 'Draft']], h.status)}</label>`,
    '/api/holidays' + (id ? '/' + id : ''), id ? 'PUT' : 'POST');
  }
  if (kind === 'type') {
    const t = (state.leaveTypes.find(x => String(x.id) === id) || {}).raw || { paid: true, status: 'Aktif' };
    return lvForm('Jenis Cuti', input('Nama', 'name', 'text', t.name) + input('Maks. hari per pengajuan (kosong = bebas)', 'max_days', 'number', t.max_days, false)
      + input('Keterangan durasi', 'duration_note', 'text', t.duration_note, false) + input('Dokumen wajib', 'doc_requirement', 'text', t.doc_requirement, false)
      + yn('paid', 'Berbayar', t.paid) + yn('deducts_balance', 'Potong saldo tahunan', t.deducts_balance) + yn('calendar_days', 'Hitung hari kalender', t.calendar_days)
      + `<label>Status<br>${selectHtml('status', STATUS_UNIT, t.status)}</label>`,
    '/api/leave-types' + (id ? '/' + id : ''), id ? 'PUT' : 'POST');
  }
  if (kind === 'balance') {
    const b = state.balances.find(x => String(x.employee_id) === id) || {};
    return lvForm('Kuota Cuti ' + leaveApi.year + ' — ' + esc(emp(b.emp).name), input('Kuota (hari)', 'quota', 'number', b.quota),
      '/api/leave-balances', 'PUT', { employee_id: Number(id), year: leaveApi.year });
  }
}

// muat data cuti sekali setelah aplikasi siap (dashboard dan ESS membutuhkannya)
if (typeof window.init === 'function') {
  const _init = window.init;
  window.init = function (...a) {
    const r = _init.apply(this, a);
    syncLeaves().then(render).catch(() => {});
    return r;
  };
}
