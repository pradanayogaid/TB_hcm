/* TekBer HCM - tahap C (timesheet + lembur): lapisan tipis ke API.
 * Dimuat SESUDAH hcm.js, hcm_api.js, dan hcm_leave_api.js, SEBELUM installReactPages/init.
 * Flow, form, dan validasi HCM tetap; data timesheet/lembur diambil dari / disimpan ke backend.
 * Bila server gagal dimuat, mode demo lokal HCM tetap berjalan (window.__tsLive = false).
 *
 * Form lembur memakai markup bersama app.js; pengiriman live ditangani di lapisan API ini. */
(function () {
  if (window.__hcmTsApi) return;
  window.__hcmTsApi = true;
  window.__tsLive = false;
  window.hcmTimesheetSnapshot = () => ({ timesheets: state.timesheets || [], overtimes: state.overtimes || [], employees: state.employees || [], projects: state.projects || [] });
  let busy = false;
  let activeProjectLoadError = null;

  async function loadActiveProjects() {
    const data = await window.api('/api/integrations/active-projects');
    if (!data || !Array.isArray(data.projects) || !data.projects.every(project =>
      project && typeof project.id === 'string' && typeof project.name === 'string' && project.status === 'Aktif'
    )) {
      throw new Error('Format daftar proyek aktif tidak valid.');
    }

    state.overtimeProjects = data.projects;
    activeProjectLoadError = null;
  }

  async function syncPending() {
    const pending = key => (state[key] || []).filter(row =>
      row.status === 'Menunggu' && !(defaultData[key] || []).some(sample =>
        Object.keys(sample).every(field => sample[field] === row[field])
      )
    );
    const pendingTs = pending('timesheets');
    const pendingOt = pending('overtimes');
    const pendingAdj = pending('adjustments');

    const result = { failedTs: [], failedOt: [], failedAdj: [], sent: 0 };
    async function send(kind, row, payload, failed) {
      try {
        await window.api('/api/hcm-sync/pending', {
          method: 'POST',
          body: payload
        });
        result.sent++;
      } catch (e) {
        failed.push(row);
        console.warn('[hcm_ts_api] transaksi belum tersinkron:', row.id || row.no, e);
      }
    }

    for (const row of pendingTs) {
      await send('timesheet', row, {
        timesheets: [{
          id: row.id, status: row.status, date: row.date,
          emp: row.emp, project: row.project,
          activity: row.activity, hours: row.hours
        }]
      }, result.failedTs);
    }

    for (const row of pendingOt) {
      await send('overtime', row, {
        overtimes: [{
          id: row.id || row.no, status: row.status,
          date: row.date, emp: row.emp,
          hours: row.hours, reason: row.reason
        }]
      }, result.failedOt);
    }

    for (const row of pendingAdj) {
      await send('adjustment', row, {
        period: row.period || 'Desember 2026',
        adjustments: [{
          id: row.id, status: row.status, emp: row.emp,
          component: row.component, amount: row.amount,
          reason: row.reason, period: row.period || 'Desember 2026'
        }]
      }, result.failedAdj);
    }

    return result;
  }

  function preservePending(serverRows, failedRows, key) {
    const merged = [...(serverRows || [])];
    for (const row of failedRows || []) {
      const id = row[key];
      if (!merged.some(x => x[key] === id)) merged.push(row);
    }
    return merged;
  }

  async function loadTs() {
    const d = await window.api('/api/timesheets-hcm');
    const miss = ['timesheets', 'overtimes'].filter(k => !d || !Array.isArray(d[k]));
    if (miss.length) throw new Error('kunci tidak ada di /api/timesheets-hcm: ' + miss.join(', '));
    state.timesheets = d.timesheets;
    state.overtimes = d.overtimes;
    window.__leaveMeCode = d.me || window.__leaveMeCode || null;
    window.__tsLive = true;
    return d;
  }
  window.hcmReloadTs = async function () { await loadTs(); render(); };

  // --- muat data setelah init HCM ---
  const oldInit = window.init;
  window.init = async function () {
    const r = await oldInit.apply(this, arguments);
    try {
      await loadActiveProjects();
    } catch (e) {
      state.overtimeProjects = [];
      activeProjectLoadError = e.message || 'Gagal memuat proyek aktif.';
      console.warn('[hcm_ts_api] gagal memuat proyek aktif:', e);
    }

    try {
      const sync = await syncPending();
      const d = await loadTs();
      state.timesheets = preservePending(d.timesheets, sync.failedTs, 'id');
      state.overtimes = preservePending(d.overtimes, sync.failedOt, 'id');
      render();
      console.log('[hcm_ts_api] sinkronisasi pending selesai. Terkirim: ' + sync.sent +
        ', tertahan/gagal: ' + (sync.failedTs.length + sync.failedOt.length + sync.failedAdj.length));
      console.log('[hcm_ts_api] timesheet dimuat: ' + state.timesheets.length + ' timesheet, ' + state.overtimes.length + ' lembur');
      if (d.legacySkipped) console.warn('[hcm_ts_api] ' + d.legacySkipped + ' timesheet lama (proyek teks bebas) tidak ditampilkan');
    } catch (e) {
      window.__tsLive = false;
      // Never leave shared demo overtime rows visible when the authenticated API fails.
      state.timesheets = [];
      state.overtimes = [];
      console.warn('[hcm_ts_api]', e);
      render();
      toast('Data lembur/timesheet gagal dimuat dari server. Coba muat ulang.');
    }
    return r;
  };

  // --- form Ajukan Lembur / Isi Timesheet ---
  const oldForm = openForm;
  openForm = function (kind, prefill) {
    if ((kind !== 'timesheet' && kind !== 'overtime' && kind !== 'overtime-manual') || !window.__tsLive) return oldForm.apply(this, arguments);
    prefill = prefill || {};

    if (kind === 'overtime' || kind === 'overtime-manual') {
      if (activeProjectLoadError) return toast('Daftar proyek aktif gagal dimuat: ' + activeProjectLoadError);
      if (!state.overtimeProjects.length) return toast('Tidak ada proyek aktif yang tersedia.');
      const manual = kind === 'overtime-manual';
      const body = overtimeFormFields(prefill);
      return formModal(manual ? 'Tambah Data Lembur' : 'Ajukan Lembur', body, manual ? 'Simpan Data Lembur' : 'Kirim Pengajuan', async d => {
        if (busy) return;
        const selectedProject = state.overtimeProjects.find(p =>
          (String(p.id).trim() === String(d.project || '').trim() || String(p.name).trim() === String(d.project || '').trim())
          && String(p.status).toLowerCase() === 'aktif'
        );
        if (!selectedProject) return toast('Proyek tidak aktif. Muat ulang daftar proyek lalu pilih kembali.');
        busy = true;
        try {
          const res = await window.api(manual ? '/api/overtimes/manual' : '/api/overtimes', {
            method: 'POST',
            body: { emp: d.emp, work_date: d.date, project: selectedProject.id, reason: d.reason }
          });
          await loadTs();
          done(manual
            ? 'Data lembur ' + ((res && res.number) || '') + ' tersimpan.'
            : 'Pengajuan lembur ' + ((res && res.number) || '') + ' terkirim.');
        } catch (e) {
          toast(e.message || 'Pengajuan lembur gagal dikirim.');
        } finally { busy = false; }
      });
    }

    const body = `<div class="formgrid">
      ${fld('Karyawan', `<select class="select" name="emp">${empOptions(prefill.emp || 'EMP-001')}</select>`)}
      ${fld('Tanggal', txt('date', TODAY, 'date', 'required'))}
      ${fld('Proyek / Aktivitas', sel('project', state.projects.map(p => p.id), prefill.project || 'PRJ-2026-001'))}
      ${fld('Jam Kerja', txt('hours', 8, 'number', 'min="0.5" max="8" step="0.5" required'))}
      ${fld('Aktivitas', `<textarea class="textarea" name="activity" required></textarea>`, true)}
    </div>`;
    formModal('Isi Timesheet', body, 'Simpan Timesheet', async d => {
      if (busy) return;
      // pemeriksaan sisi klien = HCM (urutan dan pesan sama); server memeriksa ulang
      if (!state.projects.some(p => p.id === d.project && p.status === 'Aktif')) return toast('Proyek tidak aktif.');
      if (d.project !== 'INT-2026' && !state.assignments.some(a => a.emp === d.emp && a.project === d.project && a.start <= d.date && a.end >= d.date && a.status === 'Aktif')) return toast('Personel belum ditugaskan pada proyek ini.');
      if (state.timesheets.filter(t => t.emp === d.emp && t.date === d.date && t.status !== 'Ditolak').reduce((a, t) => a + t.hours, 0) + Number(d.hours) > 8) return toast('Total jam normal melebihi 8 jam demo; gunakan pengajuan lembur terpisah.');
      if (state.batches && state.batches[periodFromDate(d.date)]) return toast('Periode payroll sudah memiliki snapshot.');
      busy = true;
      try {
        const res = await window.api('/api/timesheets', { method: 'POST', body: { emp: d.emp, work_date: d.date, project: d.project, activity: d.activity, hours: Number(d.hours) } });
        await loadTs();
        done('Timesheet ' + ((res && res.number) || '') + ' tersimpan.');
      } catch (e) {
        toast(e.message || 'Timesheet gagal disimpan.');
      } finally { busy = false; }
    });
  };

  // --- setujui / tolak (tombol approve:timesheet:ID, approve:overtime:NO memanggil decide) ---
  const oldDecide = decide;
  decide = async function (kind, id, status) {
    if ((kind !== 'timesheet' && kind !== 'overtime') || !window.__tsLive) return oldDecide.apply(this, arguments);
    const isTs = kind === 'timesheet';
    const find = () => (isTs ? ts(id) : ot(id));
    const row = find();
    let approvedHours = null;
    if (!isTs && status === 'Disetujui' && window.userRole === 'hrd') {
      const value = window.prompt('Tentukan durasi lembur yang disetujui (0,5–5,5 jam):', '');
      if (value === null) return;
      approvedHours = Number(String(value).replace(',', '.'));
      if (!Number.isFinite(approvedHours) || approvedHours < 0.5 || approvedHours > 5.5 || approvedHours * 2 % 1 !== 0) {
        return toast('Durasi harus 0,5 sampai 5,5 jam dengan kelipatan 0,5.');
      }
    }
    if (row && state.batches && state.batches[periodFromDate(row.date)]) return toast('Periode payroll terkunci.');
    if (!row || row.status !== 'Menunggu') return toast(isTs ? 'Timesheet sudah diproses.' : 'Pengajuan sudah diproses.');
    if (!row.pk) return toast('Data belum tersinkron. Muat ulang halaman.');
    if (busy) return;
    busy = true;
    try {
      await window.api((isTs ? '/api/timesheets/' : '/api/overtimes/') + row.pk + '/decision', { method: 'PUT', body: { status, ...(approvedHours !== null ? { hours: approvedHours } : {}) } });
      await loadTs();
      const n = find();
      closeModal();
      render();
      toast(n && n.status === 'Menunggu'
        ? 'Persetujuan dicatat; menunggu ' + (n.pendingLabel || 'tahap berikutnya') + '.'
        : 'Pengajuan ' + status.toLowerCase() + '.');
    } catch (e) {
      toast(e.message || 'Keputusan gagal diproses.');
    } finally { busy = false; }
  };
})();
