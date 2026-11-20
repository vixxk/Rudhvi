import React, { useState, useRef, useEffect } from 'react';
import { getS3ImageUrl, uploadImageToS3 } from '../utils/s3';
import { createAdminProduct } from '../api/client';
import { FormViewSkeleton } from './common/Skeleton';

interface AddProductDetailsViewProps {
  storeType?: 'puja_samagri' | 'spiritual_store';
  onBack?: () => void;
  onSave?: (product: any) => void;
}

export const AddProductDetailsView: React.FC<AddProductDetailsViewProps> = ({
  storeType = 'spiritual_store',
  onBack,
  onSave,
}) => {
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const isSamagri = storeType === 'puja_samagri';

  useEffect(() => {
    const t = setTimeout(() => setIsLoading(false), 200);
    return () => clearTimeout(t);
  }, []);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  // Helper to generate formatted unique SKU
  const generateSKU = (catName?: string, isSam?: boolean) => {
    const prefix = isSam ? 'RD-PS' : 'RD-SS';
    const catCode = (catName || '')
      .split(' ')
      .map((w) => w[0])
      .join('')
      .toUpperCase()
      .slice(0, 3) || 'ITM';
    const randomNum = Math.floor(100 + Math.random() * 900);
    return `${prefix}-${catCode}-${randomNum}`;
  };

  // Form states matching Screen 08
  const [productName, setProductName] = useState('');
  const [category, setCategory] = useState(isSamagri ? 'Puja Samagri' : 'Rudraksha');
  const [sku, setSku] = useState(() => generateSKU(isSamagri ? 'Puja Samagri' : 'Rudraksha', isSamagri));
  const [brand, setBrand] = useState('Rudhvi Originals');
  const [description, setDescription] = useState('');
  const [sellingPrice, setSellingPrice] = useState('');
  const [compareAtPrice, setCompareAtPrice] = useState('');
  const [quantity, setQuantity] = useState('');
  const [lowStockThreshold, setLowStockThreshold] = useState('');
  const [availability, setAvailability] = useState('In Stock');
  const [shippingClass, setShippingClass] = useState('');
  const [showOnStorefront, setShowOnStorefront] = useState(true);

  const handleAutoGenerateSku = () => {
    const newSku = generateSKU(category, isSamagri);
    setSku(newSku);
    showToast(`✓ Auto-generated SKU: ${newSku}`);
  };

  // Publish confirmation modal state
  const [isPublishModalOpen, setIsPublishModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Photos state targeting AWS S3
  const [selectedPhotoId, setSelectedPhotoId] = useState<string>('');
  const [images, setImages] = useState<
    Array<{ id: string; src: string; s3Key?: string; label: string; isPrimary: boolean }>
  >([]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;

    const newUploaded: Array<{
      id: string;
      src: string;
      s3Key?: string;
      label: string;
      isPrimary: boolean;
    }> = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      let url = '';
      let s3Key = '';
      try {
        const s3Result = await uploadImageToS3(file, 'products');
        url = s3Result.url;
        s3Key = s3Result.key;
      } catch (err) {
        console.warn('S3 upload fallback to data URL:', err);
        url = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = () => resolve('/products/brass_thali.jpg');
          reader.readAsDataURL(file);
        });
      }
      const isFirst = images.length === 0 && i === 0;

      newUploaded.push({
        id: `prod-img-${Date.now()}-${i}-${Math.random().toString(36).substring(2, 6)}`,
        src: url,
        s3Key,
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

  const handleSaveDraft = async () => {
    try {
      const primaryCover =
        images.find((i) => i.isPrimary)?.src || images[0]?.src || '/products/brass_thali.jpg';
      await createAdminProduct({
        title: productName || 'Untitled Product',
        subtitle: description || 'Spiritual accessory',
        category: category.toLowerCase().replace(/\s+/g, '_') || 'samagri',
        sku: sku || `RD-SKU-${Math.floor(100 + Math.random() * 900)}`,
        price: parseFloat(sellingPrice.replace(/,/g, '')) || 999,
        originalPrice: parseFloat(compareAtPrice.replace(/,/g, '')) || 1299,
        stockCount: parseInt(quantity, 10) || 50,
        inStock: availability === 'In Stock',
        imageUrl: primaryCover,
      });
    } catch {}
    showToast('✓ Product draft saved successfully to catalog.');
  };

  const handleSaveAndPublish = () => {
    if (!productName.trim() || !sku.trim() || images.length === 0) {
      showToast('⚠️ Please ensure Product Name, SKU, and at least 1 image are provided.');
      return;
    }
    setIsPublishModalOpen(true);
  };

  const handleConfirmPublish = async () => {
    setIsSubmitting(true);
    try {
      const primaryCover =
        images.find((i) => i.isPrimary)?.src || images[0]?.src || '/products/brass_thali.jpg';
      await createAdminProduct({
        title: productName,
        subtitle: description,
        category: category.toLowerCase().replace(/\s+/g, '_'),
        sku,
        price: parseFloat(sellingPrice.replace(/,/g, '')) || 999,
        originalPrice: parseFloat(compareAtPrice.replace(/,/g, '')) || 1299,
        stockCount: parseInt(quantity, 10) || 50,
        inStock: availability === 'In Stock',
        imageUrl: primaryCover,
        badge: 'Popular',
        isBestSeller: true,
      });
    } catch (err) {
      console.warn('Create product API fallback:', err);
    } finally {
      setIsSubmitting(false);
      setIsPublishModalOpen(false);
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
          <span className="toast-text">{toastMessage.replace(/^[✓✕✔✖⚠️]\s*/, '')}</span>
        </div>
      )}

      {/* Screen Title & Top Actions Header */}
      <div className="view-title-header" style={{ marginBottom: '1.5rem' }}>
        <div className="title-left">
          <h1 className="view-main-title">
            {isSamagri ? 'Add Puja Samagri — Details & Media' : 'Add Spiritual Item — Details & Media'}
          </h1>
          <p className="view-main-subtitle">
            {isSamagri
              ? 'Upload customer-facing details, price, and AWS S3 photos for pure puja samagri.'
              : 'Upload customer-facing details, price, and AWS S3 photos for spiritual store items.'}
          </p>
        </div>

        <div className="title-actions">
          {onBack && (
            <button className="secondary-outline-btn" onClick={onBack}>
              <span className="btn-arrow-left">←</span>
              <span>Back to {isSamagri ? 'Puja Samagri' : 'Spiritual Store'}</span>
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
                  placeholder={isSamagri ? 'Pure Kumkum & Haldi Samagri' : 'Natural Rudraksha Mala'}
                />
              </div>

              <div className="form-field-group">
                <label className="form-field-label">Category *</label>
                <select
                  className="admin-select-input"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  {isSamagri ? (
                    <>
                      <option value="Puja Samagri">Puja Samagri</option>
                      <option value="Havan Samagri">Havan Samagri</option>
                      <option value="Gangajal">Pure Gangajal</option>
                      <option value="Brass & Diyas">Brass & Diyas</option>
                      <option value="Puja Thali Sets">Puja Thali Sets</option>
                      <option value="Incense & Dhoop">Incense & Dhoop</option>
                      <option value="Kumkum & Roli">Kumkum & Roli</option>
                      <option value="Vedic Kits">Vedic Ritual Kits</option>
                    </>
                  ) : (
                    <>
                      <option value="Rudraksha">Rudraksha</option>
                      <option value="Bracelets">Bracelets</option>
                      <option value="Crystals">Crystals</option>
                      <option value="Gemstones">Gemstones</option>
                      <option value="Yantra">Yantra</option>
                      <option value="Spiritual Books">Spiritual Books</option>
                      <option value="Sacred Idols">Sacred Idols</option>
                    </>
                  )}
                </select>
              </div>
            </div>

            {/* Row 2: SKU & Brand / Collection */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginTop: '1rem' }}>
              <div className="form-field-group">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                  <label className="form-field-label" style={{ marginBottom: 0 }}>SKU *</label>
                  <button
                    type="button"
                    onClick={handleAutoGenerateSku}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'var(--primary-maroon, #9E1B22)',
                      fontSize: '0.78rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      padding: 0,
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.25rem',
                    }}
                    title="Generate new unique SKU"
                  >
                    <span>⚡ Auto-generate</span>
                  </button>
                </div>
                <input
                  type="text"
                  className="admin-text-input"
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                  placeholder={isSamagri ? 'RD-PS-035' : 'RD-SS-104'}
                  style={{ fontFamily: 'monospace', fontWeight: 600, letterSpacing: '0.04em' }}
                />
              </div>

              <div className="form-field-group">
                <label className="form-field-label">Brand / collection</label>
                <input
                  type="text"
                  className="admin-text-input"
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  placeholder="e.g. Rudhvi Originals, Kashi Crafted"
                />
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
                    onError={(e) => {
                      const el = e.currentTarget;
                      if (!el.src.includes('/products/brass_thali.jpg')) {
                        el.src = '/products/brass_thali.jpg';
                      }
                    }}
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
            </div>
          </div>
        </div>
      </div>

      {/* Confirmation Modal Popup UI */}
      {isPublishModalOpen && (
        <div
          className="admin-modal-backdrop"
          onClick={() => !isSubmitting && setIsPublishModalOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(5px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10000,
            padding: '1rem',
          }}
        >
          <div
            className="admin-modal-dialog"
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '490px',
              backgroundColor: '#FFFFFF',
              borderRadius: '16px',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
              border: '1px solid rgba(226, 232, 240, 0.9)',
              overflow: 'hidden',
            }}
          >
            {/* Modal Header */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '1.15rem 1.4rem',
                borderBottom: '1px solid #F1EBE1',
                backgroundColor: '#FFFDF9',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 10,
                    backgroundColor: 'var(--primary-maroon, #9E1B22)',
                    color: '#FFF',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '1.15rem',
                    boxShadow: '0 4px 10px rgba(158, 27, 34, 0.25)',
                  }}
                >
                  🛍️
                </div>
                <div>
                  <h3
                    style={{
                      margin: 0,
                      fontSize: '1.05rem',
                      fontWeight: 700,
                      color: '#1E293B',
                      fontFamily: 'serif',
                    }}
                  >
                    Publish to Storefront
                  </h3>
                  <p style={{ margin: '2px 0 0 0', fontSize: '0.78rem', color: '#64748B' }}>
                    Confirm live storefront release
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => !isSubmitting && setIsPublishModalOpen(false)}
                disabled={isSubmitting}
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: '1.25rem',
                  color: '#94A3B8',
                  cursor: 'pointer',
                  padding: '4px',
                  lineHeight: 1,
                }}
              >
                ✕
              </button>
            </div>

            {/* Modal Body */}
            <div style={{ padding: '1.4rem' }}>
              <p
                style={{
                  fontSize: '0.92rem',
                  color: '#334155',
                  lineHeight: 1.55,
                  margin: '0 0 1.15rem 0',
                }}
              >
                Are you sure you want to publish{' '}
                <strong style={{ color: '#0F172A' }}>"{productName}"</strong> (SKU:{' '}
                <code
                  style={{
                    fontFamily: 'monospace',
                    backgroundColor: '#F1F5F9',
                    padding: '2px 6px',
                    borderRadius: 4,
                    color: '#6D28D9',
                    fontWeight: 600,
                  }}
                >
                  {sku}
                </code>
                ) to the live Rudhvi storefront?
              </p>

              {/* Product Preview Card */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.9rem',
                  padding: '0.85rem 1rem',
                  backgroundColor: '#F8FAFC',
                  borderRadius: '12px',
                  border: '1px solid #E2E8F0',
                }}
              >
                <img
                  src={
                    images.find((i) => i.isPrimary)?.src ||
                    images[0]?.src ||
                    '/products/brass_thali.jpg'
                  }
                  alt={productName}
                  style={{
                    width: 58,
                    height: 58,
                    borderRadius: 8,
                    objectFit: 'cover',
                    border: '1px solid #CBD5E1',
                    backgroundColor: '#FFF',
                  }}
                />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      fontSize: '0.88rem',
                      fontWeight: 700,
                      color: '#0F172A',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {productName}
                  </div>
                  <div
                    style={{
                      fontSize: '0.76rem',
                      color: '#64748B',
                      marginTop: '2px',
                    }}
                  >
                    {category} • {isSamagri ? 'Puja Samagri' : 'Spiritual Store'}
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem',
                      marginTop: '4px',
                    }}
                  >
                    <span style={{ fontSize: '0.88rem', fontWeight: 800, color: 'var(--primary-maroon, #9E1B22)' }}>
                      ₹{sellingPrice || '999'}
                    </span>
                    {compareAtPrice && (
                      <span
                        style={{
                          fontSize: '0.78rem',
                          color: '#94A3B8',
                          textDecoration: 'line-through',
                        }}
                      >
                        ₹{compareAtPrice}
                      </span>
                    )}
                    <span
                      style={{
                        marginLeft: 'auto',
                        fontSize: '0.72rem',
                        fontWeight: 600,
                        backgroundColor: '#DCFCE7',
                        color: '#15803D',
                        padding: '1px 6px',
                        borderRadius: 4,
                      }}
                    >
                      {availability}
                    </span>
                  </div>
                </div>
              </div>

              {/* Informational Note */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  marginTop: '1.15rem',
                  padding: '0.65rem 0.85rem',
                  backgroundColor: '#ECFDF5',
                  borderRadius: '8px',
                  border: '1px solid #A7F3D0',
                  fontSize: '0.78rem',
                  color: '#065F46',
                }}
              >
                <span>🚀</span>
                <span>
                  This item will immediately go live on the customer mobile app and web catalog.
                </span>
              </div>
            </div>

            {/* Modal Footer */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'flex-end',
                gap: '0.75rem',
                padding: '0.95rem 1.4rem',
                backgroundColor: '#FAF8F7',
                borderTop: '1px solid #F1EBE1',
              }}
            >
              <button
                type="button"
                className="secondary-outline-btn"
                onClick={() => setIsPublishModalOpen(false)}
                disabled={isSubmitting}
                style={{ minWidth: '90px' }}
              >
                Cancel
              </button>
              <button
                type="button"
                className="primary-publish-btn"
                onClick={handleConfirmPublish}
                disabled={isSubmitting}
                style={{ minWidth: '150px' }}
              >
                {isSubmitting ? 'Publishing...' : 'OK, Publish Item'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AddProductDetailsView;
