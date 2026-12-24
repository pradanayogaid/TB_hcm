import ListPageLayout from '../../components/common/ListPageLayout';
import { useHcm } from '../../context/HcmContext';

export default function SettingsLeavePage() {
  const { state } = useHcm();

  return (
    <ListPageLayout
      group="SETTINGS & INTEGRATION"
      title="Kebijakan Cuti"
      sub="Kuota, carry over, dan aturan pengajuan cuti."
      cols={['Parameter', 'Nilai', 'Keterangan']}
      rows={state.settingsLeave.map((s) => [<b key="k">{s.k}</b>, s.v, s.note])}
    />
  );
}
