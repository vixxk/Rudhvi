import React, { useState, useEffect, useRef } from 'react';
import { AdminTab } from './Sidebar';

export interface SearchItem {
  id: string;
  category: 'Screen' | 'Order' | 'Product' | 'Puja' | 'Pandit' | 'Astrologer';
  title: string;
  subtitle: string;
  badge?: string;
  icon: string;
  tab: AdminTab;
  subView?: string;
}

const SEARCH_DATABASE: SearchItem[] = [
  // SCREENS & WORKSPACES
  {
    id: 'screen-overview',
    category: 'Screen',
    title: 'Operations Dashboard (Overview)',
    subtitle: 'Screen 02 • Revenue trends, service activity & action queue',
    icon: '📊',
    tab: 'overview',
  },
  {
    id: 'screen-puja-cat',
    category: 'Screen',
    title: 'Online Puja Catalogue',
    subtitle: 'Screen 03 • Live offerings, devotee types & slot availability',
    icon: '🪔',
    tab: 'online_puja',
    subView: 'catalogue',
  },
  {
    id: 'screen-puja-create',
    category: 'Screen',
    title: 'Create Online Puja — Details & Media',
    subtitle: 'Screen 04 • Customer-facing content, cover image & gallery manager',
    icon: '📝',
    tab: 'online_puja',
    subView: 'details',
  },
  {
    id: 'screen-puja-pricing',
    category: 'Screen',
    title: 'Puja Pricing, Slots & Add-ons',
    subtitle: 'Screen 05 • Package pricing tiers, pandit slots & prasad add-ons',
    icon: '⚙️',
    tab: 'online_puja',
    subView: 'pricing',
  },
  {
    id: 'screen-puja-workflow',
    category: 'Screen',
    title: 'Puja Booking — Operational Workflow',
    subtitle: 'Screen 06 • Booking #RPU-260842, sankalp, gateway verification',
    icon: '📜',
    tab: 'orders_bookings',
    subView: 'workflow',
  },
  {
    id: 'screen-products-inv',
    category: 'Screen',
    title: 'Physical Product Inventory',
    subtitle: 'Screen 07 • Spiritual products catalogue, stock alerts & pricing',
    icon: '📦',
    tab: 'products',
  },
  {
    id: 'screen-products-disc',
    category: 'Screen',
    title: 'Product Discounts & Sharing',
    subtitle: 'Screen 09 • Promotional campaign dates, deep links & coupon stacking',
    icon: '🏷️',
    tab: 'products',
  },
  {
    id: 'screen-pandit-dir',
    category: 'Screen',
    title: 'Pandit & Temple Management Directory',
    subtitle: 'Screen 12 • 54 registered pandits, KYC reviews & monthly assignments',
    icon: '🏛️',
    tab: 'pandits_temples',
    subView: 'directory',
  },
  {
    id: 'screen-pandit-kyc',
    category: 'Screen',
    title: 'Pandit Verification & Service Mapping',
    subtitle: 'Screen 13 • Pandit PD-0084, masked bank/PAN, linked temples & puja offerings',
    icon: '🛡️',
    tab: 'pandits_temples',
    subView: 'verification',
  },
  {
    id: 'screen-orders-unified',
    category: 'Screen',
    title: 'Orders & Bookings Overview',
    subtitle: 'Screen 14 • 126 daily orders, ₹1.84L cashfree verified volume',
    icon: '📋',
    tab: 'orders_bookings',
    subView: 'overview',
  },
  {
    id: 'screen-product-shipping',
    category: 'Screen',
    title: 'Product Order & Shipping Workflow',
    subtitle: 'Screen 15 • Order #RPR-260841, packing slip, BlueDart courier dispatch',
    icon: '🚚',
    tab: 'orders_bookings',
    subView: 'workflow',
  },
  {
    id: 'screen-banners',
    category: 'Screen',
    title: 'Homepage Banners & Ribbon Manager',
    subtitle: 'Screen 18 • Hero banners, crop/upload, placement map & live app simulation',
    icon: '🖼️',
    tab: 'promotions',
    subView: 'banners',
  },
  {
    id: 'screen-coupons',
    category: 'Screen',
    title: 'Homepage Sections, Offers & Coupons',
    subtitle: 'Screen 19 • Reorder sections, RUDHVI10 coupon & server discount rules',
    icon: '🎟️',
    tab: 'promotions',
    subView: 'sections_coupons',
  },
  {
    id: 'screen-astrologers',
    category: 'Screen',
    title: 'Astrologers Management & KYC',
    subtitle: 'Acharya applicants, calling rates, chat/call status & approvals',
    icon: '🔮',
    tab: 'astrologers',
  },
  {
    id: 'screen-transactions',
    category: 'Screen',
    title: 'Daily Financial Transactions',
    subtitle: 'Escrow payouts, gateway reconciliations, and devotee receipt audits',
    icon: '💳',
    tab: 'transactions',
  },
  {
    id: 'screen-abandoned',
    category: 'Screen',
    title: 'Abandoned Cart Recovery',
    subtitle: 'Devotees with incomplete bookings, automated WhatsApp triggers',
    icon: '🛒',
    tab: 'abandoned_carts',
  },

  // ORDERS & BOOKINGS
  {
    id: 'order-1',
    category: 'Order',
    title: 'Booking #RPU-260842 (Special Blessings)',
    subtitle: 'Devotee: Demo Customer • Couple package • ₹1,378 • Scheduled',
    badge: 'Puja Paid',
    icon: '🪔',
    tab: 'orders_bookings',
    subView: 'workflow',
  },
  {
    id: 'order-2',
    category: 'Order',
    title: 'Order #RPR-260841 (Rudraksha Mala × 1)',
    subtitle: 'Customer: Demo Customer B • ₹1,349 • Paid • Packing',
    badge: 'Product Paid',
    icon: '📿',
    tab: 'orders_bookings',
    subView: 'workflow',
  },
  {
    id: 'order-3',
    category: 'Order',
    title: 'Order #RPR-260839 (Crystal Bracelet × 2)',
    subtitle: 'Customer: Demo Customer C • ₹1,598 • Paid • Shipped',
    badge: 'Shipped',
    icon: '✨',
    tab: 'orders_bookings',
    subView: 'overview',
  },
  {
    id: 'order-4',
    category: 'Order',
    title: 'Booking #RPU-260838 (Family Harmony)',
    subtitle: 'Customer: Demo Customer D • ₹1,799 • Pending verification',
    badge: 'Pending',
    icon: '⏳',
    tab: 'orders_bookings',
    subView: 'overview',
  },
  {
    id: 'order-5',
    category: 'Order',
    title: 'Order #RPR-260836 (Puja Samagri Kit)',
    subtitle: 'Customer: Demo Customer E • ₹599 • Return Review',
    badge: 'Refund',
    icon: '↩️',
    tab: 'orders_bookings',
    subView: 'overview',
  },

  // PHYSICAL PRODUCTS
  {
    id: 'prod-1',
    category: 'Product',
    title: 'Natural Rudraksha Mala (SKU: RD-RD-104)',
    subtitle: 'Price: ₹1,499 • Stock: 84 • 10% Discount active',
    badge: 'In Stock',
    icon: '📿',
    tab: 'products',
  },
  {
    id: 'prod-2',
    category: 'Product',
    title: 'Crystal Energy Bracelet (SKU: RD-BR-081)',
    subtitle: 'Price: ₹799 • Stock: 12 • Bracelets category',
    badge: 'Live',
    icon: '✨',
    tab: 'products',
  },
  {
    id: 'prod-3',
    category: 'Product',
    title: 'Premium Sri Yantra (SKU: RD-YA-021)',
    subtitle: 'Price: ₹2,499 • Stock: 5 (Low Stock alert) • 15% Discount',
    badge: 'Low Stock',
    icon: '☸️',
    tab: 'products',
  },
  {
    id: 'prod-4',
    category: 'Product',
    title: 'Amethyst Crystal (SKU: RD-CR-043)',
    subtitle: 'Price: ₹1,799 • Stock: 32 • Crystals category',
    badge: 'Live',
    icon: '💎',
    tab: 'products',
  },
  {
    id: 'prod-5',
    category: 'Product',
    title: 'Complete Puja Samagri Kit (SKU: RD-PS-030)',
    subtitle: 'Price: ₹599 • Stock: 0 • Needs Replenishment',
    badge: 'Out of Stock',
    icon: '📦',
    tab: 'products',
  },

  // PUJA OFFERINGS
  {
    id: 'puja-1',
    category: 'Puja',
    title: 'Special Blessings Puja (PUJ-1042)',
    subtitle: 'Starts: ₹799 • Next slot: 02 Nov 10:30 • 31 bookings',
    badge: 'Published',
    icon: '🪔',
    tab: 'online_puja',
    subView: 'catalogue',
  },
  {
    id: 'puja-2',
    category: 'Puja',
    title: 'Navagraha Shanti Puja (PUJ-1021)',
    subtitle: 'Starts: ₹1,299 • Next slot: 03 Nov 07:00 • 18 bookings',
    badge: 'Featured',
    icon: '🪐',
    tab: 'online_puja',
    subView: 'catalogue',
  },
  {
    id: 'puja-3',
    category: 'Puja',
    title: 'Prosperity Sankalp Puja (PUJ-1037)',
    subtitle: 'Starts: ₹999 • Next slot: 04 Nov 18:00 • 10 bookings',
    badge: 'Scheduled',
    icon: '🪙',
    tab: 'online_puja',
    subView: 'catalogue',
  },
  {
    id: 'puja-4',
    category: 'Puja',
    title: 'Wellbeing Archana (PUJ-1018)',
    subtitle: 'Starts: ₹699 • Awaiting completion • 0 bookings',
    badge: 'Draft',
    icon: '🌿',
    tab: 'online_puja',
    subView: 'catalogue',
  },
  {
    id: 'puja-5',
    category: 'Puja',
    title: 'Family Harmony Puja (PUJ-1029)',
    subtitle: 'Starts: ₹1,599 • Next slot: 05 Nov 08:15 • 27 bookings',
    badge: 'Published',
    icon: '🙏',
    tab: 'online_puja',
    subView: 'catalogue',
  },

  // PANDITS & ASTROLOGERS
  {
    id: 'pandit-1',
    category: 'Pandit',
    title: 'Pandit Sample A (PD-0083)',
    subtitle: 'WhatsApp: +91 9XXXX 33102 • 2 linked temples • 14 assignments',
    badge: 'Approved',
    icon: '👤',
    tab: 'pandits_temples',
    subView: 'directory',
  },
  {
    id: 'pandit-2',
    category: 'Pandit',
    title: 'Pandit Sample B (PD-0084)',
    subtitle: 'WhatsApp: +91 9XXXX 49211 • KYC Awaiting Review • Bank doc required',
    badge: 'Review Required',
    icon: '👤',
    tab: 'pandits_temples',
    subView: 'verification',
  },
  {
    id: 'astro-1',
    category: 'Astrologer',
    title: 'Acharya Somesh (Verified Astrologer)',
    subtitle: '18 yrs exp • Hindi, Bengali, English • ₹20/min • 4.9 rating',
    badge: 'Online',
    icon: '🔮',
    tab: 'astrologers',
  },
  {
    id: 'astro-2',
    category: 'Astrologer',
    title: 'Jyotish Nandita (Love & Marriage Specialist)',
    subtitle: '12 yrs exp • Matchmaking & Kundli Milan • ₹18/min',
    badge: 'Verified',
    icon: '🔮',
    tab: 'astrologers',
  },
];

