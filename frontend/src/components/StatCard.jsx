const colorMap = {
  green:  'var(--color-green)',
  orange: 'var(--color-orange)',
  red:    'var(--color-red)',
  grey:   'var(--color-grey)',
  accent: 'var(--color-accent)',
  // Legacy aliases kept for existing callers
  indigo: 'var(--color-accent)',
  yellow: 'var(--color-orange)',
  gray:   'var(--color-grey)',
}

export default function StatCard({ label, value, sub, color = 'accent' }) {
  const borderColor = colorMap[color] ?? 'var(--color-accent)'

  return (
    <div style={{
      position: 'relative',
      background: 'var(--color-surface)',
      borderRadius: 'var(--radius-card)',
      boxShadow: 'var(--shadow-card)',
      padding: '16px 16px 16px 20px',
      overflow: 'hidden',
    }}>
      {/* Coloured left-border indicator */}
      <div style={{
        position: 'absolute',
        left: 0,
        top: 0,
        bottom: 0,
        width: '4px',
        background: borderColor,
        borderRadius: 'var(--radius-card) 0 0 var(--radius-card)',
      }} aria-hidden="true" />

      <p style={{
        margin: 0,
        fontSize: '12px',
        fontWeight: '500',
        color: 'var(--color-text-secondary)',
        textTransform: 'uppercase',
        letterSpacing: '0.05em',
      }}>
        {label}
      </p>
      <p className="tabular" style={{
        margin: '6px 0 0',
        fontSize: '24px',
        fontWeight: '600',
        color: 'var(--color-text)',
        lineHeight: 1.1,
      }}>
        {value ?? '—'}
      </p>
      {sub && (
        <p className="tabular" style={{
          margin: '4px 0 0',
          fontSize: '12px',
          color: 'var(--color-text-secondary)',
        }}>
          {sub}
        </p>
      )}
    </div>
  )
}
