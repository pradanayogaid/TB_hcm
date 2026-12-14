
/* ------------------------------------------------- HR Administration (API) */
// Pengumuman, kebijakan, surat peringatan, dan riwayat kedisiplinan dari /api/hr-admin.
// Data disalin ke bentuk lama (state.announcements, policies, warnings, discipline)
// supaya dashboard dan ESS ikut memakai data asli. Non-HRD hanya menerima data yang boleh dilihatnya.
let haApi = { me: null, is_hr: false, employees: [], announcements: [], policies: [], warnings: [], records: [] };

const haDate = (days = 0) => new Date(Date.now() - new Date().getTimezoneOffset() * 60000 + days * 86400000).toISOString().slice(0, 10);
const haBtn = (action, label, cls) => `<button class="${cls || 'link'}" data-action="ha-${action}">${label}</button>`;
const haEmpName = e => (e ? e.code + ' — ' + e.name : '—');

async function syncHrAdmin() {
  haApi = await window.api('/api/hr-admin');
  state.announcements = haApi.announcements.map(a => ({ id: a.number, rid: a.id, title: a.title, category: a.category, date: a.date, author: a.author, status: a.status, content: a.content }));
  state.policies = haApi.policies.map(p => ({ name: p.name, rid: p.id, category: p.category, owner: p.owner, version: p.version, content: p.content,
    updated: String(p.updated_at).slice(0, 10), status: p.status }));
  state.warnings = haApi.warnings.map(w => ({ no: w.number, rid: w.id, emp: w.employee.code, type: w.type, date: w.issued_on, reason: w.reason, valid: w.valid_until, status: w.status }));
  state.discipline = haApi.records.map(r => ({ rid: r.id, emp: r.employee.code, event: r.event, category: r.category, date: r.date, action: r.action, status: r.status }));
}

function haForm(title, body, url, method, label, okMsg) {
  let saving = false;
  formModal(title, `<div class="formgrid">${body}</div>`, label || 'Simpan', async f => {
    if (saving) return;
    saving = true;
    try {
      await window.api(url, { method, body: f });
      await syncHrAdmin();
      done(okMsg || 'Data tersimpan.');
    } catch (err) {
      toast(err.message);
    } finally {
      saving = false;
    }
  });
}

LIST_BUILDERS['announcements'] = () => ({
  title: 'Pengumuman', sub: 'Informasi HRD yang dipublikasikan ke karyawan.',
  cols: ['No.', 'Judul', 'Kategori', 'Tanggal', 'Penulis', 'Status', 'Aksi'],
  rows: haApi.announcements.map(a => [`<b>${esc(a.number)}</b>`, esc(a.title), badge(a.category, 'gray'), fmtDate(a.date), esc(a.author), badge(a.status),
    detailBtn('announcement', a.number) + (canManageEmployees() ? ' · ' + haBtn('ann:' + a.id, 'Ubah') : '')]),
  add: canManageEmployees() ? { kind: 'announcement', label: 'Buat Pengumuman' } : undefined,
  stats: [{ label: 'Publikasi', value: haApi.announcements.filter(a => a.status === 'Publikasi').length, sub: 'pengumuman' }, { label: 'Draft', value: haApi.announcements.filter(a => a.status === 'Draft').length, sub: 'draft' }],
  note: 'Pengumuman berstatus Publikasi tampil di Employee Self Service. Draft hanya terlihat HRD. Distribusi email belum tersedia.'
});

LIST_BUILDERS['warnings'] = () => ({
  title: 'Surat Peringatan', sub: canManageEmployees() ? 'Surat peringatan dan teguran yang diterbitkan HRD.' : 'Surat peringatan atas nama Anda.',
  cols: ['No. SP', 'Karyawan', 'Jenis', 'Tanggal', 'Alasan', 'Berlaku Hingga', 'Status', 'Aksi'],
  rows: haApi.warnings.map(w => [`<b>${esc(w.number)}</b>`, who(w), badge(w.type, 'orange'), fmtDate(w.issued_on), esc(w.reason), fmtDate(w.valid_until),
    badge(w.status, w.status === 'Dicabut' ? 'gray' : ''), canManageEmployees() && w.status === 'Aktif' ? haBtn('revoke:' + w.id, 'Cabut') : '—']),
  add: canManageEmployees() ? { kind: 'warning', label: 'Terbitkan SP' } : undefined,
  stats: [{ label: 'Aktif', value: haApi.warnings.filter(w => w.status === 'Aktif').length, sub: 'surat' }, { label: 'Selesai / Dicabut', value: haApi.warnings.filter(w => w.status !== 'Aktif').length, sub: 'surat' }],
  note: 'Status dihitung otomatis: Aktif sampai tanggal berlaku, lalu Selesai; HRD dapat mencabut dengan alasan. Tanda tangan digital belum tersedia pada MVP. Setiap SP otomatis masuk Riwayat Kedisiplinan.'
});

