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
    window.__tsLive = true;
    return d;
  }
  window.hcmReloadTs = async function () { await loadTs(); render(); };

  // --- muat data setelah init HCM ---
  const oldInit = window.init;
  window.init = async function () {
    const r = await oldInit.apply(this, arguments);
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
      console.warn('[hcm_ts_api]', e);
      toast('Data timesheet dari server gagal dimuat; memakai data demo lokal.');
    }
    return r;
  };

  // --- form Ajukan Lembur / Isi Timesheet ---
  const oldForm = openForm;
  openForm = function (kind, prefill) {
    if ((kind !== 'timesheet' && kind !== 'overtime' && kind !== 'overtime-manual') || !window.__tsLive) return oldForm.apply(this, arguments);
    prefill = prefill || {};

    if (kind === 'overtime' || kind === 'overtime-manual') {
      const manual = kind === 'overtime-manual';
      const body = overtimeFormFields(prefill);
      return formModal(manual ? 'Tambah Data Lembur' : 'Ajukan Lembur', body, manual ? 'Simpan Data Lembur' : 'Kirim Pengajuan', async d => {
        if (busy) return;
        if (!tbOvertimeHours(d.clock_out)) return toast('Jam pulang lembur tidak valid.');
        if (!state.projects.some(p => p.id === d.project && p.status === 'Aktif')) return toast('Proyek tidak aktif.');
        busy = true;
        try {
          const res = await window.api(manual ? '/api/overtimes/manual' : '/api/overtimes', {
            method: 'POST',
            body: { emp: d.emp, work_date: d.date, project: d.project, clock_out: d.clock_out, reason: d.reason }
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
    if (row && state.batches && state.batches[periodFromDate(row.date)]) return toast('Periode payroll terkunci.');
    if (!row || row.status !== 'Menunggu') return toast(isTs ? 'Timesheet sudah diproses.' : 'Pengajuan sudah diproses.');
    if (!row.pk) return toast('Data belum tersinkron. Muat ulang halaman.');
    if (busy) return;
    busy = true;
    try {
      await window.api((isTs ? '/api/timesheets/' : '/api/overtimes/') + row.pk + '/decision', { method: 'PUT', body: { status } });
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
