import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import './styles/hcm.css';
import './styles/shell.css';
import App from './App';

try {
  if (localStorage.getItem('tekber_hcm_theme') === 'dark') {
    document.documentElement.classList.add('dark');
  }
} catch {
  // ignore storage access errors
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>
);
