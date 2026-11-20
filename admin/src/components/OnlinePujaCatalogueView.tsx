import React, { useState, useEffect } from 'react';
import { getAdminPujaCatalogue, updateAdminPujaConfig } from '../api/client';
import { Skeleton, MetricsCardsSkeleton, TableSkeleton } from './common/Skeleton';

interface OnlinePujaCatalogueProps {
  onConfigurePuja?: (puja: any) => void;
  onCreatePuja?: () => void;
}

export const OnlinePujaCatalogueView: React.FC<OnlinePujaCatalogueProps> = ({
  onConfigurePuja,
  onCreatePuja,
}) => {
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [metrics, setMetrics] = useState({
    totalPujas: 0,
    published: 0,
    scheduled: 0,
    drafts: 0,
  });

  const [pujas, setPujas] = useState<any[]>([]);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [selectedDevoteeType, setSelectedDevoteeType] = useState('All');
  const [selectedDateSlot, setSelectedDateSlot] = useState('All');
  const [featuredOnly, setFeaturedOnly] = useState(false);

  useEffect(() => {
    async function loadCatalogue() {
      try {
        const res = await getAdminPujaCatalogue();
        if (res?.data?.metrics) setMetrics(res.data.metrics);
        if (res?.data?.pujas) setPujas(res.data.pujas);
      } catch (err) {
        console.warn('Catalogue API offline fallback:', err);
      } finally {
        setIsLoading(false);
      }
    }
    loadCatalogue();
  }, []);

  const handlePublishDraft = async (pujaId: string) => {
    try {
      await updateAdminPujaConfig({
        pujaId,
        publishing: {
          showInFeatured: false,
          acceptBookings: true,
          listingStatus: 'Published',
        },
      });
    } catch (e) {
      console.warn('Failed to publish draft to backend:', e);
    }
    setPujas((prev) =>
      prev.map((p) => {
        if (p.id === pujaId) {
          return {
            ...p,
            visibility: 'Published',
            visibilityClass: 'status-ready',
          };
        }
        return p;
      })
    );
    setMetrics((prev) => ({
      ...prev,
      published: prev.published + 1,
      drafts: Math.max(0, prev.drafts - 1),
    }));
  };

  const handleExportPDF = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      window.print();
      return;
    }

    const rowsHtml = filteredPujas
      .map(
        (item, idx) => `
      <tr>
        <td style="text-align: center; color: #64748b;">${idx + 1}</td>
        <td>
          <strong style="color: #0f172a;">${item.title}</strong><br/>
          <span style="color: #64748b; font-size: 11px;">${item.id} • ${item.category}</span>
        </td>
        <td style="color: #475569;">${item.devoteeTypes}</td>
        <td style="font-weight: 600; color: #0f172a;">₹${item.startsFrom.toLocaleString()}</td>
        <td style="color: #475569;">${item.nextSlot}</td>
        <td style="color: #0f172a; font-weight: 500;">${item.bookings}</td>
        <td>
          <span style="display: inline-block; padding: 2px 8px; border-radius: 9999px; font-size: 11px; font-weight: 600; ${
            item.visibility === 'Published'
              ? 'background-color: #DCFCE7; color: #166534;'
              : item.visibility === 'Featured'
              ? 'background-color: #FEF3C7; color: #92400E;'
              : item.visibility === 'Scheduled'
              ? 'background-color: #DBEAFE; color: #1E40AF;'
              : 'background-color: #F1F5F9; color: #475569;'
          }">
            ${item.visibility}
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
        <title>Online Puja Catalogue - Export</title>
        <style>
          @page {
            size: A4 portrait;
            margin: 1.2cm;
          }
          * {
            box-sizing: border-box;
          }
          body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
            margin: 0;
            padding: 24px;
            color: #1e293b;
          }
          .header {
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            border-bottom: 2px solid #ea580c;
            padding-bottom: 12px;
            margin-bottom: 14px;
          }
          .brand {
            font-size: 20px;
            font-weight: 800;
            color: #ea580c;
            letter-spacing: 0.5px;
          }
          .title {
            font-size: 16px;
            font-weight: 600;
            color: #0f172a;
            margin-top: 2px;
          }
          .filter-bar {
            background-color: #f8fafc;
            border: 1px solid #e2e8f0;
            border-radius: 6px;
            padding: 8px 12px;
            font-size: 12px;
            color: #475569;
            margin-bottom: 16px;
          }
          table {
            width: 100%;
            border-collapse: collapse;
            font-size: 12px;
          }
          th {
            background-color: #f1f5f9;
            color: #334155;
            text-align: left;
            padding: 8px 10px;
            border-bottom: 1px solid #cbd5e1;
            font-size: 11px;
            text-transform: uppercase;
            letter-spacing: 0.05em;
          }
          td {
            padding: 9px 10px;
            border-bottom: 1px solid #e2e8f0;
            vertical-align: middle;
          }
          tr:nth-child(even) {
            background-color: #fafaf9;
          }
          .footer {
            margin-top: 24px;
            font-size: 11px;
            color: #94a3b8;
            display: flex;
            justify-content: space-between;
          }
        </style>
      </head>
      <body>
        <div class="header">
          <div>
            <div class="brand">Rudhvi Admin</div>
            <div class="title">Online Puja Catalogue Listings</div>
          </div>
          <div style="text-align: right; font-size: 12px; color: #64748b;">
            <div><strong>Generated:</strong> ${new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</div>
            <div><strong>Total Results:</strong> ${filteredPujas.length} pujas</div>
          </div>
        </div>

        <div class="filter-bar">
          <strong>Applied Filters:</strong>
          Status: <em>${selectedStatus}</em> |
          Devotee: <em>${selectedDevoteeType}</em> |
          Slot: <em>${selectedDateSlot}</em> |
          Featured Only: <em>${featuredOnly ? 'Yes' : 'No'}</em>
          ${searchQuery ? ` | Search: "<em>${searchQuery}</em>"` : ''}
        </div>

        <table>
          <thead>
            <tr>
              <th style="width: 30px; text-align: center;">#</th>
              <th>Puja & Category</th>
              <th>Devotee Types</th>
              <th>Price</th>
              <th>Next Slot</th>
              <th>Bookings</th>
              <th>Visibility</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml || '<tr><td colspan="7" style="text-align:center; padding: 24px; color: #64748b;">No pujas match the applied filters.</td></tr>'}
          </tbody>
        </table>

        <div class="footer">
          <span>Confidential — Rudhvi Management Portal</span>
          <span>Total Records: ${filteredPujas.length}</span>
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

  const filteredPujas = pujas.filter((p) => {
    const q = searchQuery.toLowerCase();
    const matchesQuery =
      searchQuery === '' ||
      p.title.toLowerCase().includes(q) ||
      p.id.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q) ||
      (p.devoteeTypes && p.devoteeTypes.toLowerCase().includes(q));

    const matchesStatus =
      selectedStatus === 'All' ||
      p.visibility.toLowerCase() === selectedStatus.toLowerCase() ||
      (selectedStatus === 'Published' && (
        p.visibility.toLowerCase() === 'published' ||
        p.visibility.toLowerCase().includes('live') ||
        p.visibility.toLowerCase() === 'featured' ||
        p.visibility.toLowerCase() === 'ready' ||
        Boolean(p.isFeatured)
      )) ||
      (selectedStatus === 'Featured' && (
        p.visibility.toLowerCase() === 'featured' ||
        Boolean(p.isFeatured)
      )) ||
      (selectedStatus === 'Draft' && (
        p.visibility.toLowerCase().includes('draft') ||
        p.visibility.toLowerCase().includes('ready')
      )) ||
      (selectedStatus === 'Scheduled' && (
        p.visibility.toLowerCase().includes('sched')
      ));

    const matchesDevotee =
      selectedDevoteeType === 'All' ||
      (p.devoteeTypes && p.devoteeTypes.toLowerCase().includes(selectedDevoteeType.toLowerCase()));

    const matchesSlot =
      selectedDateSlot === 'All' ||
      (selectedDateSlot === 'This Week' && p.nextSlot !== 'No date set') ||
      (selectedDateSlot === 'Next Week' && (p.nextSlot.includes('04') || p.nextSlot.includes('05'))) ||
      (selectedDateSlot === 'This Month' && p.nextSlot !== 'No date set');

    const matchesFeatured = !featuredOnly || p.visibility.toLowerCase() === 'featured';

    return matchesQuery && matchesStatus && matchesDevotee && matchesSlot && matchesFeatured;
  }).sort((a: any, b: any) => {
    const timeA = new Date(a.createdAt || a.updatedAt || 0).getTime();
    const timeB = new Date(b.createdAt || b.updatedAt || 0).getTime();
    return timeB - timeA;
  });

  const hasActiveFilters =
    searchQuery !== '' ||
    selectedStatus !== 'All' ||
    selectedDevoteeType !== 'All' ||
    selectedDateSlot !== 'All' ||
    featuredOnly;

  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedStatus('All');
    setSelectedDevoteeType('All');
    setSelectedDateSlot('All');
    setFeaturedOnly(false);
  };

  if (isLoading) {
    return (
      <div className="online-puja-view-container" style={{ padding: '1.75rem 2rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.75rem' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', width: '45%' }}>
            <Skeleton width="60%" height="2rem" />
            <Skeleton width="85%" height="0.9rem" />
          </div>
          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <Skeleton width="110px" height="2.25rem" borderRadius={8} />
            <Skeleton width="140px" height="2.25rem" borderRadius={8} />
          </div>
        </div>

        <MetricsCardsSkeleton count={4} />

        <TableSkeleton rows={6} columns={7} />
      </div>
    );
  }

  return (
    <div className="online-puja-view-container">
      {/* Title Header */}
      <div className="view-title-header">
        <div>
          <h1 className="view-main-title">Online Puja Catalogue</h1>
          <p className="view-main-subtitle">
            Manage live offerings, availability, featured positions and unpublished drafts.
          </p>
        </div>

        <div className="title-actions">
          <button
            className="secondary-outline-btn"
            onClick={handleExportPDF}
            title="Print or export filtered catalogue to PDF"
          >
            Export Listings
          </button>
          <button
            className="primary-publish-btn"
            onClick={() => {
              if (onCreatePuja) onCreatePuja();
              else alert('Open new Online Puja creation wizard.');
            }}
          >
            + Create Online Puja
          </button>
        </div>
      </div>

      {/* 4 Metric Top Cards (clickable to filter) */}
      <div className="overview-metrics-grid" style={{ marginBottom: '1.5rem' }}>
        <div
          className="dashboard-card metric-box"
          style={{ cursor: 'pointer', border: selectedStatus === 'All' && !featuredOnly ? '2px solid #EA580C' : undefined }}
          onClick={() => {
            setSelectedStatus('All');
            setFeaturedOnly(false);
          }}
          title="Click to view all pujas"
        >
          <div className="metric-num">{metrics.totalPujas}</div>
          <div className="font-semibold text-dark">Total pujas</div>
          <div className="text-muted" style={{ fontSize: '0.75rem' }}>All offerings</div>
        </div>

        <div
          className="dashboard-card metric-box"
          style={{ cursor: 'pointer', border: selectedStatus === 'Published' ? '2px solid #16A34A' : undefined }}
          onClick={() => {
            setSelectedStatus('Published');
            setFeaturedOnly(false);
          }}
          title="Click to filter published pujas"
        >
          <div className="metric-num" style={{ color: '#16A34A' }}>{metrics.published}</div>
          <div className="font-semibold text-dark">Published</div>
          <div className="text-muted" style={{ fontSize: '0.75rem' }}>Visible in app</div>
        </div>

        <div
          className="dashboard-card metric-box"
          style={{ cursor: 'pointer', border: selectedStatus === 'Scheduled' ? '2px solid #2563EB' : undefined }}
          onClick={() => {
            setSelectedStatus('Scheduled');
            setFeaturedOnly(false);
          }}
          title="Click to filter scheduled pujas"
        >
          <div className="metric-num" style={{ color: '#2563EB' }}>0{metrics.scheduled}</div>
          <div className="font-semibold text-dark">Scheduled</div>
          <div className="text-muted" style={{ fontSize: '0.75rem' }}>Upcoming</div>
        </div>

        <div
          className="dashboard-card metric-box"
          style={{ cursor: 'pointer', border: selectedStatus === 'Draft' ? '2px solid #D97706' : undefined }}
          onClick={() => {
            setSelectedStatus('Draft');
            setFeaturedOnly(false);
          }}
          title="Click to filter drafts"
        >
          <div className="metric-num" style={{ color: '#D97706' }}>0{metrics.drafts}</div>
          <div className="font-semibold text-dark">Drafts</div>
          <div className="text-muted" style={{ fontSize: '0.75rem' }}>Awaiting completion</div>
        </div>
      </div>

      {/* Main Table Card */}
      <div className="dashboard-card">
        {/* Search & Filters */}
        <div
          className="inventory-filter-bar"
          style={{ display: 'flex', gap: '0.75rem', marginBottom: '1.25rem', flexWrap: 'wrap', alignItems: 'center' }}
        >
          <div className="search-globally-box" style={{ flex: 1, minWidth: '220px' }}>
            <span className="search-icon">🔍</span>
            <input
              type="text"
              placeholder="Search puja title, ID or temple..."
              className="search-globally-input"
              style={{ width: '100%' }}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <select
            className="filter-select-input"
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
          >
            <option value="All">All status</option>
            <option value="Published">Published</option>
            <option value="Featured">Featured</option>
            <option value="Scheduled">Scheduled</option>
            <option value="Draft">Draft</option>
          </select>

          <select
            className="filter-select-input"
            value={selectedDevoteeType}
            onChange={(e) => setSelectedDevoteeType(e.target.value)}
          >
            <option value="All">Devotee types</option>
            <option value="Single">Single</option>
            <option value="Couple">Couple</option>
            <option value="Family">Family</option>
          </select>

          <select
            className="filter-select-input"
            value={selectedDateSlot}
            onChange={(e) => setSelectedDateSlot(e.target.value)}
          >
            <option value="All">Date / Slot</option>
            <option value="This Week">This Week</option>
            <option value="Next Week">Next Week</option>
            <option value="This Month">This Month</option>
          </select>

          <button
            type="button"
            className="secondary-outline-btn"
            style={{
              padding: '0.35rem 0.85rem',
              borderRadius: '20px',
              backgroundColor: featuredOnly ? '#EA580C' : '#FFFFFF',
              color: featuredOnly ? '#FFFFFF' : '#4A4347',
              borderColor: featuredOnly ? '#EA580C' : '#D5CEBF',
              cursor: 'pointer',
              fontWeight: featuredOnly ? 600 : 500,
              fontSize: '0.82rem',
              transition: 'all 0.15s ease',
            }}
            onClick={() => setFeaturedOnly((prev) => !prev)}
            title="Toggle featured pujas filter"
          >
            Featured only{featuredOnly ? ' ✓' : ''}
          </button>

          {hasActiveFilters && (
            <button
              type="button"
              className="secondary-outline-btn"
              style={{
                padding: '0.35rem 0.75rem',
                borderRadius: '20px',
                fontSize: '0.78rem',
                color: '#DC2626',
                borderColor: '#FECACA',
                backgroundColor: '#FEF2F2',
                cursor: 'pointer',
              }}
              onClick={handleResetFilters}
            >
              Reset ✕
            </button>
          )}
        </div>

        {/* Catalogue Data Table */}
        <div className="table-responsive-wrapper">
          <table className="admin-data-table">
            <thead>
              <tr>
                <th>PUJA & COVER</th>
                <th>DEVOTEE TYPES</th>
                <th>STARTS FROM</th>
                <th>NEXT SLOT</th>
                <th>BOOKINGS</th>
                <th>APP VISIBILITY</th>
                <th style={{ textAlign: 'right' }}>ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {filteredPujas.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '2rem', color: '#64748B' }}>
                    No pujas match the selected filters.
                  </td>
                </tr>
              ) : (
                filteredPujas.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center' }}>
                        <div
                          className="item-thumb-box"
                          style={{
                            width: '44px',
                            height: '44px',
                            borderRadius: '6px',
                            overflow: 'hidden',
                            flexShrink: 0,
                            padding: 0,
                          }}
                        >
                          <img
                            src={item.cover}
                            alt={item.title}
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                          />
                        </div>
                        <div style={{ marginLeft: '12px' }}>
                          <div className="font-semibold text-dark">{item.title}</div>
                          <div className="text-muted" style={{ fontSize: '0.78rem' }}>
                            {item.id} • {item.category}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="text-muted">{item.devoteeTypes}</td>
                    <td className="font-semibold text-dark">₹{item.startsFrom.toLocaleString()}</td>
                    <td className="text-dark font-medium">{item.nextSlot}</td>
                    <td className="font-medium text-dark">{item.bookings}</td>
                    <td>
                      <span className={`status-pill ${item.visibilityClass}`}>
                        {item.visibility}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: '0.4rem', alignItems: 'center' }}>
                        <button
                          className="table-link-btn"
                          onClick={() => {
                            if (onConfigurePuja) {
                              onConfigurePuja(item);
                            } else {
                              alert(`Configuring ${item.title}`);
                            }
                          }}
                        >
                          Edit
                        </button>
                        <span className="text-muted">•</span>
                        {item.visibility === 'Draft' ? (
                          <>
                            <button
                              className="table-link-btn"
                              style={{ color: '#16A34A', fontWeight: 600 }}
                              onClick={() => handlePublishDraft(item.id)}
                              title="Publish this puja immediately"
                            >
                              Publish
                            </button>
                            <span className="text-muted">•</span>
                          </>
                        ) : null}
                        <button
                          className="table-link-btn"
                          onClick={() => {
                            const newFeatured = item.visibility !== 'Featured';
                            setPujas((prev) =>
                              prev.map((p) =>
                                p.id === item.id
                                  ? {
                                      ...p,
                                      visibility: newFeatured ? 'Featured' : 'Published',
                                      visibilityClass: newFeatured ? 'status-featured' : 'status-ready',
                                    }
                                  : p
                              )
                            );
                          }}
                          title="Toggle featured status"
                        >
                          {item.visibility === 'Featured' ? 'Unfeature' : 'Feature'}
                        </button>
                      </div>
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

export default OnlinePujaCatalogueView;
