/* TekBer HCM - tahap B (cuti): lapisan tipis ke API.
 * Dimuat SESUDAH hcm.js dan hcm_api.js, SEBELUM installReactPages/init.
 * Flow, form, dan validasi HCM tetap; data cuti diambil dari / disimpan ke backend.
 * Jika server gagal dimuat, mode demo lokal HCM tetap berjalan (window.__leaveLive = false). */
(function () {
  if (window.__hcmLeaveApi) return;
  window.__hcmLeaveApi = true;
  window.__leaveLive = false;
  window.hcmLeaveSnapshot = () => ({ leaves: state.leaves || [], employees: state.employees || [] });
  let busy = false;
  let ownEmployeeCode = null;

  async function loadLeave() {
    const d = await window.api('/api/leaves-hcm');
    const miss = ['leaves', 'balances', 'leaveTypes', 'holidays'].filter(k => !d || !Array.isArray(d[k]));
    if (miss.length) throw new Error('kunci tidak ada di /api/leaves-hcm: ' + miss.join(', '));
    state.leaves = d.leaves;
    state.balances = d.balances;
    state.leaveTypes = d.leaveTypes;
    state.holidays = d.holidays;
    ownEmployeeCode = d.me;
    window.__leaveMeCode = d.me;
    window.__leaveLive = true;
    return d;
  }
  window.hcmReloadLeave = async function () { await loadLeave(); render(); };
  window.hcmLeaveDocumentLink = leave => leave.documentName && leave.pk
    ? `<a class="link" href="${window.apiUrl('/api/leaves/' + encodeURIComponent(leave.pk) + '/document')}" target="_blank" rel="noopener">${esc(leave.documentName)}</a>`
    : '—';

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

  LIST_BUILDERS['leave-recap'] = () => {
    const byEmployee = new Map();
    for (const leave of state.leaves) {
      let summary = byEmployee.get(leave.emp);
      if (!summary) {
        summary = { total: 0, approved: 0, pending: 0, rejected: 0, approvedDays: 0 };
        byEmployee.set(leave.emp, summary);
      }
      summary.total++;
      if (leave.status === 'Disetujui') {
        summary.approved++;
        summary.approvedDays += Number(leave.days) || 0;
      } else if (leave.status === 'Menunggu') {
        summary.pending++;
      } else if (leave.status === 'Ditolak') {
        summary.rejected++;
      }
    }

    const approved = state.leaves.filter(leave => leave.status === 'Disetujui');
    const pending = state.leaves.filter(leave => leave.status === 'Menunggu');
    const rejected = state.leaves.filter(leave => leave.status === 'Ditolak');
    const summaries = [...byEmployee.entries()].sort(([a], [b]) => a.localeCompare(b));

    return {
      title: 'Rekap Cuti',
      sub: `Ringkasan pengajuan cuti seluruh karyawan tahun ${new Date().getFullYear()}.`,
      cols: ['Karyawan', 'Total Pengajuan', 'Disetujui', 'Menunggu', 'Ditolak', 'Hari Disetujui'],
      rows: summaries.map(([code, summary]) => [
        avatarCell(emp(code)), summary.total, summary.approved, summary.pending, summary.rejected,
        summary.approvedDays + ' hari'
      ]),
      stats: [
        { label: 'Total Pengajuan', value: state.leaves.length, sub: 'pengajuan' },
        { label: 'Disetujui', value: approved.length, sub: 'pengajuan' },
        { label: 'Menunggu', value: pending.length, sub: 'pengajuan' },
        { label: 'Hari Disetujui', value: approved.reduce((sum, leave) => sum + (Number(leave.days) || 0), 0), sub: 'hari' }
      ],
      extraPanels: panel('Rincian Pengajuan', 'Status dan periode cuti setiap karyawan.',
        table(
          ['No. Pengajuan', 'Karyawan', 'Jenis', 'Periode', 'Hari', 'Status'],
          state.leaves.map(leave => [
            esc(leave.no), avatarCell(emp(leave.emp)), esc(leave.type),
            fmtDate(leave.start) + ' – ' + fmtDate(leave.end), leave.days, badge(leave.status)
          ])
        )
      ),
      note: 'Hari disetujui menjumlahkan semua jenis cuti yang berstatus Disetujui.'
    };
  };

  // --- form Ajukan Cuti / Izin (markup dan validasi = HCM) ---
  const oldForm = openForm;
  openForm = function (kind, prefill) {
    if (kind === 'leave-type') {
      if (!window.hcmCan?.('leave-types')) return toast('Role akun ini tidak memiliki permission mengelola jenis cuti.');
      if (!window.__leaveLive) return toast('Data jenis cuti belum tersinkron dengan server.');

      const booleanSelect = (name, selected = '1') => `<select class="select" name="${name}"><option value="1" ${selected === '1' ? 'selected' : ''}>Ya</option><option value="0" ${selected === '0' ? 'selected' : ''}>Tidak</option></select>`;
      const body = `<div class="formgrid">
        ${fld('Nama Jenis Cuti', txt('name', '', 'text', 'maxlength="100" required'))}
        ${fld('Maksimal Hari', txt('max_days', '', 'number', 'min="1" max="365"'))}
        ${fld('Keterangan Durasi', txt('duration_note', '', 'text', 'maxlength="100"'))}
        ${fld('Berbayar', booleanSelect('paid'))}
        ${fld('Dokumen Wajib', txt('doc_requirement', '', 'text', 'maxlength="100"'))}
        ${fld('Memotong Saldo Cuti', booleanSelect('deducts_balance'))}
        ${fld('Hitung Hari Kalender', booleanSelect('calendar_days', '0'))}
        ${fld('Status', sel('status', ['Aktif', 'Nonaktif'], 'Aktif'))}
      </div>`;

      formModal('Tambah Jenis Cuti', body, 'Simpan', async d => {
        if (busy) return;
        if (!d.max_days && !d.duration_note.trim()) {
          return toast('Isi maksimal hari atau keterangan durasi.');
        }

        busy = true;
        try {
          await window.api('/api/leave-types', { method: 'POST', body: {
            name: d.name.trim(),
            max_days: d.max_days ? Number(d.max_days) : null,
            duration_note: d.duration_note.trim() || null,
            paid: d.paid === '1',
            doc_requirement: d.doc_requirement.trim() || null,
            deducts_balance: d.deducts_balance === '1',
            calendar_days: d.calendar_days === '1',
            status: d.status
          } });
          await loadLeave();
          done('Jenis cuti berhasil ditambahkan.');
        } catch (e) {
          toast(e.message || 'Jenis cuti gagal ditambahkan.');
        } finally {
          busy = false;
        }
      });
      return;
    }

    if (kind !== 'leave' || !window.__leaveLive) return oldForm.apply(this, arguments);
    prefill = prefill || {};
    const types = state.leaveTypes.filter(t => t.status === 'Aktif').map(t => t.name);
    const canRequestForOthers = window.hcmCan?.('leave-types') === true;
    const body = `<div class="formgrid">
      ${canRequestForOthers ? fld('Karyawan', `<select class="select" name="emp">${empOptions(prefill.emp || 'EMP-001')}</select>`) : ''}
      ${fld('Jenis Cuti', sel('type', types))}
      ${fld('Dokumen Pendukung (PDF/Gambar)', '<input class="input" type="file" name="document" accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp"><small id="leaveDocumentRequirement" class="muted"></small>', true)}
      ${fld('Informasi Saldo Cuti', '<div id="leaveBalanceInfo" class="muted">Memuat saldo cuti...</div>')}
      ${fld('Tanggal Mulai', txt('start', TODAY, 'date', 'required'))}
      ${fld('Tanggal Selesai', txt('end', TODAY, 'date', 'required'))}
      ${fld('Jumlah Hari', '<span class="muted">Dihitung otomatis (hari kerja, tanpa libur aktif)</span>')}
      ${fld('Status Awal', sel('status', ['Menunggu'], 'Menunggu'))}
      ${fld('Alasan', `<textarea class="textarea" name="reason" required></textarea>`, true)}
    </div>`;
    const showError = message => {
      const alert = $('#leaveSubmitError');
      if (!alert) return;
      alert.textContent = message;
      alert.hidden = false;
      alert.scrollIntoView({ block: 'nearest' });
    };
    const errorNotice = '<div id="leaveSubmitError" class="notice warning" role="alert" hidden></div>';
    formModal('Ajukan Cuti / Izin', body + errorNotice, 'Kirim Pengajuan', async d => {
      if (busy) return;
      $('#leaveSubmitError').hidden = true;
      if (d.end < d.start) return showError('Tanggal selesai harus setelah atau sama dengan tanggal mulai.');
      const t = state.leaveTypes.find(x => x.name === d.type) || {};
      const days = workDays(d.start, d.end);
      if (!days && !t.calendar) return showError('Tidak ada hari kerja pada rentang ini.');
      const employeeCode = canRequestForOthers ? d.emp : ownEmployeeCode;
      const b = state.balances.find(x => x.emp === employeeCode);
      if (t.deducts && b && days > b.quota - b.used - b.pending) return showError('Saldo cuti tahunan tidak mencukupi.');
      busy = true;
      try {
        const body = new FormData();
        if (canRequestForOthers) body.append('emp', d.emp);
        body.append('type', d.type);
        body.append('start_date', d.start);
        body.append('end_date', d.end);
        body.append('reason', d.reason);
        if (d.document && d.document.size > 0) body.append('document', d.document);
        const res = await window.api('/api/leaves', { method: 'POST', body });
        await loadLeave();
        done('Pengajuan cuti ' + ((res && res.number) || '') + ' terkirim.');
      } catch (e) {
        showError(e.message || 'Pengajuan gagal dikirim.');
      } finally { busy = false; }
    });

    const updateDocumentRequirement = () => {
      const type = state.leaveTypes.find(x => x.name === $('#appForm select[name="type"]').value);
      const requirement = String(type?.doc || '').trim();
      const required = requirement !== '' && !['-', 'tidak wajib', 'opsional', 'optional', 'tidak ada'].includes(requirement.toLowerCase());
      const input = $('#appForm input[name="document"]');
      input.required = required;
      $('#leaveDocumentRequirement').textContent = required
        ? `Wajib: ${requirement}. Format PDF/JPG/PNG/WEBP, maksimal 10 MB.`
        : 'Opsional. Format PDF/JPG/PNG/WEBP, maksimal 10 MB.';
    };
    const leaveTypeSelect = $('#appForm select[name="type"]');
    leaveTypeSelect.addEventListener('change', updateDocumentRequirement);
    updateDocumentRequirement();

    const updateLeaveBalance = () => {
      const emp = canRequestForOthers ? $('#appForm select[name="emp"]').value : ownEmployeeCode;
      const info = $('#leaveBalanceInfo');
      const b = state.balances.find(x => x.emp === emp);

      if (!b) {
        info.textContent = 'Data saldo cuti karyawan ini tidak tersedia.';
        return;
      }

      const quota = Number(b.quota) || 0;
      const used = Number(b.used) || 0;
      const pending = Number(b.pending) || 0;
      const remaining = b.remaining ?? Math.max(0, quota - used - pending);

      info.textContent =
        `Jatah: ${quota} hari | Terpakai: ${used} hari | Menunggu: ${pending} hari | Sisa: ${remaining} hari`;
    };

    const empSelect = $('#appForm select[name="emp"]');
    if (empSelect) {
      empSelect.addEventListener('change', updateLeaveBalance);
    }
    updateLeaveBalance();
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
