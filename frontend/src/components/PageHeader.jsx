/**
 * PageHeader
 * Props: title (string), subtitle (string, optional), actions (ReactNode, optional)
 */
export default function PageHeader({ title, subtitle, actions }) {
  return (
    <div style={{
      display: 'flex',
      alignItems: 'flex-start',
      justifyContent: 'space-between',
      gap: '16px',
      marginBottom: '24px',
      flexWrap: 'wrap',
    }}>
      <div>
        <h1 style={{
          margin: 0,
          fontSize: '22px',
          fontWeight: '600',
          color: 'var(--color-text)',
          letterSpacing: '-0.3px',
          lineHeight: '1.2',
        }}>
          {title}
        </h1>
        {subtitle && (
          <p style={{
            margin: '4px 0 0',
            fontSize: '13px',
            color: 'var(--color-text-secondary)',
          }}>
            {subtitle}
          </p>
        )}
      </div>
      {actions && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
          {actions}
        </div>
      )}
    </div>
  )
}
