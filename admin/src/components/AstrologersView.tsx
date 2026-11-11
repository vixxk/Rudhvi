import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import AstrologerKycDecisionView, { AstrologerApplicant } from './AstrologerKycDecisionView';
import { getAdminAstrologers, verifyAdminAstrologer } from '../api/client';
import { Skeleton, MetricsCardsSkeleton, TableSkeleton } from './common/Skeleton';

export const DEFAULT_APPLICANTS: AstrologerApplicant[] = [
  {
    id: 'AS-1042',
    name: 'Arya Sharma',
    initials: 'AR',
    email: 'ary***@example.com',
    mobile: '+91 9XXXXX 4281',
    specialisation: 'Vedic • Tarot',
    experience: '8 years',
    languages: 'Hindi, English',
    kycStatus: 'Uploaded',
    bankDetail: '•••• 4821',
    applicationStatus: 'Submitted',
    pan: 'AXXXX6421Q',
    aadhaar: 'XXXX-XXXX-4830',
    accountHolder: 'Arya Sharma',
    bankAccount: 'XXXXXX4821',
    ifsc: 'SBIN0XXXXXX',
    verifiedIdentity: 'Pending manual check',
    actionLabel: 'Review →',
  },
  {
    id: 'AS-1038',
    name: 'Nisha Kapoor',
    initials: 'NK',
    email: 'nis***@example.com',
    mobile: '+91 9XXXXX 5509',
    specialisation: 'Vedic • Numerology',
    experience: '11 years',
    languages: 'Hindi, Punjabi',
    kycStatus: 'Correction',
    bankDetail: '•••• 5509',
    applicationStatus: 'Action required',
    pan: 'BXXXX8921P',
    aadhaar: 'XXXX-XXXX-5509',
    accountHolder: 'Nisha Kapoor',
    bankAccount: 'XXXXXX5509',
    ifsc: 'HDFC0XXXXXX',
    verifiedIdentity: 'Document re-upload required',
    actionLabel: 'Inspect →',
  },
  {
    id: 'AS-1027',
    name: 'Sameer Bhat',
    initials: 'SB',
    email: 'sam***@example.com',
    mobile: '+91 9XXXXX 9083',
    specialisation: 'Palmistry • Vedic',
    experience: '5 years',
    languages: 'Hindi, English, Kashmiri',
    kycStatus: 'Uploaded',
    bankDetail: '•••• 9083',
    applicationStatus: 'Submitted',
    pan: 'CXXXX1027M',
    aadhaar: 'XXXX-XXXX-9083',
    accountHolder: 'Sameer Bhat',
    bankAccount: 'XXXXXX9083',
    ifsc: 'ICIC0XXXXXX',
    verifiedIdentity: 'Pending manual check',
    actionLabel: 'Review →',
  },
  {
    id: 'AS-1024',
    name: 'Meera Patel',
    initials: 'MP',
    email: 'mee***@example.com',
    mobile: '+91 9XXXXX 3406',
    specialisation: 'Tarot • Vastu',
    experience: '7 years',
    languages: 'Gujarati, Hindi, English',
    kycStatus: 'Uploaded',
    bankDetail: '•••• 3406',
    applicationStatus: 'Submitted',
    pan: 'DXXXX3406K',
    aadhaar: 'XXXX-XXXX-3406',
    accountHolder: 'Meera Patel',
    bankAccount: 'XXXXXX3406',
    ifsc: 'UTIB0XXXXXX',
    verifiedIdentity: 'Pending manual check',
    actionLabel: 'Review →',
  },
  {
    id: 'AS-1018',
    name: 'Ravi Gupta',
    initials: 'RG',
    email: 'rav***@example.com',
    mobile: '+91 9XXXXX 7714',
    specialisation: 'Vedic astrology',
    experience: '14 years',
    languages: 'Hindi, Sanskrit, English',
    kycStatus: 'Verified',
    bankDetail: '•••• 7714',
    applicationStatus: 'Approved',
    pan: 'EXXXX7714R',
    aadhaar: 'XXXX-XXXX-7714',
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
  const [activeFilter, setActiveFilter] = useState<'All' | 'Pending' | 'Approved' | 'Correction' | 'Suspended'>('Pending');
  const [searchQuery, setSearchQuery] = useState('');

  const [metrics, setMetrics] = useState({
    submitted: 0,
    actionRequired: 0,
    approvedActive: 0,
    suspended: 0,
  });

  const [applicants, setApplicants] = useState<AstrologerApplicant[]>([]);

  useEffect(() => {
    async function loadAstrologers() {
      try {
        const res = await getAdminAstrologers();
        if (res?.data?.applicants) {
          setApplicants(res.data.applicants);
        }
        if (res?.data?.metrics) {
          setMetrics(res.data.metrics);
        }
      } catch (err) {
        console.warn('Astrologers API offline fallback:', err);
      } finally {
        setIsLoading(false);
      }
    }
    loadAstrologers();
  }, []);

  const handleDecision = async (applicantId: string, decision: 'approved' | 'correction' | 'rejected') => {
    try {
      const target = applicants.find((a) => a.id === applicantId);
      const targetIdentifier = (target as any)?.rawId || target?.name || applicantId;
      await verifyAdminAstrologer(targetIdentifier, {
        decision,
        isVerified: decision === 'approved',
        status: decision === 'approved' ? 'approved' : decision === 'correction' ? 'action_required' : 'suspended',
      });
    } catch (err) {
      console.warn('Verify astrologer API fallback:', err);
    }

    setApplicants((prev) =>
      prev.map((app) => {
        if (app.id === applicantId) {
          if (decision === 'approved') {
            return {
              ...app,
              applicationStatus: 'Approved',
              kycStatus: 'Verified',
              actionLabel: 'Manage →',
            };
          }
          if (decision === 'correction') {
            return {
              ...app,
              applicationStatus: 'Action required',
              kycStatus: 'Correction',
              actionLabel: 'Inspect →',
            };
          }
          if (decision === 'rejected') {
            return {
              ...app,
              applicationStatus: 'Suspended',
              kycStatus: 'Rejected',
              actionLabel: 'Inspect →',
            };
          }
        }
        return app;
      })
    );

    // Update top metrics
    if (decision === 'approved') {
      setMetrics((m) => ({
        ...m,
        submitted: Math.max(0, m.submitted - 1),
        approvedActive: m.approvedActive + 1,
      }));
    } else if (decision === 'correction') {
      setMetrics((m) => ({
        ...m,
        submitted: Math.max(0, m.submitted - 1),
        actionRequired: m.actionRequired + 1,
      }));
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
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      searchQuery === '' ||
      app.name.toLowerCase().includes(q) ||
      app.id.toLowerCase().includes(q) ||
      app.email.toLowerCase().includes(q) ||
      app.specialisation.toLowerCase().includes(q);

    if (!matchesSearch) return false;

    if (activeFilter === 'Pending') {
      return app.applicationStatus === 'Submitted';
    }
    if (activeFilter === 'Approved') {
      return app.applicationStatus === 'Approved';
    }
    if (activeFilter === 'Correction') {
      return app.applicationStatus === 'Action required';
    }
    if (activeFilter === 'Suspended') {
      return app.applicationStatus === 'Suspended';
    }
    return true;
  });

  // If a specific applicant is clicked, open SCREEN 11 / 20
  if (selectedApplicant) {
    return (
      <AstrologerKycDecisionView
        applicant={selectedApplicant}
        onBack={() => setSelectedApplicant(null)}
        onDecision={handleDecision}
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

  // Otherwise, render SCREEN 10 / 20 (Applications & Verification)
  return (
    <div className="online-puja-view-container">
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
          <button
            className="primary-publish-btn"
            onClick={() => {
              const pendingOne = applicants.find((a) => a.applicationStatus === 'Submitted') || applicants[0];
              setSelectedApplicant(pendingOne);
            }}
          >
            Review Selected
          </button>
        </div>
      </div>

      {/* 4 Metric Top Cards (clickable to filter) */}
      <div className="overview-metrics-grid" style={{ marginBottom: '1.5rem' }}>
        <div
          className="dashboard-card metric-box"
          style={{
            cursor: 'pointer',
            border: activeFilter === 'Pending' ? '2px solid #EA580C' : undefined,
          }}
          onClick={() => setActiveFilter(activeFilter === 'Pending' ? 'All' : 'Pending')}
          title="Click to view pending applications"
        >
          <div className="metric-num">{metrics.submitted}</div>
          <div className="font-semibold text-dark">Submitted</div>
          <div className="text-muted" style={{ fontSize: '0.75rem' }}>Awaiting review</div>
        </div>

        <div
          className="dashboard-card metric-box"
          style={{
            cursor: 'pointer',
            border: activeFilter === 'Correction' ? '2px solid #EA580C' : undefined,
          }}
          onClick={() => setActiveFilter(activeFilter === 'Correction' ? 'All' : 'Correction')}
          title="Click to view action required"
        >
          <div className="metric-num" style={{ color: '#EA580C' }}>0{metrics.actionRequired}</div>
          <div className="font-semibold text-dark">Action required</div>
          <div className="text-muted" style={{ fontSize: '0.75rem' }}>Corrections requested</div>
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
          <div className="metric-num" style={{ color: '#16A34A' }}>{metrics.approvedActive}</div>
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
          title="Click to view suspended astrologers"
        >
          <div className="metric-num" style={{ color: '#DC2626' }}>0{metrics.suspended}</div>
          <div className="font-semibold text-dark">Suspended</div>
          <div className="text-muted" style={{ fontSize: '0.75rem' }}>Requires oversight</div>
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

          {/* Filter Pills (No down arrows) */}
          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="secondary-outline-btn"
              style={{
                borderRadius: '20px',
                padding: '0.35rem 0.85rem',
                fontSize: '0.82rem',
                backgroundColor: activeFilter === 'Pending' ? '#FFF7ED' : '#FFFFFF',
                borderColor: activeFilter === 'Pending' ? '#FED7AA' : '#D5CEBF',
                color: activeFilter === 'Pending' ? '#C2410C' : '#4A4347',
                fontWeight: activeFilter === 'Pending' ? 700 : 500,
              }}
              onClick={() => setActiveFilter(activeFilter === 'Pending' ? 'All' : 'Pending')}
            >
              Pending 12
            </button>

            <button
              type="button"
              className="secondary-outline-btn"
              style={{
                borderRadius: '20px',
                padding: '0.35rem 0.85rem',
                fontSize: '0.82rem',
                backgroundColor: activeFilter === 'Approved' ? '#FFF7ED' : '#FFFFFF',
                borderColor: activeFilter === 'Approved' ? '#FED7AA' : '#D5CEBF',
                color: activeFilter === 'Approved' ? '#C2410C' : '#4A4347',
                fontWeight: activeFilter === 'Approved' ? 700 : 500,
              }}
              onClick={() => setActiveFilter(activeFilter === 'Approved' ? 'All' : 'Approved')}
            >
              Approved
            </button>

            <button
              type="button"
              className="secondary-outline-btn"
              style={{
                borderRadius: '20px',
                padding: '0.35rem 0.85rem',
                fontSize: '0.82rem',
                backgroundColor: activeFilter === 'Correction' ? '#FFF7ED' : '#FFFFFF',
                borderColor: activeFilter === 'Correction' ? '#FED7AA' : '#D5CEBF',
                color: activeFilter === 'Correction' ? '#C2410C' : '#4A4347',
                fontWeight: activeFilter === 'Correction' ? 700 : 500,
              }}
              onClick={() => setActiveFilter(activeFilter === 'Correction' ? 'All' : 'Correction')}
            >
              Correction
            </button>

            <button
              type="button"
              className="secondary-outline-btn"
              style={{
                borderRadius: '20px',
                padding: '0.35rem 0.85rem',
                fontSize: '0.82rem',
                backgroundColor: activeFilter === 'Suspended' ? '#FFF7ED' : '#FFFFFF',
                borderColor: activeFilter === 'Suspended' ? '#FED7AA' : '#D5CEBF',
                color: activeFilter === 'Suspended' ? '#C2410C' : '#4A4347',
                fontWeight: activeFilter === 'Suspended' ? 700 : 500,
              }}
              onClick={() => setActiveFilter(activeFilter === 'Suspended' ? 'All' : 'Suspended')}
            >
              Suspended
            </button>

            {activeFilter !== 'All' && (
              <button
                type="button"
                className="secondary-outline-btn"
                style={{
                  borderRadius: '20px',
                  padding: '0.35rem 0.75rem',
                  fontSize: '0.78rem',
                  color: '#64748B',
                  backgroundColor: '#F1F5F9',
                  borderColor: '#E2E8F0',
                }}
                onClick={() => setActiveFilter('All')}
              >
                All
              </button>
            )}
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
                      navigate(`/astrologers/${item.id}`);
                      setSelectedApplicant(item);
                    }}
                    style={{ cursor: 'pointer' }}
                    title={`Click to review ${item.name} (${item.id})`}
                  >
                    {/* Applicant & Avatar */}
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center' }}>
                        <div
                          style={{
                            width: '38px',
                            height: '38px',
                            borderRadius: '50%',
                            backgroundColor: '#FDE68A',
                            color: '#92400E',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontWeight: 700,
                            fontSize: '0.85rem',
                            flexShrink: 0,
                            marginRight: '12px',
                          }}
                        >
                          {item.initials}
                        </div>
                        <div>
                          <div className="font-semibold text-dark">{item.name}</div>
                          <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                            {item.id} • {item.email}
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

                    {/* Action Button */}
                    <td style={{ textAlign: 'right' }}>
                      <button
                        type="button"
                        className="table-link-btn"
                        style={{
                          color: '#C2410C',
                          fontWeight: 600,
                          fontSize: '0.82rem',
                          cursor: 'pointer',
                        }}
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(`/astrologers/${item.id}`);
                          setSelectedApplicant(item);
                        }}
                      >
                        {item.actionLabel}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AstrologersView;
