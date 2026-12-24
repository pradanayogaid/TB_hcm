import { useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Icon from '../common/Icon';
import { HIDDEN_MENU_GROUPS, HIDDEN_MENU_ITEMS, getNavGroups, pageToPath, pathToPage } from '../../utils/navigation';
import { useHcm } from '../../context/HcmContext';

export default function Sidebar({ collapsed, mobileOpen, onToggleCollapse, onCloseMobile }) {
  const { userRole } = useHcm();
  const location = useLocation();
  const navigate = useNavigate();

  const groups = useMemo(() => getNavGroups(userRole), [userRole]);
  const current = pathToPage(location.pathname).page;
  const activeGroupId = useMemo(() => {
    const found = groups.find((g) => g.items.some(([id]) => id === current));
    return found ? found.id : 'dashboard';
  }, [groups, current]);

  const [openGroups, setOpenGroups] = useState(() => new Set(['dashboard', activeGroupId]));

  const toggleGroup = (gid) => {
    setOpenGroups((prev) => {
      const next = new Set(prev);
      if (next.has(gid)) next.delete(gid);
      else next.add(gid);
      return next;
    });
  };

  const handleSelectPage = (pageId, gid) => {
    setOpenGroups((prev) => new Set(prev).add(gid));
    navigate(pageToPath(pageId));
    if (window.innerWidth < 900) onCloseMobile();
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const sidebarClass = `sidebar${collapsed ? ' collapsed' : ''}${mobileOpen ? ' open' : ''}`;

  return (
    <aside className={sidebarClass} id="sidebar">
      <div className="brand">
        <img src="/assets/logo-tekber.png" alt="TekBer ERP" />
        <button
          type="button"
          className="small-icon"
          id="collapseBtn"
          title="Sembunyikan sidebar"
          aria-label="Sembunyikan sidebar"
          onClick={onToggleCollapse}
        >
          <Icon name="chevron-left" />
        </button>
      </div>
      <div className="hcm-brand-label">HUMAN CAPITAL MANAGEMENT</div>
      <div className="navscroll" id="nav">
        {groups
          .filter((g) => !HIDDEN_MENU_GROUPS.has(g.id))
          .map((g) => {
            const visibleItems = g.items.filter(([id]) => !HIDDEN_MENU_ITEMS.has(id));
            const expanded = openGroups.has(g.id) || g.id === activeGroupId;
            return (
              <div className="navgroup" key={g.id}>
                <button
                  type="button"
                  className="group-title"
                  aria-expanded={expanded}
                  onClick={() => toggleGroup(g.id)}
                >
                  <span className="gicon">
                    <Icon name={g.icon} />
                  </span>
                  <span className="glabel">{g.label}</span>
                  <span className="arrow">
                    <Icon name="chevron-down" />
                  </span>
                </button>
                {expanded &&
                  visibleItems.map(([id, label, ic]) => (
                    <button
                      key={id}
                      type="button"
                      className={`navitem ${id === current ? 'active' : ''}`}
                      title={label}
                      onClick={() => handleSelectPage(id, g.id)}
                    >
                      <span className="ni">
                        <Icon name={ic} />
                      </span>
                      <span className="nl">{label}</span>
                    </button>
                  ))}
              </div>
            );
          })}
      </div>
      <div className="sidefoot">
        <span className="dot" /> HUMAN CAPITAL MANAGEMENT
        <small>HCM • V2.0</small>
      </div>
    </aside>
  );
}
