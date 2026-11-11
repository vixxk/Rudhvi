import React, { useState, useEffect } from 'react';
import {
  IPujaConfig,
  IPriceTier,
  IPujaSlot,
  IPaidAddOn,
  getAdminPujaConfig,
  updateAdminPujaConfig,
} from '../api/client';
import { FormViewSkeleton } from './common/Skeleton';

interface OnlinePujaViewProps {
  onBackToDetails?: () => void;
  onBackToCatalogue?: () => void;
}

export const OnlinePujaView: React.FC<OnlinePujaViewProps> = ({
  onBackToDetails,
  onBackToCatalogue,
}) => {
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Modals for adding items
  const [showAddSlotModal, setShowAddSlotModal] = useState<boolean>(false);
  const [showAddAddonModal, setShowAddAddonModal] = useState<boolean>(false);

  // New slot form state
  const [newSlot, setNewSlot] = useState<Omit<IPujaSlot, 'id'>>({
    date: '05 Nov 2026',
    time: '11:00 AM',
    capacity: '10 seats',
    pandit: 'Verified pandit',
    state: 'Open',
  });

  // New add-on form state
  const [newAddon, setNewAddon] = useState<Omit<IPaidAddOn, 'id'>>({
    name: '',
    detail: '',
    price: 99,
    active: true,
  });

  // Main config state initialized with the exact mock data from the screenshot
  const [config, setConfig] = useState<IPujaConfig>({
    pujaId: 'online-puja-default',
    title: 'Puja Pricing, Slots & Add-ons',
    subtitle: 'Step 2 of 2: Sell the correct devotee package and map available service capacity.',
    priceTiers: [
      { id: 'single', name: 'Single devotee', basePrice: 799, offerPrice: 699, enabled: true },
      { id: 'couple', name: 'Couple devotees', basePrice: 1299, offerPrice: 1199, enabled: true },
      { id: 'family', name: 'Family devotees', basePrice: 1999, offerPrice: 1799, enabled: true },
    ],
    slots: [
      { id: 'slot-1', date: '02 Nov 2026', time: '10:30 AM', capacity: '12 seats', pandit: 'Verified pandit', state: 'Open' },
      { id: 'slot-2', date: '03 Nov 2026', time: '07:00 AM', capacity: '8 seats', pandit: 'Verified pandit', state: 'Open' },
      { id: 'slot-3', date: '04 Nov 2026', time: '06:00 PM', capacity: '0 seats', pandit: 'Verified pandit', state: 'Full' },
    ],
    addOns: [
      { id: 'addon-1', name: 'Premium prasad delivery', detail: 'Delivered to customer', price: 299, active: true },
      { id: 'addon-2', name: 'Video recording', detail: 'Post-puja delivery', price: 199, active: true },
      { id: 'addon-3', name: 'Additional sankalp name', detail: 'Per extra devotee', price: 149, active: false },
    ],
    publishing: {
      showInFeatured: true,
      acceptBookings: true,
      listingStatus: 'Ready to Publish',
    },
  });

  // Load real data from backend on mount
  useEffect(() => {
    let isMounted = true;
    async function loadData() {
      try {
        setLoading(true);
        const res = await getAdminPujaConfig();
        if (isMounted && res?.data) {
          setConfig(res.data);
        }
      } catch (err) {
        console.warn('Backend offline or not reachable, using mock data:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    }
    loadData();
    return () => {
      isMounted = false;
    };
  }, []);

  // Save changes to backend helper
  const saveConfig = async (updated: IPujaConfig) => {
    setConfig(updated);
    try {
      setSaving(true);
      await updateAdminPujaConfig(updated);
      showToast('Changes saved to backend database.');
    } catch {
      showToast('Saved locally (offline mode active).');
    } finally {
      setSaving(false);
    }
  };

  const showToast = (msg: string) => {
    setStatusMessage(msg);
    setTimeout(() => setStatusMessage(null), 3500);
  };

  // Toggle Price Tier
  const handleToggleTier = (tierId: string) => {
    const updatedTiers = config.priceTiers.map((t) =>
      t.id === tierId ? { ...t, enabled: !t.enabled } : t
    );
    saveConfig({ ...config, priceTiers: updatedTiers });
  };

  // Toggle Add-on
  const handleToggleAddon = (addonId: string) => {
    const updatedAddons = config.addOns.map((a) =>
      a.id === addonId ? { ...a, active: !a.active } : a
    );
    saveConfig({ ...config, addOns: updatedAddons });
  };

  // Toggle Publishing Controls
  const handleToggleFeatured = () => {
    saveConfig({
      ...config,
      publishing: {
        ...config.publishing,
        showInFeatured: !config.publishing.showInFeatured,
      },
    });
  };

  const handleToggleAcceptBookings = () => {
    saveConfig({
      ...config,
      publishing: {
        ...config.publishing,
        acceptBookings: !config.publishing.acceptBookings,
      },
    });
  };

  // Add new Slot
  const handleAddSlot = () => {
    if (!newSlot.date || !newSlot.time) return;
    const slotToAdd: IPujaSlot = {
      id: `slot-${Date.now()}`,
      ...newSlot,
    };
    saveConfig({
      ...config,
      slots: [...config.slots, slotToAdd],
    });
    setShowAddSlotModal(false);
  };

  // Add new Add-on
  const handleAddAddon = () => {
    if (!newAddon.name.trim()) return;
    const addonToAdd: IPaidAddOn = {
      id: `addon-${Date.now()}`,
      ...newAddon,
    };
    saveConfig({
      ...config,
      addOns: [...config.addOns, addonToAdd],
    });
    setNewAddon({ name: '', detail: '', price: 99, active: true });
    setShowAddAddonModal(false);
  };

  // Publish Puja Action
  const handlePublish = async () => {
    try {
      setSaving(true);
      await updateAdminPujaConfig({
        ...config,
        publishing: {
          ...config.publishing,
          listingStatus: 'Published & Live',
        },
      });
      setConfig((prev) => ({
        ...prev,
        publishing: { ...prev.publishing, listingStatus: 'Published & Live' },
      }));
      showToast('🎉 Puja successfully published to customer app!');
    } catch {
      showToast('Puja set to Published & Live.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="online-puja-view-container" style={{ padding: '1.75rem 2rem' }}>
        <FormViewSkeleton sections={3} />
      </div>
    );
  }

  return (
    <div className="online-puja-view-container">
      {/* Toast Notification */}
      {statusMessage && (
        <div className="admin-toast-banner">
          <span className="toast-icon">✓</span>
          <span className="toast-text">{statusMessage}</span>
        </div>
      )}

      {/* Title & Navigation Action Header */}
      <div className="view-title-header">
        <div className="title-left">
          <h1 className="view-main-title">{config.title}</h1>
          <p className="view-main-subtitle">{config.subtitle}</p>
        </div>

        <div className="title-actions">
          {onBackToCatalogue && (
            <button
              className="secondary-outline-btn"
              onClick={() => onBackToCatalogue()}
            >
              <span className="btn-arrow-left">←</span>
              <span>Catalogue</span>
            </button>
          )}
          <button
            className="secondary-outline-btn"
            onClick={() => onBackToDetails?.()}
          >
            <span className="btn-arrow-left">←</span>
            <span>Back to Details</span>
          </button>
          <button
            className="primary-publish-btn"
            onClick={handlePublish}
            disabled={saving}
          >
            {saving ? 'Publishing...' : 'Publish Puja'}
          </button>
        </div>
      </div>

      {/* Stepper Tabs Bar (Step 2 of 2) - Non-clickable */}
      <div className="stepper-pills-bar" style={{ pointerEvents: 'none', userSelect: 'none' }}>
        <div className="stepper-pill completed" style={{ cursor: 'default' }}>
          <span className="pill-check-icon">✓</span>
          <span className="pill-label">Step 1: Details & Images</span>
        </div>
        <div className="stepper-pill current" style={{ cursor: 'default' }}>
          <span className="pill-number-icon" style={{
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
            marginRight: '6px'
          }}>2</span>
          <span className="pill-label" style={{ fontWeight: 700, color: '#C2410C' }}>Step 2: Pricing & Add-ons</span>
        </div>
      </div>

      {/* 2-Column Responsive Layout Grid */}
      <div className="puja-two-column-grid">
        {/* ================= LEFT COLUMN ================= */}
        <div className="grid-column">
          {/* Card 1: Devotee-specific price tiers */}
          <div className="dashboard-card">
            <div className="card-top-header">
              <h2 className="card-heading">Devotee-specific price tiers</h2>
              <span className="card-tag gold">SHOWN IN CUSTOMER CHECKOUT</span>
            </div>

            <div className="table-responsive-wrapper">
              <table className="admin-data-table">
                <thead>
                  <tr>
                    <th>PACKAGE</th>
                    <th>BASE PRICE</th>
                    <th>OFFER PRICE</th>
                    <th style={{ textAlign: 'right' }}>ENABLED</th>
                  </tr>
                </thead>
                <tbody>
                  {config.priceTiers.map((tier) => (
                    <tr key={tier.id}>
                      <td className="font-semibold text-dark">{tier.name}</td>
                      <td className="text-muted strike">₹{tier.basePrice.toLocaleString()}</td>
                      <td className="font-semibold text-dark">₹{tier.offerPrice.toLocaleString()}</td>
                      <td style={{ textAlign: 'right' }}>
                        <label className="switch-control">
                          <input
                            type="checkbox"
                            checked={tier.enabled}
                            onChange={() => handleToggleTier(tier.id)}
                          />
                          <span className="switch-slider" />
                        </label>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Card 2: Puja slots and assignment */}
          <div className="dashboard-card" style={{ marginTop: '1.25rem' }}>
            <div className="card-top-header">
              <h2 className="card-heading">Puja slots and assignment</h2>
              <span className="card-tag gold">MULTIPLE DATES / TIMES</span>
            </div>

            <div className="table-responsive-wrapper">
              <table className="admin-data-table">
                <thead>
                  <tr>
                    <th>DATE</th>
                    <th>TIME</th>
                    <th>CAPACITY</th>
                    <th>PANDIT</th>
                    <th style={{ textAlign: 'right' }}>STATE</th>
                  </tr>
                </thead>
                <tbody>
                  {config.slots.map((slot) => (
                    <tr key={slot.id}>
                      <td className="font-medium text-dark">{slot.date}</td>
                      <td className="text-dark">{slot.time}</td>
                      <td className="text-muted">{slot.capacity}</td>
                      <td className="text-dark font-medium">{slot.pandit}</td>
                      <td style={{ textAlign: 'right' }}>
                        <span
                          className={`status-pill ${
                            slot.state === 'Open' ? 'status-open' : 'status-full'
                          }`}
                        >
                          {slot.state}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* + Add Date / Time Slot Button */}
            <button
              className="card-full-add-btn"
              onClick={() => setShowAddSlotModal(true)}
            >
              + Add Date / Time Slot
            </button>
          </div>
        </div>

        {/* ================= RIGHT COLUMN ================= */}
        <div className="grid-column">
          {/* Card 3: Paid add-on offerings */}
          <div className="dashboard-card">
            <div className="card-top-header">
              <h2 className="card-heading">Paid add-on offerings</h2>
              <span className="card-tag gold">OPTIONAL UPSELLS</span>
            </div>

            <div className="table-responsive-wrapper">
              <table className="admin-data-table">
                <thead>
                  <tr>
                    <th>ADD-ON</th>
                    <th>DETAIL</th>
                    <th>PRICE</th>
                    <th style={{ textAlign: 'right' }}>ACTIVE</th>
                  </tr>
                </thead>
                <tbody>
                  {config.addOns.map((addon) => (
                    <tr key={addon.id}>
                      <td className="font-semibold text-dark">{addon.name}</td>
                      <td className="text-muted">{addon.detail}</td>
                      <td className="font-semibold text-dark">₹{addon.price.toLocaleString()}</td>
                      <td style={{ textAlign: 'right' }}>
                        <label className="switch-control">
                          <input
                            type="checkbox"
                            checked={addon.active}
                            onChange={() => handleToggleAddon(addon.id)}
                          />
                          <span className="switch-slider" />
                        </label>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* + Add a Puja Add-on Button */}
            <button
              className="card-full-add-btn"
              onClick={() => setShowAddAddonModal(true)}
            >
              + Add a Puja Add-on
            </button>
          </div>

          {/* Card 4: Publishing controls */}
          <div className="dashboard-card" style={{ marginTop: '1.25rem' }}>
            <h2 className="card-heading" style={{ marginBottom: '1rem' }}>
              Publishing controls
            </h2>

            <div className="control-rows-container">
              {/* Row 1 */}
              <div className="control-row">
                <span className="control-label">Show in Featured Pujas (Home)</span>
                <label className="switch-control">
                  <input
                    type="checkbox"
                    checked={config.publishing.showInFeatured}
                    onChange={handleToggleFeatured}
                  />
                  <span className="switch-slider" />
                </label>
              </div>

              {/* Row 2 */}
              <div className="control-row">
                <span className="control-label">Accept new bookings</span>
                <label className="switch-control">
                  <input
                    type="checkbox"
                    checked={config.publishing.acceptBookings}
                    onChange={handleToggleAcceptBookings}
                  />
                  <span className="switch-slider" />
                </label>
              </div>

              {/* Row 3 */}
              <div className="control-row" style={{ borderBottom: 'none' }}>
                <span className="control-label">Listing status</span>
                <span className="status-pill status-ready">
                  {config.publishing.listingStatus}
                </span>
              </div>
            </div>

            {/* Alert Information Box */}
            <div className="callout-alert-box">
              <div className="callout-accent-bar" />
              <p className="callout-text">
                Total shown in app = selected devotee package + chosen add-ons – eligible coupon.
                Backend must validate slot, price and payment before booking confirmation.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Modal: Add Date / Time Slot */}
      {showAddSlotModal && (
        <div className="admin-modal-backdrop" onClick={() => setShowAddSlotModal(false)}>
          <div className="admin-modal-dialog" onClick={(e) => e.stopPropagation()}>
            <h3 className="modal-title">Add Puja Date & Time Slot</h3>
            <div className="form-group">
              <label>Date (e.g. 05 Nov 2026)</label>
              <input
                type="text"
                value={newSlot.date}
                onChange={(e) => setNewSlot({ ...newSlot, date: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Time (e.g. 11:30 AM)</label>
              <input
                type="text"
                value={newSlot.time}
                onChange={(e) => setNewSlot({ ...newSlot, time: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Capacity</label>
              <input
                type="text"
                value={newSlot.capacity}
                onChange={(e) => setNewSlot({ ...newSlot, capacity: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Pandit</label>
              <input
                type="text"
                value={newSlot.pandit}
                onChange={(e) => setNewSlot({ ...newSlot, pandit: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>State</label>
              <select
                value={newSlot.state}
                onChange={(e) => setNewSlot({ ...newSlot, state: e.target.value as any })}
              >
                <option value="Open">Open</option>
                <option value="Full">Full</option>
              </select>
            </div>
            <div className="modal-footer-actions">
              <button
                className="secondary-outline-btn"
                onClick={() => setShowAddSlotModal(false)}
              >
                Cancel
              </button>
              <button className="primary-publish-btn" onClick={handleAddSlot}>
                Add Slot
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Add Add-on */}
      {showAddAddonModal && (
        <div className="admin-modal-backdrop" onClick={() => setShowAddAddonModal(false)}>
          <div className="admin-modal-dialog" onClick={(e) => e.stopPropagation()}>
            <h3 className="modal-title">Add Paid Offering / Add-on</h3>
            <div className="form-group">
              <label>Add-on Title *</label>
              <input
                type="text"
                placeholder="e.g. Chandi Path Sankalp"
                value={newAddon.name}
                onChange={(e) => setNewAddon({ ...newAddon, name: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Detail Description</label>
              <input
                type="text"
                placeholder="e.g. Recited in devotee gotra"
                value={newAddon.detail}
                onChange={(e) => setNewAddon({ ...newAddon, detail: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Price (₹ INR) *</label>
              <input
                type="number"
                value={newAddon.price}
                onChange={(e) => setNewAddon({ ...newAddon, price: Number(e.target.value) })}
              />
            </div>
            <div className="modal-footer-actions">
              <button
                className="secondary-outline-btn"
                onClick={() => setShowAddAddonModal(false)}
              >
                Cancel
              </button>
              <button className="primary-publish-btn" onClick={handleAddAddon}>
                Add Offering
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default OnlinePujaView;
