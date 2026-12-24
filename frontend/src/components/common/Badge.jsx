function resolveTone(value, force) {
  if (force) return force;
  const s = String(value || '');
  if (/Disetujui|Dibayar|Diterima|Selesai|Publikasi|Lunas|Permanen|Dibuka|Aktif|Tetap|Hadir|Lulus|Terverifikasi|^Ya$|Berbayar|Valid|Aman/i.test(s)) {
    return 'green';
  }
  if (/Menunggu|Draft|Pending|Terlambat|Proses|Review|Akan Berakhir|Dinas Luar|Kontrak|Magang|Screening|Interview|Test|Offering|Terbatas|Perlu Perbarui|Menipis|Direview/i.test(s)) {
    return 'orange';
  }
  if (/Ditolak|Resign|Alpa|Tidak Hadir|Ditutup|Tidak Berbayar|Kedaluwarsa/i.test(s)) {
    return 'red';
  }
  if (/Cuti|Lembur/i.test(s)) {
    return 'purple';
  }
  if (/Sakit|Izin/i.test(s)) {
    return 'gray';
  }
  return '';
}

export default function Badge({ children, color, force }) {
  const cls = resolveTone(children, color || force);
  return <span className={`badge ${cls}`.trim()}>{children}</span>;
}
