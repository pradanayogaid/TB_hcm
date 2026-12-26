/*
 * hcm_recruitment_api.js - lapisan tipis ke API rekrutmen (lowongan + pelamar).
 * Dimuat SESUDAH hcm.js dan hcm_api.js, SEBELUM installReactPages/init.
 * Flow, form, dan validasi HCM tetap; data rekrutmen diambil dari / disimpan ke backend.
 * Jika server gagal dimuat, mode demo lokal HCM tetap berjalan (window.__recruitmentLive = false).
 */
(function () {
  if (window.__hcmRecruitmentApi) return;
  window.__hcmRecruitmentApi = true;
  window.__recruitmentLive = false;

  window.hcmRecruitmentSnapshot = () => ({
    vacancies: state.vacancies || [],
    applicants: state.applicants || [],
    recruitHistory: state.recruitHistory || [],
    employees: state.employees || [],
  });

  let busy = false;

  async function loadRecruitment() {
    const [vacancies, applicants] = await Promise.all([
      window.api('/api/recruitment-vacancies'),
      window.api('/api/recruitment-applicants'),
    ]);
    const miss = [];
    if (!Array.isArray(vacancies)) miss.push('recruitment-vacancies');
    if (!Array.isArray(applicants)) miss.push('recruitment-applicants');
    if (miss.length) throw new Error('kunci tidak ada dari server: ' + miss.join(', '));

    state.vacancies = vacancies.map(v => ({
      code: v.code,
      title: v.title,
      dept: v.dept,
      type: v.type,
      location: v.location,
      opened: v.opened,
      closing: v.closing,
      applicants: Number(v.applicants) || 0,
      status: v.status,
      summary: v.summary || '',
      pk: v.id,
    }));
    state.applicants = applicants.map(a => ({
      id: a.code,
      name: a.name,
      vacancy: a.vacancy,
      email: a.email,
      phone: a.phone || '',
      applied: a.applied,
      stage: a.stage,
      score: Number(a.score) || 0,
      status: a.status,
      vacancy_title: a.vacancy_title || '',
      source: a.source || '',
      pk: a.id,
    }));
    window.__recruitmentLive = true;
    return { vacancies: state.vacancies, applicants: state.applicants };
  }
  window.hcmReloadRecruitment = async function () { await loadRecruitment(); render(); };

  // --- muat data setelah init HCM ---
  const oldInit = window.init;
  window.init = async function () {
    const r = await oldInit.apply(this, arguments);
    try {
      await loadRecruitment();
      render();
      console.log('[hcm_recruitment_api] rekrutmen dimuat: ' + state.vacancies.length + ' lowongan, ' + state.applicants.length + ' pelamar');
    } catch (e) {
      window.__recruitmentLive = false;
      console.warn('[hcm_recruitment_api]', e);
      toast('Data rekrutmen dari server gagal dimuat; memakai data demo lokal.');
    }
    return r;
  };

  // --- form Tambah / Edit Lowongan ---
  const oldForm = window.openForm;
  window.openForm = function (kind, prefill) {
    if (kind === 'vacancy') {
      if (!window.__recruitmentLive) return toast('Data lowongan belum tersinkron dengan server.');
      prefill = prefill || {};
      const editing = !!prefill.code;
      const v = state.vacancies.find(x => String(x.code) === String(prefill.code)) || {};
      const body = `<div class="formgrid">
        ${fld('Kode Lowongan', txt('code', prefill.code || v.code || '', 'text', editing ? '' : 'required maxlength="50"'))}
        ${fld('Judul Posisi', txt('title', prefill.title || v.title || '', 'text', 'required maxlength="255"'))}
        ${fld('Departemen', txt('dept', prefill.dept || v.dept || '', 'text', 'required maxlength="255"'))}
        ${fld('Tipe Kerja', sel('type', ['Full-time', 'Kontrak', 'Magang'], prefill.type || v.type || 'Full-time'))}
        ${fld('Lokasi', txt('location', prefill.location || v.location || '', 'text', 'required maxlength="255"'))}
        ${fld('Tanggal Ditutup', txt('closing', prefill.closing || v.closing || '', 'date', 'required'))}
        ${fld('Status', sel('status', ['Dibuka', 'Ditutup'], prefill.status || v.status || 'Dibuka'))}
        ${fld('Ringkasan (summary)', `<textarea class="textarea" name="summary" maxlength="500">${esc(prefill.summary || v.summary || '')}</textarea>`, true)}
      </div>`;
      return formModal(
        editing ? 'Edit Lowongan' : 'Tambah Lowongan',
        body,
        editing ? 'Simpan Perubahan' : 'Simpan',
        async d => {
          if (busy) return;
          if (!d.code.trim() || !d.title.trim() || !d.dept.trim() || !d.location.trim() || !d.closing) {
            return toast('Kode, judul, departemen, lokasi, dan tanggal ditutup wajib diisi.');
          }
          busy = true;
          try {
            const payload = {
              title: d.title.trim(),
              dept: d.dept.trim(),
              type: d.type,
              location: d.location.trim(),
              closing: d.closing,
              status: d.status,
              summary: d.summary.trim() || null,
            };
            if (!editing) payload.code = d.code.trim() || null;
            const path = editing ? '/api/recruitment-vacancies/' + encodeURIComponent(prefill.code) : '/api/recruitment-vacancies';
            await window.api(path, { method: editing ? 'PUT' : 'POST', body: payload });
            await loadRecruitment();
            closeModal();
            render();
            toast(editing ? 'Lowongan berhasil diperbarui.' : 'Lowongan berhasil ditambahkan.');
          } catch (e) {
            toast(e.message || 'Lowongan gagal disimpan.');
          } finally { busy = false; }
        }
      );
      return;
    }

    if (kind === 'applicant') {
      if (!window.__recruitmentLive) return toast('Data pelamar belum tersinkron dengan server.');
      prefill = prefill || {};
      const vacancies = state.vacancies.filter(v => v.status === 'Dibuka');
      if (!vacancies.length) return toast('Tidak ada lowongan yang sedang dibuka.');
      const body = `<div class="formgrid">
        ${fld('Nama Lengkap', txt('name', prefill.name || '', 'text', 'required maxlength="255"'))}
        ${fld('Email', txt('email', prefill.email || '', 'email', 'required maxlength="255"'))}
        ${fld('Telepon', txt('phone', prefill.phone || '', 'text', 'maxlength="50"'))}
        ${fld('Lowongan', sel('vacancy', vacancies.map(v => v.code), prefill.vacancy || vacancies[0].code, `title="Pilih lowongan"`))}
        ${fld('Sumber', sel('source', ['Portal Karier', 'LinkedIn', 'Referensi Internal', 'Job Fair', 'Lainnya'], prefill.source || 'Portal Karier'))}
        ${fld('Skor (0-100)', txt('score', prefill.score !== undefined ? prefill.score : 70, 'number', 'min="0" max="100"'))}
      </div>`;
      return formModal('Tambah Pelamar', body, 'Simpan', async d => {
        if (busy) return;
        if (!d.name.trim() || !d.email.trim() || !d.vacancy) return toast('Nama, email, dan lowongan wajib diisi.');
        const score = Number(d.score);
        if (!Number.isFinite(score) || score < 0 || score > 100) return toast('Skor harus antara 0 dan 100.');
        busy = true;
        try {
          await window.api('/api/recruitment-applicants', {
            method: 'POST',
            body: {
              name: d.name.trim(),
              vacancy: d.vacancy,
              email: d.email.trim(),
              phone: d.phone.trim() || null,
              source: d.source || null,
              score: score,
            },
          });
          await loadRecruitment();
          closeModal();
          render();
          toast('Pelamar berhasil ditambahkan.');
        } catch (e) {
          toast(e.message || 'Pelamar gagal ditambahkan.');
        } finally { busy = false; }
      });
      return;
    }

    return oldForm.apply(this, arguments);
  };

  // --- ubah tahap seleksi pelamar (tombol approve:applicant:ID dan reject:applicant:ID memanggil decide) ---
  const oldDecide = window.decide;
  window.decide = async function (kind, id, status) {
    if (kind !== 'applicant' || !window.__recruitmentLive) return oldDecide.apply(this, arguments);
    const a = state.applicants.find(x => String(x.id) === String(id));
    if (!a || !a.pk) return toast('Data pelamar belum tersinkron. Muat ulang halaman.');
    if (a.status !== 'Proses') return toast('Pelamar sudah diproses.');
    if (!['Screening', 'Interview', 'Offering', 'Diterima', 'Ditolak'].includes(status)) return oldDecide.apply(this, arguments);
    if (busy) return;
    busy = true;
    try {
      await window.api('/api/recruitment-applicants/' + a.pk + '/stage', {
        method: 'PUT',
        body: { stage: status },
      });
      await loadRecruitment();
      closeModal();
      render();
      toast('Tahap seleksi pelamar diubah menjadi ' + status + '.');
    } catch (e) {
      toast(e.message || 'Perubahan tahap gagal diproses.');
    } finally { busy = false; };
  };
})();
