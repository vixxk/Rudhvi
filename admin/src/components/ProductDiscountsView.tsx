import React, { useState, useEffect, useRef, useMemo } from 'react';
import { getProductDiscounts, updateProductDiscounts } from '../api/client';
import { uploadImageToS3, getS3ImageUrl } from '../utils/s3';
import { FormViewSkeleton } from './common/Skeleton';
import { useUnsavedChangesReporter } from './common/UnsavedChangesContext';

interface ProductDiscountsProps {
  product?: any;
  storeType?: 'puja_samagri' | 'spiritual_store';
  onBackToInventory?: () => void;
}

export const ProductDiscountsView: React.FC<ProductDiscountsProps> = ({
  product,
  storeType,
  onBackToInventory,
}) => {
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [productImage, setProductImage] = useState<string>(product?.image || '');
  const [listPrice, setListPrice] = useState<number>(product?.price || 0);
  const [discountType, setDiscountType] = useState<string>('Percentage (%)');
  const [discountValue, setDiscountValue] = useState<number>(0);
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [allowStacking, setAllowStacking] = useState<boolean>(false);
  const [displayBadge, setDisplayBadge] = useState<boolean>(true);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [resolvedId, setResolvedId] = useState<string>(product?.id || product?._id || '');
  const [resolvedSku, setResolvedSku] = useState<string>(product?.sku || '');
  const [resolvedName, setResolvedName] = useState<string>(product?.name || '');

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const productSku = resolvedSku;
  const productName = resolvedName;

  useEffect(() => {
    async function loadDiscounts() {
      try {
        const lookupKey = product?.sku || product?.id || product?._id || '';
        const res = await getProductDiscounts(lookupKey);
        if (res?.data) {
          if (res.data.id) setResolvedId(res.data.id);
          if (res.data.sku) setResolvedSku(res.data.sku);
          if (res.data.productName) setResolvedName(res.data.productName);
          if (res.data.listPrice !== undefined) setListPrice(res.data.listPrice);
          if (res.data.discountType) setDiscountType(res.data.discountType);
          if (res.data.discountValue !== undefined) setDiscountValue(res.data.discountValue);
          if (res.data.startDate !== undefined) setStartDate(res.data.startDate);
          if (res.data.endDate !== undefined) setEndDate(res.data.endDate);
          if (res.data.allowStacking !== undefined) setAllowStacking(res.data.allowStacking);
          if (res.data.displayBadge !== undefined) setDisplayBadge(res.data.displayBadge);
          if (res.data.image) setProductImage(res.data.image);
        }
      } catch (err) {
        console.warn('Discounts API load error:', err);
      } finally {
        setIsLoading(false);
      }
    }
    loadDiscounts();
  }, [product?.id, product?._id, product?.sku]);

  const salePrice = Math.round(listPrice * (1 - discountValue / 100));

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      showToast('⚠️ Please select a valid image file (JPG, PNG, WebP).');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      showToast('⚠️ Image size must be under 10MB.');
      return;
    }

    setIsUploading(true);
    try {
      const s3Result = await uploadImageToS3(file, 'products');
      setProductImage(s3Result.url);
      showToast('✓ Product image uploaded to AWS S3 storage.');
    } catch (err: any) {
      console.warn('S3 upload fallback to data URL:', err);
      const reader = new FileReader();
      reader.onload = (uploadEvent) => {
        setProductImage(uploadEvent.target?.result as string);
      };
      reader.readAsDataURL(file);
      showToast('✓ Image updated locally.');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const discountSnapshot = useMemo(
    () => ({
      productImage,
      listPrice,
      discountType,
      discountValue,
      startDate,
      endDate,
      allowStacking,
      displayBadge,
    }),
    [productImage, listPrice, discountType, discountValue, startDate, endDate, allowStacking, displayBadge]
  );

  const handleSavePromotion = async () => {
    setIsSaving(true);
    try {
      await updateProductDiscounts({
        id: resolvedId || product?.id || product?._id,
        sku: productSku,
        image: productImage,
        listPrice,
        salePrice,
        discountType,
        discountValue,
        startDate,
        endDate,
        allowStacking,
        displayBadge,
      });
      markSaved(discountSnapshot);
      showToast('✓ Saved to database.');
    } catch {
      showToast('✕ Failed to save promotion to database.');
    } finally {
      setIsSaving(false);
    }
  };

  const { markSaved } = useUnsavedChangesReporter({
    id: `product-discounts:${resolvedId || product?.id || 'default'}`,
    ready: !isLoading && Boolean(resolvedId || productName),
    snapshot: discountSnapshot,
    resetKey: resolvedId || product?.id || 'default',
    saveLabel: 'Save Discount',
    isSaving,
    onSave: handleSavePromotion,
    onDiscard: (b) => {
      setProductImage(b.productImage);
      setListPrice(b.listPrice);
      setDiscountType(b.discountType);
      setDiscountValue(b.discountValue);
      setStartDate(b.startDate);
      setEndDate(b.endDate);
      setAllowStacking(b.allowStacking);
      setDisplayBadge(b.displayBadge);
    },
  });

  if (isLoading) {
    return (
      <div className="online-puja-view-container" style={{ padding: '1.75rem 2rem' }}>
        <FormViewSkeleton sections={2} />
      </div>
    );
  }

  if (!resolvedId && !productName) {
    return (
      <div className="online-puja-view-container">
        <div className="dashboard-card" style={{ padding: '3rem', textAlign: 'center', color: '#64748B' }}>
          <p style={{ marginBottom: '1rem' }}>No product found in database for pricing/discount editing.</p>
          {onBackToInventory && (
            <button className="secondary-outline-btn" onClick={onBackToInventory}>
              ← Back to Inventory
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="online-puja-view-container">
      {toastMessage && (
        <div className="admin-toast-banner">
          <span className="toast-text">{toastMessage.replace(/^[✓✕✔✖⚠️]\s*/, '')}</span>
        </div>
      )}

      {/* Hidden AWS S3 file input */}
      <input
        type="file"
        ref={fileInputRef}
        accept="image/png,image/jpeg,image/webp,image/jpg"
        style={{ display: 'none' }}
        onChange={handleImageFileChange}
      />

      {/* Header Block */}
      <div className="view-title-header">
        <div>
          <h1 className="view-main-title">Product Pricing & Discounts</h1>
          <p className="view-main-subtitle">
            Control promotions, campaign pricing and discounts independently from catalogue data.
          </p>
        </div>

        <div className="title-actions">
          {onBackToInventory && (
            <button className="secondary-outline-btn" onClick={onBackToInventory}>
              ← Back to {storeType === 'puja_samagri' ? 'Puja Samagri' : storeType === 'spiritual_store' ? 'Spiritual Store' : 'Inventory'}
            </button>
          )}
          <button
            className="primary-publish-btn"
            onClick={handleSavePromotion}
            disabled={isSaving}
          >
            {isSaving ? 'Saving...' : 'Save'}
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
          </div>
        </div>

        {/* Right Column: Storefront Preview & Editable S3 Image */}
        <div className="grid-column">
          <div className="dashboard-card">
            <div className="card-top-header">
              <h2 className="card-heading">Storefront preview</h2>
              <span className="card-tag gold">CUSTOMER-FACING VIEW</span>
            </div>

            {/* Preview Card */}
            <div className="storefront-preview-card">
              <div className="storefront-preview-media" style={{ position: 'relative' }}>
                <img
                  src={getS3ImageUrl(productImage)}
                  alt={productName}
                  className="preview-img-cover"
                />
                <div className="preview-overlay-gradient" />
                <div className="preview-overlay-title">{productName}</div>

                {/* Edit Image Overlay Button on Top-Right of Image */}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploading}
                  style={{
                    position: 'absolute',
                    top: '10px',
                    right: '10px',
                    backgroundColor: 'rgba(15, 23, 42, 0.85)',
                    color: '#FFFFFF',
                    border: '1px solid rgba(255, 255, 255, 0.4)',
                    backdropFilter: 'blur(4px)',
                    padding: '0.35rem 0.65rem',
                    borderRadius: '6px',
                    fontSize: '0.78rem',
                    fontWeight: 600,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                    cursor: isUploading ? 'not-allowed' : 'pointer',
                    zIndex: 4,
                  }}
                  title="Upload / Change Image with AWS S3"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 20h9" />
                    <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                  </svg>
                  <span>{isUploading ? 'Uploading...' : 'Edit Image'}</span>
                </button>
              </div>

              {/* Upload trigger button below preview image */}
              <div style={{ padding: '0.75rem 1rem 0 1rem' }}>
                <button
                  type="button"
                  className="secondary-outline-btn"
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.45rem',
                    fontSize: '0.82rem',
                    padding: '0.5rem 0.75rem',
                  }}
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploading}
                >
                  <span>☁️</span>
                  <span>{isUploading ? 'Uploading to AWS S3...' : 'Upload Image (AWS S3)'}</span>
                </button>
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
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductDiscountsView;
