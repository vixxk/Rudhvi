import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

export type AdminTab =
  | 'overview'
  | 'online_puja'
  | 'chadhava'
  | 'product_store'
  | 'puja_samagri'
  | 'spiritual_store'
  | 'store_categories'
  | 'store_settings'
  | 'coupons'
  | 'products'
  | 'users'
  | 'astrologers'
  | 'consultations'
  | 'chats'
  | 'ai_chats'
  | 'palm_readings'
  | 'rashifal_cron'
  | 'kundlis'
  | 'orders_bookings'
  | 'transactions'
  | 'payments'
  | 'abandoned_carts'
  | 'promotions'
  | 'feedback';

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
  icon: React.ReactNode;
  path: string;
}

const renderNavIcon = (id: AdminTab) => {
  const commonProps = {
    width: 18,
    height: 18,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  };

  switch (id) {
    case 'overview':
      return (
        <svg {...commonProps}>
          <rect x="3" y="3" width="7" height="9" rx="1.5" />
          <rect x="14" y="3" width="7" height="5" rx="1.5" />
          <rect x="14" y="12" width="7" height="9" rx="1.5" />
          <rect x="3" y="16" width="7" height="5" rx="1.5" />
        </svg>
      );
    case 'online_puja':
      return (
        <svg {...commonProps}>
          <path d="M12 2.5c-1 3-3.5 5.5-3.5 8.5a6 6 0 0 0 11 0c0-3-2.5-5.5-3.5-8.5-.6 2-1.5 3-2 3s-1.4-1-2-3z" />
          <path d="M4 17a8 8 0 0 0 16 0H4z" />
          <path d="M9 21h6" />
        </svg>
      );
    case 'chadhava':
      return (
        <svg {...commonProps}>
          <path d="M12 3c2.5 2.5 4 5 4 7.5a4 4 0 1 1-8 0C8 8 9.5 5.5 12 3z" />
          <path d="M5 17h14l-1.5 4h-11L5 17z" />
        </svg>
      );
    case 'product_store':
      return (
        <svg {...commonProps}>
          <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
          <line x1="3" y1="6" x2="21" y2="6" />
          <path d="M16 10a4 4 0 0 1-8 0" />
        </svg>
      );
    case 'puja_samagri':
      return (
        <svg {...commonProps}>
          <path d="M3 13c1.5 5 6 8 9 8s7.5-3 9-8H3z" />
          <ellipse cx="12" cy="13" rx="9" ry="3" />
          <path d="M9 7c0-1.5 1-2.5 1-3.5" />
          <path d="M12 8c0-2 1-3 1-5" />
          <path d="M15 7c0-1.5 1-2.5 1-3.5" />
        </svg>
      );
    case 'spiritual_store':
      return (
        <svg {...commonProps}>
          <path d="M6 3h12l4 6-10 12L2 9l4-6z" />
          <path d="M2 9h20" />
          <path d="M10 21l-4-12 5-6 5 6-4 12" />
        </svg>
      );
    case 'store_categories':
      return (
        <svg {...commonProps}>
          <rect x="3" y="3" width="7" height="7" rx="1.5" />
          <rect x="14" y="3" width="7" height="7" rx="1.5" />
          <rect x="3" y="14" width="7" height="7" rx="1.5" />
          <rect x="14" y="14" width="7" height="7" rx="1.5" />
        </svg>
      );
    case 'store_settings':
      return (
        <svg {...commonProps}>
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.09a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.09a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
        </svg>
      );
    case 'coupons':
      return (
        <svg {...commonProps}>
          <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
          <line x1="7" y1="7" x2="7.01" y2="7" />
        </svg>
      );
    case 'users':
      return (
        <svg {...commonProps}>
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      );
    case 'astrologers':
      return (
        <svg {...commonProps}>
          <path d="M12 2v4m0 12v4M2 12h4m12 0h4m-3.5-6.5l-2.8 2.8m-9.4 9.4l-2.8 2.8m0-15l2.8 2.8m9.4 9.4l2.8 2.8" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      );
    case 'consultations':
      return (
        <svg {...commonProps}>
          <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z" />
        </svg>
      );
    case 'chats':
      return (
        <svg {...commonProps}>
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
          <path d="M8 10h.01M12 10h.01M16 10h.01" />
        </svg>
      );
    case 'rashifal_cron':
      return (
        <svg {...commonProps}>
          <circle cx="12" cy="12" r="9" />
          <polyline points="12 6 12 12 16 14" />
          <path d="M12 2v2m0 16v2M2 12h2m16 0h2" />
        </svg>
      );
    case 'kundlis':
      return (
        <svg {...commonProps}>
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <line x1="3" y1="3" x2="21" y2="21" />
          <line x1="21" y1="3" x2="3" y2="21" />
          <line x1="12" y1="3" x2="3" y2="12" />
          <line x1="3" y1="12" x2="12" y2="21" />
          <line x1="12" y1="21" x2="21" y2="12" />
          <line x1="21" y1="12" x2="12" y2="3" />
        </svg>
      );
    case 'orders_bookings':
      return (
        <svg {...commonProps}>
          <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
          <rect x="8" y="2" width="8" height="4" rx="1" ry="1" />
          <path d="M9 12l2 2 4-4" />
          <line x1="9" y1="18" x2="15" y2="18" />
        </svg>
      );
    case 'transactions':
      return (
        <svg {...commonProps}>
          <circle cx="12" cy="12" r="9" />
          <path d="M8 7h8" />
          <path d="M8 10.5h8" />
          <path d="M8 10.5h3a2.5 2.5 0 0 0 0-5" />
          <path d="M11 10.5l4.5 6.5" />
        </svg>
      );
    case 'payments':
      return (
        <svg {...commonProps}>
          <rect x="2" y="5" width="20" height="14" rx="2" ry="2" />
          <line x1="2" y1="10" x2="22" y2="10" />
          <line x1="6" y1="15" x2="10" y2="15" />
        </svg>
      );
    case 'abandoned_carts':
      return (
        <svg {...commonProps}>
          <circle cx="9" cy="20" r="1.5" />
          <circle cx="18" cy="20" r="1.5" />
          <path d="M1 1h4l2.5 12h11.5l2-8H6" />
          <line x1="12" y1="6" x2="12" y2="10" />
          <circle cx="12" cy="13" r="0.5" fill="currentColor" />
        </svg>
      );
    case 'promotions':
      return (
        <svg {...commonProps}>
          <path d="M3 11l15-7v14L3 11z" />
          <path d="M18 9h2a2 2 0 0 1 2 2v0a2 2 0 0 1-2 2h-2" />
          <path d="M7 13.5v5a2 2 0 0 0 2 2h1" />
        </svg>
      );
    case 'feedback':
      return (
        <svg {...commonProps}>
          <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
          <path d="M9 10h.01M12 10h.01M15 10h.01" />
        </svg>
      );
    case 'ai_chats':
      return (
        <svg {...commonProps}>
          <rect x="4" y="6" width="16" height="12" rx="3" />
          <path d="M9 11h.01M15 11h.01" />
          <path d="M9 15h6" />
          <path d="M12 6V3" />
          <circle cx="12" cy="2.5" r="1" />
        </svg>
      );
    case 'palm_readings':
      return (
        <svg {...commonProps}>
          <path d="M18 11V6a1.5 1.5 0 0 0-3 0v4" />
          <path d="M15 10V4.5a1.5 1.5 0 0 0-3 0V10" />
          <path d="M12 10V5.5a1.5 1.5 0 0 0-3 0V12" />
          <path d="M9 12v-1.5a1.5 1.5 0 0 0-3 0V14a6 6 0 0 0 12 0v-3z" />
        </svg>
      );
  }
};

