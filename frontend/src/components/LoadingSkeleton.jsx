/**
 * LoadingSkeleton
 * Props: rows (number, default 5), columns (number, default 4)
 */
export default function LoadingSkeleton({ rows = 5, columns = 4 }) {
  return (
    <div style={{
      background: 'var(--color-surface)',
      borderRadius: 'var(--radius-card)',
      boxShadow: 'var(--shadow-card)',
      overflow: 'hidden',
    }}>
      <style>{`
        @keyframes lf-shimmer {
          0%   { opacity: 0.5; }
          50%  { opacity: 1; }
          100% { opacity: 0.5; }
        }
        .lf-skeleton-cell {
          animation: lf-shimmer 1.4s ease-in-out infinite;
          background: var(--color-separator);
          border-radius: 4px;
        }
      `}</style>

      {/* Header row */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: `repeat(${columns}, 1fr)`,
        gap: '12px',
        padding: '12px 16px',
        borderBottom: '1px solid var(--color-separator)',
        background: 'var(--color-bg)',
      }}>
        {Array.from({ length: columns }).map((_, i) => (
          <div key={i} className="lf-skeleton-cell" style={{ height: '12px', width: '60%' }} />
        ))}
      </div>

      {/* Data rows */}
      {Array.from({ length: rows }).map((_, rowIdx) => (
        <div
          key={rowIdx}
          style={{
            display: 'grid',
            gridTemplateColumns: `repeat(${columns}, 1fr)`,
            gap: '12px',
            padding: '14px 16px',
            borderBottom: rowIdx < rows - 1 ? '1px solid var(--color-separator)' : 'none',
          }}
        >
          {Array.from({ length: columns }).map((_, colIdx) => (
            <div
              key={colIdx}
              className="lf-skeleton-cell"
              style={{
                height: '14px',
                width: colIdx === 0 ? '80%' : colIdx === columns - 1 ? '40%' : '70%',
                animationDelay: `${(rowIdx * columns + colIdx) * 60}ms`,
              }}
            />
          ))}
        </div>
      ))}
    </div>
  )
}
