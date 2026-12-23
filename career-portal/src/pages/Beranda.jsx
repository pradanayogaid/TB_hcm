import React, { useEffect, useState } from 'react';
const slides = ['b798f4044d2f.jpg', 'af353607361a.jpg', 'a4c043b8bd7d.jpg'];
const values = [
  'Instalasi, perawatan, serta testing and commissioning trafo dan panel tegangan menengah.',
  'Tim bersertifikasi seperti AK3 Listrik, K3 Listrik, dan TKBT2.',
  'Workshop fabrikasi dan alat uji sendiri untuk hasil kerja yang presisi.'
];
export default function Beranda() {
  const [slide, setSlide] = useState(0);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = setInterval(() => setSlide(i => (i + 1) % slides.length), 6000);
    return () => clearInterval(timer);
  }, []);
  return <>
    <section className="hero" id="beranda">
      {slides.map((image, i) => <div key={image} className={'sl' + (slide === i ? ' on' : '')} style={{ backgroundImage: 'url(/images/' + image + ')' }} />)}
      <div className="wrap"><h1>Karir Teknologi Berjaya</h1><p>Bangun karier, tumbuh bersama kami, dan wujudkan mimpi Anda bersama tim kontraktor ME dan pabrikan panel listrik.</p>
        <div className="cta"><a className="btn" href="/lowongan.html">Cari kesempatan berkarir</a><a className="btn g" href="/daftar.html">Daftar akun pelamar</a></div>
      </div>
      <div className="dots">{slides.map((image, i) => <button key={image} aria-label={'Slide ' + (i + 1)} aria-pressed={slide === i} className={slide === i ? 'on' : ''} onClick={() => setSlide(i)} />)}</div>
    </section>
    <section className="s" id="tentang"><div className="wrap"><div className="split"><div>
      <h2>Tempat terbaik untuk berkarya, didorong keselamatan dan kompetensi</h2>
      <p>CV Teknologi Berjaya melayani kebutuhan kontraktor Mechanical and Electrical serta manufaktur panel listrik (Techbox) untuk industri, bangunan komersial, dan pemerintahan, dari Surabaya dan Blitar.</p>
      <ul className="vals">{values.map(value => <li key={value}><i />{value}</li>)}</ul>
      <a className="btn" href="/lowongan.html">Cari kesempatan berkarir</a>
    </div><img src="/images/af353607361a.jpg" alt="Teknisi Teknologi Berjaya memeriksa transformator" /></div></div></section>
    <div className="home-link wrap"><a className="btn" href="/lowongan.html">Lihat semua lowongan</a></div>
  </>;
}