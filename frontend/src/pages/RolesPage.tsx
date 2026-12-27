import { useCallback, useEffect, useMemo, useState } from 'react';
import { Check, Plus, Save, Shield, ShieldCheck, Trash2, UsersRound, X } from 'lucide-react';
import { api } from '../api';
import type { SessionUser } from '../session';
import './roles-page.css';

type Permission = { key: string; name: string; group: string };
type AccessRole = { id: number; key: string; name: string; description: string | null; permissions: string[]; is_system: boolean; users_count: number };
type RoleResponse = { permissions: Permission[]; roles: AccessRole[] };

export default function RolesPage({ user }: { user: SessionUser }) {
  const [roles, setRoles] = useState<AccessRole[]>([]);
  const [catalog, setCatalog] = useState<Permission[]>([]);
  const [selectedKey, setSelectedKey] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>([]);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [newCode, setNewCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const canManage = user.role === 'admin' || user.permissions?.includes('settings-roles') === true;

  const load = useCallback(async (keepSelected = true, preferredKey?: string) => {
    setBusy(true); setError('');
    try {
      const data = await api<RoleResponse>('/api/access-roles');
      setRoles(data.roles || []); setCatalog(data.permissions || []);
      const key = preferredKey && data.roles.some(role => role.key === preferredKey) ? preferredKey : keepSelected && data.roles.some(role => role.key === selectedKey) ? selectedKey : data.roles[0]?.key || '';
      setSelectedKey(key);
      const role = data.roles.find(item => item.key === key);
      setName(role?.name || ''); setDescription(role?.description || ''); setSelectedPermissions(role?.permissions || []);
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Role gagal dimuat.'); }
    finally { setBusy(false); }
  }, [selectedKey]);
  useEffect(() => { void load(false); }, []);

  const selected = roles.find(role => role.key === selectedKey);
  const grouped = useMemo(() => catalog.reduce<Record<string, Permission[]>>((result, permission) => {
    (result[permission.group] ||= []).push(permission); return result;
  }, {}), [catalog]);

  function selectRole(role: AccessRole) {
    setCreating(false); setSelectedKey(role.key); setName(role.name); setDescription(role.description || '');
    setSelectedPermissions(role.permissions || []); setMessage(''); setError('');
  }
  function togglePermission(key: string) {
    setSelectedPermissions(current => current.includes(key) ? current.filter(item => item !== key) : [...current, key]);
  }
  async function saveRole() {
    if (!selected) return;
    setBusy(true); setError(''); setMessage('');
    try {
      await api(`/api/access-roles/${selected.id}`, { method: 'PUT', body: { name, description, permissions: selectedPermissions } });
      setMessage('Role dan permission berhasil disimpan.'); await load();
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Role gagal disimpan.'); }
    finally { setBusy(false); }
  }
  async function createRole(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(''); setMessage('');
    try {
      const created = await api<{ key: string }>('/api/access-roles', { method: 'POST', body: { name: newName.trim(), code: newCode.trim(), description: '', permissions: [] } });
      setNewName(''); setNewCode(''); setCreating(false); setMessage('Role baru berhasil dibuat.'); await load(false, created.key);
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Role gagal dibuat.'); }
    finally { setBusy(false); }
  }
  async function deleteRole() {
    if (!selected || selected.is_system || !window.confirm(`Hapus role “${selected.name}”?`)) return;
    setBusy(true); setError(''); setMessage('');
    try { await api(`/api/access-roles/${selected.id}`, { method: 'DELETE' }); setMessage('Role berhasil dihapus.'); await load(false); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Role gagal dihapus.'); }
    finally { setBusy(false); }
  }

  if (!canManage) return <main className="hcm-roles-page"><section className="hcm-roles-notice is-error"><Shield size={17} /><p>Akun ini tidak memiliki permission untuk mengelola role.</p></section></main>;

  return <main className="hcm-roles-page">
    <header className="hcm-roles-heading"><div><span>Pengaturan / Akses Sistem</span><h1>Roles &amp; Permissions</h1><p>Beri nama role sesuai kebutuhan dan atur akses berdasarkan permission.</p></div><button className="hcm-roles-primary" type="button" onClick={() => { setCreating(true); setNewName(''); setNewCode(''); setError(''); setMessage(''); }}><Plus size={17} />Tambah Role</button></header>
    {(error || message) && <div className={`hcm-roles-feedback${error ? ' is-error' : ''}`} role={error ? 'alert' : 'status'}>{error || message}<button type="button" aria-label="Tutup" onClick={() => { setError(''); setMessage(''); }}><X size={15} /></button></div>}
    <div className="hcm-roles-layout">
      <aside className="hcm-roles-list"><header><div><h2>Daftar Role</h2><p>{roles.length} role tersedia</p></div><UsersRound size={18} /></header>{roles.map(role => <button type="button" key={role.key} className={role.key === selectedKey ? 'is-selected' : ''} onClick={() => selectRole(role)}><span className="hcm-roles-avatar"><ShieldCheck size={16} /></span><span className="hcm-roles-list-copy"><strong>{role.name}</strong><small>{role.users_count} akun · {role.permissions.length} permission</small></span></button>)}</aside>
      <section className="hcm-roles-editor">
        {selected ? <>
          <header className="hcm-roles-editor-heading"><div><span>Konfigurasi Role</span><h2>{selected.name}</h2><p>Perubahan nama tidak mengubah akun yang memakai role ini maupun permission yang dipilih.</p></div>{selected.is_system && <span className="hcm-roles-system-badge">Role bawaan</span>}</header>
          <div className="hcm-roles-fields"><label><span>Nama role</span><input value={name} maxLength={100} onChange={event => setName(event.target.value)} /></label><label><span>Deskripsi</span><input value={description} maxLength={255} onChange={event => setDescription(event.target.value)} placeholder="Keterangan role (opsional)" /></label></div>
          <div className="hcm-roles-permission-heading"><div><h3>Permission</h3><p>{selectedPermissions.length} menu diizinkan</p></div><button type="button" onClick={() => setSelectedPermissions(selectedPermissions.length === catalog.length ? [] : catalog.map(item => item.key))}>{selectedPermissions.length === catalog.length ? 'Hapus semua centang' : 'Pilih semua'}</button></div>
          <div className="hcm-roles-groups">{Object.entries(grouped).map(([group, items]) => <section className="hcm-roles-module" key={group}><header><span><Shield size={16} />{group}</span><small>{items.filter(item => selectedPermissions.includes(item.key)).length}/{items.length}</small></header><div>{items.map(item => <label key={item.key} className="hcm-roles-permission"><input type="checkbox" checked={selectedPermissions.includes(item.key)} onChange={() => togglePermission(item.key)} /><span>{item.name}</span></label>)}</div></section>)}</div>
          <footer className="hcm-roles-editor-footer">{!selected.is_system && <button type="button" className="hcm-roles-delete" disabled={busy || selected.users_count > 0} title={selected.users_count ? 'Pindahkan akun dari role ini terlebih dahulu' : ''} onClick={() => void deleteRole()}><Trash2 size={15} />Hapus Role</button>}<button type="button" className="hcm-roles-save" disabled={busy || !name.trim()} onClick={() => void saveRole()}><Save size={15} />{busy ? 'Menyimpan…' : 'Simpan Perubahan'}</button></footer>
        </> : <div className="hcm-roles-empty">{busy ? 'Memuat role…' : 'Belum ada role. Tambahkan role untuk mulai mengatur permission.'}</div>}
      </section>
    </div>
    {creating && <div className="hcm-roles-modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget && !busy) setCreating(false); }}><form className="hcm-roles-modal" onSubmit={createRole} role="dialog" aria-modal="true" aria-labelledby="hcm-role-create-title"><header><div><span>ROLE BARU</span><h2 id="hcm-role-create-title">Tambah Role</h2><p>Isi nama tampilan dan code role yang stabil.</p></div><button type="button" aria-label="Tutup" disabled={busy} onClick={() => setCreating(false)}><X size={18} /></button></header><label><span>Nama Role</span><input autoFocus required maxLength={100} value={newName} onChange={event => setNewName(event.target.value)} placeholder="Contoh: Koordinator Lapangan" /></label><label><span>Code Role</span><input required maxLength={20} pattern="[A-Za-z][A-Za-z0-9_-]{1,19}" value={newCode} onChange={event => setNewCode(event.target.value)} placeholder="Contoh: koordinator" /><small>2–20 karakter. Awali dengan huruf; gunakan huruf, angka, garis bawah, atau tanda hubung.</small></label>{error && <p className="hcm-roles-modal-error" role="alert">{error}</p>}<footer><button type="button" disabled={busy} onClick={() => setCreating(false)}>Batal</button><button type="submit" disabled={busy}><Check size={15} />{busy ? 'Menyimpan…' : 'Simpan Role'}</button></footer></form></div>}
  </main>;
}
