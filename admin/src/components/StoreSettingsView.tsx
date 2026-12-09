import React, { useEffect, useState } from 'react';
import { getStoreSettingsApi, updateStoreSettingsApi } from '../api/client';
import { uploadAdminMedia } from './pujaModule/mediaHelper';
import { FormViewSkeleton } from './common/Skeleton';
import { useUnsavedChangesReporter } from './common/UnsavedChangesContext';

export const StoreSettingsView: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [settings, setSettings] = useState<any>({
    trustCards: [],
    paymentPartnerLogos: [],
    shippingPartnerLogos: [],
    defaultShippingInfo: '',
    defaultReturnWarranty: '',
    defaultPanIndiaServiceable: true,
    defaultEtaText: '3-5 business days',
    pincodeRules: [],
  });

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        setLoading(true);
        setLoadError(null);
        setHasLoaded(false);
        const res = await getStoreSettingsApi();
        if (active && res?.data) {
          setSettings(res.data);
          setHasLoaded(true);
        } else if (active) {
          setLoadError('Store settings payload was empty.');
        }
      } catch (err: any) {
        if (active) {
          const msg = err?.message || 'Failed to load store settings';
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
  }, [reloadNonce]);

  const handleSave = async () => {
    if (!hasLoaded) {
      showToast('Store settings have not finished loading from the server.');
      return;
    }
    try {
      setSaving(true);
      await updateStoreSettingsApi(settings);
      markSaved(settings);
      showToast('Store settings saved successfully');
    } catch (err: any) {
      showToast(err?.message || 'Failed to save store settings');
    } finally {
      setSaving(false);
    }
  };

  const { markSaved } = useUnsavedChangesReporter({
    id: 'store-settings',
    ready: !loading && hasLoaded,
    snapshot: settings,
    resetKey: reloadNonce,
    saveLabel: 'Save Store Settings',
    isSaving: saving,
    onSave: handleSave,
    onDiscard: (baseline) => setSettings(baseline),
  });

  const handleLogoUpload = async (
    field: 'paymentPartnerLogos' | 'shippingPartnerLogos',
    idx: number,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const uploaded = await uploadAdminMedia(file, 'store-partners');
      setSettings((prev: any) => {
        const next = [...(prev[field] || [])];
        next[idx] = { ...next[idx], logoUrl: uploaded.url };
        return { ...prev, [field]: next };
      });
      showToast('Logo uploaded');
    } catch (err: any) {
      showToast(err?.message || 'Logo upload failed');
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
          <h2 className="card-heading" style={{ marginBottom: '0.5rem' }}>Unable to Load Store Settings</h2>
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
          <h1 className="view-main-title">Store Settings & PIN Code Rules</h1>
          <p className="view-main-subtitle">
            Manage Authenticity/Trust cards, Payment & Shipping partner logos, default policies, and PIN-code delivery ETAs.
          </p>
        </div>
        <div className="title-actions">
          <button type="button" className="primary-publish-btn" onClick={handleSave} disabled={saving}>
            {saving ? 'Saving...' : 'Save Store Settings'}
          </button>
        </div>
      </div>

      <div className="puja-two-column-grid">
        {/* Left: Trust Cards & Policies */}
        <div className="grid-column" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div className="dashboard-card">
            <div className="card-top-header">
              <h2 className="card-heading">Authenticity / Trust Cards (PDP #9)</h2>
              <button
                type="button"
                className="secondary-outline-btn"
                style={{ padding: '0.3rem 0.7rem', fontSize: '0.78rem' }}
                onClick={() =>
                  setSettings((prev: any) => ({
                    ...prev,
                    trustCards: [
                      ...(prev.trustCards || []),
                      { id: `tc-${Date.now()}`, icon: 'shield-checkmark-outline', title: '', subtitle: '' },
                    ],
                  }))
                }
              >
                + Add Card
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', marginTop: '0.75rem' }}>
              {(settings.trustCards || []).map((tc: any, idx: number) => (
                <div key={tc.id || idx} style={{ display: 'grid', gridTemplateColumns: '140px 1fr 1.2fr auto', gap: '0.45rem', alignItems: 'center' }}>
                  <select
                    className="admin-select-input"
                    value={tc.icon || 'shield-checkmark-outline'}
                    onChange={(e) => {
                      const next = [...settings.trustCards];
                      next[idx] = { ...next[idx], icon: e.target.value };
                      setSettings((prev: any) => ({ ...prev, trustCards: next }));
                    }}
                  >
                    <option value="shield-checkmark-outline">Shield</option>
                    <option value="sparkles-outline">Sparkles</option>
                    <option value="ribbon-outline">Ribbon</option>
                    <option value="cube-outline">Box / Safe</option>
                    <option value="star-outline">Star</option>
                    <option value="checkmark-circle-outline">Checkmark</option>
                    <option value="heart-outline">Heart</option>
                    <option value="lock-closed-outline">Lock</option>
                    <option value="gift-outline">Gift</option>
                  </select>
                  <input
                    className="admin-text-input"
                    placeholder="Title (e.g. 100% Authentic)"
                    value={tc.title}
                    onChange={(e) => {
                      const next = [...settings.trustCards];
                      next[idx] = { ...next[idx], title: e.target.value };
                      setSettings((prev: any) => ({ ...prev, trustCards: next }));
                    }}
                  />
                  <input
                    className="admin-text-input"
                    placeholder="Subtitle"
                    value={tc.subtitle || ''}
                    onChange={(e) => {
                      const next = [...settings.trustCards];
                      next[idx] = { ...next[idx], subtitle: e.target.value };
                      setSettings((prev: any) => ({ ...prev, trustCards: next }));
                    }}
                  />
                  <button
                    type="button"
                    className="secondary-outline-btn"
                    style={{ padding: '0.3rem 0.55rem', color: '#DC2626' }}
                    onClick={() =>
                      setSettings((prev: any) => ({
                        ...prev,
                        trustCards: prev.trustCards.filter((_: any, i: number) => i !== idx),
                      }))
                    }
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="dashboard-card">
            <div className="card-top-header">
              <h2 className="card-heading">Default Shipping & Return Policies</h2>
            </div>
            <div className="form-field-group" style={{ marginTop: '0.75rem' }}>
              <label className="form-field-label">Default Shipping Info</label>
              <textarea
                rows={3}
                className="admin-textarea"
                value={settings.defaultShippingInfo || ''}
                onChange={(e) => setSettings((prev: any) => ({ ...prev, defaultShippingInfo: e.target.value }))}
              />
            </div>
            <div className="form-field-group" style={{ marginTop: '0.75rem' }}>
              <label className="form-field-label">Default Return / Warranty Policy</label>
              <textarea
                rows={3}
                className="admin-textarea"
                value={settings.defaultReturnWarranty || ''}
                onChange={(e) => setSettings((prev: any) => ({ ...prev, defaultReturnWarranty: e.target.value }))}
              />
            </div>
          </div>

          {/* Partner Logos */}
          <div className="dashboard-card">
            <div className="card-top-header">
              <h2 className="card-heading">Payment & Shipping Partner Logos (PDP #18 & #19)</h2>
            </div>

            {(['paymentPartnerLogos', 'shippingPartnerLogos'] as const).map((field) => (
              <div key={field} style={{ marginTop: '0.85rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                  <span className="form-field-label" style={{ margin: 0 }}>
                    {field === 'paymentPartnerLogos' ? 'Payment Partners' : 'Shipping Partners'}
                  </span>
                  <button
                    type="button"
                    className="secondary-outline-btn"
                    style={{ padding: '0.25rem 0.65rem', fontSize: '0.75rem' }}
                    onClick={() =>
                      setSettings((prev: any) => ({
                        ...prev,
                        [field]: [...(prev[field] || []), { id: `${field}-${Date.now()}`, name: '', logoUrl: '' }],
                      }))
                    }
                  >
                    + Add Partner
                  </button>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                  {(settings[field] || []).map((partner: any, idx: number) => (
                    <div key={partner.id || idx} style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr auto auto', gap: '0.4rem', alignItems: 'center' }}>
                      <input
                        className="admin-text-input"
                        placeholder="Partner Name"
                        value={partner.name}
                        onChange={(e) => {
                          const next = [...settings[field]];
                          next[idx] = { ...next[idx], name: e.target.value };
                          setSettings((prev: any) => ({ ...prev, [field]: next }));
                        }}
                      />
                      <input
                        className="admin-text-input"
                        placeholder="Logo URL (optional)"
                        value={partner.logoUrl || ''}
                        onChange={(e) => {
                          const next = [...settings[field]];
                          next[idx] = { ...next[idx], logoUrl: e.target.value };
                          setSettings((prev: any) => ({ ...prev, [field]: next }));
                        }}
                      />
                      <label className="secondary-outline-btn" style={{ padding: '0.3rem 0.55rem', fontSize: '0.74rem', cursor: 'pointer' }}>
                        Upload
                        <input
                          type="file"
                          accept="image/*"
                          style={{ display: 'none' }}
                          onChange={(e) => handleLogoUpload(field, idx, e)}
                        />
                      </label>
                      <button
                        type="button"
                        className="secondary-outline-btn"
                        style={{ padding: '0.3rem 0.5rem', color: '#DC2626' }}
                        onClick={() =>
                          setSettings((prev: any) => ({
                            ...prev,
                            [field]: prev[field].filter((_: any, i: number) => i !== idx),
                          }))
                        }
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Pin Code Rules */}
        <div className="grid-column">
          <div className="dashboard-card">
            <div className="card-top-header">
              <h2 className="card-heading">PIN Code Delivery Availability & ETA Rules</h2>
              <button
                type="button"
                className="secondary-outline-btn"
                style={{ padding: '0.3rem 0.7rem', fontSize: '0.78rem' }}
                onClick={() =>
                  setSettings((prev: any) => ({
                    ...prev,
                    pincodeRules: [
                      ...(prev.pincodeRules || []),
                      {
                        id: `pin-${Date.now()}`,
                        label: 'New Zone',
                        pinPrefix: '',
                        exactPins: [],
                        serviceable: true,
                        etaDays: 3,
                        etaText: '2-3 business days',
                      },
                    ],
                  }))
                }
              >
                + Add PIN Rule
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginTop: '0.75rem', padding: '0.75rem', backgroundColor: '#F8FAFC', borderRadius: '8px' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.84rem', fontWeight: 600 }}>
                <input
                  type="checkbox"
                  checked={settings.defaultPanIndiaServiceable !== false}
                  onChange={(e) => setSettings((prev: any) => ({ ...prev, defaultPanIndiaServiceable: e.target.checked }))}
                />
                Pan-India Fallback Serviceable
              </label>
              <div className="form-field-group">
                <label className="form-field-label">Default Fallback ETA</label>
                <input
                  className="admin-text-input"
                  value={settings.defaultEtaText || ''}
                  onChange={(e) => setSettings((prev: any) => ({ ...prev, defaultEtaText: e.target.value }))}
                  placeholder="3-5 business days"
                />
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '1rem' }}>
              {(settings.pincodeRules || []).map((rule: any, idx: number) => (
                <div key={rule.id || idx} style={{ padding: '0.75rem', border: '1px solid #E2E8F0', borderRadius: '10px' }}>
                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginBottom: '0.5rem' }}>
                    <input
                      className="admin-text-input"
                      placeholder="Zone Label"
                      value={rule.label}
                      onChange={(e) => {
                        const next = [...settings.pincodeRules];
                        next[idx] = { ...next[idx], label: e.target.value };
                        setSettings((prev: any) => ({ ...prev, pincodeRules: next }));
                      }}
                    />
                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.78rem', whiteSpace: 'nowrap' }}>
                      <input
                        type="checkbox"
                        checked={rule.serviceable !== false}
                        onChange={(e) => {
                          const next = [...settings.pincodeRules];
                          next[idx] = { ...next[idx], serviceable: e.target.checked };
                          setSettings((prev: any) => ({ ...prev, pincodeRules: next }));
                        }}
                      />
                      Serviceable
                    </label>
                    <button
                      type="button"
                      className="secondary-outline-btn"
                      style={{ padding: '0.25rem 0.5rem', color: '#DC2626' }}
                      onClick={() =>
                        setSettings((prev: any) => ({
                          ...prev,
                          pincodeRules: prev.pincodeRules.filter((_: any, i: number) => i !== idx),
                        }))
                      }
                    >
                      ✕
                    </button>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                    <input
                      className="admin-text-input"
                      placeholder="PIN Prefixes (e.g. 110,400)"
                      value={rule.pinPrefix || ''}
                      onChange={(e) => {
                        const next = [...settings.pincodeRules];
                        next[idx] = { ...next[idx], pinPrefix: e.target.value };
                        setSettings((prev: any) => ({ ...prev, pincodeRules: next }));
                      }}
                    />
                    <input
                      className="admin-text-input"
                      placeholder="ETA Text (e.g. 2-3 business days)"
                      value={rule.etaText || ''}
                      onChange={(e) => {
                        const next = [...settings.pincodeRules];
                        next[idx] = { ...next[idx], etaText: e.target.value };
                        setSettings((prev: any) => ({ ...prev, pincodeRules: next }));
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StoreSettingsView;

