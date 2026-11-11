import React, { useState, useEffect } from 'react';
import { getPanditsDirectory } from '../api/client';
import { Skeleton, MetricsCardsSkeleton, TableSkeleton } from './common/Skeleton';

export interface PanditItem {
  id: string;
  initials: string;
  name: string;
  whatsapp: string;
  linkedTemples: string;
  activeServices: string;
  kycStatus: string;
  kycStatusClass: string;
  assignments: string;
  actionLabel: string;
  temples?: string[];
  services?: string[];
}

interface PanditManagementProps {
  onReviewPandit?: (pandit: any) => void;
}

export const PanditManagementView: React.FC<PanditManagementProps> = ({ onReviewPandit }) => {
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [metrics, setMetrics] = useState({
    registeredPandits: 0,
    approved: 0,
    pendingKyc: 0,
    needsAction: 0,
  });

  const [pandits, setPandits] = useState<PanditItem[]>([]);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedKycStatus, setSelectedKycStatus] = useState('All');
  const [selectedTemple, setSelectedTemple] = useState('All');
  const [selectedService, setSelectedService] = useState('All');

  useEffect(() => {
    async function loadDirectory() {
      try {
        const res = await getPanditsDirectory();
        if (res?.data?.metrics) setMetrics(res.data.metrics);
        if (res?.data?.pandits) setPandits(res.data.pandits);
      } catch (err) {
        console.warn('Pandits API offline fallback:', err);
      } finally {
        setIsLoading(false);
      }
    }
    loadDirectory();
  }, []);

  const handleExportPDF = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      window.print();
      return;
    }

    const rowsHtml = filteredPandits
      .map(
        (item, idx) => `
      <tr>
        <td style="text-align: center; color: #64748b;">${idx + 1}</td>
        <td>
          <strong style="color: #0f172a;">${item.name}</strong><br/>
          <span style="color: #64748b; font-size: 11px;">${item.id}</span>
        </td>
        <td style="color: #475569;">${item.whatsapp}</td>
        <td style="color: #475569;">${item.linkedTemples}</td>
        <td style="color: #0f172a; font-weight: 500;">${item.activeServices} services</td>
        <td>
          <span style="display: inline-block; padding: 2px 8px; border-radius: 9999px; font-size: 11px; font-weight: 600; ${item.kycStatus === 'Approved'
            ? 'background-color: #DCFCE7; color: #166534;'
            : item.kycStatus === 'Pending'
              ? 'background-color: #FEF3C7; color: #92400E;'
              : 'background-color: #FEE2E2; color: #991B1B;'
          }">
            ${item.kycStatus}
          </span>
        </td>
        <td style="color: #475569;">${item.assignments} pujas</td>
      </tr>
    `
      )
      .join('');

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Pandit & Temple Directory - Export</title>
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
            <div class="title">Pandit & Temple Directory</div>
          </div>
          <div style="text-align: right; font-size: 12px; color: #64748b;">
            <div><strong>Generated:</strong> ${new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</div>
            <div><strong>Total Results:</strong> ${filteredPandits.length} pandits</div>
          </div>
        </div>

        <div class="filter-bar">
          <strong>Applied Filters:</strong>
          KYC: <em>${selectedKycStatus}</em> |
          Temple: <em>${selectedTemple}</em> |
          Service: <em>${selectedService}</em>
          ${searchQuery ? ` | Search: "<em>${searchQuery}</em>"` : ''}
        </div>

        <table>
          <thead>
            <tr>
              <th style="width: 30px; text-align: center;">#</th>
              <th>Pandit & ID</th>
              <th>WhatsApp</th>
              <th>Linked Temples</th>
              <th>Active Services</th>
              <th>KYC Status</th>
              <th>Assignments</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml || '<tr><td colspan="7" style="text-align:center; padding: 24px; color: #64748b;">No pandits match the applied filters.</td></tr>'}
          </tbody>
        </table>

        <div class="footer">
          <span>Confidential — Rudhvi Management Portal</span>
          <span>Total Records: ${filteredPandits.length}</span>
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

  const filteredPandits = pandits.filter((p) => {
    const q = searchQuery.toLowerCase();
    const matchesQuery =
      searchQuery === '' ||
      p.name.toLowerCase().includes(q) ||
      p.id.toLowerCase().includes(q) ||
      p.whatsapp.includes(searchQuery) ||
      p.linkedTemples.toLowerCase().includes(q) ||
      (p.temples ? p.temples.some((t: string) => t.toLowerCase().includes(q)) : false);
    const matchesStatus =
      selectedKycStatus === 'All' || p.kycStatus.toLowerCase() === selectedKycStatus.toLowerCase();
    const matchesTemple =
      selectedTemple === 'All' || p.linkedTemples.toLowerCase().includes(selectedTemple.toLowerCase());
    const matchesService =
      selectedService === 'All' ||
      (p.services ? p.services.some((s: string) => s.toLowerCase().includes(selectedService.toLowerCase())) : true);
    return matchesQuery && matchesStatus && matchesTemple && matchesService;
  });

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

  return (
    <div className="online-puja-view-container">
      {/* Title Header */}
      <div className="view-title-header">
        <div>
          <h1 className="view-main-title">Pandit & Temple Management</h1>
          <p className="view-main-subtitle">
            Verify pandits and link multiple temples and puja services to eligible providers.
          </p>
        </div>

        <div className="title-actions">
          <button
            className="secondary-outline-btn"
            onClick={handleExportPDF}
            title="Print or export filtered directory to PDF"
          >
            Export Directory
          </button>
          <button
            className="primary-publish-btn"
            onClick={() => {
              if (onReviewPandit) onReviewPandit(pandits[1]);
              else alert('Opening Pandit KYC review queue.');
            }}
          >
            Review Pandit
          </button>
        </div>
      </div>

      {/* 4 Metric Top Cards */}
      <div className="overview-metrics-grid" style={{ marginBottom: '1.5rem' }}>
        <div
          className="dashboard-card metric-box"
          style={{ cursor: 'pointer', border: selectedKycStatus === 'All' ? '2px solid #EA580C' : undefined }}
          onClick={() => setSelectedKycStatus('All')}
          title="Click to view all pandits"
        >
          <div className="metric-num">{metrics.registeredPandits}</div>
          <div className="font-semibold text-dark">Registered pandits</div>
          <div className="text-muted" style={{ fontSize: '0.75rem' }}>Across operating regions</div>
        </div>

        <div
          className="dashboard-card metric-box"
          style={{ cursor: 'pointer', border: selectedKycStatus === 'Approved' ? '2px solid #16A34A' : undefined }}
          onClick={() => setSelectedKycStatus('Approved')}
          title="Click to filter approved KYC"
        >
          <div className="metric-num" style={{ color: '#16A34A' }}>{metrics.approved}</div>
          <div className="font-semibold text-dark">Approved</div>
          <div className="text-muted" style={{ fontSize: '0.75rem' }}>Eligible for assignments</div>
        </div>

        <div
          className="dashboard-card metric-box"
          style={{ cursor: 'pointer', border: selectedKycStatus === 'Pending' ? '2px solid #D97706' : undefined }}
          onClick={() => setSelectedKycStatus('Pending')}
          title="Click to filter pending KYC"
        >
          <div className="metric-num" style={{ color: '#D97706' }}>0{metrics.pendingKyc}</div>
          <div className="font-semibold text-dark">Pending KYC</div>
          <div className="text-muted" style={{ fontSize: '0.75rem' }}>Identity / bank review</div>
        </div>

        <div
          className="dashboard-card metric-box"
          style={{ cursor: 'pointer', border: selectedKycStatus === 'Correction' ? '2px solid #EA580C' : undefined }}
          onClick={() => setSelectedKycStatus('Correction')}
          title="Click to filter corrections requested"
        >
          <div className="metric-num" style={{ color: '#EA580C' }}>0{metrics.needsAction}</div>
          <div className="font-semibold text-dark">Needs action</div>
          <div className="text-muted" style={{ fontSize: '0.75rem' }}>Temple or service edits</div>
        </div>
      </div>

      {/* Table Card */}
      <div className="dashboard-card">
        {/* Filters */}
        <div
          className="inventory-filter-bar"
          style={{ display: 'flex', gap: '0.75rem', marginBottom: '1.25rem', flexWrap: 'wrap' }}
        >
          <div className="search-globally-box" style={{ flex: 1, minWidth: '220px' }}>
            <span className="search-icon">🔍</span>
            <input
              type="text"
              placeholder="Search pandit, mobile, temple or puja service..."
              className="search-globally-input"
              style={{ width: '100%' }}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <select
            className="filter-select-input"
            value={selectedKycStatus}
            onChange={(e) => setSelectedKycStatus(e.target.value)}
          >
            <option value="All">KYC status</option>
            <option value="Approved">Approved</option>
            <option value="Pending">Pending</option>
            <option value="Correction">Correction</option>
          </select>

          <select
            className="filter-select-input"
            value={selectedTemple}
            onChange={(e) => setSelectedTemple(e.target.value)}
          >
            <option value="All">Temple</option>
            <option value="Temple Listing A">Temple Listing A</option>
            <option value="Temple Listing B">Temple Listing B</option>
            <option value="Kashi Vishwanath">Kashi Vishwanath Affiliated</option>
          </select>

          <select
            className="filter-select-input"
            value={selectedService}
            onChange={(e) => setSelectedService(e.target.value)}
          >
            <option value="All">Service</option>
            <option value="Special Blessings">Special Blessings</option>
            <option value="Prosperity Puja">Prosperity Puja</option>
            <option value="Family Harmony">Family Harmony</option>
          </select>
        </div>

        {/* Data Table */}
        <div className="table-responsive-wrapper">
          <table className="admin-data-table">
            <thead>
              <tr>
                <th>PANDIT</th>
                <th>WHATSAPP</th>
                <th>LINKED TEMPLES</th>
                <th>ACTIVE SERVICES</th>
                <th>KYC STATUS</th>
                <th>ASSIGNMENTS</th>
                <th style={{ textAlign: 'right' }}>ACTION</th>
              </tr>
            </thead>
            <tbody>
              {filteredPandits.map((item) => (
                <tr key={item.id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center' }}>
                      <div
                        className="user-avatar-circle"
                        style={{
                          backgroundColor:
                            item.initials === 'PS'
                              ? '#F59E0B'
                              : item.initials === 'PK'
                                ? '#EA580C'
                                : item.initials === 'VD'
                                  ? '#8B5CF6'
                                  : '#64748B',
                          width: '36px',
                          height: '36px',
                          marginRight: '12px',
                        }}
                      >
                        {item.initials}
                      </div>
                      <div>
                        <div className="font-semibold text-dark">{item.name}</div>
                        <div className="font-mono text-muted" style={{ fontSize: '0.78rem' }}>
                          {item.id}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="text-muted font-mono">{item.whatsapp}</td>
                  <td className="text-dark font-medium">{item.linkedTemples}</td>
                  <td className="text-dark font-medium">{item.activeServices}</td>
                  <td>
                    <span className={`status-pill ${item.kycStatusClass}`}>
                      {item.kycStatus}
                    </span>
                  </td>
                  <td className="text-muted">{item.assignments}</td>
                  <td style={{ textAlign: 'right' }}>
                    <button
                      className="table-link-btn"
                      onClick={() => {
                        if (onReviewPandit) {
                          onReviewPandit(item);
                        } else {
                          alert(`Managing ${item.name} (${item.id}) verification & assignments`);
                        }
                      }}
                    >
                      <span>{item.actionLabel.replace('→', '').trim()}</span>
                      <span className="btn-arrow-right">→</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default PanditManagementView;
