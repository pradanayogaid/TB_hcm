import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, Eye, EyeOff, KeyRound, MoreVertical, Plus, Search, ShieldCheck, UserRound, UserRoundX, UsersRound, X } from 'lucide-react';
import { api } from '../api';
import type { SessionUser } from '../session';
import './accounts-page.css';

type Role = string;
interface Account { id: number; name: string; email: string; role: Role; role_name: string; is_active: boolean }
interface Unlinked { id: number; name: string; email: string }
interface AccountResponse { users: Account[]; unlinked: Unlinked[]; roles: { key: string; name: string }[] }

export default function AccountsPage({ user }: { user: SessionUser }) {
  const navigate = useNavigate();
  const [users, setUsers] = useState<Account[]>([]);
  const [unlinked, setUnlinked] = useState<Unlinked[]>([]);
  const [roles, setRoles] = useState<AccountResponse['roles']>([]);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('all');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [editing, setEditing] = useState<Account | null>(null);
  const [creating, setCreating] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [actionMenuId, setActionMenuId] = useState<number | null>(null);
  useEffect(() => {
    if (actionMenuId === null) return;
    const close = () => setActionMenuId(null);
    document.addEventListener('click', close);
    return () => document.removeEventListener('click', close);
  }, [actionMenuId]);
  const [form, setForm] = useState({ employee_id: '', name: '', email: '', role: '', password: '' });

  const load = useCallback(async () => {
    setBusy(true); setError('');
    try { const data = await api<AccountResponse>('/api/accounts'); setUsers(data.users || []); setUnlinked(data.unlinked || []); setRoles(data.roles || []); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Data akun gagal dimuat.'); }
    finally { setBusy(false); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  const filtered = useMemo(() => users.filter(account => {
    const term = query.trim().toLocaleLowerCase('id-ID');
    const matches = !term || `${account.name} ${account.email} ${account.role_name}`.toLocaleLowerCase('id-ID').includes(term);
    return matches && (status === 'all' || (status === 'active' ? account.is_active : !account.is_active));
  }), [users, query, status]);

  function openCreate() {
    setEditing(null); setCreating(true); setShowPassword(false); setNotice(''); setError(''); setActionMenuId(null);
    setForm({ employee_id: '', name: '', email: '', role: roles.find(role => role.key === 'karyawan')?.key || roles[0]?.key || '', password: '' });
  }
  function openEdit(account: Account) {
    setCreating(false); setEditing(account); setShowPassword(false); setNotice(''); setError(''); setActionMenuId(null);
    setForm({ employee_id: '', name: account.name, email: account.email, role: account.role, password: '' });
  }
  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(''); setNotice('');
    try {
      if (creating) {
        const body = form.employee_id
          ? { employee_id: Number(form.employee_id), role: form.role, password: form.password }
          : { name: form.name, email: form.email, role: form.role, password: form.password };
        await api('/api/accounts', { method: 'POST', body });
      } else if (editing) {
        await api(`/api/accounts/${editing.id}`, { method: 'PUT', body: { role: form.role, password: form.password || null } });
      }
      setCreating(false); setEditing(null); setNotice(creating ? 'Akun berhasil dibuat.' : 'Akun berhasil diperbarui.'); await load();
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Perubahan akun gagal disimpan.'); }
    finally { setBusy(false); }
  }
  async function toggleStatus(account: Account) {
    const action = account.is_active ? 'disable' : 'activate';
    if (account.is_active && !window.confirm(`Nonaktifkan akun ${account.name}?`)) return;
    setBusy(true); setError(''); setNotice('');
    try { await api(`/api/accounts/${account.id}/${action}`, { method: 'POST' }); setNotice(account.is_active ? 'Akun dinonaktifkan.' : 'Akun diaktifkan.'); await load(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Status akun gagal diperbarui.'); }
    finally { setBusy(false); }
  }
  const closeModal = () => { if (!busy) { setCreating(false); setEditing(null); setError(''); } };

  if (user.role !== 'admin' && !user.permissions?.includes('accounts')) return <main className="hcm-accounts-page"><section className="hcm-accounts-card"><h1>Akses ditolak</h1><p>Akun ini tidak memiliki permission Manajemen User.</p></section></main>;

  return <main className="hcm-accounts-page">
    <header className="hcm-accounts-heading"><div><h1>Manajemen User</h1><p>Kelola akun pengguna internal, role akses, status akun, dan kredensial login.</p></div><button type="button" className="hcm-accounts-primary" onClick={openCreate}><Plus size={17} />Tambah User</button></header>
    {(error || notice) && <div className={error ? 'hcm-accounts-alert is-error' : 'hcm-accounts-alert'} role={error ? 'alert' : 'status'}>{error || notice}<button type="button" aria-label="Tutup pemberitahuan" onClick={() => { setError(''); setNotice(''); }}><X size={15} /></button></div>}
    <section className="hcm-accounts-card"><div className="hcm-accounts-toolbar"><div><h2>Daftar User</h2><p>{filtered.length} dari {users.length} pengguna</p></div><label className="hcm-accounts-search"><Search size={16} /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Cari pengguna, email, atau role..." aria-label="Cari akun" /></label><select value={status} onChange={event => setStatus(event.target.value)} aria-label="Filter status akun"><option value="all">Semua status</option><option value="active">Aktif</option><option value="inactive">Tidak aktif</option></select></div>
      <div className="hcm-accounts-table-wrap"><table className="hcm-accounts-table"><thead><tr><th>Nama Pengguna &amp; Email</th><th>Role Pengguna</th><th>Karyawan</th><th>Status Akun</th><th>Aksi</th></tr></thead><tbody>{filtered.map(account => { const linked = unlinked.find(employee => employee.email === account.email); return <tr key={account.id}><td><div className="hcm-accounts-user"><span><UserRound size={16} /></span><div><strong>{account.name}</strong><small>{account.email}</small></div></div></td><td><span className={`hcm-accounts-role role-${account.role}`}><ShieldCheck size={12} />{account.role_name}</span></td><td>{linked ? <div className="hcm-accounts-linked"><strong>{linked.name}</strong><small>Terhubung ke karyawan</small></div> : <span className="hcm-accounts-unlinked">Akun mandiri / belum terhubung</span>}</td><td><span className={`hcm-accounts-status ${account.is_active ? 'is-active' : 'is-inactive'}`}><i />{account.is_active ? 'Aktif' : 'Tidak Aktif'}</span></td><td><div className="hcm-accounts-actions" onClick={event => event.stopPropagation()}><button type="button" className="hcm-accounts-more" aria-label={`Aksi ${account.name}`} aria-expanded={actionMenuId === account.id} disabled={busy} onClick={() => setActionMenuId(current => current === account.id ? null : account.id)}><MoreVertical size={17} /></button>{actionMenuId === account.id && <div className="hcm-accounts-action-menu"><button type="button" disabled={account.id === user.id} onClick={() => openEdit(account)}><KeyRound size={14} />Edit Informasi</button><button type="button" disabled={account.id === user.id} className={account.is_active ? 'is-danger' : 'is-activate'} onClick={() => { setActionMenuId(null); void toggleStatus(account); }}>{account.is_active ? 'Nonaktifkan' : 'Aktifkan'}</button></div>}</div></td></tr>; })}{!filtered.length && <tr><td colSpan={5} className="hcm-accounts-empty">{busy ? 'Memuat akun…' : query ? 'Akun tidak ditemukan.' : 'Belum ada user terdaftar.'}</td></tr>}</tbody></table></div>
    </section>

    {(creating || editing) && <div className="hcm-accounts-modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) closeModal(); }}><form className="hcm-accounts-modal" onSubmit={save} role="dialog" aria-modal="true" aria-labelledby="hcm-account-modal-title"><header><div><span>{creating ? 'AKUN BARU' : 'PENGATURAN AKSES'}</span><h2 id="hcm-account-modal-title">{creating ? 'Tambah User' : `Atur akun ${editing?.name}`}</h2></div><button type="button" aria-label="Tutup" onClick={closeModal}><X size={19} /></button></header>
      {creating && <label className="hcm-account-field"><span>Hubungkan ke karyawan <small>(opsional)</small></span><select value={form.employee_id} onChange={event => { const employee = unlinked.find(item => String(item.id) === event.target.value); setForm(current => ({ ...current, employee_id: event.target.value, name: employee?.name || '', email: employee?.email || '' })); }}><option value="">Akun mandiri</option>{unlinked.map(employee => <option key={employee.id} value={employee.id}>{employee.name} · {employee.email}</option>)}</select></label>}
      {creating && !form.employee_id && <><label className="hcm-account-field"><span>Nama pengguna</span><input required maxLength={255} value={form.name} onChange={event => setForm(current => ({ ...current, name: event.target.value }))} /></label><label className="hcm-account-field"><span>Email</span><input required type="email" maxLength={255} value={form.email} onChange={event => setForm(current => ({ ...current, email: event.target.value }))} /></label></>}
      {editing && <div className="hcm-account-identity"><UserRound size={17} /><div><strong>{editing.name}</strong><span>{editing.email}</span></div></div>}
      <label className="hcm-account-field"><span>Role akses</span><select required value={form.role} onChange={event => setForm(current => ({ ...current, role: event.target.value }))}>{roles.map(role => <option key={role.key} value={role.key}>{role.name}</option>)}</select></label>
      {creating && roles.length === 0 && <p className="hcm-account-role-empty">Belum ada role. <button type="button" onClick={() => { closeModal(); navigate('/settings-roles'); }}>Buat role terlebih dahulu</button>.</p>}
      <label className="hcm-account-field"><span>{creating ? 'Password' : 'Password baru'}{!creating && <small> (kosongkan jika tidak diubah)</small>}</span><div className="hcm-account-password"><input type={showPassword ? 'text' : 'password'} required={creating} minLength={8} autoComplete="new-password" value={form.password} onChange={event => setForm(current => ({ ...current, password: event.target.value }))} placeholder={creating ? 'Minimal 8 karakter' : 'Minimal 8 karakter'} /><button type="button" aria-label={showPassword ? 'Sembunyikan password' : 'Lihat password'} onClick={() => setShowPassword(value => !value)}>{showPassword ? <EyeOff size={16} /> : <Eye size={16} />}</button></div></label>
      {error && <p className="hcm-accounts-modal-error" role="alert">{error}</p>}<footer><button type="button" className="hcm-accounts-cancel" disabled={busy} onClick={closeModal}>Batal</button><button type="submit" className="hcm-accounts-primary" disabled={busy || (creating && roles.length === 0)}><Check size={16} />{busy ? 'Menyimpan…' : creating ? 'Buat akun' : 'Simpan perubahan'}</button></footer>
    </form></div>}
  </main>;
}
