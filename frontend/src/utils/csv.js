export function exportTableToCsv(filename = 'data-hcm') {
  const table = document.querySelector('#page .data-table, main .data-table');
  if (!table) return false;

  const rows = Array.from(table.querySelectorAll('tr')).map((tr) =>
    Array.from(tr.children)
      .map((cell) => '"' + cell.innerText.replace(/\s+/g, ' ').replace(/"/g, '""').trim() + '"')
      .join(',')
  );

  const blob = new Blob(['\uFEFF' + rows.join('\n')], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = String(filename).replace(/[^a-z0-9]+/gi, '-').toLowerCase() + '.csv';
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  return true;
}

export function exportAnnualAttendanceCsv(annualData, employee) {
  const months = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
  ];

  const rows = [
    ['Laporan Absensi Tahunan', annualData.year],
    ['Karyawan', employee.name],
    ['Kode', employee.code || ''],
    [],
    ['Bulan', 'Hari Kerja', 'Hadir', 'Persentase', 'Terlambat', 'Menit Terlambat'],
  ];

  employee.months.forEach((m, i) => {
    rows.push([months[i], m.expected, m.present, m.percentage + '%', m.late, m.late_minutes]);
  });

  rows.push([
    'TOTAL',
    employee.total_expected,
    employee.total_present,
    employee.percentage + '%',
    employee.late,
    employee.late_minutes,
  ]);

  const csv = '\uFEFF' + rows
    .map((row) => row.map((v) => '"' + String(v ?? '').replace(/"/g, '""') + '"').join(';'))
    .join('\r\n');

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `laporan-absensi-${String(employee.name).replace(/[^a-z0-9]+/gi, '-')}-${annualData.year}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
