/**
 * EmptyState
 * Props: icon (SVG element, optional), message (string), subMessage (string, optional)
 */
export default function EmptyState({ icon, message, subMessage }) {
  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '48px 24px',
      textAlign: 'center',
      color: 'var(--color-text-secondary)',
    }}>
      {icon && (
        <div style={{ marginBottom: '12px', opacity: 0.4 }}>
          {icon}
        </div>
      )}
      <p style={{
        margin: 0,
        fontSize: '15px',
        fontWeight: '500',
        color: 'var(--color-text)',
      }}>
        {message}
      </p>
      {subMessage && (
        <p style={{
          margin: '6px 0 0',
          fontSize: '13px',
          color: 'var(--color-text-secondary)',
          maxWidth: '320px',
        }}>
          {subMessage}
        </p>
      )}
    </div>
  )
}
