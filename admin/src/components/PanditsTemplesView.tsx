import React, { useState, useEffect } from 'react';
import { getPanditDetails, updatePanditStatus } from '../api/client';
import { FormViewSkeleton } from './common/Skeleton';

export const PanditsTemplesView: React.FC = () => {
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [pandit, setPandit] = useState<any>({
    panditId: 'PD-0084',
    fullName: 'Pandit Sample B',
    mobile: '+91 9XXXX 49211',
    whatsapp: '+91 9XXXX 58023',
    panMasked: 'AXXXX4118C',
    aadhaarMasked: 'XXXX-XXXX-3802',
    bankAccountMasked: 'XXXXXXXX5609',
    accountHolder: 'Pandit Sample B',
    ifsc: 'HDFC0XXXXX',
    identityStatus: 'Uploaded',
    bankDocumentStatus: 'Review Required',
    applicationStatus: 'Awaiting Review',
    allowedToReceiveBooking: false,
    temples: [
      {
        id: 'temple-a',
        name: 'Temple Listing A',
        address: 'Registered temple address and contact stored securely',
        status: 'Linked',
        services: ['Special Blessings Puja', 'Prosperity Puja'],
      },
      {
        id: 'temple-b',
        name: 'Temple Listing B',
        address: 'Secondary temple affiliation',
        status: 'Linked',
        services: ['Family Harmony Puja'],
      },
    ],
  });

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const res = await getPanditDetails();
        if (res?.data) {
          setPandit((prev: any) => ({
            ...prev,
            ...res.data,
            applicationStatus: res.data.applicationStatus || res.data.status || prev.applicationStatus || 'Awaiting Review',
          }));
        }
      } catch (err) {
        console.warn('Pandit offline fallback:', err);
      } finally {
        setIsLoading(false);
      }
    }
    load();
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleToggleBooking = async () => {
    const nextVal = !pandit.allowedToReceiveBooking;
    setPandit({ ...pandit, allowedToReceiveBooking: nextVal });
    try {
      await updatePanditStatus({
        applicationStatus: pandit.applicationStatus,
        allowedToReceiveBooking: nextVal,
      });
      showToast(nextVal ? 'Pandit enabled to receive live bookings.' : 'Booking intake paused.');
    } catch {
      showToast('Status updated locally.');
    }
  };

  const handleApprove = async () => {
    setPandit({
      ...pandit,
      applicationStatus: 'Approved & Verified',
      allowedToReceiveBooking: true,
      bankDocumentStatus: 'Verified',
    });
    try {
      await updatePanditStatus({
        applicationStatus: 'Approved & Verified',
        allowedToReceiveBooking: true,
      });
      showToast('✓ Pandit officially verified and activated on platform!');
    } catch {
      showToast('Pandit approved locally.');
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
      {toastMessage && (
        <div className="admin-toast-banner">
          <span className="toast-text">{toastMessage.replace(/^[✓✕✔✖⚠️]\s*/, '')}</span>
        </div>
      )}

      {/* Header Block */}
      <div className="view-title-header">
        <div>
          <h1 className="view-main-title">Pandit Verification & Service Mapping</h1>
          <p className="view-main-subtitle">
            Multiple temples per pandit, identity checks and assigned puja fulfilment.
          </p>
        </div>

        <div className="title-actions">
          <button
            className="secondary-outline-btn"
            onClick={() => showToast('Correction request sent via SMS/WhatsApp.')}
          >
            Request Correction
          </button>
          <button className="primary-publish-btn" onClick={handleApprove}>
            Approve Pandit
          </button>
        </div>
      </div>

      {/* 2-Column Grid */}
      <div className="puja-two-column-grid">
        {/* Left Column: Identity & Payout Verification */}
        <div className="grid-column">
          <div className="dashboard-card">
            <div className="card-top-header">
              <h2 className="card-heading">Identity & payout verification</h2>
              <span className="card-tag gold">PANDIT {pandit.panditId}</span>
            </div>

            {/* Form Fields Grid */}
            <div className="form-fields-grid">
              <div className="field-group">
                <label className="field-label-text">Full legal name</label>
                <div className="field-value-box">{pandit.fullName}</div>
              </div>

              <div className="field-group">
                <label className="field-label-text">Registered mobile</label>
                <div className="field-value-box">{pandit.mobile}</div>
              </div>

              <div className="field-group">
                <label className="field-label-text">WhatsApp (may differ)</label>
                <div className="field-value-box">{pandit.whatsapp}</div>
              </div>

              <div className="field-group">
                <label className="field-label-text">PAN (masked)</label>
                <div className="field-value-box font-mono">{pandit.panMasked}</div>
              </div>

              <div className="field-group">
                <label className="field-label-text">Aadhaar (masked)</label>
                <div className="field-value-box font-mono">{pandit.aadhaarMasked}</div>
              </div>

              <div className="field-group">
                <label className="field-label-text">Bank account (masked)</label>
                <div className="field-value-box font-mono">{pandit.bankAccountMasked}</div>
              </div>

              <div className="field-group">
                <label className="field-label-text">Account holder</label>
                <div className="field-value-box">{pandit.accountHolder}</div>
              </div>

              <div className="field-group">
                <label className="field-label-text">IFSC</label>
                <div className="field-value-box font-mono">{pandit.ifsc}</div>
              </div>
            </div>

            {/* Document Status Rows */}
            <div className="doc-status-block">
              <div className="control-row">
                <span className="control-label">Identity files</span>
                <span className="status-pill status-ready">{pandit.identityStatus}</span>
              </div>

              <div className="control-row" style={{ borderBottom: 'none' }}>
                <span className="control-label">Bank document</span>
                <span className={`status-pill ${pandit.bankDocumentStatus === 'Verified' ? 'status-ready' : 'status-review'}`}>
                  {pandit.bankDocumentStatus}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Linked Temples & Puja Offerings */}
        <div className="grid-column">
          <div className="dashboard-card">
            <div className="card-top-header">
              <h2 className="card-heading">Linked temples & puja offerings</h2>
              <span className="card-tag gold">MANY-TO-MANY RELATIONSHIP</span>
            </div>

            {/* Temples List */}
            {pandit.temples?.map((t: any) => (
              <div key={t.id} className="temple-link-card">
                <div className="temple-link-header">
                  <div className="temple-link-title">{t.name}</div>
                  <span className="status-pill status-ready">{t.status}</span>
                </div>
                <div className="temple-link-sub">{t.address}</div>
                <div className="temple-service-tags">
                  {t.services?.map((s: string) => (
                    <span key={s} className="service-tag-pill">
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            ))}

            {/* Action Buttons */}
            <button
              className="card-full-add-btn"
              style={{ backgroundColor: '#FFF7ED', borderColor: '#FDBA74', color: '#9A3412', marginTop: '1rem' }}
              onClick={() => showToast('Temple association selector opened.')}
            >
              + Link Another Temple
            </button>

            <button
              className="card-full-add-btn"
              style={{ marginTop: '0.5rem' }}
              onClick={() => showToast('Service assignment modal opened.')}
            >
              + Assign Puja Service
            </button>

            {/* Decision & Availability Section */}
            <div className="decision-block" style={{ marginTop: '1.5rem', paddingTop: '1rem', borderTop: '1px solid var(--border-subtle)' }}>
              <h3 className="card-heading" style={{ fontSize: '1rem', marginBottom: '0.75rem' }}>
                Decision & availability
              </h3>

              <div className="control-row">
                <span className="control-label">Application status</span>
                <span
                  className={`status-pill ${
                    String(pandit?.applicationStatus || pandit?.status || '').includes('Approved')
                      ? 'status-ready'
                      : 'status-review'
                  }`}
                >
                  {pandit?.applicationStatus || pandit?.status || 'Awaiting Review'}
                </span>
              </div>

              <div className="control-row" style={{ borderBottom: 'none' }}>
                <span className="control-label">Allowed to receive puja booking</span>
                <label className="switch-control">
                  <input
                    type="checkbox"
                    checked={pandit.allowedToReceiveBooking}
                    onChange={handleToggleBooking}
                  />
                  <span className="switch-slider" />
                </label>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PanditsTemplesView;
