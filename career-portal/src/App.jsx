import { useEffect, useState } from 'react';
import './legacy/styles.css';
import SiteHeader from './components/SiteHeader.jsx';
import HomePage from './pages/HomePage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';
import PortalChrome from './components/PortalChrome.jsx';

export default function App() {
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    import('./legacy/portal.js').catch(error => {
      setLoadError(`Portal gagal dimuat: ${error.message}`);
    });
  }, []);

  return (
    <>
      <SiteHeader />
      <HomePage />
      <ProfilePage />
      <PortalChrome />
      {loadError && <p role="alert">{loadError}</p>}
    </>
  );
}
