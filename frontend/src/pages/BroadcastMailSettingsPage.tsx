import { useEffect, useState } from 'react';
import { api } from '../api';
import { CheckCircle2, ExternalLink, Eye, EyeOff, KeyRound, Mail, Save, Send, ShieldCheck } from 'lucide-react';
import './broadcast-mail-settings.css';

type MailSettings = { sender_email: string | null; app_password_set: boolean; smtp_host: string; smtp_port: number };

export default function BroadcastMailSettingsPage() {
  const [settings, setSettings] = useState<MailSettings | null>(null);
  const [senderEmail, setSenderEmail] = useState('');
  const [appPassword, setAppPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const hasUnsavedChanges = Boolean(settings && (senderEmail.trim() !== (settings.sender_email || '') || appPassword.length > 0));

  async function load() {
    setError('');
    try {
      const data = await api<MailSettings>('/api/broadcast-mail-settings');
      setSettings(data);
      setSenderEmail(data.sender_email || '');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Pengaturan email gagal dimuat.');
    }
  }

  useEffect(() => { void load(); }, []);

  async function save() {
    setBusy(true); setError(''); setNotice('');
    try {
      const data = await api<MailSettings & { message: string }>('/api/broadcast-mail-settings', {
        method: 'PUT', body: { sender_email: senderEmail.trim(), app_password: appPassword || undefined },
      });
      setSettings(data);
      setSenderEmail(data.sender_email || '');
      setAppPassword('');
      setNotice(data.message);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Pengaturan email gagal disimpan.');
    } finally { setBusy(false); }
  }

  async function testConnection() {
    setBusy(true); setError(''); setNotice('');
    try {
      const data = await api<{ message: string }>('/api/broadcast-mail-settings/test', { method: 'POST' });
      setNotice(data.message);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Koneksi Gmail gagal diuji.');
    } finally { setBusy(false); }
  }

  return <main className="hcm-mail-settings">
    <header className="hcm-mail-heading"><div><span>PENGATURAN SISTEM</span><h1>Email Broadcast</h1><p>Atur akun pengirim yang digunakan untuk email pengumuman karyawan.</p></div></header>
    {notice && <div className="hcm-mail-notice"><CheckCircle2 size={17} />{notice}</div>}
    {error && <div className="hcm-mail-error" role="alert">{error}</div>}
    <section className="hcm-mail-card">
      <div className="hcm-mail-card-heading"><span className="hcm-mail-icon"><Mail size={20} /></span><div><h2>Akun Gmail pengirim</h2><p>Pengumuman yang dipublikasikan akan dikirim melalui akun ini.</p></div></div>
      <label className="hcm-mail-field"><span>Alamat Gmail</span><input type="email" value={senderEmail} onChange={event => setSenderEmail(event.target.value)} placeholder="nama@gmail.com" autoComplete="email" /></label>
      <label className="hcm-mail-field"><span>App Password Google</span><div className="hcm-mail-password"><input type={showPassword ? 'text' : 'password'} value={appPassword} onChange={event => setAppPassword(event.target.value.replace(/\s/g, ''))} placeholder={settings?.app_password_set ? 'Tersimpan. Isi hanya jika ingin mengganti.' : 'Masukkan App Password 16 karakter'} autoComplete="new-password" /><button type="button" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? 'Sembunyikan App Password' : 'Tampilkan App Password'}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></div><small>{settings?.app_password_set ? 'App Password sudah tersimpan dan tidak ditampilkan kembali.' : 'Gunakan App Password Google, bukan password login Gmail.'}</small><a className="hcm-mail-google-link" href="https://myaccount.google.com/apppasswords" target="_blank" rel="noopener noreferrer">Buat App Password di Google <ExternalLink size={13} /></a></label>
      <div className="hcm-mail-security"><ShieldCheck size={18} /><p>Kredensial disimpan terenkripsi di database dan tidak pernah dikirim kembali ke browser. Gunakan akun khusus pengiriman jika tersedia.</p></div>
      <div className="hcm-mail-connection"><div><strong>Konfigurasi SMTP</strong><span>{settings?.smtp_host || 'smtp.gmail.com'}:{settings?.smtp_port || 587}</span></div><span className={settings?.app_password_set ? 'hcm-mail-state is-ready' : 'hcm-mail-state'}><KeyRound size={14} />{settings?.app_password_set ? 'Kredensial tersedia' : 'Belum dikonfigurasi'}</span></div>
      <footer className="hcm-mail-actions"><button type="button" className="hcm-mail-secondary" disabled={busy || !settings?.app_password_set || hasUnsavedChanges} onClick={testConnection}><Send size={15} />Uji koneksi</button><button type="button" className="hcm-mail-primary" disabled={busy || !senderEmail.trim()} onClick={save}><Save size={15} />{busy ? 'Memproses...' : 'Simpan pengaturan'}</button></footer>
      {hasUnsavedChanges && <small className="hcm-mail-test-help">Simpan perubahan terlebih dahulu sebelum menguji koneksi.</small>}
    </section>
  </main>;
}
