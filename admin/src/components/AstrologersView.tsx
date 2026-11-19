import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import AstrologerKycDecisionView, { AstrologerApplicant } from './AstrologerKycDecisionView';
import { getAdminAstrologers, verifyAdminAstrologer, deleteAdminAstrologer } from '../api/client';
import { Skeleton, MetricsCardsSkeleton, TableSkeleton } from './common/Skeleton';

export const DEFAULT_APPLICANTS: AstrologerApplicant[] = [
  {
    id: 'AS-1042',
    name: 'Arya Sharma',
    displayName: 'Acharya Arya Sharma',
    initials: 'AR',
    avatarUrl: '',
    dob: '14/08/1988',
    gender: 'Male',
    city: 'Varanasi',
    state: 'Uttar Pradesh',
    country: 'India',
    pincode: '221001',
    email: 'arya.sharma@rudhvi.in',
    mobile: '+91 98765 42810',
    specialisation: 'Vedic • Tarot',
    primarySpecialization: 'Vedic Astrology',
    experience: '8 years',
    languages: 'Hindi, English',
    primaryLanguage: 'Hindi',
    consultationCategories: ['Kundli & Horoscope', 'Career & Job', 'Love & Marriage'],
    learningBackground: 'Shri Kashi Vishwanath Gurukul traditional Jyotish Ratna lineage',
    bio: 'Practicing Vedic astrologer with over 8 years of experience guiding devotees in kundli matching, career decisions and gemstones.',
    pricing: { chatRate: 25, callRate: 35, videoRate: 50 },
    payoutUpiId: 'aryasharma@okaxis',
    kycStatus: 'Uploaded',
    bankDetail: '•••• 4821',
    applicationStatus: 'Submitted',
    pan: 'AXXXX6421Q',
    aadhaar: 'XXXX-XXXX-4830',
    idType: 'Aadhaar Card',
    idNumber: 'XXXX-XXXX-4830',
    accountHolder: 'Arya Sharma',
    bankAccount: 'XXXXXX4821',
    ifsc: 'SBIN0XXXXXX',
    verifiedIdentity: 'Pending manual check',
    actionLabel: 'Review →',
  },
  {
    id: 'AS-1038',
    name: 'Nisha Kapoor',
    displayName: 'Dr. Nisha Kapoor',
    initials: 'NK',
    avatarUrl: '',
    dob: '22/11/1985',
    gender: 'Female',
    city: 'New Delhi',
    state: 'Delhi',
    country: 'India',
    pincode: '110001',
    email: 'nisha.kapoor@rudhvi.in',
    mobile: '+91 98765 55092',
    specialisation: 'Vedic • Numerology',
    primarySpecialization: 'Numerology',
    experience: '11 years',
    languages: 'Hindi, Punjabi',
    primaryLanguage: 'Hindi',
    consultationCategories: ['Business & Financial', 'Family & Children', 'Matchmaking'],
    learningBackground: 'Bharatiya Vidya Bhavan certified Jyotish Acharya',
    bio: 'Specialist in numerology, birth chart analysis, and remedies for personal and professional growth.',
    pricing: { chatRate: 30, callRate: 40, videoRate: 60 },
    payoutUpiId: 'nishakapoor@okhdfcbank',
    kycStatus: 'Rejected',
    bankDetail: '•••• 5509',
    applicationStatus: 'Rejected',
    pan: 'BXXXX8921P',
    aadhaar: 'XXXX-XXXX-5509',
    idType: 'PAN Card',
    idNumber: 'BXXXX8921P',
    accountHolder: 'Nisha Kapoor',
    bankAccount: 'XXXXXX5509',
    ifsc: 'HDFC0XXXXXX',
    verifiedIdentity: 'Application declined by Compliance',
    actionLabel: 'Inspect →',
  },
  {
    id: 'AS-1027',
    name: 'Sameer Bhat',
    displayName: 'Sameer Bhat',
    initials: 'SB',
    avatarUrl: '',
    dob: '05/03/1992',
    gender: 'Male',
    city: 'Haridwar',
    state: 'Uttarakhand',
    country: 'India',
    pincode: '249401',
    email: 'sameer.bhat@rudhvi.in',
    mobile: '+91 98765 90831',
    specialisation: 'Palmistry • Vedic',
    primarySpecialization: 'Palmistry',
    experience: '5 years',
    languages: 'Hindi, English, Kashmiri',
    primaryLanguage: 'Hindi',
    consultationCategories: ['Health & Wellness', 'Career & Job'],
    learningBackground: 'Family parampara lineage and Dev Sanskriti Vishwavidyalaya',
    bio: 'Expert in Hastarekha (Palmistry) combined with Vedic dasha calculations for practical remedies.',
    pricing: { chatRate: 20, callRate: 30, videoRate: 45 },
    payoutUpiId: 'sameerbhat@icici',
    kycStatus: 'Uploaded',
    bankDetail: '•••• 9083',
    applicationStatus: 'Submitted',
    pan: 'CXXXX1027M',
    aadhaar: 'XXXX-XXXX-9083',
    idType: 'Aadhaar Card',
    idNumber: 'XXXX-XXXX-9083',
    accountHolder: 'Sameer Bhat',
    bankAccount: 'XXXXXX9083',
    ifsc: 'ICIC0XXXXXX',
    verifiedIdentity: 'Pending manual check',
    actionLabel: 'Review →',
  },
  {
    id: 'AS-1024',
    name: 'Meera Patel',
    displayName: 'Acharya Meera Patel',
    initials: 'MP',
    avatarUrl: '',
    dob: '12/06/1989',
    gender: 'Female',
    city: 'Ahmedabad',
    state: 'Gujarat',
    country: 'India',
    pincode: '380001',
    email: 'meera.patel@rudhvi.in',
    mobile: '+91 98765 34061',
    specialisation: 'Tarot • Vastu',
    primarySpecialization: 'Vastu Shastra',
    experience: '7 years',
    languages: 'Gujarati, Hindi, English',
    primaryLanguage: 'Gujarati',
    consultationCategories: ['Home & Vastu', 'Love & Relationships'],
    learningBackground: 'Gujarat Vidyapith traditional certification',
    bio: 'Vastu consultant and intuitive tarot practitioner guiding modern homes and enterprises.',
    pricing: { chatRate: 28, callRate: 38, videoRate: 55 },
    payoutUpiId: 'meerapatel@axisbank',
    kycStatus: 'Uploaded',
    bankDetail: '•••• 3406',
    applicationStatus: 'Submitted',
    pan: 'DXXXX3406K',
    aadhaar: 'XXXX-XXXX-3406',
    idType: 'Aadhaar Card',
    idNumber: 'XXXX-XXXX-3406',
    accountHolder: 'Meera Patel',
    bankAccount: 'XXXXXX3406',
    ifsc: 'UTIB0XXXXXX',
    verifiedIdentity: 'Pending manual check',
    actionLabel: 'Review →',
  },
  {
    id: 'AS-1018',
    name: 'Ravi Gupta',
    displayName: 'Pt. Ravi Gupta',
    initials: 'RG',
    avatarUrl: '',
    dob: '19/07/1979',
    gender: 'Male',
    city: 'Ujjain',
    state: 'Madhya Pradesh',
    country: 'India',
    pincode: '456001',
    email: 'ravi.gupta@rudhvi.in',
    mobile: '+91 98765 77142',
    specialisation: 'Vedic astrology',
    primarySpecialization: 'Vedic Astrology',
    experience: '14 years',
    languages: 'Hindi, Sanskrit, English',
    primaryLanguage: 'Hindi',
    consultationCategories: ['Kundli & Horoscope', 'Graha Shanti & Pujas', 'Matchmaking'],
    learningBackground: 'Maharshi Panini Sanskrit Evam Vedic Vishwavidyalaya',
    bio: 'Senior Vedic astrologer with over 14 years of consultation expertise in planetary alignments and sacred Vedic rituals.',
    pricing: { chatRate: 35, callRate: 50, videoRate: 75 },
    payoutUpiId: 'ravigupta@pnb',
    kycStatus: 'Verified',
    bankDetail: '•••• 7714',
    applicationStatus: 'Approved',
    pan: 'EXXXX7714R',
    aadhaar: 'XXXX-XXXX-7714',
    idType: 'PAN Card',
    idNumber: 'EXXXX7714R',
    accountHolder: 'Ravi Gupta',
    bankAccount: 'XXXXXX7714',
    ifsc: 'PUNB0XXXXXX',
    verifiedIdentity: 'Verified by Compliance Team',
    actionLabel: 'Manage →',
  },
];

