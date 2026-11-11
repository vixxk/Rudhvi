import React, { useState, useEffect } from 'react';
import GlobalSearchModal from './GlobalSearchModal';
import { AdminTab } from './Sidebar';

interface TopHeaderProps {
  currentSection: string;
  onNavigate?: (tab: AdminTab, subView?: string) => void;
  onLogout?: () => void;
}

export const TopHeader: React.FC<TopHeaderProps> = ({ currentSection, onNavigate, onLogout }) => {
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <>
      <header className="admin-top-header">
        {/* Breadcrumb Trail */}
        <div className="breadcrumb-trail">
          <span className="bc-item">RUDHVI</span>
          <span className="bc-separator">/</span>
          <span className="bc-item">ADMIN PANEL</span>
          <span className="bc-separator">/</span>
          <span className="bc-item active">{currentSection.toUpperCase()}</span>
        </div>

        {/* Right Search & Profile Utilities */}
        <div className="top-header-actions">
          <div
            className="search-globally-box"
            onClick={() => setIsSearchOpen(true)}
            style={{ cursor: 'pointer' }}
            title="Search across all Rudhvi operations (⌘K)"
          >
            <span className="search-icon">🔍</span>
            <input
              type="text"
              placeholder="Search globally"
              className="search-globally-input"
              readOnly
              style={{ cursor: 'pointer' }}
            />
            <kbd className="search-kbd">⌘K</kbd>
          </div>

          <button
            className="header-icon-btn"
            title="System Notifications"
            onClick={() => alert('All systems normal. 3 online puja bookings awaiting verification.')}
          >
            🌿
          </button>

          <div style={{ position: 'relative' }}>
            <div
              className="header-user-pill"
              onClick={() => setShowUserMenu(!showUserMenu)}
              style={{ cursor: 'pointer' }}
              title="Super Administrator Session"
            >
              <div className="header-avatar">SA</div>
            </div>

            {showUserMenu && (
              <div
                style={{
                  position: 'absolute',
                  top: '46px',
                  right: 0,
                  backgroundColor: '#FFFFFF',
                  borderRadius: '10px',
                  boxShadow: '0 10px 25px rgba(0,0,0,0.12)',
                  border: '1px solid #EFEAE4',
                  padding: '0.75rem',
                  minWidth: '200px',
                  zIndex: 1000,
                }}
              >
                <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#8B1E3F', marginBottom: '2px' }}>
                  Super Administrator
                </div>
                <div style={{ fontSize: '0.75rem', color: '#6B7280', marginBottom: '0.75rem' }}>
                  Rudhvi Operations Console
                </div>
                <div style={{ height: '1px', backgroundColor: '#F3EDE6', margin: '0 0 0.5rem 0' }} />
                <button
                  type="button"
                  onClick={() => {
                    setShowUserMenu(false);
                    if (onLogout) onLogout();
                  }}
                  style={{
                    width: '100%',
                    padding: '0.5rem 0.75rem',
                    backgroundColor: '#FEE2E2',
                    border: '1px solid #FCA5A5',
                    borderRadius: '6px',
                    color: '#DC2626',
                    fontWeight: 700,
                    fontSize: '0.8rem',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.35rem',
                  }}
                >
                  🚪 Sign Out
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Global Search Modal */}
      <GlobalSearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        onNavigate={(tab, subView) => {
          if (onNavigate) {
            onNavigate(tab, subView);
          }
        }}
      />
    </>
  );
};

export default TopHeader;

