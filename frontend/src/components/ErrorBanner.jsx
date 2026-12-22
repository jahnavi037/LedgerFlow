/**
 * ErrorBanner
 * Props: message (string), onDismiss (function, optional)
 */
export default function ErrorBanner({ message, onDismiss }) {
  return (
    <div
      role="alert"
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '12px',
        padding: '12px 16px',
        marginBottom: '16px',
        background: 'rgba(255, 59, 48, 0.08)',
        border: '1px solid rgba(255, 59, 48, 0.2)',
        borderLeft: '4px solid var(--color-red)',
        borderRadius: 'var(--radius-control)',
        fontSize: '13px',
        color: 'var(--color-red)',
      }}
    >
      <span>{message}</span>
      {onDismiss && (
        <button
          onClick={onDismiss}
          aria-label="Dismiss error"
          style={{
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            color: 'var(--color-red)',
            fontSize: '16px',
            lineHeight: 1,
            padding: '0 4px',
            flexShrink: 0,
          }}
        >
          ✕
        </button>
      )}
    </div>
  )
}