const NAV_ITEMS: NavItem[] = [
  { id: 'overview', label: 'Overview', icon: renderNavIcon('overview'), path: '/' },
  { id: 'online_puja', label: 'Online Puja', icon: renderNavIcon('online_puja'), path: '/online-puja' },
  { id: 'chadhava', label: 'Chadhava', icon: renderNavIcon('chadhava'), path: '/chadhava' },
  { id: 'product_store', label: 'Product Store', icon: renderNavIcon('product_store'), path: '/puja-samagri' },
  { id: 'store_settings', label: 'Store Settings', icon: renderNavIcon('store_settings'), path: '/store-settings' },
  { id: 'coupons', label: 'Coupons', icon: renderNavIcon('coupons'), path: '/coupons' },
  { id: 'users', label: 'Devotees', icon: renderNavIcon('users'), path: '/users' },
  { id: 'astrologers', label: 'Astrologers', icon: renderNavIcon('astrologers'), path: '/astrologers' },
  { id: 'consultations', label: 'Calls', icon: renderNavIcon('consultations'), path: '/consultations' },
  { id: 'chats', label: 'Chats', icon: renderNavIcon('chats'), path: '/chats' },
  { id: 'ai_chats', label: 'AI Astro Chats', icon: renderNavIcon('ai_chats'), path: '/ai-chats' },
  { id: 'palm_readings', label: 'Palm Readings', icon: renderNavIcon('palm_readings'), path: '/palm-readings' },
  { id: 'rashifal_cron', label: 'Rashifal', icon: renderNavIcon('rashifal_cron'), path: '/rashifal' },
  { id: 'kundlis', label: 'User Kundlis', icon: renderNavIcon('kundlis'), path: '/kundlis' },
  { id: 'orders_bookings', label: 'Orders & Bookings', icon: renderNavIcon('orders_bookings'), path: '/orders' },
  { id: 'transactions', label: 'Daily Transactions', icon: renderNavIcon('transactions'), path: '/transactions' },
  { id: 'payments', label: 'Payments & Gateway', icon: renderNavIcon('payments'), path: '/payments' },
  { id: 'abandoned_carts', label: 'Abandoned Carts', icon: renderNavIcon('abandoned_carts'), path: '/abandoned-carts' },
  { id: 'promotions', label: 'Promotional Banners', icon: renderNavIcon('promotions'), path: '/promotions' },
  { id: 'feedback', label: 'App Feedbacks', icon: renderNavIcon('feedback'), path: '/feedback' },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
}) => {
  const location = useLocation();
  const navigate = useNavigate();

  const isProductStoreRoute = (pathname: string) =>
    pathname.startsWith('/puja-samagri') ||
    pathname.startsWith('/spiritual-store') ||
    pathname.startsWith('/store-categories');

  const isItemActive = (item: NavItem) => {
    const current = location.pathname;
    if (item.path === '/') {
      return current === '/' || current === '/overview';
    }
    if (item.id === 'product_store') {
      return isProductStoreRoute(current);
    }
    return current.startsWith(item.path);
  };

  const handleItemClick = (item: NavItem) => {
    navigate(item.path);
    if (onSelectTab) {
      onSelectTab(item.id);
    }
  };

  const [showLogoutModal, setShowLogoutModal] = React.useState(false);
  const [expandedGroups, setExpandedGroups] = React.useState<Record<string, boolean>>({
    online_puja: location.pathname.startsWith('/online-puja'),
    chadhava: location.pathname.startsWith('/chadhava'),
    product_store: isProductStoreRoute(location.pathname),
  });

  React.useEffect(() => {
    if (location.pathname.startsWith('/online-puja')) {
      setExpandedGroups((prev) => ({ ...prev, online_puja: true }));
    }
    if (location.pathname.startsWith('/chadhava')) {
      setExpandedGroups((prev) => ({ ...prev, chadhava: true }));
    }
    if (isProductStoreRoute(location.pathname)) {
      setExpandedGroups((prev) => ({ ...prev, product_store: true }));
    }
  }, [location.pathname]);

  const SUB_MENUS: Record<string, Array<{ label: string; path: string }>> = {
    online_puja: [
      { label: 'Pujas', path: '/online-puja' },
      { label: 'Puja Categories', path: '/online-puja/categories' },
      { label: 'Packages', path: '/online-puja/packages' },
      { label: 'Puja Add-Ons', path: '/online-puja/add-ons' },
      { label: 'Settings', path: '/online-puja/settings' },
    ],
    chadhava: [
      { label: 'Chadhavas', path: '/chadhava' },
      { label: 'Chadhava Categories', path: '/chadhava/categories' },
      { label: 'Settings', path: '/chadhava/settings' },
    ],
    product_store: [
      { label: 'Puja Samagri', path: '/puja-samagri' },
      { label: 'Spiritual Store', path: '/spiritual-store' },
      { label: 'Store Categories', path: '/store-categories' },
    ],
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
            const subItems = SUB_MENUS[item.id];
            const isExpanded = Boolean(expandedGroups[item.id]);

            return (
              <div key={item.id} className="nav-item-wrapper">
                <button
                  className={`nav-item-btn ${isActive ? 'active' : ''}`}
                  onClick={() => {
                    if (subItems) {
                      setExpandedGroups((prev) => ({ ...prev, [item.id]: !prev[item.id] }));
                    }
                    handleItemClick(item);
                  }}
                >
                  <span className="nav-icon">{item.icon}</span>
                  <span className="nav-label">{item.label}</span>
                  {subItems && (
                    <span className={`nav-chevron-btn ${isExpanded ? 'expanded' : ''}`}>›</span>
                  )}
                </button>
                {subItems && isExpanded && (
                  <div className="sidebar-sub-menu">
                    {subItems.map((sub) => {
                      const subActive =
                        item.id === 'product_store'
                          ? location.pathname.startsWith(sub.path)
                          : sub.path === item.path
                            ? location.pathname === sub.path || location.pathname === `${sub.path}/create`
                            : location.pathname.startsWith(sub.path);
                      return (
                        <button
                          key={sub.path}
                          type="button"
                          className={`sub-nav-item-btn ${subActive ? 'active' : ''}`}
                          onClick={() => navigate(sub.path)}
                        >
                          <span>{sub.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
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
          onClick={() => setShowLogoutModal(true)}
        >
          ⎋
        </button>
      </div>

      {/* Bespoke Logout Confirmation Modal */}
      {showLogoutModal && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.7)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 999999,
            padding: '1rem',
          }}
          onClick={() => setShowLogoutModal(false)}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '16px',
              maxWidth: '420px',
              width: '100%',
              padding: '1.75rem',
              boxShadow: '0 25px 50px -12px rgba(15, 23, 42, 0.35)',
              textAlign: 'center',
              position: 'relative',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                width: '52px',
                height: '52px',
                borderRadius: '50%',
                backgroundColor: '#FFF7ED',
                color: '#EA580C',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 1rem',
                fontSize: '1.5rem',
              }}
            >
              ⎋
            </div>
            <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 700, color: '#0F172A' }}>
              Sign Out of Console?
            </h3>
            <p style={{ margin: '0.45rem 0 1.5rem', fontSize: '0.86rem', color: '#64748B', lineHeight: 1.5 }}>
              Are you sure you want to end your active Rudhvi Super Administrator session?
            </p>
            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
              <button
                type="button"
                onClick={() => setShowLogoutModal(false)}
                style={{
                  padding: '0.65rem 1.25rem',
                  borderRadius: '8px',
                  border: '1px solid #CBD5E1',
                  backgroundColor: '#FFFFFF',
                  color: '#475569',
                  fontWeight: 600,
                  fontSize: '0.88rem',
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowLogoutModal(false);
                  localStorage.removeItem('rudhvi_admin_token');
                  window.location.reload();
                }}
                style={{
                  padding: '0.65rem 1.35rem',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: '#EA580C',
                  color: '#FFFFFF',
                  fontWeight: 600,
                  fontSize: '0.88rem',
                  cursor: 'pointer',
                }}
              >
                Sign Out
              </button>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
};

export default Sidebar;