LIST_BUILDERS['discipline'] = () => ({
  title: 'Riwayat Kedisiplinan', sub: canManageEmployees() ? 'Catatan kedisiplinan, pelanggaran, dan penghargaan karyawan.' : 'Catatan kedisiplinan atas nama Anda.',
  cols: ['Karyawan', 'Kejadian', 'Kategori', 'Tanggal', 'Tindakan', 'Status'],
  rows: haApi.records.map(r => [who(r), esc(r.event), badge(r.category, 'gray'), fmtDate(r.date), esc(r.action), badge(r.status, r.status === 'Dicabut' ? 'gray' : '')]),
  actions: canManageEmployees() ? haBtn('record', 'Tambah Catatan', 'btn primary') : '',
  stats: ['Kedisiplinan', 'Administrasi', 'Penghargaan'].map(c => ({ label: c, value: haApi.records.filter(r => r.category === c).length, sub: 'catatan' })),
  note: 'Catatan dari surat peringatan dibuat otomatis dan statusnya mengikuti surat. Penghargaan dan catatan administrasi ditambahkan manual oleh HRD.'
});

LIST_BUILDERS['policies'] = () => ({
  title: 'Kebijakan Perusahaan', sub: 'Dokumen kebijakan HRD dan status peninjauan.',
  cols: ['Nama Kebijakan', 'Kategori', 'Pemilik', 'Versi', 'Diperbarui', 'Status', 'Aksi'],
  rows: haApi.policies.map(p => [`<b>${esc(p.name)}</b>`, badge(p.category, 'gray'), esc(p.owner), 'v' + p.version, fmtDate(String(p.updated_at).slice(0, 10)), badge(p.status),
    haBtn('policy-view:' + p.id, 'Baca') + (canManageEmployees() ? ' · ' + haBtn('policy:' + p.id, 'Ubah') : '')]),
  actions: canManageEmployees() ? haBtn('policy', 'Tambah Kebijakan', 'btn primary') : '',
  stats: [{ label: 'Aktif', value: haApi.policies.filter(p => p.status === 'Aktif').length, sub: 'kebijakan' }, { label: 'Review', value: haApi.policies.filter(p => p.status === 'Review').length, sub: 'kebijakan' }],
  note: 'Versi naik otomatis setiap isi kebijakan diubah. Karyawan hanya melihat kebijakan berstatus Aktif.'
});

// form lama pengumuman dan SP -> API
const _openForm4 = openForm;
openForm = function (kind, prefill) {
  if (kind === 'announcement') return haAct('ann');
  if (kind === 'warning') return haAct('sp', prefill && prefill.emp);
  return _openForm4(kind, prefill);
};

