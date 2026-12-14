/*
 * hcm_api.js - lapisan tipis TAHAP A: Project Workforce, Kompetensi, Sertifikat, Pelatihan -> API.
 *
 * Dimuat SESUDAH hcm.js dan SEBELUM installReactPages/init (lihat src/legacy/loader.js).
 * Flow, tampilan, form, dan validasi HCM TIDAK diubah. Yang dialihkan hanya penyimpanannya:
 *   - data dibaca dari GET /api/workforce (bentuk sudah sama dengan state HCM)
 *   - form manpower / assignment / skill / certificate / training  -> POST ke API
 *   - hcm:reqapprove / hcm:reqreject / hcm:finish                  -> PUT ke API
 * Galat server ditampilkan lewat toast. Bila GET /api/workforce gagal, mode demo lokal HCM tetap berjalan.
 *
 * Catatan: markup form di bawah adalah SALINAN PERSIS dari openForm di hcm.js (baris ~57-67).
 * Bila form itu di hcm.js diubah, ubah juga di sini.
 */
(function () {
  let live = false; // true setelah GET /api/workforce berhasil
  let busy = false; // cegah kirim ganda

  const send = (method, path, body) =>
    window.api(path, body === undefined ? { method } : { method, body });

  async function loadWorkforce() {
    const data = await send('GET', '/api/workforce');
    const keys = ['projects', 'requests', 'assignments', 'skills', 'certificates', 'trainings'];
    const info = [];
    keys.forEach((k) => {
      if (data && Array.isArray(data[k])) {
        state[k] = data[k];
        info.push(k + '=' + data[k].length);
      } else {
        console.warn('[hcm_api] kunci tidak ada di /api/workforce:', k);
      }
    });
    live = true;
    window.__wfLive = true;
    console.info('[hcm_api] workforce dimuat: ' + info.join(', '));
    return data;
  }

  // Simpan ke server, muat ulang state dari server, lalu selesai seperti alur HCM (done = tutup modal + toast).
  async function save(work, okMessage) {
    if (busy) return;
    busy = true;
    try {
      await work();
      try {
        await loadWorkforce();
      } catch (e) {
        console.warn('[hcm_api] gagal memuat ulang:', e && e.message);
      }
      done(okMessage);
    } catch (e) {
      toast(e && e.message ? e.message : 'Gagal menyimpan ke server.');
    } finally {
      busy = false;
    }
  }

  // ---- init: muat data server setelah init HCM ----
  const prevInit = init;
  init = function () {
    const result = prevInit.apply(this, arguments);
    loadWorkforce()
      .then(() => {
        try { render(); } catch (e) { console.warn('[hcm_api] render gagal:', e && e.message); }
      })
      .catch((e) => {
        console.warn('[hcm_api] gagal memuat /api/workforce:', e && e.message);
        try { toast('Penugasan/kompetensi memakai data demo lokal (API gagal: ' + (e && e.message) + ').'); } catch (_) { /* abaikan */ }
      });
    return result;
  };
  window.hcmReloadWorkforce = () => loadWorkforce().then(() => render());

  // ---- form ----
  const KINDS = ['manpower', 'assignment', 'skill', 'certificate', 'training'];
  const prevForm = openForm;
  openForm = function (kind, prefill = {}) {
    if (!live || !KINDS.includes(kind)) return prevForm(kind, prefill);

    // salinan persis pembantu lokal milik hcm.js
    const wrap = (title, fields, handler) => formModal(title, `<div class="formgrid">${fields}</div>`, 'Simpan', handler);
    const date = (name, label, value = TODAY) => fld(label, txt(name, value, 'date', 'required'));
    const text = (name, label, value = '') => fld(label, txt(name, value, 'text', 'required'));
    const number = (name, label, value = 1, min = 1) => fld(label, txt(name, value, 'number', `min="${min}" required`));

    if (kind === 'manpower') {
      return wrap('Ajukan Kebutuhan Personel',
        projField() + text('role', 'Posisi / Peran') + number('count', 'Jumlah personel') + date('start', 'Mulai') + date('end', 'Selesai', '2026-12-18') + fld('skill', sel('skill', skills)),
        (d) => {
          if (d.end < d.start) return toast('Rentang tanggal tidak valid.');
          return save(() => send('POST', '/api/manpower-requests', {
            project: d.project, role: d.role, count: Number(d.count), start: d.start, end: d.end, skill: d.skill || null,
          }), 'Kebutuhan personel diajukan.');
        });
    }

    if (kind === 'assignment') {
      return wrap('Tambah Penugasan',
        empField() + projField() + text('role', 'Peran', 'Teknisi') + date('start', 'Mulai') + date('end', 'Selesai', '2026-12-18'),
        (d) => {
          if (d.end < d.start) return toast('Rentang tanggal tidak valid.');
          if (emp(d.emp).status !== 'Aktif') return toast('Karyawan tidak aktif.');
          if (state.assignments.some((a) => a.emp === d.emp && a.status === 'Aktif' && a.start <= d.end && a.end >= d.start)) return toast('Penugasan bertabrakan dengan jadwal existing.');
          // Bentrok dengan cuti Disetujui dicek server (data cuti nyata); pesannya sama dengan HCM.
          return save(() => send('POST', '/api/assignments', {
            emp: d.emp, project: d.project, role: d.role, start: d.start, end: d.end,
          }), 'Penugasan tersimpan.');
        });
    }

    if (kind === 'skill') {
      return wrap('Tambah Kompetensi',
        empField() + fld('Kompetensi', sel('skill', skills)) + fld('Level', sel('level', ['1', '2', '3', '4'])) + text('verified', 'Catatan verifikasi', 'Review demo'),
        (d) => {
          if (state.skills.some((s) => s.emp === d.emp && s.skill === d.skill)) return toast('Kompetensi sudah tercatat.');
          return save(() => send('POST', '/api/employee-skills', {
            emp: d.emp, skill: d.skill, level: Number(d.level), verified: d.verified,
          }), 'Kompetensi tersimpan.');
        });
    }

    if (kind === 'certificate') {
      return wrap('Tambah Sertifikat',
        empField() + text('name', 'Nama sertifikat') + text('number', 'Nomor sertifikat') + text('issuer', 'Penerbit') + date('issued', 'Tanggal terbit') + date('expiry', 'Berlaku sampai', '2027-12-07'),
        (d) => {
          if (d.expiry < d.issued) return toast('Masa berlaku tidak valid.');
          if (state.certificates.some((c) => c.number === d.number && c.issuer === d.issuer)) return toast('Nomor sertifikat sudah ada.');
          return save(() => send('POST', '/api/certificates', {
            emp: d.emp, name: d.name, number: d.number, issuer: d.issuer, issued: d.issued, expiry: d.expiry,
          }), 'Sertifikasi tersimpan.');
        });
    }

    // training
    return wrap('Tambah Pelatihan',
      empField() + text('name', 'Nama pelatihan') + date('date', 'Tanggal') + text('provider', 'Penyelenggara') + number('hours', 'Durasi (jam)', 8),
      (d) => save(() => send('POST', '/api/trainings', {
        emp: d.emp, name: d.name, date: d.date, provider: d.provider, hours: Number(d.hours),
      }), 'Riwayat pelatihan tersimpan.'));
  };

  // ---- aksi ----
  const prevAct = act;
  act = function (action) {
    if (!live || typeof action !== 'string' || !action.startsWith('hcm:')) return prevAct(action);
    const [, cmd, id] = action.split(':');

    if (cmd === 'reqapprove' || cmd === 'reqreject') {
      const r = state.requests.find((x) => x.id === id);
      if (!r || r.status !== 'Menunggu') return;
      if (r.pk == null) return toast('Data belum tersinkron dengan server. Muat ulang halaman.');
      const status = cmd === 'reqapprove' ? 'Disetujui' : 'Ditolak';
      return save(() => send('PUT', `/api/manpower-requests/${r.pk}/decision`, { status }), 'Kebutuhan personel ' + status + '.');
    }

    if (cmd === 'finish') {
      const a = state.assignments.find((x) => x.id === id);
      if (!a || a.status !== 'Aktif') return;
      if (a.pk == null) return toast('Data belum tersinkron dengan server. Muat ulang halaman.');
      return formModal('Selesaikan Penugasan',
        `<p class="notice">${esc(emp(a.emp).name)} — ${esc(project(a.project).name)}</p>${fld('Tanggal penyelesaian', txt('date', a.end, 'date', 'required'))}`,
        'Konfirmasi',
        (d) => {
          if (d.date < a.start || d.date > a.end) return toast('Tanggal harus dalam rentang penugasan.');
          return save(() => send('PUT', `/api/assignments/${a.pk}/finish`, { date: d.date }), 'Penugasan selesai.');
        });
    }

    return prevAct(action);
  };
})();
