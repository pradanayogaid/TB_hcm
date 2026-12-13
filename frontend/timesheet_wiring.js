
/* ------------------------------------------------- timesheet & lembur (API) */
// Data dari /api/timesheets dan /api/overtimes disalin ke bentuk lama (state.timesheets, state.overtimes)
// supaya dashboard, ESS, rekap, laporan, dan pencarian ikut memakai data asli.
let twApi = { today: '', me: null, employees: [] };

async function syncTimesheets() {
  const [t, o] = await Promise.all([window.api('/api/timesheets'), window.api('/api/overtimes')]);
  const d10 = v => String(v || '').slice(0, 10);
  twApi = { today: t.today, me: t.me, employees: t.employees || [] };
  state.timesheets = t.requests.map(r => ({
    id: r.number, rid: r.id, emp: r.employee.code, employee_id: r.employee_id, date: d10(r.work_date), type: r.type,
    project: r.project || '—', activity: r.activity, hours: r.hours, status: r.status, label: r.pending_label, can: r.can_decide, steps: r.steps || []
  }));
  state.overtimes = o.requests.map(r => ({
    no: r.number, rid: r.id, emp: r.employee.code, employee_id: r.employee_id, date: d10(r.work_date),
    hours: r.hours, reason: r.reason, status: r.status, label: r.pending_label, can: r.can_decide, steps: r.steps || []
  }));
}

const twBtn = (action, label) => `<button class="link" data-action="tw-${action}">${label}</button>`;
const twMine = r => r.employee_id === twApi.me || canManageEmployees();
const twWait = r => (r.label ? `<div class="muted">Menunggu: ${esc(r.label)}</div>` : '');

function twForm(title, fields, url, label) {
  let saving = false;
  const pick = twApi.employees.length
    ? fld('Karyawan', selectHtml('employee_id', twApi.employees.map(e => [e.id, e.code + ' — ' + e.name]), twApi.me))
    : '';
  formModal(title, `<div class="formgrid">${pick}${fields}</div>`, label, async f => {
    if (saving) return;
    saving = true;
    try {
      await window.api(url, { method: 'POST', body: f });
      await syncTimesheets();
      done(title + ' berhasil dikirim.');
    } catch (err) {
      toast(err.message);
    } finally {
      saving = false;
    }
  });
}

// form pengajuan lembur dan timesheet: menggantikan form simulasi
const _openForm2 = openForm;
openForm = function (kind, prefill) {
  if (kind === 'overtime') {
    return twForm('Pengajuan Lembur',
      fld('Tanggal', txt('work_date', twApi.today, 'date', 'required'))
      + fld('Jumlah Jam', txt('hours', 2, 'number', 'min="0.5" max="12" step="0.5" required'))
      + fld('Alasan / Pekerjaan', '<textarea class="textarea" name="reason" required maxlength="500"></textarea>', true)
      + '<p class="footnote">Satu pengajuan per tanggal. Persetujuan mengikuti Settings > Approval (Lembur).</p>',
      '/api/overtimes', 'Kirim Pengajuan');
  }
  if (kind === 'timesheet') {
    return twForm('Timesheet',
      fld('Jenis', selectHtml('type', [['Proyek', 'Proyek'], ['Harian', 'Harian'], ['Produksi', 'Produksi']], 'Proyek'))
      + fld('Tanggal', txt('work_date', twApi.today, 'date', 'required'))
      + fld('Proyek / Referensi', txt('project', '', 'text', 'maxlength="100" placeholder="wajib untuk jenis Proyek"'))
      + fld('Jam Kerja', txt('hours', 8, 'number', 'min="0.5" max="24" step="0.5" required'))
      + fld('Aktivitas', '<textarea class="textarea" name="activity" required maxlength="500"></textarea>', true)
      + '<p class="footnote">Total maksimal 24 jam per hari. Tanggal tidak boleh di masa depan.</p>',
      '/api/timesheets', 'Simpan Timesheet');
  }
  return _openForm2(kind, prefill);
};

// setujui / tolak: tombol lama (approve:overtime:NO, reject:timesheet:ID) memanggil decide()
const _decide2 = decide;
decide = function (kind, id, status) {
  if (kind !== 'overtime' && kind !== 'timesheet') return _decide2(kind, id, status);
  const row = kind === 'overtime' ? ot(id) : ts(id);
  if (!row) return toast('Data tidak ditemukan.');
  window.api((kind === 'overtime' ? '/api/overtimes/' : '/api/timesheets/') + row.rid + '/decision', { method: 'PUT', body: { status } })
    .then(() => syncTimesheets())
    .then(() => { closeModal(); render(); toast('Pengajuan ' + id + ' ' + status.toLowerCase() + '.'); })
    .catch(err => toast(err.message));
};

