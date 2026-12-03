import React, { useState, useEffect } from 'react';
import { getProducts, Product } from '../api/client';
import { TableSkeleton } from './common/Skeleton';

export const ProductsView: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    async function load() {
      try {
        setLoading(true);
        const res = await getProducts();
        if (res?.data && Array.isArray(res.data)) {
          setProducts(res.data);
        } else {
          setProducts([]);
        }
      } catch (err) {
        console.warn('Products load error:', err);
        setProducts([]);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  return (
    <div className="online-puja-view-container">
      <div className="view-title-header">
        <div>
          <h1 className="view-main-title">Puja Samagri & Spiritual Products</h1>
          <p className="view-main-subtitle">Manage store inventory, pricing, discounts, and dispatch availability.</p>
        </div>
      </div>

      {loading ? (
        <TableSkeleton rows={6} columns={6} />
      ) : (
        <div className="dashboard-card">
          <div className="card-top-header">
            <h2 className="card-heading">Catalog Products ({products.length})</h2>
            <span className="card-tag gold">ECOMMERCE INVENTORY</span>
          </div>

          <div className="table-responsive-wrapper">
            <table className="admin-data-table">
              <thead>
                <tr>
                  <th>PRODUCT</th>
                  <th>CATEGORY</th>
                  <th>PRICE</th>
                  <th>DISCOUNT</th>
                  <th>STOCK</th>
                  <th style={{ textAlign: 'right' }}>STATUS</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p, i) => (
                  <tr key={i}>
                    <td>
                      <div className="font-semibold text-dark">{p.title}</div>
                      <div className="text-muted" style={{ fontSize: '0.8rem' }}>{p.subtitle}</div>
                    </td>
                    <td className="text-muted">{p.category}</td>
                    <td className="font-semibold text-dark">₹{p.price}</td>
                    <td className="text-muted">{p.discountPercentage ? `${p.discountPercentage}% OFF` : '—'}</td>
                    <td className="font-medium text-dark">{p.stockCount} units</td>
                    <td style={{ textAlign: 'right' }}>
                      <span className="status-pill status-open">
                        {p.inStock ? 'In Stock' : 'Out of Stock'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProductsView;
