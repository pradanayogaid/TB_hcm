import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.tsx';
import './dashboard-base.css';

// tema tersimpan (kunci yang sama dengan mesin HCM)
try {
  if (localStorage.getItem('tekber_hcm_theme') === 'dark') document.documentElement.classList.add('dark');
} catch { /* abaikan */ }

const root = document.getElementById('root');
if (!root) throw new Error('Elemen root HCM tidak ditemukan');
createRoot(root).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
);
