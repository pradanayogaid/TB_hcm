import ListPageLayout from '../../components/common/ListPageLayout';
import Badge from '../../components/common/Badge';
import { useHcm } from '../../context/HcmContext';
import { fmtDate } from '../../utils/dates';

export default function SettingsCalendarPage() {
  const { state } = useHcm();

  return (
    <ListPageLayout
      group="SETTINGS & INTEGRATION"
      title="Kalender Kerja"
      sub="Hari libur nasional, cuti bersama, dan hari khusus."
      stats={[
        { label: 'Libur Nasional', value: state.holidays.filter((h) => h.type === 'Libur Nasional').length, sub: 'hari' },
        { label: 'Cuti Bersama', value: state.holidays.filter((h) => h.type === 'Cuti Bersama').length, sub: 'hari' },
      ]}
      cols={['Tanggal', 'Nama', 'Jenis', 'Status']}
      rows={state.holidays.map((h) => [
        fmtDate(h.date),
        <b key="n">{h.name}</b>,
        <Badge key="t" color="gray">{h.type}</Badge>,
        <Badge key="s">{h.status}</Badge>,
      ])}
    />
  );
}
