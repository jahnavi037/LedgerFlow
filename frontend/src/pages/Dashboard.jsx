import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getDashboardSummary } from '../api'
import StatCard from '../components/StatCard'
import PageHeader from '../components/PageHeader'
import LoadingSkeleton from '../components/LoadingSkeleton'
import ErrorBanner from '../components/ErrorBanner'

function FlowArrow() {
  return (
    <div aria-hidden="true" style={{
      display: 'flex',
      alignItems: 'center',
      color: 'var(--color-text-secondary)',
      flexShrink: 0,
    }}>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="9 18 15 12 9 6"/>
      </svg>
    </div>
  )
}

export default function Dashboard() {
  const [data, setData]       = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState('')

  useEffect(() => {
    setLoading(true)
    getDashboardSummary()
      .then(r => setData(r.data))
      .catch(e => setError(e.response?.data?.detail ?? 'Failed to load summary'))
      .finally(() => setLoading(false))
  }, [])

  return (
    <div>
      <PageHeader title="Dashboard" subtitle="LedgerFlow" />

      {loading && <LoadingSkeleton rows={4} columns={4} />}

      {error && (
        <ErrorBanner message={error} onDismiss={() => setError('')} />
      )}

      {!loading && !error && data && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>

          {/* ── Flow panel ──────────────────────────────────── */}
          <section aria-label="Money flow">
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              flexWrap: 'wrap',
            }}>
              <div style={{ flex: '1 1 140px', minWidth: '120px' }}>
                <StatCard
                  label="Invoice Value"
                  value={`₹${data.total_invoice_value}`}
                  color="accent"
                />
              </div>
              <FlowArrow />
              <div style={{ flex: '1 1 140px', minWidth: '120px' }}>
                <StatCard
                  label="Collected"
                  value={`₹${data.total_collected}`}
                  color="green"
                />
              </div>
              <FlowArrow />
              <div style={{ flex: '1 1 140px', minWidth: '120px' }}>
                <StatCard
                  label="Outstanding"
                  value={`₹${data.total_outstanding}`}
                  color="orange"
                />
              </div>
              <FlowArrow />
              <div style={{ flex: '1 1 140px', minWidth: '120px' }}>
                <StatCard
                  label="Overdue"
                  value={`₹${data.overdue_amount}`}
                  sub="subset of outstanding"
                  color="red"
                />
              </div>
            </div>

            {/* Proportional bar */}
            {(() => {
              const total = Number(data.total_invoice_value) || 0
              const collected = Number(data.total_collected) || 0
              const outstanding = Number(data.total_outstanding) || 0
              const collectedPct  = total > 0 ? Math.min(100, (collected / total) * 100) : 0
              const outstandingPct = total > 0 ? Math.min(100, (outstanding / total) * 100) : 0
              return (
                <div style={{ marginTop: '12px' }}>
                  <div
                    role="img"
                    aria-label={`${collectedPct.toFixed(0)}% collected, ${outstandingPct.toFixed(0)}% outstanding`}
                    style={{
                      height: '8px',
                      borderRadius: '999px',
                      background: 'var(--color-separator)',
                      overflow: 'hidden',
                      display: 'flex',
                    }}
                  >
                    {total > 0 && (
                      <>
                        <div style={{
                          width: `${collectedPct}%`,
                          background: 'var(--color-green)',
                          transition: 'width 400ms ease-out',
                        }} />
                        <div style={{
                          width: `${outstandingPct}%`,
                          background: 'var(--color-orange)',
                          transition: 'width 400ms ease-out',
                        }} />
                      </>
                    )}
                  </div>
                  <div style={{
                    display: 'flex',
                    gap: '16px',
                    marginTop: '6px',
                    fontSize: '11px',
                    color: 'var(--color-text-secondary)',
                  }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--color-green)', display: 'inline-block' }} aria-hidden="true" />
                      Collected {collectedPct.toFixed(0)}%
                    </span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--color-orange)', display: 'inline-block' }} aria-hidden="true" />
                      Outstanding {outstandingPct.toFixed(0)}%
                    </span>
                  </div>
                </div>
              )
            })()}
          </section>

          {/* ── Needs attention ─────────────────────────────── */}
          <section aria-label="Needs attention">
            <h2 style={{
              margin: '0 0 12px',
              fontSize: '13px',
              fontWeight: '600',
              color: 'var(--color-text-secondary)',
              textTransform: 'uppercase',
              letterSpacing: '0.07em',
            }}>
              Needs attention
            </h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '12px' }}>
              <Link to="/reminders" style={{ textDecoration: 'none' }}>
                <StatCard
                  label="Overdue Invoices"
                  value={data.overdue_count}
                  sub="Tap to view reminders"
                  color="red"
                />
              </Link>
              <Link to="/replies" style={{ textDecoration: 'none' }}>
                <StatCard
                  label="Pending Replies"
                  value={data.pending_owner_replies}
                  sub="Tap to view replies"
                  color="orange"
                />
              </Link>
            </div>
          </section>

          {/* ── Remaining metrics ───────────────────────────── */}
          <section aria-label="Overview metrics">
            <h2 style={{
              margin: '0 0 12px',
              fontSize: '13px',
              fontWeight: '600',
              color: 'var(--color-text-secondary)',
              textTransform: 'uppercase',
              letterSpacing: '0.07em',
            }}>
              Overview
            </h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: '12px' }}>
              <StatCard label="Total Invoices"  value={data.total_invoices}  color="accent" />
              <StatCard label="Total Customers" value={data.total_customers} color="grey" />
            </div>
          </section>

        </div>
      )}

      {!loading && !error && !data && (
        <p style={{ fontSize: '13px', color: 'var(--color-text-secondary)' }}>No summary data available.</p>
      )}
    </div>
  )
}
