import ListPageLayout from '../../components/common/ListPageLayout';
import { useHcm } from '../../context/HcmContext';

export default function SettingsAttendancePage() {
  const { state } = useHcm();

  return (
    <ListPageLayout
      group="SETTINGS & INTEGRATION"
      title="Aturan Absensi"
      sub="Batas keterlambatan, validasi lokasi, dan metode absensi."
      cols={['Parameter', 'Nilai', 'Keterangan']}
      rows={state.settingsAttendance.map((s) => [<b key="k">{s.k}</b>, s.v, s.note])}
    />
  );
}