function haAct(kind, id) {
  const empPick = sel => haApi.employees.length
    ? fld('Karyawan', selectHtml('employee_id', haApi.employees.map(e => [e.id, e.code + ' — ' + e.name]), sel))
    : '<p class="footnote">Daftar karyawan tidak tersedia.</p>';

  if (kind === 'ann') {
    const a = haApi.announcements.find(x => String(x.id) === id) || {};
    return haForm(a.id ? 'Ubah Pengumuman' : 'Buat Pengumuman',
      fld('Judul', txt('title', a.title || '', 'text', 'required maxlength="150"'), true)
      + fld('Kategori', selectHtml('category', ['Kebijakan', 'Payroll', 'Kesehatan', 'Operasional', 'Umum'].map(c => [c, c]), a.category || 'Umum'))
      + fld('Status', selectHtml('status', [['Draft', 'Draft'], ['Publikasi', 'Publikasi']], a.status || 'Draft'))
      + fld('Isi Pengumuman', `<textarea class="textarea" name="content" required maxlength="5000">${esc(a.content || '')}</textarea>`, true),
      '/api/announcements' + (a.id ? '/' + a.id : ''), a.id ? 'PUT' : 'POST', 'Simpan', 'Pengumuman disimpan.');
  }
  if (kind === 'sp') {
    const cur = haApi.employees.find(e => e.code === id);
    return haForm('Terbitkan Surat Peringatan',
      empPick(cur && cur.id)
      + fld('Jenis', selectHtml('type', ['Teguran Lisan', 'SP 1', 'SP 2', 'SP 3'].map(t => [t, t]), 'SP 1'))
      + fld('Tanggal Terbit', txt('issued_on', haDate(), 'date', 'required'))
      + fld('Berlaku Hingga', txt('valid_until', haDate(90), 'date', 'required'))
      + fld('Alasan', '<textarea class="textarea" name="reason" required maxlength="500"></textarea>', true)
      + '<p class="footnote">Surat otomatis tercatat di Riwayat Kedisiplinan dan di audit log.</p>',
      '/api/warnings', 'POST', 'Terbitkan', 'Surat peringatan diterbitkan.');
  }
  if (kind === 'revoke') {
    const w = haApi.warnings.find(x => String(x.id) === id);
    if (!w) return toast('Surat tidak ditemukan.');
    return haForm('Cabut ' + w.number, `<p>Cabut surat peringatan <b>${esc(w.number)}</b> atas nama ${esc(w.employee.name)}?</p>`
      + fld('Alasan Pencabutan', '<textarea class="textarea" name="reason" required maxlength="300"></textarea>', true),
      '/api/warnings/' + w.id + '/revoke', 'PUT', 'Cabut', 'Surat peringatan dicabut.');
  }
  if (kind === 'record') {
    return haForm('Tambah Catatan Kedisiplinan',
      empPick()
      + fld('Kejadian', txt('event', '', 'text', 'required maxlength="200"'), true)
      + fld('Kategori', selectHtml('category', ['Kedisiplinan', 'Administrasi', 'Penghargaan'].map(c => [c, c]), 'Administrasi'))
      + fld('Tanggal', txt('occurred_on', haDate(), 'date', 'required'))
      + fld('Tindakan', txt('action', '', 'text', 'required maxlength="100" placeholder="mis. Teguran Lisan, Bonus"'))
      + fld('Status', selectHtml('status', [['Aktif', 'Aktif'], ['Selesai', 'Selesai']], 'Selesai')),
      '/api/discipline-records', 'POST', 'Simpan', 'Catatan ditambahkan.');
  }
  if (kind === 'policy') {
    const p = haApi.policies.find(x => String(x.id) === id) || {};
    const cats = ['Umum', 'Leave', 'Attendance', 'Timesheet', 'Payroll', 'Rekrutmen'].map(c => `<option value="${c}"></option>`).join('');
    return haForm(p.id ? 'Ubah Kebijakan' : 'Tambah Kebijakan',
      fld('Nama Kebijakan', txt('name', p.name || '', 'text', 'required maxlength="150"'), true)
      + fld('Kategori', `<input class="input" name="category" list="haCat" required maxlength="50" value="${esc(p.category || 'Umum')}"><datalist id="haCat">${cats}</datalist>`)
      + fld('Pemilik', txt('owner', p.owner || 'HRD', 'text', 'required maxlength="50"'))
      + fld('Status', selectHtml('status', [['Aktif', 'Aktif'], ['Review', 'Review'], ['Nonaktif', 'Nonaktif']], p.status || 'Review'))
      + fld('Isi Kebijakan', `<textarea class="textarea" name="content" maxlength="20000" style="min-height:220px">${esc(p.content || '')}</textarea>`, true)
      + (p.id ? '<p class="footnote">Mengubah isi akan menaikkan versi.</p>' : ''),
      '/api/policies' + (p.id ? '/' + p.id : ''), p.id ? 'PUT' : 'POST', 'Simpan', 'Kebijakan disimpan.');
  }
  if (kind === 'policy-view') {
    const p = haApi.policies.find(x => String(x.id) === id);
    if (!p) return toast('Kebijakan tidak ditemukan.');
    return modal(esc(p.name),
      `<div class="formgrid">${info('Kategori', badge(p.category, 'gray'))}${info('Pemilik', esc(p.owner))}${info('Versi', 'v' + p.version)}${info('Status', badge(p.status))}</div>`
      + `<div class="notice" style="margin-top:16px;line-height:1.7;white-space:pre-wrap">${p.content ? esc(p.content) : 'Isi kebijakan belum diisi.'}</div>`);
  }
}

// muat data sekali setelah aplikasi siap (dashboard dan ESS membutuhkannya)
if (typeof window.init === 'function') {
  const _init4 = window.init;
  window.init = function (...a) {
    const r = _init4.apply(this, a);
    syncHrAdmin().then(render).catch(() => {});
    return r;
  };
}
