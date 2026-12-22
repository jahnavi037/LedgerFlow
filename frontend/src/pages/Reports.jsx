import { useEffect, useState } from 'react'
import { getDashboardSummary, getOverdue, getAttentionReplies, getErrors } from '../api'
import StatCard from '../components/StatCard'
import Table from '../components/Table'
import Badge from '../components/Badge'
import PageHeader from '../components/PageHeader'
import LoadingSkeleton from '../components/LoadingSkeleton'
import ErrorBanner from '../components/ErrorBanner'

const overdueColumns = [
  { key: 'invoice_no',  label: 'Invoice No' },
  { key: 'customer_id', label: 'Customer' },
  { key: 'due_date',    label: 'Due Date', tabular: true },
  { key: 'balance',     label: 'Balance', align: 'right', tabular: true, render: r => `₹${r.balance}` },
]

const errorColumns = [
  { key: 'id',          label: 'ID', tabular: true },
  { key: 'source',      label: 'Source' },
  { key: 'file_or_ref', label: 'Reference' },
  { key: 'reason',      label: 'Reason' },
  { key: 'time',        label: 'Time', tabular: true,
    render: r => r.time ? new Date(r.time).toLocaleString() : '—' },
]

const sectionHeadStyle = {
  margin: '0 0 12px',
  fontSize: '13px',
  fontWeight: '600',
  color: 'var(--color-text-secondary)',
  textTransform: 'uppercase',
  letterSpacing: '0.07em',
}

export default function Reports() {
  const [summary,  setSummary]  = useState(null)
  const [overdue,  setOverdue]  = useState([])
  const [replies,  setReplies]  = useState([])
  const [errors,   setErrors]   = useState([])
  const [loading,  setLoading]  = useState(true)
  const [loadErr,  setLoadErr]  = useState('')

  useEffect(() => {
    setLoading(true)
    setLoadErr('')
    Promise.all([
      getDashboardSummary().then(r => setSummary(r.data)),
      getOverdue().then(r => setOverdue(r.data)),
      getAttentionReplies().then(r => setReplies(r.data)),
      getErrors().then(r => setErrors(r.data)),
    ])
      .catch(e => setLoadErr(e.response?.data?.detail ?? 'Failed to load report data'))
      .finally(() => setLoading(false))
  }, [])

  return (
    <div>
      <PageHeader title="Reports" />

      {loadErr && <ErrorBanner message={loadErr} onDismiss={() => setLoadErr('')} />}
      {loading && <LoadingSkeleton rows={6} columns={4} />}

      {!loading && !loadErr && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>

          {summary && (
            <section>
              <h2 style={sectionHeadStyle}>Financial Overview</h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: '12px' }}>
                <StatCard label="Total Collected"  value={`₹${summary.total_collected}`}  color="green" />
                <StatCard label="Outstanding"      value={`₹${summary.total_outstanding}`} color="orange" />
                <StatCard label="Overdue Amount"   value={`₹${summary.overdue_amount}`}    color="red" />
                <StatCard label="Overdue Invoices" value={summary.overdue_count}            color="red" />
              </div>
            </section>
          )}

          <section>
            <h2 style={sectionHeadStyle}>Overdue Invoices ({overdue.length})</h2>
            <Table columns={overdueColumns} rows={overdue} emptyMessage="No overdue invoices." />
          </section>

          <section>
            <h2 style={sectionHeadStyle}>Replies Needing Attention ({replies.length})</h2>
            {replies.length === 0 ? (
              <p style={{ fontSize: '13px', color: 'var(--color-text-secondary)' }}>No replies need your attention.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {replies.map(r => (
                  <div key={r.id} style={{
                    background: 'var(--color-surface)',
                    borderRadius: 'var(--radius-card)',
                    boxShadow: 'var(--shadow-card)',
                    border: '1px solid var(--color-separator)',
                    padding: '14px 16px',
                    fontSize: '13px',
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                      <span style={{ fontWeight: '500', color: 'var(--color-text)' }}>{r.sender_email}</span>
                      <Badge value={r.category} />
                    </div>
                    <p style={{ margin: '6px 0 0', color: 'var(--color-text-secondary)' }}>{r.customer_intention}</p>
                    {r.invoice_number && (
                      <p className="tabular" style={{ margin: '4px 0 0', fontSize: '12px', color: 'var(--color-text-secondary)' }}>
                        Invoice: {r.invoice_number}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          <section>
            <h2 style={sectionHeadStyle}>Workflow Errors ({errors.length})</h2>
            <Table columns={errorColumns} rows={errors} emptyMessage="No errors logged." />
          </section>

        </div>
      )}
    </div>
  )
}
