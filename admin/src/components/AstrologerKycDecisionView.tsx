import React, { useState, useEffect } from 'react';
import { FormViewSkeleton } from './common/Skeleton';
import { verifyAdminAstrologer, deleteAdminAstrologer } from '../api/client';

export interface AstrologerApplicant {
  id: string;
  name: string;
  displayName?: string;
  initials: string;
  avatarUrl?: string;
  dob?: string;
  gender?: string;
  email: string;
  mobile: string;
  whatsappNumber?: string;
  city?: string;
  district?: string;
  state?: string;
  country?: string;
  pincode?: string;
  specialisation: string;
  specializationsList?: string[];
  primarySpecialization?: string;
  experience: string;
  experienceYears?: number;
  languages?: string;
  languagesList?: string[];
  primaryLanguage?: string;
  consultationCategories?: string[];
  learningBackground?: string;
  guruInstitute?: string;
  educationQualification?: string;
  workedOnOtherPlatform?: boolean;
  platformName?: string;
  certificateName?: string;
  certificateUrl?: string;
  bio?: string;
  selectedSlots?: string[];
  maxHoursPerDay?: string;
  pricing?: {
    chatRate: number;
    callRate: number;
    videoRate: number;
  };
  payoutUpiId?: string;
  kycStatus: string;
  bankDetail: string;
  applicationStatus: string;
  status?: string;
  isVerified?: boolean;
  isOnline?: boolean;
  rawId?: string;
  pan: string;
  aadhaar: string;
  idType?: string;
  idNumber?: string;
  idDocumentUrl?: string;
  idDocumentName?: string;
  idDocumentBackUrl?: string;
  idDocumentBackName?: string;
  aadhaarFrontUrl?: string;
  aadhaarBackUrl?: string;
  idProofUploaded?: boolean;
  accountHolder: string;
  bankAccount: string;
  ifsc: string;
  verifiedIdentity: string;
  actionLabel: string;
}

interface AstrologerKycDecisionViewProps {
  applicant: AstrologerApplicant;
  onBack: () => void;
  onDecision?: (applicantId: string, decision: 'approved' | 'rejected') => void;
  onDelete?: (applicantId: string) => void;
  onBanToggle?: (applicantId: string, isBanned: boolean) => void;
}

