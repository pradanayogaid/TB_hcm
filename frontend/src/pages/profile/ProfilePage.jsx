import { useHcm } from '../../context/HcmContext';

export default function ProfilePage() {
  const { user } = useHcm();
  if (!user) return null;

  return (
    <section className="profile-page">
      <div className="profile-page-heading">
        <div>
          <div className="profile-breadcrumb">Pengaturan / Profil Saya</div>
          <h1>Profil Saya</h1>
          <p>Informasi akun dan kepegawaian Anda.</p>
        </div>
      </div>
      <div className="profile-panel">
        <div className="profile-details">
          <div className="profile-section-title">Informasi Akun</div>
          <div>
            <small>Nama Lengkap</small>
            <strong>{user.name || '-'}</strong>
          </div>
          <div>
            <small>Email</small>
            <strong>{user.email || '-'}</strong>
          </div>
          <div>
            <small>Status Akun</small>
            <strong>{user.is_active ? 'ACTIVE' : 'INACTIVE'}</strong>
          </div>
          <div>
            <small>Role Aktif</small>
            <strong>{user.role || '-'}</strong>
          </div>
          <div>
            <small>Tanggal Akun Dibuat</small>
            <strong>{user.account_created_at || '-'}</strong>
          </div>

          {user.employee && (
            <>
              <div className="profile-section-title">Informasi Kepegawaian</div>
              <div>
                <small>Kode Karyawan</small>
                <strong>{user.employee.code || '-'}</strong>
              </div>
              <div>
                <small>Jabatan</small>
                <strong>{user.employee.position?.title || '-'}</strong>
              </div>
              <div>
                <small>Level Jabatan</small>
                <strong>{user.employee.position?.level || '-'}</strong>
              </div>
              <div>
                <small>Departemen</small>
                <strong>{user.employee.position?.department?.name || '-'}</strong>
              </div>
              <div>
                <small>Atasan Langsung</small>
                <strong>{user.employee.manager?.name || '-'}</strong>
              </div>
              <div>
                <small>Tanggal Bergabung</small>
                <strong>{user.employee.join_date || '-'}</strong>
              </div>
              <div>
                <small>Jenis Pekerjaan</small>
                <strong>{user.employee.employment_type || '-'}</strong>
              </div>
              <div>
                <small>Status Kepegawaian</small>
                <strong>{user.employee.status || '-'}</strong>
              </div>
              <div>
                <small>Lokasi Kerja</small>
                <strong>{user.employee.work_location || '-'}</strong>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
