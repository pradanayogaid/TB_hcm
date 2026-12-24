import { useEffect } from 'react';
import ListPageLayout from '../../components/common/ListPageLayout';
import { useHcm } from '../../context/HcmContext';
import { useToast } from '../../context/ToastContext';

export default function AuditLogPage() {
  const { state, syncAuditLogs } = useHcm();
  const { showToast } = useToast();

  useEffect(() => {
    syncAuditLogs().catch((err) => showToast(err.message));
  }, [syncAuditLogs, showToast]);

  return (
    <ListPageLayout
      group="SETTINGS & INTEGRATION"
      title="Audit Log"
      sub="200 perubahan data terakhir."
      cols={['Waktu', 'Pengguna', 'Aksi', 'Data', 'Perubahan']}
      rows={(state.auditLogs || []).map((l) => [
        new Date(l.created_at).toLocaleString('id-ID'),
        l.user?.name || '—',
        l.action,
        <div key="d"><b>{l.label}</b><br /><span className="muted">{l.subject_type}</span></div>,
        <div key="c">
          {Object.entries(l.changes || {}).map(([k, v]) => (
            <div key={k}>
              {k}: {v?.lama ?? '—'} → {v?.baru ?? '—'}
            </div>
          ))}
        </div>,
      ])}
    />
  );
}
