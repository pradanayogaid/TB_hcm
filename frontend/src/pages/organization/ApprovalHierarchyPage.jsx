import { useState } from 'react';
import ListPageLayout from '../../components/common/ListPageLayout';
import Badge from '../../components/common/Badge';
import { saveApprovalFlow } from '../../api/organization';
import { useHcm } from '../../context/HcmContext';
import { useModal } from '../../context/ModalContext';
import { useToast } from '../../context/ToastContext';

const APPROVER_OPTIONS = ['Atasan Langsung', 'Project Manager', 'User Departemen', 'HRD', 'Finance', 'Manajemen', 'Direktur'];

function ApprovalForm({ item, onDone }) {
  const { showToast } = useToast();
  const [l1, setL1] = useState(item.l1 === '—' ? '' : item.l1 || '');
  const [l2, setL2] = useState(item.l2 === '—' ? '' : item.l2 || '');
  const [l3, setL3] = useState(item.l3 === '—' ? '' : item.l3 || '');
  const [status, setStatus] = useState(item.status || 'Aktif');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveApprovalFlow(item._id, {
        level1: l1,
        level2: l2 || null,
        level3: l3 || null,
        status,
      });
      showToast('Alur persetujuan tersimpan.');
      onDone();
    } catch (err) {
      showToast(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="formgrid">
        <label className="field">
          Penyetuju 1
          <select className="select" required value={l1} onChange={(e) => setL1(e.target.value)}>
            <option value="">—</option>
            {APPROVER_OPTIONS.map((v) => <option key={v} value={v}>{v}</option>)}
          </select>
        </label>
        <label className="field">
          Penyetuju 2
          <select className="select" value={l2} onChange={(e) => setL2(e.target.value)}>
            <option value="">—</option>
            {APPROVER_OPTIONS.map((v) => <option key={v} value={v}>{v}</option>)}
          </select>
        </label>
        <label className="field">
          Penyetuju 3
          <select className="select" value={l3} onChange={(e) => setL3(e.target.value)}>
            <option value="">—</option>
            {APPROVER_OPTIONS.map((v) => <option key={v} value={v}>{v}</option>)}
          </select>
        </label>
        <label className="field">
          Status
          <select className="select" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="Aktif">Aktif</option>
            <option value="Nonaktif">Nonaktif</option>
          </select>
        </label>
      </div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 14 }}>
        <button type="submit" className="btn primary" disabled={saving}>Simpan</button>
      </div>
    </form>
  );
}

export default function ApprovalHierarchyPage() {
  const { state, canManage, syncOrganization } = useHcm();
  const { openModal, closeModal } = useModal();

  return (
    <ListPageLayout
      group="ORGANIZATION"
      title="Hierarki Persetujuan"
      sub="Alur persetujuan pengajuan lintas modul HCM."
      cols={['Jenis Pengajuan', 'Penyetuju 1', 'Penyetuju 2', 'Penyetuju 3', 'Status', 'Aksi']}
      rows={state.approvals.map((a) => [
        <b key="t">{a.type}</b>,
        a.l1,
        a.l2,
        a.l3,
        <Badge key="s">{a.status}</Badge>,
        canManage && a._id ? (
          <button
            key="a"
            type="button"
            className="link"
            onClick={() =>
              openModal({
                title: `Alur Persetujuan — ${a.type}`,
                body: (
                  <ApprovalForm
                    item={a}
                    onDone={async () => {
                      closeModal();
                      await syncOrganization();
                    }}
                  />
                ),
              })
            }
          >
            Ubah
          </button>
        ) : (
          '—'
        ),
      ])}
    />
  );
}
