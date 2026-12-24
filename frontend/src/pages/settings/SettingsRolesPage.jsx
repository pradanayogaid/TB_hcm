import ListPageLayout from '../../components/common/ListPageLayout';

const ROWS = [
  ['HR Manager / Staff', 'Master SDM dan workflow HR'],
  ['Project Manager', 'Penugasan dan timesheet proyek sendiri; tanpa gaji pribadi'],
  ['Finance & Tax', 'Payroll, jurnal, pembayaran dan pajak'],
  ['QHSE', 'Kompetensi dan sertifikasi'],
  ['Employee', 'Data pribadi melalui ESS'],
  ['Applicant', 'Lamaran sendiri'],
  ['Administrator', 'Konfigurasi teknis; akses gaji terpisah'],
];

export default function SettingsRolesPage() {
  return (
    <ListPageLayout
      group="SETTINGS & INTEGRATION"
      title="Hak Akses (Konsep)"
      sub="Matriks hak akses per peran di sistem HCM."
      cols={['Peran', 'Akses yang direncanakan']}
      rows={ROWS}
    />
  );
}
