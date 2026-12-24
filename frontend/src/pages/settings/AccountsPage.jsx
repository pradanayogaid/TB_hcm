import { useEffect, useState } from 'react';
import ListPageLayout from '../../components/common/ListPageLayout';
import Badge from '../../components/common/Badge';
import { activateAccount, createAccount, disableAccount, updateAccount } from '../../api/accounts';
import { useHcm } from '../../context/HcmContext';
import { useModal } from '../../context/ModalContext';
import { useToast } from '../../context/ToastContext';

const ROLES = ['karyawan', 'hrd', 'finance', 'manajemen', 'admin'];

function AccountEditForm({ row, isNew, onDone }) {
  const { showToast } = useToast();
  const [role, setRole] = useState(row.role || 'karyawan');
  const [password, setPassword] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { role, password: password || null, ...(isNew ? { employee_id: row.id } : {}) };
      if (isNew) await createAccount(payload);
      else await updateAccount(row.id, payload);
      showToast('Akun tersimpan.');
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
        <label className="field">Email login<input className="input" value={row.email} disabled /></label>
        <label className="field">
          Role
          <select className="select" value={role} onChange={(e) => setRole(e.target.value)}>
            {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
        </label>
        <label className="field full">
          {isNew ? 'Password awal (min. 8)' : 'Password baru (kosongkan jika tetap)'}
          <input
            className="input"
            type="password"
            minLength={8}
            required={isNew}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
      </div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 14 }}>
        <button type="submit" className="btn primary" disabled={saving}>Simpan</button>
      </div>
    </form>
  );
}

function NewUserForm({ onDone }) {
  const { showToast } = useToast();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('karyawan');
  const [password, setPassword] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await createAccount({ name, email, role, password });
      showToast(`User ${name} berhasil dibuat.`);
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
        <label className="field">Nama<input className="input" required value={name} onChange={(e) => setName(e.target.value)} /></label>
        <label className="field">Email login<input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <label className="field">
          Role
          <select className="select" value={role} onChange={(e) => setRole(e.target.value)}>
            {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
        </label>
        <label className="field full">Password (min. 8)<input className="input" type="password" minLength={8} required autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} /></label>
      </div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 14 }}>
        <button type="submit" className="btn primary" disabled={saving}>Simpan</button>
      </div>
    </form>
  );
}

export default function AccountsPage() {
  const { state, syncAccounts, syncEmployees } = useHcm();
  const { openModal, closeModal } = useModal();
  const { showToast } = useToast();

  useEffect(() => {
    syncAccounts().catch((err) => showToast(err.message));
  }, [syncAccounts, showToast]);

  const a = state.accounts || { users: [], unlinked: [] };

  const reload = async () => {
    closeModal();
    await Promise.all([syncAccounts(), syncEmployees()]);
  };

  const handleToggleActive = async (u) => {
    const actionLabel = u.is_active ? 'Nonaktifkan' : 'Aktifkan';
    if (!window.confirm(`${actionLabel} akun ${u.name}?`)) return;
    try {
      if (u.is_active) await disableAccount(u.id);
      else await activateAccount(u.id);
      await syncAccounts();
      showToast(u.is_active ? 'Akun dinonaktifkan.' : 'Akun diaktifkan kembali.');
    } catch (err) {
      showToast(err.message);
    }
  };

  const rows = [
    ...(a.users || []).map((u) => [
      <b key="n">{u.name}</b>,
      u.email,
      <Badge key="r" color="gray">{u.role}</Badge>,
      <Badge key="s" color={u.is_active ? 'green' : 'orange'}>{u.is_active ? 'Aktif' : 'Nonaktif'}</Badge>,
      <span key="a">
        <button
          type="button"
          className="link"
          onClick={() =>
            openModal({
              title: `Ubah Akun — ${u.name}`,
              body: <AccountEditForm row={u} isNew={false} onDone={reload} />,
            })
          }
        >
          Ubah
        </button>
        {' · '}
        <button type="button" className="link" onClick={() => handleToggleActive(u)}>
          {u.is_active ? 'Nonaktifkan' : 'Aktifkan'}
        </button>
      </span>,
    ]),
    ...(a.unlinked || []).map((e) => [
      <b key="n">{e.name}</b>,
      e.email,
      <Badge key="r" color="orange">Belum punya akun</Badge>,
      '—',
      <button
        key="a"
        type="button"
        className="link"
        onClick={() =>
          openModal({
            title: `Buat Akun — ${e.name}`,
            body: <AccountEditForm row={e} isNew onDone={reload} />,
          })
        }
      >
        Buat akun
      </button>,
    ]),
  ];

  return (
    <ListPageLayout
      group="SETTINGS & INTEGRATION"
      title="Manajemen User"
      sub="Akun login dan role pengguna."
      actions={
        <button
          type="button"
          className="btn primary"
          onClick={() =>
            openModal({
              title: 'Tambah User',
              body: <NewUserForm onDone={reload} />,
            })
          }
        >
          Tambah User
        </button>
      }
      cols={['Nama', 'Email', 'Role', 'Status', 'Aksi']}
      rows={rows}
    />
  );
}
