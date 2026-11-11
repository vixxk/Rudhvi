import React, { useState, useEffect } from 'react';
import { FormViewSkeleton } from './common/Skeleton';

export interface AstrologerApplicant {
  id: string;
  name: string;
  initials: string;
  email: string;
  mobile: string;
  specialisation: string;
  experience: string;
  languages?: string;
  kycStatus: string;
  bankDetail: string;
  applicationStatus: string;
  pan: string;
  aadhaar: string;
  accountHolder: string;
  bankAccount: string;
  ifsc: string;
  verifiedIdentity: string;
  actionLabel: string;
}

interface AstrologerKycDecisionViewProps {
  applicant: AstrologerApplicant;
  onBack: () => void;
  onDecision?: (applicantId: string, decision: 'approved' | 'correction' | 'rejected') => void;
}

export const AstrologerKycDecisionView: React.FC<AstrologerKycDecisionViewProps> = ({
  applicant,
  onBack,
  onDecision,
}) => {
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setIsLoading(false), 200);
    return () => clearTimeout(t);
  }, [applicant.id]);
  const [currentStatus, setCurrentStatus] = useState<string>(applicant.applicationStatus);
  const [receiveRequests, setReceiveRequests] = useState<boolean>(false);
  const [canSetOnline, setCanSetOnline] = useState<boolean>(false);
  const [showDocModal, setShowDocModal] = useState<boolean>(false);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleApprove = () => {
    const confirmed = window.confirm(
      `Are you sure you want to APPROVE & ACTIVATE ${applicant.name} (${applicant.id}) as a verified Rudhvi Astrologer?\n\nThis will immediately grant chat & call consultation permissions.`
    );
    if (!confirmed) return;
    setCurrentStatus('Approved');
    setReceiveRequests(true);
    setCanSetOnline(true);
    showToast(`✓ ${applicant.name} (${applicant.id}) Approved & Activated!`);
    if (onDecision) onDecision(applicant.id, 'approved');
  };

  const handleRequestCorrection = () => {
    const confirmed = window.confirm(
      `Send a correction request to ${applicant.name} (${applicant.id}) for their submitted profile & KYC details?`
    );
    if (!confirmed) return;
    setCurrentStatus('Action required');
    showToast(`⚠️ Correction request sent to ${applicant.name} via email & SMS.`);
    if (onDecision) onDecision(applicant.id, 'correction');
  };

  const handleReject = () => {
    const confirmed = window.confirm(
      `Are you sure you want to REJECT the application for ${applicant.name} (${applicant.id})?\n\nThis will reject their verification and notify the applicant.`
    );
    if (!confirmed) return;
    setCurrentStatus('Rejected');
    showToast(`✕ Application for ${applicant.name} has been rejected.`);
    if (onDecision) onDecision(applicant.id, 'rejected');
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
      {/* Toast Alert */}
      {toastMessage && (
        <div className="admin-toast-banner">
          <span className="toast-icon">✓</span>
          <span className="toast-text">{toastMessage}</span>
        </div>
      )}

      {/* Title & Navigation Actions Header */}
      <div className="view-title-header" style={{ marginBottom: '1.5rem' }}>
        <div className="title-left">
          <h1 className="view-main-title">Astrologer KYC & Account Decision</h1>
          <p className="view-main-subtitle">
            Approve or request correction with evidence, permissions and a complete audit trail.
          </p>
        </div>

        <div className="title-actions">
          <button className="secondary-outline-btn" onClick={onBack}>
            <span className="btn-arrow-left">←</span>
            <span>Back to Applicants</span>
          </button>
          <button className="secondary-outline-btn" onClick={handleRequestCorrection}>
            Request Correction
          </button>
          <button
            className="secondary-outline-btn"
            style={{ color: '#DC2626', borderColor: '#FECACA' }}
            onClick={handleReject}
          >
            Reject Application
          </button>
          <button className="primary-publish-btn" onClick={handleApprove}>
            Approve & Activate
          </button>
        </div>
      </div>

      {/* Two Column Grid */}
      <div className="puja-two-column-grid">
        {/* ================= LEFT COLUMN: APPLICANT PROFILE & BANK/PII ================= */}
        <div className="grid-column">
          <div className="dashboard-card">
            {/* Card Top Header */}
            <div className="card-top-header">
              <h2 className="card-heading">Application {applicant.id}</h2>
              <span
                className="status-pill"
                style={{
                  backgroundColor:
                    currentStatus === 'Approved'
                      ? '#DCFCE7'
                      : currentStatus === 'Action required'
                      ? '#FEE2E2'
                      : '#FEF3C7',
                  color:
                    currentStatus === 'Approved'
                      ? '#166534'
                      : currentStatus === 'Action required'
                      ? '#991B1B'
                      : '#92400E',
                  fontWeight: 600,
                }}
              >
                {currentStatus === 'Approved' ? 'Approved & Active' : currentStatus === 'Submitted' ? 'Pending Review' : currentStatus}
              </span>
            </div>

            {/* Profile Avatar & Info Row */}
            <div style={{ display: 'flex', alignItems: 'center', marginTop: '1.25rem', marginBottom: '1.25rem' }}>
              <div
                style={{
                  width: '52px',
                  height: '52px',
                  borderRadius: '50%',
                  backgroundColor: '#FDE68A',
                  color: '#92400E',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 700,
                  fontSize: '1.1rem',
                  flexShrink: 0,
                  marginRight: '1rem',
                }}
              >
                {applicant.initials}
              </div>
              <div>
                <div style={{ fontSize: '1.2rem', fontWeight: 700, color: '#0F172A' }}>
                  {applicant.name}
                </div>
                <div style={{ fontSize: '0.8rem', color: '#64748B', marginTop: '2px' }}>
                  {applicant.specialisation} • {applicant.languages || 'Hindi, English'} • {applicant.experience}
                </div>
              </div>
            </div>

            {/* Form Fields: Row 1 */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginTop: '0.75rem' }}>
              <div className="form-field-group">
                <label className="form-field-label">Registered email</label>
                <input
                  type="text"
                  className="admin-text-input"
                  value={applicant.email}
                  readOnly
                  style={{ backgroundColor: '#F8FAFC', color: '#334155' }}
                />
              </div>

              <div className="form-field-group">
                <label className="form-field-label">Mobile</label>
                <input
                  type="text"
                  className="admin-text-input"
                  value={applicant.mobile}
                  readOnly
                  style={{ backgroundColor: '#F8FAFC', color: '#334155' }}
                />
              </div>
            </div>

            {/* Form Fields: Row 2 */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginTop: '1rem' }}>
              <div className="form-field-group">
                <label className="form-field-label">PAN</label>
                <input
                  type="text"
                  className="admin-text-input"
                  value={applicant.pan}
                  readOnly
                  style={{ backgroundColor: '#F8FAFC', color: '#334155' }}
                />
              </div>

              <div className="form-field-group">
                <label className="form-field-label">Aadhaar</label>
                <input
                  type="text"
                  className="admin-text-input"
                  value={applicant.aadhaar}
                  readOnly
                  style={{ backgroundColor: '#F8FAFC', color: '#334155' }}
                />
              </div>
            </div>

            {/* Form Fields: Row 3 */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginTop: '1rem' }}>
              <div className="form-field-group">
                <label className="form-field-label">Account holder</label>
                <input
                  type="text"
                  className="admin-text-input"
                  value={applicant.accountHolder}
                  readOnly
                  style={{ backgroundColor: '#F8FAFC', color: '#334155' }}
                />
              </div>

              <div className="form-field-group">
                <label className="form-field-label">Bank account (restricted)</label>
                <input
                  type="text"
                  className="admin-text-input"
                  value={applicant.bankAccount}
                  readOnly
                  style={{ backgroundColor: '#F8FAFC', color: '#334155' }}
                />
              </div>
            </div>

            {/* Form Fields: Row 4 */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginTop: '1rem' }}>
              <div className="form-field-group">
                <label className="form-field-label">IFSC</label>
                <input
                  type="text"
                  className="admin-text-input"
                  value={applicant.ifsc}
                  readOnly
                  style={{ backgroundColor: '#F8FAFC', color: '#334155' }}
                />
              </div>

              <div className="form-field-group">
                <label className="form-field-label">Verified identity</label>
                <input
                  type="text"
                  className="admin-text-input"
                  value={currentStatus === 'Approved' ? 'Verified by Admin' : applicant.verifiedIdentity}
                  readOnly
                  style={{ backgroundColor: '#F8FAFC', color: '#334155' }}
                />
              </div>
            </div>

            {/* Bottom PII Notice Banner */}
            <div
              style={{
                marginTop: '1.5rem',
                padding: '0.85rem 1rem',
                backgroundColor: '#FFF7ED',
                borderLeft: '4px solid #EA580C',
                borderRadius: '0 6px 6px 0',
                fontSize: '0.78rem',
                color: '#9A3412',
                lineHeight: 1.5,
              }}
            >
              PII and bank details are masked. View full details only for authorised compliance roles; all reveals and changes are logged.
            </div>
          </div>
        </div>

        {/* ================= RIGHT COLUMN: DOCUMENT VERIFICATION CHECKLIST ================= */}
        <div className="grid-column">
          <div className="dashboard-card">
            {/* Header */}
            <div className="card-top-header">
              <h2 className="card-heading">Document verification checklist</h2>
              <span className="card-tag gold">SECURE REVIEW</span>
            </div>

            {/* Checklist List */}
            <div style={{ marginTop: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              {/* Item 1 */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '0.65rem 0.85rem',
                  backgroundColor: '#FAF8F5',
                  borderRadius: '6px',
                  border: '1px solid #F1EBE1',
                }}
              >
                <span style={{ fontSize: '0.84rem', fontWeight: 600, color: '#1E293B' }}>
                  Profile photo & bio
                </span>
                <span
                  className="status-pill status-ready"
                  style={{ fontSize: '0.72rem', padding: '0.2rem 0.6rem' }}
                >
                  Uploaded
                </span>
              </div>

              {/* Item 2 */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '0.65rem 0.85rem',
                  backgroundColor: '#FAF8F5',
                  borderRadius: '6px',
                  border: '1px solid #F1EBE1',
                }}
              >
                <span style={{ fontSize: '0.84rem', fontWeight: 600, color: '#1E293B' }}>
                  Identity / PAN proof
                </span>
                <button
                  type="button"
                  onClick={() => setShowDocModal(true)}
                  style={{
                    backgroundColor: '#FEF3C7',
                    color: '#92400E',
                    border: '1px solid #FDE68A',
                    borderRadius: '9999px',
                    padding: '0.2rem 0.75rem',
                    fontSize: '0.72rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Check document
                </button>
              </div>

              {/* Item 3 */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '0.65rem 0.85rem',
                  backgroundColor: '#FAF8F5',
                  borderRadius: '6px',
                  border: '1px solid #F1EBE1',
                }}
              >
                <span style={{ fontSize: '0.84rem', fontWeight: 600, color: '#1E293B' }}>
                  Address verification
                </span>
                <span
                  className="status-pill status-ready"
                  style={{ fontSize: '0.72rem', padding: '0.2rem 0.6rem' }}
                >
                  Uploaded
                </span>
              </div>

              {/* Item 4 */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '0.65rem 0.85rem',
                  backgroundColor: '#FAF8F5',
                  borderRadius: '6px',
                  border: '1px solid #F1EBE1',
                }}
              >
                <span style={{ fontSize: '0.84rem', fontWeight: 600, color: '#1E293B' }}>
                  Bank ownership proof
                </span>
                <span
                  style={{
                    fontSize: '0.72rem',
                    padding: '0.2rem 0.6rem',
                    borderRadius: '9999px',
                    backgroundColor: '#F1F5F9',
                    color: '#64748B',
                    fontWeight: 600,
                  }}
                >
                  Restricted
                </span>
              </div>
            </div>

            {/* Sub-heading */}
            <div style={{ marginTop: '1.75rem', borderTop: '1px solid #F1EBE1', paddingTop: '1.25rem' }}>
              <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#0F172A', marginBottom: '0.75rem' }}>
                On approval: astrologer panel access
              </div>

              {/* Feature Chips */}
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1.25rem' }}>
                {['Chat', 'Audio Call', 'Video Call', 'Wallet / Earnings'].map((feat) => (
                  <span
                    key={feat}
                    style={{
                      backgroundColor: '#EFF6FF',
                      border: '1px solid #DBEAFE',
                      color: '#1D4ED8',
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      padding: '0.3rem 0.75rem',
                      borderRadius: '9999px',
                    }}
                  >
                    {feat}
                  </span>
                ))}
              </div>

              {/* Toggle 1 */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: '1rem',
                }}
              >
                <span style={{ fontSize: '0.82rem', color: '#1E293B', fontWeight: 500 }}>
                  Receive incoming requests
                </span>
                <label
                  style={{
                    position: 'relative',
                    display: 'inline-block',
                    width: '40px',
                    height: '22px',
                    cursor: 'pointer',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={receiveRequests}
                    onChange={(e) => setReceiveRequests(e.target.checked)}
                    style={{ opacity: 0, width: 0, height: 0 }}
                  />
                  <span
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      right: 0,
                      bottom: 0,
                      backgroundColor: receiveRequests ? '#EA580C' : '#CBD5E1',
                      borderRadius: '22px',
                      transition: 'all 0.2s ease',
                    }}
                  >
                    <span
                      style={{
                        position: 'absolute',
                        content: "''",
                        height: '16px',
                        width: '16px',
                        left: receiveRequests ? '21px' : '3px',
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

              {/* Toggle 2 */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: '1.25rem',
                }}
              >
                <span style={{ fontSize: '0.82rem', color: '#1E293B', fontWeight: 500 }}>
                  Can set Online / Offline
                </span>
                <label
                  style={{
                    position: 'relative',
                    display: 'inline-block',
                    width: '40px',
                    height: '22px',
                    cursor: 'pointer',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={canSetOnline}
                    onChange={(e) => setCanSetOnline(e.target.checked)}
                    style={{ opacity: 0, width: 0, height: 0 }}
                  />
                  <span
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      right: 0,
                      bottom: 0,
                      backgroundColor: canSetOnline ? '#EA580C' : '#CBD5E1',
                      borderRadius: '22px',
                      transition: 'all 0.2s ease',
                    }}
                  >
                    <span
                      style={{
                        position: 'absolute',
                        content: "''",
                        height: '16px',
                        width: '16px',
                        left: canSetOnline ? '21px' : '3px',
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

              {/* State Transitions Callout Banner */}
              <div
                style={{
                  padding: '0.85rem 1rem',
                  backgroundColor: '#FFF7ED',
                  borderLeft: '4px solid #EA580C',
                  borderRadius: '0 6px 6px 0',
                  fontSize: '0.76rem',
                  color: '#9A3412',
                  lineHeight: 1.5,
                }}
              >
                State transitions: Submitted → Approved / Correction Needed / Rejected. Approved → Active or Suspended. Only Active can accept chat/call sessions.
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Document Check Modal */}
      {showDocModal && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.65)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 99999,
          }}
          onClick={() => setShowDocModal(false)}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '12px',
              padding: '1.5rem',
              maxWidth: '520px',
              width: '90%',
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <div style={{ fontWeight: 700, fontSize: '1rem', color: '#0F172A' }}>
                Identity / PAN Document Preview — {applicant.name}
              </div>
              <button
                type="button"
                onClick={() => setShowDocModal(false)}
                style={{ background: 'none', border: 'none', fontSize: '1.25rem', cursor: 'pointer', color: '#64748B' }}
              >
                ✕
              </button>
            </div>

            <div
              style={{
                backgroundColor: '#F8FAFC',
                border: '1px solid #E2E8F0',
                borderRadius: '8px',
                padding: '2rem 1.5rem',
                textAlign: 'center',
                marginBottom: '1rem',
              }}
            >
              <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>🪪</div>
              <div style={{ fontWeight: 600, color: '#0F172A', fontSize: '0.9rem' }}>
                Government PAN Card — {applicant.pan}
              </div>
              <div style={{ fontSize: '0.78rem', color: '#64748B', marginTop: '4px' }}>
                Uploaded: 02 Nov 2026 • Verified Name Match: {applicant.name}
              </div>
              <div
                style={{
                  marginTop: '1rem',
                  display: 'inline-block',
                  padding: '0.35rem 0.85rem',
                  backgroundColor: '#DCFCE7',
                  color: '#166534',
                  borderRadius: '9999px',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                }}
              >
                OCR Match 100% Valid
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
              <button className="secondary-outline-btn" onClick={() => setShowDocModal(false)}>
                Close
              </button>
              <button
                className="primary-publish-btn"
                onClick={() => {
                  setShowDocModal(false);
                  showToast('✓ PAN Document verified and marked valid.');
                }}
              >
                Mark Document Verified
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AstrologerKycDecisionView;
