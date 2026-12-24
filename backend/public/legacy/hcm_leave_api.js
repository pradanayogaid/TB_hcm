/* TekBer HCM - tahap B (cuti): lapisan tipis ke API.
 * Dimuat SESUDAH hcm.js dan hcm_api.js, SEBELUM installReactPages/init.
 * Flow, form, dan validasi HCM tetap; data cuti diambil dari / disimpan ke backend.
 * Jika server gagal dimuat, mode demo lokal HCM tetap berjalan (window.__leaveLive = false). */
(function () {
  if (window.__hcmLeaveApi) return;
  window.__hcmLeaveApi = true;
  window.__leaveLive = false;
  let busy = false;

  async function loadLeave() {
    const d = await window.api('/api/leaves-hcm');
    const miss = ['leaves', 'balances', 'leaveTypes', 'holidays'].filter(k => !d || !Array.isArray(d[k]));
    if (miss.length) throw new Error('kunci tidak ada di /api/leaves-hcm: ' + miss.join(', '));
    state.leaves = d.leaves;
    state.balances = d.balances;
    state.leaveTypes = d.leaveTypes;
    state.holidays = d.holidays;
    window.__leaveLive = true;
    return d;
  }
  window.hcmReloadLeave = async function () { await loadLeave(); render(); };

  // --- muat data setelah init HCM ---
  const oldInit = window.init;
  window.init = async function () {
    const r = await oldInit.apply(this, arguments);
    try {
      await loadLeave();
      render();
      console.log('[hcm_leave_api] cuti dimuat: ' + state.leaves.length + ' pengajuan, ' + state.balances.length + ' saldo, ' + state.leaveTypes.length + ' jenis, ' + state.holidays.length + ' libur');
    } catch (e) {
      window.__leaveLive = false;
      console.warn('[hcm_leave_api]', e);
      toast('Data cuti dari server gagal dimuat; memakai data demo lokal.');
    }
    return r;
  };

  // --- form Ajukan Cuti / Izin (markup dan validasi = HCM) ---
  const oldForm = openForm;
  openForm = function (kind, prefill) {
    if (kind !== 'leave' || !window.__leaveLive) return oldForm.apply(this, arguments);
    prefill = prefill || {};
    const types = state.leaveTypes.filter(t => t.status === 'Aktif').map(t => t.name);
    const body = `<div class="formgrid">
      ${fld('Karyawan', `<select class="select" name="emp">${empOptions(prefill.emp || 'EMP-001')}</select>`)}
      ${fld('Jenis Cuti', sel('type', types))}
      ${fld('Informasi Saldo Cuti', '<div id="leaveBalanceInfo" class="muted">Memuat saldo cuti...</div>')}
      ${fld('Tanggal Mulai', txt('start', TODAY, 'date', 'required'))}
      ${fld('Tanggal Selesai', txt('end', TODAY, 'date', 'required'))}
      ${fld('Jumlah Hari', '<span class="muted">Dihitung otomatis (hari kerja, tanpa libur aktif)</span>')}
      ${fld('Status Awal', sel('status', ['Menunggu'], 'Menunggu'))}
      ${fld('Alasan', `<textarea class="textarea" name="reason" required></textarea>`, true)}
    </div>`;
    formModal('Ajukan Cuti / Izin', body, 'Kirim Pengajuan', async d => {
      if (busy) return;
      if (d.end < d.start) return toast('Tanggal selesai harus setelah atau sama dengan tanggal mulai.');
      const t = state.leaveTypes.find(x => x.name === d.type) || {};
      const days = workDays(d.start, d.end);
      if (!days && !t.calendar) return toast('Tidak ada hari kerja pada rentang ini.');
      const b = state.balances.find(x => x.emp === d.emp);
      if (t.deducts && b && days > b.quota - b.used - b.pending) return toast('Saldo cuti tahunan tidak mencukupi.');
      busy = true;
      try {
        const res = await window.api('/api/leaves', { method: 'POST', body: { emp: d.emp, type: d.type, start_date: d.start, end_date: d.end, reason: d.reason } });
        await loadLeave();
        done('Pengajuan cuti ' + ((res && res.number) || '') + ' terkirim.');
      } catch (e) {
        toast(e.message || 'Pengajuan gagal dikirim.');
      } finally { busy = false; }
    });

    const updateLeaveBalance = () => {
      const emp = $('#appForm select[name="emp"]').value;
      const info = $('#leaveBalanceInfo');
      const b = state.balances.find(x => x.emp === emp);

      if (!b) {
        info.textContent = 'Data saldo cuti karyawan ini tidak tersedia.';
        return;
      }

      const quota = Number(b.quota) || 0;
      const used = Number(b.used) || 0;
      const pending = Number(b.pending) || 0;
      const remaining = Math.max(0, quota - used - pending);

      info.textContent =
        `Jatah: ${quota} hari | Terpakai: ${used} hari | Menunggu: ${pending} hari | Sisa: ${remaining} hari`;
    };

    const empSelect = $('#appForm select[name="emp"]');
    if (empSelect) {
      empSelect.addEventListener('change', updateLeaveBalance);
      updateLeaveBalance();
    }
  };

  // --- setujui / tolak (tombol approve:leave:NO dan reject:leave:NO memanggil decide) ---
  const oldDecide = decide;
  decide = async function (kind, id, status) {
    if (kind !== 'leave' || !window.__leaveLive) return oldDecide.apply(this, arguments);
    const l = leave(id);
    if (!l || !l.pk) return toast('Data belum tersinkron. Muat ulang halaman.');
    if (l.status !== 'Menunggu') return toast('Pengajuan sudah diproses.');
    if (busy) return;
    busy = true;
    try {
      await window.api('/api/leaves/' + l.pk + '/decision', { method: 'PUT', body: { status } });
      await loadLeave();
      const n = leave(id);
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
