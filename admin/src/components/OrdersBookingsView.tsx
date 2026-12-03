import React, { useState, useEffect } from 'react';
import { getPujaBookings } from '../api/client';
import { TableSkeleton } from './common/Skeleton';

export const OrdersBookingsView: React.FC = () => {
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    async function load() {
      try {
        setLoading(true);
        const res = await getPujaBookings();
        if (res?.data && Array.isArray(res.data)) {
          setBookings(res.data);
        } else {
          setBookings([]);
        }
      } catch (err) {
        console.warn('Puja bookings fetch error:', err);
        setBookings([]);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  return (
    <div className="online-puja-view-container">
      <div className="view-title-header">
        <div>
          <h1 className="view-main-title">Online Puja Orders & Sankalp Bookings</h1>
          <p className="view-main-subtitle">Real-time devotee list, gotra details, optional sevas, and verification status.</p>
        </div>
      </div>

      {loading ? (
        <TableSkeleton rows={6} columns={6} />
      ) : (
        <div className="dashboard-card">
          <div className="card-top-header">
            <h2 className="card-heading">Recent Puja Bookings ({bookings.length})</h2>
            <span className="card-tag gold">VERIFIED SANKALP QUEUE</span>
          </div>

          <div className="table-responsive-wrapper">
            <table className="admin-data-table">
              <thead>
                <tr>
                  <th>BOOKING ID</th>
                  <th>PUJA & TEMPLE</th>
                  <th>DEVOTEES & GOTRA</th>
                  <th>PACKAGE</th>
                  <th>AMOUNT</th>
                  <th style={{ textAlign: 'right' }}>STATUS</th>
                </tr>
              </thead>
              <tbody>
                {bookings.map((b, i) => (
                  <tr key={i}>
                    <td className="font-semibold text-dark">{b._id || b.id}</td>
                    <td>
                      <div className="font-semibold text-dark">{b.pujaTitle}</div>
                      <div className="text-muted" style={{ fontSize: '0.8rem' }}>{b.templeLocation} ({b.pujaDate})</div>
                    </td>
                    <td>
                      <div className="font-medium text-dark">
                        {b.devotees?.map((d: any) => `${d.name} (${d.gotra || 'Gotra N/A'})`).join(', ')}
                      </div>
                    </td>
                    <td className="text-muted">{b.selectedPackage?.name}</td>
                    <td className="font-semibold text-dark">₹{b.totalAmount}</td>
                    <td style={{ textAlign: 'right' }}>
                      <span className="status-pill status-open">{b.status?.toUpperCase() || 'CONFIRMED'}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default OrdersBookingsView;
