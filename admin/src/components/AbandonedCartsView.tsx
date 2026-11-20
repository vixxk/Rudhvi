import React, { useEffect, useState } from 'react';
import { getAdminAbandonedCarts } from '../api/client';
import { Skeleton, MetricsCardsSkeleton, TableSkeleton } from './common/Skeleton';

interface AbandonedCartItem {
  _id: string;
  userId: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  storeMode: 'puja_samagri' | 'spiritual_store' | 'mixed';
  items: Array<{
    productId: string;
    title: string;
    price: number;
    quantity: number;
    category?: string;
    imageUrl?: string;
  }>;
  itemCount: number;
  totalAmount: number;
  convertedToOrder: boolean;
  lastActiveAt: string | Date;
  status: 'active' | 'converted' | 'abandoned';
  notes?: string;
}

interface CartMetrics {
  totalAbandonedCarts: number;
  totalLostValue: number;
  samagriCartsCount: number;
  spiritualStoreCartsCount: number;
}

export const AbandonedCartsView: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [carts, setCarts] = useState<AbandonedCartItem[]>([]);
  const [metrics, setMetrics] = useState<CartMetrics>({
    totalAbandonedCarts: 0,
    totalLostValue: 0,
    samagriCartsCount: 0,
    spiritualStoreCartsCount: 0,
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [storeFilter, setStoreFilter] = useState<'All' | 'puja_samagri' | 'spiritual_store' | 'mixed'>('All');
  const [selectedCart, setSelectedCart] = useState<AbandonedCartItem | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [expandedCartIds, setExpandedCartIds] = useState<Record<string, boolean>>({});

  const toggleExpandCart = (cartId: string) => {
    setExpandedCartIds((prev) => ({ ...prev, [cartId]: !prev[cartId] }));
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const loadData = async () => {
    try {
      setLoading(true);
      const res = await getAdminAbandonedCarts();
      if (res?.data?.metrics) setMetrics(res.data.metrics);
      if (Array.isArray(res?.data?.carts)) {
        const sortedCarts = [...res.data.carts].sort(
          (a, b) =>
            new Date(b.lastActiveAt || b.updatedAt || b.createdAt || 0).getTime() -
            new Date(a.lastActiveAt || a.updatedAt || a.createdAt || 0).getTime()
        );
        setCarts(sortedCarts);
      }
    } catch (err) {
      console.warn('Failed to fetch abandoned carts:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const getTimeAgo = (dateInput: string | Date): string => {
    if (!dateInput) return 'Recently';
    const date = new Date(dateInput);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / (60 * 1000));
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays}d ago`;
  };

  const filteredCarts = carts.filter((c) => {
    const q = searchQuery.toLowerCase();
    const matchesQuery =
      searchQuery === '' ||
      (c.customerName && c.customerName.toLowerCase().includes(q)) ||
      (c.customerPhone && c.customerPhone.toLowerCase().includes(q)) ||
      (c.customerEmail && c.customerEmail.toLowerCase().includes(q)) ||
      (c.userId && c.userId.toLowerCase().includes(q)) ||
      c.items.some((it) => it.title && it.title.toLowerCase().includes(q));

    const matchesStore =
      storeFilter === 'All' ||
      c.storeMode === storeFilter ||
      (storeFilter === 'puja_samagri' && c.storeMode === 'mixed') ||
      (storeFilter === 'spiritual_store' && c.storeMode === 'mixed');

    return matchesQuery && matchesStore;
  });

  if (loading) {
    return (
      <div className="online-puja-view-container" style={{ padding: '1.75rem 2rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.75rem' }}>
          <div style={{ width: '40%' }}>
            <Skeleton width="60%" height="2rem" />
            <Skeleton width="90%" height="1rem" style={{ marginTop: '0.5rem' }} />
          </div>
        </div>
        <MetricsCardsSkeleton count={4} />
        <TableSkeleton rows={6} columns={6} />
      </div>
    );
  }

  return (
    <div className="online-puja-view-container" style={{ padding: '1.75rem 2rem' }}>
      {toastMessage && (
        <div
          style={{
            position: 'fixed',
            top: '20px',
            right: '20px',
            zIndex: 9999,
            backgroundColor: '#15803D',
            color: '#FFFFFF',
            padding: '12px 20px',
            borderRadius: '8px',
            boxShadow: '0 4px 14px rgba(0,0,0,0.18)',
            fontWeight: 600,
            fontSize: '0.88rem',
          }}
        >
          {toastMessage}
        </div>
      )}

      {/* Header */}
      <div className="view-title-header" style={{ marginBottom: '1.75rem' }}>
        <div>
          <h1 className="view-main-title">Abandoned Carts — Devotee Recovery</h1>
          <p className="view-main-subtitle">
            Devotees who added Puja Samagri or Spiritual Store items but did not complete checkout.
          </p>
        </div>
        <div className="title-actions">
          <button
            className="secondary-outline-btn"
            onClick={loadData}
            title="Refresh abandoned cart queue"
          >
            ↻ Refresh Queue
          </button>
        </div>
      </div>

      {/* 4 Metric Top Cards */}
      <div className="overview-metrics-grid" style={{ marginBottom: '1.5rem' }}>
        <div
          className="dashboard-card metric-box"
          style={{ cursor: 'pointer', border: storeFilter === 'All' ? '2px solid #EA580C' : undefined }}
          onClick={() => setStoreFilter('All')}
        >
          <div className="metric-num" style={{ color: '#EA580C' }}>{metrics.totalAbandonedCarts}</div>
          <div className="font-semibold text-dark">Unconverted Carts</div>
          <div className="text-muted" style={{ fontSize: '0.75rem' }}>Awaiting order completion</div>
        </div>

        <div className="dashboard-card metric-box">
          <div className="metric-num" style={{ color: '#0F172A' }}>
            ₹{metrics.totalLostValue.toLocaleString('en-IN')}
          </div>
          <div className="font-semibold text-dark">Recoverable Value</div>
          <div className="text-muted" style={{ fontSize: '0.75rem' }}>Total cart value paused</div>
        </div>

        <div
          className="dashboard-card metric-box"
          style={{ cursor: 'pointer', border: storeFilter === 'puja_samagri' ? '2px solid #D97706' : undefined }}
          onClick={() => setStoreFilter('puja_samagri')}
        >
          <div className="metric-num" style={{ color: '#D97706' }}>{metrics.samagriCartsCount}</div>
          <div className="font-semibold text-dark">Puja Samagri Carts</div>
          <div className="text-muted" style={{ fontSize: '0.75rem' }}>Havan kits, diyas, samidha</div>
        </div>

        <div
          className="dashboard-card metric-box"
          style={{ cursor: 'pointer', border: storeFilter === 'spiritual_store' ? '2px solid #7C3AED' : undefined }}
          onClick={() => setStoreFilter('spiritual_store')}
        >
          <div className="metric-num" style={{ color: '#7C3AED' }}>{metrics.spiritualStoreCartsCount}</div>
          <div className="font-semibold text-dark">Spiritual Store Carts</div>
          <div className="text-muted" style={{ fontSize: '0.75rem' }}>Rudraksha, malas, crystals</div>
        </div>
      </div>

      {/* Main Table Card */}
      <div className="dashboard-card">
        {/* Filters */}
        <div
          className="inventory-filter-bar"
          style={{ display: 'flex', gap: '0.75rem', marginBottom: '1.25rem', flexWrap: 'wrap', alignItems: 'center' }}
        >
          <div className="search-globally-box" style={{ flex: 1, minWidth: '240px' }}>
            <span className="search-icon">🔍</span>
            <input
              type="text"
              placeholder="Search devotee name, phone, email or product in cart..."
              className="search-globally-input"
              style={{ width: '100%' }}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <select
            className="filter-select-input"
            value={storeFilter}
            onChange={(e) => setStoreFilter(e.target.value as any)}
          >
            <option value="All">All Store Types</option>
            <option value="puja_samagri">Puja Samagri</option>
            <option value="spiritual_store">Spiritual Store</option>
            <option value="mixed">Mixed Stores</option>
          </select>

          {(searchQuery || storeFilter !== 'All') && (
            <button
              className="secondary-outline-btn"
              style={{ padding: '0.45rem 0.8rem', fontSize: '0.8rem' }}
              onClick={() => {
                setSearchQuery('');
                setStoreFilter('All');
              }}
            >
              Reset ✕
            </button>
          )}
        </div>

        {/* Table */}
        <div className="table-responsive-wrapper">
          <table className="admin-data-table">
            <thead>
              <tr>
                <th>DEVOTEE USER INFO</th>
                <th>ITEMS IN CART</th>
                <th>STORE CATEGORY</th>
                <th>CART VALUE</th>
                <th>LAST ACTIVE</th>
                <th style={{ textAlign: 'right' }}>RECOVERY ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {filteredCarts.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '3rem', color: '#64748B' }}>
                    No abandoned carts found matching the current search & filters.
                  </td>
                </tr>
              ) : (
                filteredCarts.map((cart) => {
                  const rawPhone = (cart.customerPhone || '').replace(/\D/g, '');
                  const waPhone = rawPhone.length === 10 ? `91${rawPhone}` : rawPhone;
                  const itemSummary = cart.items.map((i) => `${i.title} ×${i.quantity}`).join(', ');
                  const waMessage = encodeURIComponent(
                    `Namaste ${cart.customerName || 'Devotee'}, we noticed you left sacred items in your cart on Rudhvi (${itemSummary}). Would you like assistance to complete your order? Pranam!`
                  );
                  const waUrl = `https://wa.me/${waPhone}?text=${waMessage}`;

                  return (
                    <tr key={cart._id}>
                      {/* Customer Info */}
                      <td>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                          <span style={{ fontWeight: 600, color: '#0F172A', fontSize: '0.9rem' }}>
                            {cart.customerName || 'Devotee Customer'}
                          </span>
                          <span style={{ fontSize: '0.78rem', color: '#64748B' }}>
                            📞 {cart.customerPhone || 'Phone not provided'}
                          </span>
                          {cart.customerEmail ? (
                            <span style={{ fontSize: '0.74rem', color: '#94A3B8' }}>
                              ✉️ {cart.customerEmail}
                            </span>
                          ) : null}
                          <span style={{ fontSize: '0.7rem', color: '#CBD5E1' }}>
                            ID: {cart.userId}
                          </span>
                        </div>
                      </td>

                      {/* Items */}
                      <td style={{ maxWidth: '300px' }}>
                        {(() => {
                          const isExpanded = Boolean(expandedCartIds[cart._id]);
                          const displayedItems = isExpanded ? cart.items : cart.items.slice(0, 2);
                          return (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                              {displayedItems.map((item, idx) => (
                                <div
                                  key={idx}
                                  style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '6px',
                                    fontSize: '0.8rem',
                                    color: '#334155',
                                  }}
                                >
                                  <span
                                    style={{
                                      backgroundColor: '#F1F5F9',
                                      padding: '1px 6px',
                                      borderRadius: '4px',
                                      fontWeight: 600,
                                      fontSize: '0.75rem',
                                    }}
                                  >
                                    {item.quantity}×
                                  </span>
                                  <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '220px' }}>
                                    {item.title}
                                  </span>
                                </div>
                              ))}
                              {cart.items.length > 2 && (
                                <button
                                  type="button"
                                  onClick={() => toggleExpandCart(cart._id)}
                                  style={{
                                    background: 'none',
                                    border: 'none',
                                    padding: '2px 0',
                                    textAlign: 'left',
                                    cursor: 'pointer',
                                    fontSize: '0.74rem',
                                    color: '#EA580C',
                                    fontWeight: 600,
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '3px',
                                  }}
                                >
                                  {isExpanded ? '▲ Show less' : `+ ${cart.items.length - 2} more item(s)`}
                                </button>
                              )}
                            </div>
                          );
                        })()}
                      </td>

                      {/* Store Mode */}
                      <td>
                        <span
                          style={{
                            display: 'inline-block',
                            padding: '3px 9px',
                            borderRadius: '9999px',
                            fontSize: '0.74rem',
                            fontWeight: 600,
                            backgroundColor:
                              cart.storeMode === 'spiritual_store'
                                ? '#EDE9FE'
                                : cart.storeMode === 'mixed'
                                ? '#FEF3C7'
                                : '#FFEDD5',
                            color:
                              cart.storeMode === 'spiritual_store'
                                ? '#6D28D9'
                                : cart.storeMode === 'mixed'
                                ? '#B45309'
                                : '#C2410C',
                          }}
                        >
                          {cart.storeMode === 'spiritual_store'
                            ? '🔮 Spiritual Store'
                            : cart.storeMode === 'mixed'
                            ? '✨ Mixed Stores'
                            : '🪔 Puja Samagri'}
                        </span>
                      </td>

                      {/* Total Amount */}
                      <td>
                        <div style={{ fontWeight: 700, color: '#0F172A', fontSize: '0.92rem' }}>
                          ₹{cart.totalAmount.toLocaleString('en-IN')}
                        </div>
                        <div style={{ fontSize: '0.72rem', color: '#64748B' }}>
                          {cart.itemCount} total unit(s)
                        </div>
                      </td>

                      {/* Last Active */}
                      <td>
                        <div style={{ color: '#0F172A', fontSize: '0.82rem', fontWeight: 500 }}>
                          {getTimeAgo(cart.lastActiveAt)}
                        </div>
                        <div style={{ fontSize: '0.72rem', color: '#94A3B8' }}>
                          {cart.notes ? cart.notes.slice(0, 30) + '...' : 'Awaiting checkout'}
                        </div>
                      </td>

                      {/* Actions */}
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: '0.5rem', alignItems: 'center' }}>
                          <button
                            className="primary-publish-btn"
                            style={{ padding: '4px 10px', fontSize: '0.75rem' }}
                            onClick={() => setSelectedCart(cart)}
                            title="Inspect Cart & Devotee details"
                          >
                            Inspect Cart
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Cart Inspection Modal */}
      {selectedCart && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.55)',
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1.5rem',
          }}
          onClick={() => setSelectedCart(null)}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '16px',
              maxWidth: '600px',
              width: '100%',
              padding: '1.75rem',
              boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1), 0 8px 10px -6px rgba(0,0,0,0.1)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', borderBottom: '1px solid #F1F5F9', paddingBottom: '0.75rem' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.15rem', color: '#0F172A', fontWeight: 700 }}>
                  Abandoned Cart Details
                </h3>
                <span style={{ fontSize: '0.8rem', color: '#64748B' }}>
                  User ID: {selectedCart.userId} • Active {getTimeAgo(selectedCart.lastActiveAt)}
                </span>
              </div>
              <button
                onClick={() => setSelectedCart(null)}
                style={{ background: 'none', border: 'none', fontSize: '1.2rem', cursor: 'pointer', color: '#64748B' }}
              >
                ✕
              </button>
            </div>

            {/* Devotee Info */}
            <div style={{ backgroundColor: '#F8FAFC', padding: '12px 16px', borderRadius: '8px', marginBottom: '1.25rem' }}>
              <div style={{ fontWeight: 600, color: '#0F172A', marginBottom: '4px' }}>
                Devotee: {selectedCart.customerName}
              </div>
              <div style={{ fontSize: '0.82rem', color: '#475569', display: 'flex', gap: '1.5rem', flexWrap: 'wrap' }}>
                <span>📞 Phone: {selectedCart.customerPhone || 'Not provided'}</span>
                {selectedCart.customerEmail ? <span>✉️ Email: {selectedCart.customerEmail}</span> : null}
              </div>
            </div>

            {/* Items List */}
            <h4 style={{ margin: '0 0 0.5rem 0', fontSize: '0.9rem', color: '#334155', fontWeight: 600 }}>
              Items in Cart ({selectedCart.itemCount} unit(s)):
            </h4>
            <div style={{ maxHeight: '220px', overflowY: 'auto', marginBottom: '1.25rem', border: '1px solid #E2E8F0', borderRadius: '8px' }}>
              {selectedCart.items.map((item, idx) => (
                <div
                  key={idx}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '10px 14px',
                    borderBottom: idx !== selectedCart.items.length - 1 ? '1px solid #F1F5F9' : undefined,
                  }}
                >
                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                    <span style={{ fontWeight: 600, color: '#0F172A', fontSize: '0.85rem' }}>
                      {item.title}
                    </span>
                    <span style={{ fontSize: '0.74rem', color: '#64748B' }}>
                      Category: {item.category || selectedCart.storeMode} • Unit Price: ₹{item.price}
                    </span>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <span style={{ fontWeight: 700, color: '#0F172A', fontSize: '0.88rem' }}>
                      ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                    </span>
                    <div style={{ fontSize: '0.74rem', color: '#64748B' }}>
                      Qty: {item.quantity}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Total Footer */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', padding: '10px 0', borderTop: '1px solid #F1F5F9' }}>
              <span style={{ fontWeight: 600, color: '#475569' }}>Total Cart Value:</span>
              <span style={{ fontWeight: 800, fontSize: '1.15rem', color: '#EA580C' }}>
                ₹{selectedCart.totalAmount.toLocaleString('en-IN')}
              </span>
            </div>

            {/* Actions */}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
              <button
                className="secondary-outline-btn"
                onClick={() => setSelectedCart(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AbandonedCartsView;

