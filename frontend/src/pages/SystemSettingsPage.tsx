import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import type { SessionUser } from '../session';
import { ArrowRight, CheckCircle2, Mail, ShieldCheck, UsersRound } from 'lucide-react';
import './system-settings-page.css';

type MailStatus = { sender_email: string | null; app_password_set: boolean };

export default function SystemSettingsPage({ user }: { user: SessionUser }) {
  const [mailStatus, setMailStatus] = useState<MailStatus | null>(null);
  const [mailError, setMailError] = useState(false);
  const isAdmin = user.role === 'admin';

  useEffect(() => {
    if (!isAdmin) return;
    api<MailStatus>('/api/broadcast-mail-settings')
      .then(setMailStatus)
      .catch(() => setMailError(true));
  }, [isAdmin]);

  return <main className="hcm-system-settings">
    <header className="hcm-system-heading"><div><span>PENGATURAN</span><h1>Pengaturan System</h1><p>Kelola konfigurasi utama dan akses administrator HCM.</p></div></header>
    <section className="hcm-system-grid">
      <article className="hcm-system-card">
        <span className="hcm-system-card-icon is-blue"><Mail size={20} /></span>
        <div className="hcm-system-card-body"><h2>Email Broadcast</h2><p>Atur akun Gmail pengirim, App Password, dan uji koneksi untuk pengumuman karyawan.</p>
          <div className="hcm-system-card-status">{mailStatus?.app_password_set ? <><CheckCircle2 size={15} />{mailStatus.sender_email || 'Kredensial pengirim tersimpan'}</> : mailError ? 'Status email tidak dapat dimuat' : 'Memuat status email…'}</div>
        </div>
        <Link to="/settings-email" className="hcm-system-card-link">Atur Email <ArrowRight size={15} /></Link>
      </article>
      <article className="hcm-system-card">
        <span className="hcm-system-card-icon is-violet"><ShieldCheck size={20} /></span>
        <div className="hcm-system-card-body"><h2>Hak Akses &amp; Role</h2><p>Buat role dan atur permission setiap role untuk membatasi akses fitur.</p></div>
        <Link to="/settings-roles" className="hcm-system-card-link">Kelola Role <ArrowRight size={15} /></Link>
      </article>
      <article className="hcm-system-card">
        <span className="hcm-system-card-icon is-green"><UsersRound size={20} /></span>
        <div className="hcm-system-card-body"><h2>Manajemen User</h2><p>Kelola akun login, status akses, serta role yang diberikan kepada pengguna.</p></div>
        <Link to="/accounts" className="hcm-system-card-link">Kelola User <ArrowRight size={15} /></Link>
      </article>
    </section>
    {!isAdmin && <p className="hcm-system-note">Beberapa pengaturan hanya tersedia untuk admin.</p>}
  </main>;
}
