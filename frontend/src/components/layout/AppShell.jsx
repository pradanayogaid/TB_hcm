import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Sidebar from './Sidebar';
import Topbar from './Topbar';

export default function AppShell({ children }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const handleToggleCollapse = () => {
    if (window.matchMedia('(max-width: 900px)').matches) {
      setCollapsed(false);
      setMobileOpen(false);
    } else {
      setCollapsed((c) => !c);
    }
  };

  const handleOpenMenu = () => {
    if (window.matchMedia('(min-width: 901px)').matches) {
      setCollapsed(false);
    } else {
      setMobileOpen((o) => !o);
    }
  };

  return (
    <div className="app">
      <Sidebar
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        onToggleCollapse={handleToggleCollapse}
        onCloseMobile={() => setMobileOpen(false)}
      />
      <div className="workspace">
        <Topbar
          onOpenMenu={handleOpenMenu}
          onOpenProfile={() => navigate('/profil-saya')}
        />
        <main className="main">
          <div id="page">{children}</div>
        </main>
      </div>
    </div>
  );
}
