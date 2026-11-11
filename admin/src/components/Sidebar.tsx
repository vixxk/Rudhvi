import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

export type AdminTab =
  | 'overview'
  | 'online_puja'
  | 'products'
  | 'astrologers'
  | 'pandits_temples'
  | 'orders_bookings'
  | 'transactions'
  | 'abandoned_carts'
  | 'promotions'
  | 'access_audit';

export type OnlinePujaSubView = 'catalogue' | 'details' | 'pricing';

interface SidebarProps {
  activeTab?: AdminTab;
  onSelectTab?: (tab: AdminTab) => void;
  onlinePujaSubView?: OnlinePujaSubView;
  onSelectOnlinePujaSubView?: (subView: OnlinePujaSubView) => void;
}

interface NavItem {
  id: AdminTab;
  label: string;
  icon: string;
  path: string;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'overview', label: 'Overview', icon: '◈', path: '/' },
  { id: 'online_puja', label: 'Online Puja', icon: '◈', path: '/online-puja' },
  { id: 'products', label: 'Physical Products', icon: '◈', path: '/products' },
  { id: 'astrologers', label: 'Astrologers', icon: '✧', path: '/astrologers' },
  { id: 'pandits_temples', label: 'Pandits & Temples', icon: '⌂', path: '/pandits' },
  { id: 'orders_bookings', label: 'Orders & Bookings', icon: '◫', path: '/orders' },
  { id: 'transactions', label: 'Daily Transactions', icon: '₹', path: '/transactions' },
  { id: 'abandoned_carts', label: 'Abandoned Carts', icon: '🛒', path: '/abandoned-carts' },
  { id: 'promotions', label: 'Homepage & Promotions', icon: '✧', path: '/promotions' },
  { id: 'access_audit', label: 'Access & Audit', icon: '⛨', path: '/access-audit' },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
}) => {
  const location = useLocation();
  const navigate = useNavigate();

  const isItemActive = (item: NavItem) => {
    const current = location.pathname;
    if (item.path === '/') {
      return current === '/' || current === '/overview';
    }
    return current.startsWith(item.path);
  };

  const handleItemClick = (item: NavItem) => {
    navigate(item.path);
    if (onSelectTab) {
      onSelectTab(item.id);
    }
  };

  return (
    <aside className="admin-sidebar">
      {/* Brand Logo Box */}
      <div className="sidebar-brand-box">
        <div className="brand-card">
          <span className="brand-sun">🔆</span>
          <span className="brand-name">RUDHVI</span>
        </div>
        <div className="brand-status-meta">
          <span className="console-label">OPERATIONS CONSOLE</span>
        </div>
      </div>

      {/* Navigation Links */}
      <div className="sidebar-nav-container">
        <div className="sidebar-section-title">WORKSPACE</div>
        <nav className="sidebar-nav">
          {NAV_ITEMS.map((item) => {
            const isActive = isItemActive(item);

            return (
              <div key={item.id} className="nav-item-wrapper">
                <button
                  className={`nav-item-btn ${isActive ? 'active' : ''}`}
                  onClick={() => handleItemClick(item)}
                >
                  <span className="nav-icon">{item.icon}</span>
                  <span className="nav-label">{item.label}</span>
                </button>
              </div>
            );
          })}
        </nav>
      </div>

      {/* Admin User Profile Footer */}
      <div className="sidebar-user-footer">
        <div className="user-avatar-circle">SA</div>
        <div className="user-text-info">
          <div className="user-name">Rudhvi Admin</div>
          <div className="user-role">Super Administrator</div>
        </div>
        <button
          className="user-action-btn"
          title="Admin Settings & Logout"
          onClick={() => {
            const confirmed = window.confirm(
              'Are you sure you want to sign out of the Rudhvi Admin Console?'
            );
            if (confirmed) {
              alert('You have been signed out of the Rudhvi Admin Console.');
            }
          }}
        >
          ⎋
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
