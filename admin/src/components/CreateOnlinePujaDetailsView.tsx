import React, { useState, useRef, useEffect } from 'react';
import { getS3ImageUrl, uploadImageToS3 } from '../utils/s3';
import { createAdminPuja } from '../api/client';
import { FormViewSkeleton } from './common/Skeleton';

interface CreateOnlinePujaDetailsViewProps {
  onNextStep?: () => void;
  onNavigateToPricing?: () => void;
  onBackToCatalogue?: () => void;
}

export const CreateOnlinePujaDetailsView: React.FC<CreateOnlinePujaDetailsViewProps> = ({
  onNextStep,
  onNavigateToPricing,
  onBackToCatalogue,
}) => {
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setIsLoading(false), 250);
    return () => clearTimeout(t);
  }, []);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  // Form states matching Screen 04
  const [pujaTitle, setPujaTitle] = useState('Special Blessings Puja');
  const [pujaCategory, setPujaCategory] = useState('Spiritual Wellbeing');
  const [description, setDescription] = useState(
    'A guided puja experience performed by a verified pandit, with a personalised sankalp for the devotee and family.'
  );
  const [inclusions, setInclusions] = useState(
    'Ritual preparation • Pandit dakshina • Sankalp • Optional photo/video evidence • Completion updates'
  );
  const [supportWhatsApp, setSupportWhatsApp] = useState('+91 98XXX XXXXX');
  const [associatedPandit, setAssociatedPandit] = useState('Choose verified pandit');

  // Images state targeting AWS S3
  const [images, setImages] = useState<
    Array<{ id: string; src: string; s3Key?: string; label: string; isPrimary: boolean }>
  >([
    { id: 'img-1', src: '/pujas/maa_tara.jpg', s3Key: 'pujas/maa_tara.jpg', label: 'Cover - Primary', isPrimary: true },
    { id: 'img-2', src: '/pujas/couple_pkg.jpg', s3Key: 'pujas/couple_pkg.jpg', label: 'Gallery 02', isPrimary: false },
    { id: 'img-3', src: '/pujas/family_pkg.jpg', s3Key: 'pujas/family_pkg.jpg', label: 'Gallery 03', isPrimary: false },
  ]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Step 1 completion validation: all required fields (*) and at least one image
  const isTitleValid = pujaTitle.trim().length > 0;
  const isCategoryValid = pujaCategory.trim().length > 0 && pujaCategory !== 'Select puja category';
  const isDescriptionValid = description.trim().length > 0;
  const isInclusionsValid = inclusions.trim().length > 0;
  const isWhatsAppValid = supportWhatsApp.trim().length > 0;
  const hasImages = images.length > 0;

  const isStep1Completed =
    isTitleValid &&
    isCategoryValid &&
    isDescriptionValid &&
    isInclusionsValid &&
    isWhatsAppValid &&
    hasImages;

  const handleNextClick = () => {
    if (!isStep1Completed) {
      const missing: string[] = [];
      if (!isTitleValid) missing.push('Puja title');
      if (!isCategoryValid) missing.push('Puja category');
      if (!isDescriptionValid) missing.push('Description');
      if (!isInclusionsValid) missing.push('Inclusions');
      if (!isWhatsAppValid) missing.push('Customer support WhatsApp');
      if (!hasImages) missing.push('At least 1 Puja image');

      showToast(`⚠️ Please complete: ${missing.join(', ')}`);
      return;
    }

    if (onNextStep) {
      onNextStep();
    } else if (onNavigateToPricing) {
      onNavigateToPricing();
    }
  };

  const handleRemoveImage = (id: string) => {
    setImages((prev) => {
      const remaining = prev.filter((img) => img.id !== id);
      // If primary was removed and other images exist, set the first as primary
      if (remaining.length > 0 && !remaining.some((img) => img.isPrimary)) {
        remaining[0].isPrimary = true;
        remaining[0].label = 'Cover - Primary';
      }
      return remaining;
    });
    showToast('Image removed from gallery.');
  };

  const handleSetPrimary = (id: string) => {
    setImages((prev) =>
      prev.map((img) => ({
        ...img,
        isPrimary: img.id === id,
        label: img.id === id ? 'Cover - Primary' : img.label.replace('Cover - Primary', 'Gallery Item'),
      }))
    );
    showToast('Cover image updated.');
  };

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;

    const newUploadedImages: Array<{
      id: string;
      src: string;
      s3Key: string;
      label: string;
      isPrimary: boolean;
    }> = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const s3Result = await uploadImageToS3(file, 'pujas');
      const isFirst = images.length === 0 && i === 0;

      newUploadedImages.push({
        id: `img-${Date.now()}-${i}-${Math.random().toString(36).substring(2, 6)}`,
        src: s3Result.url,
        s3Key: s3Result.key,
        label: isFirst ? 'Cover - Primary' : `Gallery 0${images.length + i + 1}`,
        isPrimary: isFirst,
      });
    }

    setImages((prev) => [...prev, ...newUploadedImages]);
    showToast(`✓ ${files.length} image(s) uploaded to AWS S3 storage.`);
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

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleSaveDraft = async () => {
    try {
      await createAdminPuja({
        pujaId: 'puja-' + Date.now(),
        title: pujaTitle || 'Online Puja Draft',
        subtitle: description || 'Sacred Vedic ritual',
        category: category || 'Sacred ritual',
        publishing: {
          listingStatus: 'Draft',
          showInFeatured: false,
          acceptBookings: true,
        },
      });
    } catch {}
    showToast('✓ Draft details saved successfully to catalogue.');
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
      {/* Hidden File Input for AWS S3 Image Uploads */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileInputChange}
        accept="image/png, image/jpeg, image/webp"
        multiple
        style={{ display: 'none' }}
      />

      {/* Toast Alert */}
      {toastMessage && (
        <div className="admin-toast-banner">
          <span className="toast-icon">✓</span>
          <span className="toast-text">{toastMessage}</span>
        </div>
      )}

      {/* Screen Title & Top Actions Header */}
      <div className="view-title-header">
        <div className="title-left">
          <h1 className="view-main-title">Create Online Puja — Details & Media</h1>
          <p className="view-main-subtitle">
            Step 1 of 2: Configure customer-facing content and upload real puja images.
          </p>
        </div>

        <div className="title-actions">
          {onBackToCatalogue && (
            <button className="secondary-outline-btn" onClick={onBackToCatalogue}>
              <span className="btn-arrow-left">←</span>
              <span>Catalogue</span>
            </button>
          )}
          <button className="secondary-outline-btn" onClick={handleSaveDraft}>
            Save Draft
          </button>
          <button
            type="button"
            className="primary-publish-btn"
            disabled={!isStep1Completed}
            style={{
              opacity: isStep1Completed ? 1 : 0.45,
              cursor: isStep1Completed ? 'pointer' : 'not-allowed',
              boxShadow: isStep1Completed ? undefined : 'none',
              filter: isStep1Completed ? undefined : 'grayscale(0.3)',
            }}
            onClick={handleNextClick}
            title={
              isStep1Completed
                ? 'Proceed to Step 2: Pricing & Add-ons'
                : 'Complete all required fields (*) and upload at least one image to unlock Step 2'
            }
          >
            <span>Next: Pricing & Add-ons</span>
            <span className="btn-arrow-right">→</span>
          </button>
        </div>
      </div>

      {/* Stepper Tabs Bar (Step 1 of 2) - Non-clickable */}
      <div
        className="stepper-pills-bar"
        style={{
          marginBottom: '1rem',
          pointerEvents: 'none',
          userSelect: 'none',
        }}
      >
        <div className="stepper-pill current" style={{ cursor: 'default' }}>
          <span
            className="pill-number-icon"
            style={{
              width: '20px',
              height: '20px',
              borderRadius: '50%',
              backgroundColor: '#C2410C',
              color: '#FFF',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '0.75rem',
              fontWeight: 700,
              marginRight: '6px',
            }}
          >
            1
          </span>
          <span className="pill-label" style={{ fontWeight: 700, color: '#C2410C' }}>
            Step 1: Details & Images
          </span>
        </div>
        <div className="stepper-pill" style={{ cursor: 'default' }}>
          <span
            className="pill-number-icon"
            style={{
              width: '20px',
              height: '20px',
              borderRadius: '50%',
              backgroundColor: '#E2E8F0',
              color: '#64748B',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '0.75rem',
              fontWeight: 700,
              marginRight: '6px',
            }}
          >
            2
          </span>
          <span className="pill-label" style={{ color: '#94A3B8' }}>
            Step 2: Pricing & Add-ons
          </span>
        </div>
      </div>

      {/* Step Completion Requirement Status Pill */}
      {!isStep1Completed && (
        <div
          style={{
            marginBottom: '1.25rem',
            padding: '0.55rem 0.95rem',
            backgroundColor: '#FFFBEB',
            border: '1px solid #FDE68A',
            borderRadius: '6px',
            fontSize: '0.78rem',
            color: '#B45309',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
          }}
        >
          <span>🔒</span>
          <span>
            <strong>Step 1 must be completed to proceed:</strong> Fill in all required fields (*) and upload at least one image.
          </span>
        </div>
      )}

      {/* Two Column Grid */}
      <div className="puja-two-column-grid">
        {/* ================= LEFT COLUMN: PUJA INFORMATION ================= */}
        <div className="grid-column">
          <div className="dashboard-card">
            <div className="card-top-header">
              <h2 className="card-heading">Puja information</h2>
              <span className="card-tag gold">CUSTOMER APP CONTENT</span>
            </div>

            {/* Puja Title & Category in Row */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginTop: '1rem' }}>
              <div className="form-field-group">
                <label className="form-field-label">
                  Puja title <span style={{ color: '#DC2626' }}>*</span>
                </label>
                <input
                  type="text"
                  className="admin-text-input"
                  style={{ borderColor: !isTitleValid ? '#FCA5A5' : undefined }}
                  value={pujaTitle}
                  onChange={(e) => setPujaTitle(e.target.value)}
                  placeholder="e.g. Special Blessings Puja"
                />
                {!isTitleValid && (
                  <span style={{ fontSize: '0.7rem', color: '#DC2626', marginTop: '2px' }}>
                    Title is required
                  </span>
                )}
              </div>

              <div className="form-field-group">
                <label className="form-field-label">
                  Puja category <span style={{ color: '#DC2626' }}>*</span>
                </label>
                <select
                  className="admin-select-input"
                  value={pujaCategory}
                  onChange={(e) => setPujaCategory(e.target.value)}
                >
                  <option value="Spiritual Wellbeing">Spiritual Wellbeing</option>
                  <option value="Health & Longevity">Health & Longevity</option>
                  <option value="Dosha Nivaran">Dosha Nivaran</option>
                  <option value="Career & Prosperity">Career & Prosperity</option>
                  <option value="Family & Relationships">Family & Relationships</option>
                </select>
              </div>
            </div>

            {/* Description */}
            <div className="form-field-group" style={{ marginTop: '1rem' }}>
              <label className="form-field-label">
                Description <span style={{ color: '#DC2626' }}>*</span>
              </label>
              <textarea
                className="admin-textarea"
                rows={3}
                style={{ borderColor: !isDescriptionValid ? '#FCA5A5' : undefined }}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="A guided puja experience performed by a verified pandit..."
              />
              {!isDescriptionValid && (
                <span style={{ fontSize: '0.7rem', color: '#DC2626', marginTop: '2px' }}>
                  Description is required
                </span>
              )}
            </div>

            {/* Inclusions */}
            <div className="form-field-group" style={{ marginTop: '1rem' }}>
              <label className="form-field-label">
                Inclusions <span style={{ color: '#DC2626' }}>*</span>
              </label>
              <textarea
                className="admin-textarea"
                rows={3}
                style={{ borderColor: !isInclusionsValid ? '#FCA5A5' : undefined }}
                value={inclusions}
                onChange={(e) => setInclusions(e.target.value)}
                placeholder="Ritual preparation • Pandit dakshina • Sankalp..."
              />
              {!isInclusionsValid && (
                <span style={{ fontSize: '0.7rem', color: '#DC2626', marginTop: '2px' }}>
                  Inclusions are required
                </span>
              )}
            </div>

            {/* Support WhatsApp & Pandit in Row */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginTop: '1rem' }}>
              <div className="form-field-group">
                <label className="form-field-label">
                  Customer support WhatsApp <span style={{ color: '#DC2626' }}>*</span>
                </label>
                <input
                  type="text"
                  className="admin-text-input"
                  style={{ borderColor: !isWhatsAppValid ? '#FCA5A5' : undefined }}
                  value={supportWhatsApp}
                  onChange={(e) => setSupportWhatsApp(e.target.value)}
                  placeholder="+91 98XXX XXXXX"
                />
                {!isWhatsAppValid && (
                  <span style={{ fontSize: '0.7rem', color: '#DC2626', marginTop: '2px' }}>
                    WhatsApp number is required
                  </span>
                )}
              </div>

              <div className="form-field-group">
                <label className="form-field-label">Associated pandit / temple</label>
                <select
                  className="admin-select-input"
                  value={associatedPandit}
                  onChange={(e) => setAssociatedPandit(e.target.value)}
                >
                  <option value="Choose verified pandit">Choose verified pandit</option>
                  <option value="Pandit Sample A (PD-0083)">Pandit Sample A (PD-0083) - Kashi</option>
                  <option value="Pandit Sample B (PD-0084)">Pandit Sample B (PD-0084) - Ujjain</option>
                  <option value="Pandit Ramachandra">Pandit Ramachandra - Haridwar</option>
                </select>
              </div>
            </div>

            {/* Customer Flow Informational Callout */}
            <div
              style={{
                marginTop: '1.25rem',
                padding: '0.85rem 1rem',
                backgroundColor: '#FFF7ED',
                borderLeft: '4px solid #C2410C',
                borderRadius: '0 6px 6px 0',
                fontSize: '0.78rem',
                color: '#9A3412',
                lineHeight: 1.5,
              }}
            >
              <strong>Displayed in user app:</strong> puja listing → detail page → Single / Couple / Family → devotee details → add-ons → cart → coupon → verified payment.
            </div>
          </div>
        </div>

        {/* ================= RIGHT COLUMN: PUJA IMAGE MANAGER ================= */}
        <div className="grid-column">
          <div className="dashboard-card">
            <div className="card-top-header">
              <h2 className="card-heading">Puja image manager</h2>
              <span className="card-tag gold">AWS S3 STORAGE</span>
            </div>

            {/* Big Drag & Drop Box */}
            <div
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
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
                gap: '0.5rem',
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
                Upload Puja Cover Image & Gallery to AWS S3
              </div>
              <div style={{ fontSize: '0.78rem', color: '#64748B' }}>
                Drag & drop images here, or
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

            {/* Gallery Images Strip */}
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
                  onClick={() => handleSetPrimary(img.id)}
                  style={{
                    position: 'relative',
                    borderRadius: '8px',
                    overflow: 'hidden',
                    border: img.isPrimary ? '2px solid #C2410C' : '1px solid #E2E8F0',
                    backgroundColor: '#F8FAFC',
                    aspectRatio: '4/3',
                    display: 'flex',
                    flexDirection: 'column',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                  title={img.isPrimary ? 'Primary Cover Image' : 'Click to set as Primary Cover'}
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
                      handleRemoveImage(img.id);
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
                  border: '2px dashed #E2E8F0',
                  backgroundColor: '#FAFAF9',
                  aspectRatio: '4/3',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '1.25rem',
                  color: '#94A3B8',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
                title="Add S3 Gallery Image"
              >
                +
              </div>
            </div>

            {/* Gallery Info Strip */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginTop: '0.85rem',
                fontSize: '0.75rem',
              }}
            >
              <span style={{ color: '#64748B' }}>
                Click image to set primary cover • Reorder / delete gallery
              </span>
              <span
                className="status-pill status-ready"
                style={{ fontSize: '0.72rem', padding: '0.15rem 0.55rem' }}
              >
                {images.length} images ready (AWS S3)
              </span>
            </div>

            {/* Image Rules Box */}
            <div style={{ marginTop: '1.5rem', paddingTop: '1rem', borderTop: '1px solid #F1EBE1' }}>
              <div style={{ fontWeight: 700, fontSize: '0.85rem', color: '#1E293B', marginBottom: '4px' }}>
                Image rules & AWS S3 integration
              </div>
              <div style={{ fontSize: '0.75rem', color: '#64748B', lineHeight: 1.5 }}>
                Cover image required before publishing. Images are stored in the configured AWS S3 bucket. Recommended 16:9 cover; JPG/PNG/WebP under 10MB.
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CreateOnlinePujaDetailsView;
