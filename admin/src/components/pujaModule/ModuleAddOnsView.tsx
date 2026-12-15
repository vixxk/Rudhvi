import React, { useEffect, useMemo, useState } from 'react';
import {
  PujaModuleType,
  IModuleAddOn,
  IModuleAddOnGroup,
  AddOnComboDiscountType,
  getPujaModuleAddOns,
  createPujaModuleAddOn,
  updatePujaModuleAddOn,
  deletePujaModuleAddOn,
  createPujaModuleAddOnGroup,
  updatePujaModuleAddOnGroup,
  deletePujaModuleAddOnGroup,
} from '../../api/client';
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

interface ModuleAddOnsViewProps {
  moduleType: PujaModuleType;
}

export const ModuleAddOnsView: React.FC<ModuleAddOnsViewProps> = ({ moduleType }) => {
  const label = moduleType === 'chadhava' ? 'Chadhava' : 'Puja';
  const [loading, setLoading] = useState(true);
  const [addOns, setAddOns] = useState<IModuleAddOn[]>([]);
  const [groups, setGroups] = useState<IModuleAddOnGroup[]>([]);
  const [addOnDateFilter, setAddOnDateFilter] = useState<DateFilterState>(DEFAULT_DATE_FILTER);
  const [groupDateFilter, setGroupDateFilter] = useState<DateFilterState>(DEFAULT_DATE_FILTER);
  const [toast, setToast] = useState<string | null>(null);

  // Single Add-On Form
  const [editingAddOnId, setEditingAddOnId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [image, setImage] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [badge, setBadge] = useState('');
  const [addOnResetSeq, setAddOnResetSeq] = useState(0);

  // Add-On Group Form
  const [editingGroupId, setEditingGroupId] = useState<string | null>(null);
  const [groupName, setGroupName] = useState('');
  const [selectedAddOnIds, setSelectedAddOnIds] = useState<string[]>([]);
  const [comboDiscountEnabled, setComboDiscountEnabled] = useState(false);
  const [discountType, setDiscountType] = useState<AddOnComboDiscountType>('combo_price');
  const [discountValue, setDiscountValue] = useState('');
  const [groupBadge, setGroupBadge] = useState('');
  const [groupResetSeq, setGroupResetSeq] = useState(0);
  const { focusId, focusTs } = useSearchFocusTarget();
  const focusAppliedRef = React.useRef<string>('');

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const loadData = async () => {
    try {
      setLoading(true);
      const res = await getPujaModuleAddOns(moduleType);
      setAddOns(Array.isArray(res?.data?.addOns) ? res.data.addOns : []);
      setGroups(Array.isArray(res?.data?.groups) ? res.data.groups : []);
    } catch (err: any) {
      showToast(err?.message || 'Failed to load add-ons');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [moduleType]);

  useEffect(() => {
    if (loading || !focusId) return;
    const sig = `${focusId}:${focusTs}`;
    if (focusAppliedRef.current === sig) return;
    const match = addOns.find((a) => matchesFocusId(focusId, a._id, a.name));
    if (match) {
      focusAppliedRef.current = sig;
      setEditingAddOnId(match._id || null);
      setName(match.name);
      setImage(match.image);
      setDescription(match.description || '');
      setPrice(String(match.price));
      setBadge(match.badge || '');
      setAddOnResetSeq((n) => n + 1);
    }
  }, [loading, focusId, focusTs, addOns]);

  useAutoScrollToFocusedElement(focusId, !loading && addOns.length > 0, focusTs, addOns.length);

  const resetAddOnForm = () => {
    setEditingAddOnId(null);
    setName('');
    setImage('');
    setDescription('');
    setPrice('');
    setBadge('');
    setAddOnResetSeq((n) => n + 1);
  };

  const resetGroupForm = () => {
    setEditingGroupId(null);
    setGroupName('');
    setSelectedAddOnIds([]);
    setComboDiscountEnabled(false);
    setDiscountType('combo_price');
    setDiscountValue('');
    setGroupBadge('');
    setGroupResetSeq((n) => n + 1);
  };

  const singleSnapshot = useMemo(
    () => ({ name, image, description, price, badge }),
    [name, image, description, price, badge]
  );

  const groupSnapshot = useMemo(
    () => ({
      groupName,
      selectedAddOnIds,
      comboDiscountEnabled,
      discountType,
      discountValue,
      groupBadge,
    }),
    [groupName, selectedAddOnIds, comboDiscountEnabled, discountType, discountValue, groupBadge]
  );

  const computeGroupPricingPreview = (
    ids: string[],
    enabled: boolean,
    dType: AddOnComboDiscountType,
    rawVal: string | number
  ) => {
    const idSet = new Set(ids.map(String));
    const regularTotal = addOns
      .filter((a) => a._id && idSet.has(String(a._id)))
      .reduce((sum, a) => sum + Math.max(0, Number(a.price || 0)), 0);
    if (!enabled || ids.length === 0) {
      return { regularTotal, comboPrice: regularTotal, discountAmount: 0, savingsPercent: 0 };
    }
    const val = Math.max(0, Number(rawVal || 0));
    let comboPrice = regularTotal;
    if (dType === 'percentage') {
      const disc = Math.round((regularTotal * Math.min(100, val)) / 100);
      comboPrice = Math.max(0, regularTotal - disc);
    } else if (dType === 'flat') {
      comboPrice = Math.max(0, regularTotal - val);
    } else {
      comboPrice = rawVal !== '' && val < regularTotal ? val : regularTotal;
    }
    const discountAmount = Math.max(0, regularTotal - comboPrice);
    const savingsPercent =
      regularTotal > 0 && discountAmount > 0 ? Math.round((discountAmount / regularTotal) * 100) : 0;
    return { regularTotal, comboPrice, discountAmount, savingsPercent };
  };

  const draftGroupPricing = computeGroupPricingPreview(
    selectedAddOnIds,
    comboDiscountEnabled,
    discountType,
    discountValue
  );

  const handleSaveAddOn = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!name.trim()) return showToast('Add-on Name is required');
    if (!image.trim()) return showToast('Add-on Image is required');
    if (price === '' || Number(price) < 0) return showToast('Add-on Price is required');

    const payload: Partial<IModuleAddOn> = {
      moduleType,
      name: name.trim(),
      image: image.trim(),
      description: description.trim(),
      price: Number(price),
      badge: badge.trim(),
      active: true,
    };

    try {
      if (editingAddOnId) {
        await updatePujaModuleAddOn(editingAddOnId, payload);
        showToast('Add-on updated');
      } else {
        await createPujaModuleAddOn(payload);
        showToast('Add-on created');
      }
      resetAddOnForm();
      await loadData();
    } catch (err: any) {
      showToast(err?.message || 'Failed to save add-on');
    }
  };

  const handleSaveGroup = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!groupName.trim()) return showToast('Group Name is required');
    const numericDiscountVal = Number(discountValue || 0);
    if (comboDiscountEnabled) {
      if (discountValue === '' || Number.isNaN(numericDiscountVal) || numericDiscountVal < 0) {
        return showToast('Enter a valid special combo discount value');
      }
      if (discountType === 'percentage' && numericDiscountVal > 100) {
        return showToast('Percentage discount cannot exceed 100%');
      }
      if (
        discountType === 'combo_price' &&
        draftGroupPricing.regularTotal > 0 &&
        numericDiscountVal >= draftGroupPricing.regularTotal
      ) {
        return showToast(
          `Special combo price must be less than combined total (₹${draftGroupPricing.regularTotal})`
        );
      }
    }
    try {
      const payload: Partial<IModuleAddOnGroup> = {
        moduleType,
        groupName: groupName.trim(),
        addOnIds: selectedAddOnIds,
        comboDiscountEnabled,
        discountType,
        discountValue: comboDiscountEnabled ? numericDiscountVal : 0,
        badge: comboDiscountEnabled ? groupBadge.trim() : '',
        active: true,
      };
      if (editingGroupId) {
        await updatePujaModuleAddOnGroup(editingGroupId, payload);
        showToast('Add-On Group updated');
      } else {
        await createPujaModuleAddOnGroup(payload);
        showToast('Add-On Group created');
      }
      resetGroupForm();
      await loadData();
    } catch (err: any) {
      showToast(err?.message || 'Failed to save Add-On Group');
    }
  };

  const toggleAddOnInGroup = (id: string) => {
    setSelectedAddOnIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  useUnsavedChangesReporter({
    id: `module-single-addon:${moduleType}`,
    ready: !loading,
    snapshot: singleSnapshot,
    resetKey: `${moduleType}:${editingAddOnId || 'new'}:${addOnResetSeq}`,
    saveLabel: editingAddOnId ? 'Update Add-On' : 'Save Add-On',
    onSave: () => handleSaveAddOn(),
    onDiscard: (b) => {
      setName(b.name);
      setImage(b.image);
      setDescription(b.description);
      setPrice(b.price);
      setBadge(b.badge);
    },
  });

  useUnsavedChangesReporter({
    id: `module-addon-group:${moduleType}`,
    ready: !loading,
    snapshot: groupSnapshot,
    resetKey: `${moduleType}:${editingGroupId || 'new'}:${groupResetSeq}`,
    saveLabel: editingGroupId ? 'Update Group' : 'Save Group',
    onSave: () => handleSaveGroup(),
    onDiscard: (b) => {
      setGroupName(b.groupName);
      setSelectedAddOnIds(b.selectedAddOnIds);
      setComboDiscountEnabled(b.comboDiscountEnabled);
      setDiscountType(b.discountType);
      setDiscountValue(b.discountValue);
      setGroupBadge(b.groupBadge);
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
          <h1 className="view-main-title">{label} Add-Ons & Add-On Groups</h1>
          <p className="view-main-subtitle">
            Create single add-on offerings and bundle them into reusable Add-On Groups to attach to {label.toLowerCase()} listings.
          </p>
        </div>
      </div>

      <div className="puja-two-column-grid">
        {/* Left: Single Add-On CRUD */}
        <div className="grid-column" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <form className="dashboard-card" onSubmit={handleSaveAddOn}>
            <div className="card-top-header">
              <h2 className="card-heading">{editingAddOnId ? 'Edit Add-On' : 'Create Single Add-On'}</h2>
            </div>

            <div className="form-field-group" style={{ marginTop: '0.75rem' }}>
              <label className="form-field-label">Name *</label>
              <input
                className="admin-text-input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Panchamrit Mahaprasad Box"
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginTop: '0.75rem' }}>
              <div className="form-field-group">
                <label className="form-field-label">Price (INR ₹) *</label>
                <input
                  type="number"
                  min="0"
                  className="admin-text-input"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="299"
                />
              </div>
              <div className="form-field-group">
                <label className="form-field-label">Badge (Optional)</label>
                <input
                  className="admin-text-input"
                  value={badge}
                  onChange={(e) => setBadge(e.target.value)}
                  placeholder="e.g. Recommended"
                />
              </div>
            </div>

            <div style={{ marginTop: '0.75rem' }}>
              <DirectImageUploadBox
                label="Image"
                required
                value={image}
                onChange={setImage}
                folder={`${moduleType}-addons`}
                emptyHint="Click or drop an add-on image to upload"
                onUploaded={() => showToast('Add-on image uploaded')}
                onError={showToast}
              />
            </div>

            <div className="form-field-group" style={{ marginTop: '0.75rem' }}>
              <label className="form-field-label">Description (Optional)</label>
              <textarea
                rows={2}
                className="admin-textarea"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Short description shown on the add-on card"
              />
            </div>

            <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem' }}>
              <button type="submit" className="primary-publish-btn">
                {editingAddOnId ? 'Update Add-On' : 'Add Single Add-On'}
              </button>
              {editingAddOnId && (
                <button type="button" className="secondary-outline-btn" onClick={resetAddOnForm}>
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div className="dashboard-card">
            <div className="card-top-header" style={{ flexWrap: 'wrap', gap: '0.6rem' }}>
              <h2 className="card-heading">
                Single Add-Ons ({addOns.filter((a: any) => matchesDateFilter(a.createdAt || a.updatedAt, addOnDateFilter)).length})
              </h2>
              <DateFilterControl
                value={addOnDateFilter}
                onChange={setAddOnDateFilter}
                compact
                ariaLabel={`Filter ${label.toLowerCase()} add-ons by date`}
              />
            </div>
            {addOns.filter((a: any) => matchesDateFilter(a.createdAt || a.updatedAt, addOnDateFilter)).length === 0 ? (
              <p className="text-muted">
                {addOns.length === 0
                  ? 'No single add-ons created yet.'
                  : 'No add-ons match the selected date filter.'}
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', marginTop: '0.65rem' }}>
                {addOns
                  .filter((a: any) => matchesDateFilter(a.createdAt || a.updatedAt, addOnDateFilter))
                  .map((a) => {
                  const isFocused = matchesFocusId(focusId, a._id, a.name);
                  return (
                  <div
                    key={a._id}
                    data-focus-match={isFocused ? 'true' : undefined}
                    className={isFocused ? 'search-focus-highlight' : undefined}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.75rem',
                      padding: '0.65rem',
                      border: '1px solid #E2E8F0',
                      borderRadius: '8px',
                    }}
                  >
                    <img
                      src={a.image}
                      alt={a.name}
                      style={{ width: '48px', height: '48px', objectFit: 'cover', borderRadius: '6px' }}
                    />
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 600, color: '#0F172A' }}>
                        {a.name} {a.badge && <span className="card-tag gold">{a.badge}</span>}
                      </div>
                      <div style={{ fontSize: '0.78rem', color: '#64748B' }}>
                        ₹{a.price} {a.description ? `• ${a.description}` : ''}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="secondary-outline-btn"
                      style={{ padding: '0.28rem 0.6rem', fontSize: '0.75rem' }}
                      onClick={() => {
                        setEditingAddOnId(a._id || null);
                        setName(a.name);
                        setImage(a.image);
                        setDescription(a.description || '');
                        setPrice(String(a.price));
                        setBadge(a.badge || '');
                        setAddOnResetSeq((n) => n + 1);
                      }}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="secondary-outline-btn"
                      style={{ padding: '0.28rem 0.6rem', fontSize: '0.75rem', color: '#DC2626', borderColor: '#FCA5A5' }}
                      onClick={async () => {
                        if (!a._id) return;
                        await deletePujaModuleAddOn(a._id);
                        await loadData();
                      }}
                    >
                      Delete
                    </button>
                  </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right: Add-On Groups CRUD */}
        <div className="grid-column" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <form className="dashboard-card" onSubmit={handleSaveGroup}>
            <div className="card-top-header">
              <h2 className="card-heading">{editingGroupId ? 'Edit Add-On Group' : 'Create Add-On Group'}</h2>
            </div>

            <div className="form-field-group" style={{ marginTop: '0.75rem' }}>
              <label className="form-field-label">Group Name *</label>
              <input
                className="admin-text-input"
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
                placeholder="e.g. Temple Prasad & Seva Pack"
              />
            </div>

            <div className="form-field-group" style={{ marginTop: '0.85rem' }}>
              <label className="form-field-label">Select Add-Ons in Group</label>
              {addOns.length === 0 ? (
                <p className="text-muted" style={{ fontSize: '0.82rem' }}>
                  Create single add-ons on the left first.
                </p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', maxHeight: '220px', overflowY: 'auto' }}>
                  {addOns.map((a) => {
                    const id = String(a._id);
                    const checked = selectedAddOnIds.includes(id);
                    return (
                      <label
                        key={id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.6rem',
                          padding: '0.45rem 0.6rem',
                          borderRadius: '6px',
                          border: `1px solid ${checked ? '#EA580C' : '#E2E8F0'}`,
                          backgroundColor: checked ? '#FFF7ED' : '#FFFFFF',
                          cursor: 'pointer',
                          fontSize: '0.84rem',
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleAddOnInGroup(id)}
                        />
                        <span style={{ flex: 1, fontWeight: 500 }}>{a.name}</span>
                        <span style={{ color: '#64748B', fontSize: '0.78rem' }}>₹{a.price}</span>
                      </label>
                    );
                  })}
                </div>
              )}
              {selectedAddOnIds.length > 0 && (
                <div style={{ marginTop: '0.5rem', fontSize: '0.8rem', color: '#475569', fontWeight: 600 }}>
                  Individual Add-Ons Sum: ₹{draftGroupPricing.regularTotal.toLocaleString('en-IN')} ({selectedAddOnIds.length} selected)
                </div>
              )}
            </div>

            {/* Special Combo Discount Pricing */}
            <div
              style={{
                marginTop: '0.85rem',
                padding: '0.8rem',
                borderRadius: '10px',
                border: `1px solid ${comboDiscountEnabled ? '#F59E0B' : '#E2E8F0'}`,
                backgroundColor: comboDiscountEnabled ? '#FFFBEB' : '#F8FAFC',
              }}
            >
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', cursor: 'pointer', fontWeight: 700, fontSize: '0.85rem', color: '#0F172A' }}>
                <input
                  type="checkbox"
                  checked={comboDiscountEnabled}
                  onChange={(e) => setComboDiscountEnabled(e.target.checked)}
                />
                Special Combo Discount Pricing (when all group add-ons selected)
              </label>

              {comboDiscountEnabled && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.65rem', marginTop: '0.7rem' }}>
                  <div className="form-field-group">
                    <label className="form-field-label">Pricing Mode *</label>
                    <select
                      className="admin-select-input"
                      value={discountType}
                      onChange={(e) => setDiscountType(e.target.value as AddOnComboDiscountType)}
                    >
                      <option value="combo_price">Special Combo Price (₹)</option>
                      <option value="percentage">Percentage Off (%)</option>
                      <option value="flat">Flat Discount (₹ Off)</option>
                    </select>
                  </div>

                  <div className="form-field-group">
                    <label className="form-field-label">
                      {discountType === 'combo_price'
                        ? 'Combo Bundle Price (₹) *'
                        : discountType === 'percentage'
                        ? 'Discount Percent (%) *'
                        : 'Flat Savings (₹ Off) *'}
                    </label>
                    <input
                      type="number"
                      min="0"
                      max={discountType === 'percentage' ? '100' : undefined}
                      className="admin-text-input"
                      value={discountValue}
                      onChange={(e) => setDiscountValue(e.target.value)}
                      placeholder={
                        discountType === 'combo_price'
                          ? String(Math.max(1, Math.round(draftGroupPricing.regularTotal * 0.8) || 399))
                          : discountType === 'percentage'
                          ? '20'
                          : '100'
                      }
                    />
                  </div>

                  <div className="form-field-group" style={{ gridColumn: '1 / -1' }}>
                    <label className="form-field-label">Combo Offer Badge (Optional)</label>
                    <input
                      className="admin-text-input"
                      value={groupBadge}
                      onChange={(e) => setGroupBadge(e.target.value)}
                      placeholder="e.g. Best Combo Offer"
                    />
                  </div>

                  {draftGroupPricing.regularTotal > 0 && draftGroupPricing.discountAmount > 0 && (
                    <div
                      style={{
                        gridColumn: '1 / -1',
                        padding: '0.55rem 0.75rem',
                        borderRadius: '8px',
                        backgroundColor: '#ECFDF5',
                        border: '1px solid #A7F3D0',
                        color: '#065F46',
                        fontSize: '0.82rem',
                        fontWeight: 700,
                      }}
                    >
                      Combo Bundle Total: ₹{draftGroupPricing.comboPrice.toLocaleString('en-IN')} • Save ₹{draftGroupPricing.discountAmount.toLocaleString('en-IN')} ({draftGroupPricing.savingsPercent}% OFF vs ₹{draftGroupPricing.regularTotal.toLocaleString('en-IN')})
                    </div>
                  )}
                </div>
              )}
            </div>

            <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem' }}>
              <button type="submit" className="primary-publish-btn">
                {editingGroupId ? 'Update Group' : 'Save Add-On Group'}
              </button>
              {editingGroupId && (
                <button type="button" className="secondary-outline-btn" onClick={resetGroupForm}>
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div className="dashboard-card">
            <div className="card-top-header" style={{ flexWrap: 'wrap', gap: '0.6rem' }}>
              <h2 className="card-heading">
                Add-On Groups ({groups.filter((grp: any) => matchesDateFilter(grp.createdAt || grp.updatedAt, groupDateFilter)).length})
              </h2>
              <DateFilterControl
                value={groupDateFilter}
                onChange={setGroupDateFilter}
                compact
                ariaLabel={`Filter ${label.toLowerCase()} add-on groups by date`}
              />
            </div>
            {groups.filter((grp: any) => matchesDateFilter(grp.createdAt || grp.updatedAt, groupDateFilter)).length === 0 ? (
              <p className="text-muted">
                {groups.length === 0
                  ? 'No Add-On Groups created yet.'
                  : 'No add-on groups match the selected date filter.'}
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', marginTop: '0.65rem' }}>
                {groups
                  .filter((grp: any) => matchesDateFilter(grp.createdAt || grp.updatedAt, groupDateFilter))
                  .map((grp) => {
                  const grpPreview = computeGroupPricingPreview(
                    (grp.addOnIds || []).map(String),
                    Boolean(grp.comboDiscountEnabled),
                    (grp.discountType || 'combo_price') as AddOnComboDiscountType,
                    grp.discountValue ?? 0
                  );
                  return (
                    <div
                      key={grp._id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '0.75rem',
                        border: '1px solid #E2E8F0',
                        borderRadius: '8px',
                      }}
                    >
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                          <span style={{ fontWeight: 700, color: '#0F172A' }}>{grp.groupName}</span>
                          {grp.comboDiscountEnabled && grpPreview.discountAmount > 0 && (
                            <span
                              style={{
                                fontSize: '0.7rem',
                                fontWeight: 700,
                                padding: '0.15rem 0.5rem',
                                borderRadius: '999px',
                                backgroundColor: '#DCFCE7',
                                color: '#166534',
                              }}
                            >
                              {grp.badge || 'Combo'} • ₹{grpPreview.comboPrice} (Save ₹{grpPreview.discountAmount})
                            </span>
                          )}
                        </div>
                        <div style={{ fontSize: '0.78rem', color: '#64748B', marginTop: '0.15rem' }}>
                          {grp.addOnIds?.length || 0} add-on(s) included
                          {grpPreview.regularTotal > 0 ? ` • Regular total ₹${grpPreview.regularTotal}` : ''}
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: '0.4rem' }}>
                        <button
                          type="button"
                          className="secondary-outline-btn"
                          style={{ padding: '0.28rem 0.6rem', fontSize: '0.75rem' }}
                          onClick={() => {
                            setEditingGroupId(grp._id || null);
                            setGroupName(grp.groupName);
                            setSelectedAddOnIds((grp.addOnIds || []).map(String));
                            setComboDiscountEnabled(Boolean(grp.comboDiscountEnabled));
                            setDiscountType((grp.discountType || 'combo_price') as AddOnComboDiscountType);
                            setDiscountValue(
                              grp.discountValue !== undefined && grp.discountValue !== null
                                ? String(grp.discountValue)
                                : ''
                            );
                            setGroupBadge(grp.badge || '');
                            setGroupResetSeq((n) => n + 1);
                          }}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="secondary-outline-btn"
                          style={{ padding: '0.28rem 0.6rem', fontSize: '0.75rem', color: '#DC2626', borderColor: '#FCA5A5' }}
                          onClick={async () => {
                            if (!grp._id) return;
                            await deletePujaModuleAddOnGroup(grp._id);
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

export default ModuleAddOnsView;

