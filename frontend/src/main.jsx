import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import './design-system.css';

// tema tersimpan (kunci yang sama dengan mesin HCM)
try {
  if (localStorage.getItem('tekber_hcm_theme') === 'dark') document.documentElement.classList.add('dark');
} catch { /* abaikan */ }

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
);
