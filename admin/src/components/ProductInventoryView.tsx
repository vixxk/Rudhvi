import React, { useState, useEffect } from 'react';
import { getProductInventory } from '../api/client';
import { Skeleton, MetricsCardsSkeleton, TableSkeleton } from './common/Skeleton';

interface ProductInventoryProps {
  onSelectProductForDiscount?: (product: any) => void;
  onAddProduct?: () => void;
}

export const ProductInventoryView: React.FC<ProductInventoryProps> = ({
  onSelectProductForDiscount,
  onAddProduct,
}) => {
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [data, setData] = useState<any>({
    metrics: {
      totalProducts: 186,
      activeListings: 142,
      lowStockSkus: 11,
      discounted: 17,
    },
    items: [
      {
        id: 'prod-1',
        name: 'Natural Rudraksha Mala',
        subtitle: 'Certified listing',
        category: 'Rudraksha',
        sku: 'RD-RD-104',
        image: '/products/rudraksha_mala.jpg',
        price: 1499,
        stock: 84,
        discount: '10%',
        status: 'Live',
        action: 'Edit • Share',
      },
      {
        id: 'prod-2',
        name: 'Crystal Energy Bracelet',
        subtitle: 'Multiple sizes',
        category: 'Bracelets',
        sku: 'RD-BR-081',
        image: '/products/chakra_bracelet.jpg',
        price: 799,
        stock: 12,
        discount: '0%',
        status: 'Live',
        action: 'Edit • Share',
      },
      {
        id: 'prod-3',
        name: 'Premium Sri Yantra',
        subtitle: 'Hand-finished',
        category: 'Yantra',
        sku: 'RD-YA-021',
        image: '/products/brass_diya.jpg',
        price: 2499,
        stock: 5,
        discount: '15%',
        status: 'Low stock',
        action: 'Edit • Share',
      },
      {
        id: 'prod-4',
        name: 'Amethyst Crystal',
        subtitle: 'Natural stone',
        category: 'Crystals',
        sku: 'RD-CR-043',
        image: '/products/crystals.jpg',
        price: 1799,
        stock: 32,
        discount: '5%',
        status: 'Live',
        action: 'Edit • Share',
      },
      {
        id: 'prod-5',
        name: 'Complete Puja Samagri Kit',
        subtitle: 'Ritual essentials',
        category: 'Puja Samagri',
        sku: 'RD-PS-030',
        image: '/products/samagri.jpg',
        price: 599,
        stock: 0,
        discount: '0%',
        status: 'Out of stock',
        action: 'Restock • Edit',
      },
    ],
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedStockLevel, setSelectedStockLevel] = useState('All');
  const [selectedListingStatus, setSelectedListingStatus] = useState('All');
  const [selectedDiscounts, setSelectedDiscounts] = useState('All');

  useEffect(() => {
    async function load() {
      try {
        const res = await getProductInventory();
        if (res?.data) setData(res.data);
      } catch (err) {
        console.warn('Inventory offline fallback:', err);
      } finally {
        setIsLoading(false);
      }
    }
    load();
  }, []);

  const filteredItems = data.items.filter((item: any) => {
    const matchesSearch =
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.sku.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.category.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCat = selectedCategory === 'All' || item.category === selectedCategory;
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
    return matchesSearch && matchesCat && matchesStock && matchesListing && matchesDiscount;
  });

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
          <h1 className="view-main-title">Physical Product Inventory</h1>
          <p className="view-main-subtitle">
            Upload, list and control spiritual products, prices, discounts and stock.
          </p>
        </div>

        <div className="title-actions">
          <button
            className="secondary-outline-btn"
            onClick={() => alert('Bulk CSV / Excel import wizard initiated.')}
          >
            Bulk Import
          </button>
          <button
            className="primary-publish-btn"
            onClick={() => {
              if (onAddProduct) onAddProduct();
              else alert('Opening Add Product workflow...');
            }}
          >
            + Add Product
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
            <option value="All">Category</option>
            <option value="Rudraksha">Rudraksha</option>
            <option value="Bracelets">Bracelets</option>
            <option value="Yantra">Yantra</option>
            <option value="Crystals">Crystals</option>
            <option value="Puja Samagri">Puja Samagri</option>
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
              {filteredItems.map((item: any) => (
                <tr key={item.id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center' }}>
                      <div className="item-thumb-box" style={{ overflow: 'hidden', padding: 0 }}>
                        {item.image ? (
                          <img
                            src={item.image}
                            alt={item.name}
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                          />
                        ) : (
                          item.category === 'Rudraksha' ? '📿' : item.category === 'Bracelets' ? '✨' : item.category === 'Yantra' ? '☸️' : '📦'
                        )}
                      </div>
                      <div style={{ marginLeft: '10px' }}>
                        <div className="font-semibold text-dark">{item.name}</div>
                        <div className="text-muted" style={{ fontSize: '0.78rem' }}>{item.subtitle}</div>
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
                  <td style={{ textAlign: 'right' }}>
                    <button
                      className="table-link-btn"
                      onClick={() => {
                        if (onSelectProductForDiscount) {
                          onSelectProductForDiscount(item);
                        } else {
                          alert(`Managing discounts and deep links for ${item.name}`);
                        }
                      }}
                    >
                      {item.action || 'Edit • Share'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default ProductInventoryView;
