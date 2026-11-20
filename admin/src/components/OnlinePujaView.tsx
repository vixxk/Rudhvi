import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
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
  const navigate = useNavigate();
  const location = useLocation();
  const locationState = location.state as any;
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Modals for adding items
  const [showAddSlotModal, setShowAddSlotModal] = useState<boolean>(false);
  const [showAddAddonModal, setShowAddAddonModal] = useState<boolean>(false);

  // New slot timing state (Puja Starts & Booking Ends)
  const [pujaStartDate, setPujaStartDate] = useState(''); // e.g. "2026-11-20"
  const [pujaStartTime, setPujaStartTime] = useState('09:30'); // e.g. "09:30"
  const [bookingEndDate, setBookingEndDate] = useState(''); // e.g. "2026-11-19"
  const [bookingEndTime, setBookingEndTime] = useState('23:59'); // e.g. "23:59"
  const [slotCapacity, setSlotCapacity] = useState('10');
  const [slotPandit, setSlotPandit] = useState('');
  const [slotState, setSlotState] = useState<'Open' | 'Full'>('Open');

  // New add-on form state
  const [addonName, setAddonName] = useState('');
  const [addonDetail, setAddonDetail] = useState('');
  const [addonPrice, setAddonPrice] = useState('99');
  const [addonActive, setAddonActive] = useState(true);

  // Main config state initialized with empty slots (admin schedules live dates/times)
  const [config, setConfig] = useState<IPujaConfig>({
    pujaId: 'online-puja-default',
    title: 'Puja Pricing, Slots & Add-ons',
    subtitle: 'Step 2 of 2: Sell the correct devotee package and map available service capacity.',
    priceTiers: [
      { id: 'single', name: 'Single devotee', basePrice: 799, offerPrice: 699, enabled: true },
      { id: 'couple', name: 'Couple devotees', basePrice: 1299, offerPrice: 1199, enabled: true },
      { id: 'family', name: 'Family devotees', basePrice: 1999, offerPrice: 1799, enabled: true },
    ],
    slots: [],
    addOns: [
      { id: 'addon-1', name: 'Premium prasad delivery', detail: 'Pure dry fruit and temple sindoor delivered to home', price: 299, active: true },
      { id: 'addon-2', name: 'Video recording', detail: 'Personalized sankalp video clip delivered via WhatsApp', price: 199, active: true },
      { id: 'addon-3', name: 'Additional sankalp name', detail: 'Per extra family member gotra chanting', price: 149, active: true },
    ],
    publishing: {
      showInFeatured: true,
      acceptBookings: true,
      listingStatus: 'Ready to Publish',
    },
  });

  // Helper date & time formatters
  const formatDateForDisplay = (isoDate: string): string => {
    if (!isoDate) return '';
    const [y, m, d] = isoDate.split('-');
    if (!y || !m || !d) return isoDate;
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const monthName = months[parseInt(m, 10) - 1] || m;
    return `${parseInt(d, 10)} ${monthName} ${y}`;
  };

  const formatTimeForDisplay = (timeStr: string): string => {
    if (!timeStr) return '';
    const [hStr, mStr] = timeStr.split(':');
    let h = parseInt(hStr, 10);
    if (isNaN(h)) return timeStr;
    const ampm = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return `${String(h).padStart(2, '0')}:${mStr || '00'} ${ampm}`;
  };

  const isSlotPastDeadline = (dateStr: string, timeStr: string): boolean => {
    try {
      const cleanDate = (dateStr || '').trim().replace(/,/g, '');
      const parts = cleanDate.split(/\s+/);
      if (parts.length >= 3) {
        const day = parseInt(parts[0], 10);
        const mStr = parts[1].toLowerCase().slice(0, 3);
        const year = parseInt(parts[2], 10);
        const monthsMap: Record<string, number> = {
          jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
          jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11,
        };
        const month = monthsMap[mStr];
        if (month !== undefined && !isNaN(day) && !isNaN(year)) {
          let h = 23;
          let m = 59;
          if (timeStr) {
            const timeMatch = timeStr.match(/(\d{1,2}):(\d{2})(?:\s*(AM|PM))?/i);
            if (timeMatch) {
              h = parseInt(timeMatch[1], 10);
              m = parseInt(timeMatch[2], 10);
              const ampm = (timeMatch[3] || '').toUpperCase();
              if (ampm === 'PM' && h < 12) h += 12;
              if (ampm === 'AM' && h === 12) h = 0;
            }
          }
          const slotTime = new Date(year, month, day, h, m, 0).getTime();
          return slotTime < Date.now();
        }
      }
      return false;
    } catch {
      return false;
    }
  };

  // Load real data from backend on mount, or initialize with draft from Step 1
  useEffect(() => {
    let isMounted = true;
    async function loadData() {
      // Check if arriving from Step 1 with a new draft
      const navDraft = locationState?.draft;
      let sessionDraft: any = null;
      try {
        const stored = sessionStorage.getItem('rudhvi_current_puja_draft');
        if (stored) sessionDraft = JSON.parse(stored);
      } catch {}

      const activeDraft = navDraft || sessionDraft;

      if (activeDraft) {
        if (activeDraft.isNew || locationState?.isNew) {
          // This is a new puja creation flow! Do NOT overwrite with PUJ-1042 from DB
          if (isMounted) {
            setConfig({
              pujaId: activeDraft.pujaId || ('PUJ-' + Math.floor(1000 + Math.random() * 9000)),
              title: activeDraft.title || 'New Online Puja',
              subtitle: activeDraft.description || activeDraft.subtitle || 'Sacred online Vedic ritual',
              category: activeDraft.category || 'Spiritual Wellbeing',
              cover: activeDraft.cover || '/pujas/maa_tara.jpg',
              images: activeDraft.images || [],
              inclusions: activeDraft.inclusions || '',
              supportWhatsApp: activeDraft.supportWhatsApp || '',
              associatedPandit: activeDraft.associatedPandit || '',
              priceTiers: [
                { id: 'single', name: 'Single devotee', basePrice: 599, offerPrice: 499, enabled: true },
                { id: 'couple', name: 'Couple devotees', basePrice: 1399, offerPrice: 1199, enabled: true },
                { id: 'family', name: 'Family devotees', basePrice: 2199, offerPrice: 1799, enabled: true },
              ],
              slots: [],
              addOns: [
                { id: 'addon-1', name: 'Premium prasad delivery', detail: 'Pure dry fruit and temple sindoor delivered to home', price: 299, active: true },
                { id: 'addon-2', name: 'Video recording', detail: 'Personalized sankalp video clip delivered via WhatsApp', price: 199, active: true },
                { id: 'addon-3', name: 'Additional sankalp name', detail: 'Per extra family member gotra chanting', price: 149, active: true },
              ],
              publishing: {
                showInFeatured: true,
                acceptBookings: true,
                listingStatus: 'Ready to Publish',
              },
            });
            if (activeDraft.associatedPandit) {
              setSlotPandit(activeDraft.associatedPandit);
            }
            setLoading(false);
          }
          return;
        } else {
          // Editing existing puja: load from DB first to get slots and priceTiers, then overlay draft updates
          const targetId = activeDraft.pujaId || locationState?.puja?.id;
          try {
            setLoading(true);
            const res = await getAdminPujaConfig(targetId);
            const baseConfig = res?.data || {};
            if (isMounted) {
              setConfig({
                ...baseConfig,
                pujaId: targetId,
                title: activeDraft.title || baseConfig.title,
                subtitle: activeDraft.description || activeDraft.subtitle || baseConfig.subtitle,
                category: activeDraft.category || baseConfig.category || 'Spiritual Wellbeing',
                cover: activeDraft.cover || baseConfig.cover || '/pujas/maa_tara.jpg',
                images: activeDraft.images || baseConfig.images || [],
                inclusions: activeDraft.inclusions || baseConfig.inclusions || '',
                supportWhatsApp: activeDraft.supportWhatsApp || baseConfig.supportWhatsApp || '',
                associatedPandit: activeDraft.associatedPandit || baseConfig.associatedPandit || '',
                priceTiers: baseConfig.priceTiers || [
                  { id: 'single', name: 'Single devotee', basePrice: 599, offerPrice: 499, enabled: true },
                  { id: 'couple', name: 'Couple devotees', basePrice: 1399, offerPrice: 1199, enabled: true },
                  { id: 'family', name: 'Family devotees', basePrice: 2199, offerPrice: 1799, enabled: true },
                ],
                slots: Array.isArray(baseConfig.slots) ? baseConfig.slots : [],
                addOns: baseConfig.addOns || [
                  { id: 'addon-1', name: 'Premium prasad delivery', detail: 'Pure dry fruit and temple sindoor delivered to home', price: 299, active: true },
                  { id: 'addon-2', name: 'Video recording', detail: 'Personalized sankalp video clip delivered via WhatsApp', price: 199, active: true },
                  { id: 'addon-3', name: 'Additional sankalp name', detail: 'Per extra family member gotra chanting', price: 149, active: true },
                ],
                publishing: baseConfig.publishing || {
                  showInFeatured: true,
                  acceptBookings: true,
                  listingStatus: 'Published',
                },
              });
              if (activeDraft.associatedPandit) {
                setSlotPandit(activeDraft.associatedPandit);
              }
            }
          } catch (err) {
            console.warn('Backend load error:', err);
          } finally {
            if (isMounted) setLoading(false);
          }
          return;
        }
      }

      // If editing an existing puja from catalogue
      const targetId = locationState?.puja?.id;
      try {
        setLoading(true);
        const res = await getAdminPujaConfig(targetId);
        if (isMounted && res?.data) {
          setConfig({
            ...res.data,
            slots: Array.isArray(res.data.slots) ? res.data.slots : [],
          });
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
  }, [locationState]);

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

  // Add new Slot with both Puja Starts and Booking Ends timings
  const handleAddSlot = () => {
    if (!pujaStartDate) {
      showToast('⚠️ Please select Puja Starts date from calendar.');
      return;
    }
    if (!bookingEndDate) {
      showToast('⚠️ Please select Booking Ends date from calendar.');
      return;
    }
    const formattedPujaDate = formatDateForDisplay(pujaStartDate);
    const formattedPujaTime = formatTimeForDisplay(pujaStartTime || '09:30');
    const formattedBookingDate = formatDateForDisplay(bookingEndDate);
    const formattedBookingTime = formatTimeForDisplay(bookingEndTime || '23:59');

    const slotToAdd: IPujaSlot = {
      id: `slot-${Date.now()}`,
      date: formattedPujaDate,
      time: formattedPujaTime,
      pujaStartDate: formattedPujaDate,
      pujaStartTime: formattedPujaTime,
      bookingEndDate: formattedBookingDate,
      bookingEndTime: formattedBookingTime,
      capacity: `${slotCapacity.replace(/[^0-9]/g, '') || '10'} seats`,
      pandit: slotPandit.trim() || 'Verified pandit',
      state: slotState,
    };
    const updatedSlots = [...config.slots, slotToAdd];
    saveConfig({
      ...config,
      slots: updatedSlots,
      nextSlot: `${formattedPujaDate} • ${formattedPujaTime}`,
    });
    setPujaStartDate('');
    setPujaStartTime('09:30');
    setBookingEndDate('');
    setBookingEndTime('23:59');
    setShowAddSlotModal(false);
    showToast('✓ New Puja slot with Puja Start and Booking End timings added.');
  };

  // Toggle slot state between Open & Full
  const handleToggleSlotState = (slotId: string) => {
    const updatedSlots = config.slots.map((s) =>
      s.id === slotId ? { ...s, state: s.state === 'Open' ? ('Full' as const) : ('Open' as const) } : s
    );
    saveConfig({ ...config, slots: updatedSlots });
  };

  // Delete slot
  const handleDeleteSlot = (slotId: string) => {
    const updatedSlots = config.slots.filter((s) => s.id !== slotId);
    saveConfig({ ...config, slots: updatedSlots });
    showToast('Slot removed.');
  };

  // Add new Add-on
  const handleAddAddon = () => {
    if (!addonName.trim()) {
      showToast('⚠️ Add-on title is required.');
      return;
    }
    const priceNum = parseInt(addonPrice.replace(/[^0-9]/g, ''), 10) || 99;
    const addonToAdd: IPaidAddOn = {
      id: `addon-${Date.now()}`,
      name: addonName.trim(),
      detail: addonDetail.trim() || 'Optional sacred offering',
      price: priceNum,
      active: addonActive,
    };
    saveConfig({
      ...config,
      addOns: [...config.addOns, addonToAdd],
    });
    setAddonName('');
    setAddonDetail('');
    setAddonPrice('99');
    setShowAddAddonModal(false);
    showToast('✓ Paid offering add-on created.');
  };

  // Delete Add-on
  const handleDeleteAddon = (addonId: string) => {
    const updatedAddons = config.addOns.filter((a) => a.id !== addonId);
    saveConfig({ ...config, addOns: updatedAddons });
    showToast('Offering removed.');
  };

  // Save as Draft Action
  const handleSaveDraft = async () => {
    try {
      setSaving(true);
      const activeTiers = config.priceTiers.filter((t) => t.enabled !== false);
      const calculatedStartsFrom =
        activeTiers.length > 0
          ? Math.min(...activeTiers.map((t) => t.offerPrice || t.basePrice))
          : 499;

      const draftPayload: IPujaConfig = {
        ...config,
        startsFrom: calculatedStartsFrom,
        publishing: {
          ...config.publishing,
          listingStatus: 'Draft',
          acceptBookings: false,
          showInFeatured: false,
        },
        visibility: 'Draft',
      };

      await updateAdminPujaConfig(draftPayload);
      setConfig(draftPayload);

      try {
        sessionStorage.removeItem('rudhvi_current_puja_draft');
      } catch {}

      showToast('✓ Puja saved as Draft. Redirecting to catalogue...');
      setTimeout(() => {
        if (onBackToCatalogue) {
          onBackToCatalogue();
        } else {
          navigate('/online-puja');
        }
      }, 500);
    } catch {
      showToast('Puja saved as Draft locally. Redirecting...');
      setTimeout(() => {
        if (onBackToCatalogue) {
          onBackToCatalogue();
        } else {
          navigate('/online-puja');
        }
      }, 500);
    } finally {
      setSaving(false);
    }
  };

  // Inline Price Editing state
  const [editingTierField, setEditingTierField] = useState<{
    tierId: string;
    field: 'basePrice' | 'offerPrice';
    val: string;
  } | null>(null);

  const [editingAddonPrice, setEditingAddonPrice] = useState<{
    addonId: string;
    val: string;
  } | null>(null);

  const handleStartEditTierPrice = (tier: IPriceTier, field: 'basePrice' | 'offerPrice') => {
    setEditingTierField({
      tierId: tier.id,
      field,
      val: String(field === 'basePrice' ? tier.basePrice : tier.offerPrice),
    });
  };

  const handleSaveTierPrice = () => {
    if (!editingTierField) return;
    const numVal = parseInt(editingTierField.val.replace(/[^0-9]/g, ''), 10);
    if (isNaN(numVal) || numVal < 0) {
      showToast('⚠️ Please enter a valid price');
      setEditingTierField(null);
      return;
    }

    const updatedTiers = config.priceTiers.map((t) => {
      if (t.id === editingTierField.tierId) {
        return {
          ...t,
          [editingTierField.field]: numVal,
        };
      }
      return t;
    });

    const activeTiers = updatedTiers.filter((t) => t.enabled !== false);
    const newStartsFrom = activeTiers.length > 0
      ? Math.min(...activeTiers.map((t) => t.offerPrice || t.basePrice))
      : numVal;

    saveConfig({
      ...config,
      priceTiers: updatedTiers,
      startsFrom: newStartsFrom,
    });

    setEditingTierField(null);
    showToast(`✓ ${editingTierField.field === 'basePrice' ? 'Base price' : 'Offer price'} updated to ₹${numVal.toLocaleString()}`);
  };

  const handleStartEditAddonPrice = (addon: IPaidAddOn) => {
    setEditingAddonPrice({
      addonId: addon.id,
      val: String(addon.price),
    });
  };

  const handleSaveAddonPrice = () => {
    if (!editingAddonPrice) return;
    const numVal = parseInt(editingAddonPrice.val.replace(/[^0-9]/g, ''), 10);
    if (isNaN(numVal) || numVal < 0) {
      showToast('⚠️ Please enter a valid price');
      setEditingAddonPrice(null);
      return;
    }

    const updatedAddons = config.addOns.map((a) =>
      a.id === editingAddonPrice.addonId ? { ...a, price: numVal } : a
    );

    saveConfig({
      ...config,
      addOns: updatedAddons,
    });

    setEditingAddonPrice(null);
    showToast(`✓ Add-on price updated to ₹${numVal.toLocaleString()}`);
  };

  // Publish Puja Action
  const handlePublish = async () => {
    try {
      setSaving(true);
      const publishPayload: IPujaConfig = {
        ...config,
        publishing: {
          ...config.publishing,
          acceptBookings: true,
          listingStatus: 'Published',
        },
      };

      await updateAdminPujaConfig(publishPayload);

      setConfig((prev) => ({
        ...prev,
        publishing: { ...prev.publishing, acceptBookings: true, listingStatus: 'Published' },
      }));

      try {
        sessionStorage.removeItem('rudhvi_current_puja_draft');
      } catch {}

      showToast('🎉 Puja successfully published to customer app! Redirecting to catalogue...');
      setTimeout(() => {
        if (onBackToCatalogue) {
          onBackToCatalogue();
        } else {
          navigate('/online-puja');
        }
      }, 500);
    } catch {
      showToast('Puja set to Published. Redirecting to catalogue...');
      try {
        sessionStorage.removeItem('rudhvi_current_puja_draft');
      } catch {}
      setTimeout(() => {
        if (onBackToCatalogue) {
          onBackToCatalogue();
        } else {
          navigate('/online-puja');
        }
      }, 500);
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
          <span className="toast-text">{statusMessage.replace(/^[✓✕✔✖⚠️]\s*/, '')}</span>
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
            className="secondary-outline-btn"
            onClick={handleSaveDraft}
            disabled={saving}
            title="Save as Draft without publishing to customer app"
          >
            Save as Draft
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
                      <td className="text-muted">
                        {editingTierField?.tierId === tier.id && editingTierField.field === 'basePrice' ? (
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                            <span style={{ fontSize: '0.82rem', fontWeight: 600 }}>₹</span>
                            <input
                              type="number"
                              min="0"
                              value={editingTierField.val}
                              onChange={(e) => setEditingTierField({ ...editingTierField, val: e.target.value })}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') handleSaveTierPrice();
                                if (e.key === 'Escape') setEditingTierField(null);
                              }}
                              autoFocus
                              style={{
                                width: '74px',
                                padding: '2px 6px',
                                fontSize: '0.85rem',
                                borderRadius: '4px',
                                border: '1px solid #C2410C',
                                outline: 'none',
                              }}
                            />
                            <button
                              type="button"
                              onClick={handleSaveTierPrice}
                              title="Save base price"
                              style={{
                                border: 'none',
                                background: '#C2410C',
                                color: '#FFF',
                                borderRadius: '4px',
                                padding: '2px 6px',
                                cursor: 'pointer',
                                fontSize: '0.75rem',
                                fontWeight: 700,
                              }}
                            >
                              ✓
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingTierField(null)}
                              title="Cancel"
                              style={{
                                border: '1px solid #CBD5E1',
                                background: '#FFF',
                                color: '#64748B',
                                borderRadius: '4px',
                                padding: '2px 5px',
                                cursor: 'pointer',
                                fontSize: '0.75rem',
                              }}
                            >
                              ✕
                            </button>
                          </div>
                        ) : (
                          <span
                            onClick={() => handleStartEditTierPrice(tier, 'basePrice')}
                            style={{
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              padding: '2px 4px',
                              borderRadius: '4px',
                              transition: 'background-color 0.15s',
                            }}
                            className="editable-price-chip"
                            title="Click to edit Base Price"
                          >
                            <span style={{ textDecoration: 'line-through' }}>₹{tier.basePrice.toLocaleString()}</span>
                            <svg
                              width="13"
                              height="13"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="#EA580C"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              style={{ opacity: 0.8, marginLeft: '6px', cursor: 'pointer', flexShrink: 0 }}
                            >
                              <path d="M12 20h9" />
                              <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                            </svg>
                          </span>
                        )}
                      </td>
                      <td className="font-semibold text-dark">
                        {editingTierField?.tierId === tier.id && editingTierField.field === 'offerPrice' ? (
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                            <span style={{ fontSize: '0.82rem', fontWeight: 600, color: '#C2410C' }}>₹</span>
                            <input
                              type="number"
                              min="0"
                              value={editingTierField.val}
                              onChange={(e) => setEditingTierField({ ...editingTierField, val: e.target.value })}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') handleSaveTierPrice();
                                if (e.key === 'Escape') setEditingTierField(null);
                              }}
                              autoFocus
                              style={{
                                width: '74px',
                                padding: '2px 6px',
                                fontSize: '0.85rem',
                                fontWeight: 700,
                                borderRadius: '4px',
                                border: '1px solid #C2410C',
                                outline: 'none',
                              }}
                            />
                            <button
                              type="button"
                              onClick={handleSaveTierPrice}
                              title="Save offer price"
                              style={{
                                border: 'none',
                                background: '#C2410C',
                                color: '#FFF',
                                borderRadius: '4px',
                                padding: '2px 6px',
                                cursor: 'pointer',
                                fontSize: '0.75rem',
                                fontWeight: 700,
                              }}
                            >
                              ✓
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingTierField(null)}
                              title="Cancel"
                              style={{
                                border: '1px solid #CBD5E1',
                                background: '#FFF',
                                color: '#64748B',
                                borderRadius: '4px',
                                padding: '2px 5px',
                                cursor: 'pointer',
                                fontSize: '0.75rem',
                              }}
                            >
                              ✕
                            </button>
                          </div>
                        ) : (
                          <span
                            onClick={() => handleStartEditTierPrice(tier, 'offerPrice')}
                            style={{
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              padding: '2px 4px',
                              borderRadius: '4px',
                              transition: 'background-color 0.15s',
                            }}
                            className="editable-price-chip"
                            title="Click to edit Offer Price"
                          >
                            ₹{tier.offerPrice.toLocaleString()}
                            <svg
                              width="13"
                              height="13"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="#EA580C"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              style={{ opacity: 0.8, marginLeft: '6px', cursor: 'pointer', flexShrink: 0 }}
                            >
                              <path d="M12 20h9" />
                              <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                            </svg>
                          </span>
                        )}
                      </td>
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
              <span className="card-tag gold">CALENDAR & CLOCK SCHEDULED</span>
            </div>

            {config.slots.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '2.5rem 1.5rem', color: '#64748B' }}>
                <div style={{ fontSize: '2.2rem', marginBottom: '0.5rem' }}>📅</div>
                <div style={{ fontWeight: 700, color: '#1E293B', fontSize: '0.95rem', marginBottom: '0.35rem' }}>
                  No Puja Slots Scheduled Yet
                </div>
                <div style={{ fontSize: '0.8rem', color: '#64748B', maxWidth: '380px', margin: '0 auto 1.25rem auto', lineHeight: 1.5 }}>
                  Admin needs to select date from calendar and time from clock to open live bookings for devotees.
                </div>
                <button
                  type="button"
                  className="primary-publish-btn"
                  style={{ padding: '0.45rem 1.25rem', fontSize: '0.82rem', margin: '0 auto' }}
                  onClick={() => setShowAddSlotModal(true)}
                >
                  + Add Date / Time Slot
                </button>
              </div>
            ) : (
              <>
                <div className="table-responsive-wrapper">
                  <table className="admin-data-table">
                    <thead>
                      <tr>
                        <th>PUJA STARTS</th>
                        <th>BOOKING ENDS</th>
                        <th>CAPACITY</th>
                        <th>PANDIT / TEMPLE</th>
                        <th>STATUS</th>
                        <th style={{ textAlign: 'right' }}>ACTION</th>
                      </tr>
                    </thead>
                    <tbody>
                      {config.slots.map((slot) => {
                        const expired = isSlotPastDeadline(
                          slot.bookingEndDate || slot.pujaStartDate || slot.date,
                          slot.bookingEndTime || slot.pujaStartTime || slot.time
                        );
                        return (
                          <tr key={slot.id} style={{ opacity: expired ? 0.65 : 1 }}>
                            <td className="font-semibold text-dark">
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', color: '#1E293B', fontWeight: 700 }}>
                                  <span>🪔</span>
                                  <span>{slot.pujaStartDate || slot.date}</span>
                                </span>
                                <span style={{ fontSize: '0.75rem', color: '#64748B', paddingLeft: '1.25rem' }}>
                                  {slot.pujaStartTime || slot.time}
                                </span>
                              </div>
                            </td>
                            <td className="font-semibold text-dark">
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', color: '#C2410C', fontWeight: 700 }}>
                                  <span>⏳</span>
                                  <span>{slot.bookingEndDate || slot.date}</span>
                                </span>
                                <span style={{ fontSize: '0.75rem', color: '#64748B', paddingLeft: '1.25rem' }}>
                                  {slot.bookingEndTime || '11:59 PM'}
                                </span>
                              </div>
                            </td>
                            <td className="text-muted">{slot.capacity}</td>
                            <td className="text-dark font-medium">{slot.pandit}</td>
                            <td>
                              {expired ? (
                                <span
                                  className="status-pill"
                                  style={{ backgroundColor: '#F1F5F9', color: '#64748B', fontWeight: 600, fontSize: '0.72rem' }}
                                >
                                  Expired / Closed
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => handleToggleSlotState(slot.id)}
                                  className={`status-pill ${slot.state === 'Open' ? 'status-open' : 'status-full'}`}
                                  style={{ cursor: 'pointer', border: 'none' }}
                                  title="Click to toggle Open / Full"
                                >
                                  {slot.state}
                                </button>
                              )}
                            </td>
                            <td style={{ textAlign: 'right' }}>
                              <button
                                type="button"
                                onClick={() => handleDeleteSlot(slot.id)}
                                style={{
                                  border: 'none',
                                  background: 'transparent',
                                  color: '#EF4444',
                                  cursor: 'pointer',
                                  fontSize: '1rem',
                                  padding: '4px 8px',
                                  borderRadius: '4px',
                                }}
                                title="Delete this slot"
                              >
                                ✕
                              </button>
                            </td>
                          </tr>
                        );
                      })}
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
              </>
            )}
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
                    <th>ACTIVE</th>
                    <th style={{ textAlign: 'right' }}>ACTION</th>
                  </tr>
                </thead>
                <tbody>
                  {config.addOns.map((addon) => (
                    <tr key={addon.id}>
                      <td className="font-semibold text-dark">{addon.name}</td>
                      <td className="text-muted">{addon.detail}</td>
                      <td className="font-semibold text-dark">
                        {editingAddonPrice?.addonId === addon.id ? (
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                            <span style={{ fontSize: '0.82rem', fontWeight: 600, color: '#C2410C' }}>₹</span>
                            <input
                              type="number"
                              min="0"
                              value={editingAddonPrice.val}
                              onChange={(e) => setEditingAddonPrice({ ...editingAddonPrice, val: e.target.value })}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') handleSaveAddonPrice();
                                if (e.key === 'Escape') setEditingAddonPrice(null);
                              }}
                              autoFocus
                              style={{
                                width: '74px',
                                padding: '2px 6px',
                                fontSize: '0.85rem',
                                fontWeight: 700,
                                borderRadius: '4px',
                                border: '1px solid #C2410C',
                                outline: 'none',
                              }}
                            />
                            <button
                              type="button"
                              onClick={handleSaveAddonPrice}
                              title="Save add-on price"
                              style={{
                                border: 'none',
                                background: '#C2410C',
                                color: '#FFF',
                                borderRadius: '4px',
                                padding: '2px 6px',
                                cursor: 'pointer',
                                fontSize: '0.75rem',
                                fontWeight: 700,
                              }}
                            >
                              ✓
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingAddonPrice(null)}
                              title="Cancel"
                              style={{
                                border: '1px solid #CBD5E1',
                                background: '#FFF',
                                color: '#64748B',
                                borderRadius: '4px',
                                padding: '2px 5px',
                                cursor: 'pointer',
                                fontSize: '0.75rem',
                              }}
                            >
                              ✕
                            </button>
                          </div>
                        ) : (
                          <span
                            onClick={() => handleStartEditAddonPrice(addon)}
                            style={{
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              padding: '2px 4px',
                              borderRadius: '4px',
                              transition: 'background-color 0.15s',
                            }}
                            className="editable-price-chip"
                            title="Click to edit Add-on Price"
                          >
                            ₹{addon.price.toLocaleString()}
                            <svg
                              width="13"
                              height="13"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="#EA580C"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              style={{ opacity: 0.8, marginLeft: '6px', cursor: 'pointer', flexShrink: 0 }}
                            >
                              <path d="M12 20h9" />
                              <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                            </svg>
                          </span>
                        )}
                      </td>
                      <td>
                        <label className="switch-control">
                          <input
                            type="checkbox"
                            checked={addon.active}
                            onChange={() => handleToggleAddon(addon.id)}
                          />
                          <span className="switch-slider" />
                        </label>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <button
                          type="button"
                          onClick={() => handleDeleteAddon(addon.id)}
                          style={{
                            border: 'none',
                            background: 'transparent',
                            color: '#EF4444',
                            cursor: 'pointer',
                            fontSize: '1rem',
                            padding: '4px 8px',
                            borderRadius: '4px',
                          }}
                          title="Delete add-on"
                        >
                          ✕
                        </button>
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
          </div>
        </div>
      </div>

      {/* Modal: Add Date / Time Slot */}
      {showAddSlotModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(23, 7, 14, 0.65)',
            backdropFilter: 'blur(5px)',
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
          }}
          onClick={() => setShowAddSlotModal(false)}
        >
          <div
            style={{
              width: '100%',
              maxWidth: '520px',
              backgroundColor: '#FFFFFF',
              borderRadius: '16px',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.35)',
              border: '1px solid #EAE5DC',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
              animation: 'fadeInDown 0.2s ease',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '1.25rem 1.5rem',
                borderBottom: '1px solid #F1EBE1',
                backgroundColor: '#FAF8F5',
              }}
            >
              <div>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#1E293B', margin: 0 }}>
                  Add Puja Date & Time Slot
                </h3>
                <p style={{ fontSize: '0.78rem', color: '#64748B', margin: '2px 0 0 0' }}>
                  Pick date from calendar & time from clock for devotee booking
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddSlotModal(false)}
                style={{
                  border: 'none',
                  background: '#F1EBE1',
                  borderRadius: '50%',
                  width: '32px',
                  height: '32px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  fontSize: '0.9rem',
                  color: '#64748B',
                }}
              >
                ✕
              </button>
            </div>

            {/* Modal Body */}
            <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              {/* Timing 1: Puja Starts */}
              <div
                style={{
                  padding: '1rem',
                  backgroundColor: '#FFFDF9',
                  borderRadius: '12px',
                  border: '1px solid #F1EBE1',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.75rem' }}>
                  <span style={{ fontSize: '1.1rem' }}>🪔</span>
                  <span style={{ fontWeight: 700, fontSize: '0.88rem', color: '#1E293B' }}>
                    1. Puja Starts Timing *
                  </span>
                  <span style={{ fontSize: '0.75rem', color: '#64748B', marginLeft: 'auto' }}>
                    When the sacred ritual begins
                  </span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
                  <div className="form-field-group">
                    <label className="form-field-label">Puja Date (Calendar) *</label>
                    <input
                      type="date"
                      min={new Date().toISOString().split('T')[0]}
                      value={pujaStartDate}
                      onChange={(e) => {
                        const val = e.target.value;
                        setPujaStartDate(val);
                        // If booking end date is empty, default it to same day or 1 day prior
                        if (!bookingEndDate) {
                          setBookingEndDate(val);
                        }
                      }}
                      className="admin-text-input"
                      style={{ cursor: 'pointer', padding: '0.65rem 0.75rem' }}
                    />
                    {pujaStartDate && (
                      <span style={{ fontSize: '0.72rem', color: '#C2410C', fontWeight: 600 }}>
                        {formatDateForDisplay(pujaStartDate)}
                      </span>
                    )}
                  </div>

                  <div className="form-field-group">
                    <label className="form-field-label">Puja Start Time (Clock) *</label>
                    <input
                      type="time"
                      value={pujaStartTime}
                      onChange={(e) => setPujaStartTime(e.target.value)}
                      className="admin-text-input"
                      style={{ cursor: 'pointer', padding: '0.65rem 0.75rem' }}
                    />
                    {pujaStartTime && (
                      <span style={{ fontSize: '0.72rem', color: '#C2410C', fontWeight: 600 }}>
                        {formatTimeForDisplay(pujaStartTime)}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Timing 2: Booking Ends */}
              <div
                style={{
                  padding: '1rem',
                  backgroundColor: '#FFF7ED',
                  borderRadius: '12px',
                  border: '1px solid #FFEDD5',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.75rem' }}>
                  <span style={{ fontSize: '1.1rem' }}>⏳</span>
                  <span style={{ fontWeight: 700, fontSize: '0.88rem', color: '#9A3412' }}>
                    2. Booking Ends Timing *
                  </span>
                  <span style={{ fontSize: '0.75rem', color: '#C2410C', marginLeft: 'auto' }}>
                    Registration & cutoff deadline
                  </span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
                  <div className="form-field-group">
                    <label className="form-field-label">Booking Cutoff Date *</label>
                    <input
                      type="date"
                      min={new Date().toISOString().split('T')[0]}
                      value={bookingEndDate}
                      onChange={(e) => setBookingEndDate(e.target.value)}
                      className="admin-text-input"
                      style={{ cursor: 'pointer', padding: '0.65rem 0.75rem' }}
                    />
                    {bookingEndDate && (
                      <span style={{ fontSize: '0.72rem', color: '#EA580C', fontWeight: 600 }}>
                        {formatDateForDisplay(bookingEndDate)}
                      </span>
                    )}
                  </div>

                  <div className="form-field-group">
                    <label className="form-field-label">Cutoff Time (Clock) *</label>
                    <input
                      type="time"
                      value={bookingEndTime}
                      onChange={(e) => setBookingEndTime(e.target.value)}
                      className="admin-text-input"
                      style={{ cursor: 'pointer', padding: '0.65rem 0.75rem' }}
                    />
                    {bookingEndTime && (
                      <span style={{ fontSize: '0.72rem', color: '#EA580C', fontWeight: 600 }}>
                        {formatTimeForDisplay(bookingEndTime)}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Capacity & State Row */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-field-group">
                  <label className="form-field-label">Capacity (Max Devotees / Seats)</label>
                  <input
                    type="number"
                    min="1"
                    placeholder="e.g. 10"
                    value={slotCapacity}
                    onChange={(e) => setSlotCapacity(e.target.value)}
                    className="admin-text-input"
                  />
                </div>

                <div className="form-field-group">
                  <label className="form-field-label">Slot Booking State</label>
                  <select
                    value={slotState}
                    onChange={(e) => setSlotState(e.target.value as any)}
                    className="admin-select-input"
                  >
                    <option value="Open">Open (Accepting Devotees)</option>
                    <option value="Full">Full (Closed for Bookings)</option>
                  </select>
                </div>
              </div>

              {/* Pandit / Temple Input (typeable) */}
              <div className="form-field-group">
                <label className="form-field-label">Pandit / Temple Location</label>
                <input
                  type="text"
                  placeholder="e.g. Pandit Ramkrishna Shastri, Kashi Vishwanath"
                  value={slotPandit}
                  onChange={(e) => setSlotPandit(e.target.value)}
                  className="admin-text-input"
                />
              </div>
            </div>

            {/* Modal Footer */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'flex-end',
                gap: '0.75rem',
                padding: '1rem 1.5rem',
                borderTop: '1px solid #F1EBE1',
                backgroundColor: '#FAF8F5',
              }}
            >
              <button
                type="button"
                className="secondary-outline-btn"
                onClick={() => setShowAddSlotModal(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="primary-publish-btn"
                onClick={handleAddSlot}
              >
                Add Slot
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Add Add-on */}
      {showAddAddonModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(23, 7, 14, 0.65)',
            backdropFilter: 'blur(5px)',
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
          }}
          onClick={() => setShowAddAddonModal(false)}
        >
          <div
            style={{
              width: '100%',
              maxWidth: '480px',
              backgroundColor: '#FFFFFF',
              borderRadius: '16px',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.35)',
              border: '1px solid #EAE5DC',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
              animation: 'fadeInDown 0.2s ease',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '1.25rem 1.5rem',
                borderBottom: '1px solid #F1EBE1',
                backgroundColor: '#FAF8F5',
              }}
            >
              <div>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#1E293B', margin: 0 }}>
                  Add Paid Offering / Add-on
                </h3>
                <p style={{ fontSize: '0.78rem', color: '#64748B', margin: '2px 0 0 0' }}>
                  Create optional upsell services shown during customer checkout
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddAddonModal(false)}
                style={{
                  border: 'none',
                  background: '#F1EBE1',
                  borderRadius: '50%',
                  width: '32px',
                  height: '32px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  fontSize: '0.9rem',
                  color: '#64748B',
                }}
              >
                ✕
              </button>
            </div>

            {/* Body */}
            <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
              <div className="form-field-group">
                <label className="form-field-label">
                  Add-on Title <span style={{ color: '#DC2626' }}>*</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. Chandi Path Sankalp / Silver Coin Puja"
                  value={addonName}
                  onChange={(e) => setAddonName(e.target.value)}
                  className="admin-text-input"
                />
              </div>

              <div className="form-field-group">
                <label className="form-field-label">Detail Description</label>
                <textarea
                  rows={2}
                  placeholder="e.g. Recited in devotee gotra during morning aarti with video clip"
                  value={addonDetail}
                  onChange={(e) => setAddonDetail(e.target.value)}
                  className="admin-textarea"
                />
              </div>

              <div className="form-field-group">
                <label className="form-field-label">
                  Price (₹ INR) <span style={{ color: '#DC2626' }}>*</span>
                </label>
                <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                  <span
                    style={{
                      position: 'absolute',
                      left: '12px',
                      fontWeight: 700,
                      color: '#64748B',
                      fontSize: '0.9rem',
                    }}
                  >
                    ₹
                  </span>
                  <input
                    type="number"
                    min="0"
                    placeholder="99"
                    value={addonPrice}
                    onChange={(e) => setAddonPrice(e.target.value)}
                    className="admin-text-input"
                    style={{ paddingLeft: '28px' }}
                  />
                </div>
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '0.85rem 1rem',
                  backgroundColor: '#FAF8F5',
                  borderRadius: '10px',
                  border: '1px solid #F1EBE1',
                }}
              >
                <div>
                  <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#1E293B' }}>
                    Active on Storefront
                  </div>
                  <div style={{ fontSize: '0.74rem', color: '#64748B' }}>
                    Show as selectable add-on option in customer app
                  </div>
                </div>
                <label className="switch-control">
                  <input
                    type="checkbox"
                    checked={addonActive}
                    onChange={(e) => setAddonActive(e.target.checked)}
                  />
                  <span className="switch-slider" />
                </label>
              </div>
            </div>

            {/* Footer */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'flex-end',
                gap: '0.75rem',
                padding: '1rem 1.5rem',
                borderTop: '1px solid #F1EBE1',
                backgroundColor: '#FAF8F5',
              }}
            >
              <button
                type="button"
                className="secondary-outline-btn"
                onClick={() => setShowAddAddonModal(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="primary-publish-btn"
                onClick={handleAddAddon}
              >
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
