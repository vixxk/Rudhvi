import React, { useState, useEffect } from 'react';
import { Skeleton, TableSkeleton } from './common/Skeleton';

interface GenericSectionProps {
  title: string;
  subtitle: string;
  badge: string;
  icon: string;
  description: string;
}

export const GenericSectionView: React.FC<GenericSectionProps> = ({
  title,
  subtitle,
  badge,
  icon,
  description,
}) => {
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    const t = setTimeout(() => setIsLoading(false), 200);
    return () => clearTimeout(t);
  }, [title]);

  if (isLoading) {
    return (
      <div className="online-puja-view-container" style={{ padding: '1.75rem 2rem' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', marginBottom: '1.75rem' }}>
          <Skeleton width="45%" height="2rem" />
          <Skeleton width="65%" height="0.9rem" />
        </div>
        <TableSkeleton rows={4} columns={4} />
      </div>
    );
  }

  return (
    <div className="online-puja-view-container">
      <div className="view-title-header">
        <div>
          <h1 className="view-main-title">{title}</h1>
          <p className="view-main-subtitle">{subtitle}</p>
        </div>
      </div>

      <div className="dashboard-card" style={{ padding: '3rem', textAlign: 'center' }}>
        <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>{icon}</div>
        <h2 className="card-heading" style={{ marginBottom: '0.5rem' }}>{title} Management</h2>
        <p className="text-muted" style={{ maxWidth: '520px', margin: '0 auto 1.5rem auto' }}>
          {description}
        </p>
        <button
          className="primary-publish-btn"
          onClick={() => alert(`${title} operational parameters synchronized.`)}
        >
          Run Diagnostic & Sync
        </button>
      </div>
    </div>
  );
};

export default GenericSectionView;