export const AstrologersView: React.FC = () => {
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [selectedApplicant, setSelectedApplicant] = useState<AstrologerApplicant | null>(null);
  const [activeFilter, setActiveFilter] = useState<'All' | 'Pending' | 'Approved' | 'Suspended' | 'Banned'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [banConfirmApplicant, setBanConfirmApplicant] = useState<AstrologerApplicant | null>(null);
  const [deleteConfirmApplicant, setDeleteConfirmApplicant] = useState<AstrologerApplicant | null>(null);
  const [isBanningApplicant, setIsBanningApplicant] = useState(false);
  const [isDeletingApplicant, setIsDeletingApplicant] = useState(false);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const [metrics, setMetrics] = useState({
    submitted: 0,
    actionRequired: 0,
    approvedActive: 0,
    suspended: 0,
    banned: 0,
  });

  const [applicants, setApplicants] = useState<AstrologerApplicant[]>(DEFAULT_APPLICANTS);

  useEffect(() => {
    async function loadAstrologers() {
      try {
        const res = await getAdminAstrologers();
        if (res?.data?.applicants && Array.isArray(res.data.applicants) && res.data.applicants.length > 0) {
          setApplicants(res.data.applicants);
        } else {
          setApplicants(DEFAULT_APPLICANTS);
        }
        if (res?.data?.metrics) {
          setMetrics(res.data.metrics);
        }
      } catch (err) {
        console.warn('Astrologers API offline fallback:', err);
        setApplicants(DEFAULT_APPLICANTS);
      } finally {
        setIsLoading(false);
      }
    }
    loadAstrologers();
  }, []);

  // Compute dynamic counts from the actual applicant list
  const counts = React.useMemo(() => {
    let submitted = 0;
    let approvedActive = 0;
    let suspended = 0;
    let banned = 0;

    applicants.forEach((app) => {
      const s = (app.applicationStatus || '').trim().toLowerCase();
      const raw = ((app as any).status || '').trim().toLowerCase();
      const kyc = (app.kycStatus || '').trim().toLowerCase();

      if (s === 'banned' || raw === 'banned' || (app as any).isBanned === true) {
        banned++;
      } else if (
        s === 'approved' ||
        s === 'active' ||
        raw === 'approved' ||
        raw === 'active' ||
        kyc === 'verified'
      ) {
        approvedActive++;
      } else if (
        s === 'suspended' ||
        s === 'rejected' ||
        raw === 'suspended' ||
        raw === 'rejected' ||
        kyc === 'rejected'
      ) {
        suspended++;
      } else {
        submitted++;
      }
    });

    return {
      all: applicants.length,
      submitted: metrics.submitted > 0 && submitted === 0 ? metrics.submitted : submitted,
      approvedActive: metrics.approvedActive > 0 && approvedActive === 0 ? metrics.approvedActive : approvedActive,
      suspended: metrics.suspended > 0 && suspended === 0 ? metrics.suspended : suspended,
      banned: (metrics as any).banned > 0 && banned === 0 ? (metrics as any).banned : banned,
    };
  }, [applicants, metrics]);

  const handleDecision = async (applicantId: string, decision: 'approved' | 'rejected') => {
    try {
      const target = applicants.find((a) => a.id === applicantId);
      const targetIdentifier = (target as any)?.rawId || target?.name || applicantId;
      await verifyAdminAstrologer(targetIdentifier, {
        decision,
        isVerified: decision === 'approved',
        status: decision === 'approved' ? 'approved' : 'rejected',
      });
    } catch (err) {
      console.warn('Verify astrologer API fallback:', err);
    }

    setApplicants((prev) =>
      prev.map((app) => {
        if (app.id === applicantId || (app as any).rawId === applicantId || app.name === applicantId) {
          if (decision === 'approved') {
            return {
              ...app,
              applicationStatus: 'Approved',
              kycStatus: 'Verified',
              actionLabel: 'Manage →',
            };
          }
          if (decision === 'rejected') {
            return {
              ...app,
              applicationStatus: 'Rejected',
              kycStatus: 'Rejected',
              actionLabel: 'Inspect →',
            };
          }
        }
        return app;
      })
    );
  };

  const executeBanApplicant = async () => {
    if (!banConfirmApplicant) return;
    const app = banConfirmApplicant;
    const isCurrentlyBanned =
      (app.applicationStatus || '').toLowerCase() === 'banned' ||
      (app as any).status === 'banned';
    const nextDecision: 'approved' | 'banned' = isCurrentlyBanned ? 'approved' : 'banned';

    try {
      setIsBanningApplicant(true);
      const targetIdentifier = app.rawId || app.name || app.id;
      await verifyAdminAstrologer(targetIdentifier, {
        decision: nextDecision,
        status: nextDecision,
        isVerified: nextDecision === 'approved',
      });

      setApplicants((prev) =>
        prev.map((a) => {
          if (a.id === app.id || a.rawId === app.rawId) {
            return {
              ...a,
              applicationStatus: isCurrentlyBanned ? 'Approved' : 'Banned',
              status: isCurrentlyBanned ? 'approved' : 'banned',
              kycStatus: isCurrentlyBanned ? 'Verified' : 'Banned',
              actionLabel: isCurrentlyBanned ? 'Manage →' : 'Inspect →',
            };
          }
          return a;
        })
      );

      showToast(
        isCurrentlyBanned
          ? `✓ Astrologer ${app.name} has been unbanned.`
          : `✓ Astrologer ${app.name} has been BANNED.`
      );
    } catch {
      showToast('⚠️ Failed to update ban status.');
    } finally {
      setIsBanningApplicant(false);
      setBanConfirmApplicant(null);
    }
  };

  const executeDeleteApplicant = async () => {
    if (!deleteConfirmApplicant) return;
    const app = deleteConfirmApplicant;

    try {
      setIsDeletingApplicant(true);
      const targetIdentifier = app.rawId || app.name || app.id;
      await deleteAdminAstrologer(targetIdentifier);

      setApplicants((prev) =>
        prev.filter((a) => a.id !== app.id && a.rawId !== app.rawId && a.name !== app.name)
      );

      showToast(`✓ Astrologer ${app.name} permanently deleted.`);
    } catch {
      showToast('⚠️ Failed to delete astrologer account.');
    } finally {
      setIsDeletingApplicant(false);
      setDeleteConfirmApplicant(null);
    }
  };

  const handleExportPDF = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      window.print();
      return;
    }

    const rowsHtml = filteredApplicants
      .map(
        (item, idx) => `
      <tr>
        <td style="text-align: center; color: #64748b;">${idx + 1}</td>
        <td>
          <strong style="color: #0f172a;">${item.name}</strong><br/>
          <span style="color: #64748b; font-size: 11px;">${item.id} • ${item.email}</span>
        </td>
        <td style="color: #475569;">${item.specialisation}</td>
        <td style="color: #475569;">${item.experience}</td>
        <td>
          <span style="display: inline-block; padding: 2px 8px; border-radius: 9999px; font-size: 11px; font-weight: 600; ${
            item.kycStatus === 'Verified' || item.kycStatus === 'Uploaded'
              ? 'background-color: #DCFCE7; color: #166534;'
              : 'background-color: #FEE2E2; color: #991B1B;'
          }">
            ${item.kycStatus}
          </span>
        </td>
        <td style="color: #475569;">${item.bankDetail}</td>
        <td>
          <span style="display: inline-block; padding: 2px 8px; border-radius: 9999px; font-size: 11px; font-weight: 600; ${
            item.applicationStatus === 'Approved'
              ? 'background-color: #DCFCE7; color: #166534;'
              : item.applicationStatus === 'Action required'
              ? 'background-color: #FEE2E2; color: #991B1B;'
              : 'background-color: #FEF3C7; color: #92400E;'
          }">
            ${item.applicationStatus}
          </span>
        </td>
      </tr>
    `
      )
      .join('');

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Astrologer Applications & Verification - Export</title>
        <style>
          @page { size: A4 portrait; margin: 1.2cm; }
          * { box-sizing: border-box; }
          body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; margin: 0; padding: 24px; color: #1e293b; }
          .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #ea580c; padding-bottom: 12px; margin-bottom: 14px; }
          .brand { font-size: 20px; font-weight: 800; color: #ea580c; letter-spacing: 0.5px; }
          .title { font-size: 16px; font-weight: 600; color: #0f172a; margin-top: 2px; }
          .filter-bar { background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 8px 12px; font-size: 12px; color: #475569; margin-bottom: 16px; }
          table { width: 100%; border-collapse: collapse; font-size: 12px; }
          th { background-color: #f1f5f9; color: #334155; text-align: left; padding: 8px 10px; border-bottom: 1px solid #cbd5e1; font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; }
          td { padding: 9px 10px; border-bottom: 1px solid #e2e8f0; vertical-align: middle; }
          tr:nth-child(even) { background-color: #fafaf9; }
          .footer { margin-top: 24px; font-size: 11px; color: #94a3b8; display: flex; justify-content: space-between; }
        </style>
      </head>
      <body>
        <div class="header">
          <div>
            <div class="brand">Rudhvi Admin</div>
            <div class="title">Astrologer Applications & Verification</div>
          </div>
          <div style="text-align: right; font-size: 12px; color: #64748b;">
            <div><strong>Generated:</strong> ${new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</div>
            <div><strong>Total Results:</strong> ${filteredApplicants.length} applicants</div>
          </div>
        </div>

        <div class="filter-bar">
          <strong>Applied Filter:</strong> Status: <em>${activeFilter}</em>
          ${searchQuery ? ` | Search: "<em>${searchQuery}</em>"` : ''}
        </div>

        <table>
          <thead>
            <tr>
              <th style="width: 30px; text-align: center;">#</th>
              <th>Applicant & ID</th>
              <th>Specialisation</th>
              <th>Experience</th>
              <th>KYC</th>
              <th>Bank Detail</th>
              <th>Application Status</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml || '<tr><td colspan="7" style="text-align:center; padding: 24px; color: #64748b;">No applicants match the filter.</td></tr>'}
          </tbody>
        </table>

        <div class="footer">
          <span>Confidential — Rudhvi Management Portal</span>
          <span>Total Records: ${filteredApplicants.length}</span>
        </div>
      </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
    }, 300);
  };

  const filteredApplicants = applicants.filter((app) => {
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch =
      q === '' ||
      (app.name && app.name.toLowerCase().includes(q)) ||
      (app.id && app.id.toLowerCase().includes(q)) ||
      (app.email && app.email.toLowerCase().includes(q)) ||
      (app.specialisation && app.specialisation.toLowerCase().includes(q));

    if (!matchesSearch) return false;

    const s = (app.applicationStatus || '').trim().toLowerCase();
    const raw = ((app as any).status || '').trim().toLowerCase();
    const kyc = (app.kycStatus || '').trim().toLowerCase();

    if (activeFilter === 'Pending') {
      return (
        s === 'submitted' ||
        s === 'pending' ||
        s === 'pending_verification' ||
        raw === 'submitted' ||
        raw === 'pending'
      );
    }
    if (activeFilter === 'Approved') {
      return (
        s === 'approved' ||
        s === 'active' ||
        raw === 'approved' ||
        raw === 'active' ||
        kyc === 'verified'
      );
    }
    if (activeFilter === 'Suspended') {
      return (
        s === 'suspended' ||
        s === 'rejected' ||
        raw === 'suspended' ||
        raw === 'rejected' ||
        kyc === 'rejected'
      );
    }
    if (activeFilter === 'Banned') {
      return (
        s === 'banned' ||
        raw === 'banned' ||
        (app as any).isBanned === true ||
        kyc === 'banned'
      );
    }
    return true; // 'All'
  }).sort((a: any, b: any) => {
    const timeA = new Date(a.createdAt || 0).getTime();
    const timeB = new Date(b.createdAt || 0).getTime();
    return timeB - timeA;
  });

  // If a specific applicant is clicked, open SCREEN 11 / 20
  if (selectedApplicant) {
    return (
      <AstrologerKycDecisionView
        applicant={selectedApplicant}
        onBack={() => setSelectedApplicant(null)}
        onDecision={handleDecision}
        onDelete={(deletedId) => {
          setApplicants((prev) => prev.filter((a) => a.id !== deletedId && a.rawId !== deletedId));
          setSelectedApplicant(null);
        }}
        onBanToggle={(targetId, isBanned) => {
          setApplicants((prev) =>
            prev.map((a) => {
              if (a.id === targetId || a.rawId === targetId) {
                return {
                  ...a,
                  applicationStatus: isBanned ? 'Banned' : 'Approved',
                  status: isBanned ? 'banned' : 'approved',
                  kycStatus: isBanned ? 'Banned' : 'Verified',
                  actionLabel: isBanned ? 'Inspect →' : 'Manage →',
                };
              }
              return a;
            })
          );
        }}
      />
    );
  }

  if (isLoading) {
    return (
      <div className="online-puja-view-container" style={{ padding: '1.75rem 2rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.75rem' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', width: '50%' }}>
            <Skeleton width="65%" height="2rem" />
            <Skeleton width="85%" height="0.9rem" />
          </div>
          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <Skeleton width="110px" height="2.25rem" borderRadius={8} />
            <Skeleton width="130px" height="2.25rem" borderRadius={8} />
          </div>
        </div>

        <MetricsCardsSkeleton count={4} />

        <TableSkeleton rows={6} columns={6} />
      </div>
    );
  }

  const FILTER_TABS: Array<{
    key: 'All' | 'Pending' | 'Approved' | 'Suspended' | 'Banned';
    label: string;
    count: number;
  }> = [
    { key: 'Pending', label: 'Pending', count: counts.submitted },
    { key: 'Approved', label: 'Approved', count: counts.approvedActive },
    { key: 'Suspended', label: 'Rejected', count: counts.suspended },
    { key: 'Banned', label: 'Banned', count: counts.banned },
    { key: 'All', label: 'All', count: counts.all },
  ];

  // Otherwise, render SCREEN 10 / 20 (Applications & Verification)
  return (
    <div className="online-puja-view-container">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="admin-toast-banner">
          <span className="toast-text">{toastMessage.replace(/^[✓✕✔✖⚠️]\s*/, '')}</span>
        </div>
      )}

      {/* View Title Header */}
      <div className="view-title-header">
        <div>
          <h1 className="view-main-title">Astrologer Applications & Verification</h1>
          <p className="view-main-subtitle">
            Review KYC and enable the astrologer's chat, audio and video dashboard.
          </p>
        </div>

        <div className="title-actions">
          <button
            className="secondary-outline-btn"
            onClick={handleExportPDF}
            title="Print or export filtered KYC queue to PDF"
          >
            Export KYC Queue
          </button>
        </div>
      </div>

      {/* 4 Metric Top Cards (clickable to filter: Submitted, Approved, Rejected, Banned) */}
      <div className="overview-metrics-grid" style={{ marginBottom: '1.5rem', gridTemplateColumns: 'repeat(4, 1fr)' }}>
        <div
          className="dashboard-card metric-box"
          style={{
            cursor: 'pointer',
            border: activeFilter === 'Pending' ? '2px solid #EA580C' : undefined,
          }}
          onClick={() => setActiveFilter(activeFilter === 'Pending' ? 'All' : 'Pending')}
          title="Click to view pending applications"
        >
          <div className="metric-num">{counts.submitted}</div>
          <div className="font-semibold text-dark">Submitted</div>
          <div className="text-muted" style={{ fontSize: '0.75rem' }}>Awaiting review</div>
        </div>

        <div
          className="dashboard-card metric-box"
          style={{
            cursor: 'pointer',
            border: activeFilter === 'Approved' ? '2px solid #16A34A' : undefined,
          }}
          onClick={() => setActiveFilter(activeFilter === 'Approved' ? 'All' : 'Approved')}
          title="Click to view approved & active astrologers"
        >
          <div className="metric-num" style={{ color: '#16A34A' }}>{counts.approvedActive}</div>
          <div className="font-semibold text-dark">Approved & Active</div>
          <div className="text-muted" style={{ fontSize: '0.75rem' }}>Can receive customers</div>
        </div>

        <div
          className="dashboard-card metric-box"
          style={{
            cursor: 'pointer',
            border: activeFilter === 'Suspended' ? '2px solid #DC2626' : undefined,
          }}
          onClick={() => setActiveFilter(activeFilter === 'Suspended' ? 'All' : 'Suspended')}
          title="Click to view rejected astrologers"
        >
          <div className="metric-num" style={{ color: '#DC2626' }}>
            {counts.suspended < 10 ? `0${counts.suspended}` : counts.suspended}
          </div>
          <div className="font-semibold text-dark">Rejected</div>
          <div className="text-muted" style={{ fontSize: '0.75rem' }}>Application declined</div>
        </div>

        <div
          className="dashboard-card metric-box"
          style={{
            cursor: 'pointer',
            border: activeFilter === 'Banned' ? '2px solid #991B1B' : undefined,
          }}
          onClick={() => setActiveFilter(activeFilter === 'Banned' ? 'All' : 'Banned')}
          title="Click to view banned astrologers"
        >
          <div className="metric-num" style={{ color: '#991B1B' }}>
            {counts.banned < 10 ? `0${counts.banned}` : counts.banned}
          </div>
          <div className="font-semibold text-dark">Banned</div>
          <div className="text-muted" style={{ fontSize: '0.75rem' }}>Access revoked</div>
        </div>
      </div>

      {/* Main Table Card */}
      <div className="dashboard-card">
        {/* Search & Status Filter Pills */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '1rem',
            marginBottom: '1.25rem',
            flexWrap: 'wrap',
          }}
        >
          {/* Search Box */}
          <div className="search-globally-box" style={{ flex: 1, minWidth: '240px' }}>
            <span className="search-icon">🔍</span>
            <input
              type="text"
              placeholder="Search astrologer name, ID or email..."
              className="search-globally-input"
              style={{ width: '100%' }}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          {/* Filter Pills */}
          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
            {FILTER_TABS.map((tab) => {
              const isActive = activeFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  className="secondary-outline-btn"
                  style={{
                    borderRadius: '20px',
                    padding: '0.35rem 0.85rem',
                    fontSize: '0.82rem',
                    backgroundColor: isActive ? '#FFF7ED' : '#FFFFFF',
                    borderColor: isActive ? '#FED7AA' : '#D5CEBF',
                    color: isActive ? '#C2410C' : '#4A4347',
                    fontWeight: isActive ? 700 : 500,
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                  onClick={() => setActiveFilter(tab.key)}
                >
                  {tab.label} {tab.count}
                </button>
              );
            })}
          </div>
        </div>

        {/* Applicants Table */}
        <div className="table-responsive-wrapper">
          <table className="admin-data-table">
            <thead>
              <tr>
                <th>APPLICANT</th>
                <th>SPECIALISATION</th>
                <th>EXPERIENCE</th>
                <th>KYC</th>
                <th>BANK DETAIL</th>
                <th>APPLICATION</th>
                <th style={{ textAlign: 'right' }}>ACTION</th>
              </tr>
            </thead>
            <tbody>
              {filteredApplicants.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '2.5rem', color: '#64748B' }}>
                    No astrologer applicants match the selected criteria.
                  </td>
                </tr>
              ) : (
                filteredApplicants.map((item) => (
                  <tr
                    key={item.id}
                    onClick={() => {
                      navigate(`/astrologers/${item.id}`, { state: { applicant: item } });
                      setSelectedApplicant(item);
                    }}
                    style={{ cursor: 'pointer' }}
                    title={`Click to review ${item.name} (${item.id})`}
                  >
                    {/* Applicant & Avatar */}
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center' }}>
                        {item.avatarUrl &&
                        !item.avatarUrl.startsWith('file:///') &&
                        !item.avatarUrl.includes('mentor_hero') &&
                        !item.avatarUrl.includes('unsplash.com') &&
                        !item.avatarUrl.includes('verified_acharya') &&
                        !item.avatarUrl.includes('ai_guru') ? (
                          <img
                            src={item.avatarUrl}
                            alt={item.name}
                            onError={(e) => {
                              const target = e.currentTarget as HTMLImageElement;
                              target.style.display = 'none';
                              if (target.nextElementSibling) {
                                (target.nextElementSibling as HTMLElement).style.display = 'flex';
                              }
                            }}
                            style={{
                              width: '38px',
                              height: '38px',
                              borderRadius: '50%',
                              objectFit: 'cover',
                              border: '1.5px solid #EA580C',
                              flexShrink: 0,
                              marginRight: '12px',
                            }}
                          />
                        ) : null}
                        <div
                          style={{
                            display:
                              item.avatarUrl &&
                              !item.avatarUrl.startsWith('file:///') &&
                              !item.avatarUrl.includes('mentor_hero') &&
                              !item.avatarUrl.includes('unsplash.com') &&
                              !item.avatarUrl.includes('verified_acharya') &&
                              !item.avatarUrl.includes('ai_guru')
                                ? 'none'
                                : 'flex',
                            width: '38px',
                            height: '38px',
                            borderRadius: '50%',
                            backgroundColor: '#FEF3C7',
                            color: '#92400E',
                            border: '1.5px solid #FCD34D',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontWeight: 700,
                            fontSize: '0.85rem',
                            flexShrink: 0,
                            marginRight: '12px',
                          }}
                        >
                          {item.initials || item.name.slice(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <div className="font-semibold text-dark">{item.name}</div>
                          <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                            {item.id}
                            {item.email && !item.email.startsWith('applicant_')
                              ? ` • ${item.email}`
                              : item.mobile
                              ? ` • ${item.mobile}`
                              : ''}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Specialisation */}
                    <td className="text-dark font-medium">{item.specialisation}</td>

                    {/* Experience */}
                    <td className="text-muted">{item.experience}</td>

                    {/* KYC Badge */}
                    <td>
                      <span
                        className="status-pill"
                        style={{
                          backgroundColor:
                            item.kycStatus === 'Verified' || item.kycStatus === 'Uploaded'
                              ? '#DCFCE7'
                              : '#FEE2E2',
                          color:
                            item.kycStatus === 'Verified' || item.kycStatus === 'Uploaded'
                              ? '#166534'
                              : '#991B1B',
                          fontWeight: 600,
                        }}
                      >
                        {item.kycStatus}
                      </span>
                    </td>

                    {/* Bank Detail */}
                    <td className="text-muted" style={{ letterSpacing: '0.05em' }}>
                      {item.bankDetail}
                    </td>

                    {/* Application Status Badge */}
                    <td>
                      <span
                        className="status-pill"
                        style={{
                          backgroundColor:
                            item.applicationStatus === 'Approved'
                              ? '#DCFCE7'
                              : item.applicationStatus === 'Action required'
                              ? '#FEE2E2'
                              : '#FEF3C7',
                          color:
                            item.applicationStatus === 'Approved'
                              ? '#166534'
                              : item.applicationStatus === 'Action required'
                              ? '#991B1B'
                              : '#92400E',
                          fontWeight: 600,
                        }}
                      >
                        {item.applicationStatus}
                      </span>
                    </td>

                    {/* Action Buttons: Manage, Ban/Unban, Delete */}
                    <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <button
                        type="button"
                        className="table-link-btn"
                        style={{
                          color: '#C2410C',
                          fontWeight: 600,
                          fontSize: '0.82rem',
                          cursor: 'pointer',
                          marginRight: '8px',
                        }}
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(`/astrologers/${item.id}`, { state: { applicant: item } });
                          setSelectedApplicant(item);
                        }}
                      >
                        {item.actionLabel}
                      </button>

                      <button
                        type="button"
                        style={{
                          background: 'none',
                          border: 'none',
                          color:
                            (item.applicationStatus || '').toLowerCase() === 'banned' ||
                            (item as any).status === 'banned'
                              ? '#16A34A'
                              : '#DC2626',
                          fontWeight: 600,
                          fontSize: '0.8rem',
                          cursor: 'pointer',
                          marginRight: '8px',
                          padding: '2px 6px',
                          borderRadius: '4px',
                        }}
                        title={
                          (item.applicationStatus || '').toLowerCase() === 'banned' ||
                          (item as any).status === 'banned'
                            ? 'Unban astrologer'
                            : 'Ban astrologer'
                        }
                        onClick={(e) => {
                          e.stopPropagation();
                          setBanConfirmApplicant(item);
                        }}
                      >
                        {(item.applicationStatus || '').toLowerCase() === 'banned' ||
                        (item as any).status === 'banned'
                          ? 'Unban'
                          : 'Ban'}
                      </button>

                      <button
                        type="button"
                        style={{
                          background: 'none',
                          border: 'none',
                          color: '#991B1B',
                          fontWeight: 600,
                          fontSize: '0.8rem',
                          cursor: 'pointer',
                          padding: '2px 6px',
                          borderRadius: '4px',
                        }}
                        title="Permanently delete astrologer account"
                        onClick={(e) => {
                          e.stopPropagation();
                          setDeleteConfirmApplicant(item);
                        }}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Astrologer Ban Confirmation Modal */}
      {banConfirmApplicant && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.75)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 999999,
            padding: '1rem',
          }}
          onClick={() => !isBanningApplicant && setBanConfirmApplicant(null)}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '16px',
              maxWidth: '460px',
              width: '100%',
              padding: '1.75rem',
              boxShadow: '0 25px 50px -12px rgba(15, 23, 42, 0.35)',
              textAlign: 'center',
              position: 'relative',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                width: '56px',
                height: '56px',
                borderRadius: '50%',
                backgroundColor:
                  (banConfirmApplicant.applicationStatus || '').toLowerCase() === 'banned' ||
                  (banConfirmApplicant as any).status === 'banned'
                    ? '#DCFCE7'
                    : '#FEE2E2',
                color:
                  (banConfirmApplicant.applicationStatus || '').toLowerCase() === 'banned' ||
                  (banConfirmApplicant as any).status === 'banned'
                    ? '#16A34A'
                    : '#DC2626',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 1rem',
                fontSize: '1.6rem',
              }}
            >
              {(banConfirmApplicant.applicationStatus || '').toLowerCase() === 'banned' ||
              (banConfirmApplicant as any).status === 'banned'
                ? '🔓'
                : '🚫'}
            </div>
            <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 700, color: '#0F172A' }}>
              {(banConfirmApplicant.applicationStatus || '').toLowerCase() === 'banned' ||
              (banConfirmApplicant as any).status === 'banned'
                ? 'Unban Astrologer Account?'
                : 'Ban Astrologer Account?'}
            </h3>
            <p style={{ margin: '0.5rem 0 1.5rem', fontSize: '0.86rem', color: '#64748B', lineHeight: 1.5 }}>
              {(banConfirmApplicant.applicationStatus || '').toLowerCase() === 'banned' ||
              (banConfirmApplicant as any).status === 'banned'
                ? `Restore access for "${banConfirmApplicant.name}" (${banConfirmApplicant.id})? They will be re-listed on the devotee verified astrologers directory and can receive calls and chats.`
                : `Are you sure you want to ban "${banConfirmApplicant.name}" (${banConfirmApplicant.id})? They will be immediately locked out of the astrologer dashboard, hidden from the public directory, and prevented from taking consultations.`}
            </p>
            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="secondary-outline-btn"
                onClick={() => setBanConfirmApplicant(null)}
                disabled={isBanningApplicant}
              >
                Cancel
              </button>
              <button
                type="button"
                style={{
                  padding: '0.65rem 1.35rem',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor:
                    (banConfirmApplicant.applicationStatus || '').toLowerCase() === 'banned' ||
                    (banConfirmApplicant as any).status === 'banned'
                      ? '#16A34A'
                      : '#DC2626',
                  color: '#FFFFFF',
                  fontWeight: 600,
                  fontSize: '0.88rem',
                  cursor: isBanningApplicant ? 'wait' : 'pointer',
                }}
                onClick={executeBanApplicant}
                disabled={isBanningApplicant}
              >
                {isBanningApplicant
                  ? 'Updating...'
                  : (banConfirmApplicant.applicationStatus || '').toLowerCase() === 'banned' ||
                    (banConfirmApplicant as any).status === 'banned'
                  ? 'Yes, Unban Account'
                  : 'Yes, Ban Account'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Astrologer Permanent Deletion Confirmation Modal */}
      {deleteConfirmApplicant && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.75)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 999999,
            padding: '1rem',
          }}
          onClick={() => !isDeletingApplicant && setDeleteConfirmApplicant(null)}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '16px',
              maxWidth: '460px',
              width: '100%',
              padding: '1.75rem',
              boxShadow: '0 25px 50px -12px rgba(15, 23, 42, 0.35)',
              textAlign: 'center',
              position: 'relative',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                width: '56px',
                height: '56px',
                borderRadius: '50%',
                backgroundColor: '#FEE2E2',
                color: '#DC2626',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 1rem',
                fontSize: '1.6rem',
              }}
            >
              🗑️
            </div>
            <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 700, color: '#0F172A' }}>
              Delete Astrologer Permanently?
            </h3>
            <p style={{ margin: '0.5rem 0 1.5rem', fontSize: '0.86rem', color: '#64748B', lineHeight: 1.5 }}>
              Are you sure you want to permanently delete "{deleteConfirmApplicant.name}" ({deleteConfirmApplicant.id})? This action is <strong style={{ color: '#DC2626' }}>irreversible</strong>. The astrologer account, profile credentials, KYC documents, and consultation settings will be permanently wiped from the database.
            </p>
            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="secondary-outline-btn"
                onClick={() => setDeleteConfirmApplicant(null)}
                disabled={isDeletingApplicant}
              >
                Cancel
              </button>
              <button
                type="button"
                style={{
                  padding: '0.65rem 1.35rem',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: '#DC2626',
                  color: '#FFFFFF',
                  fontWeight: 600,
                  fontSize: '0.88rem',
                  cursor: isDeletingApplicant ? 'wait' : 'pointer',
                }}
                onClick={executeDeleteApplicant}
                disabled={isDeletingApplicant}
              >
                {isDeletingApplicant ? 'Deleting...' : 'Yes, Delete Permanently'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AstrologersView;
