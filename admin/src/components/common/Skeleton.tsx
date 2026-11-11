import React from 'react';

export interface SkeletonProps {
  width?: string | number;
  height?: string | number;
  borderRadius?: string | number;
  circle?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

export const Skeleton: React.FC<SkeletonProps> = ({
  width = '100%',
  height = '1rem',
  borderRadius = 6,
  circle = false,
  className = '',
  style = {},
}) => {
  const finalStyle: React.CSSProperties = {
    width: circle ? height : width,
    height: height,
    borderRadius: circle ? '50%' : borderRadius,
    ...style,
  };

  return <div className={`rudhvi-skeleton ${className}`} style={finalStyle} />;
};

/**
 * Metric Cards Row Skeleton (Used across Overview, Catalogue, Orders, Inventory)
 */
export const MetricsCardsSkeleton: React.FC<{ count?: number }> = ({ count = 4 }) => {
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: `repeat(auto-fit, minmax(220px, 1fr))`,
        gap: '1.25rem',
        marginBottom: '1.75rem',
      }}
    >
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="skeleton-card" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Skeleton width="45%" height="0.8rem" />
            <Skeleton width="28px" height="28px" circle />
          </div>
          <Skeleton width="60%" height="1.85rem" borderRadius={8} />
          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            <Skeleton width="30%" height="0.75rem" />
            <Skeleton width="45%" height="0.75rem" />
          </div>
        </div>
      ))}
    </div>
  );
};

/**
 * Table Skeleton (Used across Orders, Inventory, Pandits, Astrologers, Catalogue)
 */
export const TableSkeleton: React.FC<{ rows?: number; columns?: number }> = ({
  rows = 5,
  columns = 5,
}) => {
  return (
    <div className="skeleton-card" style={{ padding: 0, overflow: 'hidden' }}>
      {/* Top Filter & Search Bar */}
      <div
        style={{
          padding: '1.25rem 1.5rem',
          borderBottom: '1px solid #EAE5DC',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '1rem',
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', gap: '0.75rem', flex: 1, maxWidth: '420px' }}>
          <Skeleton width="100%" height="2.25rem" borderRadius={8} />
        </div>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <Skeleton width="110px" height="2.25rem" borderRadius={8} />
          <Skeleton width="120px" height="2.25rem" borderRadius={8} />
          <Skeleton width="100px" height="2.25rem" borderRadius={8} />
        </div>
      </div>

      {/* Table Header */}
      <div
        style={{
          display: 'flex',
          padding: '0.85rem 1.5rem',
          backgroundColor: '#FAF8F5',
          borderBottom: '1px solid #EAE5DC',
          gap: '1rem',
        }}
      >
        {Array.from({ length: columns }).map((_, idx) => (
          <div key={idx} style={{ flex: idx === 0 ? 1.5 : 1 }}>
            <Skeleton width="65%" height="0.8rem" />
          </div>
        ))}
      </div>

      {/* Table Rows */}
      {Array.from({ length: rows }).map((_, rowIdx) => (
        <div
          key={rowIdx}
          style={{
            display: 'flex',
            alignItems: 'center',
            padding: '1.1rem 1.5rem',
            borderBottom: rowIdx === rows - 1 ? 'none' : '1px solid #F2EFE9',
            gap: '1rem',
          }}
        >
          {Array.from({ length: columns }).map((_, colIdx) => {
            const widths = ['80%', '55%', '40%', '65%', '50%'];
            const w = widths[colIdx % widths.length];
            return (
              <div key={colIdx} style={{ flex: colIdx === 0 ? 1.5 : 1, display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <Skeleton width={w} height="0.9rem" />
                {colIdx === 0 && <Skeleton width="45%" height="0.7rem" />}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
};

/**
 * Card Grid Skeleton (Used across Puja Catalogue, Products, Banners, Campaigns)
 */
export const CardGridSkeleton: React.FC<{ count?: number }> = ({ count = 6 }) => {
  return (
    <div>
      {/* Search / Filter Bar */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '1rem',
          marginBottom: '1.5rem',
          flexWrap: 'wrap',
        }}
      >
        <Skeleton width="340px" height="2.4rem" borderRadius={8} />
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <Skeleton width="120px" height="2.4rem" borderRadius={8} />
          <Skeleton width="130px" height="2.4rem" borderRadius={8} />
        </div>
      </div>

      {/* Cards Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
          gap: '1.5rem',
        }}
      >
        {Array.from({ length: count }).map((_, idx) => (
          <div
            key={idx}
            className="skeleton-card"
            style={{ padding: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}
          >
            {/* Image Placeholder */}
            <Skeleton width="100%" height="150px" borderRadius={0} />
            <div style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.75rem', flex: 1 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Skeleton width="40%" height="0.75rem" />
                <Skeleton width="22%" height="1.1rem" borderRadius={12} />
              </div>
              <Skeleton width="85%" height="1.15rem" />
              <Skeleton width="60%" height="0.85rem" />
              <div style={{ marginTop: 'auto', paddingTop: '0.75rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Skeleton width="35%" height="1.3rem" />
                <Skeleton width="30%" height="2rem" borderRadius={8} />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/**
 * Form View Skeleton (Used across Create Puja, Add Product, Pricing Config, KYC Decision)
 */
export const FormViewSkeleton: React.FC<{ sections?: number }> = ({ sections = 2 }) => {
  return (
    <div style={{ maxWidth: '980px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', width: '50%' }}>
          <Skeleton width="65%" height="1.6rem" />
          <Skeleton width="90%" height="0.85rem" />
        </div>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <Skeleton width="90px" height="2.25rem" borderRadius={8} />
          <Skeleton width="120px" height="2.25rem" borderRadius={8} />
        </div>
      </div>

      {/* Form Sections */}
      {Array.from({ length: sections }).map((_, idx) => (
        <div key={idx} className="skeleton-card" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #EAE5DC', paddingBottom: '0.75rem' }}>
            <Skeleton width="35%" height="1.15rem" />
            <Skeleton width="15%" height="0.85rem" />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem' }}>
            {Array.from({ length: 4 }).map((_, fIdx) => (
              <div key={fIdx} style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                <Skeleton width="40%" height="0.75rem" />
                <Skeleton width="100%" height="2.4rem" borderRadius={8} />
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
            <Skeleton width="25%" height="0.75rem" />
            <Skeleton width="100%" height="4.5rem" borderRadius={8} />
          </div>
        </div>
      ))}
    </div>
  );
};

export default Skeleton;

