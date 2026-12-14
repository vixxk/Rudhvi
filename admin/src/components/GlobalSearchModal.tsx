import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { AdminTab } from './Sidebar';
import { globalSearchAdminApi } from '../api/client';

export type SearchFilterCategory =
  | 'Screen'
  | 'Order'
  | 'Product'
  | 'Puja'
  | 'Devotee'
  | 'Astrologer'
  | 'Offers';

export interface SearchItem {
  id: string;
  rawId?: string;
  filterCategory: SearchFilterCategory;
  displayTag: string;
  title: string;
  subtitle: string;
  badge?: string;
  icon: string;
  targetPath: string;
  focusId?: string;
  focusSubType?: string;
  focusState?: Record<string, any>;
  score?: number;
  createdAtMs?: number;
}

const STATIC_SCREEN_ITEMS: SearchItem[] = [
  {
    id: 'screen-overview',
    filterCategory: 'Screen',
    displayTag: 'Screen',
    title: 'Operations Dashboard (Overview)',
    subtitle: 'Revenue trends, service activity & action queue',
    icon: '📊',
    targetPath: '/',
  },
  {
    id: 'screen-online-puja',
    filterCategory: 'Screen',
    displayTag: 'Screen',
    title: 'Online Puja Catalogue',
    subtitle: 'Manage pujas, featured items, packages & pricing',
    icon: '🪔',
    targetPath: '/online-puja',
  },
  {
    id: 'screen-puja-create',
    filterCategory: 'Screen',
    displayTag: 'Screen',
    title: 'Create / Edit Online Puja',
    subtitle: 'Puja details, media, package pricing overrides & reordering',
    icon: '📝',
    targetPath: '/online-puja/create',
  },
  {
    id: 'screen-puja-categories',
    filterCategory: 'Screen',
    displayTag: 'Screen',
    title: 'Puja Categories',
    subtitle: 'Manage categories shown in Online Puja storefront',
    icon: '🗂️',
    targetPath: '/online-puja/categories',
  },
  {
    id: 'screen-puja-packages',
    filterCategory: 'Screen',
    displayTag: 'Screen',
    title: 'Puja Packages',
    subtitle: 'Reusable puja packages and devotee tiers',
    icon: '🎁',
    targetPath: '/online-puja/packages',
  },
  {
    id: 'screen-puja-addons',
    filterCategory: 'Screen',
    displayTag: 'Screen',
    title: 'Puja Add-Ons & Prasad Combos',
    subtitle: 'Manage optional prasad, bhog & seva add-ons',
    icon: '🥥',
    targetPath: '/online-puja/add-ons',
  },
  {
    id: 'screen-puja-settings',
    filterCategory: 'Screen',
    displayTag: 'Screen',
    title: 'Online Puja Settings',
    subtitle: 'Default support contact, policies & puja settings',
    icon: '⚙️',
    targetPath: '/online-puja/settings',
  },
  {
    id: 'screen-chadhava',
    filterCategory: 'Screen',
    displayTag: 'Screen',
    title: 'Chadhava Catalogue',
    subtitle: 'Chadhava offerings, recurring subscriptions & temples',
    icon: '🌺',
    targetPath: '/chadhava',
  },
  {
    id: 'screen-chadhava-create',
    filterCategory: 'Screen',
    displayTag: 'Screen',
    title: 'Create / Edit Chadhava',
    subtitle: 'Add temple offerings, recurring plans & one-time options',
    icon: '🌸',
    targetPath: '/chadhava/create',
  },
  {
    id: 'screen-chadhava-categories',
    filterCategory: 'Screen',
    displayTag: 'Screen',
    title: 'Chadhava Categories',
    subtitle: 'Manage Chadhava categories and sort order',
    icon: '🗂️',
    targetPath: '/chadhava/categories',
  },
  {
    id: 'screen-chadhava-settings',
    filterCategory: 'Screen',
    displayTag: 'Screen',
    title: 'Chadhava Settings',
    subtitle: 'Configure Chadhava offering settings',
    icon: '⚙️',
    targetPath: '/chadhava/settings',
  },
  {
    id: 'screen-puja-samagri',
    filterCategory: 'Screen',
    displayTag: 'Screen',
    title: 'Puja Samagri Inventory',
    subtitle: 'Samagri kits, havan, brass diyas, stock & pricing',
    icon: '📦',
    targetPath: '/puja-samagri',
  },
  {
    id: 'screen-spiritual-store',
    filterCategory: 'Screen',
    displayTag: 'Screen',
    title: 'Spiritual Store Inventory',
    subtitle: 'Rudraksha, bracelets, crystals, gemstones & yantras',
    icon: '💎',
    targetPath: '/spiritual-store',
  },
  {
    id: 'screen-store-categories',
    filterCategory: 'Screen',
    displayTag: 'Screen',
    title: 'Store Categories & App Visibility',
    subtitle: 'Create categories, change category images & edit products',
    icon: '🏷️',
    targetPath: '/store-categories',
  },
  {
    id: 'screen-store-settings',
    filterCategory: 'Screen',
    displayTag: 'Screen',
    title: 'Store Settings & PIN Rules',
    subtitle: 'Delivery PIN codes, trust cards & shipping settings',
    icon: '🛡️',
    targetPath: '/store-settings',
  },
  {
    id: 'screen-coupons',
    filterCategory: 'Screen',
    displayTag: 'Screen',
    title: 'Coupons & Promo Codes',
    subtitle: 'Discount codes, free shipping, BOGO & eligibility rules',
    icon: '🎟️',
    targetPath: '/coupons',
  },
  {
    id: 'screen-products-disc',
    filterCategory: 'Screen',
    displayTag: 'Screen',
    title: 'Product Discounts & Pricing',
    subtitle: 'Manage product discounts & offer badges',
    icon: '🏷️',
    targetPath: '/puja-samagri/discounts',
  },
  {
    id: 'screen-orders-unified',
    filterCategory: 'Screen',
    displayTag: 'Screen',
    title: 'Orders & Bookings Overview',
    subtitle: 'All store product orders, online puja & chadhava bookings',
    icon: '📋',
    targetPath: '/orders',
  },
  {
    id: 'screen-order-workflow',
    filterCategory: 'Screen',
    displayTag: 'Screen',
    title: 'Fulfilment & Packing Slip Workflow',
    subtitle: 'Packing slips, AWB tracking, sankalp proof & shipping',
    icon: '🚚',
    targetPath: '/orders/workflow',
  },
  {
    id: 'screen-transactions',
    filterCategory: 'Screen',
    displayTag: 'Screen',
    title: 'Daily Financial Transactions',
    subtitle: 'Product orders, puja bookings, wallet & consultation ledger',
    icon: '💳',
    targetPath: '/transactions',
  },
  {
    id: 'screen-abandoned',
    filterCategory: 'Screen',
    displayTag: 'Screen',
    title: 'Abandoned Cart Recovery',
    subtitle: 'Unconverted devotee carts & reminder triggers',
    icon: '🛒',
    targetPath: '/abandoned-carts',
  },
  {
    id: 'screen-users',
    filterCategory: 'Screen',
    displayTag: 'Screen',
    title: 'Devotees Directory',
    subtitle: 'User accounts, wallet balance, gotra & order history',
    icon: '👥',
    targetPath: '/users',
  },
  {
    id: 'screen-astrologers',
    filterCategory: 'Screen',
    displayTag: 'Screen',
    title: 'Astrologers Management & KYC',
    subtitle: 'Acharya applicants, rates, KYC docs & approvals',
    icon: '🔮',
    targetPath: '/astrologers',
  },
  {
    id: 'screen-calls',
    filterCategory: 'Screen',
    displayTag: 'Screen',
    title: 'Call Consultations (Audio & Video)',
    subtitle: 'Agora call sessions, durations & billing history',
    icon: '📞',
    targetPath: '/consultations',
  },
  {
    id: 'screen-chats',
    filterCategory: 'Screen',
    displayTag: 'Screen',
    title: 'Chat Consultations & Transcripts',
    subtitle: 'Live astrology chats and message transcripts',
    icon: '💬',
    targetPath: '/chats',
  },
  {
    id: 'screen-ai-chats',
    filterCategory: 'Screen',
    displayTag: 'Screen',
    title: 'AI Astrology Chats',
    subtitle: 'AI guru sessions, unlock billing & chat history',
    icon: '🤖',
    targetPath: '/ai-chats',
  },
  {
    id: 'screen-palm',
    filterCategory: 'Screen',
    displayTag: 'Screen',
    title: 'Hastarekha Palm Readings',
    subtitle: 'Palm scans, mounts & prediction reports',
    icon: '✋',
    targetPath: '/palm-readings',
  },
  {
    id: 'screen-rashifal',
    filterCategory: 'Screen',
    displayTag: 'Screen',
    title: 'Rashifal & Daily Horoscope',
    subtitle: 'Zodiac predictions and scheduled Rashifal cron',
    icon: '☀️',
    targetPath: '/rashifal',
  },
  {
    id: 'screen-kundlis',
    filterCategory: 'Screen',
    displayTag: 'Screen',
    title: 'User Kundli & Matching Records',
    subtitle: 'Birth charts, janam patrika & guna milan records',
    icon: '📜',
    targetPath: '/kundlis',
  },
  {
    id: 'screen-banners',
    filterCategory: 'Screen',
    displayTag: 'Screen',
    title: 'Promotional Banners',
    subtitle: 'Hero banners, images & deep links',
    icon: '🖼️',
    targetPath: '/promotions',
  },
  {
    id: 'screen-sections',
    filterCategory: 'Screen',
    displayTag: 'Screen',
    title: 'Homepage Sections & Campaigns',
    subtitle: 'Storefront layout toggles & featured campaigns',
    icon: '✨',
    targetPath: '/promotions/sections',
  },
  {
    id: 'screen-feedback',
    filterCategory: 'Screen',
    displayTag: 'Screen',
    title: 'App Feedbacks & Suggestions',
    subtitle: 'Devotee and astrologer feedback inbox & notes',
    icon: '💭',
    targetPath: '/feedback',
  },
];

