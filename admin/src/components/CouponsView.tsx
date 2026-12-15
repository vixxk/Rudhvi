import React, { useEffect, useMemo, useState } from 'react';
import {
  ICouponRecord,
  CouponDiscountType,
  CouponAppliesTo,
  CouponUserEligibility,
  getAdminCoupons,
  createAdminCoupon,
  updateAdminCoupon,
  toggleAdminCoupon,
  deleteAdminCoupon,
  getProducts,
} from '../api/client';
import { FormViewSkeleton } from './common/Skeleton';
import { useUnsavedChangesReporter } from './common/UnsavedChangesContext';
import {
  useSearchFocusTarget,
  matchesFocusId,
  useAutoScrollToFocusedElement,
} from '../utils/searchFocus';
import DateFilterControl from './common/DateFilterControl';
import {
  DEFAULT_DATE_FILTER,
  DateFilterState,
  matchesDateFilter,
} from '../utils/dateFilter';

const DISCOUNT_TYPE_LABELS: Record<CouponDiscountType, string> = {
  percentage: 'Percentage (%)',
  flat: 'Flat amount (₹)',
  free_product: 'Free product',
  free_shipping: 'Free shipping',
  buy_x_get_y: 'Buy X Get Y',
};

const APPLIES_TO_LABELS: Record<CouponAppliesTo, string> = {
  all_products: 'All products',
  specific_products: 'Specific products',
  specific_categories: 'Specific categories',
  pujas: 'Pujas',
  chadhava: 'Chadhava',
};

const STORE_CATEGORIES = [
  'puja_kits',
  'samagri',
  'rudraksha',
  'bracelets',
  'crystals',
  'gemstones',
  'yantra',
  'spiritual_books',
];

