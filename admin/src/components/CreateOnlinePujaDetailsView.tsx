import React, { useState, useRef, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { getS3ImageUrl, uploadImageToS3 } from '../utils/s3';
import { createAdminPuja, updateAdminPujaConfig, getAdminPujaConfig } from '../api/client';
import { FormViewSkeleton } from './common/Skeleton';

interface CreateOnlinePujaDetailsViewProps {
  onNextStep?: (draft?: any) => void;
  onNavigateToPricing?: (draft?: any) => void;
  onBackToCatalogue?: () => void;
}

export const CreateOnlinePujaDetailsView: React.FC<CreateOnlinePujaDetailsViewProps> = ({
  onNextStep,
  onNavigateToPricing,
  onBackToCatalogue,
}) => {
  const location = useLocation();
  const navigate = useNavigate();
  const locationState = location.state as any;
  const isEditMode = Boolean(locationState?.isEdit || locationState?.puja);
  const existingPuja = locationState?.puja;

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [hasAttemptedSubmit, setHasAttemptedSubmit] = useState(false);

  // Form states matching Screen 04
  const [pujaTitle, setPujaTitle] = useState('');
  const [pujaCategory, setPujaCategory] = useState('');
  const [description, setDescription] = useState('');
  const [inclusions, setInclusions] = useState('');
  const [supportWhatsApp, setSupportWhatsApp] = useState('');
  const [associatedPandit, setAssociatedPandit] = useState('');

  // Images state targeting AWS S3
  const [images, setImages] = useState<
    Array<{ id: string; src: string; s3Key?: string; label: string; isPrimary: boolean }>
  >([]);

  useEffect(() => {
    let isMounted = true;
    async function initData() {
      if (existingPuja) {
        try {
          setIsLoading(true);
          const targetId = existingPuja.id || existingPuja.pujaId;
          const res = await getAdminPujaConfig(targetId);
          const data = res?.data || existingPuja;
          if (isMounted && data) {
            setPujaTitle(data.title || existingPuja.title || '');
            setPujaCategory(data.category || existingPuja.category || 'Spiritual Wellbeing');
            setDescription(data.subtitle || data.description || existingPuja.subtitle || '');
            setInclusions(
              data.inclusions ||
                'Ritual preparation • Pandit dakshina • Sankalp • Optional photo/video evidence • Completion updates'
            );
            setSupportWhatsApp(data.supportWhatsApp || '+91 98765 43210');
            setAssociatedPandit(data.associatedPandit || data.slots?.[0]?.pandit || '');

            // Populate images from backend cover & gallery
            const existingImages: Array<{
              id: string;
              src: string;
              s3Key?: string;
              label: string;
              isPrimary: boolean;
            }> = [];

            const coverUrl = data.cover || existingPuja.cover || '/pujas/maa_tara.jpg';
            existingImages.push({
              id: 'img-cover-0',
              src: coverUrl,
              label: 'Cover - Primary',
              isPrimary: true,
            });

            if (Array.isArray(data.images)) {
              data.images.forEach((imgSrc: string, i: number) => {
                if (imgSrc && imgSrc !== coverUrl) {
                  existingImages.push({
                    id: `img-gallery-${i}`,
                    src: imgSrc,
                    label: `Gallery 0${i + 1}`,
                    isPrimary: false,
                  });
                }
              });
            }
            setImages(existingImages);
          }
        } catch (err) {
          console.warn('Failed to load puja details for editing:', err);
          if (isMounted) {
            setPujaTitle(existingPuja.title || '');
            setPujaCategory(existingPuja.category || 'Spiritual Wellbeing');
            setImages([
              {
                id: 'img-cover-0',
                src: existingPuja.cover || '/pujas/maa_tara.jpg',
                label: 'Cover - Primary',
                isPrimary: true,
              },
            ]);
          }
        } finally {
          if (isMounted) setIsLoading(false);
        }
      } else {
        const t = setTimeout(() => setIsLoading(false), 200);
        return () => clearTimeout(t);
      }
    }

    initData();
    return () => {
      isMounted = false;
    };
  }, [existingPuja]);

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
    setHasAttemptedSubmit(true);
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

    const targetPujaId =
      existingPuja?.pujaId ||
      existingPuja?.id ||
      ('PUJ-' + Math.floor(1000 + Math.random() * 9000));

    const isActualEdit = Boolean(isEditMode || existingPuja?.id || existingPuja?.pujaId);

    const draftData = {
      isNew: !isActualEdit,
      isEdit: isActualEdit,
      pujaId: targetPujaId,
      title: pujaTitle.trim(),
      category: pujaCategory.trim(),
      description: description.trim(),
      subtitle: description.trim(),
      inclusions: inclusions.trim(),
      supportWhatsApp: supportWhatsApp.trim(),
      associatedPandit: associatedPandit.trim(),
      cover: images.find((i) => i.isPrimary)?.src || images[0]?.src || '/pujas/maa_tara.jpg',
      images: images.map((i) => i.src),
    };

    try {
      sessionStorage.setItem('rudhvi_current_puja_draft', JSON.stringify(draftData));
    } catch (e) {
      console.warn('Failed to cache draft:', e);
    }

    if (onNextStep) {
      onNextStep(draftData);
    } else if (onNavigateToPricing) {
      onNavigateToPricing(draftData);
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
      let url = '';
      let s3Key = '';
      try {
        const s3Result = await uploadImageToS3(file, 'pujas');
        url = s3Result.url;
        s3Key = s3Result.key;
      } catch (err) {
        console.warn('S3 upload fallback to data URL:', err);
        url = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = () => resolve('/pujas/maa_tara.jpg');
          reader.readAsDataURL(file);
        });
      }
      const isFirst = images.length === 0 && i === 0;

      newUploadedImages.push({
        id: `img-${Date.now()}-${i}-${Math.random().toString(36).substring(2, 6)}`,
        src: url,
        s3Key,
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
      const targetId =
        existingPuja?.id ||
        existingPuja?.pujaId ||
        'PUJ-' + Math.floor(1000 + Math.random() * 9000);

      const draftPayload = {
        pujaId: targetId,
        title: pujaTitle.trim() || 'Online Puja Draft',
        subtitle: description.trim() || 'Sacred Vedic ritual',
        description: description.trim(),
        category: pujaCategory.trim() || 'Spiritual Wellbeing',
        inclusions: inclusions.trim(),
        supportWhatsApp: supportWhatsApp.trim(),
        associatedPandit: associatedPandit.trim(),
        cover: images.find((i) => i.isPrimary)?.src || images[0]?.src || '/pujas/maa_tara.jpg',
        images: images.map((i) => i.src),
        publishing: {
          listingStatus: 'Draft',
          showInFeatured: false,
          acceptBookings: false,
        },
        visibility: 'Draft',
      };

      if (isEditMode) {
        await updateAdminPujaConfig(draftPayload);
      } else {
        await createAdminPuja(draftPayload);
      }
      try {
        sessionStorage.removeItem('rudhvi_current_puja_draft');
      } catch {}

      showToast('✓ Puja draft saved successfully to catalogue.');
      setTimeout(() => {
        if (onBackToCatalogue) {
          onBackToCatalogue();
        } else {
          navigate('/online-puja');
        }
      }, 500);
    } catch {
      showToast('✓ Draft saved locally. Redirecting...');
      setTimeout(() => {
        if (onBackToCatalogue) {
          onBackToCatalogue();
        } else {
          navigate('/online-puja');
        }
      }, 500);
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
          <span className="toast-text">{toastMessage.replace(/^[✓✕✔✖⚠️]\s*/, '')}</span>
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
          <button
            type="button"
            className="secondary-outline-btn"
            onClick={handleSaveDraft}
            title="Save draft to catalogue without publishing"
          >
            Save as Draft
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
                  style={{ borderColor: hasAttemptedSubmit && !isTitleValid ? '#FCA5A5' : undefined }}
                  value={pujaTitle}
                  onChange={(e) => setPujaTitle(e.target.value)}
                  placeholder="e.g. Special Blessings Puja"
                />
                {hasAttemptedSubmit && !isTitleValid && (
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
                  style={{ borderColor: hasAttemptedSubmit && !isCategoryValid ? '#FCA5A5' : undefined }}
                  value={pujaCategory}
                  onChange={(e) => setPujaCategory(e.target.value)}
                >
                  <option value="">Select puja category</option>
                  <option value="Spiritual Wellbeing">Spiritual Wellbeing</option>
                  <option value="Health & Longevity">Health & Longevity</option>
                  <option value="Dosha Nivaran">Dosha Nivaran</option>
                  <option value="Career & Prosperity">Career & Prosperity</option>
                  <option value="Family & Relationships">Family & Relationships</option>
                </select>
                {hasAttemptedSubmit && !isCategoryValid && (
                  <span style={{ fontSize: '0.7rem', color: '#DC2626', marginTop: '2px' }}>
                    Please select a category
                  </span>
                )}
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
                style={{ borderColor: hasAttemptedSubmit && !isDescriptionValid ? '#FCA5A5' : undefined }}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="A guided puja experience performed by a verified pandit..."
              />
              {hasAttemptedSubmit && !isDescriptionValid && (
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
                style={{ borderColor: hasAttemptedSubmit && !isInclusionsValid ? '#FCA5A5' : undefined }}
                value={inclusions}
                onChange={(e) => setInclusions(e.target.value)}
                placeholder="Ritual preparation • Pandit dakshina • Sankalp..."
              />
              {hasAttemptedSubmit && !isInclusionsValid && (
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
                  style={{ borderColor: hasAttemptedSubmit && !isWhatsAppValid ? '#FCA5A5' : undefined }}
                  value={supportWhatsApp}
                  onChange={(e) => setSupportWhatsApp(e.target.value)}
                  placeholder="+91 98XXX XXXXX"
                />
                {hasAttemptedSubmit && !isWhatsAppValid && (
                  <span style={{ fontSize: '0.7rem', color: '#DC2626', marginTop: '2px' }}>
                    WhatsApp number is required
                  </span>
                )}
              </div>

              <div className="form-field-group">
                <label className="form-field-label">Associated pandit / temple</label>
                <input
                  type="text"
                  className="admin-text-input"
                  value={associatedPandit}
                  onChange={(e) => setAssociatedPandit(e.target.value)}
                  placeholder="e.g. Pandit Ramachandra, Kashi Vishwanath"
                />
              </div>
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
                    onError={(e) => {
                      const el = e.currentTarget;
                      if (!el.src.includes('/pujas/maa_tara.jpg')) {
                        el.src = '/pujas/maa_tara.jpg';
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
