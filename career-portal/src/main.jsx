import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { api } from './api';
import './hcm.css';
import './style.css';

const fields = [
  ['name','Nama lengkap','text'], ['phone','Telepon','tel'], ['dob','Tanggal lahir','date'],
  ['city','Kota domisili','text'], ['edu','Pendidikan','select'], ['school','Institusi','text'],
  ['major','Jurusan','text'], ['cert','Sertifikasi','text'], ['exp','Pengalaman','textarea'],
];

const asset = name => import.meta.env.BASE_URL + name;
const slides = [asset('hcm-image-2.jpg'),asset('hcm-image-3.jpg'),asset('hcm-image-4.jpg')];
function HomeIntro({onRegister}) {
  const [slide,setSlide] = useState(0);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = window.setInterval(() => setSlide(i => (i + 1) % slides.length),6000);
    return () => window.clearInterval(timer);
  }, []);
  return <>
    <section className="hero" id="beranda">
      {slides.map((src,i) => <div key={src} className={'sl' + (i === slide ? ' on' : '')} style={{backgroundImage:'url(' + src + ')'}} />)}
      <div className="wrap"><h1>Karir Teknologi Berjaya</h1>
        <p>Bangun karier, tumbuh bersama kami, dan wujudkan mimpi Anda bersama tim kontraktor ME dan pabrikan panel listrik.</p>
        <div className="cta"><a className="btn" href="#lowongan">Cari kesempatan berkarir</a>
          <button className="btn g" onClick={onRegister}>Daftar akun pelamar</button></div></div>
      <div className="dots">{slides.map((src,i) => <button key={src} aria-label={'Gambar ' + (i+1)}
        aria-pressed={i === slide} className={i === slide ? 'on' : ''} onClick={() => setSlide(i)} />)}</div>
    </section>
    <section className="s about" id="tentang"><div className="wrap"><div className="split">
      <div><h2>Tempat terbaik untuk berkarya, didorong keselamatan dan kompetensi</h2>
        <p>CV Teknologi Berjaya melayani kebutuhan kontraktor Mechanical and Electrical serta manufaktur panel listrik (Techbox) untuk industri, bangunan komersial, dan pemerintahan, dari Surabaya dan Blitar.</p>
        <ul className="vals">
          <li><i />Instalasi, perawatan, serta testing and commissioning trafo dan panel tegangan menengah.</li>
          <li><i />Tim bersertifikasi seperti AK3 Listrik, K3 Listrik, dan TKBT2.</li>
          <li><i />Workshop fabrikasi dan alat uji sendiri untuk hasil kerja yang presisi.</li>
        </ul><a className="btn" href="#lowongan">Cari kesempatan berkarir</a>
      </div><img src={asset('hcm-image-5.jpg')} alt="Teknisi Teknologi Berjaya memeriksa transformator" />
    </div></div></section>
  </>;
}
function App() {
  const [jobs,setJobs] = useState([]), [loading,setLoading] = useState(true);
  const [error,setError] = useState(''), [notice,setNotice] = useState('');
  const [token,setToken] = useState(() => sessionStorage.getItem('karir_token') || '');
  const [user,setUser] = useState(null), [apps,setApps] = useState([]);
  const [page,setPage] = useState('jobs'), [dialog,setDialog] = useState('');
  const [selected,setSelected] = useState(null), [pending,setPending] = useState(null);
  const [search,setSearch] = useState(''), [dept,setDept] = useState(''), [busy,setBusy] = useState(false);

  async function loadJobs() {
    setLoading(true); setError('');
    try { setJobs(await api('/vacancies')); } catch(e) { setError(e.message); }
    finally { setLoading(false); }
  }
  useEffect(() => { loadJobs(); }, []);
  useEffect(() => {
    if (token) Promise.all([api('/me',{token}),api('/applications/mine',{token})])
      .then(([u,a]) => { setUser(u); setApps(a); })
      .catch(() => { sessionStorage.removeItem('karir_token'); setToken(''); setUser(null); setApps([]); });
  }, [token]);

  async function run(fn) {
    setBusy(true); setNotice('');
    try { await fn(); } catch(e) { setNotice(e.message); } finally { setBusy(false); }
  }
  function apply(job) {
    setPending(job); setSelected(null); setNotice('');
    if (!token) setDialog('login'); else setPage('profile');
  }
  async function authenticate(e) {
    e.preventDefault(); const form = Object.fromEntries(new FormData(e.currentTarget));
    if (dialog === 'register') { form.password_confirmation = form.password; form.privacy = !!form.privacy; }
    await run(async () => {
      const r = await api('/' + dialog,{method:'POST',body:form});
      sessionStorage.setItem('karir_token',r.token); setToken(r.token); setUser(r.user);
      setDialog(''); setPage(pending ? 'profile' : 'jobs'); setNotice(r.message);
    });
  }
  async function saveProfile(e) {
    e.preventDefault(); const body = new FormData(e.currentTarget); body.append('_method','PUT');
    await run(async () => {
      const r = await api('/profile',{method:'POST',body,token}); setUser(r.user); setNotice(r.message);
    });
  }
  async function submitApplication() {
    await run(async () => {
      const r = await api('/applications',{method:'POST',token,body:{vacancy_code:pending.code}});
      setPending(null); setPage('applications'); setNotice(r.message);
      setApps(await api('/applications/mine',{token}));
    });
  }
  function logout() {
    api('/logout',{method:'POST',token}).catch(() => {});
    sessionStorage.removeItem('karir_token'); setToken(''); setUser(null); setApps([]);
    setPending(null); setPage('jobs'); setNotice('');
  }
  const departments = [...new Set(jobs.map(j => j.dept))];
  const filtered = jobs.filter(j => (!dept || j.dept === dept) &&
    [j.title,j.dept,j.location].join(' ').toLowerCase().includes(search.toLowerCase()));
  const profile = user?.profile || {};
  return <>
    <header><div className="wrap header">
      <button className="brand" aria-label="Teknologi Berjaya" onClick={() => {setPage('jobs');setNotice('');window.scrollTo(0,0);}}>
        <img className="logo" src={asset('hcm-image-1.png')} alt="Teknologi Berjaya" /></button>
      <nav className="portal-nav"><a href="#lowongan" onClick={() => setPage('jobs')}>Lowongan Kerja</a></nav>
      <div className="auth">{token ? <>
        <button className="btn o s" onClick={() => {setPage('profile');setNotice('');}}>Profil</button>
        <button className="btn o s" onClick={() => {setPage('applications');setNotice('');}}>Lamaran saya</button>
        <button className="btn s" onClick={logout}>Keluar</button></> : <>
        <button className="btn o" onClick={() => {setPending(null);setDialog('login');}}>Masuk</button>
        <button className="btn" onClick={() => {setPending(null);setDialog('register');}}>Daftar</button></>}</div>
    </div></header>
    {page === 'jobs' && <HomeIntro onRegister={() => {setPending(null);setDialog('register');}} />}
    <div className={page === 'jobs' ? 'bgl' : 'pf'}>    <main className="wrap main">
      {notice && !dialog && <div role="status" className="notice">{notice}</div>}
      {page === 'jobs' && <section id="lowongan"><h2>Lowongan kerja yang tersedia</h2><p className="sub">Temukan posisi yang sesuai dengan keahlian Anda. Untuk melamar, daftar akun terlebih dahulu.</p>
        <div className="bar"><input placeholder="Cari posisi atau lokasi" value={search} onChange={e => setSearch(e.target.value)} />
          <select value={dept} onChange={e => setDept(e.target.value)}><option value="">Semua departemen</option>
            {departments.map(d => <option key={d}>{d}</option>)}</select></div>
        {loading ? <p>Memuat lowongan...</p> : error ? <p role="alert">{error} <button onClick={loadJobs}>Coba lagi</button></p>
          : filtered.length ? <div className="jc">{filtered.map(j => <article className="job" key={j.code}>
            <div className="tags"><span className="t">{j.type}</span><span>{j.dept}</span></div><h3>{j.title}</h3><p>{j.location} · Tutup {j.closing}</p><p>{j.summary}</p>
            <div className="acts"><button className="btn o s" onClick={() => setSelected(j)}>Lihat detail ↓</button><button className="btn s" onClick={() => apply(j)}>Lamar</button></div>
          </article>)}</div> : <p>Belum ada lowongan yang sesuai.</p>}</section>}
      {page === 'profile' && <section className="card formcard"><h2>Profil pelamar</h2>
        {pending && <p>Posisi dipilih {pending.title}. Lengkapi profil sebelum mengirim lamaran.</p>}
        <form onSubmit={saveProfile}>{fields.map(([key,label,type]) => <label key={key}>{label}
          {type === 'select' ? <select name={key} defaultValue={profile[key] || ''}><option value="">Pilih</option>
            {['SMA/SMK','D3','S1','S2'].map(v => <option key={v}>{v}</option>)}</select>
            : type === 'textarea' ? <textarea name={key} defaultValue={profile[key] || ''} />
            : <input name={key} type={type} defaultValue={key === 'name' ? user?.name : profile[key] || ''} />}</label>)}
          <label>CV PDF, DOC atau DOCX (maks. 2 MB)<input type="file" name="cv" accept=".pdf,.doc,.docx" />
            {profile.has_cv && <small>CV tersimpan {profile.cv_original_name}</small>}</label>
          <button className="primary" disabled={busy}>Simpan profil</button>
        </form>
        {pending && <button className="primary" disabled={busy} onClick={submitApplication}>Kirim lamaran</button>}
      </section>}
      {page === 'applications' && <section><h2>Lamaran saya</h2>{apps.length ? apps.map(a =>
        <article className="card" key={a.id}><h3>{a.vacancy_title}</h3><p>{a.code} · {a.stage} · {a.status}</p></article>) : <p>Belum ada lamaran.</p>}</section>}
    </main></div>
    <footer><div className="wrap"><div className="cols">
      <div><span className="lg"><img src={asset('hcm-image-1.png')} alt="Teknologi Berjaya" /></span>
        <p>Portal karir resmi CV Teknologi Berjaya. Kami tidak memungut biaya apa pun dalam proses rekrutmen.</p></div>
      <div><h4>Karir</h4><a href="#lowongan" onClick={() => setPage('jobs')}>Lowongan Kerja</a></div>
      <div><h4>Informasi</h4><a href="https://www.tekber.co.id/" target="_blank" rel="noopener">tekber.co.id</a>
        <a href="https://www.tekber.co.id/p/faq-cv-teknologi-berjaya.html" target="_blank" rel="noopener">FAQ</a>
        <a href="https://www.tekber.co.id/p/privacy-policy-cv-teknologi-berjaya.html" target="_blank" rel="noopener">Kebijakan Privasi</a></div>
      <div><h4>Hubungi kami</h4><p>Griya Pesona Asri Blok J No. 34, Medokan Ayu, Rungkut, Surabaya 60295</p>
        <p>+62 821-3145-9821</p><p>Senin sampai Jumat 09.00 sampai 19.00</p></div>
    </div><p className="cp">© 2026 CV Teknologi Berjaya. Informasi rekrutmen resmi.</p></div></footer>
    {(dialog || selected) && <div className="overlay" onMouseDown={() => {setDialog('');setSelected(null);}}>
      <section className="card modal" role="dialog" aria-modal="true" onMouseDown={e => e.stopPropagation()}>
        <button className="close" onClick={() => {setDialog('');setSelected(null);}}>Tutup</button>
        {selected ? <><h2>{selected.title}</h2><p>{selected.description || selected.summary}</p>
          <h3>Persyaratan</h3><p className="pre">{selected.requirements}</p><h3>Benefit</h3><p className="pre">{selected.benefits}</p>
          <button className="primary" onClick={() => apply(selected)}>Lamar posisi</button></>
          : <><h2>{dialog === 'register' ? 'Daftar akun' : 'Masuk'}</h2>{notice && <p role="status">{notice}</p>}
            <form onSubmit={authenticate}>{dialog === 'register' && <><label>Nama<input name="name" required /></label>
              <label>Telepon<input name="phone" type="tel" required /></label></>}
              <label>Email<input name="email" type="email" required /></label>
              <label>Password<input name="password" type="password" minLength={8} required /></label>
              {dialog === 'register' && <label className="check"><input name="privacy" type="checkbox" required /> Saya menyetujui pemrosesan data pelamar.</label>}
              <button className="primary" disabled={busy}>{dialog === 'register' ? 'Daftar' : 'Masuk'}</button></form>
            <button onClick={() => {setDialog(dialog === 'register' ? 'login' : 'register');setNotice('');}}>
              {dialog === 'register' ? 'Sudah punya akun' : 'Buat akun baru'}</button></>}
      </section></div>}
  </>;
}
createRoot(document.getElementById('root')).render(<App />);
