import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  IStoreCategoryRecord,
  getAdminStoreCategoriesApi,
  createAdminStoreCategoryApi,
  updateAdminStoreCategoryApi,
  updateAdminStoreCategoryProductsApi,
  deleteAdminStoreCategoryApi,
} from '../api/client';
import DirectImageUploadBox from './pujaModule/DirectImageUploadBox';
import { uploadAdminMedia } from './pujaModule/mediaHelper';
import { getS3ImageUrl } from '../utils/s3';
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

export const StoreCategoriesView: React.FC = () => {
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState<IStoreCategoryRecord[]>([]);
  const [allProducts, setAllProducts] = useState<any[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploadingRowId, setUploadingRowId] = useState<string | null>(null);

  // Create / Edit Category Form
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [storeType, setStoreType] = useState<'puja_samagri' | 'spiritual_store' | 'both'>('both');
  const [imageUrl, setImageUrl] = useState('');
  const [sortOrder, setSortOrder] = useState('0');
  const [showInApp, setShowInApp] = useState(true);
  const [dateFilter, setDateFilter] = useState<DateFilterState>(DEFAULT_DATE_FILTER);
  const [resetSeq, setResetSeq] = useState(0);

  // Edit Category Products Modal
  const [productsModalCat, setProductsModalCat] = useState<IStoreCategoryRecord | null>(null);
  const [modalSelectedIds, setModalSelectedIds] = useState<string[]>([]);
  const [modalProductDrafts, setModalProductDrafts] = useState<
    Record<string, { title: string; price: string; inStock: boolean }>
  >({});
  const [modalSearch, setModalSearch] = useState('');
  const [savingCatProducts, setSavingCatProducts] = useState(false);
  const { focusId, focusTs } = useSearchFocusTarget();
  const focusAppliedRef = React.useRef<string>('');

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  const loadData = async () => {
    try {
      setLoading(true);
      const res = await getAdminStoreCategoriesApi();
      const cats = Array.isArray(res?.data?.categories) ? res.data.categories : [];
      const prods = Array.isArray(res?.data?.allProducts) ? res.data.allProducts : [];
      setCategories(cats);
      setAllProducts(prods);
    } catch (err: any) {
      showToast(err?.message || 'Failed to load store categories');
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
    const match = categories.find((c) => matchesFocusId(focusId, c._id, c.slug));
    if (match) {
      focusAppliedRef.current = sig;
      handleEditCategory(match);
    }
  }, [loading, focusId, focusTs, categories]);

  useAutoScrollToFocusedElement(focusId, !loading, focusTs, categories.length);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setStoreType('both');
    setImageUrl('');
    setSortOrder(String(categories.length + 1));
    setShowInApp(true);
    setResetSeq((n) => n + 1);
  };

  const formSnapshot = useMemo(
    () => ({ name, storeType, imageUrl, sortOrder, showInApp }),
    [name, storeType, imageUrl, sortOrder, showInApp]
  );

  const handleSubmitCategory = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!name.trim()) {
      showToast('Category Name is required');
      return;
    }

    const payload: Partial<IStoreCategoryRecord> = {
      name: name.trim(),
      storeType,
      imageUrl: imageUrl.trim() || '/assets/shop/brass_thali.jpg',
      sortOrder: Number(sortOrder) || 0,
      active: true,
      showInApp,
    };

    try {
      setSaving(true);
      if (editingId) {
        await updateAdminStoreCategoryApi(editingId, payload);
        showToast('Category updated');
      } else {
        await createAdminStoreCategoryApi(payload);
        showToast('New category created');
      }
      resetForm();
      await loadData();
    } catch (err: any) {
      showToast(err?.message || 'Failed to save category');
    } finally {
      setSaving(false);
    }
  };

  useUnsavedChangesReporter({
    id: 'store-categories',
    ready: !loading,
    snapshot: formSnapshot,
    resetKey: `${editingId || 'new'}:${resetSeq}`,
    saveLabel: editingId ? 'Update Category' : 'Create Category',
    isSaving: saving,
    onSave: () => handleSubmitCategory(),
    onDiscard: (b) => {
      setName(b.name);
      setStoreType(b.storeType);
      setImageUrl(b.imageUrl);
      setSortOrder(b.sortOrder);
      setShowInApp(b.showInApp);
    },
  });

  const handleEditCategory = (cat: IStoreCategoryRecord) => {
    setEditingId(cat._id || null);
    setName(cat.name || '');
    setStoreType(cat.storeType || 'both');
    setImageUrl(cat.imageUrl || '');
    setSortOrder(String(cat.sortOrder ?? 0));
    setShowInApp(cat.showInApp !== false && cat.active !== false);
    setResetSeq((n) => n + 1);
  };

  const handleToggleAppVisibility = async (cat: IStoreCategoryRecord) => {
    if (!cat._id) return;
    const nextVisible = !(cat.showInApp !== false && cat.active !== false);
    try {
      await updateAdminStoreCategoryApi(cat._id, {
        showInApp: nextVisible,
        active: nextVisible,
      });
      setCategories((prev) =>
        prev.map((c) =>
          c._id === cat._id ? { ...c, showInApp: nextVisible, active: nextVisible } : c
        )
      );
      showToast(
        nextVisible
          ? `"${cat.name}" is now shown in the mobile app.`
          : `"${cat.name}" is hidden from the mobile app.`
      );
    } catch (err: any) {
      showToast(err?.message || 'Failed to update visibility');
    }
  };

  const handleQuickImageReplace = async (cat: IStoreCategoryRecord, file?: File | null) => {
    if (!cat._id || !file) return;
    try {
      setUploadingRowId(cat._id);
      const uploaded = await uploadAdminMedia(file, 'store-categories');
      await updateAdminStoreCategoryApi(cat._id, { imageUrl: uploaded.url });
      setCategories((prev) =>
        prev.map((c) => (c._id === cat._id ? { ...c, imageUrl: uploaded.url } : c))
      );
      if (editingId === cat._id) {
        setImageUrl(uploaded.url);
      }
      showToast(`Category image updated for "${cat.name}".`);
    } catch (err: any) {
      showToast(err?.message || 'Failed to upload category image');
    } finally {
      setUploadingRowId(null);
    }
  };

  const handleDeleteCategory = async (cat: IStoreCategoryRecord) => {
    if (!cat._id) return;
    if (!window.confirm(`Delete category "${cat.name}"? Any products in it will be reassigned.`)) {
      return;
    }
    try {
      await deleteAdminStoreCategoryApi(cat._id);
      if (editingId === cat._id) resetForm();
      await loadData();
      showToast(`Category "${cat.name}" deleted.`);
    } catch (err: any) {
      showToast(err?.message || 'Failed to delete category');
    }
  };

  const openProductsModal = (cat: IStoreCategoryRecord) => {
    setProductsModalCat(cat);
    const assignedIds = allProducts
      .filter(
        (p) =>
          String(p.category || '').toLowerCase() === cat.slug.toLowerCase() ||
          String(p.category || '').toLowerCase() === cat.name.toLowerCase()
      )
      .map((p) => String(p._id));
    setModalSelectedIds(assignedIds);

    const drafts: Record<string, { title: string; price: string; inStock: boolean }> = {};
    allProducts.forEach((p) => {
      drafts[String(p._id)] = {
        title: p.title || '',
        price: String(p.price ?? 0),
        inStock: p.inStock !== false,
      };
    });
    setModalProductDrafts(drafts);
    setModalSearch('');
  };

  const handleSaveCategoryProducts = async () => {
    if (!productsModalCat?._id) return;
    try {
      setSavingCatProducts(true);
      const productUpdates = modalSelectedIds.map((pid) => {
        const d = modalProductDrafts[pid];
        return {
          id: pid,
          title: d?.title,
          price: d ? Number(d.price) : undefined,
          inStock: d?.inStock,
        };
      });
      await updateAdminStoreCategoryProductsApi(productsModalCat._id, {
        productIds: modalSelectedIds,
        productUpdates,
      });
      setProductsModalCat(null);
      await loadData();
      showToast(`Products updated for "${productsModalCat.name}".`);
    } catch (err: any) {
      showToast(err?.message || 'Failed to update category products');
    } finally {
      setSavingCatProducts(false);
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
          <h1 className="view-main-title">Store Categories &amp; App Visibility</h1>
          <p className="view-main-subtitle">
            Create categories, change category images, control which categories appear in the app, and manage category products.
          </p>
        </div>
      </div>

      <div className="puja-two-column-grid">
        {/* Left: Create / Edit Category */}
        <div className="grid-column">
          <form className="dashboard-card" onSubmit={handleSubmitCategory}>
            <div className="card-top-header">
              <h2 className="card-heading">
                {editingId ? 'Edit Store Category' : 'Create New Store Category'}
              </h2>
            </div>

            <div className="form-field-group" style={{ marginTop: '0.75rem' }}>
              <label className="form-field-label">Category Name *</label>
              <input
                className="admin-text-input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Brass Idols, Rudraksha, Havan Samagri"
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginTop: '0.75rem' }}>
              <div className="form-field-group">
                <label className="form-field-label">Store Section</label>
                <select
                  className="admin-select-input"
                  value={storeType}
                  onChange={(e) => setStoreType(e.target.value as any)}
                >
                  <option value="both">Both (Samagri &amp; Spiritual)</option>
                  <option value="puja_samagri">Puja Samagri</option>
                  <option value="spiritual_store">Spiritual Store</option>
                </select>
              </div>

              <div className="form-field-group">
                <label className="form-field-label">App Sort Order</label>
                <input
                  type="number"
                  className="admin-text-input"
                  value={sortOrder}
                  onChange={(e) => setSortOrder(e.target.value)}
                />
              </div>
            </div>

            <div style={{ marginTop: '0.85rem' }}>
              <DirectImageUploadBox
                label="Category Image"
                value={imageUrl}
                onChange={setImageUrl}
                folder="store-categories"
                emptyHint="Upload category thumbnail shown in mobile app"
                onUploaded={() => showToast('Category image uploaded')}
                onError={showToast}
              />
            </div>

            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                marginTop: '0.85rem',
                fontSize: '0.86rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={showInApp}
                onChange={(e) => setShowInApp(e.target.checked)}
              />
              Show this category in Mobile App (&ldquo;Shop by Category&rdquo;)
            </label>

            <div style={{ display: 'flex', gap: '0.65rem', marginTop: '1.15rem' }}>
              <button type="submit" className="primary-publish-btn" disabled={saving}>
                {saving ? 'Saving...' : editingId ? 'Update Category' : 'Create Category'}
              </button>
              {editingId && (
                <button type="button" className="secondary-outline-btn" onClick={resetForm}>
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>

        {/* Right: Existing Store Categories Table */}
        <div className="grid-column">
          <div className="dashboard-card">
            <div className="card-top-header" style={{ flexWrap: 'wrap', gap: '0.6rem' }}>
              <h2 className="card-heading">
                Store Categories ({categories.filter((cat: any) => matchesDateFilter(cat.createdAt || cat.updatedAt, dateFilter)).length})
              </h2>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                <DateFilterControl
                  value={dateFilter}
                  onChange={setDateFilter}
                  compact
                  ariaLabel="Filter store categories by date"
                />
                <span className="card-tag gold">SYNCED TO APP</span>
              </div>
            </div>

            {categories.filter((cat: any) => matchesDateFilter(cat.createdAt || cat.updatedAt, dateFilter)).length === 0 ? (
              <p className="text-muted" style={{ padding: '1rem 0' }}>
                {categories.length === 0 ? 'No store categories found. Create one using the form.' : 'No categories match the selected date filter.'}
              </p>
            ) : (
              <div className="table-responsive-wrapper" style={{ marginTop: '0.5rem' }}>
                <table className="admin-data-table" style={{ width: '100%' }}>
                  <thead>
                    <tr>
                      <th>CATEGORY &amp; IMAGE</th>
                      <th>SECTION</th>
                      <th>PRODUCTS</th>
                      <th>IN APP</th>
                      <th style={{ textAlign: 'right' }}>ACTIONS</th>
                    </tr>
                  </thead>
                  <tbody>
                    {categories
                      .filter((cat: any) => matchesDateFilter(cat.createdAt || cat.updatedAt, dateFilter))
                      .map((cat) => {
                      const isVisibleInApp = cat.showInApp !== false && cat.active !== false;
                      const isFocused = matchesFocusId(focusId, cat._id, cat.slug);
                      return (
                        <tr
                          key={cat._id || cat.slug}
                          data-focus-match={isFocused ? 'true' : undefined}
                          className={isFocused ? 'search-focus-highlight' : undefined}
                        >
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                              <img
                                src={getS3ImageUrl(cat.imageUrl || '/assets/shop/brass_thali.jpg')}
                                alt={cat.name}
                                style={{
                                  width: '42px',
                                  height: '42px',
                                  borderRadius: '8px',
                                  objectFit: 'cover',
                                  border: '1px solid #E2E8F0',
                                  flexShrink: 0,
                                }}
                                onError={(e) => {
                                  const el = e.currentTarget;
                                  if (!el.src.includes('/assets/shop/brass_thali.jpg')) {
                                    el.src = '/assets/shop/brass_thali.jpg';
                                  }
                                }}
                              />
                              <div>
                                <div style={{ fontWeight: 700, color: '#0F172A' }}>{cat.name}</div>
                                <div style={{ fontSize: '0.72rem', color: '#64748B' }}>
                                  #{cat.sortOrder ?? 0} • {cat.slug}
                                </div>
                                <label
                                  style={{
                                    display: 'inline-block',
                                    marginTop: '2px',
                                    fontSize: '0.72rem',
                                    color: '#C2410C',
                                    fontWeight: 700,
                                    cursor: 'pointer',
                                  }}
                                >
                                  <input
                                    type="file"
                                    accept="image/*"
                                    style={{ display: 'none' }}
                                    onChange={(e) => {
                                      handleQuickImageReplace(cat, e.target.files?.[0]);
                                      e.target.value = '';
                                    }}
                                  />
                                  {uploadingRowId === cat._id ? 'Uploading...' : 'Change Image'}
                                </label>
                              </div>
                            </div>
                          </td>
                          <td className="text-muted" style={{ fontSize: '0.78rem' }}>
                            {cat.storeType === 'puja_samagri'
                              ? 'Puja Samagri'
                              : cat.storeType === 'spiritual_store'
                              ? 'Spiritual Store'
                              : 'Both'}
                          </td>
                          <td>
                            <button
                              type="button"
                              className="secondary-outline-btn"
                              style={{ padding: '0.26rem 0.6rem', fontSize: '0.76rem' }}
                              onClick={() => openProductsModal(cat)}
                            >
                              Edit Products ({cat.productCount ?? 0})
                            </button>
                          </td>
                          <td>
                            <button
                              type="button"
                              className={`status-pill ${isVisibleInApp ? 'status-ready' : 'status-review'}`}
                              style={{ cursor: 'pointer', border: 'none' }}
                              onClick={() => handleToggleAppVisibility(cat)}
                              title="Toggle visibility in mobile app"
                            >
                              {isVisibleInApp ? 'Shown in App' : 'Hidden'}
                            </button>
                          </td>
                          <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                            <button
                              type="button"
                              className="secondary-outline-btn"
                              style={{ padding: '0.28rem 0.6rem', fontSize: '0.76rem', marginRight: '0.35rem' }}
                              onClick={() => handleEditCategory(cat)}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className="secondary-outline-btn"
                              style={{
                                padding: '0.28rem 0.6rem',
                                fontSize: '0.76rem',
                                color: '#DC2626',
                                borderColor: '#FCA5A5',
                              }}
                              onClick={() => handleDeleteCategory(cat)}
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Edit Category Products Modal */}
      {productsModalCat && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.58)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10000,
            padding: '1rem',
          }}
          onClick={() => !savingCatProducts && setProductsModalCat(null)}
        >
          <div
            className="dashboard-card"
            style={{
              width: 'min(94vw, 760px)',
              maxHeight: '88vh',
              display: 'flex',
              flexDirection: 'column',
              padding: '1.35rem',
              borderRadius: '14px',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="card-top-header" style={{ marginBottom: '0.75rem' }}>
              <div>
                <h3 className="card-heading">
                  Edit Products in &ldquo;{productsModalCat.name}&rdquo; ({modalSelectedIds.length} assigned)
                </h3>
                <p style={{ fontSize: '0.78rem', color: '#64748B', marginTop: '0.15rem' }}>
                  Check/uncheck products to assign them to this category, adjust price/stock, or open full product details.
                </p>
              </div>
              <button
                type="button"
                className="secondary-outline-btn"
                style={{ padding: '0.3rem 0.6rem' }}
                onClick={() => setProductsModalCat(null)}
              >
                ✕
              </button>
            </div>

            <input
              className="admin-text-input"
              placeholder="Search products by title or SKU..."
              value={modalSearch}
              onChange={(e) => setModalSearch(e.target.value)}
              style={{ marginBottom: '0.75rem' }}
            />

            <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.5rem', paddingRight: '0.25rem' }}>
              {allProducts
                .filter((p) => {
                  const q = modalSearch.trim().toLowerCase();
                  if (!q) return true;
                  return (
                    String(p.title || '').toLowerCase().includes(q) ||
                    String(p.sku || '').toLowerCase().includes(q) ||
                    String(p.category || '').toLowerCase().includes(q)
                  );
                })
                .map((p) => {
                  const pid = String(p._id);
                  const checked = modalSelectedIds.includes(pid);
                  const draft = modalProductDrafts[pid] || {
                    title: p.title || '',
                    price: String(p.price ?? 0),
                    inStock: p.inStock !== false,
                  };
                  return (
                    <div
                      key={pid}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.65rem',
                        padding: '0.55rem 0.7rem',
                        borderRadius: '8px',
                        border: `1px solid ${checked ? '#EA580C' : '#E2E8F0'}`,
                        backgroundColor: checked ? '#FFF7ED' : '#FFFFFF',
                        flexWrap: 'wrap',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setModalSelectedIds((prev) =>
                            prev.includes(pid) ? prev.filter((id) => id !== pid) : [...prev, pid]
                          )
                        }
                      />
                      <img
                        src={getS3ImageUrl(p.imageUrl || '/assets/shop/brass_thali.jpg')}
                        alt={p.title}
                        style={{ width: '38px', height: '38px', borderRadius: '6px', objectFit: 'cover' }}
                      />
                      <div style={{ flex: '1 1 180px', minWidth: 0 }}>
                        {checked ? (
                          <input
                            className="admin-text-input"
                            style={{ padding: '0.28rem 0.5rem', fontSize: '0.82rem' }}
                            value={draft.title}
                            onChange={(e) =>
                              setModalProductDrafts((prev) => ({
                                ...prev,
                                [pid]: { ...draft, title: e.target.value },
                              }))
                            }
                          />
                        ) : (
                          <div style={{ fontWeight: 600, fontSize: '0.84rem', color: '#0F172A' }}>{p.title}</div>
                        )}
                        <div style={{ fontSize: '0.72rem', color: '#64748B', marginTop: '2px' }}>
                          Current category: {p.category} {p.sku ? `• ${p.sku}` : ''}
                        </div>
                      </div>

                      {checked && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                          <input
                            type="number"
                            className="admin-text-input"
                            style={{ width: '88px', padding: '0.28rem 0.45rem', fontSize: '0.8rem' }}
                            value={draft.price}
                            onChange={(e) =>
                              setModalProductDrafts((prev) => ({
                                ...prev,
                                [pid]: { ...draft, price: e.target.value },
                              }))
                            }
                            title="Price ₹"
                          />
                          <label style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.76rem', whiteSpace: 'nowrap' }}>
                            <input
                              type="checkbox"
                              checked={draft.inStock}
                              onChange={(e) =>
                                setModalProductDrafts((prev) => ({
                                  ...prev,
                                  [pid]: { ...draft, inStock: e.target.checked },
                                }))
                              }
                            />
                            In Stock
                          </label>
                        </div>
                      )}

                      <button
                        type="button"
                        className="table-link-btn"
                        style={{ fontSize: '0.76rem', whiteSpace: 'nowrap' }}
                        onClick={() => {
                          setProductsModalCat(null);
                          const routePrefix =
                            p.storeType === 'puja_samagri' ? '/puja-samagri' : '/spiritual-store';
                          navigate(`${routePrefix}/edit/${pid}`, { state: { product: p } });
                        }}
                      >
                        Full Edit →
                      </button>
                    </div>
                  );
                })}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem', marginTop: '1rem', paddingTop: '0.75rem', borderTop: '1px solid #E2E8F0' }}>
              <button
                type="button"
                className="secondary-outline-btn"
                disabled={savingCatProducts}
                onClick={() => setProductsModalCat(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="primary-publish-btn"
                disabled={savingCatProducts}
                onClick={handleSaveCategoryProducts}
              >
                {savingCatProducts ? 'Saving...' : 'Save Category Products'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StoreCategoriesView;

