import ListPageLayout from '../../components/common/ListPageLayout';
import { useHcm } from '../../context/HcmContext';

export default function SettingsHrPage() {
  const { state } = useHcm();

  return (
    <ListPageLayout
      group="SETTINGS & INTEGRATION"
      title="Konfigurasi HR"
      sub="Pengaturan dasar perusahaan, jam kerja, dan mata uang."
      cols={['Parameter', 'Nilai', 'Keterangan']}
      rows={state.settingsHr.map((s) => [<b key="k">{s.k}</b>, s.v, s.note])}
    />
  );
}
