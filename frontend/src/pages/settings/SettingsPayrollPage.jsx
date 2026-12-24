import ListPageLayout from '../../components/common/ListPageLayout';

const ROWS = [
  ['Dasar alokasi', '160 jam / bulan', 'Ilustrasi, perlu persetujuan Finance'],
  ['PPh 21 / BPJS / THR', 'Input nominal', 'Sesuai pengaturan payroll'],
  ['Pembayaran', 'Manual', 'Finance / Accounting'],
  ['Histori', 'Snapshot', 'Tidak dihitung ulang dari master'],
  ['Jurnal', 'MOCK ONLY', 'Accounting adalah pemilik GL'],
];

export default function SettingsPayrollPage() {
  return (
    <ListPageLayout
      group="SETTINGS & INTEGRATION"
      title="Konfigurasi Payroll"
      sub="Parameter rancangan dan batasan perhitungan."
      cols={['Parameter', 'Nilai', 'Keterangan']}
      rows={ROWS}
    />
  );
}