const CATEGORIES: Array<'All' | SearchFilterCategory> = [
  'All',
  'Screen',
  'Order',
  'Product',
  'Puja',
  'Devotee',
  'Astrologer',
  'Offers',
];

function matchStaticScreenScore(screen: SearchItem, rawQuery: string): number {
  const cleaned = rawQuery
    .trim()
    .replace(/^(?:screen|page)\s*[:#]\s*/i, '')
    .trim();
  if (!cleaned) return 5;
  const tokens = cleaned
    .split(/\s+/)
    .map((t) => t.replace(/^#+/, '').toLowerCase())
    .filter(Boolean);
  if (tokens.length === 0) return 5;

  const title = screen.title.toLowerCase();
  const hay = `${screen.title} ${screen.subtitle} ${screen.targetPath} ${screen.displayTag}`.toLowerCase();

  let score = 0;
  for (const tok of tokens) {
    if (title.startsWith(tok)) score += 60;
    else if (title.includes(tok)) score += 40;
    else if (hay.includes(tok)) score += 20;
    else return 0;
  }
  return score;
}

interface GlobalSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate?: (tab: AdminTab, subView?: string) => void;
}

export const GlobalSearchModal: React.FC<GlobalSearchModalProps> = ({
  isOpen,
  onClose,
}) => {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'All' | SearchFilterCategory>('All');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [liveDbItems, setLiveDbItems] = useState<SearchItem[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const itemRefs = useRef<Array<HTMLDivElement | null>>([]);
  const requestSeqRef = useRef(0);

  useEffect(() => {
    if (!isOpen) {
      setQuery('');
      setSelectedCategory('All');
      setSelectedIndex(0);
      return;
    }

    const focusTimer = window.setTimeout(() => inputRef.current?.focus(), 40);
    return () => window.clearTimeout(focusTimer);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    const seq = ++requestSeqRef.current;
    const delayMs = query.trim() ? 160 : 0;

    const timer = window.setTimeout(async () => {
      try {
        setIsSearching(true);
        const res = await globalSearchAdminApi(query, 'All', 120);
        if (seq !== requestSeqRef.current) return;
        const rows = Array.isArray(res?.data?.results) ? res.data.results : [];
        setLiveDbItems(rows);
      } catch {
        if (seq === requestSeqRef.current) {
          setLiveDbItems([]);
        }
      } finally {
        if (seq === requestSeqRef.current) {
          setIsSearching(false);
        }
      }
    }, delayMs);

    return () => window.clearTimeout(timer);
  }, [isOpen, query]);

  const matchedScreens = useMemo(() => {
    return STATIC_SCREEN_ITEMS.map((item) => ({
      ...item,
      score: matchStaticScreenScore(item, query),
    })).filter((item) => (item.score ?? 0) > 0);
  }, [query]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { All: 0 };
    CATEGORIES.forEach((c) => {
      counts[c] = 0;
    });
    const combined = [...matchedScreens, ...liveDbItems];
    counts.All = combined.length;
    combined.forEach((item) => {
      counts[item.filterCategory] = (counts[item.filterCategory] || 0) + 1;
    });
    return counts;
  }, [matchedScreens, liveDbItems]);

  const filteredResults = useMemo(() => {
    const combined = [...matchedScreens, ...liveDbItems].filter(
      (item) => selectedCategory === 'All' || item.filterCategory === selectedCategory
    );

    if (query.trim()) {
      combined.sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
    } else if (selectedCategory === 'All') {
      // With empty query on All, prioritize quick-jump screens + recent records
      const screens = combined.filter((i) => i.filterCategory === 'Screen').slice(0, 8);
      const records = combined.filter((i) => i.filterCategory !== 'Screen');
      return [...screens, ...records];
    }

    return combined;
  }, [matchedScreens, liveDbItems, selectedCategory, query]);

  useEffect(() => {
    if (!isOpen) return;
    setSelectedIndex((prev) => (prev >= filteredResults.length ? 0 : prev));
  }, [filteredResults.length, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    itemRefs.current[selectedIndex]?.scrollIntoView({ block: 'nearest' });
  }, [selectedIndex, isOpen]);

  const handleSelect = (item: SearchItem) => {
    const params = new URLSearchParams();
    if (item.focusId) params.set('focus', item.focusId);
    if (item.focusSubType) params.set('focusType', item.focusSubType);
    const qs = params.toString();
    const targetUrl = qs ? `${item.targetPath}?${qs}` : item.targetPath;

    navigate(targetUrl, {
      state: {
        ...(item.focusState || {}),
        focusId: item.focusId || '',
        focusSubType: item.focusSubType || '',
        focusTs: Date.now(),
      },
    });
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
      role="dialog"
      aria-modal="true"
      aria-label="Global admin search"
    >
      <div
        className="global-search-modal-box"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        {/* Search Input Bar */}
        <div className="global-search-input-row">
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#C2410C"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ flexShrink: 0 }}
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            ref={inputRef}
            type="text"
            placeholder="Search anything (#ID, SKU, order, booking, devotee, phone, email, puja, coupon)..."
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            className="global-search-modal-input"
          />
          {isSearching && (
            <span style={{ fontSize: '0.72rem', color: '#B45309', fontWeight: 600, flexShrink: 0 }}>
              Searching...
            </span>
          )}
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setSelectedIndex(0);
                inputRef.current?.focus();
              }}
              className="global-search-clear-btn"
              aria-label="Clear search"
            >
              ✕
            </button>
          )}
          <kbd className="global-search-esc-kbd">ESC</kbd>
        </div>

        {/* Category Pills Strip */}
        <div className="global-search-categories-bar">
          {CATEGORIES.map((cat) => (
            <button
              type="button"
              key={cat}
              onClick={() => {
                setSelectedCategory(cat);
                setSelectedIndex(0);
              }}
              className={`global-search-cat-pill${selectedCategory === cat ? ' active' : ''}`}
            >
              <span>{cat}</span>
              <span className="global-search-pill-count">{categoryCounts[cat] ?? 0}</span>
            </button>
          ))}
        </div>

        {/* Search Results List */}
        <div className="global-search-results-list">
          {filteredResults.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2.5rem 1rem', color: '#94A3B8' }}>
              <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>
                {isSearching ? '🔍' : '🍃'}
              </div>
              <div style={{ fontWeight: 600, color: '#475569' }}>
                {isSearching ? 'Searching Rudhvi records...' : 'No matching records found'}
              </div>
              <div style={{ fontSize: '0.8rem', marginTop: '4px' }}>
                Try searching with #ID, ObjectId, SKU, phone number, email, coupon code, or title.
              </div>
            </div>
          ) : (
            filteredResults.map((item, idx) => {
              const isSelected = selectedIndex === idx;
              return (
                <div
                  key={item.id}
                  ref={(el) => {
                    itemRefs.current[idx] = el;
                  }}
                  onClick={() => handleSelect(item)}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  className={`global-search-result-item${isSelected ? ' selected' : ''}`}
                >
                  <div className="global-search-item-icon">{item.icon}</div>

                  <div className="global-search-item-meta">
                    <div className="global-search-item-title-row">
                      <span className="global-search-item-title">{item.title}</span>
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
                    <div className="global-search-item-subtitle">{item.subtitle}</div>
                  </div>

                  <div className="global-search-item-right">
                    <span className="global-search-item-cat-tag">{item.displayTag}</span>
                    {isSelected && (
                      <span style={{ fontSize: '0.78rem', color: '#C2410C', fontWeight: 700 }}>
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
        <div className="global-search-footer">
          <div className="global-search-hints">
            <span>
              <kbd className="global-search-hint-kbd">↑</kbd>{' '}
              <kbd className="global-search-hint-kbd">↓</kbd> to navigate
            </span>
            <span>
              <kbd className="global-search-hint-kbd">↵</kbd> to open &amp; focus
            </span>
            <span>
              <kbd className="global-search-hint-kbd">ESC</kbd> to close
            </span>
          </div>
          <span style={{ color: '#C2410C', fontWeight: 600 }}>Rudhvi Global Index</span>
        </div>
      </div>
    </div>
  );
};

export default GlobalSearchModal;