function toDatetimeLocal(raw?: string | null): string {
  if (!raw) return '';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export const CouponsView: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [coupons, setCoupons] = useState<ICouponRecord[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Form state
  const [code, setCode] = useState('');
  const [discountType, setDiscountType] = useState<CouponDiscountType>('percentage');
  const [discountValue, setDiscountValue] = useState('');
  const [maxDiscountCap, setMaxDiscountCap] = useState('');
  const [minOrderValue, setMinOrderValue] = useState('');
  const [freeProductId, setFreeProductId] = useState('');
  const [freeProductTitle, setFreeProductTitle] = useState('');
  const [freeProductImage, setFreeProductImage] = useState('');
  const [buyQty, setBuyQty] = useState('2');
  const [getQty, setGetQty] = useState('1');
  const [appliesTo, setAppliesTo] = useState<CouponAppliesTo>('all_products');
  const [applicableProductIds, setApplicableProductIds] = useState<string[]>([]);
  const [applicableCategories, setApplicableCategories] = useState<string[]>([]);
  const [validFrom, setValidFrom] = useState('');
  const [validTo, setValidTo] = useState('');
  const [totalUsageLimit, setTotalUsageLimit] = useState('');
  const [perUserUsageLimit, setPerUserUsageLimit] = useState('');
  const [userEligibility, setUserEligibility] = useState<CouponUserEligibility>('all');
  const [eligibleUsersText, setEligibleUsersText] = useState('');
  const [active, setActive] = useState(true);
  const [dateFilter, setDateFilter] = useState<DateFilterState>(DEFAULT_DATE_FILTER);
  const [resetSeq, setResetSeq] = useState(0);
  const { focusId, focusTs } = useSearchFocusTarget();
  const focusAppliedRef = React.useRef<string>('');

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  const loadData = async () => {
    try {
      setLoading(true);
      const [cRes, pRes] = await Promise.all([
        getAdminCoupons(),
        getProducts().catch(() => ({ data: [] })),
      ]);
      setCoupons(Array.isArray(cRes?.data) ? cRes.data : []);
      setProducts(Array.isArray(pRes?.data) ? pRes.data : []);
    } catch (err: any) {
      showToast(err?.message || 'Failed to load coupons');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (loading || !focusId) return;
    const sig = `${focusId}:${focusTs}`;
    if (focusAppliedRef.current === sig) return;
    const match = coupons.find((c) => matchesFocusId(focusId, c._id, c.code));
    if (match) {
      focusAppliedRef.current = sig;
      handleEdit(match);
    }
  }, [loading, focusId, focusTs, coupons]);

  useAutoScrollToFocusedElement(focusId, !loading, focusTs, coupons.length);

  const resetForm = () => {
    setEditingId(null);
    setCode('');
    setDiscountType('percentage');
    setDiscountValue('');
    setMaxDiscountCap('');
    setMinOrderValue('');
    setFreeProductId('');
    setFreeProductTitle('');
    setFreeProductImage('');
    setBuyQty('2');
    setGetQty('1');
    setAppliesTo('all_products');
    setApplicableProductIds([]);
    setApplicableCategories([]);
    setValidFrom('');
    setValidTo('');
    setTotalUsageLimit('');
    setPerUserUsageLimit('');
    setUserEligibility('all');
    setEligibleUsersText('');
    setActive(true);
    setResetSeq((n) => n + 1);
  };

  const handleEdit = (c: ICouponRecord) => {
    setEditingId(c._id || null);
    setCode(c.code || '');
    setDiscountType(c.discountType || 'percentage');
    setDiscountValue(String(c.discountValue ?? ''));
    setMaxDiscountCap(c.maxDiscountCap ? String(c.maxDiscountCap) : '');
    setMinOrderValue(c.minOrderValue ? String(c.minOrderValue) : '');
    setFreeProductId(c.freeProductId || '');
    setFreeProductTitle(c.freeProductTitle || '');
    setFreeProductImage(c.freeProductImage || '');
    setBuyQty(String(c.buyQty || 2));
    setGetQty(String(c.getQty || 1));
    setAppliesTo(c.appliesTo || 'all_products');
    setApplicableProductIds(Array.isArray(c.applicableProductIds) ? c.applicableProductIds : []);
    setApplicableCategories(Array.isArray(c.applicableCategories) ? c.applicableCategories : []);
    setValidFrom(toDatetimeLocal(c.validFrom));
    setValidTo(toDatetimeLocal(c.validTo));
    setTotalUsageLimit(c.totalUsageLimit ? String(c.totalUsageLimit) : '');
    setPerUserUsageLimit(c.perUserUsageLimit ? String(c.perUserUsageLimit) : '');
    setUserEligibility(c.userEligibility || 'all');
    setEligibleUsersText(Array.isArray(c.eligibleUserIds) ? c.eligibleUserIds.join(', ') : '');
    setActive(c.active !== false);
    setResetSeq((n) => n + 1);
  };

  const couponSnapshot = useMemo(
    () => ({
      code,
      discountType,
      discountValue,
      maxDiscountCap,
      minOrderValue,
      freeProductId,
      freeProductTitle,
      freeProductImage,
      buyQty,
      getQty,
      appliesTo,
      applicableProductIds,
      applicableCategories,
      validFrom,
      validTo,
      totalUsageLimit,
      perUserUsageLimit,
      userEligibility,
      eligibleUsersText,
      active,
    }),
    [
      code,
      discountType,
      discountValue,
      maxDiscountCap,
      minOrderValue,
      freeProductId,
      freeProductTitle,
      freeProductImage,
      buyQty,
      getQty,
      appliesTo,
      applicableProductIds,
      applicableCategories,
      validFrom,
      validTo,
      totalUsageLimit,
      perUserUsageLimit,
      userEligibility,
      eligibleUsersText,
      active,
    ]
  );

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const cleanCode = code.trim().toUpperCase();
    if (!cleanCode) return showToast('Coupon Code is required');
    if ((discountType === 'percentage' || discountType === 'flat') && (!discountValue || Number(discountValue) <= 0)) {
      return showToast('Enter a valid positive discount value');
    }
    if (discountType === 'free_product' && !freeProductId && !freeProductTitle.trim()) {
      return showToast('Select a complimentary Free Product for this coupon');
    }

    const payload: Partial<ICouponRecord> = {
      code: cleanCode,
      discountType,
      discountValue: Number(discountValue || 0),
      maxDiscountCap: maxDiscountCap ? Number(maxDiscountCap) : 0,
      minOrderValue: minOrderValue ? Number(minOrderValue) : 0,
      freeProductId: freeProductId.trim(),
      freeProductTitle: freeProductTitle.trim(),
      freeProductImage: freeProductImage.trim(),
      buyQty: Number(buyQty || 1),
      getQty: Number(getQty || 1),
      appliesTo,
      applicableProductIds,
      applicableCategories,
      validFrom: validFrom ? new Date(validFrom).toISOString() : null,
      validTo: validTo ? new Date(validTo).toISOString() : null,
      totalUsageLimit: totalUsageLimit ? Number(totalUsageLimit) : 0,
      perUserUsageLimit: perUserUsageLimit ? Number(perUserUsageLimit) : 0,
      userEligibility,
      eligibleUserIds: eligibleUsersText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      active,
    };

    try {
      setSaving(true);
      if (editingId) {
        await updateAdminCoupon(editingId, payload);
        showToast(`Coupon "${cleanCode}" updated`);
      } else {
        await createAdminCoupon(payload);
        showToast(`Coupon "${cleanCode}" created`);
      }
      resetForm();
      await loadData();
    } catch (err: any) {
      showToast(err?.message || 'Failed to save coupon');
    } finally {
      setSaving(false);
    }
  };

  const toggleArr = (val: string, setter: React.Dispatch<React.SetStateAction<string[]>>) => {
    setter((prev) => (prev.includes(val) ? prev.filter((x) => x !== val) : [...prev, val]));
  };

  useUnsavedChangesReporter({
    id: 'coupons-form',
    ready: !loading,
    snapshot: couponSnapshot,
    resetKey: `${editingId || 'new'}:${resetSeq}`,
    saveLabel: editingId ? 'Update Coupon' : 'Create Coupon',
    isSaving: saving,
    onSave: () => handleSubmit(),
    onDiscard: (b) => {
      setCode(b.code);
      setDiscountType(b.discountType);
      setDiscountValue(b.discountValue);
      setMaxDiscountCap(b.maxDiscountCap);
      setMinOrderValue(b.minOrderValue);
      setFreeProductId(b.freeProductId);
      setFreeProductTitle(b.freeProductTitle);
      setFreeProductImage(b.freeProductImage);
      setBuyQty(b.buyQty);
      setGetQty(b.getQty);
      setAppliesTo(b.appliesTo);
      setApplicableProductIds(b.applicableProductIds);
      setApplicableCategories(b.applicableCategories);
      setValidFrom(b.validFrom);
      setValidTo(b.validTo);
      setTotalUsageLimit(b.totalUsageLimit);
      setPerUserUsageLimit(b.perUserUsageLimit);
      setUserEligibility(b.userEligibility);
      setEligibleUsersText(b.eligibleUsersText);
      setActive(b.active);
    },
  });

  if (loading) {
    return (
      <div className="online-puja-view-container" style={{ padding: '1.75rem 2rem' }}>
        <FormViewSkeleton sections={2} />
      </div>
    );
  }

  return (
    <div className="online-puja-view-container">
      {toast && (
        <div className="admin-toast-banner">
          <span className="toast-text">{toast}</span>
        </div>
      )}

      <div className="view-title-header">
        <div>
          <h1 className="view-main-title">Coupons & Rule Engine</h1>
          <p className="view-main-subtitle">
            Create percentage, flat, free product, free shipping, and Buy X Get Y coupon codes across Store, Pujas, and Chadhava.
          </p>
        </div>
      </div>

      <div className="puja-two-column-grid">
        {/* Left: Coupon Form */}
        <div className="grid-column">
          <form className="dashboard-card" onSubmit={handleSubmit}>
            <div className="card-top-header">
              <h2 className="card-heading">{editingId ? `Edit Coupon: ${code}` : 'Create Coupon'}</h2>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginTop: '0.75rem' }}>
              <div className="form-field-group">
                <label className="form-field-label">Coupon Code * (Unique, case-insensitive)</label>
                <input
                  className="admin-text-input"
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder="e.g. RUDHVI10"
                />
              </div>

              <div className="form-field-group">
                <label className="form-field-label">Discount Type *</label>
                <select
                  className="admin-select-input"
                  value={discountType}
                  onChange={(e) => setDiscountType(e.target.value as CouponDiscountType)}
                >
                  {(Object.keys(DISCOUNT_TYPE_LABELS) as CouponDiscountType[]).map((key) => (
                    <option key={key} value={key}>
                      {DISCOUNT_TYPE_LABELS[key]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Conditional Discount Value / Cap / Gift Fields */}
            {(discountType === 'percentage' || discountType === 'flat') && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginTop: '0.75rem' }}>
                <div className="form-field-group">
                  <label className="form-field-label">
                    Discount Value ({discountType === 'percentage' ? '%' : '₹'}) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    className="admin-text-input"
                    value={discountValue}
                    onChange={(e) => setDiscountValue(e.target.value)}
                    placeholder={discountType === 'percentage' ? '15' : '150'}
                  />
                </div>
                {discountType === 'percentage' && (
                  <div className="form-field-group">
                    <label className="form-field-label">Max Discount Cap (₹, Optional)</label>
                    <input
                      type="number"
                      min="0"
                      className="admin-text-input"
                      value={maxDiscountCap}
                      onChange={(e) => setMaxDiscountCap(e.target.value)}
                      placeholder="300"
                    />
                  </div>
                )}
              </div>
            )}

            {(discountType === 'free_product' || discountType === 'buy_x_get_y') && (
              <div
                style={{
                  marginTop: '0.75rem',
                  padding: '0.75rem',
                  backgroundColor: '#FFFBEB',
                  border: '1px solid #FDE68A',
                  borderRadius: '8px',
                }}
              >
                {discountType === 'buy_x_get_y' && (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.65rem' }}>
                    <div className="form-field-group">
                      <label className="form-field-label">Buy X Quantity *</label>
                      <input
                        type="number"
                        min="1"
                        className="admin-text-input"
                        value={buyQty}
                        onChange={(e) => setBuyQty(e.target.value)}
                      />
                    </div>
                    <div className="form-field-group">
                      <label className="form-field-label">Get Y Free Quantity *</label>
                      <input
                        type="number"
                        min="1"
                        className="admin-text-input"
                        value={getQty}
                        onChange={(e) => setGetQty(e.target.value)}
                      />
                    </div>
                  </div>
                )}
                <div className="form-field-group">
                  <label className="form-field-label">
                    {discountType === 'free_product' ? 'Free Product *' : 'Complimentary Product (Optional — defaults to cart item)'}
                  </label>
                  <select
                    className="admin-select-input"
                    value={freeProductId}
                    onChange={(e) => {
                      const prod = products.find((p) => String(p._id) === e.target.value);
                      setFreeProductId(e.target.value);
                      setFreeProductTitle(prod?.title || '');
                      setFreeProductImage(prod?.imageUrl || '');
                    }}
                  >
                    <option value="">Select store product...</option>
                    {products.map((p) => (
                      <option key={p._id} value={String(p._id)}>
                        {p.title} (₹{p.price})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginTop: '0.75rem' }}>
              <div className="form-field-group">
                <label className="form-field-label">Minimum Order Value (₹, Optional)</label>
                <input
                  type="number"
                  min="0"
                  className="admin-text-input"
                  value={minOrderValue}
                  onChange={(e) => setMinOrderValue(e.target.value)}
                  placeholder="499"
                />
              </div>

              <div className="form-field-group">
                <label className="form-field-label">Applies To *</label>
                <select
                  className="admin-select-input"
                  value={appliesTo}
                  onChange={(e) => setAppliesTo(e.target.value as CouponAppliesTo)}
                >
                  {(Object.keys(APPLIES_TO_LABELS) as CouponAppliesTo[]).map((k) => (
                    <option key={k} value={k}>
                      {APPLIES_TO_LABELS[k]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {appliesTo === 'specific_products' && (
              <div className="form-field-group" style={{ marginTop: '0.75rem' }}>
                <label className="form-field-label">Select Applicable Products</label>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', maxHeight: '140px', overflowY: 'auto', border: '1px solid #E2E8F0', borderRadius: '8px', padding: '0.5rem' }}>
                  {products.map((p) => {
                    const pid = String(p._id);
                    return (
                      <label key={pid} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.82rem', cursor: 'pointer' }}>
                        <input
                          type="checkbox"
                          checked={applicableProductIds.includes(pid)}
                          onChange={() => toggleArr(pid, setApplicableProductIds)}
                        />
                        <span>{p.title}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}

            {appliesTo === 'specific_categories' && (
              <div className="form-field-group" style={{ marginTop: '0.75rem' }}>
                <label className="form-field-label">Select Applicable Categories</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                  {Array.from(
                    new Set([
                      ...STORE_CATEGORIES,
                      ...products.map((p) => String(p.category || '').trim()).filter(Boolean),
                    ])
                  ).map((cat) => {
                    const checked = applicableCategories.includes(cat);
                    return (
                      <label
                        key={cat}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.35rem',
                          padding: '0.35rem 0.65rem',
                          borderRadius: '999px',
                          border: `1px solid ${checked ? '#EA580C' : '#CBD5E1'}`,
                          backgroundColor: checked ? '#FFF7ED' : '#FFFFFF',
                          fontSize: '0.78rem',
                          cursor: 'pointer',
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleArr(cat, setApplicableCategories)}
                        />
                        {cat}
                      </label>
                    );
                  })}
                </div>
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginTop: '0.75rem' }}>
              <div className="form-field-group">
                <label className="form-field-label">Valid From (Optional)</label>
                <input
                  type="datetime-local"
                  className="admin-text-input"
                  value={validFrom}
                  onChange={(e) => setValidFrom(e.target.value)}
                />
              </div>
              <div className="form-field-group">
                <label className="form-field-label">Valid To (Optional)</label>
                <input
                  type="datetime-local"
                  className="admin-text-input"
                  value={validTo}
                  onChange={(e) => setValidTo(e.target.value)}
                />
              </div>
              <div className="form-field-group">
                <label className="form-field-label">Total Usage Limit (Optional)</label>
                <input
                  type="number"
                  min="0"
                  className="admin-text-input"
                  value={totalUsageLimit}
                  onChange={(e) => setTotalUsageLimit(e.target.value)}
                  placeholder="Unlimited"
                />
              </div>
              <div className="form-field-group">
                <label className="form-field-label">Per-User Usage Limit (Optional)</label>
                <input
                  type="number"
                  min="0"
                  className="admin-text-input"
                  value={perUserUsageLimit}
                  onChange={(e) => setPerUserUsageLimit(e.target.value)}
                  placeholder="Unlimited"
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginTop: '0.75rem' }}>
              <div className="form-field-group">
                <label className="form-field-label">User Eligibility</label>
                <select
                  className="admin-select-input"
                  value={userEligibility}
                  onChange={(e) => setUserEligibility(e.target.value as CouponUserEligibility)}
                >
                  <option value="all">All users</option>
                  <option value="first_order">First order only</option>
                  <option value="specific_users">Specific users</option>
                </select>
              </div>
              <div className="form-field-group">
                <label className="form-field-label">Active *</label>
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    padding: '0.62rem 0.85rem',
                    border: '1px solid #D5CEBF',
                    borderRadius: '8px',
                    cursor: 'pointer',
                  }}
                >
                  <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} />
                  <span style={{ fontWeight: 600, fontSize: '0.84rem' }}>{active ? 'Active' : 'Disabled'}</span>
                </label>
              </div>
            </div>

            {userEligibility === 'specific_users' && (
              <div className="form-field-group" style={{ marginTop: '0.75rem' }}>
                <label className="form-field-label">Eligible User IDs / Phone Numbers (comma separated)</label>
                <input
                  className="admin-text-input"
                  value={eligibleUsersText}
                  onChange={(e) => setEligibleUsersText(e.target.value)}
                  placeholder="e.g. 9876543210, user_123"
                />
              </div>
            )}

            <div style={{ display: 'flex', gap: '0.6rem', marginTop: '1.15rem' }}>
              <button type="submit" className="primary-publish-btn" disabled={saving}>
                {saving ? 'Saving...' : editingId ? 'Update Coupon' : 'Create Coupon'}
              </button>
              {editingId && (
                <button type="button" className="secondary-outline-btn" onClick={resetForm}>
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>

        {/* Right: Coupons List */}
        <div className="grid-column">
          <div className="dashboard-card">
            <div className="card-top-header" style={{ flexWrap: 'wrap', gap: '0.6rem' }}>
              <h2 className="card-heading">
                All Coupons ({coupons.filter((c: any) => matchesDateFilter(c.createdAt || c.validFrom || c.validTo || c.updatedAt, dateFilter)).length})
              </h2>
              <DateFilterControl
                value={dateFilter}
                onChange={setDateFilter}
                compact
                ariaLabel="Filter coupons by date"
              />
            </div>

            {coupons.filter((c: any) => matchesDateFilter(c.createdAt || c.validFrom || c.validTo || c.updatedAt, dateFilter)).length === 0 ? (
              <p className="text-muted" style={{ padding: '1rem 0' }}>
                {coupons.length === 0 ? 'No coupons configured yet.' : 'No coupons match the selected date filter.'}
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem', marginTop: '0.75rem' }}>
                {coupons
                  .filter((c: any) => matchesDateFilter(c.createdAt || c.validFrom || c.validTo || c.updatedAt, dateFilter))
                  .map((c) => {
                  const isFocused = matchesFocusId(focusId, c._id, c.code);
                  return (
                  <div
                    key={c._id || c.code}
                    data-focus-match={isFocused ? 'true' : undefined}
                    className={isFocused ? 'search-focus-highlight' : undefined}
                    style={{
                      padding: '0.85rem',
                      borderRadius: '10px',
                      border: '1px solid #E2E8F0',
                      backgroundColor: '#FFFFFF',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                        <code style={{ fontWeight: 800, fontSize: '0.95rem', color: '#9E1B22', backgroundColor: '#FFF1F2', padding: '0.2rem 0.55rem', borderRadius: '6px' }}>
                          {c.code}
                        </code>
                        <span className="card-tag gold">{DISCOUNT_TYPE_LABELS[c.discountType] || c.discountType}</span>
                        <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#0F172A' }}>
                          {c.discountType === 'percentage'
                            ? `${c.discountValue}%`
                            : c.discountType === 'flat'
                            ? `₹${c.discountValue}`
                            : c.discountType === 'buy_x_get_y'
                            ? `Buy ${c.buyQty} Get ${c.getQty}`
                            : ''}
                        </span>
                      </div>

                      <button
                        type="button"
                        className={`status-pill ${c.active !== false ? 'status-ready' : 'status-review'}`}
                        style={{ cursor: 'pointer', border: 'none' }}
                        onClick={async () => {
                          if (!c._id) return;
                          await toggleAdminCoupon(c._id, !(c.active !== false));
                          await loadData();
                        }}
                      >
                        {c.active !== false ? 'Active' : 'Off'}
                      </button>
                    </div>

                    <div style={{ fontSize: '0.78rem', color: '#475569', marginTop: '0.45rem' }}>
                      Applies to: <strong>{APPLIES_TO_LABELS[c.appliesTo] || c.appliesTo}</strong>
                      {c.discountType === 'free_product' && c.freeProductTitle ? ` • Gift: ${c.freeProductTitle}` : ''}
                      {c.minOrderValue ? ` • Min ₹${c.minOrderValue}` : ''}
                      {c.validTo ? ` • Ends ${new Date(c.validTo).toLocaleDateString('en-IN')}` : ''}
                      {` • Used ${c.usedCount || 0}${c.totalUsageLimit ? `/${c.totalUsageLimit}` : ''}`}
                      {` • ${c.userEligibility === 'first_order' ? 'First order only' : c.userEligibility === 'specific_users' ? 'Specific users' : 'All users'}`}
                    </div>

                    <div style={{ display: 'flex', gap: '0.45rem', marginTop: '0.6rem' }}>
                      <button
                        type="button"
                        className="secondary-outline-btn"
                        style={{ padding: '0.25rem 0.65rem', fontSize: '0.76rem' }}
                        onClick={() => handleEdit(c)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="secondary-outline-btn"
                        style={{ padding: '0.25rem 0.65rem', fontSize: '0.76rem', color: '#DC2626', borderColor: '#FCA5A5' }}
                        onClick={async () => {
                          if (!c._id) return;
                          await deleteAdminCoupon(c._id);
                          await loadData();
                        }}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CouponsView;