interface GlobalSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (tab: AdminTab, subView?: string) => void;
}

export const GlobalSearchModal: React.FC<GlobalSearchModalProps> = ({
  isOpen,
  onClose,
  onNavigate,
}) => {
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
      setSelectedIndex(0);
    } else {
      setQuery('');
    }
  }, [isOpen]);

  const categories = ['All', 'Screen', 'Order', 'Product', 'Puja', 'Pandit', 'Astrologer'];

  const filteredResults = SEARCH_DATABASE.filter((item) => {
    const matchesCat = selectedCategory === 'All' || item.category === selectedCategory;
    if (!matchesCat) return false;
    if (!query.trim()) return true;

    const q = query.toLowerCase();
    return (
      item.title.toLowerCase().includes(q) ||
      item.subtitle.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q) ||
      (item.badge && item.badge.toLowerCase().includes(q))
    );
  });

  const handleSelect = (item: SearchItem) => {
    onNavigate(item.tab, item.subView);
    onClose();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev < filteredResults.length - 1 ? prev + 1 : prev));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev > 0 ? prev - 1 : 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filteredResults[selectedIndex]) {
        handleSelect(filteredResults[selectedIndex]);
      }
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="global-search-backdrop"
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(23, 7, 14, 0.65)',
        backdropFilter: 'blur(4px)',
        zIndex: 9999,
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'center',
        paddingTop: '80px',
      }}
    >
      <div
        className="global-search-modal-box"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
        style={{
          width: '640px',
          maxWidth: '92vw',
          backgroundColor: '#FFFFFF',
          borderRadius: '12px',
          boxShadow: '0 20px 50px rgba(0, 0, 0, 0.35)',
          border: '1px solid #EAE5DC',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          maxHeight: '80vh',
        }}
      >
        {/* Search Input Bar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            padding: '1rem 1.25rem',
            borderBottom: '1px solid #F1EBE1',
            gap: '0.75rem',
          }}
        >
          <span style={{ fontSize: '1.25rem', color: '#C2410C' }}>🔍</span>
          <input
            ref={inputRef}
            type="text"
            placeholder="Search screens, orders, pujas, products, pandits, astrologers..."
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            style={{
              flex: 1,
              border: 'none',
              outline: 'none',
              fontSize: '1rem',
              color: '#1E293B',
              backgroundColor: 'transparent',
              fontFamily: 'inherit',
            }}
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              style={{
                border: 'none',
                background: '#F1F5F9',
                borderRadius: '50%',
                width: '22px',
                height: '22px',
                fontSize: '0.75rem',
                cursor: 'pointer',
                color: '#64748B',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              ✕
            </button>
          )}
          <kbd
            style={{
              fontSize: '0.72rem',
              fontWeight: 700,
              backgroundColor: '#FAF5EE',
              color: '#8C7B83',
              padding: '0.2rem 0.5rem',
              borderRadius: '4px',
              border: '1px solid #EAE5DC',
            }}
          >
            ESC
          </kbd>
        </div>

        {/* Category Pills Strip */}
        <div
          style={{
            display: 'flex',
            gap: '0.5rem',
            padding: '0.65rem 1.25rem',
            backgroundColor: '#FAF8F5',
            borderBottom: '1px solid #F1EBE1',
            overflowX: 'auto',
          }}
        >
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => {
                setSelectedCategory(cat);
                setSelectedIndex(0);
              }}
              style={{
                padding: '0.25rem 0.75rem',
                borderRadius: '16px',
                border: selectedCategory === cat ? '1px solid #C2410C' : '1px solid #E2E8F0',
                backgroundColor: selectedCategory === cat ? '#FFF7ED' : '#FFFFFF',
                color: selectedCategory === cat ? '#C2410C' : '#64748B',
                fontSize: '0.75rem',
                fontWeight: selectedCategory === cat ? 700 : 500,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                transition: 'all 0.15s ease',
              }}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Search Results List */}
        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: '0.5rem',
          }}
        >
          {filteredResults.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2.5rem 1rem', color: '#94A3B8' }}>
              <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>🍃</div>
              <div style={{ fontWeight: 600, color: '#475569' }}>No matching records found</div>
              <div style={{ fontSize: '0.8rem', marginTop: '4px' }}>
                Try searching by SKU, Order ID, Pandit name, or puja title.
              </div>
            </div>
          ) : (
            filteredResults.map((item, idx) => {
              const isSelected = selectedIndex === idx;
              return (
                <div
                  key={item.id}
                  onClick={() => handleSelect(item)}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    padding: '0.65rem 0.85rem',
                    borderRadius: '8px',
                    backgroundColor: isSelected ? '#FAF5EE' : 'transparent',
                    cursor: 'pointer',
                    gap: '0.75rem',
                    border: isSelected ? '1px solid #FDBA74' : '1px solid transparent',
                    transition: 'all 0.1s ease',
                  }}
                >
                  <div
                    style={{
                      width: '34px',
                      height: '34px',
                      borderRadius: '8px',
                      backgroundColor: isSelected ? '#FFF' : '#F8FAFC',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '1.1rem',
                      border: '1px solid #E2E8F0',
                      flexShrink: 0,
                    }}
                  >
                    {item.icon}
                  </div>

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <span
                        style={{
                          fontWeight: 600,
                          fontSize: '0.88rem',
                          color: '#1E293B',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {item.title}
                      </span>
                      {item.badge && (
                        <span
                          className="status-pill status-ready"
                          style={{
                            fontSize: '0.68rem',
                            padding: '0.1rem 0.45rem',
                            flexShrink: 0,
                          }}
                        >
                          {item.badge}
                        </span>
                      )}
                    </div>
                    <div
                      style={{
                        fontSize: '0.78rem',
                        color: '#64748B',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        marginTop: '2px',
                      }}
                    >
                      {item.subtitle}
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                    <span
                      style={{
                        fontSize: '0.68rem',
                        fontWeight: 600,
                        padding: '0.15rem 0.45rem',
                        borderRadius: '4px',
                        backgroundColor: '#F1F5F9',
                        color: '#64748B',
                      }}
                    >
                      {item.category}
                    </span>
                    {isSelected && (
                      <span style={{ fontSize: '0.75rem', color: '#C2410C', fontWeight: 700 }}>
                        ↵
                      </span>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Modal Footer Key Navigation Info */}
        <div
          style={{
            padding: '0.65rem 1.25rem',
            backgroundColor: '#FAF8F5',
            borderTop: '1px solid #F1EBE1',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: '0.72rem',
            color: '#64748B',
          }}
        >
          <div style={{ display: 'flex', gap: '1rem' }}>
            <span><kbd style={{ padding: '0.1rem 0.35rem', backgroundColor: '#FFF', border: '1px solid #E2E8F0', borderRadius: '3px' }}>↑</kbd> <kbd style={{ padding: '0.1rem 0.35rem', backgroundColor: '#FFF', border: '1px solid #E2E8F0', borderRadius: '3px' }}>↓</kbd> to navigate</span>
            <span><kbd style={{ padding: '0.1rem 0.35rem', backgroundColor: '#FFF', border: '1px solid #E2E8F0', borderRadius: '3px' }}>↵</kbd> to select</span>
            <span><kbd style={{ padding: '0.1rem 0.35rem', backgroundColor: '#FFF', border: '1px solid #E2E8F0', borderRadius: '3px' }}>ESC</kbd> to close</span>
          </div>
          <span style={{ color: '#C2410C', fontWeight: 600 }}>Rudhvi Global Index</span>
        </div>
      </div>
    </div>
  );
};

export default GlobalSearchModal;
