import ListPageLayout from '../../components/common/ListPageLayout';
import Badge from '../../components/common/Badge';
import { useHcm } from '../../context/HcmContext';
import { useToast } from '../../context/ToastContext';

export default function IntegrationStatusPage() {
  const { state, setState } = useHcm();
  const { showToast } = useToast();

  const handleSync = () => {
    setState((prev) => ({
      ...prev,
      integrationLog: [
        ...prev.integrationLog,
        {
          source: 'Project → HCM',
          event: 'Sinkron referensi proyek',
          ref: `MOCK-SYNC-${prev.integrationLog.length + 1}`,
        },
      ],
    }));
    showToast('Sinkronisasi lokal berhasil.');
  };

  const baseRows = [
    ['Project Management', 'Master proyek, lokasi, aktivitas', 'Referensi proyek', <Badge key="1" color="blue">MOCK</Badge>],
    ['HCM → Project', 'Penugasan dan man-hour approved', 'API rancangan', <Badge key="2" color="blue">MOCK</Badge>],
    ['HCM → Accounting', 'Payroll batch & labor allocation', 'API rancangan', <Badge key="3" color="blue">MOCK</Badge>],
    ['Accounting → HCM', 'Jurnal, pembayaran, hasil pajak', 'API rancangan', <Badge key="4" color="blue">MOCK</Badge>],
    ...state.integrationLog.map((l, idx) => [
      l.source,
      l.event,
      l.ref,
      <Badge key={`log-${idx}`} color="blue">MOCK</Badge>,
    ]),
  ];

  return (
    <ListPageLayout
      group="SETTINGS & INTEGRATION"
      title="Integrasi ERP"
      sub="Kontrak integrasi konseptual lintas modul ERP."
      actions={
        <button type="button" className="btn primary" onClick={handleSync}>
          Simulasi Sinkron Proyek
        </button>
      }
      cols={['Sumber', 'Data / Event', 'Referensi', 'Status']}
      rows={baseRows}
    />
  );
}
