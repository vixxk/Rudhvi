import React, { useState, useEffect, useRef } from 'react';
import { AdminTab } from './Sidebar';
import {
  getAdminOrdersOverview,
  getProductInventory,
  getAdminPujaCatalogue,
  getAdminAstrologers,
  getPanditsDirectory,
} from '../api/client';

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

const STATIC_SCREEN_ITEMS: SearchItem[] = [
  {
    id: 'screen-overview',
    category: 'Screen',
    title: 'Operations Dashboard (Overview)',
    subtitle: 'Revenue trends, service activity & action queue',
    icon: '📊',
    tab: 'overview',
  },
  {
    id: 'screen-puja-cat',
    category: 'Screen',
    title: 'Online Puja Catalogue',
    subtitle: 'Live offerings, devotee types & slot availability',
    icon: '🪔',
    tab: 'online_puja',
    subView: 'catalogue',
  },
  {
    id: 'screen-puja-create',
    category: 'Screen',
    title: 'Create Online Puja — Details & Media',
    subtitle: 'Customer-facing content, cover image & gallery manager',
    icon: '📝',
    tab: 'online_puja',
    subView: 'details',
  },
  {
    id: 'screen-puja-pricing',
    category: 'Screen',
    title: 'Puja Pricing, Slots & Add-ons',
    subtitle: 'Package pricing tiers, pandit slots & prasad add-ons',
    icon: '⚙️',
    tab: 'online_puja',
    subView: 'pricing',
  },
  {
    id: 'screen-puja-workflow',
    category: 'Screen',
    title: 'Puja Booking — Operational Workflow',
    subtitle: 'Sankalp details, gateway verification & fulfilment',
    icon: '📜',
    tab: 'orders_bookings',
    subView: 'workflow',
  },
  {
    id: 'screen-products-inv',
    category: 'Screen',
    title: 'Physical Product Inventory',
    subtitle: 'Spiritual products catalogue, stock alerts & pricing',
    icon: '📦',
    tab: 'products',
  },
  {
    id: 'screen-products-disc',
    category: 'Screen',
    title: 'Product Discounts & Sharing',
    subtitle: 'Promotional discount rules & product pricing editor',
    icon: '🏷️',
    tab: 'products',
  },
  {
    id: 'screen-orders-unified',
    category: 'Screen',
    title: 'Orders & Bookings Overview',
    subtitle: 'All product orders and online puja bookings from database',
    icon: '📋',
    tab: 'orders_bookings',
    subView: 'overview',
  },
  {
    id: 'screen-product-shipping',
    category: 'Screen',
    title: 'Product Order & Shipping Workflow',
    subtitle: 'Packing status, courier partner & AWB dispatch tracking',
    icon: '🚚',
    tab: 'orders_bookings',
    subView: 'workflow',
  },
  {
    id: 'screen-banners',
    category: 'Screen',
    title: 'Homepage Banners & Ribbon Manager',
    subtitle: 'Hero banners, crop/upload & placement manager',
    icon: '🖼️',
    tab: 'promotions',
    subView: 'banners',
  },
  {
    id: 'screen-coupons',
    category: 'Screen',
    title: 'Homepage Sections, Offers & Coupons',
    subtitle: 'Section toggles and active coupon rules',
    icon: '🎟️',
    tab: 'promotions',
    subView: 'sections_coupons',
  },
  {
    id: 'screen-astrologers',
    category: 'Screen',
    title: 'Astrologers Management & KYC',
    subtitle: 'Acharya applicants, calling rates & approvals',
    icon: '🔮',
    tab: 'astrologers',
  },
  {
    id: 'screen-calls',
    category: 'Screen',
    title: 'Call Consultations (Audio & Video)',
    subtitle: 'Agora RTC audio & video call logs, durations, and billing',
    icon: '📞',
    tab: 'consultations',
  },
  {
    id: 'screen-chats',
    category: 'Screen',
    title: 'Chat Consultations & Transcripts',
    subtitle: 'Live chat sessions and full message conversation transcripts',
    icon: '💬',
    tab: 'chats',
  },
  {
    id: 'screen-transactions',
    category: 'Screen',
    title: 'Daily Financial Transactions',
    subtitle: 'Escrow payouts, gateway reconciliations & devotee receipts',
    icon: '💳',
    tab: 'transactions',
  },
  {
    id: 'screen-abandoned',
    category: 'Screen',
    title: 'Abandoned Cart Recovery',
    subtitle: 'Unconverted devotee carts & reminder triggers',
    icon: '🛒',
    tab: 'abandoned_carts',
  },
  {
    id: 'screen-users',
    category: 'Screen',
    title: 'Devotees',
    subtitle: 'Customer profiles, wallet balances, activity & status controls',
    icon: '👥',
    tab: 'users',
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
  const [liveDbItems, setLiveDbItems] = useState<SearchItem[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) {
      setQuery('');
      return;
    }

    setTimeout(() => inputRef.current?.focus(), 50);
    setSelectedIndex(0);

    let active = true;
    async function loadLiveRecords() {
      try {
        const [ordersRes, invRes, pujaRes, astroRes, panditRes] = await Promise.all([
          getAdminOrdersOverview().catch(() => null),
          getProductInventory().catch(() => null),
          getAdminPujaCatalogue().catch(() => null),
          getAdminAstrologers().catch(() => null),
          getPanditsDirectory().catch(() => null),
        ]);
        if (!active) return;

        const dynamic: SearchItem[] = [];

        if (Array.isArray(ordersRes?.data?.orders)) {
          for (const o of ordersRes.data.orders.slice(0, 25)) {
            dynamic.push({
              id: `order-${o.id}`,
              category: 'Order',
              title: `${o.orderType}: ${o.id}`,
              subtitle: `${o.customer} • ${o.itemService} • ${o.total} • ${o.fulfilment}`,
              badge: o.fulfilment,
              icon: o.workflowType === 'puja' ? '🪔' : '📦',
              tab: 'orders_bookings',
              subView: 'workflow',
            });
          }
        }

        if (Array.isArray(invRes?.data?.items)) {
          for (const p of invRes.data.items.slice(0, 25)) {
            dynamic.push({
              id: `prod-${p.id}`,
              category: 'Product',
              title: `${p.name}${p.sku ? ` (SKU: ${p.sku})` : ''}`,
              subtitle: `Price: ₹${p.price} • Stock: ${p.stock} • Discount: ${p.discount}`,
              badge: p.status,
              icon: '📿',
              tab: 'products',
            });
          }
        }

        if (Array.isArray(pujaRes?.data?.pujas)) {
          for (const puj of pujaRes.data.pujas.slice(0, 25)) {
            dynamic.push({
              id: `puja-${puj.id}`,
              category: 'Puja',
              title: `${puj.title} (${puj.id})`,
              subtitle: `Starts: ₹${puj.startsFrom || 0} • ${puj.nextSlot || ''} • ${puj.bookings || 0} bookings`,
              badge: puj.visibility,
              icon: '🪔',
              tab: 'online_puja',
              subView: 'catalogue',
            });
          }
        }

        if (Array.isArray(astroRes?.data?.applicants)) {
          for (const a of astroRes.data.applicants.slice(0, 25)) {
            dynamic.push({
              id: `astro-${a.rawId || a.id}`,
              category: 'Astrologer',
              title: `${a.displayName || a.name} (${a.id})`,
              subtitle: `${a.specialisation || 'Astrologer'} • ${a.languages || ''} • Chat ₹${a.pricing?.chatRate ?? 0}/min`,
              badge: a.applicationStatus,
              icon: '🔮',
              tab: 'astrologers',
            });
          }
        }

        if (Array.isArray(panditRes?.data?.pandits)) {
          for (const pd of panditRes.data.pandits.slice(0, 25)) {
            dynamic.push({
              id: `pandit-${pd.rawId || pd.id}`,
              category: 'Pandit',
              title: `${pd.name} (${pd.id})`,
              subtitle: `${pd.linkedTemples || ''} • ${pd.activeServices || ''}`,
              badge: pd.kycStatus,
              icon: '🙏',
              tab: 'online_puja',
            });
          }
        }

        setLiveDbItems(dynamic);
      } catch {
        if (active) setLiveDbItems([]);
      }
    }

    loadLiveRecords();
    return () => {
      active = false;
    };
  }, [isOpen]);

  const categories = ['All', 'Screen', 'Order', 'Product', 'Puja', 'Pandit', 'Astrologer'];
  const searchPool = [...STATIC_SCREEN_ITEMS, ...liveDbItems];

  const filteredResults = searchPool.filter((item) => {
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
