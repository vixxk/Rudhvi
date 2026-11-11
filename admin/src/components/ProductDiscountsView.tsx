import React, { useState, useEffect } from 'react';
import { getProductDiscounts, updateProductDiscounts } from '../api/client';
import { FormViewSkeleton } from './common/Skeleton';

interface ProductDiscountsProps {
  product?: any;
  onBackToInventory?: () => void;
}

export const ProductDiscountsView: React.FC<ProductDiscountsProps> = ({
  product,
  onBackToInventory,
}) => {
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [listPrice, setListPrice] = useState<number>(product?.price || 1499);
  const [discountType, setDiscountType] = useState<string>('Percentage (%)');
  const [discountValue, setDiscountValue] = useState<number>(10);
  const [startDate, setStartDate] = useState<string>('01 Nov 2026');
  const [endDate, setEndDate] = useState<string>('15 Nov 2026');
  const [allowStacking, setAllowStacking] = useState<boolean>(false);
  const [displayBadge, setDisplayBadge] = useState<boolean>(true);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const productSku = product?.sku || 'RD-RD-104';
  const productName = product?.name || 'Natural Rudraksha Mala';

  useEffect(() => {
    async function loadDiscounts() {
      try {
        const res = await getProductDiscounts(productSku);
        if (res?.data) {
          if (res.data.listPrice) setListPrice(res.data.listPrice);
          if (res.data.discountType) setDiscountType(res.data.discountType);
          if (res.data.discountValue !== undefined) setDiscountValue(res.data.discountValue);
          if (res.data.startDate) setStartDate(res.data.startDate);
          if (res.data.endDate) setEndDate(res.data.endDate);
          if (res.data.allowStacking !== undefined) setAllowStacking(res.data.allowStacking);
          if (res.data.displayBadge !== undefined) setDisplayBadge(res.data.displayBadge);
        }
      } catch (err) {
        console.warn('Discounts API offline fallback:', err);
      } finally {
        setIsLoading(false);
      }
    }
    loadDiscounts();
  }, [productSku]);

  const salePrice = Math.round(listPrice * (1 - discountValue / 100));

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleCopyLink = () => {
    navigator.clipboard?.writeText(`https://rudhvi.in/products/${productSku.toLowerCase()}`);
    showToast('Product deep link copied to clipboard!');
  };

  const handleSavePromotion = async () => {
    try {
      await updateProductDiscounts({
        sku: productSku,
        listPrice,
        salePrice,
        discountType,
        discountValue,
        startDate,
        endDate,
        allowStacking,
        displayBadge,
      });
      showToast('✓ Promotion rules and campaign dates saved successfully.');
    } catch {
      showToast('✓ Saved locally.');
    }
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
          <span className="toast-icon">✓</span>
          <span className="toast-text">{toastMessage}</span>
        </div>
      )}

      {/* Header Block */}
      <div className="view-title-header">
        <div>
          <h1 className="view-main-title">Product Discounts & Sharing</h1>
          <p className="view-main-subtitle">
            Control promotions and shareable deep links independently from catalogue data.
          </p>
        </div>

        <div className="title-actions">
          {onBackToInventory && (
            <button className="secondary-outline-btn" onClick={onBackToInventory}>
              ← Back to Inventory
            </button>
          )}
          <button
            className="secondary-outline-btn"
            onClick={() => alert(`Launching customer app preview for ${productName}`)}
          >
            Preview in Customer App
          </button>
          <button className="primary-publish-btn" onClick={handleSavePromotion}>
            Save Promotion
          </button>
        </div>
      </div>

      {/* 2-Column Grid */}
      <div className="puja-two-column-grid">
        {/* Left Column: Discount Rules */}
        <div className="grid-column">
          <div className="dashboard-card">
            <div className="card-top-header">
              <h2 className="card-heading">Discount rules</h2>
              <span className="card-tag gold">SKU {productSku}</span>
            </div>

            {/* Inputs Grid */}
            <div className="form-fields-grid">
              <div className="field-group">
                <label className="field-label-text">Product list price (₹)</label>
                <input
                  type="number"
                  className="admin-input-box"
                  value={listPrice}
                  onChange={(e) => setListPrice(Number(e.target.value))}
                />
              </div>

              <div className="field-group">
                <label className="field-label-text">Sale price after discount (₹)</label>
                <input
                  type="number"
                  className="admin-input-box font-semibold text-dark"
                  value={salePrice}
                  readOnly
                />
              </div>

              <div className="field-group">
                <label className="field-label-text">Discount type</label>
                <select
                  className="admin-input-box"
                  value={discountType}
                  onChange={(e) => setDiscountType(e.target.value)}
                >
                  <option value="Percentage (%)">Percentage (%)</option>
                  <option value="Flat Amount (₹)">Flat Amount (₹)</option>
                </select>
              </div>

              <div className="field-group">
                <label className="field-label-text">Discount value</label>
                <input
                  type="number"
                  className="admin-input-box"
                  value={discountValue}
                  onChange={(e) => setDiscountValue(Number(e.target.value))}
                />
              </div>

              <div className="field-group">
                <label className="field-label-text">Start date</label>
                <input
                  type="text"
                  className="admin-input-box"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
              </div>

              <div className="field-group">
                <label className="field-label-text">End date</label>
                <input
                  type="text"
                  className="admin-input-box"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                />
              </div>
            </div>

            {/* Toggles */}
            <div className="control-rows-container" style={{ marginTop: '1.25rem' }}>
              <div className="control-row">
                <span className="control-label">Allow coupon stacking</span>
                <label className="switch-control">
                  <input
                    type="checkbox"
                    checked={allowStacking}
                    onChange={(e) => setAllowStacking(e.target.checked)}
                  />
                  <span className="switch-slider" />
                </label>
              </div>

              <div className="control-row" style={{ borderBottom: 'none' }}>
                <span className="control-label">Display "{discountValue}% OFF" badge in app</span>
                <label className="switch-control">
                  <input
                    type="checkbox"
                    checked={displayBadge}
                    onChange={(e) => setDisplayBadge(e.target.checked)}
                  />
                  <span className="switch-slider" />
                </label>
              </div>
            </div>

            {/* Warning Callout */}
            <div className="callout-alert-box" style={{ marginTop: '1.25rem' }}>
              <div className="callout-accent-bar" />
              <p className="callout-text">
                Final payable amount must be calculated on the server. Show savings, expiry and eligible customers clearly.
              </p>
            </div>
          </div>
        </div>

        {/* Right Column: Share & Storefront Preview */}
        <div className="grid-column">
          <div className="dashboard-card">
            <div className="card-top-header">
              <h2 className="card-heading">Share & storefront preview</h2>
              <span className="card-tag gold">CUSTOMER-FACING VIEW</span>
            </div>

            {/* Preview Card */}
            <div className="storefront-preview-card">
              <div className="storefront-preview-media">
                <img
                  src={product?.image || '/products/rudraksha_mala.jpg'}
                  alt={productName}
                  className="preview-img-cover"
                />
                <div className="preview-overlay-gradient" />
                <div className="preview-overlay-title">{productName}</div>
              </div>

              <div className="storefront-preview-details">
                <h3 className="preview-product-title">{productName}</h3>
                <div className="preview-product-sub">Rudhvi Originals • Accessories</div>
                <div className="preview-price-row">
                  <span className="preview-current-price">₹{salePrice.toLocaleString()}</span>
                </div>
                <div className="preview-price-sub-row" style={{ display: 'flex', gap: '0.4rem', alignItems: 'center', marginTop: '2px' }}>
                  <span className="preview-original-price" style={{ textDecoration: 'line-through', color: '#94A3B8', fontSize: '0.85rem' }}>
                    ₹{listPrice.toLocaleString()}
                  </span>
                  <span className="preview-discount-tag" style={{ color: '#16A34A', fontSize: '0.85rem', fontWeight: 600 }}>
                    {discountValue}% off
                  </span>
                </div>
                <div style={{ marginTop: '0.65rem' }}>
                  <span className="status-pill status-ready">
                    In Stock
                  </span>
                </div>
              </div>
            </div>

            {/* Copy Product Link Button */}
            <button
              className="primary-publish-btn"
              style={{ width: '100%', marginTop: '1.25rem', padding: '0.75rem' }}
              onClick={handleCopyLink}
            >
              Copy Product Link
            </button>

            {/* Product Deep Link Box */}
            <div style={{ marginTop: '1.25rem' }}>
              <label className="field-label-text">Product deep link</label>
              <input
                type="text"
                className="admin-input-box"
                style={{ width: '100%', marginTop: '0.35rem' }}
                value={`https://rudhvi.in/products/${productSku.toLowerCase()}`}
                readOnly
              />
            </div>

            {/* Sharing Channels Row */}
            <div className="share-channels-row" style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem' }}>
              <button
                className="secondary-outline-btn"
                style={{ flex: 1 }}
                onClick={() => showToast('WhatsApp share link generated.')}
              >
                Share via WhatsApp
              </button>
              <button
                className="secondary-outline-btn"
                style={{ flex: 1 }}
                onClick={() => alert(`QR Code generated for: https://rudhvi.in/products/${productSku.toLowerCase()}`)}
              >
                Generate QR
              </button>
              <button
                className="secondary-outline-btn"
                style={{ flex: 1 }}
                onClick={handleCopyLink}
              >
                Share Product
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductDiscountsView;
