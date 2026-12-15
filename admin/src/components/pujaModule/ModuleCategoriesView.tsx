import React, { useEffect, useMemo, useState } from 'react';
import {
  PujaModuleType,
  IModuleCategory,
  getPujaModuleCategories,
  createPujaModuleCategory,
  updatePujaModuleCategory,
  deletePujaModuleCategory,
} from '../../api/client';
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

interface ModuleCategoriesViewProps {
  moduleType: PujaModuleType;
}

export const ModuleCategoriesView: React.FC<ModuleCategoriesViewProps> = ({ moduleType }) => {
  const label = moduleType === 'chadhava' ? 'Chadhava' : 'Puja';
  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState<IModuleCategory[]>([]);
  const [name, setName] = useState('');
  const [sortOrder, setSortOrder] = useState('0');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [dateFilter, setDateFilter] = useState<DateFilterState>(DEFAULT_DATE_FILTER);
  const [resetSeq, setResetSeq] = useState(0);
  const { focusId, focusTs } = useSearchFocusTarget();
  const focusAppliedRef = React.useRef<string>('');

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const loadCategories = async () => {
    try {
      setLoading(true);
      const res = await getPujaModuleCategories(moduleType);
      setCategories(Array.isArray(res?.data) ? res.data : []);
    } catch (err: any) {
      showToast(err?.message || 'Failed to load categories');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCategories();
  }, [moduleType]);

  useEffect(() => {
    if (loading || !focusId) return;
    const sig = `${focusId}:${focusTs}`;
    if (focusAppliedRef.current === sig) return;
    const match = categories.find((c) => matchesFocusId(focusId, c._id, c.slug, c.name));
    if (match) {
      focusAppliedRef.current = sig;
      setEditingId(match._id || null);
      setName(match.name);
      setSortOrder(String(match.sortOrder ?? 0));
      setResetSeq((n) => n + 1);
    }
  }, [loading, focusId, focusTs, categories]);

  useAutoScrollToFocusedElement(focusId, !loading && categories.length > 0, focusTs, categories.length);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setSortOrder('0');
    setResetSeq((n) => n + 1);
  };

  const categorySnapshot = useMemo(
    () => ({ name, sortOrder }),
    [name, sortOrder]
  );

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!name.trim()) {
      showToast('Category name is required');
      return;
    }
    try {
      setSaving(true);
      if (editingId) {
        await updatePujaModuleCategory(editingId, {
          name: name.trim(),
          sortOrder: Number(sortOrder) || 0,
        });
        showToast('Category updated');
      } else {
        await createPujaModuleCategory({
          moduleType,
          name: name.trim(),
          sortOrder: Number(sortOrder) || 0,
          active: true,
        });
        showToast('Category created');
      }
      resetForm();
      await loadCategories();
    } catch (err: any) {
      showToast(err?.message || 'Failed to save category');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (cat: IModuleCategory) => {
    if (!cat._id) return;
    try {
      await updatePujaModuleCategory(cat._id, { name: cat.name, sortOrder: cat.sortOrder, active: !cat.active });
      setCategories((prev) => prev.map((c) => (c._id === cat._id ? { ...c, active: !c.active } : c)));
    } catch (err: any) {
      showToast(err?.message || 'Failed to update status');
    }
  };

  const handleDelete = async (id?: string) => {
    if (!id) return;
    try {
      await deletePujaModuleCategory(id);
      setCategories((prev) => prev.filter((c) => c._id !== id));
      if (editingId === id) resetForm();
      showToast('Category deleted');
    } catch (err: any) {
      showToast(err?.message || 'Failed to delete category');
    }
  };

  useUnsavedChangesReporter({
    id: `module-categories:${moduleType}`,
    ready: !loading,
    snapshot: categorySnapshot,
    resetKey: `${moduleType}:${editingId || 'new'}:${resetSeq}`,
    saveLabel: editingId ? 'Update Category' : 'Add Category',
    isSaving: saving,
    onSave: () => handleSubmit(),
    onDiscard: (b) => {
      setName(b.name);
      setSortOrder(b.sortOrder);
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
          <h1 className="view-main-title">{label} Categories</h1>
          <p className="view-main-subtitle">
            Create and manage {label.toLowerCase()} categories selectable in {label.toLowerCase()} listings and filters.
          </p>
        </div>
      </div>

      <div className="puja-two-column-grid">
        <div className="grid-column">
          <form className="dashboard-card" onSubmit={handleSubmit}>
            <div className="card-top-header">
              <h2 className="card-heading">{editingId ? 'Edit Category' : `Add ${label} Category`}</h2>
            </div>

            <div className="form-field-group" style={{ marginTop: '0.75rem' }}>
              <label className="form-field-label">Category Name *</label>
              <input
                className="admin-text-input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Health & Longevity"
              />
            </div>

            <div className="form-field-group" style={{ marginTop: '0.85rem' }}>
              <label className="form-field-label">Display Sort Order</label>
              <input
                type="number"
                className="admin-text-input"
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
              />
            </div>

            <div style={{ display: 'flex', gap: '0.65rem', marginTop: '1.2rem' }}>
              <button type="submit" className="primary-publish-btn" disabled={saving}>
                {saving ? 'Saving...' : editingId ? 'Update Category' : 'Add Category'}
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
                Existing Categories ({categories.filter((cat: any) => matchesDateFilter(cat.createdAt || cat.updatedAt, dateFilter)).length})
              </h2>
              <DateFilterControl
                value={dateFilter}
                onChange={setDateFilter}
                compact
                ariaLabel={`Filter ${label.toLowerCase()} categories by date`}
              />
            </div>

            {categories.filter((cat: any) => matchesDateFilter(cat.createdAt || cat.updatedAt, dateFilter)).length === 0 ? (
              <p className="text-muted" style={{ padding: '1rem 0' }}>
                {categories.length === 0
                  ? 'No categories created yet. Add one using the form.'
                  : 'No categories match the selected date filter.'}
              </p>
            ) : (
              <div style={{ overflowX: 'auto', marginTop: '0.5rem' }}>
                <table className="admin-data-table" style={{ width: '100%' }}>
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Order</th>
                      <th>Status</th>
                      <th style={{ textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {categories
                      .filter((cat: any) => matchesDateFilter(cat.createdAt || cat.updatedAt, dateFilter))
                      .map((cat) => {
                      const isFocused = matchesFocusId(focusId, cat._id, cat.slug, cat.name);
                      return (
                      <tr
                        key={cat._id}
                        data-focus-match={isFocused ? 'true' : undefined}
                        className={isFocused ? 'search-focus-highlight' : undefined}
                      >
                        <td style={{ fontWeight: 600, color: '#0F172A' }}>{cat.name}</td>
                        <td>{cat.sortOrder ?? 0}</td>
                        <td>
                          <button
                            type="button"
                            className={`status-pill ${cat.active ? 'status-ready' : 'status-review'}`}
                            style={{ cursor: 'pointer', border: 'none' }}
                            onClick={() => handleToggleActive(cat)}
                          >
                            {cat.active ? 'Active' : 'Hidden'}
                          </button>
                        </td>
                        <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                          <button
                            type="button"
                            className="secondary-outline-btn"
                            style={{ padding: '0.3rem 0.65rem', fontSize: '0.78rem', marginRight: '0.4rem' }}
                            onClick={() => {
                              setEditingId(cat._id || null);
                              setName(cat.name);
                              setSortOrder(String(cat.sortOrder ?? 0));
                              setResetSeq((n) => n + 1);
                            }}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="secondary-outline-btn"
                            style={{ padding: '0.3rem 0.65rem', fontSize: '0.78rem', color: '#DC2626', borderColor: '#FCA5A5' }}
                            onClick={() => handleDelete(cat._id)}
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
    </div>
  );
};

export default ModuleCategoriesView;

