import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  PujaModuleType,
  ChadhavaBillingCycle,
  IModuleCategory,
  IModulePackage,
  IModuleAddOn,
  IModuleAddOnGroup,
  getPujaModuleCategories,
  createPujaModuleCategory,
  getPujaModulePackages,
  getPujaModuleAddOns,
  getPujaModuleSettings,
  getPujaModuleItem,
  createPujaModuleItem,
  updatePujaModuleItem,
} from '../../api/client';
import { RichTextEditor, stripHtml } from '../common/RichTextEditor';
import { uploadAdminMedia, reorderArrayItem } from './mediaHelper';
import DirectImageUploadBox from './DirectImageUploadBox';
import { FormViewSkeleton } from '../common/Skeleton';
import { useUnsavedChangesReporter } from '../common/UnsavedChangesContext';

interface ModuleItemFormViewProps {
  moduleType: PujaModuleType;
  existingItem?: any;
  onBack: () => void;
  onSaved: () => void;
}

function toDatetimeLocalValue(raw?: string): string {
  if (!raw) return '';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export const ModuleItemFormView: React.FC<ModuleItemFormViewProps> = ({
  moduleType,
  existingItem,
  onBack,
  onSaved,
}) => {
  const isChadhava = moduleType === 'chadhava';
  const singular = isChadhava ? 'Chadhava' : 'Puja';
  const editTargetId = existingItem?.pujaId || existingItem?._id;
  const isEdit = Boolean(editTargetId);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [attemptedSubmit, setAttemptedSubmit] = useState(false);

  const imagesInputRef = useRef<HTMLInputElement | null>(null);

  // Catalog options
  const [categories, setCategories] = useState<IModuleCategory[]>([]);
  const [packages, setPackages] = useState<IModulePackage[]>([]);
  const [addOns, setAddOns] = useState<IModuleAddOn[]>([]);
  const [addOnGroups, setAddOnGroups] = useState<IModuleAddOnGroup[]>([]);

  // Inline create category
  const [showNewCatInput, setShowNewCatInput] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');

  // Spec 1.3 Fields
  const [title, setTitle] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [categoryId, setCategoryId] = useState('');
  const [categoryName, setCategoryName] = useState('');
  const [description, setDescription] = useState('');
  const [inclusions, setInclusions] = useState('');
  const [supportWhatsApp, setSupportWhatsApp] = useState('');
  const [selectedPackageIds, setSelectedPackageIds] = useState<string[]>([]);
  const [packageOverrides, setPackageOverrides] = useState<Record<string, string>>({});
  const [pujaDate, setPujaDate] = useState('');
  const [templeDeity, setTempleDeity] = useState('');
  const [templeName, setTempleName] = useState('');
  const [locationText, setLocationText] = useState('');
  const [templeImage, setTempleImage] = useState('');
  const [aboutTemple, setAboutTemple] = useState('');
  const [bookingDeadline, setBookingDeadline] = useState('');
  const [shortDescription, setShortDescription] = useState('');
  const [benefits, setBenefits] = useState<string[]>([]);
  const [newBenefit, setNewBenefit] = useState('');
  const [featuredOnHome, setFeaturedOnHome] = useState(false);
  const [durationMinutes, setDurationMinutes] = useState('');
  const [selectedGroupIds, setSelectedGroupIds] = useState<string[]>([]);
  const [selectedAddOnIds, setSelectedAddOnIds] = useState<string[]>([]);
  const [listingStatus, setListingStatus] = useState<'Published' | 'Draft'>('Published');

  // Direct Chadhava Pricing (Chadhavas do not use Packages)
  const [oneTimeEnabled, setOneTimeEnabled] = useState(true);
  const [oneTimePrice, setOneTimePrice] = useState('');
  const [subscriptionEnabled, setSubscriptionEnabled] = useState(false);
  const [subscriptionPrice, setSubscriptionPrice] = useState('');
  const [billingCycle, setBillingCycle] = useState<ChadhavaBillingCycle>('Monthly');
  const [subscriptionBadge, setSubscriptionBadge] = useState('');

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        setLoading(true);
        const [catRes, pkgRes, addOnRes, setRes, detailRes] = await Promise.all([
          getPujaModuleCategories(moduleType),
          isChadhava ? Promise.resolve({ data: [] }) : getPujaModulePackages(moduleType),
          isChadhava ? Promise.resolve({ data: { addOns: [], groups: [] } }) : getPujaModuleAddOns(moduleType),
          getPujaModuleSettings(moduleType),
          editTargetId ? getPujaModuleItem(editTargetId).catch(() => null) : Promise.resolve(null),
        ]);
        if (!active) return;

        const loadedCats: IModuleCategory[] = Array.isArray(catRes?.data) ? catRes.data : [];
        setCategories(loadedCats);
        setPackages(Array.isArray(pkgRes?.data) ? pkgRes.data : []);
        setAddOns(Array.isArray(addOnRes?.data?.addOns) ? addOnRes.data.addOns : []);
        setAddOnGroups(Array.isArray(addOnRes?.data?.groups) ? addOnRes.data.groups : []);

        const defaultWa = setRes?.data?.defaultSupportWhatsApp || '+91 98765 43210';
        const data = detailRes?.data || existingItem;

        if (data) {
          setTitle(data.title || '');
          const imgs = Array.isArray(data.images) && data.images.length > 0
            ? data.images
            : data.cover
            ? [data.cover]
            : [];
          setImages(imgs);
          setCategoryId(data.categoryId ? String(data.categoryId) : '');
          setCategoryName(data.category || '');
          setDescription(data.description || data.subtitle || '');
          setInclusions(data.inclusions || '');
          setSupportWhatsApp(data.supportWhatsApp || defaultWa);
          setSelectedPackageIds(
            Array.isArray(data.packageIds)
              ? data.packageIds.map((p: any) => String(p?._id || p))
              : []
          );
          const initialOverrides: Record<string, string> = {};
          if (Array.isArray(data.packageOverrides)) {
            data.packageOverrides.forEach((ov: any) => {
              const pid = String(ov?.packageId || '');
              if (pid && ov?.priceOverride !== undefined && ov?.priceOverride !== null && ov?.priceOverride !== '') {
                initialOverrides[pid] = String(ov.priceOverride);
              }
            });
          } else if (Array.isArray(data.packages)) {
            data.packages.forEach((p: any) => {
              const pid = String(p?._id || p?.id || '');
              if (pid && p?.priceOverride !== undefined && p?.priceOverride !== null) {
                initialOverrides[pid] = String(p.priceOverride);
              }
            });
          }
          setPackageOverrides(initialOverrides);
          setPujaDate(toDatetimeLocalValue(data.pujaDate) || data.pujaDate || '');
          setTempleDeity(data.templeDeity || '');
          setTempleName(data.templeName || '');
          setLocationText(data.location || '');
          setTempleImage(data.templeImage || '');
          setAboutTemple(data.aboutTemple || '');
          setBookingDeadline(toDatetimeLocalValue(data.bookingDeadline));
          setShortDescription(data.shortDescription || '');
          setBenefits(Array.isArray(data.benefits) ? data.benefits : []);
          setFeaturedOnHome(Boolean(data.featuredOnHome));
          setDurationMinutes(data.durationMinutes ? String(data.durationMinutes) : '');
          setSelectedGroupIds(
            Array.isArray(data.addOnGroupIds)
              ? data.addOnGroupIds.map((g: any) => String(g?._id || g))
              : []
          );
          setSelectedAddOnIds(
            Array.isArray(data.addOnIds)
              ? data.addOnIds.map((a: any) => String(a?._id || a))
              : []
          );
          setListingStatus(
            String(data.visibility || '').toLowerCase() === 'draft' ? 'Draft' : 'Published'
          );
          if (isChadhava) {
            setOneTimeEnabled(data.oneTimeEnabled !== false);
            setOneTimePrice(
              data.oneTimePrice !== undefined && data.oneTimePrice !== null
                ? String(data.oneTimePrice)
                : data.startsFrom !== undefined
                ? String(data.startsFrom)
                : ''
            );
            setSubscriptionEnabled(Boolean(data.subscriptionEnabled));
            setSubscriptionPrice(data.subscriptionPrice ? String(data.subscriptionPrice) : '');
            setBillingCycle((data.billingCycle as ChadhavaBillingCycle) || 'Monthly');
            setSubscriptionBadge(data.subscriptionBadge || '');
          }
        } else {
          setSupportWhatsApp(defaultWa);
          if (loadedCats[0]?._id) {
            setCategoryId(String(loadedCats[0]._id));
            setCategoryName(loadedCats[0].name);
          }
        }
      } catch (err: any) {
        showToast(err?.message || 'Failed to load form data');
      } finally {
        if (active) setLoading(false);
      }
    }
    init();
    return () => {
      active = false;
    };
  }, [moduleType, editTargetId]);

  const handleUploadGallery = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    try {
      setUploading(true);
      const uploadedUrls: string[] = [];
      for (let i = 0; i < files.length; i++) {
        const res = await uploadAdminMedia(files[i], `${moduleType}-gallery`);
        uploadedUrls.push(res.url);
      }
      setImages((prev) => [...prev, ...uploadedUrls]);
      showToast(`${uploadedUrls.length} image(s) added`);
    } catch (err: any) {
      showToast(err?.message || 'Upload failed');
    } finally {
      setUploading(false);
      if (e.target) e.target.value = '';
    }
  };

  const handleQuickCreateCategory = async () => {
    if (!newCategoryName.trim()) return;
    try {
      const res = await createPujaModuleCategory({
        moduleType,
        name: newCategoryName.trim(),
        active: true,
      });
      const created: IModuleCategory = res?.data;
      if (created?._id) {
        setCategories((prev) => {
          const exists = prev.some((c) => c._id === created._id);
          return exists ? prev : [...prev, created];
        });
        setCategoryId(String(created._id));
        setCategoryName(created.name);
        setNewCategoryName('');
        setShowNewCatInput(false);
        showToast(`Category "${created.name}" selected`);
      }
    } catch (err: any) {
      showToast(err?.message || 'Failed to add category');
    }
  };

  const toggleInList = (id: string, setter: React.Dispatch<React.SetStateAction<string[]>>) => {
    setter((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const formSnapshot = useMemo(
    () => ({
      title,
      images,
      categoryId,
      categoryName,
      description,
      inclusions,
      supportWhatsApp,
      selectedPackageIds,
      packageOverrides,
      pujaDate,
      templeDeity,
      templeName,
      locationText,
      templeImage,
      aboutTemple,
      bookingDeadline,
      shortDescription,
      benefits,
      featuredOnHome,
      durationMinutes,
      selectedGroupIds,
      selectedAddOnIds,
      listingStatus,
      oneTimeEnabled,
      oneTimePrice,
      subscriptionEnabled,
      subscriptionPrice,
      billingCycle,
      subscriptionBadge,
    }),
    [
      title,
      images,
      categoryId,
      categoryName,
      description,
      inclusions,
      supportWhatsApp,
      selectedPackageIds,
      packageOverrides,
      pujaDate,
      templeDeity,
      templeName,
      locationText,
      templeImage,
      aboutTemple,
      bookingDeadline,
      shortDescription,
      benefits,
      featuredOnHome,
      durationMinutes,
      selectedGroupIds,
      selectedAddOnIds,
      listingStatus,
      oneTimeEnabled,
      oneTimePrice,
      subscriptionEnabled,
      subscriptionPrice,
      billingCycle,
      subscriptionBadge,
    ]
  );

  const handleSave = async (statusOverride?: 'Published' | 'Draft') => {
    setAttemptedSubmit(true);
    const effectiveStatus = statusOverride || listingStatus;

    if (!title.trim()) return showToast(`${singular} Title is required`);
    if (images.length < 1) return showToast('At least 1 image is required');
    if (!categoryId && !categoryName.trim()) return showToast('Category is required');
    if (!stripHtml(description)) return showToast('Description is required');
    if (!supportWhatsApp.trim()) return showToast('Customer Support WhatsApp is required');

    if (isChadhava) {
      if (!oneTimeEnabled && !subscriptionEnabled) {
        return showToast('Enable One-time purchase or Subscription');
      }
      if (oneTimeEnabled && (oneTimePrice === '' || Number(oneTimePrice) < 0)) {
        return showToast('One-time price is required when enabled');
      }
      if (subscriptionEnabled && (!subscriptionPrice || Number(subscriptionPrice) <= 0)) {
        return showToast('Subscription price is required when enabled');
      }
    } else if (selectedPackageIds.length < 1) {
      return showToast('Attach at least 1 package');
    }

    const payload = {
      moduleType,
      title: title.trim(),
      images,
      cover: images[0],
      categoryId: categoryId || undefined,
      category: categoryName,
      description,
      inclusions,
      supportWhatsApp: supportWhatsApp.trim(),
      packageIds: isChadhava ? [] : selectedPackageIds,
      packageOverrides: isChadhava
        ? []
        : selectedPackageIds
            .map((pid) => {
              const raw = String(packageOverrides[pid] ?? '').trim();
              if (raw === '') return null;
              const num = Number(raw);
              if (!Number.isFinite(num) || num < 0) return null;
              return { packageId: pid, priceOverride: num };
            })
            .filter(Boolean),
      pujaDate: pujaDate.trim(),
      templeDeity: templeDeity.trim(),
      templeName: templeName.trim(),
      location: locationText.trim(),
      templeImage: templeImage.trim(),
      aboutTemple,
      bookingDeadline: bookingDeadline.trim(),
      shortDescription: shortDescription.trim(),
      benefits,
      featuredOnHome,
      durationMinutes: durationMinutes ? Number(durationMinutes) : undefined,
      addOnGroupIds: isChadhava ? [] : selectedGroupIds,
      addOnIds: isChadhava ? [] : selectedAddOnIds,
      ...(isChadhava
        ? {
            oneTimeEnabled,
            oneTimePrice: oneTimeEnabled ? Number(oneTimePrice || 0) : 0,
            subscriptionEnabled,
            subscriptionPrice: subscriptionEnabled ? Number(subscriptionPrice || 0) : 0,
            billingCycle,
            subscriptionBadge: subscriptionBadge.trim(),
          }
        : {}),
      publishing: {
        showInFeatured: featuredOnHome,
        acceptBookings: true,
        listingStatus: effectiveStatus,
      },
    };

    try {
      setSaving(true);
      if (isEdit && editTargetId) {
        await updatePujaModuleItem(editTargetId, payload);
        showToast(`${singular} updated successfully`);
      } else {
        await createPujaModuleItem(payload);
        showToast(`${singular} created successfully`);
      }
      markSaved({ ...formSnapshot, listingStatus: effectiveStatus });
      setTimeout(() => onSaved(), 400);
    } catch (err: any) {
      showToast(err?.message || `Failed to save ${singular.toLowerCase()}`);
    } finally {
      setSaving(false);
    }
  };

  const { markSaved } = useUnsavedChangesReporter({
    id: `module-item:${moduleType}`,
    ready: !loading,
    snapshot: formSnapshot,
    resetKey: `${moduleType}:${editTargetId || 'new'}`,
    saveLabel: isEdit ? `Update ${singular}` : `Publish ${singular}`,
    isSaving: saving,
    onSave: () => handleSave(listingStatus),
    onDiscard: (b) => {
      setTitle(b.title);
      setImages(b.images);
      setCategoryId(b.categoryId);
      setCategoryName(b.categoryName);
      setDescription(b.description);
      setInclusions(b.inclusions);
      setSupportWhatsApp(b.supportWhatsApp);
      setSelectedPackageIds(b.selectedPackageIds);
      setPackageOverrides(b.packageOverrides || {});
      setPujaDate(b.pujaDate);
      setTempleDeity(b.templeDeity);
      setTempleName(b.templeName);
      setLocationText(b.locationText);
      setTempleImage(b.templeImage);
      setAboutTemple(b.aboutTemple);
      setBookingDeadline(b.bookingDeadline);
      setShortDescription(b.shortDescription);
      setBenefits(b.benefits);
      setFeaturedOnHome(b.featuredOnHome);
      setDurationMinutes(b.durationMinutes);
      setSelectedGroupIds(b.selectedGroupIds);
      setSelectedAddOnIds(b.selectedAddOnIds);
      setListingStatus(b.listingStatus);
      setOneTimeEnabled(b.oneTimeEnabled);
      setOneTimePrice(b.oneTimePrice);
      setSubscriptionEnabled(b.subscriptionEnabled);
      setSubscriptionPrice(b.subscriptionPrice);
      setBillingCycle(b.billingCycle);
      setSubscriptionBadge(b.subscriptionBadge);
    },
  });

  if (loading) {
    return (
      <div className="online-puja-view-container" style={{ padding: '1.75rem 2rem' }}>
        <FormViewSkeleton sections={3} />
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
          <h1 className="view-main-title">
            {isEdit ? `Edit ${singular}` : `Create ${singular}`}
          </h1>
          <p className="view-main-subtitle">
            Required fields (*) must be filled. Optional empty fields are automatically hidden on the app screen.
          </p>
        </div>
        <div className="title-actions">
          <button type="button" className="secondary-outline-btn" onClick={onBack}>
            ← Back to List
          </button>
          <button
            type="button"
            className="secondary-outline-btn"
            disabled={saving}
            onClick={() => handleSave('Draft')}
          >
            Save as Draft
          </button>
          <button
            type="button"
            className="primary-publish-btn"
            disabled={saving}
            onClick={() => handleSave('Published')}
          >
            {saving ? 'Saving...' : isEdit ? `Update ${singular}` : `Publish ${singular}`}
          </button>
        </div>
      </div>

      <div className="puja-two-column-grid">
        {/* LEFT COLUMN: Core Content, Rich Text, Temple & Benefits */}
        <div className="grid-column" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div className="dashboard-card">
            <div className="card-top-header">
              <h2 className="card-heading">Core Details</h2>
            </div>

            <div className="form-field-group" style={{ marginTop: '0.75rem' }}>
              <label className="form-field-label">{singular} Title *</label>
              <input
                className="admin-text-input"
                style={attemptedSubmit && !title.trim() ? { borderColor: '#DC2626' } : undefined}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={isChadhava ? 'e.g. Divine Raksha Chadhava' : 'e.g. Maha Mrityunjaya Jaap & Havan'}
              />
            </div>

            <div className="form-field-group" style={{ marginTop: '0.75rem' }}>
              <label className="form-field-label">Short Description (Optional — shown under title)</label>
              <input
                className="admin-text-input"
                value={shortDescription}
                onChange={(e) => setShortDescription(e.target.value)}
                placeholder="One-line summary shown beneath the title"
              />
            </div>

            {/* Category with inline creator */}
            <div className="form-field-group" style={{ marginTop: '0.75rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label className="form-field-label">{singular} Category *</label>
                <button
                  type="button"
                  style={{ background: 'none', border: 'none', color: '#EA580C', fontWeight: 700, fontSize: '0.78rem', cursor: 'pointer' }}
                  onClick={() => setShowNewCatInput((p) => !p)}
                >
                  {showNewCatInput ? 'Cancel' : '+ Create Category'}
                </button>
              </div>
              {showNewCatInput ? (
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <input
                    className="admin-text-input"
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    placeholder="New category name"
                  />
                  <button type="button" className="primary-publish-btn" onClick={handleQuickCreateCategory}>
                    Add
                  </button>
                </div>
              ) : (
                <select
                  className="admin-select-input"
                  value={categoryId}
                  onChange={(e) => {
                    const selected = categories.find((c) => String(c._id) === e.target.value);
                    setCategoryId(e.target.value);
                    setCategoryName(selected?.name || '');
                  }}
                >
                  <option value="">Select category...</option>
                  {categories.map((cat) => (
                    <option key={cat._id} value={String(cat._id)}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* Rich text Description */}
            <div className="form-field-group" style={{ marginTop: '0.75rem' }}>
              <label className="form-field-label">Description (Rich Text — shown in About section) *</label>
              <RichTextEditor
                value={description}
                onChange={setDescription}
                hasError={attemptedSubmit && !stripHtml(description)}
                placeholder="Write detailed significance and ritual story..."
              />
            </div>

            {/* Rich text Inclusions (Optional) */}
            <div className="form-field-group" style={{ marginTop: '0.75rem' }}>
              <label className="form-field-label">Inclusions (Optional)</label>
              <RichTextEditor
                value={inclusions}
                onChange={setInclusions}
                minHeight={95}
                placeholder="What this offering includes (bullet list or formatted text)..."
              />
            </div>

            {/* Benefits list (Optional) */}
            <div className="form-field-group" style={{ marginTop: '0.75rem' }}>
              <label className="form-field-label">Benefits (Optional list of text items)</label>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <input
                  className="admin-text-input"
                  value={newBenefit}
                  onChange={(e) => setNewBenefit(e.target.value)}
                  placeholder="Add a benefit (e.g. Removes obstacles & brings peace)"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      if (newBenefit.trim()) {
                        setBenefits((prev) => [...prev, newBenefit.trim()]);
                        setNewBenefit('');
                      }
                    }
                  }}
                />
                <button
                  type="button"
                  className="secondary-outline-btn"
                  onClick={() => {
                    if (!newBenefit.trim()) return;
                    setBenefits((prev) => [...prev, newBenefit.trim()]);
                    setNewBenefit('');
                  }}
                >
                  Add
                </button>
              </div>
              {benefits.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', marginTop: '0.5rem' }}>
                  {benefits.map((b, i) => (
                    <div
                      key={i}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '0.4rem 0.65rem',
                        backgroundColor: '#F8FAFC',
                        borderRadius: '6px',
                        fontSize: '0.84rem',
                      }}
                    >
                      <span>• {b}</span>
                      <button
                        type="button"
                        style={{ background: 'none', border: 'none', color: '#DC2626', cursor: 'pointer', fontWeight: 700 }}
                        onClick={() => setBenefits((prev) => prev.filter((_, idx) => idx !== i))}
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Temple Details Card (All Optional) */}
          <div className="dashboard-card">
            <div className="card-top-header">
              <h2 className="card-heading">Temple Details (Optional — hidden if all empty)</h2>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginTop: '0.75rem' }}>
              <div className="form-field-group">
                <label className="form-field-label">Temple Deity</label>
                <input
                  className="admin-text-input"
                  value={templeDeity}
                  onChange={(e) => setTempleDeity(e.target.value)}
                  placeholder="e.g. Lord Shiva"
                />
              </div>
              <div className="form-field-group">
                <label className="form-field-label">Temple Name</label>
                <input
                  className="admin-text-input"
                  value={templeName}
                  onChange={(e) => setTempleName(e.target.value)}
                  placeholder="e.g. Kashi Vishwanath Temple"
                />
              </div>
              <div className="form-field-group" style={{ gridColumn: '1 / -1' }}>
                <label className="form-field-label">Location</label>
                <input
                  className="admin-text-input"
                  value={locationText}
                  onChange={(e) => setLocationText(e.target.value)}
                  placeholder="e.g. Varanasi, Uttar Pradesh"
                />
              </div>
            </div>

            <div style={{ marginTop: '0.75rem' }}>
              <DirectImageUploadBox
                label="Temple Image"
                value={templeImage}
                onChange={setTempleImage}
                folder={`${moduleType}-temple`}
                emptyHint="Click or drop a temple image to upload"
                onUploaded={() => showToast('Temple image uploaded')}
                onError={showToast}
              />
            </div>

            <div className="form-field-group" style={{ marginTop: '0.75rem' }}>
              <label className="form-field-label">About Temple (Rich Text)</label>
              <RichTextEditor value={aboutTemple} onChange={setAboutTemple} minHeight={90} />
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Images Carousel, Schedule/WhatsApp, Packages, Add-ons */}
        <div className="grid-column" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {/* Images Carousel (At least 1 required, reorderable) */}
          <div className="dashboard-card">
            <div className="card-top-header">
              <h2 className="card-heading">Images Carousel * (min 1, reorderable)</h2>
              <input
                ref={imagesInputRef}
                type="file"
                accept="image/*"
                multiple
                style={{ display: 'none' }}
                onChange={handleUploadGallery}
              />
              <button
                type="button"
                className="secondary-outline-btn"
                style={{ padding: '0.35rem 0.8rem', fontSize: '0.8rem' }}
                onClick={() => imagesInputRef.current?.click()}
                disabled={uploading}
              >
                {uploading ? 'Uploading...' : '+ Upload Images'}
              </button>
            </div>

            {images.length === 0 ? (
              <div
                style={{
                  padding: '1.5rem',
                  textAlign: 'center',
                  border: `1.5px dashed ${attemptedSubmit ? '#DC2626' : '#CBD5E1'}`,
                  borderRadius: '10px',
                  marginTop: '0.6rem',
                  color: '#64748B',
                }}
              >
                Upload at least 1 image for the details carousel.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem', marginTop: '0.75rem' }}>
                {images.map((src, idx) => (
                  <div
                    key={`${src}-${idx}`}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.65rem',
                      padding: '0.5rem',
                      border: '1px solid #E2E8F0',
                      borderRadius: '8px',
                    }}
                  >
                    <img
                      src={src}
                      alt={`Slide ${idx + 1}`}
                      style={{ width: '64px', height: '48px', borderRadius: '6px', objectFit: 'cover' }}
                    />
                    <div style={{ flex: 1, fontSize: '0.8rem', color: '#334155', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {idx === 0 ? '★ Primary Cover' : `Slide ${idx + 1}`}
                    </div>
                    <button
                      type="button"
                      className="secondary-outline-btn"
                      style={{ padding: '0.25rem 0.5rem' }}
                      onClick={() => setImages((prev) => reorderArrayItem(prev, idx, idx - 1))}
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      className="secondary-outline-btn"
                      style={{ padding: '0.25rem 0.5rem' }}
                      onClick={() => setImages((prev) => reorderArrayItem(prev, idx, idx + 1))}
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      className="secondary-outline-btn"
                      style={{ padding: '0.25rem 0.5rem', color: '#DC2626' }}
                      onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Schedule, WhatsApp, Duration & Featured */}
          <div className="dashboard-card">
            <div className="card-top-header">
              <h2 className="card-heading">Schedule, Support & Visibility</h2>
            </div>

            <div className="form-field-group" style={{ marginTop: '0.75rem' }}>
              <label className="form-field-label">Customer Support WhatsApp *</label>
              <input
                className="admin-text-input"
                style={attemptedSubmit && !supportWhatsApp.trim() ? { borderColor: '#DC2626' } : undefined}
                value={supportWhatsApp}
                onChange={(e) => setSupportWhatsApp(e.target.value)}
                placeholder="+91 98765 43210"
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginTop: '0.75rem' }}>
              <div className="form-field-group">
                <label className="form-field-label">{singular} Date & Time (Optional)</label>
                <input
                  type="datetime-local"
                  className="admin-text-input"
                  value={pujaDate}
                  onChange={(e) => setPujaDate(e.target.value)}
                />
              </div>
              <div className="form-field-group">
                <label className="form-field-label">Booking Deadline (Optional)</label>
                <input
                  type="datetime-local"
                  className="admin-text-input"
                  value={bookingDeadline}
                  onChange={(e) => setBookingDeadline(e.target.value)}
                />
              </div>
              <div className="form-field-group">
                <label className="form-field-label">Duration (minutes, Optional)</label>
                <input
                  type="number"
                  min="1"
                  className="admin-text-input"
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(e.target.value)}
                  placeholder="e.g. 60"
                />
              </div>
              <div className="form-field-group">
                <label className="form-field-label">Featured on Home (Default: No)</label>
                <select
                  className="admin-select-input"
                  value={featuredOnHome ? 'yes' : 'no'}
                  onChange={(e) => setFeaturedOnHome(e.target.value === 'yes')}
                >
                  <option value="no">No</option>
                  <option value="yes">Yes — Show in Home Featured</option>
                </select>
              </div>
            </div>
          </div>

          {isChadhava ? (
            <div className="dashboard-card">
              <div className="card-top-header">
                <h2 className="card-heading">Chadhava Pricing & Plans *</h2>
              </div>
              <p className="text-muted" style={{ fontSize: '0.82rem', marginTop: '0.25rem' }}>
                Configure one-time offering and/or recurring subscription pricing directly on this Chadhava. Devotees can select any quantity cleanly without packages.
              </p>

              <div
                style={{
                  marginTop: '0.75rem',
                  padding: '0.75rem',
                  borderRadius: '10px',
                  border: '1px solid #E2E8F0',
                  backgroundColor: oneTimeEnabled ? '#FFFBF7' : '#F8FAFC',
                }}
              >
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', fontWeight: 700, fontSize: '0.88rem', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={oneTimeEnabled}
                    onChange={(e) => setOneTimeEnabled(e.target.checked)}
                  />
                  One-Time Chadhava Enabled
                </label>

                {oneTimeEnabled && (
                  <div className="form-field-group" style={{ marginTop: '0.6rem', marginBottom: 0 }}>
                    <label className="form-field-label">One-Time Price (₹) *</label>
                    <input
                      type="number"
                      min="0"
                      className="admin-text-input"
                      style={attemptedSubmit && (oneTimePrice === '' || Number(oneTimePrice) < 0) ? { borderColor: '#DC2626' } : undefined}
                      value={oneTimePrice}
                      onChange={(e) => setOneTimePrice(e.target.value)}
                      placeholder="e.g. 131"
                    />
                  </div>
                )}
              </div>

              <div
                style={{
                  marginTop: '0.75rem',
                  padding: '0.75rem',
                  borderRadius: '10px',
                  border: '1px solid #E2E8F0',
                  backgroundColor: subscriptionEnabled ? '#FFF7ED' : '#F8FAFC',
                }}
              >
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', fontWeight: 700, fontSize: '0.88rem', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={subscriptionEnabled}
                    onChange={(e) => setSubscriptionEnabled(e.target.checked)}
                  />
                  Recurring Subscription Enabled (Optional)
                </label>

                {subscriptionEnabled && (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.7rem', marginTop: '0.65rem' }}>
                    <div className="form-field-group" style={{ marginBottom: 0 }}>
                      <label className="form-field-label">Subscription Price (₹) *</label>
                      <input
                        type="number"
                        min="1"
                        className="admin-text-input"
                        style={attemptedSubmit && (!subscriptionPrice || Number(subscriptionPrice) <= 0) ? { borderColor: '#DC2626' } : undefined}
                        value={subscriptionPrice}
                        onChange={(e) => setSubscriptionPrice(e.target.value)}
                        placeholder="e.g. 101"
                      />
                    </div>
                    <div className="form-field-group" style={{ marginBottom: 0 }}>
                      <label className="form-field-label">Billing Cycle</label>
                      <select
                        className="admin-select-input"
                        value={billingCycle}
                        onChange={(e) => setBillingCycle(e.target.value as ChadhavaBillingCycle)}
                      >
                        <option value="Weekly">Weekly</option>
                        <option value="Monthly">Monthly</option>
                        <option value="Quarterly">Quarterly</option>
                        <option value="Yearly">Yearly</option>
                      </select>
                    </div>
                    <div className="form-field-group" style={{ gridColumn: '1 / -1', marginBottom: 0 }}>
                      <label className="form-field-label">Highlight Badge (Optional)</label>
                      <input
                        className="admin-text-input"
                        value={subscriptionBadge}
                        onChange={(e) => setSubscriptionBadge(e.target.value)}
                        placeholder="e.g. Most Popular / Save 20% Monthly"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <>
              {/* Packages Multi-Select, Reorder & Per-Puja Price Override (Required for Online Puja) */}
              <div className="dashboard-card">
                <div className="card-top-header">
                  <div>
                    <h2 className="card-heading">Attach Packages * ({selectedPackageIds.length} selected)</h2>
                    <p style={{ fontSize: '0.75rem', color: '#64748B', marginTop: '0.15rem' }}>
                      Rearrange package display order with ↑ / ↓ and optionally overwrite the price specifically for this puja.
                    </p>
                  </div>
                </div>
                {packages.length === 0 ? (
                  <p className="text-muted" style={{ fontSize: '0.84rem' }}>
                    No packages found in the {singular} Packages section. Create reusable packages first.
                  </p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', marginTop: '0.75rem' }}>
                    {selectedPackageIds.length > 0 && (
                      <div>
                        <div className="form-field-label" style={{ marginBottom: '0.4rem' }}>
                          Selected Order &amp; Custom Prices
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                          {selectedPackageIds.map((pid, idx) => {
                            const pkg = packages.find((p) => String(p._id) === pid);
                            if (!pkg) return null;
                            const overrideVal = packageOverrides[pid] ?? '';
                            return (
                              <div
                                key={pid}
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '0.55rem',
                                  padding: '0.55rem 0.65rem',
                                  borderRadius: '8px',
                                  border: '1px solid #EA580C',
                                  backgroundColor: '#FFF7ED',
                                  flexWrap: 'wrap',
                                }}
                              >
                                <span
                                  style={{
                                    minWidth: '24px',
                                    height: '24px',
                                    borderRadius: '999px',
                                    backgroundColor: '#EA580C',
                                    color: '#FFFFFF',
                                    fontSize: '0.74rem',
                                    fontWeight: 700,
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                  }}
                                >
                                  {idx + 1}
                                </span>
                                <div style={{ flex: '1 1 160px', minWidth: 0 }}>
                                  <div style={{ fontWeight: 700, fontSize: '0.85rem', color: '#0F172A' }}>
                                    {pkg.packageName}
                                  </div>
                                  <div style={{ fontSize: '0.74rem', color: '#64748B' }}>
                                    {pkg.devoteeCount || 1} {(pkg.devoteeCount || 1) > 1 ? 'devotees' : 'devotee'} • Default ₹{pkg.price}
                                  </div>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                                  <input
                                    type="number"
                                    min="0"
                                    className="admin-text-input"
                                    style={{ width: '120px', padding: '0.32rem 0.5rem', fontSize: '0.8rem' }}
                                    value={overrideVal}
                                    onChange={(e) =>
                                      setPackageOverrides((prev) => ({
                                        ...prev,
                                        [pid]: e.target.value,
                                      }))
                                    }
                                    placeholder={`₹${pkg.price} (default)`}
                                    title="Leave empty to use default package price"
                                  />
                                  {overrideVal !== '' && (
                                    <button
                                      type="button"
                                      className="secondary-outline-btn"
                                      style={{ padding: '0.25rem 0.45rem', fontSize: '0.72rem' }}
                                      title="Reset to default price"
                                      onClick={() =>
                                        setPackageOverrides((prev) => {
                                          const next = { ...prev };
                                          delete next[pid];
                                          return next;
                                        })
                                      }
                                    >
                                      Reset
                                    </button>
                                  )}
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                                  <button
                                    type="button"
                                    className="secondary-outline-btn"
                                    style={{ padding: '0.22rem 0.48rem' }}
                                    disabled={idx === 0}
                                    title="Move up"
                                    onClick={() =>
                                      setSelectedPackageIds((prev) => reorderArrayItem(prev, idx, idx - 1))
                                    }
                                  >
                                    ↑
                                  </button>
                                  <button
                                    type="button"
                                    className="secondary-outline-btn"
                                    style={{ padding: '0.22rem 0.48rem' }}
                                    disabled={idx === selectedPackageIds.length - 1}
                                    title="Move down"
                                    onClick={() =>
                                      setSelectedPackageIds((prev) => reorderArrayItem(prev, idx, idx + 1))
                                    }
                                  >
                                    ↓
                                  </button>
                                  <button
                                    type="button"
                                    className="secondary-outline-btn"
                                    style={{ padding: '0.22rem 0.48rem', color: '#DC2626' }}
                                    title="Remove package from this puja"
                                    onClick={() => {
                                      setSelectedPackageIds((prev) => prev.filter((id) => id !== pid));
                                      setPackageOverrides((prev) => {
                                        const next = { ...prev };
                                        delete next[pid];
                                        return next;
                                      });
                                    }}
                                  >
                                    ✕
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    <div>
                      <div className="form-field-label" style={{ marginBottom: '0.4rem' }}>
                        All Available Packages
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', maxHeight: '200px', overflowY: 'auto' }}>
                        {packages.map((pkg) => {
                          const id = String(pkg._id);
                          const checked = selectedPackageIds.includes(id);
                          return (
                            <label
                              key={id}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.6rem',
                                padding: '0.45rem 0.65rem',
                                borderRadius: '8px',
                                border: `1px solid ${checked ? '#EA580C' : attemptedSubmit && selectedPackageIds.length === 0 ? '#DC2626' : '#E2E8F0'}`,
                                backgroundColor: checked ? '#FFFBF7' : '#FFFFFF',
                                cursor: 'pointer',
                              }}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleInList(id, setSelectedPackageIds)}
                              />
                              <span style={{ flex: 1, fontWeight: 600, fontSize: '0.84rem' }}>
                                {pkg.packageName}
                                <span style={{ fontWeight: 500, fontSize: '0.76rem', color: '#64748B', marginLeft: '0.4rem' }}>
                                  ({pkg.devoteeCount || 1} {(pkg.devoteeCount || 1) > 1 ? 'devotees' : 'devotee'})
                                </span>
                              </span>
                              <span style={{ fontSize: '0.8rem', color: '#475569' }}>
                                ₹{pkg.price}
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Add-On Groups & Single Add-Ons (Optional, Online Puja only) */}
              <div className="dashboard-card">
                <div className="card-top-header">
                  <h2 className="card-heading">Attach Add-Ons & Add-On Groups (Optional)</h2>
                </div>

                <div style={{ marginTop: '0.6rem' }}>
                  <div className="form-field-label">Add-On Groups</div>
                  {addOnGroups.length === 0 ? (
                    <div style={{ fontSize: '0.8rem', color: '#94A3B8', marginBottom: '0.6rem' }}>
                      No Add-On Groups created.
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', marginBottom: '0.75rem' }}>
                      {addOnGroups.map((g) => {
                        const id = String(g._id);
                        const checked = selectedGroupIds.includes(id);
                        return (
                          <label
                            key={id}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.4rem',
                              padding: '0.4rem 0.7rem',
                              borderRadius: '999px',
                              border: `1px solid ${checked ? '#EA580C' : '#CBD5E1'}`,
                              backgroundColor: checked ? '#FFF7ED' : '#FFFFFF',
                              fontSize: '0.8rem',
                              fontWeight: 600,
                              cursor: 'pointer',
                            }}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleInList(id, setSelectedGroupIds)}
                            />
                            {g.groupName} ({g.addOnIds?.length || 0})
                            {g.comboDiscountEnabled ? ' ★ Combo' : ''}
                          </label>
                        );
                      })}
                    </div>
                  )}

                  <div className="form-field-label">Single Add-Ons</div>
                  {addOns.length === 0 ? (
                    <div style={{ fontSize: '0.8rem', color: '#94A3B8' }}>
                      No Single Add-Ons created.
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                      {addOns.map((a) => {
                        const id = String(a._id);
                        const checked = selectedAddOnIds.includes(id);
                        return (
                          <label
                            key={id}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.4rem',
                              padding: '0.4rem 0.7rem',
                              borderRadius: '999px',
                              border: `1px solid ${checked ? '#EA580C' : '#CBD5E1'}`,
                              backgroundColor: checked ? '#FFF7ED' : '#FFFFFF',
                              fontSize: '0.8rem',
                              fontWeight: 600,
                              cursor: 'pointer',
                            }}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleInList(id, setSelectedAddOnIds)}
                            />
                            {a.name} (₹{a.price})
                          </label>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default ModuleItemFormView;

