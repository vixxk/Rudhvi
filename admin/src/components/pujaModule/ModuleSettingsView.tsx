import React, { useEffect, useRef, useState } from 'react';
import {
  PujaModuleType,
  IModuleSettings,
  getPujaModuleSettings,
  updatePujaModuleSettings,
} from '../../api/client';
import { uploadAdminMedia, reorderArrayItem } from './mediaHelper';
import { getS3ImageUrl } from '../../utils/s3';
import DirectImageUploadBox from './DirectImageUploadBox';
import { FormViewSkeleton } from '../common/Skeleton';
import { useUnsavedChangesReporter } from '../common/UnsavedChangesContext';
import { AdminVideoThumbnail, AdminVideoPreviewModal } from '../common/AdminVideoPreview';

interface ModuleSettingsViewProps {
  moduleType: PujaModuleType;
}

const ICON_OPTIONS = [
  'flower-outline',
  'sparkles-outline',
  'shield-checkmark-outline',
  'person-outline',
  'videocam-outline',
  'gift-outline',
  'heart-outline',
  'checkmark-circle-outline',
  'repeat-outline',
];

const CHECKOUT_EMOJI_PRESETS = ['🪔', '🪷', '🛕', '🙏', '🔱', '✨', '🌸'];

const buildDefaultCheckoutModal = (moduleType: PujaModuleType) => ({
  emoji: moduleType === 'chadhava' ? '🪔' : '🔱',
  badgeIcon: moduleType === 'chadhava' ? 'flower' : 'sparkles',
  badgeText: moduleType === 'chadhava' ? 'TEMPLE CHADHAVA SEVA' : 'SACRED PUJA BOOKING',
  title: moduleType === 'chadhava' ? 'Review Your Chadhava' : 'Confirm Sacred Booking',
  offeringsSectionLabel: moduleType === 'chadhava' ? 'Chosen Chadhava Offerings' : 'Selected Packages',
  offeringsIcon: moduleType === 'chadhava' ? 'flower-outline' : 'sparkles-outline',
  devoteesSectionLabel: 'Devotees for Sankalp',
  contactSectionLabel: 'Contact & Confirmation',
  totalLabel: moduleType === 'chadhava' ? 'Total Chadhava Offering' : 'Total Puja Dakshina',
  dateLabel: moduleType === 'chadhava' ? 'Offering Date' : 'Ritual Date',
  trustText: '100% Verified Purohits • Sacred Sankalp Chanted Live',
  reviewButtonLabel: 'Review',
  confirmButtonLabel: moduleType === 'chadhava' ? 'Confirm & Offer Seva' : 'Confirm & Book',
});

