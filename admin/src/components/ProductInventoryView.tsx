import React, { useState, useEffect, useMemo } from 'react';
import { getProductInventory, deleteAdminProduct, getStoreCategoriesApi, IStoreCategoryRecord } from '../api/client';
import { getS3ImageUrl } from '../utils/s3';
import { Skeleton, MetricsCardsSkeleton, TableSkeleton } from './common/Skeleton';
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

interface ProductInventoryProps {
  storeType?: 'puja_samagri' | 'spiritual_store' | 'all';
  onSelectProductForDiscount?: (product: any) => void;
  onEditProduct?: (product: any) => void;
  onAddProduct?: () => void;
  onManageCategories?: () => void;
}

export const ProductInventoryView: React.FC<ProductInventoryProps> = ({
  storeType = 'all',
  onSelectProductForDiscount,
  onEditProduct,
  onAddProduct,
  onManageCategories,
}) => {
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [data, setData] = useState<any>({
    metrics: {
      totalProducts: 0,
      activeListings: 0,
      lowStockSkus: 0,
      discounted: 0,
    },
    items: [],
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedStockLevel, setSelectedStockLevel] = useState('All');
  const [selectedListingStatus, setSelectedListingStatus] = useState('All');
  const [selectedDiscounts, setSelectedDiscounts] = useState('All');
  const [dateFilter, setDateFilter] = useState<DateFilterState>(DEFAULT_DATE_FILTER);
  const [storeCategories, setStoreCategories] = useState<IStoreCategoryRecord[]>([]);
  const { focusId, focusTs } = useSearchFocusTarget();

  const isSamagri = storeType === 'puja_samagri';
  const isSpiritual = storeType === 'spiritual_store';

  const viewTitle = isSamagri
    ? 'Puja Samagri Inventory'
    : isSpiritual
    ? 'Spiritual Store Inventory'
    : 'Physical Product Inventory';

  const viewSubtitle = isSamagri
    ? 'Upload, list and control pure puja samagri, havan herbs, brass diyas and ritual kits.'
    : isSpiritual
    ? 'Upload, list and control certified malas, rudraksha, crystals, yantras and sacred bracelets.'
    : 'Upload, list and control spiritual products, prices, discounts and stock.';

  const addButtonLabel = isSamagri
    ? '+ Add Puja Samagri'
    : isSpiritual
    ? '+ Add Spiritual Item'
    : '+ Add Product';

  const categoryOptions = useMemo(() => {
    const filteredCats = storeCategories.filter(
      (c) =>
        storeType === 'all' ||
        c.storeType === storeType ||
        c.storeType === 'both'
    );
    if (filteredCats.length > 0) {
      const seen = new Set<string>();
      const opts: Array<{ value: string; label: string }> = [{ value: 'All', label: 'Category' }];
      filteredCats.forEach((c) => {
        const key = String(c.slug || c.name || '').trim();
        if (key && !seen.has(key.toLowerCase())) {
          seen.add(key.toLowerCase());
          opts.push({ value: key, label: c.name || key });
        }
      });
      return opts;
    }
    const defaults = isSamagri
      ? ['All', 'samagri', 'puja_kits', 'gangajal', 'brass_diyas', 'incense_dhoop', 'havan_samagri']
      : isSpiritual
      ? ['All', 'rudraksha', 'bracelets', 'crystals', 'gemstones', 'yantra', 'spiritual_books']
      : ['All', 'rudraksha', 'bracelets', 'yantra', 'crystals', 'samagri', 'gemstones'];
    return defaults.map((cat) => ({ value: cat, label: cat === 'All' ? 'Category' : cat }));
  }, [storeCategories, storeType, isSamagri, isSpiritual]);

  useEffect(() => {
    async function load() {
      try {
        setIsLoading(true);
        const [res, catRes] = await Promise.all([
          getProductInventory(storeType === 'all' ? undefined : storeType),
          getStoreCategoriesApi(true).catch(() => null),
        ]);
        if (res?.data) setData(res.data);
        if (Array.isArray(catRes?.data)) {
          setStoreCategories(catRes.data);
        }
      } catch (err) {
        console.warn('Inventory offline fallback:', err);
      } finally {
        setIsLoading(false);
      }
    }
    load();
  }, [storeType]);

  const categoryStoreTypeMap = useMemo(() => {
    const map = new Map<string, string>();
    storeCategories.forEach((c) => {
      if (c.slug) map.set(c.slug.toLowerCase(), c.storeType || 'both');
      if (c.name) map.set(c.name.toLowerCase(), c.storeType || 'both');
    });
    return map;
  }, [storeCategories]);

  const filteredItems = (data.items || []).filter((item: any) => {
    const itemCatLower = String(item.category || '').trim().toLowerCase();
    const mappedCatStore = categoryStoreTypeMap.get(itemCatLower);

    const isSamagriMatch = !isSamagri || (() => {
      if (item.storeType === 'puja_samagri') return true;
      if (item.storeType === 'spiritual_store') return false;
      if (mappedCatStore === 'puja_samagri' || mappedCatStore === 'both') return true;
      return (
        /samagri|havan|gangajal|thali|diya|dhoop|incense|kit/i.test(item.category) ||
        /samagri|havan|gangajal|thali|diya|dhoop|incense|kit/i.test(item.name)
      );
    })();

    const isSpiritualMatch = !isSpiritual || (() => {
      if (item.storeType === 'spiritual_store') return true;
      if (item.storeType === 'puja_samagri') return false;
      if (mappedCatStore === 'spiritual_store' || mappedCatStore === 'both') return true;
      return (
        /rudraksha|bracelet|crystal|gemstone|yantra|book|idol|mala/i.test(item.category) ||
        /rudraksha|bracelet|crystal|gemstone|yantra|book|idol|mala/i.test(item.name)
      );
    })();

    if (!isSamagriMatch || !isSpiritualMatch) return false;

    const matchesSearch =
      String(item.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      String(item.sku || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      itemCatLower.includes(searchQuery.toLowerCase());
    const matchesCat =
      selectedCategory === 'All' ||
      itemCatLower === selectedCategory.toLowerCase() ||
      itemCatLower.includes(selectedCategory.toLowerCase());
    const matchesStock =
      selectedStockLevel === 'All' ||
      (selectedStockLevel === 'In Stock' && item.stock > 10) ||
      (selectedStockLevel === 'Low Stock' && item.stock <= 10 && item.stock > 0) ||
      (selectedStockLevel === 'Out of Stock' && item.stock === 0);
    const matchesListing =
      selectedListingStatus === 'All' ||
      (selectedListingStatus === 'Live' && item.status !== 'Draft') ||
      (selectedListingStatus === 'Draft' && item.status === 'Draft');
    const matchesDiscount =
      selectedDiscounts === 'All' ||
      (selectedDiscounts === 'Discounted Only' && item.discount !== '0%');
    const matchesDate = matchesDateFilter(item.createdAt || item.updatedAt, dateFilter);
    return matchesSearch && matchesCat && matchesStock && matchesListing && matchesDiscount && matchesDate;
  }).sort((a: any, b: any) => {
    const timeA = new Date(a.createdAt || 0).getTime();
    const timeB = new Date(b.createdAt || 0).getTime();
    return timeB - timeA;
  });

  useEffect(() => {
    if (!focusId || isLoading) return;
    const existsInData = (data.items || []).some((it: any) =>
      matchesFocusId(focusId, it._id, it.id, it.sku)
    );
    const existsInFiltered = filteredItems.some((it: any) =>
      matchesFocusId(focusId, it._id, it.id, it.sku)
    );
    if (existsInData && !existsInFiltered) {
      setSearchQuery('');
      setSelectedCategory('All');
      setSelectedStockLevel('All');
      setSelectedListingStatus('All');
      setSelectedDiscounts('All');
      setDateFilter(DEFAULT_DATE_FILTER);
    }
  }, [focusId, focusTs, isLoading, data.items]);

  useAutoScrollToFocusedElement(
    focusId,
    !isLoading && filteredItems.length > 0,
    focusTs,
    filteredItems.length
  );

  if (isLoading) {
    return (
      <div className="online-puja-view-container" style={{ padding: '1.75rem 2rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.75rem' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', width: '45%' }}>
            <Skeleton width="60%" height="2rem" />
            <Skeleton width="85%" height="0.9rem" />
          </div>
          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <Skeleton width="110px" height="2.25rem" borderRadius={8} />
            <Skeleton width="140px" height="2.25rem" borderRadius={8} />
          </div>
        </div>

        <MetricsCardsSkeleton count={4} />

        <TableSkeleton rows={6} columns={7} />
      </div>
    );
  }

  return (
    <div className="online-puja-view-container">
      {/* Header Block */}
      <div className="view-title-header">
        <div>
          <h1 className="view-main-title">{viewTitle}</h1>
          <p className="view-main-subtitle">{viewSubtitle}</p>
        </div>

        <div className="title-actions">
          {onManageCategories && (
            <button
              className="secondary-outline-btn"
              onClick={onManageCategories}
            >
              Manage Categories
            </button>
          )}
          <button
            className="primary-publish-btn"
            onClick={() => {
              if (onAddProduct) onAddProduct();
              else alert('Opening Add Product workflow...');
            }}
          >
            {addButtonLabel}
          </button>
        </div>
      </div>

      {/* 4 Metric Top Cards */}
      <div className="overview-metrics-grid" style={{ marginBottom: '1.5rem' }}>
        <div className="dashboard-card metric-box">
          <div className="metric-num">{data.metrics.totalProducts}</div>
          <div className="font-semibold text-dark">Products</div>
          <div className="text-muted" style={{ fontSize: '0.75rem' }}>Across 8 categories</div>
        </div>

        <div className="dashboard-card metric-box">
          <div className="metric-num">{data.metrics.activeListings}</div>
          <div className="font-semibold text-dark">Active listings</div>
          <div className="text-muted" style={{ fontSize: '0.75rem' }}>Visible in storefront</div>
        </div>

        <div className="dashboard-card metric-box">
          <div className="metric-num" style={{ color: '#D97706' }}>{data.metrics.lowStockSkus}</div>
          <div className="font-semibold text-dark">Low-stock SKUs</div>
          <div className="text-muted" style={{ fontSize: '0.75rem' }}>Replenishment needed</div>
        </div>

        <div className="dashboard-card metric-box">
          <div className="metric-num">{data.metrics.discounted}</div>
          <div className="font-semibold text-dark">Discounted</div>
          <div className="text-muted" style={{ fontSize: '0.75rem' }}>Offer badge enabled</div>
        </div>
      </div>

      {/* Table Container Card */}
      <div className="dashboard-card">
        {/* Search & Filter Bar */}
        <div className="inventory-filter-bar" style={{ display: 'flex', gap: '0.75rem', marginBottom: '1.25rem', flexWrap: 'wrap' }}>
          <div className="search-globally-box" style={{ flex: 1, minWidth: '220px' }}>
            <span className="search-icon">🔍</span>
            <input
              type="text"
              placeholder="Search product name, SKU, category..."
              className="search-globally-input"
              style={{ width: '100%' }}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <select
            className="filter-select-input"
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
          >
            {categoryOptions.map((cat) => (
              <option key={cat.value} value={cat.value}>
                {cat.label}
              </option>
            ))}
          </select>

          <select
            className="filter-select-input"
            value={selectedStockLevel}
            onChange={(e) => setSelectedStockLevel(e.target.value)}
          >
            <option value="All">Stock level</option>
            <option value="In Stock">In Stock</option>
            <option value="Low Stock">Low Stock (&lt; 10)</option>
            <option value="Out of Stock">Out of Stock</option>
          </select>

          <select
            className="filter-select-input"
            value={selectedListingStatus}
            onChange={(e) => setSelectedListingStatus(e.target.value)}
          >
            <option value="All">Listing status</option>
            <option value="Live">Live</option>
            <option value="Draft">Draft</option>
          </select>

          <select
            className="filter-select-input"
            value={selectedDiscounts}
            onChange={(e) => setSelectedDiscounts(e.target.value)}
          >
            <option value="All">Discounts</option>
            <option value="Discounted Only">Discounted Only</option>
          </select>

          <DateFilterControl
            value={dateFilter}
            onChange={setDateFilter}
            ariaLabel="Filter products by creation date"
          />
        </div>

        {/* Products Table */}
        <div className="table-responsive-wrapper">
          <table className="admin-data-table">
            <thead>
              <tr>
                <th>PHOTO / ITEM</th>
                <th>CATEGORY</th>
                <th>SKU</th>
                <th>PRICE</th>
                <th>STOCK</th>
                <th>DISCOUNT</th>
                <th>STATUS</th>
                <th style={{ textAlign: 'right' }}>MANAGE</th>
              </tr>
            </thead>
            <tbody>
              {filteredItems.map((item: any) => {
                const isFocused = matchesFocusId(focusId, item._id, item.id, item.sku);
                return (
                <tr
                  key={item.id}
                  data-focus-match={isFocused ? 'true' : undefined}
                  className={isFocused ? 'search-focus-highlight' : undefined}
                >
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center' }}>
                      <div className="item-thumb-box" style={{ overflow: 'hidden', padding: 0 }}>
                        {item.image ? (
                          <img
                            src={getS3ImageUrl(item.image)}
                            alt={item.name}
                            onError={(e) => {
                              const el = e.currentTarget;
                              if (!el.src.includes('/products/brass_thali.jpg')) {
                                el.src = '/products/brass_thali.jpg';
                              }
                            }}
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                          />
                        ) : (
                          item.category === 'Rudraksha' ? '📿' : item.category === 'Bracelets' ? '✨' : item.category === 'Yantra' ? '☸️' : '📦'
                        )}
                      </div>
                      <div style={{ marginLeft: '10px' }}>
                        <div className="font-semibold text-dark">{item.name}</div>
                        <div className="text-muted" style={{ fontSize: '0.78rem' }}>{item.subtitle}</div>
                        {Array.isArray(item.images) && item.images.length > 1 ? (
                          <span
                            style={{
                              display: 'inline-block',
                              marginTop: '3px',
                              padding: '1px 6px',
                              borderRadius: '6px',
                              backgroundColor: '#FFF7ED',
                              border: '1px solid #FDBA74',
                              color: '#9A3412',
                              fontSize: '0.68rem',
                              fontWeight: 700,
                            }}
                          >
                            {item.images.length} photos
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </td>
                  <td className="text-muted">{item.category}</td>
                  <td className="font-mono text-dark" style={{ fontSize: '0.8rem' }}>{item.sku}</td>
                  <td className="font-semibold text-dark">₹{item.price.toLocaleString()}</td>
                  <td className="font-medium text-dark">{item.stock}</td>
                  <td className="text-muted">{item.discount}</td>
                  <td>
                    <span
                      className={`status-pill ${
                        item.status === 'Live'
                          ? 'status-open'
                          : item.status === 'Low stock'
                          ? 'status-review'
                          : 'status-full'
                      }`}
                    >
                      {item.status}
                    </span>
                  </td>
                  <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                    {onEditProduct && (
                      <button
                        className="table-link-btn"
                        style={{ marginRight: '0.65rem' }}
                        onClick={() => onEditProduct(item)}
                      >
                        Edit Details
                      </button>
                    )}
                    <button
                      className="table-link-btn"
                      style={{ marginRight: '0.65rem' }}
                      onClick={() => {
                        if (onSelectProductForDiscount) {
                          onSelectProductForDiscount(item);
                        } else {
                          alert(`Managing discounts for ${item.name}`);
                        }
                      }}
                    >
                      Discounts
                    </button>
                    <button
                      className="table-link-btn"
                      style={{ color: '#DC2626' }}
                      onClick={async () => {
                        const targetId = item._id || item.id;
                        if (!targetId || !window.confirm(`Delete "${item.name}"?`)) return;
                        try {
                          await deleteAdminProduct(targetId);
                          setData((prev: any) => ({
                            ...prev,
                            items: (prev.items || []).filter((x: any) => (x._id || x.id) !== targetId),
                          }));
                        } catch {}
                      }}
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
      </div>
    </div>
  );
};

export default ProductInventoryView;
