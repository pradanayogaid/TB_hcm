import React, { lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import Shell from './components/Shell.jsx';
import './styles/base.css';
import './styles/beranda.css';
import './styles/lowongan.css';
import './styles/detail-lowongan.css';
import './styles/masuk.css';
import './styles/daftar.css';
import './styles/profil.css';
import './styles/lamaran.css';
import './styles/responsive.css';

const pages = {
  home: lazy(() => import('./pages/Beranda.jsx')),
  jobs: lazy(() => import('./pages/Lowongan.jsx')),
  detail: lazy(() => import('./pages/DetailLowongan.jsx')),
  login: lazy(() => import('./pages/Masuk.jsx')),
  register: lazy(() => import('./pages/Daftar.jsx')),
  profile: lazy(() => import('./pages/Profil.jsx')),
  applications: lazy(() => import('./pages/Lamaran.jsx'))
};
const root = document.getElementById('root');
const Page = pages[root.dataset.page] || pages.home;
createRoot(root).render(<Shell><Suspense fallback={<p className="wrap">Memuat halaman...</p>}><Page /></Suspense></Shell>);