LIST_BUILDERS['timesheet-daily'] = () => ({
  title: 'Timesheet Harian', sub: 'Catatan aktivitas dan jam kerja (bulan ini dan yang masih menunggu).',
  cols: ['No. Timesheet', 'Tanggal', 'Karyawan', 'Jenis', 'Proyek', 'Aktivitas', 'Jam', 'Status', 'Aksi'],
  rows: state.timesheets.map(t => [`<b>${esc(t.id)}</b>`, fmtDate(t.date), avatarCell(emp(t.emp)), esc(t.type), esc(t.project), esc(t.activity),
    t.hours + ' jam', badge(t.status) + twWait(t),
    detailBtn('timesheet', t.id) + (t.status === 'Menunggu' && twMine(t) ? ' · ' + twBtn('cancel-ts:' + t.rid, 'Batalkan') : '')]),
  add: { kind: 'timesheet', label: 'Isi Timesheet' },
  stats: [{ label: 'Total Jam', value: NUM(state.timesheets.reduce((s, t) => s + t.hours, 0)), sub: 'jam tercatat' }, { label: 'Menunggu', value: state.timesheets.filter(t => t.status === 'Menunggu').length, sub: 'timesheet' }],
  note: 'Alur persetujuan mengikuti Settings > Approval (Timesheet). Timesheet bukan pengganti absensi.'
});

LIST_BUILDERS['overtime-requests'] = () => ({
  title: 'Pengajuan Lembur', sub: 'Pengajuan lembur beserta tahap persetujuannya.',
  cols: ['No. Lembur', 'Karyawan', 'Tanggal', 'Jam', 'Alasan', 'Status', 'Aksi'],
  rows: state.overtimes.map(o => [`<b>${esc(o.no)}</b>`, avatarCell(emp(o.emp)), fmtDate(o.date), o.hours + ' jam', esc(o.reason), badge(o.status) + twWait(o),
    detailBtn('overtime', o.no) + (o.status === 'Menunggu' && twMine(o) ? ' · ' + twBtn('cancel-ot:' + o.rid, 'Batalkan') : '')]),
  add: { kind: 'overtime', label: 'Ajukan Lembur' },
  stats: [{ label: 'Total Jam', value: NUM(state.overtimes.reduce((s, o) => s + o.hours, 0)), sub: 'jam' }, { label: 'Menunggu', value: state.overtimes.filter(o => o.status === 'Menunggu').length, sub: 'pengajuan' }],
  note: 'Alur: Atasan Langsung → HRD → Finance (Settings > Approval). Upah lembur belum dihitung otomatis pada MVP.'
});

// satu antrean untuk timesheet dan lembur (menu lama hanya punya "Persetujuan Timesheet"; dashboard juga menautkan lembur ke sini)
LIST_BUILDERS['timesheet-approval'] = () => {
  const pt = state.timesheets.filter(t => t.status === 'Menunggu');
  const po = state.overtimes.filter(o => o.status === 'Menunggu');
  const rows = [
    ...pt.map(t => [badge('Timesheet', 'purple'), `<b>${esc(t.id)}</b>`, avatarCell(emp(t.emp)), fmtDate(t.date), esc(t.type + ' · ' + t.project + ' · ' + t.activity), t.hours + ' jam', esc(t.label || '—'),
      t.can ? rowActions('timesheet', t.id) : '—']),
    ...po.map(o => [badge('Lembur', 'orange'), `<b>${esc(o.no)}</b>`, avatarCell(emp(o.emp)), fmtDate(o.date), esc(o.reason), o.hours + ' jam', esc(o.label || '—'),
      o.can ? rowActions('overtime', o.no) : '—'])
  ];
  return {
    title: 'Persetujuan Timesheet & Lembur', sub: 'Tombol hanya muncul jika giliran Anda.',
    cols: ['Jenis', 'No.', 'Karyawan', 'Tanggal', 'Keterangan', 'Jam', 'Tahap', 'Aksi'],
    rows,
    stats: [{ label: 'Timesheet', value: pt.length, sub: 'menunggu' }, { label: 'Lembur', value: po.length, sub: 'menunggu' }, { label: 'Giliran Anda', value: pt.filter(t => t.can).length + po.filter(o => o.can).length, sub: 'pengajuan' }],
    note: 'Project Manager sementara dijalankan oleh HRD sampai integrasi PROJECT tersedia.'
  };
};

function tsAct(kind, id) {
  if (kind === 'cancel-ts' || kind === 'cancel-ot') {
    if (!window.confirm('Batalkan pengajuan ini?')) return;
    return window.api((kind === 'cancel-ts' ? '/api/timesheets/' : '/api/overtimes/') + id + '/cancel', { method: 'PUT' })
      .then(() => syncTimesheets()).then(() => { render(); toast('Pengajuan dibatalkan.'); }).catch(err => toast(err.message));
  }
}

// muat data sekali setelah aplikasi siap (dashboard dan ESS membutuhkannya)
if (typeof window.init === 'function') {
  const _init2 = window.init;
  window.init = function (...a) {
    const r = _init2.apply(this, a);
    syncTimesheets().then(render).catch(() => {});
    return r;
  };
}
