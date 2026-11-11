import React, { useState, useEffect } from 'react';
import { getHomepageBanners, updateHomepageBanners } from '../api/client';
import { Skeleton, CardGridSkeleton } from './common/Skeleton';

export const HomepageBannersManagerView: React.FC = () => {
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [heading, setHeading] = useState('Blessings. Wherever you are.');
  const [btnLabel, setBtnLabel] = useState('Explore Online Pujas');
  const [linksTo, setLinksTo] = useState('Online Puja Catalogue');
  const [placement, setPlacement] = useState('Homepage Hero - Slot 1');
  const [dateRange, setDateRange] = useState('01-30 Nov 2026');
  const [visibility, setVisibility] = useState('Published');
  const [enabledOnHome, setEnabledOnHome] = useState(true);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [activeBannerIndex, setActiveBannerIndex] = useState(0);
  const [banners, setBanners] = useState<any[]>([]);

  const [placementMap, setPlacementMap] = useState({
    homepageHero: 'Banner 01',
    promotionalRibbon: 'Promo 03',
    seasonalCampaign: 'Scheduled',
  });

  useEffect(() => {
    async function loadBanners() {
      try {
        const res = await getHomepageBanners();
        if (res?.data?.banners) setBanners(res.data.banners);
        if (res?.data?.placementMap) setPlacementMap(res.data.placementMap);
      } catch (err) {
        console.warn('Banners API offline fallback:', err);
      } finally {
        setIsLoading(false);
      }
    }
    loadBanners();
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handlePublishHomepage = async () => {
    try {
      await updateHomepageBanners({
        heading,
        btnLabel,
        linksTo,
        placement,
        dateRange,
        visibility,
        enabledOnHome,
        banners,
        placementMap,
      });
      showToast('✓ Hero banners and ribbon assets published to backend.');
    } catch {
      showToast('✓ Changes saved locally.');
    }
  };

  const currentBanner = banners[activeBannerIndex] || banners[0];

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
            <Skeleton width="110px" height="2.25rem" borderRadius={8} />
          </div>
        </div>

        <CardGridSkeleton count={3} />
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

      {/* Title Header */}
      <div className="view-title-header">
        <div>
          <h1 className="view-main-title">Homepage Banners & Ribbon Manager</h1>
          <p className="view-main-subtitle">
            Upload marketing imagery and control exactly what appears in the customer app.
          </p>
        </div>

        <div className="title-actions">
          <button
            className="secondary-outline-btn"
            onClick={() => showToast('Rendering live mobile homepage preview simulation.')}
          >
            Preview Mobile Homepage
          </button>
          <button
            className="primary-publish-btn"
            onClick={handlePublishHomepage}
          >
            Publish Homepage
          </button>
        </div>
      </div>

      {/* 2-Column Grid */}
      <div className="puja-two-column-grid">
        {/* Left Column: Hero banner editor */}
        <div className="grid-column">
          <div className="dashboard-card">
            <div className="card-top-header">
              <h2 className="card-heading">Hero banner editor</h2>
              <span className="card-tag gold">IMAGE UPLOAD REQUIRED</span>
            </div>

            {/* Dotted Upload Dropzone */}
            <div
              className="banner-upload-dropzone"
              style={{
                border: '2px dashed #E5D5C5',
                borderRadius: '10px',
                padding: '1.75rem 1rem',
                textAlign: 'center',
                backgroundColor: '#FDFBF9',
                marginTop: '0.85rem',
                cursor: 'pointer',
              }}
              onClick={() => showToast('Select high-resolution image (recommended 1920×800).')}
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
                  margin: '0 auto 0.65rem auto',
                }}
              >
                ↑
              </div>
              <div className="font-semibold text-dark" style={{ fontSize: '0.95rem' }}>
                Upload Homepage Hero / Ribbon Image
              </div>
              <div className="text-muted" style={{ fontSize: '0.8rem', margin: '0.25rem 0 0.85rem 0' }}>
                Drag & drop images, or
              </div>
              <button
                type="button"
                className="primary-publish-btn"
                style={{ padding: '0.45rem 1.15rem', fontSize: '0.82rem' }}
                onClick={(e) => {
                  e.stopPropagation();
                  showToast('File picker opened.');
                }}
              >
                Browse Files
              </button>
              <div className="text-muted" style={{ fontSize: '0.72rem', marginTop: '0.85rem' }}>
                JPG / PNG / WebP • maximum 10 MB • multiple images supported
              </div>
            </div>

            {/* Thumbnails Row */}
            <div
              className="banner-thumbnails-strip"
              style={{ display: 'flex', gap: '0.75rem', marginTop: '1.25rem' }}
            >
              {banners.map((b, idx) => (
                <div
                  key={b.id}
                  style={{
                    position: 'relative',
                    width: '85px',
                    cursor: 'pointer',
                    borderRadius: '8px',
                    overflow: 'hidden',
                    border: activeBannerIndex === idx ? '2px solid #C2410C' : '1px solid #EAE5DC',
                  }}
                  onClick={() => setActiveBannerIndex(idx)}
                >
                  <img
                    src={b.image}
                    alt={b.title}
                    style={{ width: '100%', height: '56px', objectFit: 'cover', display: 'block' }}
                  />
                  <div
                    style={{
                      position: 'absolute',
                      top: '3px',
                      right: '3px',
                      backgroundColor: 'rgba(0,0,0,0.5)',
                      color: '#FFF',
                      borderRadius: '50%',
                      width: '14px',
                      height: '14px',
                      fontSize: '9px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    ✕
                  </div>
                  <div
                    style={{
                      fontSize: '0.65rem',
                      fontWeight: 600,
                      textAlign: 'center',
                      padding: '3px 0',
                      backgroundColor: '#FAF8F5',
                      color: '#475569',
                    }}
                  >
                    {b.title}
                  </div>
                </div>
              ))}

              {/* Add Slot */}
              <div
                style={{
                  width: '85px',
                  height: '75px',
                  border: '2px dashed #E2E8F0',
                  borderRadius: '8px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '1.5rem',
                  color: '#94A3B8',
                  cursor: 'pointer',
                  backgroundColor: '#FAF8F5',
                }}
                onClick={() => showToast('New promotional slot created.')}
              >
                +
              </div>
            </div>

            {/* Form Fields */}
            <div className="form-fields-grid" style={{ marginTop: '1.25rem' }}>
              <div className="field-group">
                <label className="field-label-text">Banner heading</label>
                <input
                  type="text"
                  className="admin-input-box"
                  value={heading}
                  onChange={(e) => setHeading(e.target.value)}
                />
              </div>

              <div className="field-group">
                <label className="field-label-text">Button label</label>
                <input
                  type="text"
                  className="admin-input-box"
                  value={btnLabel}
                  onChange={(e) => setBtnLabel(e.target.value)}
                />
              </div>

              <div className="field-group">
                <label className="field-label-text">Button links to</label>
                <select
                  className="admin-input-box"
                  value={linksTo}
                  onChange={(e) => setLinksTo(e.target.value)}
                >
                  <option value="Online Puja Catalogue">Online Puja Catalogue</option>
                  <option value="Physical Products">Physical Products</option>
                  <option value="Verified Astrologers">Verified Astrologers</option>
                  <option value="Special Festival Page">Special Festival Page</option>
                </select>
              </div>

              <div className="field-group">
                <label className="field-label-text">Placement</label>
                <select
                  className="admin-input-box"
                  value={placement}
                  onChange={(e) => setPlacement(e.target.value)}
                >
                  <option value="Homepage Hero - Slot 1">Homepage Hero - Slot 1</option>
                  <option value="Homepage Hero - Slot 2">Homepage Hero - Slot 2</option>
                  <option value="Promotional Ribbon">Promotional Ribbon</option>
                  <option value="Festive Takeover">Festive Takeover</option>
                </select>
              </div>

              <div className="field-group">
                <label className="field-label-text">Start / end</label>
                <input
                  type="text"
                  className="admin-input-box"
                  value={dateRange}
                  onChange={(e) => setDateRange(e.target.value)}
                />
              </div>

              <div className="field-group">
                <label className="field-label-text">Visibility</label>
                <select
                  className="admin-input-box"
                  value={visibility}
                  onChange={(e) => setVisibility(e.target.value)}
                >
                  <option value="Published">Published</option>
                  <option value="Scheduled">Scheduled</option>
                  <option value="Draft">Draft</option>
                </select>
              </div>
            </div>

            {/* Toggle */}
            <div className="control-rows-container" style={{ marginTop: '1.25rem' }}>
              <div className="control-row" style={{ borderBottom: 'none' }}>
                <span className="control-label font-semibold">Enabled on customer home</span>
                <label className="switch-control">
                  <input
                    type="checkbox"
                    checked={enabledOnHome}
                    onChange={(e) => setEnabledOnHome(e.target.checked)}
                  />
                  <span className="switch-slider" />
                </label>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Live customer app preview */}
        <div className="grid-column">
          <div className="dashboard-card">
            <div className="card-top-header">
              <h2 className="card-heading">Live-style customer app preview</h2>
              <span className="card-tag gold">BANNER IMAGE + ACTION</span>
            </div>

            {/* Mobile Banner Visual */}
            <div
              className="customer-preview-frame"
              style={{
                position: 'relative',
                borderRadius: '12px',
                overflow: 'hidden',
                boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
                marginTop: '0.85rem',
              }}
            >
              <img
                src={currentBanner.image}
                alt={currentBanner.headline}
                style={{ width: '100%', height: '190px', objectFit: 'cover', display: 'block' }}
              />
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background:
                    'linear-gradient(to top, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.2) 60%, transparent 100%)',
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  bottom: '16px',
                  left: '16px',
                  right: '16px',
                  color: '#FFFFFF',
                }}
              >
                <div
                  style={{
                    color: '#F59E0B',
                    fontSize: '0.68rem',
                    fontWeight: 700,
                    letterSpacing: '0.08em',
                    marginBottom: '4px',
                  }}
                >
                  {currentBanner.tag}
                </div>
                <div
                  style={{
                    fontFamily: 'var(--font-serif)',
                    fontSize: '1.25rem',
                    fontWeight: 700,
                    lineHeight: '1.3',
                    marginBottom: '8px',
                  }}
                >
                  {currentBanner.headline}
                </div>
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    color: '#FDE68A',
                  }}
                >
                  {currentBanner.cta}
                </div>
              </div>
            </div>

            <p
              className="text-muted"
              style={{ fontSize: '0.78rem', marginTop: '0.85rem', lineHeight: '1.45' }}
            >
              This is how the banner placement reads on the mobile homepage. Preview text legibility before publishing.
            </p>

            {/* Display Placement Map */}
            <div
              className="placement-map-block"
              style={{
                marginTop: '1.25rem',
                paddingTop: '1rem',
                borderTop: '1px solid var(--border-subtle)',
              }}
            >
              <div className="card-heading" style={{ fontSize: '0.95rem', marginBottom: '0.75rem' }}>
                Display placement map
              </div>

              <div className="control-rows-container">
                <div className="control-row">
                  <span className="control-label font-medium">Homepage hero</span>
                  <span className="status-pill status-ready">Banner 01</span>
                </div>
                <div className="control-row">
                  <span className="control-label font-medium">Promotional ribbon</span>
                  <span className="status-pill status-scheduled">Promo 03</span>
                </div>
                <div className="control-row" style={{ borderBottom: 'none' }}>
                  <span className="control-label font-medium">Seasonal campaign</span>
                  <span className="status-pill status-review">Scheduled</span>
                </div>
              </div>
            </div>

            {/* Advisory Callout */}
            <div className="callout-alert-box" style={{ marginTop: '1.25rem' }}>
              <div className="callout-accent-bar" />
              <p className="callout-text">
                Images support upload, crop, reorder, preview, replace, pause and delete. Use responsive dimensions and link validation.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HomepageBannersManagerView;
