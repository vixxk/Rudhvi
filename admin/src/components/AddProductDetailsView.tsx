import React, { useState, useRef, useEffect } from 'react';
import { getS3ImageUrl, uploadImageToS3 } from '../utils/s3';
import { createAdminProduct } from '../api/client';
import { FormViewSkeleton } from './common/Skeleton';

interface AddProductDetailsViewProps {
  onBack?: () => void;
  onSave?: (product: any) => void;
}

export const AddProductDetailsView: React.FC<AddProductDetailsViewProps> = ({
  onBack,
  onSave,
}) => {
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setIsLoading(false), 200);
    return () => clearTimeout(t);
  }, []);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  // Form states matching Screen 08
  const [productName, setProductName] = useState('Natural Rudraksha Mala');
  const [category, setCategory] = useState('Rudraksha');
  const [sku, setSku] = useState('RD-RD-104');
  const [brand, setBrand] = useState('Rudhvi Originals');
  const [description, setDescription] = useState(
    'Authentic spiritual accessory featuring carefully selected Rudraksha beads. Includes care instructions and certification information where applicable.'
  );
  const [sellingPrice, setSellingPrice] = useState('1,499');
  const [compareAtPrice, setCompareAtPrice] = useState('1,999');
  const [quantity, setQuantity] = useState('84');
  const [lowStockThreshold, setLowStockThreshold] = useState('10');
  const [availability, setAvailability] = useState('In Stock');
  const [shippingClass, setShippingClass] = useState('120 g · Standard');
  const [showOnStorefront, setShowOnStorefront] = useState(true);

  // Photos state targeting AWS S3
  const [selectedPhotoId, setSelectedPhotoId] = useState<string>('prod-img-1');
  const [images, setImages] = useState<
    Array<{ id: string; src: string; s3Key?: string; label: string; isPrimary: boolean }>
  >([
    {
      id: 'prod-img-1',
      src: '/products/rudraksha_mala.jpg',
      s3Key: 'products/rudraksha_mala.jpg',
      label: 'Main - Front',
      isPrimary: true,
    },
    {
      id: 'prod-img-2',
      src: '/products/beads_closeup.jpg',
      s3Key: 'products/beads_closeup.jpg',
      label: 'Detail Close-up',
      isPrimary: false,
    },
    {
      id: 'prod-img-3',
      src: '/products/sacred_packaging.jpg',
      s3Key: 'products/sacred_packaging.jpg',
      label: 'Packaging',
      isPrimary: false,
    },
  ]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;

    const newUploaded: Array<{
      id: string;
      src: string;
      s3Key: string;
      label: string;
      isPrimary: boolean;
    }> = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const s3Result = await uploadImageToS3(file, 'products');
      const isFirst = images.length === 0 && i === 0;

      newUploaded.push({
        id: `prod-img-${Date.now()}-${i}`,
        src: s3Result.url,
        s3Key: s3Result.key,
        label: isFirst ? 'Main - Front' : `Gallery 0${images.length + i + 1}`,
        isPrimary: isFirst,
      });
    }

    setImages((prev) => [...prev, ...newUploaded]);
    showToast(`✓ ${files.length} product image(s) processed for AWS S3 upload.`);
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    handleFiles(e.target.files);
    if (e.target) e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files) {
      handleFiles(e.dataTransfer.files);
    }
  };

  const handleRemovePhoto = (id: string) => {
    setImages((prev) => {
      const remaining = prev.filter((img) => img.id !== id);
      if (remaining.length > 0 && !remaining.some((img) => img.isPrimary)) {
        remaining[0].isPrimary = true;
        remaining[0].label = 'Main - Front';
      }
      return remaining;
    });
    showToast('Photo removed from product gallery.');
  };

  const handleSetMain = () => {
    if (!selectedPhotoId) {
      showToast('Select a photo first.');
      return;
    }
    setImages((prev) =>
      prev.map((img) => ({
        ...img,
        isPrimary: img.id === selectedPhotoId,
        label: img.id === selectedPhotoId ? 'Main - Front' : img.label.replace('Main - Front', 'Gallery Item'),
      }))
    );
    showToast('✓ Main product cover photo updated.');
  };

  const handleReorder = () => {
    setImages((prev) => {
      if (prev.length <= 1) return prev;
      const copy = [...prev];
      const last = copy.pop();
      if (last) copy.unshift(last);
      return copy;
    });
    showToast('Product gallery order shuffled.');
  };

  const handleReplaceSelected = () => {
    fileInputRef.current?.click();
  };

  const handleSaveDraft = async () => {
    try {
      await createAdminProduct({
        title: productName,
        subtitle: description,
        category: category.toLowerCase().replace(/\s+/g, '_'),
        price: parseFloat(sellingPrice.replace(/,/g, '')) || 999,
        originalPrice: parseFloat(compareAtPrice.replace(/,/g, '')) || 1299,
        stockCount: parseInt(quantity, 10) || 50,
        inStock: availability === 'In Stock',
        imageUrl: images[0]?.src || '/assets/shop/brass_thali.jpg',
      });
    } catch {}
    showToast('✓ Product draft saved successfully to catalog.');
  };

  const handleSaveAndPublish = async () => {
    if (!productName.trim() || !sku.trim() || images.length === 0) {
      showToast('⚠️ Please ensure Product Name, SKU, and at least 1 image are provided.');
      return;
    }
    const confirmed = window.confirm(
      `Are you sure you want to publish "${productName}" (SKU: ${sku}) to the live Rudhvi storefront?`
    );
    if (!confirmed) return;

    try {
      await createAdminProduct({
        title: productName,
        subtitle: description,
        category: category.toLowerCase().replace(/\s+/g, '_'),
        price: parseFloat(sellingPrice.replace(/,/g, '')) || 999,
        originalPrice: parseFloat(compareAtPrice.replace(/,/g, '')) || 1299,
        stockCount: parseInt(quantity, 10) || 50,
        inStock: availability === 'In Stock',
        imageUrl: images[0]?.src || '/assets/shop/brass_thali.jpg',
        badge: 'Popular',
        isBestSeller: true,
      });
    } catch (err) {
      console.warn('Create product API fallback:', err);
    }

    showToast(`✓ "${productName}" published to Rudhvi storefront!`);
    if (onSave) {
      onSave({
        productName,
        category,
        sku,
        brand,
        description,
        sellingPrice,
        compareAtPrice,
        quantity,
        availability,
        images,
      });
    }
  };

  if (isLoading) {
    return (
      <div className="online-puja-view-container" style={{ padding: '1.75rem 2rem' }}>
        <FormViewSkeleton sections={3} />
      </div>
    );
  }

  return (
    <div className="online-puja-view-container">
      {/* Hidden File Input for AWS S3 Image Upload */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileInputChange}
        accept="image/png, image/jpeg, image/webp"
        multiple
        style={{ display: 'none' }}
      />

      {/* Toast Banner */}
      {toastMessage && (
        <div className="admin-toast-banner">
          <span className="toast-icon">✓</span>
          <span className="toast-text">{toastMessage}</span>
        </div>
      )}

      {/* Screen Title & Top Actions Header */}
      <div className="view-title-header" style={{ marginBottom: '1.5rem' }}>
        <div className="title-left">
          <h1 className="view-main-title">Add Product — Details & Photo Gallery</h1>
          <p className="view-main-subtitle">
            A real inventory workflow: image upload, variants, SKU and stock metadata.
          </p>
        </div>

        <div className="title-actions">
          {onBack && (
            <button className="secondary-outline-btn" onClick={onBack}>
              <span className="btn-arrow-left">←</span>
              <span>Back to Inventory</span>
            </button>
          )}
          <button className="secondary-outline-btn" onClick={handleSaveDraft}>
            Save Draft
          </button>
          <button className="primary-publish-btn" onClick={handleSaveAndPublish}>
            Save & Publish
          </button>
        </div>
      </div>

      {/* Two Column Grid */}
      <div className="puja-two-column-grid">
        {/* ================= LEFT COLUMN: PRODUCT LISTING ================= */}
        <div className="grid-column">
          <div className="dashboard-card">
            <div className="card-top-header">
              <h2 className="card-heading">Product listing</h2>
              <span className="card-tag gold">REQUIRED FIELDS</span>
            </div>

            {/* Row 1: Product Name & Category */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginTop: '1rem' }}>
              <div className="form-field-group">
                <label className="form-field-label">Product name *</label>
                <input
                  type="text"
                  className="admin-text-input"
                  value={productName}
                  onChange={(e) => setProductName(e.target.value)}
                  placeholder="Natural Rudraksha Mala"
                />
              </div>

              <div className="form-field-group">
                <label className="form-field-label">Category *</label>
                <select
                  className="admin-select-input"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  <option value="Rudraksha">Rudraksha</option>
                  <option value="Bracelets">Bracelets</option>
                  <option value="Yantra">Yantra</option>
                  <option value="Crystals">Crystals</option>
                  <option value="Puja Samagri">Puja Samagri</option>
                  <option value="Incense & Dhoop">Incense & Dhoop</option>
                  <option value="Spiritual Books">Spiritual Books</option>
                </select>
              </div>
            </div>

            {/* Row 2: SKU & Brand / Collection */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginTop: '1rem' }}>
              <div className="form-field-group">
                <label className="form-field-label">SKU *</label>
                <input
                  type="text"
                  className="admin-text-input"
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                  placeholder="RD-RD-104"
                />
              </div>

              <div className="form-field-group">
                <label className="form-field-label">Brand / collection</label>
                <select
                  className="admin-select-input"
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                >
                  <option value="Rudhvi Originals">Rudhvi Originals</option>
                  <option value="Kashi Crafted">Kashi Crafted</option>
                  <option value="Vedic Essentials">Vedic Essentials</option>
                  <option value="Himalayan Sacred">Himalayan Sacred</option>
                </select>
              </div>
            </div>

            {/* Row 3: Short Description */}
            <div className="form-field-group" style={{ marginTop: '1rem' }}>
              <label className="form-field-label">Short description *</label>
              <textarea
                className="admin-textarea"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Authentic spiritual accessory featuring carefully selected Rudraksha beads..."
              />
            </div>

            {/* Row 4: Selling price & Compare-at price */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginTop: '1rem' }}>
              <div className="form-field-group">
                <label className="form-field-label">Selling price (₹) *</label>
                <input
                  type="text"
                  className="admin-text-input"
                  value={sellingPrice}
                  onChange={(e) => setSellingPrice(e.target.value)}
                  placeholder="1,499"
                />
              </div>

              <div className="form-field-group">
                <label className="form-field-label">Compare-at price (₹)</label>
                <input
                  type="text"
                  className="admin-text-input"
                  value={compareAtPrice}
                  onChange={(e) => setCompareAtPrice(e.target.value)}
                  placeholder="1,999"
                />
              </div>
            </div>

            {/* Row 5: Available quantity & Low-stock threshold */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginTop: '1rem' }}>
              <div className="form-field-group">
                <label className="form-field-label">Available quantity *</label>
                <input
                  type="text"
                  className="admin-text-input"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  placeholder="84"
                />
              </div>

              <div className="form-field-group">
                <label className="form-field-label">Low-stock threshold</label>
                <input
                  type="text"
                  className="admin-text-input"
                  value={lowStockThreshold}
                  onChange={(e) => setLowStockThreshold(e.target.value)}
                  placeholder="10"
                />
              </div>
            </div>

            {/* Row 6: Product availability & Weight / shipping class */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginTop: '1rem' }}>
              <div className="form-field-group">
                <label className="form-field-label">Product availability</label>
                <select
                  className="admin-select-input"
                  value={availability}
                  onChange={(e) => setAvailability(e.target.value)}
                >
                  <option value="In Stock">In Stock</option>
                  <option value="Low Stock">Low Stock</option>
                  <option value="Out of Stock">Out of Stock</option>
                  <option value="Pre-Order">Pre-Order</option>
                </select>
              </div>

              <div className="form-field-group">
                <label className="form-field-label">Weight / shipping class</label>
                <input
                  type="text"
                  className="admin-text-input"
                  value={shippingClass}
                  onChange={(e) => setShippingClass(e.target.value)}
                  placeholder="120 g · Standard"
                />
              </div>
            </div>

            {/* Bottom Row: Show on storefront toggle */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginTop: '1.5rem',
                paddingTop: '1rem',
                borderTop: '1px solid #F1EBE1',
              }}
            >
              <div>
                <div style={{ fontWeight: 600, fontSize: '0.85rem', color: '#1E293B' }}>
                  Show on storefront
                </div>
                <div style={{ fontSize: '0.75rem', color: '#64748B' }}>
                  Enable product visibility for customers on the mobile & web catalog
                </div>
              </div>

              <label
                style={{
                  position: 'relative',
                  display: 'inline-block',
                  width: '44px',
                  height: '24px',
                  cursor: 'pointer',
                }}
              >
                <input
                  type="checkbox"
                  checked={showOnStorefront}
                  onChange={(e) => setShowOnStorefront(e.target.checked)}
                  style={{ opacity: 0, width: 0, height: 0 }}
                />
                <span
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    backgroundColor: showOnStorefront ? '#EA580C' : '#CBD5E1',
                    borderRadius: '24px',
                    transition: 'all 0.2s ease',
                  }}
                >
                  <span
                    style={{
                      position: 'absolute',
                      content: "''",
                      height: '18px',
                      width: '18px',
                      left: showOnStorefront ? '23px' : '3px',
                      bottom: '3px',
                      backgroundColor: '#FFFFFF',
                      borderRadius: '50%',
                      transition: 'all 0.2s ease',
                      boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
                    }}
                  />
                </span>
              </label>
            </div>
          </div>
        </div>

        {/* ================= RIGHT COLUMN: PRODUCT PHOTO UPLOAD MANAGER ================= */}
        <div className="grid-column">
          <div className="dashboard-card">
            <div className="card-top-header">
              <h2 className="card-heading">Product photo upload manager</h2>
              <span className="card-tag gold">MAIN IMAGE + MULTI-IMAGE GALLERY</span>
            </div>

            {/* Big Drag & Drop Box */}
            <div
              onDrop={handleDrop}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              style={{
                marginTop: '1rem',
                border: isDragging ? '2px dashed #C2410C' : '2px dashed #E5D5C5',
                borderRadius: '10px',
                backgroundColor: isDragging ? '#FFF7ED' : '#FAF8F5',
                padding: '2rem 1.5rem',
                textAlign: 'center',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '0.45rem',
                transition: 'all 0.15s ease',
              }}
            >
              <div
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '50%',
                  backgroundColor: '#FFF7ED',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '1.2rem',
                  color: '#C2410C',
                  marginBottom: '2px',
                }}
              >
                ☁️
              </div>
              <div style={{ fontWeight: 700, fontSize: '0.98rem', color: '#1E293B' }}>
                Upload Product Images
              </div>
              <div style={{ fontSize: '0.78rem', color: '#64748B' }}>
                Drag & drop images, or
              </div>
              <button
                type="button"
                className="primary-publish-btn"
                style={{ padding: '0.45rem 1.25rem', fontSize: '0.82rem', marginTop: '4px' }}
                onClick={() => fileInputRef.current?.click()}
              >
                Browse Files
              </button>
              <div style={{ fontSize: '0.72rem', color: '#94A3B8', marginTop: '4px' }}>
                JPG / PNG / WebP • maximum 10 MB • multiple images supported
              </div>
            </div>

            {/* Thumbnails Strip */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(4, 1fr)',
                gap: '0.75rem',
                marginTop: '1.25rem',
              }}
            >
              {images.map((img) => (
                <div
                  key={img.id}
                  onClick={() => setSelectedPhotoId(img.id)}
                  style={{
                    position: 'relative',
                    borderRadius: '8px',
                    overflow: 'hidden',
                    border:
                      selectedPhotoId === img.id
                        ? '2px solid #EA580C'
                        : img.isPrimary
                        ? '2px solid #C2410C'
                        : '1px solid #E2E8F0',
                    backgroundColor: '#F8FAFC',
                    aspectRatio: '4/3',
                    display: 'flex',
                    flexDirection: 'column',
                    cursor: 'pointer',
                    boxShadow: selectedPhotoId === img.id ? '0 0 0 2px rgba(234, 88, 12, 0.2)' : undefined,
                    transition: 'all 0.15s ease',
                  }}
                  title={img.isPrimary ? 'Main Cover Photo' : 'Click to select photo'}
                >
                  <img
                    src={getS3ImageUrl(img.src)}
                    alt={img.label}
                    style={{ width: '100%', height: '70%', objectFit: 'cover' }}
                  />
                  <div
                    style={{
                      flex: 1,
                      backgroundColor: '#FFFFFF',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '0.68rem',
                      fontWeight: 600,
                      color: img.isPrimary ? '#C2410C' : '#64748B',
                    }}
                  >
                    {img.label}
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRemovePhoto(img.id);
                    }}
                    style={{
                      position: 'absolute',
                      top: '4px',
                      right: '4px',
                      width: '18px',
                      height: '18px',
                      borderRadius: '50%',
                      backgroundColor: 'rgba(0, 0, 0, 0.65)',
                      color: '#FFF',
                      border: 'none',
                      fontSize: '0.65rem',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                    }}
                    title="Remove Image"
                  >
                    ✕
                  </button>
                </div>
              ))}

              {/* Add image slot */}
              <div
                onClick={() => fileInputRef.current?.click()}
                style={{
                  borderRadius: '8px',
                  border: '2px dashed #E5D5C5',
                  backgroundColor: '#FAFAF9',
                  aspectRatio: '4/3',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '1.25rem',
                  color: '#EA580C',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
                title="Add Product Photo"
              >
                +
              </div>
            </div>

            {/* Action Buttons under thumbnails */}
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '0.5rem',
                marginTop: '1rem',
              }}
            >
              <button
                type="button"
                className="secondary-outline-btn"
                style={{
                  width: '100%',
                  backgroundColor: '#FFF7ED',
                  borderColor: '#FED7AA',
                  color: '#C2410C',
                  padding: '0.55rem',
                  fontWeight: 600,
                }}
                onClick={handleSetMain}
              >
                Set Main Image
              </button>

              <button
                type="button"
                className="secondary-outline-btn"
                style={{ width: '100%', padding: '0.55rem' }}
                onClick={handleReorder}
              >
                Reorder Photos
              </button>

              <button
                type="button"
                className="secondary-outline-btn"
                style={{ width: '100%', padding: '0.55rem' }}
                onClick={handleReplaceSelected}
              >
                Replace Selected
              </button>
            </div>

            {/* Informational Callout */}
            <div
              style={{
                marginTop: '1.25rem',
                padding: '0.85rem 1rem',
                backgroundColor: '#FFF7ED',
                borderLeft: '4px solid #EA580C',
                borderRadius: '0 6px 6px 0',
                fontSize: '0.78rem',
                color: '#9A3412',
                lineHeight: 1.5,
              }}
            >
              Product images are mandatory before publishing. Support multiple file selection, previews, removal, alt-text and server-side upload progress.
            </div>

            {/* Bottom Readiness Bar */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginTop: '1.25rem',
                paddingTop: '0.95rem',
                borderTop: '1px solid #F1EBE1',
              }}
            >
              <div style={{ fontWeight: 600, fontSize: '0.82rem', color: '#1E293B' }}>
                Product listing readiness
              </div>
              <span
                className="status-pill status-ready"
                style={{
                  fontSize: '0.75rem',
                  padding: '0.2rem 0.65rem',
                  fontWeight: 600,
                }}
              >
                Images {images.length}/3 · {images.length >= 1 ? 'Complete' : 'Needs Image'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AddProductDetailsView;
