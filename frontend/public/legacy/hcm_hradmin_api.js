/*
 * HR Administration announcements adapter.
 * Data pengumuman dibaca dan disimpan melalui API backend.
 */
(function () {
  const endpoint = '/api/announcements';
  let loading = false;

  async function refreshAnnouncements() {
    if (loading) return;
    loading = true;
    try {
      const data = await window.api('/api/hr-admin');
      if (!data || !Array.isArray(data.announcements)) {
        throw new Error('Respons pengumuman dari server tidak valid.');
      }

      state.announcements = data.announcements.map(item => ({
        ...item,
        id: String(item.id),
        date: item.date || ''
      }));
    } finally {
      loading = false;
    }
  }

  function announcementForm(item = null) {
    const editing = !!item;

    formModal(
      editing ? 'Edit Pengumuman' : 'Buat Pengumuman',
      `<div class="formgrid">
        ${fld('Judul', txt('title', item?.title || '', 'text', 'required maxlength="150"'), true)}
        ${fld('Kategori', sel('category',
          ['Kebijakan', 'Payroll', 'Kesehatan', 'Operasional', 'Umum'],
          item?.category || 'Umum'))}
        ${fld('Status', sel('status', ['Draft', 'Publikasi'], item?.status || 'Draft'))}
        ${fld('Isi Pengumuman',
          `<textarea class="textarea" name="content" maxlength="5000" required>${esc(item?.content || '')}</textarea>`,
          true)}
      </div>`,
      editing ? 'Simpan Perubahan' : 'Simpan',
      async data => {
        try {
          await window.api(
            endpoint + (editing ? '/' + encodeURIComponent(item.id) : ''),
            { method: editing ? 'PUT' : 'POST', body: data }
          );

          await refreshAnnouncements();
          closeModal();
          render();
          toast(editing
            ? 'Pengumuman berhasil diperbarui.'
            : 'Pengumuman berhasil disimpan.');
        } catch (error) {
          toast(error?.message || 'Gagal menyimpan pengumuman.');
        }
      }
    );
  }

  const previousOpenForm = window.openForm;
  window.openForm = function (kind, prefill) {
    if (kind === 'announcement') return announcementForm();
    return previousOpenForm.apply(this, arguments);
  };

  const previousOpenDetail = window.openDetail;
  window.openDetail = function (type, id) {
    if (type !== 'announcement') {
      return previousOpenDetail.apply(this, arguments);
    }

    const item = state.announcements.find(
      row => String(row.id) === String(id)
    );
    if (!item) return toast('Pengumuman tidak ditemukan.');

    const content = `<div class="formgrid">
      ${fld('Nomor', `<div>${esc(item.number || item.id)}</div>`)}
      ${fld('Kategori', `<div>${esc(item.category)}</div>`)}
      ${fld('Tanggal', `<div>${esc(item.date || '—')}</div>`)}
      ${fld('Penulis', `<div>${esc(item.author || '—')}</div>`)}
      ${fld('Status', `<div>${esc(item.status)}</div>`)}
      ${fld('Isi Pengumuman',
        `<div style="white-space:pre-wrap">${esc(item.content || '')}</div>`, true)}
    </div>`;

    const canEdit = ['announcements', 'company-policies', 'warning-letters', 'discipline-history'].some(permission => window.hcmCan?.(permission));
    modal('Detail Pengumuman', content,
      canEdit ? '<button class="btn primary" id="editHrAnnouncement">Edit Pengumuman</button>' : '');

    const button = document.getElementById('editHrAnnouncement');
    if (button) button.onclick = () => announcementForm(item);
  };

  const previousInit = window.init;
  if (typeof previousInit === 'function') {
    window.init = async function () {
      try {
        await refreshAnnouncements();
      } catch (error) {
        console.warn('Pengumuman HR belum tersambung:', error);
        toast(error?.message || 'Gagal memuat pengumuman dari server.');
      }
      return previousInit.apply(this, arguments);
    };
  }
})();