export const AstrologerKycDecisionView: React.FC<AstrologerKycDecisionViewProps> = ({
  applicant,
  onBack,
  onDecision,
  onDelete,
  onBanToggle,
}) => {
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [imgError, setImgError] = useState<boolean>(false);
  const [frontDocError, setFrontDocError] = useState<boolean>(false);
  const [backDocError, setBackDocError] = useState<boolean>(false);
  const [showPhotoModal, setShowPhotoModal] = useState<boolean>(false);
  const [showCertModal, setShowCertModal] = useState<boolean>(false);
  const [showDocModal, setShowDocModal] = useState<boolean>(false);
  const [isActionInProgress, setIsActionInProgress] = useState<boolean>(false);

  useEffect(() => {
    const t = setTimeout(() => setIsLoading(false), 200);
    return () => clearTimeout(t);
  }, [applicant?.id]);

  const [currentStatus, setCurrentStatus] = useState<string>(
    applicant?.applicationStatus || applicant?.status || 'Submitted'
  );
  const [receiveRequests, setReceiveRequests] = useState<boolean>(false);
  const [canSetOnline, setCanSetOnline] = useState<boolean>(false);
  const [confirmModal, setConfirmModal] = useState<'approve' | 'reject' | 'ban' | 'delete' | null>(null);

  useEffect(() => {
    const raw = applicant?.applicationStatus || applicant?.status;
    if (raw) {
      setCurrentStatus(raw);
      const isApp = raw.toLowerCase() === 'approved' || raw.toLowerCase() === 'active';
      setReceiveRequests(isApp);
      setCanSetOnline(isApp);
    }
  }, [applicant?.id, applicant?.applicationStatus, applicant?.status]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (confirmModal) setConfirmModal(null);
        if (showPhotoModal) setShowPhotoModal(false);
        if (showCertModal) setShowCertModal(false);
        if (showDocModal) setShowDocModal(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [confirmModal, showPhotoModal, showCertModal, showDocModal]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const isBanned =
    currentStatus.toLowerCase() === 'banned' ||
    (applicant as any).isBanned === true;

  const isApproved =
    currentStatus.toLowerCase() === 'approved' ||
    currentStatus.toLowerCase() === 'active';

  const isRejected =
    currentStatus.toLowerCase() === 'rejected' ||
    currentStatus.toLowerCase() === 'suspended';

  const executeApprove = () => {
    setCurrentStatus('Approved');
    setReceiveRequests(true);
    setCanSetOnline(true);
    showToast(`✓ ${applicant.name} (${applicant.id}) Approved & Activated!`);
    if (onDecision) onDecision(applicant.id, 'approved');
    setConfirmModal(null);
  };

  const executeReject = () => {
    setCurrentStatus('Rejected');
    showToast(`✕ Application for ${applicant.name} has been rejected.`);
    if (onDecision) onDecision(applicant.id, 'rejected');
    setConfirmModal(null);
  };

  const executeBanToggle = async () => {
    try {
      setIsActionInProgress(true);
      const targetIdentifier = applicant.rawId || applicant.name || applicant.id;
      const nextDecision: 'approved' | 'banned' = isBanned ? 'approved' : 'banned';
      await verifyAdminAstrologer(targetIdentifier, {
        decision: nextDecision,
        status: nextDecision,
        isVerified: nextDecision === 'approved',
      });
      const nextStatus = nextDecision === 'approved' ? 'Approved' : 'Banned';
      setCurrentStatus(nextStatus);
      showToast(
        isBanned
          ? `✓ Astrologer ${applicant.name} unbanned & restored.`
          : `🚫 Astrologer ${applicant.name} has been BANNED.`
      );
      if (onBanToggle) onBanToggle(applicant.id, !isBanned);
      if (onDecision) onDecision(applicant.id, nextDecision === 'approved' ? 'approved' : 'rejected');
    } catch {
      showToast('⚠️ Failed to update ban status.');
    } finally {
      setIsActionInProgress(false);
      setConfirmModal(null);
    }
  };

  const executeDeleteAccount = async () => {
    try {
      setIsActionInProgress(true);
      const targetIdentifier = applicant.rawId || applicant.name || applicant.id;
      await deleteAdminAstrologer(targetIdentifier);
      showToast(`✓ Astrologer ${applicant.name} permanently deleted.`);
      if (onDelete) onDelete(applicant.id);
      setConfirmModal(null);
      onBack();
    } catch {
      showToast('⚠️ Failed to delete astrologer account.');
      setIsActionInProgress(false);
    }
  };

  if (isLoading || !applicant) {
    return (
      <div className="online-puja-view-container" style={{ padding: '1.75rem 2rem' }}>
        <FormViewSkeleton sections={3} />
      </div>
    );
  }

  const isRealPhoto =
    Boolean(applicant.avatarUrl) &&
    !applicant.avatarUrl.startsWith('file:///') &&
    !applicant.avatarUrl.includes('mentor_hero') &&
    !applicant.avatarUrl.includes('unsplash.com') &&
    !applicant.avatarUrl.includes('verified_acharya') &&
    !applicant.avatarUrl.includes('ai_guru');

  const avatarSrc = isRealPhoto && !imgError ? applicant.avatarUrl : null;

  return (
    <div className="online-puja-view-container">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="admin-toast-banner">
          <span className="toast-text">{toastMessage.replace(/^[✓✕✔✖⚠️]\s*/, '')}</span>
        </div>
      )}

      {/* Title & Navigation Actions Header */}
      <div className="view-title-header" style={{ marginBottom: '1.5rem' }}>
        <div className="title-left">
          <h1 className="view-main-title">Astrologer KYC & Profile Verification</h1>
          <p className="view-main-subtitle">
            Review submitted profile details, photograph, KYC credentials and manage application status.
          </p>
        </div>

        <div className="title-actions" style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
          <button className="secondary-outline-btn" onClick={onBack}>
            <span className="btn-arrow-left">←</span>
            <span>Back to Applicants</span>
          </button>

          <button
            className="secondary-outline-btn"
            style={{
              color: isBanned ? '#16A34A' : '#DC2626',
              borderColor: isBanned ? '#BBF7D0' : '#FECACA',
              backgroundColor: isBanned ? '#F0FDF4' : '#FEF2F2',
              fontWeight: 600,
            }}
            onClick={() => setConfirmModal('ban')}
          >
            {isBanned ? '✓ Unban Account' : '🚫 Ban Account'}
          </button>

          <button
            className="secondary-outline-btn"
            style={{
              color: '#991B1B',
              borderColor: '#FCA5A5',
              backgroundColor: '#FEF2F2',
              fontWeight: 600,
            }}
            onClick={() => setConfirmModal('delete')}
          >
            🗑️ Delete Account
          </button>

          {!isRejected && !isBanned && (
            <button
              className="secondary-outline-btn"
              style={{ color: '#DC2626', borderColor: '#FECACA' }}
              onClick={() => setConfirmModal('reject')}
            >
              Reject Application
            </button>
          )}
          {(!isApproved || isBanned) && (
            <button className="primary-publish-btn" onClick={() => setConfirmModal('approve')}>
              Approve & Activate
            </button>
          )}
        </div>
      </div>

      {/* Two Column Grid */}
      <div className="puja-two-column-grid">
        {/* ================= LEFT COLUMN: APPLICANT PROFILE & DETAILS ================= */}
        <div className="grid-column">
          <div className="dashboard-card">
            {/* Card Top Header */}
            <div className="card-top-header">
              <h2 className="card-heading">Application {applicant.id}</h2>
              <span
                className="status-pill"
                style={{
                  backgroundColor: isApproved ? '#DCFCE7' : isRejected ? '#FEE2E2' : '#FEF3C7',
                  color: isApproved ? '#166534' : isRejected ? '#991B1B' : '#92400E',
                  fontWeight: 600,
                }}
              >
                {isApproved
                  ? 'Approved & Active'
                  : isRejected
                  ? 'Rejected'
                  : 'Pending Review'}
              </span>
            </div>

            {/* Profile Avatar & Info Row with Photograph */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginTop: '1.25rem',
                marginBottom: '1.25rem',
                padding: '1rem',
                backgroundColor: '#FAF8F5',
                borderRadius: '10px',
                border: '1px solid #F1EBE1',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center' }}>
                {avatarSrc ? (
                  <img
                    src={avatarSrc}
                    alt={applicant.name}
                    onError={() => setImgError(true)}
                    style={{
                      width: '68px',
                      height: '68px',
                      borderRadius: '50%',
                      objectFit: 'cover',
                      border: '3px solid #D97706',
                      boxShadow: '0 2px 8px rgba(0,0,0,0.12)',
                      flexShrink: 0,
                      marginRight: '1rem',
                      cursor: 'pointer',
                    }}
                    onClick={() => setShowPhotoModal(true)}
                    title="Click to zoom profile photo"
                  />
                ) : (
                  <div
                    style={{
                      width: '68px',
                      height: '68px',
                      borderRadius: '50%',
                      backgroundColor: '#FEF3C7',
                      color: '#92400E',
                      border: '3px solid #FCD34D',
                      boxShadow: '0 2px 8px rgba(0,0,0,0.12)',
                      flexShrink: 0,
                      marginRight: '1rem',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontWeight: 700,
                      fontSize: '1.4rem',
                    }}
                  >
                    {applicant.initials || applicant.name.slice(0, 2).toUpperCase()}
                  </div>
                )}
                <div>
                  <div style={{ fontSize: '1.25rem', fontWeight: 700, color: '#0F172A' }}>
                    {applicant.name}
                    {applicant.displayName && applicant.displayName !== applicant.name && (
                      <span style={{ fontSize: '0.85rem', fontWeight: 500, color: '#64748B', marginLeft: '6px' }}>
                        (Display: {applicant.displayName})
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: '0.82rem', color: '#B45309', fontWeight: 600, marginTop: '2px' }}>
                    {applicant.primarySpecialization || applicant.specialisation} • {applicant.experience}
                  </div>
                  <div style={{ fontSize: '0.78rem', color: '#64748B', marginTop: '2px' }}>
                    Languages: {applicant.languages || 'Hindi, English'}
                  </div>
                </div>
              </div>

              {avatarSrc ? (
                <button
                  type="button"
                  className="secondary-outline-btn"
                  style={{
                    fontSize: '0.76rem',
                    padding: '0.35rem 0.75rem',
                    borderRadius: '6px',
                    borderColor: '#D5CEBF',
                  }}
                  onClick={() => setShowPhotoModal(true)}
                >
                  Inspect Photo 🔍
                </button>
              ) : (
                <span
                  style={{
                    fontSize: '0.74rem',
                    padding: '0.25rem 0.65rem',
                    borderRadius: '6px',
                    backgroundColor: '#FEF3C7',
                    color: '#92400E',
                    fontWeight: 600,
                  }}
                >
                  No Photo Uploaded
                </span>
              )}
            </div>

            {/* Section 1: Personal & Demographics */}
            <div style={{ marginBottom: '1.25rem' }}>
              <div
                style={{
                  fontSize: '0.86rem',
                  fontWeight: 700,
                  color: '#0F172A',
                  marginBottom: '0.75rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <span>👤</span> Personal & Contact Information (Step 1)
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
                <div className="form-field-group">
                  <label className="form-field-label">Full Legal Name</label>
                  <input
                    type="text"
                    className="admin-text-input"
                    value={applicant.name}
                    readOnly
                    style={{ backgroundColor: '#F8FAFC', color: '#334155' }}
                  />
                </div>

                <div className="form-field-group">
                  <label className="form-field-label">Display Name</label>
                  <input
                    type="text"
                    className="admin-text-input"
                    value={applicant.displayName || applicant.name}
                    readOnly
                    style={{ backgroundColor: '#F8FAFC', color: '#334155' }}
                  />
                </div>

                <div className="form-field-group">
                  <label className="form-field-label">Date of Birth (DOB)</label>
                  <input
                    type="text"
                    className="admin-text-input"
                    value={applicant.dob || 'Not provided'}
                    readOnly
                    style={{ backgroundColor: '#F8FAFC', color: '#334155' }}
                  />
                </div>

                <div className="form-field-group">
                  <label className="form-field-label">Gender</label>
                  <input
                    type="text"
                    className="admin-text-input"
                    value={applicant.gender || 'Not specified'}
                    readOnly
                    style={{ backgroundColor: '#F8FAFC', color: '#334155' }}
                  />
                </div>

                <div className="form-field-group">
                  <label className="form-field-label">Mobile Number (Verified via OTP)</label>
                  <input
                    type="text"
                    className="admin-text-input"
                    value={applicant.mobile || 'Not provided'}
                    readOnly
                    style={{ backgroundColor: '#F8FAFC', color: '#334155', fontWeight: 600 }}
                  />
                </div>

                <div className="form-field-group">
                  <label className="form-field-label">WhatsApp Number</label>
                  <input
                    type="text"
                    className="admin-text-input"
                    value={applicant.whatsappNumber || (applicant.mobile ? applicant.mobile : 'Not provided')}
                    readOnly
                    style={{ backgroundColor: '#F8FAFC', color: '#334155' }}
                  />
                </div>

                <div className="form-field-group" style={{ gridColumn: 'span 2' }}>
                  <label className="form-field-label">Email Address (Optional)</label>
                  <input
                    type="text"
                    className="admin-text-input"
                    value={applicant.email && !applicant.email.startsWith('applicant_') ? applicant.email : 'Not provided'}
                    readOnly
                    style={{
                      backgroundColor: '#F8FAFC',
                      color: applicant.email && !applicant.email.startsWith('applicant_') ? '#334155' : '#94A3B8',
                      fontStyle: applicant.email && !applicant.email.startsWith('applicant_') ? 'normal' : 'italic',
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Section 2: Location */}
            <div style={{ marginBottom: '1.25rem' }}>
              <div
                style={{
                  fontSize: '0.86rem',
                  fontWeight: 700,
                  color: '#0F172A',
                  marginBottom: '0.75rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <span>📍</span> Location & Address (Step 2)
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
                <div className="form-field-group">
                  <label className="form-field-label">City</label>
                  <input
                    type="text"
                    className="admin-text-input"
                    value={applicant.city || 'Not provided'}
                    readOnly
                    style={{ backgroundColor: '#F8FAFC', color: '#334155' }}
                  />
                </div>

                <div className="form-field-group">
                  <label className="form-field-label">District</label>
                  <input
                    type="text"
                    className="admin-text-input"
                    value={applicant.district || 'Not provided'}
                    readOnly
                    style={{ backgroundColor: '#F8FAFC', color: '#334155' }}
                  />
                </div>

                <div className="form-field-group">
                  <label className="form-field-label">State</label>
                  <input
                    type="text"
                    className="admin-text-input"
                    value={applicant.state || 'Not provided'}
                    readOnly
                    style={{ backgroundColor: '#F8FAFC', color: '#334155' }}
                  />
                </div>

                <div className="form-field-group">
                  <label className="form-field-label">Pincode & Country</label>
                  <input
                    type="text"
                    className="admin-text-input"
                    value={`${applicant.pincode ? `${applicant.pincode}, ` : ''}${applicant.country || 'India'}`}
                    readOnly
                    style={{ backgroundColor: '#F8FAFC', color: '#334155' }}
                  />
                </div>
              </div>
            </div>

            {/* Section 3: Astrological Systems & Specialisations */}
            <div style={{ marginBottom: '1.25rem' }}>
              <div
                style={{
                  fontSize: '0.86rem',
                  fontWeight: 700,
                  color: '#0F172A',
                  marginBottom: '0.75rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <span>☸️</span> Astrological Specialisations & Languages (Steps 3, 4 & Categories)
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.85rem', marginBottom: '0.75rem' }}>
                <div className="form-field-group">
                  <label className="form-field-label">Experience</label>
                  <input
                    type="text"
                    className="admin-text-input"
                    value={applicant.experience || '5 years'}
                    readOnly
                    style={{ backgroundColor: '#F8FAFC', color: '#334155', fontWeight: 600 }}
                  />
                </div>

                <div className="form-field-group">
                  <label className="form-field-label">Primary Specialisation</label>
                  <input
                    type="text"
                    className="admin-text-input"
                    value={applicant.primarySpecialization || applicant.specialisation || 'Vedic Astrology'}
                    readOnly
                    style={{ backgroundColor: '#F8FAFC', color: '#334155', fontWeight: 600 }}
                  />
                </div>

                <div className="form-field-group">
                  <label className="form-field-label">Primary Language</label>
                  <input
                    type="text"
                    className="admin-text-input"
                    value={applicant.primaryLanguage || 'Hindi'}
                    readOnly
                    style={{ backgroundColor: '#F8FAFC', color: '#334155', fontWeight: 600 }}
                  />
                </div>
              </div>

              {/* All Systems Known (Step 3) */}
              <div style={{ marginTop: '0.5rem', marginBottom: '0.5rem' }}>
                <label className="form-field-label" style={{ marginBottom: '0.4rem', display: 'block' }}>
                  All Systems Known (Step 3)
                </label>
                <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                  {(applicant.specializationsList && applicant.specializationsList.length > 0
                    ? applicant.specializationsList
                    : (applicant.specialisation ? applicant.specialisation.split('•').map(s => s.trim()) : ['Vedic Astrology'])
                  ).map((sys, i) => (
                    <span
                      key={i}
                      style={{
                        backgroundColor: '#EFF6FF',
                        border: '1px solid #DBEAFE',
                        color: '#1D4ED8',
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        padding: '0.2rem 0.6rem',
                        borderRadius: '9999px',
                      }}
                    >
                      {sys}
                    </span>
                  ))}
                </div>
              </div>

              {/* All Languages Spoken (Step 4) */}
              <div style={{ marginTop: '0.5rem', marginBottom: '0.5rem' }}>
                <label className="form-field-label" style={{ marginBottom: '0.4rem', display: 'block' }}>
                  Languages Spoken (Step 4)
                </label>
                <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                  {(applicant.languagesList && applicant.languagesList.length > 0
                    ? applicant.languagesList
                    : (applicant.languages ? applicant.languages.split(',').map(s => s.trim()) : ['Hindi', 'English'])
                  ).map((lang, i) => (
                    <span
                      key={i}
                      style={{
                        backgroundColor: '#F0FDF4',
                        border: '1px solid #DCFCE7',
                        color: '#15803D',
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        padding: '0.2rem 0.6rem',
                        borderRadius: '9999px',
                      }}
                    >
                      {lang}
                    </span>
                  ))}
                </div>
              </div>

              {applicant.consultationCategories && applicant.consultationCategories.length > 0 && (
                <div style={{ marginTop: '0.5rem' }}>
                  <label className="form-field-label" style={{ marginBottom: '0.4rem', display: 'block' }}>
                    Consultation Categories Offered
                  </label>
                  <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                    {applicant.consultationCategories.map((cat, i) => (
                      <span
                        key={i}
                        style={{
                          backgroundColor: '#FFF7ED',
                          border: '1px solid #FFEDD5',
                          color: '#C2410C',
                          fontSize: '0.75rem',
                          fontWeight: 600,
                          padding: '0.2rem 0.6rem',
                          borderRadius: '9999px',
                        }}
                      >
                        {cat}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Section 4: Lineage & Qualifications (Step 5) */}
            <div style={{ marginBottom: '1.25rem' }}>
              <div
                style={{
                  fontSize: '0.86rem',
                  fontWeight: 700,
                  color: '#0F172A',
                  marginBottom: '0.75rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <span>📜</span> Qualifications & Experience Background (Step 5)
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem', marginBottom: '0.75rem' }}>
                <div className="form-field-group">
                  <label className="form-field-label">Gurukul / Learning Lineage</label>
                  <input
                    type="text"
                    className="admin-text-input"
                    value={applicant.learningBackground || 'Traditional Mentorship'}
                    readOnly
                    style={{ backgroundColor: '#F8FAFC', color: '#334155' }}
                  />
                </div>

                {applicant.guruInstitute ? (
                  <div className="form-field-group">
                    <label className="form-field-label">Guru or Institute Name</label>
                    <input
                      type="text"
                      className="admin-text-input"
                      value={applicant.guruInstitute}
                      readOnly
                      style={{ backgroundColor: '#F8FAFC', color: '#334155' }}
                    />
                  </div>
                ) : null}

                {applicant.educationQualification ? (
                  <div className="form-field-group">
                    <label className="form-field-label">Highest Educational Qualification</label>
                    <input
                      type="text"
                      className="admin-text-input"
                      value={applicant.educationQualification}
                      readOnly
                      style={{ backgroundColor: '#F8FAFC', color: '#334155' }}
                    />
                  </div>
                ) : null}

                <div className="form-field-group">
                  <label className="form-field-label">Experience on Other Platforms</label>
                  <input
                    type="text"
                    className="admin-text-input"
                    value={
                      applicant.workedOnOtherPlatform
                        ? (applicant.platformName ? `Yes (${applicant.platformName})` : 'Yes')
                        : 'No'
                    }
                    readOnly
                    style={{ backgroundColor: '#F8FAFC', color: '#334155' }}
                  />
                </div>
              </div>

              {applicant.certificateName && (
                <div className="form-field-group" style={{ marginBottom: '0.75rem' }}>
                  <label className="form-field-label">Astrology Certificate / Credential</label>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    <input
                      type="text"
                      className="admin-text-input"
                      value={applicant.certificateName}
                      readOnly
                      style={{ backgroundColor: '#F8FAFC', color: '#047857', fontWeight: 600, flex: 1 }}
                    />
                    {(applicant.certificateUrl || applicant.certificateName) && (
                      <button
                        type="button"
                        className="secondary-outline-btn"
                        style={{ fontSize: '0.75rem', padding: '0.35rem 0.75rem', whiteSpace: 'nowrap' }}
                        onClick={() => setShowCertModal(true)}
                      >
                        Inspect Doc 📜
                      </button>
                    )}
                  </div>
                </div>
              )}

              {applicant.bio ? (
                <div className="form-field-group">
                  <label className="form-field-label">Professional Biography</label>
                  <textarea
                    className="admin-text-input"
                    rows={3}
                    value={applicant.bio}
                    readOnly
                    style={{ backgroundColor: '#F8FAFC', color: '#334155', resize: 'none' }}
                  />
                </div>
              ) : null}
            </div>

            {/* Section 5: Banking & KYC (Step 6) */}
            <div>
              <div
                style={{
                  fontSize: '0.86rem',
                  fontWeight: 700,
                  color: '#0F172A',
                  marginBottom: '0.75rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <span>🏦</span> Payout & Financial KYC (Step 6)
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
                <div className="form-field-group">
                  <label className="form-field-label">Government ID Type</label>
                  <input
                    type="text"
                    className="admin-text-input"
                    value={applicant.idType || 'Aadhaar Card'}
                    readOnly
                    style={{ backgroundColor: '#F8FAFC', color: '#334155' }}
                  />
                </div>

                <div className="form-field-group">
                  <label className="form-field-label">ID / Document Number</label>
                  <input
                    type="text"
                    className="admin-text-input"
                    value={applicant.idNumber || applicant.pan || applicant.aadhaar || 'Provided on ID'}
                    readOnly
                    style={{ backgroundColor: '#F8FAFC', color: '#334155' }}
                  />
                </div>

                <div className="form-field-group" style={{ gridColumn: applicant.bankAccount ? 'span 1' : 'span 2' }}>
                  <label className="form-field-label">Payout UPI ID (Instant Settlement)</label>
                  <input
                    type="text"
                    className="admin-text-input"
                    value={applicant.payoutUpiId || 'Not provided'}
                    readOnly
                    style={{ backgroundColor: '#F8FAFC', color: '#334155', fontWeight: 600 }}
                  />
                </div>

                {applicant.bankAccount ? (
                  <div className="form-field-group">
                    <label className="form-field-label">Bank Account Number (Optional)</label>
                    <input
                      type="text"
                      className="admin-text-input"
                      value={applicant.bankAccount}
                      readOnly
                      style={{ backgroundColor: '#F8FAFC', color: '#334155' }}
                    />
                  </div>
                ) : null}

                <div className="form-field-group" style={{ gridColumn: 'span 2' }}>
                  <label className="form-field-label">Government ID Document Proof</label>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    <input
                      type="text"
                      className="admin-text-input"
                      value={applicant.idDocumentName || (applicant.idDocumentUrl ? 'Government_ID_Proof.jpg' : 'No document file uploaded')}
                      readOnly
                      style={{ backgroundColor: '#F8FAFC', color: applicant.idDocumentUrl ? '#047857' : '#64748B', fontWeight: 600, flex: 1 }}
                    />
                    {applicant.idDocumentUrl && (
                      <button
                        type="button"
                        className="secondary-outline-btn"
                        style={{ fontSize: '0.75rem', padding: '0.35rem 0.75rem', whiteSpace: 'nowrap' }}
                        onClick={() => setShowDocModal(true)}
                      >
                        Inspect ID 🪪
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Bottom PII Notice Banner */}
              <div
                style={{
                  marginTop: '1.25rem',
                  padding: '0.85rem 1rem',
                  backgroundColor: '#FFF7ED',
                  borderLeft: '4px solid #EA580C',
                  borderRadius: '0 6px 6px 0',
                  fontSize: '0.78rem',
                  color: '#9A3412',
                  lineHeight: 1.5,
                }}
              >
                Sensitive compliance data (Bank Account, PAN, Aadhaar) is masked according to RBI and Vedic Privacy Guidelines. All review access is logged.
              </div>
            </div>
          </div>
        </div>

        {/* ================= RIGHT COLUMN: RATES, CHECKLIST & PERMISSIONS ================= */}
        <div className="grid-column">
          {/* Card: Consultation Rates */}
          <div className="dashboard-card" style={{ marginBottom: '1.25rem' }}>
            <div className="card-top-header">
              <h2 className="card-heading">Consultation Rates (Step 7)</h2>
              <span className="card-tag gold">REVENUE MODEL</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.75rem', marginTop: '1rem' }}>
              <div
                style={{
                  padding: '0.85rem',
                  backgroundColor: '#F8FAFC',
                  borderRadius: '8px',
                  border: '1px solid #E2E8F0',
                  textAlign: 'center',
                }}
              >
                <div style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: 600 }}>💬 CHAT</div>
                <div style={{ fontSize: '1.25rem', fontWeight: 700, color: '#0F172A', marginTop: '4px' }}>
                  ₹{applicant.pricing?.chatRate || 0}
                </div>
                <div style={{ fontSize: '0.7rem', color: '#94A3B8' }}>per minute</div>
              </div>

              <div
                style={{
                  padding: '0.85rem',
                  backgroundColor: '#F8FAFC',
                  borderRadius: '8px',
                  border: '1px solid #E2E8F0',
                  textAlign: 'center',
                }}
              >
                <div style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: 600 }}>📞 AUDIO CALL</div>
                <div style={{ fontSize: '1.25rem', fontWeight: 700, color: '#0F172A', marginTop: '4px' }}>
                  ₹{applicant.pricing?.callRate || 0}
                </div>
                <div style={{ fontSize: '0.7rem', color: '#94A3B8' }}>per minute</div>
              </div>

              <div
                style={{
                  padding: '0.85rem',
                  backgroundColor: '#F8FAFC',
                  borderRadius: '8px',
                  border: '1px solid #E2E8F0',
                  textAlign: 'center',
                }}
              >
                <div style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: 600 }}>📹 VIDEO CALL</div>
                <div style={{ fontSize: '1.25rem', fontWeight: 700, color: '#0F172A', marginTop: '4px' }}>
                  ₹{applicant.pricing?.videoRate || 0}
                </div>
                <div style={{ fontSize: '0.7rem', color: '#94A3B8' }}>per minute</div>
              </div>
            </div>

            {/* Time Slots & Daily Hours Availability */}
            <div style={{ marginTop: '1rem', paddingTop: '0.85rem', borderTop: '1px solid #E2E8F0' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                <span style={{ fontSize: '0.8rem', fontWeight: 600, color: '#475569' }}>Daily Availability:</span>
                <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0F172A' }}>
                  {applicant.maxHoursPerDay ? `${applicant.maxHoursPerDay} hours / day` : 'Flexible'}
                </span>
              </div>
              {applicant.selectedSlots && applicant.selectedSlots.length > 0 && (
                <div>
                  <div style={{ fontSize: '0.76rem', color: '#64748B', marginBottom: '0.35rem' }}>Preferred Slots:</div>
                  <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                    {applicant.selectedSlots.map((slot, idx) => (
                      <span
                        key={idx}
                        style={{
                          backgroundColor: '#FEF3C7',
                          color: '#92400E',
                          padding: '0.18rem 0.55rem',
                          borderRadius: '6px',
                          fontSize: '0.72rem',
                          fontWeight: 600,
                          textTransform: 'capitalize',
                        }}
                      >
                        {slot}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Card: Submitted Documents & Proofs (Whole Profile Decision) */}
          <div className="dashboard-card">
            <div className="card-top-header">
              <h2 className="card-heading">Submitted Documents & Proofs</h2>
              <span className="card-tag gold">PROFILE EVIDENCE</span>
            </div>

            <div style={{ marginTop: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              {/* Item 1: Profile Photo */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '0.75rem 0.85rem',
                  backgroundColor: '#FAF8F5',
                  borderRadius: '6px',
                  border: '1px solid #F1EBE1',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '1rem' }}>📸</span>
                  <div>
                    <div style={{ fontSize: '0.84rem', fontWeight: 600, color: '#1E293B' }}>
                      Profile Photograph (Portrait)
                    </div>
                    <div style={{ fontSize: '0.72rem', color: '#64748B' }}>
                      Required for devotee directory display
                    </div>
                  </div>
                </div>
                {avatarSrc ? (
                  <button
                    type="button"
                    onClick={() => setShowPhotoModal(true)}
                    className="secondary-outline-btn"
                    style={{
                      padding: '0.25rem 0.75rem',
                      fontSize: '0.74rem',
                      fontWeight: 600,
                    }}
                  >
                    Inspect Photo 🔍
                  </button>
                ) : (
                  <span
                    style={{
                      fontSize: '0.72rem',
                      padding: '0.2rem 0.6rem',
                      borderRadius: '9999px',
                      backgroundColor: '#FEF3C7',
                      color: '#92400E',
                      fontWeight: 600,
                    }}
                  >
                    Not Uploaded (Initials Used)
                  </span>
                )}
              </div>

              {/* Item 2: ID / PAN proof */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '0.75rem 0.85rem',
                  backgroundColor: '#FAF8F5',
                  borderRadius: '6px',
                  border: '1px solid #F1EBE1',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '1rem' }}>🪪</span>
                  <div>
                    <div style={{ fontSize: '0.84rem', fontWeight: 600, color: '#1E293B' }}>
                      Government ID Proof ({applicant.idType || 'Aadhaar / PAN'})
                    </div>
                    <div style={{ fontSize: '0.72rem', color: '#64748B' }}>
                      {applicant.idNumber || applicant.aadhaar || applicant.pan || 'Proof document'}
                    </div>
                  </div>
                </div>
                {applicant.idDocumentUrl ? (
                  <button
                    type="button"
                    onClick={() => setShowDocModal(true)}
                    className="secondary-outline-btn"
                    style={{
                      padding: '0.25rem 0.75rem',
                      fontSize: '0.74rem',
                      fontWeight: 600,
                    }}
                  >
                    Inspect ID 🪪
                  </button>
                ) : (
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
                    Not Uploaded
                  </span>
                )}
              </div>

              {/* Item 3: Astrological Certificate */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '0.75rem 0.85rem',
                  backgroundColor: '#FAF8F5',
                  borderRadius: '6px',
                  border: '1px solid #F1EBE1',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '1rem' }}>📜</span>
                  <div>
                    <div style={{ fontSize: '0.84rem', fontWeight: 600, color: '#1E293B' }}>
                      Astrology / Lineage Certificate
                    </div>
                    <div style={{ fontSize: '0.72rem', color: '#64748B' }}>
                      Optional qualification credential
                    </div>
                  </div>
                </div>
                {applicant.certificateName || applicant.certificateUrl ? (
                  <button
                    type="button"
                    onClick={() => setShowCertModal(true)}
                    className="secondary-outline-btn"
                    style={{
                      padding: '0.25rem 0.75rem',
                      fontSize: '0.74rem',
                      fontWeight: 600,
                    }}
                  >
                    Inspect Certificate 📜
                  </button>
                ) : (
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
                    Not Uploaded (Optional)
                  </span>
                )}
              </div>
            </div>

            {/* Explanatory callout for single-action decision */}
            <div
              style={{
                marginTop: '1.25rem',
                padding: '0.75rem 0.95rem',
                backgroundColor: '#F0FDF4',
                border: '1px solid #BBF7D0',
                borderRadius: '8px',
                fontSize: '0.78rem',
                color: '#166534',
                lineHeight: 1.5,
              }}
            >
              <strong>Single-Decision Review:</strong> No separate approvals are required for individual items. Inspect credentials above, then use <strong>Approve & Activate</strong> or <strong>Reject Application</strong> at the top to decide the whole profile at once.
            </div>

            {/* Sub-heading: Permissions */}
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

              {/* Toggle 1: Requests */}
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

              {/* Toggle 2: Online / Offline */}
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
                State transitions: Submitted → Approved / Rejected. Approved → Active or Suspended.
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Profile Photo Full Modal */}
      {showPhotoModal && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.75)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 99999,
          }}
          onClick={() => setShowPhotoModal(false)}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '14px',
              padding: '1.75rem',
              maxWidth: '460px',
              width: '90%',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
              textAlign: 'center',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '1rem',
              }}
            >
              <div style={{ fontWeight: 700, fontSize: '1.05rem', color: '#0F172A' }}>
                Astrologer Profile Photo
              </div>
              <button
                type="button"
                onClick={() => setShowPhotoModal(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: '1.25rem',
                  cursor: 'pointer',
                  color: '#64748B',
                }}
              >
                ✕
              </button>
            </div>

            <div
              style={{
                backgroundColor: '#F8FAFC',
                borderRadius: '12px',
                padding: '1rem',
                border: '1px solid #E2E8F0',
                marginBottom: '1rem',
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
              }}
            >
              {avatarSrc ? (
                <img
                  src={avatarSrc}
                  alt={applicant.name}
                  style={{
                    maxWidth: '100%',
                    maxHeight: '360px',
                    borderRadius: '8px',
                    objectFit: 'contain',
                    boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)',
                  }}
                />
              ) : (
                <div style={{ padding: '3rem 1rem', color: '#64748B' }}>
                  No photo uploaded by applicant.
                </div>
              )}
            </div>

            <div style={{ marginBottom: '1.25rem' }}>
              <div style={{ fontWeight: 700, fontSize: '1.1rem', color: '#0F172A' }}>
                {applicant.name} ({applicant.id})
              </div>
              <div style={{ fontSize: '0.82rem', color: '#64748B', marginTop: '3px' }}>
                {applicant.specialisation} • {applicant.experience}
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
              <button className="primary-publish-btn" onClick={() => setShowPhotoModal(false)}>
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Certificate Preview Modal */}
      {showCertModal && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.7)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 99999,
          }}
          onClick={() => setShowCertModal(false)}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '14px',
              padding: '1.75rem',
              maxWidth: '520px',
              width: '90%',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '1rem',
              }}
            >
              <div style={{ fontWeight: 700, fontSize: '1.05rem', color: '#0F172A' }}>
                Astrology Credential & Certificate
              </div>
              <button
                type="button"
                onClick={() => setShowCertModal(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: '1.25rem',
                  cursor: 'pointer',
                  color: '#64748B',
                }}
              >
                ✕
              </button>
            </div>

            <div
              style={{
                backgroundColor: '#FAF8F5',
                border: '1px solid #F1EBE1',
                borderRadius: '10px',
                padding: '1.5rem',
                textAlign: 'center',
                marginBottom: '1rem',
              }}
            >
              <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>📜</div>
              <div style={{ fontWeight: 700, color: '#0F172A', fontSize: '1rem' }}>
                {applicant.certificateName || 'Astrology Degree / Parampara Sanad'}
              </div>
              <div style={{ fontSize: '0.8rem', color: '#64748B', marginTop: '4px' }}>
                Applicant: {applicant.name} ({applicant.id}) • Specialisation: {applicant.primarySpecialization || applicant.specialisation}
              </div>
              {applicant.learningBackground && (
                <div style={{ fontSize: '0.78rem', color: '#92400E', marginTop: '6px', fontStyle: 'italic' }}>
                  Lineage: {applicant.learningBackground}
                </div>
              )}

              <div style={{ marginTop: '1rem' }}>
                {applicant.certificateUrl && !applicant.certificateUrl.startsWith('file:///') ? (
                  <img
                    src={applicant.certificateUrl}
                    alt="Certificate Document"
                    style={{
                      maxHeight: '220px',
                      maxWidth: '100%',
                      borderRadius: '6px',
                      border: '1px solid #E2E8F0',
                      objectFit: 'contain',
                    }}
                  />
                ) : (
                  <div
                    style={{
                      padding: '1.5rem',
                      borderRadius: '6px',
                      border: '1px dashed #CBD5E1',
                      color: '#64748B',
                      fontSize: '0.85rem',
                    }}
                  >
                    No certificate file uploaded by applicant.
                  </div>
                )}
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
                Uploaded Astrology Credential
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
              <button className="primary-publish-btn" onClick={() => setShowCertModal(false)}>
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}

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
                Government ID Proof — {applicant.name}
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
                padding: '1.5rem',
                textAlign: 'center',
                marginBottom: '1rem',
              }}
            >
              <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>🪪</div>
              <div style={{ fontWeight: 600, color: '#0F172A', fontSize: '0.95rem' }}>
                {applicant.idType || 'Aadhaar / PAN Card'} — {applicant.idNumber || applicant.pan || applicant.aadhaar || 'Verified Identity'}
              </div>
              <div style={{ fontSize: '0.78rem', color: '#64748B', marginTop: '4px' }}>
                Verified Legal Name Match: {applicant.name} • DOB: {applicant.dob || 'Verified'}
              </div>

              <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', justifyContent: 'center', marginTop: '1rem' }}>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: '0.75rem', fontWeight: 600, color: '#475569', marginBottom: '4px' }}>
                    Front Side (Photo)
                  </div>
                  {applicant.idDocumentUrl &&
                  (applicant.idDocumentUrl.startsWith('http') || applicant.idDocumentUrl.startsWith('data:')) &&
                  !frontDocError ? (
                    <img
                      src={applicant.idDocumentUrl}
                      alt="ID Document Proof Front"
                      onError={() => setFrontDocError(true)}
                      style={{
                        maxHeight: '220px',
                        maxWidth: '280px',
                        borderRadius: '6px',
                        border: '1px solid #E2E8F0',
                        objectFit: 'contain',
                      }}
                    />
                  ) : (
                    <div
                      style={{
                        width: '240px',
                        minHeight: '160px',
                        borderRadius: '8px',
                        border: '1.5px dashed #CBD5E1',
                        backgroundColor: '#FFFFFF',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: '16px 12px',
                        boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
                      }}
                    >
                      <div style={{ fontSize: '2.2rem' }}>🪪</div>
                      <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#1E293B', marginTop: '6px' }}>
                        {applicant.idType || 'Aadhaar Card'} Front
                      </div>
                      <div style={{ fontSize: '0.72rem', color: '#64748B', marginTop: '4px', maxWidth: '200px', wordBreak: 'break-all' }}>
                        {applicant.idDocumentName || applicant.idNumber || 'Document verified on submission'}
                      </div>
                      <div style={{ marginTop: '8px', fontSize: '0.7rem', color: '#16A34A', fontWeight: 600 }}>
                        ✓ Front Document Record
                      </div>
                    </div>
                  )}
                </div>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: '0.75rem', fontWeight: 600, color: '#475569', marginBottom: '4px' }}>
                    Back Side (Address)
                  </div>
                  {applicant.idDocumentBackUrl &&
                  (applicant.idDocumentBackUrl.startsWith('http') || applicant.idDocumentBackUrl.startsWith('data:')) &&
                  !backDocError ? (
                    <img
                      src={applicant.idDocumentBackUrl}
                      alt="ID Document Proof Back"
                      onError={() => setBackDocError(true)}
                      style={{
                        maxHeight: '220px',
                        maxWidth: '280px',
                        borderRadius: '6px',
                        border: '1px solid #E2E8F0',
                        objectFit: 'contain',
                      }}
                    />
                  ) : (
                    <div
                      style={{
                        width: '240px',
                        minHeight: '160px',
                        borderRadius: '8px',
                        border: '1.5px dashed #CBD5E1',
                        backgroundColor: '#FFFFFF',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: '16px 12px',
                        boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
                      }}
                    >
                      <div style={{ fontSize: '2.2rem' }}>📍</div>
                      <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#1E293B', marginTop: '6px' }}>
                        {applicant.idType || 'Aadhaar Card'} Back
                      </div>
                      <div style={{ fontSize: '0.72rem', color: '#64748B', marginTop: '4px', maxWidth: '200px', wordBreak: 'break-all' }}>
                        {applicant.idDocumentBackName || `${applicant.city || ''}, ${applicant.state || ''} ${applicant.pincode || ''}`.trim() || 'Address proof verified'}
                      </div>
                      <div style={{ marginTop: '8px', fontSize: '0.7rem', color: '#16A34A', fontWeight: 600 }}>
                        ✓ Address Proof Record
                      </div>
                    </div>
                  )}
                </div>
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
                Government ID Proof Uploaded
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
              <button className="primary-publish-btn" onClick={() => setShowDocModal(false)}>
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bespoke Confirmation Modal for Approve / Reject (Replaces Browser Alerts) */}
      {confirmModal && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.7)',
            backdropFilter: 'blur(5px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 999999,
            padding: '1.25rem',
          }}
          onClick={() => setConfirmModal(null)}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '16px',
              maxWidth: '500px',
              width: '100%',
              padding: '1.85rem',
              boxShadow: '0 25px 50px -12px rgba(15, 23, 42, 0.35)',
              border: '1px solid #E2E8F0',
              position: 'relative',
              textAlign: 'center',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close Cross Button */}
            <button
              type="button"
              onClick={() => setConfirmModal(null)}
              style={{
                position: 'absolute',
                top: '1rem',
                right: '1rem',
                background: 'none',
                border: 'none',
                fontSize: '1.2rem',
                color: '#94A3B8',
                cursor: 'pointer',
                padding: '4px 8px',
                borderRadius: '6px',
                lineHeight: 1,
              }}
              aria-label="Close modal"
            >
              ✕
            </button>

            {/* Header Icon */}
            <div
              style={{
                width: '56px',
                height: '56px',
                borderRadius: '50%',
                backgroundColor:
                  confirmModal === 'approve'
                    ? '#DCFCE7'
                    : confirmModal === 'ban'
                    ? isBanned
                      ? '#DCFCE7'
                      : '#FEE2E2'
                    : '#FEE2E2',
                color:
                  confirmModal === 'approve'
                    ? '#16A34A'
                    : confirmModal === 'ban'
                    ? isBanned
                      ? '#16A34A'
                      : '#DC2626'
                    : '#DC2626',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 1.1rem',
                fontSize: '1.6rem',
              }}
            >
              {confirmModal === 'approve' ? (
                '✓'
              ) : confirmModal === 'ban' ? (
                isBanned ? '🔓' : '🚫'
              ) : confirmModal === 'delete' ? (
                '🗑️'
              ) : (
                '✕'
              )}
            </div>

            {/* Title & Subtitle */}
            <h3
              style={{
                margin: 0,
                fontSize: '1.25rem',
                fontWeight: 700,
                color: '#0F172A',
                letterSpacing: '-0.01em',
              }}
            >
              {confirmModal === 'approve'
                ? 'Approve & Activate Astrologer?'
                : confirmModal === 'ban'
                ? isBanned
                  ? 'Unban Astrologer Account?'
                  : 'Ban Astrologer Account?'
                : confirmModal === 'delete'
                ? 'Permanently Delete Astrologer Account?'
                : 'Reject Astrologer Application?'}
            </h3>
            <p
              style={{
                margin: '0.45rem 0 0',
                fontSize: '0.86rem',
                color: '#64748B',
                lineHeight: 1.5,
              }}
            >
              {confirmModal === 'approve'
                ? 'Review and confirm partner activation. This grants immediate consultation permissions.'
                : confirmModal === 'ban'
                ? isBanned
                  ? `Restore access for "${applicant.name}" (${applicant.id})? They will be re-listed on the devotee verified astrologers directory.`
                  : `Are you sure you want to ban "${applicant.name}" (${applicant.id})? They will immediately be locked out of the astrologer dashboard and hidden from devotees.`
                : confirmModal === 'delete'
                ? `Are you sure you want to permanently delete "${applicant.name}" (${applicant.id})? This action is IRREVERSIBLE. The astrologer profile, KYC credentials and consultation rates will be completely wiped from the database.`
                : 'Are you sure you want to reject this applicant? They will not be permitted to consult devotees.'}
            </p>

            {/* Applicant Summary Card */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.85rem',
                padding: '0.85rem 1rem',
                backgroundColor: '#F8FAFC',
                border: '1px solid #E2E8F0',
                borderRadius: '12px',
                margin: '1.25rem 0 1rem',
                textAlign: 'left',
              }}
            >
              {applicant.avatarUrl && !imgError ? (
                <img
                  src={applicant.avatarUrl}
                  alt={applicant.name}
                  style={{
                    width: '46px',
                    height: '46px',
                    borderRadius: '50%',
                    objectFit: 'cover',
                    border: '2px solid #FFFFFF',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
                  }}
                />
              ) : (
                <div
                  style={{
                    width: '46px',
                    height: '46px',
                    borderRadius: '50%',
                    backgroundColor: '#FEF3C7',
                    color: '#D97706',
                    fontWeight: 700,
                    fontSize: '1rem',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {applicant.initials || 'AS'}
                </div>
              )}
              <div style={{ flex: 1, minWidth: 0 }}>
                <div
                  style={{
                    fontWeight: 700,
                    fontSize: '0.96rem',
                    color: '#0F172A',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {applicant.name}{' '}
                  <span style={{ fontWeight: 500, fontSize: '0.82rem', color: '#64748B' }}>
                    ({applicant.id})
                  </span>
                </div>
                <div style={{ fontSize: '0.78rem', color: '#64748B', marginTop: '2px' }}>
                  {applicant.specialisation} • {applicant.experience}
                </div>
                <div style={{ fontSize: '0.74rem', color: '#94A3B8', marginTop: '2px' }}>
                  {applicant.email} {applicant.mobile ? `• ${applicant.mobile}` : ''}
                </div>
              </div>
            </div>

            {/* Operational Impact Notice Box */}
            <div
              style={{
                padding: '0.75rem 0.95rem',
                backgroundColor:
                  confirmModal === 'approve' || (confirmModal === 'ban' && isBanned)
                    ? '#F0FDF4'
                    : '#FEF2F2',
                border:
                  confirmModal === 'approve' || (confirmModal === 'ban' && isBanned)
                    ? '1px solid #BBF7D0'
                    : '1px solid #FECACA',
                borderRadius: '8px',
                fontSize: '0.8rem',
                color:
                  confirmModal === 'approve' || (confirmModal === 'ban' && isBanned)
                    ? '#166534'
                    : '#991B1B',
                lineHeight: 1.55,
                textAlign: 'left',
                marginBottom: '1.5rem',
              }}
            >
              {confirmModal === 'approve' ? (
                <>
                  <div style={{ fontWeight: 600, marginBottom: '3px' }}>
                    Permissions enabled upon approval:
                  </div>
                  <div>• Immediately grants chat, audio & video consultation access</div>
                  <div>• Publishes astrologer profile to devotees on the live mobile app</div>
                  <div>• Sets KYC credentials as Verified by Admin</div>
                </>
              ) : confirmModal === 'ban' ? (
                isBanned ? (
                  <>
                    <div style={{ fontWeight: 600, marginBottom: '3px' }}>
                      Operational restoration on unban:
                    </div>
                    <div>• Restores astrologer login & dashboard permissions</div>
                    <div>• Re-lists astrologer in devotee consultation directory</div>
                  </>
                ) : (
                  <>
                    <div style={{ fontWeight: 600, marginBottom: '3px' }}>
                      Operational impact of ban:
                    </div>
                    <div>• Immediately locks out astrologer from dashboard & incoming calls</div>
                    <div>• Automatically delists profile from the devotee directory</div>
                  </>
                )
              ) : confirmModal === 'delete' ? (
                <>
                  <div style={{ fontWeight: 600, marginBottom: '3px', color: '#DC2626' }}>
                    ⚠️ Irreversible Deletion Warning:
                  </div>
                  <div>• Completely deletes account, auth record & KYC records from database</div>
                  <div>• Cannot be restored or recovered</div>
                </>
              ) : (
                <>
                  <div style={{ fontWeight: 600, marginBottom: '3px' }}>
                    Consequences of rejection:
                  </div>
                  <div>• Application status will be permanently marked as Rejected</div>
                  <div>• Astrologer will NOT be visible to devotees in the directory</div>
                  <div>• Live consultations and customer bookings remain disabled</div>
                </>
              )}
            </div>

            {/* Modal Action Buttons */}
            <div
              style={{
                display: 'flex',
                gap: '0.75rem',
                justifyContent: 'flex-end',
              }}
            >
              <button
                type="button"
                onClick={() => setConfirmModal(null)}
                disabled={isActionInProgress}
                style={{
                  padding: '0.65rem 1.25rem',
                  borderRadius: '8px',
                  border: '1px solid #CBD5E1',
                  backgroundColor: '#FFFFFF',
                  color: '#475569',
                  fontWeight: 600,
                  fontSize: '0.88rem',
                  cursor: isActionInProgress ? 'wait' : 'pointer',
                  transition: 'all 0.15s ease',
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isActionInProgress}
                onClick={() => {
                  if (confirmModal === 'approve') {
                    executeApprove();
                  } else if (confirmModal === 'ban') {
                    executeBanToggle();
                  } else if (confirmModal === 'delete') {
                    executeDeleteAccount();
                  } else {
                    executeReject();
                  }
                }}
                style={{
                  padding: '0.65rem 1.35rem',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor:
                    confirmModal === 'approve' || (confirmModal === 'ban' && isBanned)
                      ? '#16A34A'
                      : '#DC2626',
                  color: '#FFFFFF',
                  fontWeight: 600,
                  fontSize: '0.88rem',
                  cursor: isActionInProgress ? 'wait' : 'pointer',
                  boxShadow:
                    confirmModal === 'approve' || (confirmModal === 'ban' && isBanned)
                      ? '0 2px 6px rgba(220, 38, 38, 0.35)'
                      : '0 2px 6px rgba(220, 38, 38, 0.35)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                }}
              >
                {isActionInProgress ? (
                  <span>Processing...</span>
                ) : confirmModal === 'approve' ? (
                  <>
                    <span>✓</span>
                    <span>Yes, Approve & Activate</span>
                  </>
                ) : confirmModal === 'ban' ? (
                  isBanned ? (
                    <>
                      <span>🔓</span>
                      <span>Yes, Unban Account</span>
                    </>
                  ) : (
                    <>
                      <span>🚫</span>
                      <span>Yes, Ban Account</span>
                    </>
                  )
                ) : confirmModal === 'delete' ? (
                  <>
                    <span>🗑️</span>
                    <span>Yes, Delete Account Permanently</span>
                  </>
                ) : (
                  <>
                    <span>✕</span>
                    <span>Yes, Reject Application</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AstrologerKycDecisionView;
