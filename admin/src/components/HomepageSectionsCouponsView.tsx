import React, { useState, useEffect, useMemo } from 'react';
import { getHomepageCampaigns, updateHomepageCampaigns } from '../api/client';
import { FormViewSkeleton } from './common/Skeleton';
import { useUnsavedChangesReporter } from './common/UnsavedChangesContext';

export const HomepageSectionsCouponsView: React.FC = () => {
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [sections, setSections] = useState<{ id: number; name: string; enabled: boolean }[]>([]);

  const [couponCode, setCouponCode] = useState('');
  const [offerType, setOfferType] = useState('Flat percentage');
  const [discountValue, setDiscountValue] = useState('');
  const [maxDiscount, setMaxDiscount] = useState('');
  const [minOrder, setMinOrder] = useState('');
  const [redemptionLimit, setRedemptionLimit] = useState('');
  const [validityDates, setValidityDates] = useState('');
  const [eligibleItems, setEligibleItems] = useState('');
  const [campaignActive, setCampaignActive] = useState(true);
  const [allowDiscounted, setAllowDiscounted] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    async function loadCampaigns() {
      try {
        const res = await getHomepageCampaigns();
        if (res?.data?.sections) setSections(res.data.sections);
        if (res?.data?.coupon) {
          const c = res.data.coupon;
          if (c.code) setCouponCode(c.code);
          if (c.offerType) setOfferType(c.offerType);
          if (c.discountValue) setDiscountValue(c.discountValue);
          if (c.maxDiscount) setMaxDiscount(String(c.maxDiscount));
          if (c.minOrder) setMinOrder(String(c.minOrder));
          if (c.redemptionLimit) setRedemptionLimit(c.redemptionLimit);
          if (c.validityDates) setValidityDates(c.validityDates);
          if (c.eligibleItems) setEligibleItems(c.eligibleItems);
          if (c.campaignActive !== undefined) setCampaignActive(c.campaignActive);
          if (c.allowOnDiscounted !== undefined) setAllowDiscounted(c.allowOnDiscounted);
        }
      } catch (err) {
        console.warn('Campaigns API offline fallback:', err);
      } finally {
        setIsLoading(false);
      }
    }
    loadCampaigns();
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const campaignSnapshot = useMemo(
    () => ({
      sections,
      couponCode,
      offerType,
      discountValue,
      maxDiscount,
      minOrder,
      redemptionLimit,
      validityDates,
      eligibleItems,
      campaignActive,
      allowDiscounted,
    }),
    [
      sections,
      couponCode,
      offerType,
      discountValue,
      maxDiscount,
      minOrder,
      redemptionLimit,
      validityDates,
      eligibleItems,
      campaignActive,
      allowDiscounted,
    ]
  );

  const handleSaveCampaigns = async () => {
    try {
      await updateHomepageCampaigns({
        sections,
        coupon: {
          code: couponCode,
          offerType,
          discountValue,
          maxDiscount: Number(maxDiscount),
          minOrder: Number(minOrder),
          redemptionLimit,
          validityDates,
          eligibleItems,
          campaignActive,
          allowOnDiscounted: allowDiscounted,
        },
      });
      markSaved(campaignSnapshot);
      showToast('✓ Homepage merchandising layout and coupon rules published to backend.');
    } catch {
      showToast('✕ Failed to save campaign changes to database.');
    }
  };

  const { markSaved } = useUnsavedChangesReporter({
    id: 'homepage-sections-coupons',
    ready: !isLoading,
    snapshot: campaignSnapshot,
    saveLabel: 'Save Campaigns',
    onSave: handleSaveCampaigns,
    onDiscard: (b) => {
      setSections(b.sections);
      setCouponCode(b.couponCode);
      setOfferType(b.offerType);
      setDiscountValue(b.discountValue);
      setMaxDiscount(b.maxDiscount);
      setMinOrder(b.minOrder);
      setRedemptionLimit(b.redemptionLimit);
      setValidityDates(b.validityDates);
      setEligibleItems(b.eligibleItems);
      setCampaignActive(b.campaignActive);
      setAllowDiscounted(b.allowDiscounted);
    },
  });

  const handleToggleSection = (id: number) => {
    setSections((prev) =>
      prev.map((s) => (s.id === id ? { ...s, enabled: !s.enabled } : s))
    );
  };

  if (isLoading) {
    return (
      <div className="online-puja-view-container" style={{ padding: '1.75rem 2rem' }}>
        <FormViewSkeleton sections={2} />
      </div>
    );
  }

  return (
    <div className="online-puja-view-container">
      {toastMessage && (
        <div className="admin-toast-banner">
          <span className="toast-text">{toastMessage.replace(/^[✓✕✔✖⚠️]\s*/, '')}</span>
        </div>
      )}

      {/* Title Header */}
      <div className="view-title-header">
        <div>
          <h1 className="view-main-title">Homepage Sections, Offers & Coupons</h1>
          <p className="view-main-subtitle">
            Merchandise top six pujas, products and astrologers with controlled promotional rules.
          </p>
        </div>

        <div className="title-actions">
          <button
            className="secondary-outline-btn"
            onClick={() => showToast('Simulating all mobile homepage sections in preview sandbox.')}
          >
            Preview All Sections
          </button>
          <button
            className="primary-publish-btn"
            onClick={handleSaveCampaigns}
          >
            Save Campaigns
          </button>
        </div>
      </div>

      {/* 2-Column Grid */}
      <div className="puja-two-column-grid">
        {/* Left Column: Homepage Section Order */}
        <div className="grid-column">
          <div className="dashboard-card">
            <div className="card-top-header">
              <h2 className="card-heading">Homepage section order</h2>
              <span className="card-tag gold">DRAG TO REORDER</span>
            </div>

            {/* Sections List */}
            <div className="sections-reorder-list" style={{ marginTop: '0.75rem' }}>
              {sections.map((item) => (
                <div
                  key={item.id}
                  className="control-row"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    padding: '0.85rem 0.5rem',
                    borderBottom: '1px solid var(--border-subtle)',
                  }}
                >
                  <span
                    className="drag-handle-icon"
                    style={{
                      cursor: 'grab',
                      color: '#94A3B8',
                      marginRight: '0.85rem',
                      fontSize: '1.1rem',
                      userSelect: 'none',
                    }}
                  >
                    ↕
                  </span>
                  <span className="control-label" style={{ flex: 1, fontWeight: 600, color: '#1E293B' }}>
                    {item.name}
                  </span>
                  <label className="switch-control">
                    <input
                      type="checkbox"
                      checked={item.enabled}
                      onChange={() => handleToggleSection(item.id)}
                    />
                    <span className="switch-slider" />
                  </label>
                </div>
              ))}
            </div>

            {/* Action Buttons */}
            <div style={{ marginTop: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              <button
                className="primary-publish-btn"
                style={{ width: '100%', padding: '0.75rem' }}
                onClick={() => showToast('Opening featured pujas, products and astrologers selector.')}
              >
                Choose Featured Items
              </button>
              <button
                className="secondary-outline-btn"
                style={{ width: '100%', padding: '0.75rem' }}
                onClick={() => showToast('Section positions unlocked for drag-and-drop reordering.')}
              >
                Reorder Sections
              </button>
            </div>
          </div>
        </div>

        {/* Right Column: Offer & Coupon Campaign */}
        <div className="grid-column">
          <div className="dashboard-card">
            <div className="card-top-header">
              <h2 className="card-heading">Offer & coupon campaign</h2>
              <span className="card-tag gold">SERVER-VALIDATED DISCOUNTS</span>
            </div>

            {/* Fields Grid */}
            <div className="form-fields-grid" style={{ marginTop: '1rem' }}>
              <div className="field-group">
                <label className="field-label-text">Coupon code</label>
                <input
                  type="text"
                  className="admin-input-box font-mono font-semibold"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                />
              </div>

              <div className="field-group">
                <label className="field-label-text">Offer type</label>
                <select
                  className="admin-input-box"
                  value={offerType}
                  onChange={(e) => setOfferType(e.target.value)}
                >
                  <option value="Flat percentage">Flat percentage</option>
                  <option value="Flat amount (₹)">Flat amount (₹)</option>
                  <option value="Free Prasad shipping">Free Prasad shipping</option>
                </select>
              </div>

              <div className="field-group">
                <label className="field-label-text">Discount value</label>
                <input
                  type="text"
                  className="admin-input-box"
                  value={discountValue}
                  onChange={(e) => setDiscountValue(e.target.value)}
                />
              </div>

              <div className="field-group">
                <label className="field-label-text">Maximum discount (₹)</label>
                <input
                  type="text"
                  className="admin-input-box"
                  value={maxDiscount}
                  onChange={(e) => setMaxDiscount(e.target.value)}
                />
              </div>

              <div className="field-group">
                <label className="field-label-text">Minimum order (₹)</label>
                <input
                  type="text"
                  className="admin-input-box"
                  value={minOrder}
                  onChange={(e) => setMinOrder(e.target.value)}
                />
              </div>

              <div className="field-group">
                <label className="field-label-text">Redemption limit</label>
                <input
                  type="text"
                  className="admin-input-box"
                  value={redemptionLimit}
                  onChange={(e) => setRedemptionLimit(e.target.value)}
                />
              </div>

              <div className="field-group">
                <label className="field-label-text">Validity dates</label>
                <input
                  type="text"
                  className="admin-input-box"
                  value={validityDates}
                  onChange={(e) => setValidityDates(e.target.value)}
                />
              </div>

              <div className="field-group">
                <label className="field-label-text">Eligible items</label>
                <select
                  className="admin-input-box"
                  value={eligibleItems}
                  onChange={(e) => setEligibleItems(e.target.value)}
                >
                  <option value="Selected pujas & products">Selected pujas & products</option>
                  <option value="All Online Pujas">All Online Pujas</option>
                  <option value="Physical Products Only">Physical Products Only</option>
                  <option value="First-Time Devotees">First-Time Devotees</option>
                </select>
              </div>
            </div>

            {/* Toggles */}
            <div className="control-rows-container" style={{ marginTop: '1.25rem' }}>
              <div className="control-row">
                <span className="control-label">Campaign active</span>
                <label className="switch-control">
                  <input
                    type="checkbox"
                    checked={campaignActive}
                    onChange={(e) => setCampaignActive(e.target.checked)}
                  />
                  <span className="switch-slider" />
                </label>
              </div>

              <div className="control-row" style={{ borderBottom: 'none' }}>
                <span className="control-label">Allow on already-discounted items</span>
                <label className="switch-control">
                  <input
                    type="checkbox"
                    checked={allowDiscounted}
                    onChange={(e) => setAllowDiscounted(e.target.checked)}
                  />
                  <span className="switch-slider" />
                </label>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HomepageSectionsCouponsView;
