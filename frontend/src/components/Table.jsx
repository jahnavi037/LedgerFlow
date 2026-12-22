export default function Table({ columns, rows, emptyMessage = 'No records found.' }) {
  return (
    <div style={{
      overflowX: 'auto',
      borderRadius: 'var(--radius-card)',
      boxShadow: 'var(--shadow-card)',
      background: 'var(--color-surface)',
      border: '1px solid var(--color-separator)',
    }}>
      <table style={{ minWidth: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
        <thead>
          <tr>
            {columns.map((col) => (
              <th
                key={col.key}
                style={{
                  position: 'sticky',
                  top: 0,
                  background: 'var(--color-surface)',
                  padding: '10px 16px',
                  textAlign: col.align === 'right' ? 'right' : 'left',
                  fontSize: '11px',
                  fontWeight: '600',
                  color: 'var(--color-text-secondary)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em',
                  borderBottom: '1px solid var(--color-separator)',
                  whiteSpace: 'nowrap',
                  zIndex: 1,
                }}
              >
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td
                colSpan={columns.length}
                style={{
                  padding: '32px 16px',
                  textAlign: 'center',
                  color: 'var(--color-text-secondary)',
                  fontSize: '13px',
                }}
              >
                {emptyMessage}
              </td>
            </tr>
          ) : (
            rows.map((row, i) => (
              <tr
                key={i}
                style={{
                  borderBottom: i < rows.length - 1 ? '1px solid var(--color-separator)' : 'none',
                  transition: 'background var(--transition-default)',
                }}
                onMouseEnter={e => e.currentTarget.style.background = 'var(--color-bg)'}
                onMouseLeave={e => e.currentTarget.style.background = ''}
              >
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={col.tabular ? 'tabular' : undefined}
                    style={{
                      padding: '12px 16px',
                      color: 'var(--color-text)',
                      textAlign: col.align === 'right' ? 'right' : 'left',
                      whiteSpace: col.nowrap ? 'nowrap' : undefined,
                    }}
                  >
                    {col.render ? col.render(row) : row[col.key] ?? '—'}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  )
}
