import React, { useEffect, useMemo, useState } from 'react';
import {
  PujaModuleType,
  ChadhavaBillingCycle,
  IModulePackage,
  getPujaModulePackages,
  createPujaModulePackage,
  updatePujaModulePackage,
  deletePujaModulePackage,
} from '../../api/client';
import { RichTextEditor, stripHtml } from '../common/RichTextEditor';
import DirectImageUploadBox from './DirectImageUploadBox';
import { FormViewSkeleton } from '../common/Skeleton';
import { useUnsavedChangesReporter } from '../common/UnsavedChangesContext';
import {
  useSearchFocusTarget,
  matchesFocusId,
  useAutoScrollToFocusedElement,
} from '../../utils/searchFocus';
import DateFilterControl from '../common/DateFilterControl';
import {
  DEFAULT_DATE_FILTER,
  DateFilterState,
  matchesDateFilter,
} from '../../utils/dateFilter';

interface ModulePackagesViewProps {
  moduleType: PujaModuleType;
}

const BILLING_CYCLES: ChadhavaBillingCycle[] = ['Weekly', 'Monthly', 'Quarterly', 'Yearly'];

export const ModulePackagesView: React.FC<ModulePackagesViewProps> = ({ moduleType }) => {
  const isChadhava = moduleType === 'chadhava';
  const label = isChadhava ? 'Chadhava' : 'Puja';

  const [loading, setLoading] = useState(true);
  const [packages, setPackages] = useState<IModulePackage[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [dateFilter, setDateFilter] = useState<DateFilterState>(DEFAULT_DATE_FILTER);

  // Spec 1.4 + 2.2 fields
  const [packageName, setPackageName] = useState('');
  const [price, setPrice] = useState('');
  const [image, setImage] = useState('');
  const [packageDescription, setPackageDescription] = useState('');
  const [devoteeCount, setDevoteeCount] = useState('1');
  const [packageBadge, setPackageBadge] = useState('');

  // Chadhava extra fields
  const [oneTimeEnabled, setOneTimeEnabled] = useState(true);
  const [oneTimePrice, setOneTimePrice] = useState('');
  const [subscriptionEnabled, setSubscriptionEnabled] = useState(false);
  const [subscriptionPrice, setSubscriptionPrice] = useState('');
  const [billingCycle, setBillingCycle] = useState<ChadhavaBillingCycle>('Monthly');
  const [subscriptionBadge, setSubscriptionBadge] = useState('');
  const [resetSeq, setResetSeq] = useState(0);
  const { focusId, focusTs } = useSearchFocusTarget();
  const focusAppliedRef = React.useRef<string>('');

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  const loadPackages = async () => {
    try {
      setLoading(true);
      const res = await getPujaModulePackages(moduleType);
      setPackages(Array.isArray(res?.data) ? res.data : []);
    } catch (err: any) {
      showToast(err?.message || 'Failed to load packages');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPackages();
  }, [moduleType]);

  useEffect(() => {
    if (loading || !focusId) return;
    const sig = `${focusId}:${focusTs}`;
    if (focusAppliedRef.current === sig) return;
    const match = packages.find((p) => matchesFocusId(focusId, p._id, p.packageName));
    if (match) {
      focusAppliedRef.current = sig;
      handleEdit(match);
    }
  }, [loading, focusId, focusTs, packages]);

  useAutoScrollToFocusedElement(focusId, !loading && packages.length > 0, focusTs, packages.length);

  const resetForm = () => {
    setEditingId(null);
    setPackageName('');
    setPrice('');
    setImage('');
    setPackageDescription('');
    setDevoteeCount('1');
    setPackageBadge('');
    setOneTimeEnabled(true);
    setOneTimePrice('');
    setSubscriptionEnabled(false);
    setSubscriptionPrice('');
    setBillingCycle('Monthly');
    setSubscriptionBadge('');
    setResetSeq((n) => n + 1);
  };

  const pkgSnapshot = useMemo(
    () => ({
      packageName,
      price,
      image,
      packageDescription,
      devoteeCount,
      packageBadge,
      oneTimeEnabled,
      oneTimePrice,
      subscriptionEnabled,
      subscriptionPrice,
      billingCycle,
      subscriptionBadge,
    }),
    [
      packageName,
      price,
      image,
      packageDescription,
      devoteeCount,
      packageBadge,
      oneTimeEnabled,
      oneTimePrice,
      subscriptionEnabled,
      subscriptionPrice,
      billingCycle,
      subscriptionBadge,
    ]
  );

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!packageName.trim()) return showToast('Package Name is required');
    if (!image.trim()) return showToast('Package Image is required');
    if (!stripHtml(packageDescription)) return showToast('Package Description is required');
    if (!Number(devoteeCount) || Number(devoteeCount) < 1) {
      return showToast('No. of Devotees must be at least 1');
    }

    if (isChadhava) {
      if (!oneTimeEnabled && !subscriptionEnabled) {
        return showToast('Enable One-time purchase or Subscription');
      }
      if (oneTimeEnabled && (!oneTimePrice || Number(oneTimePrice) < 0)) {
        return showToast('One-time price is required when enabled');
      }
      if (subscriptionEnabled && (!subscriptionPrice || Number(subscriptionPrice) <= 0)) {
        return showToast('Subscription price is required when enabled');
      }
    } else if (price === '' || Number(price) < 0) {
      return showToast('Price (INR) is required');
    }

    const payload: Partial<IModulePackage> = {
      moduleType,
      packageName: packageName.trim(),
      price: isChadhava
        ? Number(oneTimeEnabled ? oneTimePrice : subscriptionPrice)
        : Number(price),
      image: image.trim(),
      packageDescription,
      devoteeCount: Number(devoteeCount),
      packageBadge: packageBadge.trim(),
      oneTimeEnabled: isChadhava ? oneTimeEnabled : true,
      oneTimePrice: isChadhava ? Number(oneTimePrice || 0) : Number(price),
      subscriptionEnabled: isChadhava ? subscriptionEnabled : false,
      subscriptionPrice: isChadhava ? Number(subscriptionPrice || 0) : 0,
      billingCycle: isChadhava ? billingCycle : 'Monthly',
      subscriptionBadge: isChadhava ? subscriptionBadge.trim() : '',
      active: true,
    };

    try {
      setSaving(true);
      if (editingId) {
        await updatePujaModulePackage(editingId, payload);
        showToast('Package updated');
      } else {
        await createPujaModulePackage(payload);
        showToast('Package created');
      }
      resetForm();
      await loadPackages();
    } catch (err: any) {
      showToast(err?.message || 'Failed to save package');
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (pkg: IModulePackage) => {
    setEditingId(pkg._id || null);
    setPackageName(pkg.packageName || '');
    setPrice(String(pkg.price ?? ''));
    setImage(pkg.image || '');
    setPackageDescription(pkg.packageDescription || '');
    setDevoteeCount(String(pkg.devoteeCount ?? 1));
    setPackageBadge(pkg.packageBadge || '');
    setOneTimeEnabled(pkg.oneTimeEnabled !== false);
    setOneTimePrice(String(pkg.oneTimePrice ?? pkg.price ?? ''));
    setSubscriptionEnabled(Boolean(pkg.subscriptionEnabled));
    setSubscriptionPrice(String(pkg.subscriptionPrice ?? ''));
    setBillingCycle(pkg.billingCycle || 'Monthly');
    setSubscriptionBadge(pkg.subscriptionBadge || '');
    setResetSeq((n) => n + 1);
  };

  useUnsavedChangesReporter({
    id: `module-packages:${moduleType}`,
    ready: !loading,
    snapshot: pkgSnapshot,
    resetKey: `${moduleType}:${editingId || 'new'}:${resetSeq}`,
    saveLabel: editingId ? 'Update Package' : 'Save Package',
    isSaving: saving,
    onSave: () => handleSubmit(),
    onDiscard: (b) => {
      setPackageName(b.packageName);
      setPrice(b.price);
      setImage(b.image);
      setPackageDescription(b.packageDescription);
      setDevoteeCount(b.devoteeCount);
      setPackageBadge(b.packageBadge);
      setOneTimeEnabled(b.oneTimeEnabled);
      setOneTimePrice(b.oneTimePrice);
      setSubscriptionEnabled(b.subscriptionEnabled);
      setSubscriptionPrice(b.subscriptionPrice);
      setBillingCycle(b.billingCycle);
      setSubscriptionBadge(b.subscriptionBadge);
    },
  });

  const handleDelete = async (id?: string) => {
    if (!id) return;
    try {
      await deletePujaModulePackage(id);
      setPackages((prev) => prev.filter((p) => p._id !== id));
      if (editingId === id) resetForm();
      showToast('Package deleted');
    } catch (err: any) {
      showToast(err?.message || 'Failed to delete package');
    }
  };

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
          <h1 className="view-main-title">{label} Packages</h1>
          <p className="view-main-subtitle">
            Create reusable {label.toLowerCase()} packages with rich formatting and attach them inside {label} edit screens.
          </p>
        </div>
      </div>

      <div className="puja-two-column-grid">
        <div className="grid-column">
          <form className="dashboard-card" onSubmit={handleSubmit}>
            <div className="card-top-header">
              <h2 className="card-heading">{editingId ? 'Edit Package' : 'Create Reusable Package'}</h2>
            </div>

            <div className="form-field-group" style={{ marginTop: '0.75rem' }}>
              <label className="form-field-label">Package Name *</label>
              <input
                className="admin-text-input"
                value={packageName}
                onChange={(e) => setPackageName(e.target.value)}
                placeholder={isChadhava ? 'e.g. Gau Seva - 7 Cows' : 'e.g. Family Sankalp Package'}
              />
            </div>

            {!isChadhava ? (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginTop: '0.75rem' }}>
                <div className="form-field-group">
                  <label className="form-field-label">Price (INR ₹) *</label>
                  <input
                    type="number"
                    min="0"
                    className="admin-text-input"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder="499"
                  />
                </div>
                <div className="form-field-group">
                  <label className="form-field-label">No. of Devotees *</label>
                  <input
                    type="number"
                    min="1"
                    className="admin-text-input"
                    value={devoteeCount}
                    onChange={(e) => setDevoteeCount(e.target.value)}
                    placeholder="1"
                  />
                </div>
              </div>
            ) : (
              <>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginTop: '0.75rem' }}>
                  <div className="form-field-group">
                    <label className="form-field-label">No. of Devotees *</label>
                    <input
                      type="number"
                      min="1"
                      className="admin-text-input"
                      value={devoteeCount}
                      onChange={(e) => setDevoteeCount(e.target.value)}
                    />
                  </div>
                  <div className="form-field-group">
                    <label className="form-field-label">Package Badge</label>
                    <input
                      className="admin-text-input"
                      value={packageBadge}
                      onChange={(e) => setPackageBadge(e.target.value)}
                      placeholder="e.g. Most Popular"
                    />
                  </div>
                </div>

                {/* Chadhava Pricing Options (Spec 2.2) */}
                <div
                  style={{
                    marginTop: '0.9rem',
                    padding: '0.85rem',
                    borderRadius: '10px',
                    backgroundColor: '#FFFBEB',
                    border: '1px solid #FDE68A',
                  }}
                >
                  <div style={{ fontWeight: 700, fontSize: '0.85rem', color: '#92400E', marginBottom: '0.6rem' }}>
                    Chadhava Purchase & Subscription Pricing
                  </div>

                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.84rem', fontWeight: 600 }}>
                    <input
                      type="checkbox"
                      checked={oneTimeEnabled}
                      onChange={(e) => setOneTimeEnabled(e.target.checked)}
                    />
                    One-time purchase enabled
                  </label>
                  {oneTimeEnabled && (
                    <div className="form-field-group" style={{ marginTop: '0.5rem' }}>
                      <label className="form-field-label">One-time Price (INR ₹) *</label>
                      <input
                        type="number"
                        min="0"
                        className="admin-text-input"
                        value={oneTimePrice}
                        onChange={(e) => setOneTimePrice(e.target.value)}
                        placeholder="131"
                      />
                    </div>
                  )}

                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.84rem', fontWeight: 600, marginTop: '0.75rem' }}>
                    <input
                      type="checkbox"
                      checked={subscriptionEnabled}
                      onChange={(e) => setSubscriptionEnabled(e.target.checked)}
                    />
                    Subscription enabled
                  </label>

                  {subscriptionEnabled && (
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginTop: '0.5rem' }}>
                      <div className="form-field-group">
                        <label className="form-field-label">Subscription Price (INR ₹) *</label>
                        <input
                          type="number"
                          min="1"
                          className="admin-text-input"
                          value={subscriptionPrice}
                          onChange={(e) => setSubscriptionPrice(e.target.value)}
                          placeholder="101"
                        />
                      </div>
                      <div className="form-field-group">
                        <label className="form-field-label">Billing Cycle *</label>
                        <select
                          className="admin-select-input"
                          value={billingCycle}
                          onChange={(e) => setBillingCycle(e.target.value as ChadhavaBillingCycle)}
                        >
                          {BILLING_CYCLES.map((cycle) => (
                            <option key={cycle} value={cycle}>
                              {cycle}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="form-field-group" style={{ gridColumn: '1 / -1' }}>
                        <label className="form-field-label">Subscription Badge</label>
                        <input
                          className="admin-text-input"
                          value={subscriptionBadge}
                          onChange={(e) => setSubscriptionBadge(e.target.value)}
                          placeholder="e.g. Most Popular"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}

            {!isChadhava && (
              <div className="form-field-group" style={{ marginTop: '0.75rem' }}>
                <label className="form-field-label">Package Badge (Optional)</label>
                <input
                  className="admin-text-input"
                  value={packageBadge}
                  onChange={(e) => setPackageBadge(e.target.value)}
                  placeholder="e.g. Most Popular"
                />
              </div>
            )}

            <div style={{ marginTop: '0.75rem' }}>
              <DirectImageUploadBox
                label="Package Image"
                required
                value={image}
                onChange={setImage}
                folder={`${moduleType}-packages`}
                emptyHint="Click or drop a package image to upload"
                onUploaded={() => showToast('Package image uploaded')}
                onError={showToast}
              />
            </div>

            <div className="form-field-group" style={{ marginTop: '0.75rem' }}>
              <label className="form-field-label">Package Description (Rich Text) *</label>
              <RichTextEditor
                value={packageDescription}
                onChange={setPackageDescription}
                placeholder="Include bold highlights, bullet lists of what's covered..."
              />
            </div>

            <div style={{ display: 'flex', gap: '0.65rem', marginTop: '1.1rem' }}>
              <button type="submit" className="primary-publish-btn" disabled={saving}>
                {saving ? 'Saving...' : editingId ? 'Update Package' : 'Create Package'}
              </button>
              {editingId && (
                <button type="button" className="secondary-outline-btn" onClick={resetForm}>
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>

        <div className="grid-column">
          <div className="dashboard-card">
            <div className="card-top-header" style={{ flexWrap: 'wrap', gap: '0.6rem' }}>
              <h2 className="card-heading">
                Reusable Packages ({packages.filter((pkg: any) => matchesDateFilter(pkg.createdAt || pkg.updatedAt, dateFilter)).length})
              </h2>
              <DateFilterControl
                value={dateFilter}
                onChange={setDateFilter}
                compact
                ariaLabel={`Filter ${label.toLowerCase()} packages by date`}
              />
            </div>

            {packages.filter((pkg: any) => matchesDateFilter(pkg.createdAt || pkg.updatedAt, dateFilter)).length === 0 ? (
              <p className="text-muted" style={{ padding: '1rem 0' }}>
                {packages.length === 0
                  ? 'No reusable packages created yet.'
                  : 'No packages match the selected date filter.'}
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '0.75rem' }}>
                {packages
                  .filter((pkg: any) => matchesDateFilter(pkg.createdAt || pkg.updatedAt, dateFilter))
                  .map((pkg) => {
                  const isFocused = matchesFocusId(focusId, pkg._id, pkg.packageName);
                  return (
                  <div
                    key={pkg._id}
                    data-focus-match={isFocused ? 'true' : undefined}
                    className={isFocused ? 'search-focus-highlight' : undefined}
                    style={{
                      display: 'flex',
                      gap: '0.85rem',
                      padding: '0.85rem',
                      borderRadius: '10px',
                      border: '1px solid #E2E8F0',
                      backgroundColor: '#FFFFFF',
                      alignItems: 'center',
                    }}
                  >
                    <img
                      src={pkg.image || '/pujas/maa_tara.jpg'}
                      alt={pkg.packageName}
                      style={{ width: '64px', height: '64px', borderRadius: '8px', objectFit: 'cover', flexShrink: 0 }}
                    />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                        <strong style={{ color: '#0F172A' }}>{pkg.packageName}</strong>
                        {pkg.packageBadge && (
                          <span className="card-tag gold" style={{ fontSize: '0.68rem' }}>
                            {pkg.packageBadge}
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: '0.8rem', color: '#475569', marginTop: '0.2rem' }}>
                        {pkg.devoteeCount} devotee{pkg.devoteeCount > 1 ? 's' : ''} •{' '}
                        {isChadhava ? (
                          <>
                            {pkg.oneTimeEnabled !== false && `One-time: ₹${pkg.oneTimePrice ?? pkg.price}`}
                            {pkg.subscriptionEnabled && ` • Sub: ₹${pkg.subscriptionPrice}/${pkg.billingCycle || 'Monthly'}`}
                          </>
                        ) : (
                          `₹${pkg.price}`
                        )}
                      </div>
                      <div
                        style={{
                          fontSize: '0.76rem',
                          color: '#64748B',
                          marginTop: '0.2rem',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {stripHtml(pkg.packageDescription)}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '0.4rem', flexShrink: 0 }}>
                      <button
                        type="button"
                        className="secondary-outline-btn"
                        style={{ padding: '0.3rem 0.65rem', fontSize: '0.78rem' }}
                        onClick={() => handleEdit(pkg)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="secondary-outline-btn"
                        style={{ padding: '0.3rem 0.65rem', fontSize: '0.78rem', color: '#DC2626', borderColor: '#FCA5A5' }}
                        onClick={() => handleDelete(pkg._id)}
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

export default ModulePackagesView;

