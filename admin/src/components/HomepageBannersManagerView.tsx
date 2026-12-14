import React, { useState, useEffect, useRef } from 'react';
import { getHomepageBanners, updateHomepageBanners } from '../api/client';
import { Skeleton, CardGridSkeleton } from './common/Skeleton';
import {
  useSearchFocusTarget,
  matchesFocusId,
  useAutoScrollToFocusedElement,
} from '../utils/searchFocus';

export interface PromotionalBannerAd {
  id: string;
  title: string;
  image: string;
  headline: string;
  tag: string;
  cta: string;
  linksTo: string;
  enabled: boolean;
}

const DEFAULT_BANNER_ADS: PromotionalBannerAd[] = [];

export const HomepageBannersManagerView: React.FC = () => {
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const [banners, setBanners] = useState<PromotionalBannerAd[]>([]);
  const [activeBannerIndex, setActiveBannerIndex] = useState(0);
  const [bannerToDelete, setBannerToDelete] = useState<{ index: number; banner: PromotionalBannerAd } | null>(null);
  const { focusId, focusTs } = useSearchFocusTarget();
  const focusAppliedRef = React.useRef<string>('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    async function loadBanners() {
      try {
        const res = await getHomepageBanners();
        if (res?.data?.banners && Array.isArray(res.data.banners)) {
          const loaded: PromotionalBannerAd[] = res.data.banners.map((b: any, idx: number) => ({
            id: b.id || b.bannerId || `banner-${idx + 1}`,
            title: b.title || `Ad ${idx + 1}`,
            image: b.image || '',
            headline: '',
            tag: '',
            cta: '',
            linksTo: b.linksTo || 'Online Puja Catalogue',
            enabled: b.enabled !== false,
          }));
          setBanners(loaded);
          return;
        }
      } catch (err) {
        console.warn('Banners API offline fallback:', err);
      } finally {
        setIsLoading(false);
      }
    }
    loadBanners();
  }, []);

  useEffect(() => {
    if (isLoading || !focusId || banners.length === 0) return;
    const sig = `${focusId}:${focusTs}`;
    if (focusAppliedRef.current === sig) return;
    const idx = banners.findIndex((b) => matchesFocusId(focusId, b.id, b.title));
    if (idx > -1) {
      focusAppliedRef.current = sig;
      setActiveBannerIndex(idx);
    }
  }, [isLoading, focusId, focusTs, banners]);

  useAutoScrollToFocusedElement(focusId, !isLoading && banners.length > 0, focusTs, banners.length);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3200);
  };

  const currentBanner = banners[activeBannerIndex] || banners[0] || null;

  const updateCurrentBanner = (field: keyof PromotionalBannerAd, value: any) => {
    setBanners((prev) => {
      if (prev.length === 0) return prev;
      const copy = [...prev];
      if (copy[activeBannerIndex]) {
        copy[activeBannerIndex] = { ...copy[activeBannerIndex], [field]: value };
      }
      updateHomepageBanners({ banners: copy }).catch(() => {});
      return copy;
    });
  };

  const processFiles = async (files: FileList | File[]) => {
    if (!files || files.length === 0) return;

    const newBannerItems: PromotionalBannerAd[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (file.size > 15 * 1024 * 1024) {
        showToast(`Image "${file.name}" exceeds 15MB limit.`);
        continue;
      }

      const dataUrl = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = (event) => {
          resolve((event.target?.result as string) || '');
        };
        reader.onerror = () => resolve('');
        reader.readAsDataURL(file);
      });

      if (dataUrl) {
        const newIndex = banners.length + newBannerItems.length + 1;
        newBannerItems.push({
          id: `banner-${Date.now()}-${i}-${Math.random().toString(36).substring(2, 6)}`,
          title: file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ') || `Hero Banner ${newIndex}`,
          image: dataUrl,
          headline: '',
          tag: '',
          cta: '',
          linksTo: 'Online Puja Catalogue',
          enabled: true,
        });
      }
    }

    if (newBannerItems.length > 0) {
      setBanners((prev) => {
        const updated = [...prev, ...newBannerItems];
        setActiveBannerIndex(updated.length - 1);
        updateHomepageBanners({ banners: updated }).catch(() => {});
        return updated;
      });
      showToast(`${newBannerItems.length} new promotional banner${newBannerItems.length > 1 ? 's' : ''} added.`);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      await processFiles(files);
    }
    e.target.value = '';
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      await processFiles(files);
    }
  };

  const handleDeleteBanner = (idx: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!banners[idx]) return;
    setBannerToDelete({ index: idx, banner: banners[idx] });
  };

  const handleConfirmDeleteBanner = () => {
    if (!bannerToDelete) return;
    const idx = bannerToDelete.index;
    setBanners((prev) => {
      const updated = prev.filter((_, i) => i !== idx);
      updateHomepageBanners({ banners: updated }).catch(() => {});
      return updated;
    });
    if (activeBannerIndex >= idx && activeBannerIndex > 0) {
      setActiveBannerIndex((prev) => prev - 1);
    } else {
      setActiveBannerIndex(0);
    }
    setBannerToDelete(null);
    showToast('Promotional banner ad removed.');
  };

  if (isLoading) {
    return (
      <div className="online-puja-view-container" style={{ padding: '1.75rem 2rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.75rem' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', width: '50%' }}>
            <Skeleton width="65%" height="2rem" />
            <Skeleton width="85%" height="0.9rem" />
          </div>
          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <Skeleton width="130px" height="2.25rem" borderRadius={8} />
          </div>
        </div>

        <CardGridSkeleton count={2} />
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

      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="image/*"
        style={{ display: 'none' }}
        onClick={(e) => {
          (e.target as HTMLInputElement).value = '';
        }}
        onChange={handleFileUpload}
      />

      {/* Title Header */}
      <div className="view-title-header">
        <div>
          <h1 className="view-main-title">Promotional Banners Manager</h1>
          <p className="view-main-subtitle">
            Upload promotional ad images for the mobile app carousel on the customer home page.
          </p>
        </div>
      </div>

      {/* 2-Column Grid: Editor & Live Carousel Preview */}
      <div className="puja-two-column-grid">
        {/* Left Column: Promotional Banner Ad Editor */}
        <div className="grid-column">
          <div className="dashboard-card">
            <div className="card-top-header">
              <h2 className="card-heading">Promotional Banner Ads Editor</h2>
              <span className="card-tag gold">CAROUSEL AD SLIDE</span>
            </div>

            {/* Dotted Upload Dropzone */}
            <div
              className="banner-upload-dropzone"
              style={{
                border: isDragging ? '2px dashed #EA580C' : '2px dashed #E5D5C5',
                borderRadius: '10px',
                padding: '1.5rem 1rem',
                textAlign: 'center',
                backgroundColor: isDragging ? '#FFF7ED' : '#FDFBF9',
                marginTop: '0.85rem',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
              }}
              onDragOver={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setIsDragging(true);
              }}
              onDragEnter={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setIsDragging(true);
              }}
              onDragLeave={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setIsDragging(false);
              }}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
            >
              <div
                style={{
                  width: '38px',
                  height: '38px',
                  borderRadius: '50%',
                  backgroundColor: '#FFF7ED',
                  color: '#EA580C',
                  fontSize: '1.25rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 0.5rem auto',
                }}
              >
                ↑
              </div>
              <div className="font-semibold text-dark" style={{ fontSize: '0.95rem' }}>
                Upload Promotional Ad Image
              </div>
              <div className="text-muted" style={{ fontSize: '0.8rem', margin: '0.2rem 0 0.75rem 0' }}>
                Click to browse images or drag and drop
              </div>
              <button
                type="button"
                className="primary-publish-btn"
                style={{ padding: '0.4rem 1.1rem', fontSize: '0.82rem' }}
                onClick={(e) => {
                  e.stopPropagation();
                  fileInputRef.current?.click();
                }}
              >
                Browse Files
              </button>
              <div className="text-muted" style={{ fontSize: '0.72rem', marginTop: '0.75rem' }}>
                JPG / PNG / WebP • recommended 16:9 or 2:1 aspect ratio
              </div>
            </div>

            {/* Thumbnails Strip of all added Ad Banners */}
            <div style={{ marginTop: '1.25rem' }}>
              <div style={{ fontSize: '0.82rem', fontWeight: 600, color: '#475569', marginBottom: '0.5rem' }}>
                Ad Carousel Slides ({banners.length})
              </div>
              {banners.length === 0 ? (
                <div
                  style={{
                    padding: '0.85rem 1rem',
                    textAlign: 'center',
                    fontSize: '0.82rem',
                    color: '#64748B',
                    backgroundColor: '#FAF8F5',
                    borderRadius: '8px',
                    border: '1px dashed #CBD5E1',
                  }}
                >
                  No ad slides in carousel. Click <strong>Browse Files</strong> above or drop images to add banners.
                </div>
              ) : (
                <div
                  className="banner-thumbnails-strip"
                  style={{ display: 'flex', gap: '0.75rem', overflowX: 'auto', paddingBottom: '4px' }}
                >
                  {banners.map((b, idx) => {
                    const isFocused = matchesFocusId(focusId, b.id, b.title);
                    return (
                    <div
                      key={b.id || `banner-idx-${idx}`}
                      data-focus-match={isFocused ? 'true' : undefined}
                      className={isFocused ? 'search-focus-highlight' : undefined}
                      style={{
                        position: 'relative',
                        width: '95px',
                        flexShrink: 0,
                        cursor: 'pointer',
                        borderRadius: '8px',
                        overflow: 'hidden',
                        border: activeBannerIndex === idx ? '2px solid #C2410C' : '1px solid #EAE5DC',
                        boxShadow: activeBannerIndex === idx ? '0 2px 8px rgba(194, 65, 12, 0.25)' : 'none',
                      }}
                      onClick={() => setActiveBannerIndex(idx)}
                    >
                      <img
                        src={b.image}
                        alt={b.title}
                        style={{ width: '100%', height: '56px', objectFit: 'cover', display: 'block' }}
                        onError={(e) => {
                          (e.target as HTMLImageElement).src =
                            'https://images.unsplash.com/photo-1545232979-fbf68fe9b1af?w=500';
                        }}
                      />
                      {/* Prominent Cross Button on EVERY Slide */}
                      <button
                        type="button"
                        style={{
                          position: 'absolute',
                          top: '3px',
                          right: '3px',
                          backgroundColor: '#DC2626',
                          color: '#FFFFFF',
                          border: '1.5px solid #FFFFFF',
                          borderRadius: '50%',
                          width: '18px',
                          height: '18px',
                          fontSize: '10px',
                          fontWeight: 'bold',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          lineHeight: '1',
                          padding: 0,
                          zIndex: 5,
                          boxShadow: '0 1px 4px rgba(0,0,0,0.4)',
                        }}
                        onClick={(e) => handleDeleteBanner(idx, e)}
                        title="Remove banner"
                      >
                        ✕
                      </button>
                      <div
                        style={{
                          fontSize: '0.66rem',
                          fontWeight: 600,
                          textAlign: 'center',
                          padding: '3px 4px',
                          backgroundColor: '#FAF8F5',
                          color: activeBannerIndex === idx ? '#C2410C' : '#475569',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {b.title || `Ad ${idx + 1}`}
                      </div>
                    </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Form Fields for Active Banner */}
            {currentBanner ? (
              <>
                <div className="form-fields-grid" style={{ marginTop: '1.25rem' }}>
                  <div className="field-group">
                    <label className="field-label-text">Ad Title (Internal Reference)</label>
                    <input
                      type="text"
                      className="admin-input-box"
                      value={currentBanner.title}
                      onChange={(e) => updateCurrentBanner('title', e.target.value)}
                      placeholder="e.g. Maha Shivaratri Special"
                    />
                  </div>

                  <div className="field-group">
                    <label className="field-label-text">On Click Links To</label>
                    <select
                      className="admin-input-box"
                      value={currentBanner.linksTo}
                      onChange={(e) => updateCurrentBanner('linksTo', e.target.value)}
                    >
                      <option value="Online Puja Catalogue">Online Puja Catalogue</option>
                      <option value="Chadhava Offerings">Chadhava Offerings</option>
                      <option value="Sacred Store / Products">Sacred Store / Products</option>
                      <option value="Verified Astrologers">Verified Astrologers</option>
                      <option value="Vedic Kundli Milan">Vedic Kundli</option>
                      <option value="Daily Rashifal">Daily Rashifal</option>
                      <option value="Wallet Recharge">Wallet Recharge</option>
                    </select>
                  </div>

                  <div className="field-group" style={{ gridColumn: '1 / -1' }}>
                    <label className="field-label-text">Banner Slide Image</label>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                      <img
                        src={currentBanner.image}
                        alt={currentBanner.title || 'Active banner'}
                        style={{
                          width: '130px',
                          height: '66px',
                          objectFit: 'cover',
                          borderRadius: '8px',
                          border: '1px solid #E2E8F0',
                        }}
                      />
                      <button
                        type="button"
                        className="secondary-outline-btn"
                        onClick={() => fileInputRef.current?.click()}
                      >
                        Upload Another Slide Image
                      </button>
                    </div>
                  </div>
                </div>

                {/* Toggle Status */}
                <div className="control-rows-container" style={{ marginTop: '1.25rem' }}>
                  <div className="control-row" style={{ borderBottom: 'none' }}>
                    <div>
                      <span className="control-label font-semibold">Active in Ad Carousel</span>
                      <div style={{ fontSize: '0.74rem', color: '#64748B' }}>
                        When enabled, this ad rotates in the mobile app top carousel.
                      </div>
                    </div>
                    <label className="switch-control">
                      <input
                        type="checkbox"
                        checked={currentBanner.enabled}
                        onChange={(e) => updateCurrentBanner('enabled', e.target.checked)}
                      />
                      <span className="switch-slider" />
                    </label>
                  </div>
                </div>
              </>
            ) : (
              <div
                style={{
                  marginTop: '1.25rem',
                  padding: '1.5rem',
                  textAlign: 'center',
                  backgroundColor: '#FAF8F5',
                  borderRadius: '10px',
                  border: '1px dashed #CBD5E1',
                  color: '#64748B',
                }}
              >
                <div style={{ fontSize: '1.5rem', marginBottom: '0.4rem' }}>🌄</div>
                <div style={{ fontWeight: 600, fontSize: '0.88rem', color: '#334155' }}>
                  No Promotional Banners
                </div>
                <div style={{ fontSize: '0.78rem', marginTop: '4px' }}>
                  Upload image banners above using <strong>Browse Files</strong> or drag and drop to add slides.
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Live Mobile Ads Carousel Preview */}
        <div className="grid-column">
          <div className="dashboard-card">
            <div className="card-top-header">
              <h2 className="card-heading">Live Mobile Ads Carousel Preview</h2>
              <span className="card-tag gold">TOP SCREEN AD CAROUSEL</span>
            </div>

            <p className="text-muted" style={{ fontSize: '0.78rem', margin: '0.5rem 0 0.85rem 0' }}>
              Displayed on top of the customer home screen directly under the header.
            </p>

            {/* Mobile Carousel Frame */}
            <div
              className="customer-preview-frame"
              style={{
                position: 'relative',
                borderRadius: '16px',
                overflow: 'hidden',
                boxShadow: '0 8px 24px rgba(0,0,0,0.14)',
                backgroundColor: '#1E293B',
                minHeight: '210px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {banners.length === 0 || !currentBanner ? (
                <div style={{ textAlign: 'center', color: '#94A3B8', padding: '2.5rem 1rem' }}>
                  <div style={{ fontSize: '2rem', marginBottom: '0.4rem' }}>🖼️</div>
                  <div style={{ fontSize: '0.95rem', fontWeight: 600, color: '#E2E8F0' }}>
                    No Active Banners
                  </div>
                  <div style={{ fontSize: '0.78rem', marginTop: '4px', color: '#94A3B8' }}>
                    Click "Browse Files" or drop images on the left to add slides.
                  </div>
                </div>
              ) : (
                <>
                  <img
                    src={currentBanner.image}
                    alt={currentBanner.title || 'Ad Banner'}
                    style={{ width: '100%', height: '210px', objectFit: 'cover', display: 'block' }}
                    onError={(e) => {
                      (e.target as HTMLImageElement).src =
                        'https://images.unsplash.com/photo-1545232979-fbf68fe9b1af?w=500';
                    }}
                  />

                  {/* Left / Right Carousel Navigation Arrows */}
                  {banners.length > 1 && (
                    <>
                      <button
                        type="button"
                        style={{
                          position: 'absolute',
                          left: '8px',
                          top: '50%',
                          transform: 'translateY(-50%)',
                          backgroundColor: 'rgba(0,0,0,0.45)',
                          color: '#FFFFFF',
                          border: 'none',
                          borderRadius: '50%',
                          width: '28px',
                          height: '28px',
                          fontSize: '16px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: 'pointer',
                          zIndex: 3,
                        }}
                        onClick={() =>
                          setActiveBannerIndex((prev) => (prev > 0 ? prev - 1 : banners.length - 1))
                        }
                      >
                        ‹
                      </button>
                      <button
                        type="button"
                        style={{
                          position: 'absolute',
                          right: '8px',
                          top: '50%',
                          transform: 'translateY(-50%)',
                          backgroundColor: 'rgba(0,0,0,0.45)',
                          color: '#FFFFFF',
                          border: 'none',
                          borderRadius: '50%',
                          width: '28px',
                          height: '28px',
                          fontSize: '16px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: 'pointer',
                          zIndex: 3,
                        }}
                        onClick={() =>
                          setActiveBannerIndex((prev) => (prev < banners.length - 1 ? prev + 1 : 0))
                        }
                      >
                        ›
                      </button>
                    </>
                  )}

                  {/* Carousel Pagination Dots */}
                  <div
                    style={{
                      position: 'absolute',
                      bottom: '8px',
                      left: 0,
                      right: 0,
                      display: 'flex',
                      justifyContent: 'center',
                      alignItems: 'center',
                      gap: '6px',
                    }}
                  >
                    {banners.map((_, i) => (
                      <div
                        key={i}
                        style={{
                          width: activeBannerIndex === i ? '18px' : '6px',
                          height: '6px',
                          borderRadius: '3px',
                          backgroundColor: activeBannerIndex === i ? '#F59E0B' : 'rgba(255,255,255,0.4)',
                          transition: 'all 0.25s ease',
                        }}
                      />
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* Carousel Status Info */}
            {currentBanner && (
              <div
                style={{
                  marginTop: '1.25rem',
                  padding: '0.85rem 1rem',
                  borderRadius: '8px',
                  backgroundColor: '#FAF8F5',
                  border: '1px solid #EFE6D8',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.85rem', color: '#1E293B' }}>
                    Slide {activeBannerIndex + 1} of {banners.length}
                  </div>
                  <div style={{ fontSize: '0.74rem', color: '#64748B' }}>
                    Target: {currentBanner.linksTo}
                  </div>
                </div>
                <span
                  style={{
                    padding: '3px 8px',
                    borderRadius: '9999px',
                    fontSize: '0.72rem',
                    fontWeight: 600,
                    backgroundColor: currentBanner.enabled ? '#DCFCE7' : '#F1F5F9',
                    color: currentBanner.enabled ? '#166534' : '#64748B',
                  }}
                >
                  {currentBanner.enabled ? '● Active in Carousel' : '○ Disabled'}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Delete Banner Confirmation Modal */}
      {bannerToDelete && (
        <div
          className="admin-modal-backdrop"
          onClick={() => setBannerToDelete(null)}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(4px)',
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
              maxWidth: '440px',
              backgroundColor: '#FFFFFF',
              borderRadius: '16px',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
              border: '1px solid #E2E8F0',
              overflow: 'hidden',
              padding: '1.75rem',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', marginBottom: '1.15rem' }}>
              <div
                style={{
                  width: '44px',
                  height: '44px',
                  borderRadius: '50%',
                  backgroundColor: '#FEE2E2',
                  color: '#DC2626',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '1.25rem',
                  fontWeight: 'bold',
                }}
              >
                🗑️
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.1rem', color: '#1E293B', fontWeight: 700 }}>
                  Delete Promotional Banner Ad?
                </h3>
                <p style={{ margin: '2px 0 0 0', fontSize: '0.8rem', color: '#64748B' }}>
                  Slide {bannerToDelete.index + 1} of {banners.length}
                </p>
              </div>
            </div>

            <div
              style={{
                backgroundColor: '#F8FAFC',
                borderRadius: '10px',
                padding: '0.75rem',
                display: 'flex',
                gap: '0.75rem',
                alignItems: 'center',
                marginBottom: '1.25rem',
                border: '1px solid #E2E8F0',
              }}
            >
              <img
                src={bannerToDelete.banner.image}
                alt={bannerToDelete.banner.title}
                style={{ width: '64px', height: '44px', objectFit: 'cover', borderRadius: '6px' }}
                onError={(e) => {
                  (e.target as HTMLImageElement).src =
                    'https://images.unsplash.com/photo-1545232979-fbf68fe9b1af?w=500';
                }}
              />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div
                  style={{
                    fontSize: '0.85rem',
                    fontWeight: 600,
                    color: '#1E293B',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {bannerToDelete.banner.title}
                </div>
                <div
                  style={{
                    fontSize: '0.75rem',
                    color: '#64748B',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {bannerToDelete.banner.headline}
                </div>
              </div>
            </div>

            <p style={{ margin: '0 0 1.5rem 0', fontSize: '0.85rem', color: '#475569', lineHeight: 1.5 }}>
              Are you sure you want to remove this promotional ad banner? It will no longer rotate in the top carousel on the mobile customer app.
            </p>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
              <button
                type="button"
                onClick={() => setBannerToDelete(null)}
                style={{
                  padding: '0.6rem 1.25rem',
                  borderRadius: '8px',
                  border: '1px solid #CBD5E1',
                  backgroundColor: '#FFFFFF',
                  color: '#475569',
                  fontWeight: 600,
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteBanner}
                style={{
                  padding: '0.6rem 1.25rem',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: '#DC2626',
                  color: '#FFFFFF',
                  fontWeight: 700,
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                }}
              >
                Yes, Delete Banner
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default HomepageBannersManagerView;