export const ModuleSettingsView: React.FC<ModuleSettingsViewProps> = ({ moduleType }) => {
  const label = moduleType === 'chadhava' ? 'Chadhava' : 'Online Puja';
  const [loading, setLoading] = useState(true);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [saving, setSaving] = useState(false);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [uploadingAvatarIdx, setUploadingAvatarIdx] = useState<number | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const videoInputRef = useRef<HTMLInputElement | null>(null);

  const [settings, setSettings] = useState<IModuleSettings>({
    moduleType,
    defaultSupportWhatsApp: '+91 98765 43210',
    listPage: {
      pageTitle: '',
      pageSubtitle: '',
      bannerUrl: '',
      bannerTitle: '',
      bannerSubtitle: '',
      steps: [],
      showBookForSection: true,
      helpModal: { title: '', kicker: '', subtitle: '', description: '', points: [] },
    },
    detailsPage: { promiseSteps: [], pastVideos: [], testimonials: [], faqs: [] },
    checkoutModal: buildDefaultCheckoutModal(moduleType),
  });

  // New video draft & preview modal state
  const [newVideoTitle, setNewVideoTitle] = useState('');
  const [previewVideo, setPreviewVideo] = useState<{ url: string; title: string } | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        setLoading(true);
        setLoadError(null);
        setHasLoaded(false);
        const res = await getPujaModuleSettings(moduleType);
        if (active && res?.data) {
          setSettings({
            ...res.data,
            checkoutModal: {
              ...buildDefaultCheckoutModal(moduleType),
              ...(res.data.checkoutModal || {}),
            },
          });
          setHasLoaded(true);
        } else if (active) {
          setLoadError('Settings payload was empty.');
        }
      } catch (err: any) {
        if (active) {
          const msg = err?.message || 'Failed to load settings';
          setLoadError(msg);
          showToast(msg);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [moduleType, reloadNonce]);

  const handleSave = async () => {
    if (!hasLoaded) {
      showToast('Settings have not finished loading from the server.');
      return;
    }
    try {
      setSaving(true);
      await updatePujaModuleSettings(moduleType, settings);
      markSaved(settings);
      showToast(`${label} global settings saved`);
    } catch (err: any) {
      showToast(err?.message || 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const { markSaved } = useUnsavedChangesReporter({
    id: `module-settings:${moduleType}`,
    ready: !loading && hasLoaded,
    snapshot: settings,
    resetKey: `${moduleType}:${reloadNonce}`,
    saveLabel: 'Save Global Settings',
    isSaving: saving,
    onSave: handleSave,
    onDiscard: (baseline) => setSettings(baseline),
  });

  const handleVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploadingVideo(true);
      const uploaded = await uploadAdminMedia(file, `${moduleType}-videos`);
      setSettings((prev) => ({
        ...prev,
        detailsPage: {
          ...prev.detailsPage,
          pastVideos: [
            ...prev.detailsPage.pastVideos,
            {
              id: `vid-${Date.now()}`,
              title: newVideoTitle.trim() || file.name.replace(/\.[^/.]+$/, ''),
              videoUrl: uploaded.url,
              thumbnailUrl: '',
            },
          ],
        },
      }));
      setNewVideoTitle('');
      showToast('Video added to slider');
    } catch (err: any) {
      showToast(err?.message || 'Video upload failed');
    } finally {
      setUploadingVideo(false);
      if (e.target) e.target.value = '';
    }
  };

  const handleTestimonialAvatarUpload = async (
    idx: number,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Please select a valid image file (PNG, JPG, WebP).');
      return;
    }
    try {
      setUploadingAvatarIdx(idx);
      const uploaded = await uploadAdminMedia(file, `${moduleType}-testimonials`);
      setSettings((prev) => {
        const next = [...prev.detailsPage.testimonials];
        if (next[idx]) {
          next[idx] = { ...next[idx], avatarUrl: uploaded.url };
        }
        return {
          ...prev,
          detailsPage: { ...prev.detailsPage, testimonials: next },
        };
      });
      showToast('Profile picture uploaded');
    } catch (err: any) {
      showToast(err?.message || 'Profile picture upload failed');
    } finally {
      setUploadingAvatarIdx(null);
      if (e.target) e.target.value = '';
    }
  };

  if (loading) {
    return (
      <div className="online-puja-view-container" style={{ padding: '1.75rem 2rem' }}>
        <FormViewSkeleton sections={3} />
      </div>
    );
  }

  if (!hasLoaded) {
    return (
      <div className="online-puja-view-container" style={{ padding: '2rem' }}>
        <div className="dashboard-card" style={{ maxWidth: '520px', margin: '2rem auto', textAlign: 'center', padding: '1.75rem' }}>
          <h2 className="card-heading" style={{ marginBottom: '0.5rem' }}>Unable to Load {label} Settings</h2>
          <p className="text-muted" style={{ marginBottom: '1.25rem' }}>
            {loadError || 'Please check that the backend server is running and try again.'}
          </p>
          <button
            type="button"
            className="primary-publish-btn"
            onClick={() => setReloadNonce((n) => n + 1)}
          >
            Retry Loading Settings
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="online-puja-view-container">
      {toast && (
        <div className="admin-toast-banner">
          <span className="toast-text">{toast}</span>
        </div>
      )}

      <div className="view-title-header">
        <div>
          <h1 className="view-main-title">{label} Settings (Global Content)</h1>
          <p className="view-main-subtitle">
            Manage global {label.toLowerCase()} list page content and shared details page sections across the app.
          </p>
        </div>
        <div className="title-actions">
          <button type="button" className="primary-publish-btn" onClick={handleSave} disabled={saving}>
            {saving ? 'Saving...' : 'Save Global Settings'}
          </button>
        </div>
      </div>

      {/* SECTION A: LIST PAGE GLOBAL SETTINGS */}
      <div className="dashboard-card" style={{ marginBottom: '1.25rem' }}>
        <div className="card-top-header">
          <h2 className="card-heading">List Page Settings & Default Support</h2>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1rem', marginTop: '0.75rem' }}>
          <div className="form-field-group">
            <label className="form-field-label">Default Customer Support WhatsApp</label>
            <input
              className="admin-text-input"
              value={settings.defaultSupportWhatsApp}
              onChange={(e) =>
                setSettings((prev) => ({ ...prev, defaultSupportWhatsApp: e.target.value }))
              }
              placeholder="+91 98765 43210"
            />
            <small style={{ color: '#64748B', fontSize: '0.75rem' }}>
              Auto pre-filled when creating a new {label.toLowerCase()} (can be overridden per item).
            </small>
          </div>

          <div className="form-field-group">
            <label className="form-field-label">Show &ldquo;Book for&rdquo; Section on List Page</label>
            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.6rem',
                padding: '0.65rem 0.85rem',
                border: '1px solid #D5CEBF',
                borderRadius: '8px',
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={settings.listPage.showBookForSection}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    listPage: { ...prev.listPage, showBookForSection: e.target.checked },
                  }))
                }
              />
              <span style={{ fontWeight: 600, fontSize: '0.86rem' }}>
                {settings.listPage.showBookForSection ? 'Visible on App List Page' : 'Hidden on App List Page'}
              </span>
            </label>
          </div>
        </div>

        {/* Page Heading & Banner Copy */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem', marginTop: '1rem' }}>
          <div className="form-field-group">
            <label className="form-field-label">List Page Title</label>
            <input
              className="admin-text-input"
              value={settings.listPage.pageTitle || ''}
              onChange={(e) =>
                setSettings((prev) => ({
                  ...prev,
                  listPage: { ...prev.listPage, pageTitle: e.target.value },
                }))
              }
              placeholder={moduleType === 'chadhava' ? 'Temple Chadhava' : 'Online Puja'}
            />
          </div>

          <div className="form-field-group">
            <label className="form-field-label">List Page Subtitle</label>
            <input
              className="admin-text-input"
              value={settings.listPage.pageSubtitle || ''}
              onChange={(e) =>
                setSettings((prev) => ({
                  ...prev,
                  listPage: { ...prev.listPage, pageSubtitle: e.target.value },
                }))
              }
              placeholder="Short subtitle below page heading"
            />
          </div>

          <div className="form-field-group">
            <label className="form-field-label">Banner Headline (Optional)</label>
            <input
              className="admin-text-input"
              value={settings.listPage.bannerTitle || ''}
              onChange={(e) =>
                setSettings((prev) => ({
                  ...prev,
                  listPage: { ...prev.listPage, bannerTitle: e.target.value },
                }))
              }
              placeholder="Leave blank to show image only"
            />
          </div>

          <div className="form-field-group">
            <label className="form-field-label">Banner Subtitle (Optional)</label>
            <input
              className="admin-text-input"
              value={settings.listPage.bannerSubtitle || ''}
              onChange={(e) =>
                setSettings((prev) => ({
                  ...prev,
                  listPage: { ...prev.listPage, bannerSubtitle: e.target.value },
                }))
              }
              placeholder="Leave blank if not needed"
            />
          </div>
        </div>

        {/* List Banner */}
        <div style={{ marginTop: '1rem' }}>
          <DirectImageUploadBox
            label="List Page Banner Image"
            value={settings.listPage.bannerUrl}
            onChange={(url) =>
              setSettings((prev) => ({
                ...prev,
                listPage: { ...prev.listPage, bannerUrl: url },
              }))
            }
            folder={`${moduleType}-settings`}
            previewAspect="wide"
            emptyHint="Click or drop a banner image to upload"
            onUploaded={() => showToast('List banner uploaded')}
            onError={showToast}
          />
        </div>

        {/* List Page Steps */}
        <div style={{ marginTop: '1.25rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.65rem' }}>
            <label className="form-field-label" style={{ margin: 0 }}>
              List Page Steps (Icon, Title, Description)
            </label>
            <button
              type="button"
              className="secondary-outline-btn"
              style={{ padding: '0.35rem 0.75rem', fontSize: '0.78rem' }}
              onClick={() =>
                setSettings((prev) => ({
                  ...prev,
                  listPage: {
                    ...prev.listPage,
                    steps: [
                      ...prev.listPage.steps,
                      { id: `lstep-${Date.now()}`, icon: moduleType === 'chadhava' ? 'flower-outline' : 'sparkles-outline', title: '', description: '' },
                    ],
                  },
                }))
              }
            >
              + Add Step
            </button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
            {settings.listPage.steps.map((step, idx) => (
              <div
                key={step.id || idx}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '160px 1fr 1.5fr auto',
                  gap: '0.5rem',
                  alignItems: 'center',
                  padding: '0.6rem',
                  border: '1px solid #E2E8F0',
                  borderRadius: '8px',
                }}
              >
                <select
                  className="admin-select-input"
                  value={step.icon}
                  onChange={(e) => {
                    const updated = [...settings.listPage.steps];
                    updated[idx] = { ...updated[idx], icon: e.target.value };
                    setSettings((prev) => ({ ...prev, listPage: { ...prev.listPage, steps: updated } }));
                  }}
                >
                  {ICON_OPTIONS.map((ic) => (
                    <option key={ic} value={ic}>
                      {ic}
                    </option>
                  ))}
                </select>
                <input
                  className="admin-text-input"
                  placeholder="Step Title"
                  value={step.title}
                  onChange={(e) => {
                    const updated = [...settings.listPage.steps];
                    updated[idx] = { ...updated[idx], title: e.target.value };
                    setSettings((prev) => ({ ...prev, listPage: { ...prev.listPage, steps: updated } }));
                  }}
                />
                <input
                  className="admin-text-input"
                  placeholder="Step Description"
                  value={step.description}
                  onChange={(e) => {
                    const updated = [...settings.listPage.steps];
                    updated[idx] = { ...updated[idx], description: e.target.value };
                    setSettings((prev) => ({ ...prev, listPage: { ...prev.listPage, steps: updated } }));
                  }}
                />
                <div style={{ display: 'flex', gap: '0.25rem' }}>
                  <button
                    type="button"
                    className="secondary-outline-btn"
                    style={{ padding: '0.3rem 0.5rem' }}
                    onClick={() =>
                      setSettings((prev) => ({
                        ...prev,
                        listPage: {
                          ...prev.listPage,
                          steps: reorderArrayItem(prev.listPage.steps, idx, idx - 1),
                        },
                      }))
                    }
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    className="secondary-outline-btn"
                    style={{ padding: '0.3rem 0.5rem' }}
                    onClick={() =>
                      setSettings((prev) => ({
                        ...prev,
                        listPage: {
                          ...prev.listPage,
                          steps: reorderArrayItem(prev.listPage.steps, idx, idx + 1),
                        },
                      }))
                    }
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    className="secondary-outline-btn"
                    style={{ padding: '0.3rem 0.5rem', color: '#DC2626', borderColor: '#FCA5A5' }}
                    onClick={() =>
                      setSettings((prev) => ({
                        ...prev,
                        listPage: {
                          ...prev.listPage,
                          steps: prev.listPage.steps.filter((_, i) => i !== idx),
                        },
                      }))
                    }
                  >
                    ✕
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Help / Info Modal Content (? button) */}
        <div style={{ marginTop: '1.35rem', paddingTop: '1.1rem', borderTop: '1px solid #E2E8F0' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.65rem' }}>
            <div>
              <label className="form-field-label" style={{ margin: 0 }}>
                Help Modal Content (? Button — leave empty to hide ? button)
              </label>
            </div>
            <button
              type="button"
              className="secondary-outline-btn"
              style={{ padding: '0.35rem 0.75rem', fontSize: '0.78rem' }}
              onClick={() =>
                setSettings((prev) => ({
                  ...prev,
                  listPage: {
                    ...prev.listPage,
                    helpModal: {
                      ...(prev.listPage.helpModal || {}),
                      points: [
                        ...((prev.listPage.helpModal?.points || [])),
                        { id: `hpt-${Date.now()}`, icon: moduleType === 'chadhava' ? 'flower-outline' : 'sparkles-outline', title: '', description: '' },
                      ],
                    },
                  },
                }))
              }
            >
              + Add Key Point
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.75rem', marginBottom: '0.75rem' }}>
            <input
              className="admin-text-input"
              placeholder="Modal Kicker (e.g. AUTHENTIC TEMPLE SEVA)"
              value={settings.listPage.helpModal?.kicker || ''}
              onChange={(e) =>
                setSettings((prev) => ({
                  ...prev,
                  listPage: {
                    ...prev.listPage,
                    helpModal: { ...(prev.listPage.helpModal || {}), kicker: e.target.value },
                  },
                }))
              }
            />
            <input
              className="admin-text-input"
              placeholder="Modal Title"
              value={settings.listPage.helpModal?.title || ''}
              onChange={(e) =>
                setSettings((prev) => ({
                  ...prev,
                  listPage: {
                    ...prev.listPage,
                    helpModal: { ...(prev.listPage.helpModal || {}), title: e.target.value },
                  },
                }))
              }
            />
            <input
              className="admin-text-input"
              placeholder="Modal Subtitle"
              value={settings.listPage.helpModal?.subtitle || ''}
              onChange={(e) =>
                setSettings((prev) => ({
                  ...prev,
                  listPage: {
                    ...prev.listPage,
                    helpModal: { ...(prev.listPage.helpModal || {}), subtitle: e.target.value },
                  },
                }))
              }
            />
          </div>

          <textarea
            rows={2}
            className="admin-textarea"
            placeholder="Modal overview description..."
            value={settings.listPage.helpModal?.description || ''}
            onChange={(e) =>
              setSettings((prev) => ({
                ...prev,
                listPage: {
                  ...prev.listPage,
                  helpModal: { ...(prev.listPage.helpModal || {}), description: e.target.value },
                },
              }))
            }
          />

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '0.65rem' }}>
            {(settings.listPage.helpModal?.points || []).map((pt, idx) => (
              <div
                key={pt.id || idx}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '150px 1fr 1.4fr auto',
                  gap: '0.5rem',
                  alignItems: 'center',
                  padding: '0.5rem',
                  border: '1px solid #E2E8F0',
                  borderRadius: '8px',
                }}
              >
                <select
                  className="admin-select-input"
                  value={pt.icon}
                  onChange={(e) => {
                    const nextPts = [...(settings.listPage.helpModal?.points || [])];
                    nextPts[idx] = { ...nextPts[idx], icon: e.target.value };
                    setSettings((prev) => ({
                      ...prev,
                      listPage: {
                        ...prev.listPage,
                        helpModal: { ...(prev.listPage.helpModal || {}), points: nextPts },
                      },
                    }));
                  }}
                >
                  {ICON_OPTIONS.map((ic) => (
                    <option key={ic} value={ic}>{ic}</option>
                  ))}
                </select>
                <input
                  className="admin-text-input"
                  placeholder="Point Title"
                  value={pt.title}
                  onChange={(e) => {
                    const nextPts = [...(settings.listPage.helpModal?.points || [])];
                    nextPts[idx] = { ...nextPts[idx], title: e.target.value };
                    setSettings((prev) => ({
                      ...prev,
                      listPage: {
                        ...prev.listPage,
                        helpModal: { ...(prev.listPage.helpModal || {}), points: nextPts },
                      },
                    }));
                  }}
                />
                <input
                  className="admin-text-input"
                  placeholder="Point Description"
                  value={pt.description}
                  onChange={(e) => {
                    const nextPts = [...(settings.listPage.helpModal?.points || [])];
                    nextPts[idx] = { ...nextPts[idx], description: e.target.value };
                    setSettings((prev) => ({
                      ...prev,
                      listPage: {
                        ...prev.listPage,
                        helpModal: { ...(prev.listPage.helpModal || {}), points: nextPts },
                      },
                    }));
                  }}
                />
                <button
                  type="button"
                  className="secondary-outline-btn"
                  style={{ padding: '0.3rem 0.5rem', color: '#DC2626' }}
                  onClick={() => {
                    const nextPts = (settings.listPage.helpModal?.points || []).filter((_, i) => i !== idx);
                    setSettings((prev) => ({
                      ...prev,
                      listPage: {
                        ...prev.listPage,
                        helpModal: { ...(prev.listPage.helpModal || {}), points: nextPts },
                      },
                    }));
                  }}
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* SECTION B: DETAILS PAGE SHARED CONTENT */}
      <div className="puja-two-column-grid">
        {/* Promise Steps & Past Videos */}
        <div className="grid-column" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {/* Promise Steps */}
          <div className="dashboard-card">
            <div className="card-top-header">
              <h2 className="card-heading">Promise Steps (Details Page #8)</h2>
              <button
                type="button"
                className="secondary-outline-btn"
                style={{ padding: '0.3rem 0.7rem', fontSize: '0.78rem' }}
                onClick={() =>
                  setSettings((prev) => ({
                    ...prev,
                    detailsPage: {
                      ...prev.detailsPage,
                      promiseSteps: [
                        ...prev.detailsPage.promiseSteps,
                        { id: `prom-${Date.now()}`, icon: 'shield-checkmark-outline', title: '', description: '' },
                      ],
                    },
                  }))
                }
              >
                + Add Promise
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', marginTop: '0.75rem' }}>
              {settings.detailsPage.promiseSteps.map((step, idx) => (
                <div key={step.id || idx} style={{ padding: '0.7rem', border: '1px solid #E2E8F0', borderRadius: '8px' }}>
                  <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.45rem' }}>
                    <select
                      className="admin-select-input"
                      style={{ maxWidth: '170px' }}
                      value={step.icon}
                      onChange={(e) => {
                        const next = [...settings.detailsPage.promiseSteps];
                        next[idx] = { ...next[idx], icon: e.target.value };
                        setSettings((prev) => ({
                          ...prev,
                          detailsPage: { ...prev.detailsPage, promiseSteps: next },
                        }));
                      }}
                    >
                      {ICON_OPTIONS.map((ic) => (
                        <option key={ic} value={ic}>
                          {ic}
                        </option>
                      ))}
                    </select>
                    <input
                      className="admin-text-input"
                      placeholder="Promise Title"
                      value={step.title}
                      onChange={(e) => {
                        const next = [...settings.detailsPage.promiseSteps];
                        next[idx] = { ...next[idx], title: e.target.value };
                        setSettings((prev) => ({
                          ...prev,
                          detailsPage: { ...prev.detailsPage, promiseSteps: next },
                        }));
                      }}
                    />
                    <button
                      type="button"
                      className="secondary-outline-btn"
                      style={{ padding: '0.25rem 0.5rem' }}
                      onClick={() =>
                        setSettings((prev) => ({
                          ...prev,
                          detailsPage: {
                            ...prev.detailsPage,
                            promiseSteps: reorderArrayItem(prev.detailsPage.promiseSteps, idx, idx - 1),
                          },
                        }))
                      }
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      className="secondary-outline-btn"
                      style={{ padding: '0.25rem 0.5rem' }}
                      onClick={() =>
                        setSettings((prev) => ({
                          ...prev,
                          detailsPage: {
                            ...prev.detailsPage,
                            promiseSteps: reorderArrayItem(prev.detailsPage.promiseSteps, idx, idx + 1),
                          },
                        }))
                      }
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      className="secondary-outline-btn"
                      style={{ padding: '0.25rem 0.5rem', color: '#DC2626' }}
                      onClick={() =>
                        setSettings((prev) => ({
                          ...prev,
                          detailsPage: {
                            ...prev.detailsPage,
                            promiseSteps: prev.detailsPage.promiseSteps.filter((_, i) => i !== idx),
                          },
                        }))
                      }
                    >
                      ✕
                    </button>
                  </div>
                  <input
                    className="admin-text-input"
                    placeholder="Promise Description"
                    value={step.description}
                    onChange={(e) => {
                      const next = [...settings.detailsPage.promiseSteps];
                      next[idx] = { ...next[idx], description: e.target.value };
                      setSettings((prev) => ({
                        ...prev,
                        detailsPage: { ...prev.detailsPage, promiseSteps: next },
                      }));
                    }}
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Past Experience Videos */}
          <div className="dashboard-card">
            <div className="card-top-header">
              <h2 className="card-heading">Past Experience Videos Slider (Details Page #9)</h2>
            </div>

            <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.75rem' }}>
              <input
                className="admin-text-input"
                placeholder="Video Title (e.g. Kashi Temple Aarti)"
                value={newVideoTitle}
                onChange={(e) => setNewVideoTitle(e.target.value)}
              />
              <input
                ref={videoInputRef}
                type="file"
                accept="video/*"
                style={{ display: 'none' }}
                onChange={handleVideoUpload}
              />
              <button
                type="button"
                className="primary-publish-btn"
                style={{ whiteSpace: 'nowrap' }}
                onClick={() => videoInputRef.current?.click()}
                disabled={uploadingVideo}
              >
                {uploadingVideo ? 'Uploading...' : '+ Upload Video'}
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', marginTop: '0.85rem' }}>
              {settings.detailsPage.pastVideos.length === 0 ? (
                <p className="text-muted">No experience videos uploaded yet.</p>
              ) : (
                settings.detailsPage.pastVideos.map((vid, idx) => (
                  <div
                    key={vid.id || idx}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.6rem',
                      padding: '0.6rem',
                      border: '1px solid #E2E8F0',
                      borderRadius: '8px',
                    }}
                  >
                    <AdminVideoThumbnail
                      videoUrl={vid.videoUrl}
                      thumbnailUrl={vid.thumbnailUrl}
                      title={vid.title || `Video ${idx + 1}`}
                      width={104}
                      height={62}
                      onPlay={() =>
                        setPreviewVideo({
                          url: vid.videoUrl,
                          title: vid.title || `Video ${idx + 1}`,
                        })
                      }
                    />
                    <input
                      className="admin-text-input"
                      value={vid.title}
                      onChange={(e) => {
                        const next = [...settings.detailsPage.pastVideos];
                        next[idx] = { ...next[idx], title: e.target.value };
                        setSettings((prev) => ({
                          ...prev,
                          detailsPage: { ...prev.detailsPage, pastVideos: next },
                        }));
                      }}
                    />
                    <button
                      type="button"
                      className="secondary-outline-btn"
                      style={{ padding: '0.28rem 0.55rem', whiteSpace: 'nowrap' }}
                      onClick={() =>
                        setPreviewVideo({
                          url: vid.videoUrl,
                          title: vid.title || `Video ${idx + 1}`,
                        })
                      }
                      title="Play video preview"
                    >
                      ▶ Play
                    </button>
                    <button
                      type="button"
                      className="secondary-outline-btn"
                      style={{ padding: '0.28rem 0.5rem' }}
                      onClick={() =>
                        setSettings((prev) => ({
                          ...prev,
                          detailsPage: {
                            ...prev.detailsPage,
                            pastVideos: reorderArrayItem(prev.detailsPage.pastVideos, idx, idx - 1),
                          },
                        }))
                      }
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      className="secondary-outline-btn"
                      style={{ padding: '0.28rem 0.5rem' }}
                      onClick={() =>
                        setSettings((prev) => ({
                          ...prev,
                          detailsPage: {
                            ...prev.detailsPage,
                            pastVideos: reorderArrayItem(prev.detailsPage.pastVideos, idx, idx + 1),
                          },
                        }))
                      }
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      className="secondary-outline-btn"
                      style={{ padding: '0.28rem 0.5rem', color: '#DC2626' }}
                      onClick={() =>
                        setSettings((prev) => ({
                          ...prev,
                          detailsPage: {
                            ...prev.detailsPage,
                            pastVideos: prev.detailsPage.pastVideos.filter((_, i) => i !== idx),
                          },
                        }))
                      }
                    >
                      ✕
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Testimonials & FAQs */}
        <div className="grid-column" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {/* Testimonials */}
          <div className="dashboard-card">
            <div className="card-top-header">
              <h2 className="card-heading">Testimonials (Details Page #12)</h2>
              <button
                type="button"
                className="secondary-outline-btn"
                style={{ padding: '0.3rem 0.7rem', fontSize: '0.78rem' }}
                onClick={() =>
                  setSettings((prev) => ({
                    ...prev,
                    detailsPage: {
                      ...prev.detailsPage,
                      testimonials: [
                        ...prev.detailsPage.testimonials,
                        { id: `t-${Date.now()}`, name: '', location: '', rating: 5, comment: '', avatarUrl: '' },
                      ],
                    },
                  }))
                }
              >
                + Add Testimonial
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', marginTop: '0.75rem' }}>
              {settings.detailsPage.testimonials.map((t, idx) => (
                <div key={t.id || idx} style={{ padding: '0.7rem', border: '1px solid #E2E8F0', borderRadius: '8px' }}>
                  {/* Profile Picture Upload Row */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '0.55rem' }}>
                    {t.avatarUrl ? (
                      <img
                        src={getS3ImageUrl(t.avatarUrl)}
                        alt={t.name || 'Devotee avatar'}
                        style={{
                          width: '40px',
                          height: '40px',
                          borderRadius: '999px',
                          objectFit: 'cover',
                          border: '1px solid #CBD5E1',
                          flexShrink: 0,
                        }}
                      />
                    ) : (
                      <div
                        style={{
                          width: '40px',
                          height: '40px',
                          borderRadius: '999px',
                          backgroundColor: '#FFF0EC',
                          border: '1px solid #EBC9C2',
                          color: '#9E1B22',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontWeight: 700,
                          fontSize: '0.85rem',
                          flexShrink: 0,
                        }}
                      >
                        {(t.name || '?').trim().charAt(0).toUpperCase() || '?'}
                      </div>
                    )}
                    <label
                      className="secondary-outline-btn"
                      style={{ padding: '0.25rem 0.65rem', fontSize: '0.75rem', cursor: 'pointer', marginBottom: 0 }}
                    >
                      <input
                        type="file"
                        accept="image/*"
                        style={{ display: 'none' }}
                        onChange={(e) => handleTestimonialAvatarUpload(idx, e)}
                      />
                      {uploadingAvatarIdx === idx
                        ? 'Uploading...'
                        : t.avatarUrl
                        ? 'Change Photo'
                        : '+ Upload Photo'}
                    </label>
                    {t.avatarUrl ? (
                      <button
                        type="button"
                        className="secondary-outline-btn"
                        style={{ padding: '0.25rem 0.55rem', fontSize: '0.74rem', color: '#DC2626' }}
                        onClick={() => {
                          const next = [...settings.detailsPage.testimonials];
                          next[idx] = { ...next[idx], avatarUrl: '' };
                          setSettings((prev) => ({
                            ...prev,
                            detailsPage: { ...prev.detailsPage, testimonials: next },
                          }));
                        }}
                      >
                        Remove Photo
                      </button>
                    ) : null}
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 80px auto', gap: '0.45rem', marginBottom: '0.45rem' }}>
                    <input
                      className="admin-text-input"
                      placeholder="Devotee Name"
                      value={t.name}
                      onChange={(e) => {
                        const next = [...settings.detailsPage.testimonials];
                        next[idx] = { ...next[idx], name: e.target.value };
                        setSettings((prev) => ({
                          ...prev,
                          detailsPage: { ...prev.detailsPage, testimonials: next },
                        }));
                      }}
                    />
                    <input
                      className="admin-text-input"
                      placeholder="City"
                      value={t.location || ''}
                      onChange={(e) => {
                        const next = [...settings.detailsPage.testimonials];
                        next[idx] = { ...next[idx], location: e.target.value };
                        setSettings((prev) => ({
                          ...prev,
                          detailsPage: { ...prev.detailsPage, testimonials: next },
                        }));
                      }}
                    />
                    <input
                      type="number"
                      min="1"
                      max="5"
                      className="admin-text-input"
                      value={t.rating ?? 5}
                      onChange={(e) => {
                        const next = [...settings.detailsPage.testimonials];
                        next[idx] = { ...next[idx], rating: Number(e.target.value) };
                        setSettings((prev) => ({
                          ...prev,
                          detailsPage: { ...prev.detailsPage, testimonials: next },
                        }));
                      }}
                    />
                    <button
                      type="button"
                      className="secondary-outline-btn"
                      style={{ padding: '0.25rem 0.5rem', color: '#DC2626' }}
                      onClick={() =>
                        setSettings((prev) => ({
                          ...prev,
                          detailsPage: {
                            ...prev.detailsPage,
                            testimonials: prev.detailsPage.testimonials.filter((_, i) => i !== idx),
                          },
                        }))
                      }
                    >
                      ✕
                    </button>
                  </div>
                  <textarea
                    rows={2}
                    className="admin-textarea"
                    placeholder="Testimonial quote..."
                    value={t.comment}
                    onChange={(e) => {
                      const next = [...settings.detailsPage.testimonials];
                      next[idx] = { ...next[idx], comment: e.target.value };
                      setSettings((prev) => ({
                        ...prev,
                        detailsPage: { ...prev.detailsPage, testimonials: next },
                      }));
                    }}
                  />
                </div>
              ))}
            </div>
          </div>

          {/* FAQs */}
          <div className="dashboard-card">
            <div className="card-top-header">
              <h2 className="card-heading">FAQs (Details Page #13)</h2>
              <button
                type="button"
                className="secondary-outline-btn"
                style={{ padding: '0.3rem 0.7rem', fontSize: '0.78rem' }}
                onClick={() =>
                  setSettings((prev) => ({
                    ...prev,
                    detailsPage: {
                      ...prev.detailsPage,
                      faqs: [
                        ...prev.detailsPage.faqs,
                        { id: `faq-${Date.now()}`, question: '', answer: '' },
                      ],
                    },
                  }))
                }
              >
                + Add FAQ
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', marginTop: '0.75rem' }}>
              {settings.detailsPage.faqs.map((faq, idx) => (
                <div key={faq.id || idx} style={{ padding: '0.7rem', border: '1px solid #E2E8F0', borderRadius: '8px' }}>
                  <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.45rem' }}>
                    <input
                      className="admin-text-input"
                      placeholder="Question"
                      value={faq.question}
                      onChange={(e) => {
                        const next = [...settings.detailsPage.faqs];
                        next[idx] = { ...next[idx], question: e.target.value };
                        setSettings((prev) => ({
                          ...prev,
                          detailsPage: { ...prev.detailsPage, faqs: next },
                        }));
                      }}
                    />
                    <button
                      type="button"
                      className="secondary-outline-btn"
                      style={{ padding: '0.25rem 0.5rem', color: '#DC2626' }}
                      onClick={() =>
                        setSettings((prev) => ({
                          ...prev,
                          detailsPage: {
                            ...prev.detailsPage,
                            faqs: prev.detailsPage.faqs.filter((_, i) => i !== idx),
                          },
                        }))
                      }
                    >
                      ✕
                    </button>
                  </div>
                  <textarea
                    rows={2}
                    className="admin-textarea"
                    placeholder="Answer"
                    value={faq.answer}
                    onChange={(e) => {
                      const next = [...settings.detailsPage.faqs];
                      next[idx] = { ...next[idx], answer: e.target.value };
                      setSettings((prev) => ({
                        ...prev,
                        detailsPage: { ...prev.detailsPage, faqs: next },
                      }));
                    }}
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Checkout Confirmation Popup Settings */}
          <div className="dashboard-card">
            <div className="card-top-header">
              <h2 className="card-heading">Checkout Confirmation Popup</h2>
              <span className="card-tag gold">APP MODAL UI</span>
            </div>
            <p className="text-muted" style={{ fontSize: '0.78rem', marginTop: '0.2rem', marginBottom: '0.85rem' }}>
              Configure every icon, badge, section heading, date prefix, trust footer, and button label shown to devotees before booking.
            </p>

            {/* Quick Emoji & Badge Preview */}
            <div
              style={{
                background: '#FAF5EA',
                border: '1px solid #E8DCB8',
                borderRadius: '10px',
                padding: '0.75rem',
                textAlign: 'center',
                marginBottom: '0.9rem',
              }}
            >
              <div style={{ fontSize: '1.6rem', lineHeight: 1.2 }}>
                {settings.checkoutModal?.emoji || (moduleType === 'chadhava' ? '🪔' : '🔱')}
              </div>
              {settings.checkoutModal?.badgeText ? (
                <div
                  style={{
                    display: 'inline-block',
                    marginTop: '0.35rem',
                    padding: '2px 10px',
                    borderRadius: '999px',
                    backgroundColor: '#FEF3C7',
                    border: '1px solid #FDE68A',
                    color: '#92400E',
                    fontSize: '0.7rem',
                    fontWeight: 700,
                    letterSpacing: '0.04em',
                  }}
                >
                  {settings.checkoutModal.badgeText}
                </div>
              ) : null}
              <div style={{ fontWeight: 700, color: '#800000', fontSize: '0.95rem', marginTop: '0.3rem' }}>
                {settings.checkoutModal?.title || 'Review Your Chadhava'}
              </div>
            </div>

            <div className="field-group" style={{ marginBottom: '0.75rem' }}>
              <label className="field-label-text">Popup Header Emoji</label>
              <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', alignItems: 'center' }}>
                {CHECKOUT_EMOJI_PRESETS.map((em) => (
                  <button
                    key={em}
                    type="button"
                    className={
                      settings.checkoutModal?.emoji === em ? 'primary-publish-btn' : 'secondary-outline-btn'
                    }
                    style={{ padding: '0.3rem 0.55rem', fontSize: '1rem' }}
                    onClick={() =>
                      setSettings((prev) => ({
                        ...prev,
                        checkoutModal: { ...(prev.checkoutModal || {}), emoji: em },
                      }))
                    }
                  >
                    {em}
                  </button>
                ))}
                <input
                  className="admin-text-input"
                  style={{ width: '90px' }}
                  placeholder="Custom..."
                  value={settings.checkoutModal?.emoji || ''}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      checkoutModal: { ...(prev.checkoutModal || {}), emoji: e.target.value },
                    }))
                  }
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.65rem', marginBottom: '0.65rem' }}>
              <div className="field-group">
                <label className="field-label-text">Popup Title</label>
                <input
                  className="admin-text-input"
                  value={settings.checkoutModal?.title || ''}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      checkoutModal: { ...(prev.checkoutModal || {}), title: e.target.value },
                    }))
                  }
                />
              </div>
              <div className="field-group">
                <label className="field-label-text">Badge Pill Text (blank = hide)</label>
                <input
                  className="admin-text-input"
                  placeholder="Optional top badge..."
                  value={settings.checkoutModal?.badgeText ?? ''}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      checkoutModal: { ...(prev.checkoutModal || {}), badgeText: e.target.value },
                    }))
                  }
                />
              </div>
              <div className="field-group">
                <label className="field-label-text">Badge Pill Icon</label>
                <select
                  className="admin-text-input"
                  value={settings.checkoutModal?.badgeIcon || 'flower'}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      checkoutModal: { ...(prev.checkoutModal || {}), badgeIcon: e.target.value },
                    }))
                  }
                >
                  <option value="flower">Lotus / Flower (flower)</option>
                  <option value="sparkles">Sparkles (sparkles)</option>
                  <option value="gift-outline">Prasad / Gift (gift-outline)</option>
                  <option value="heart-outline">Devotion (heart-outline)</option>
                  <option value="shield-checkmark-outline">Verified (shield-checkmark-outline)</option>
                </select>
              </div>
              <div className="field-group">
                <label className="field-label-text">Offerings Section Icon</label>
                <select
                  className="admin-text-input"
                  value={settings.checkoutModal?.offeringsIcon || 'flower-outline'}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      checkoutModal: { ...(prev.checkoutModal || {}), offeringsIcon: e.target.value },
                    }))
                  }
                >
                  {ICON_OPTIONS.map((ic) => (
                    <option key={ic} value={ic}>
                      {ic}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field-group">
                <label className="field-label-text">Offerings Section Heading</label>
                <input
                  className="admin-text-input"
                  value={settings.checkoutModal?.offeringsSectionLabel || ''}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      checkoutModal: { ...(prev.checkoutModal || {}), offeringsSectionLabel: e.target.value },
                    }))
                  }
                />
              </div>
              <div className="field-group">
                <label className="field-label-text">Devotees Section Heading</label>
                <input
                  className="admin-text-input"
                  value={settings.checkoutModal?.devoteesSectionLabel || ''}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      checkoutModal: { ...(prev.checkoutModal || {}), devoteesSectionLabel: e.target.value },
                    }))
                  }
                />
              </div>
              <div className="field-group">
                <label className="field-label-text">Contact Section Heading</label>
                <input
                  className="admin-text-input"
                  value={settings.checkoutModal?.contactSectionLabel || ''}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      checkoutModal: { ...(prev.checkoutModal || {}), contactSectionLabel: e.target.value },
                    }))
                  }
                />
              </div>
              <div className="field-group">
                <label className="field-label-text">Date Label Prefix</label>
                <input
                  className="admin-text-input"
                  placeholder="Offering Date / Ritual Date"
                  value={settings.checkoutModal?.dateLabel || ''}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      checkoutModal: { ...(prev.checkoutModal || {}), dateLabel: e.target.value },
                    }))
                  }
                />
              </div>
              <div className="field-group">
                <label className="field-label-text">Total Amount Label</label>
                <input
                  className="admin-text-input"
                  value={settings.checkoutModal?.totalLabel || ''}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      checkoutModal: { ...(prev.checkoutModal || {}), totalLabel: e.target.value },
                    }))
                  }
                />
              </div>
              <div className="field-group">
                <label className="field-label-text">Trust Guarantee Text (blank = hide)</label>
                <input
                  className="admin-text-input"
                  value={settings.checkoutModal?.trustText ?? ''}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      checkoutModal: { ...(prev.checkoutModal || {}), trustText: e.target.value },
                    }))
                  }
                />
              </div>
              <div className="field-group">
                <label className="field-label-text">Review Button Label</label>
                <input
                  className="admin-text-input"
                  value={settings.checkoutModal?.reviewButtonLabel || ''}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      checkoutModal: { ...(prev.checkoutModal || {}), reviewButtonLabel: e.target.value },
                    }))
                  }
                />
              </div>
              <div className="field-group">
                <label className="field-label-text">Confirm Button Label</label>
                <input
                  className="admin-text-input"
                  value={settings.checkoutModal?.confirmButtonLabel || ''}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      checkoutModal: { ...(prev.checkoutModal || {}), confirmButtonLabel: e.target.value },
                    }))
                  }
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      <AdminVideoPreviewModal
        video={previewVideo}
        onClose={() => setPreviewVideo(null)}
      />
    </div>
  );
};

export default ModuleSettingsView;

