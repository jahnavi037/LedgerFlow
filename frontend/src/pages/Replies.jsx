import { useEffect, useState } from 'react'
import { getReplies, getAttentionReplies } from '../api'
import Table from '../components/Table'
import Badge from '../components/Badge'
import PageHeader from '../components/PageHeader'
import LoadingSkeleton from '../components/LoadingSkeleton'
import ErrorBanner from '../components/ErrorBanner'

const columns = [
  { key: 'id',           label: 'ID', tabular: true },
  { key: 'sender_email', label: 'Sender' },
  { key: 'subject',      label: 'Subject' },
  { key: 'invoice_number', label: 'Invoice', tabular: true },
  { key: 'category',     label: 'Category',
    render: r => <Badge value={r.category} /> },
  { key: 'confidence',   label: 'Confidence',
    render: r => <Badge value={r.confidence} /> },
  { key: 'requires_owner_attention', label: 'Attention',
    render: r => r.requires_owner_attention
      ? <span style={{ color: 'var(--color-red)', fontWeight: '600', fontSize: '12px' }}>Yes</span>
      : <span style={{ color: 'var(--color-text-secondary)', fontSize: '12px' }}>No</span> },
  { key: 'customer_intention', label: 'Intention' },
  { key: 'created_at',   label: 'Received', tabular: true,
    render: r => r.created_at ? new Date(r.created_at).toLocaleString() : '—' },
]

const tabDefs = [
  { id: 'all',       label: 'All Replies' },
  { id: 'attention', label: 'Needs Attention' },
]

const categoryOptions = [
  { value: '', label: 'All Categories' },
  { value: 'payment_claim',   label: 'Payment claim' },
  { value: 'payment_promise', label: 'Payment promise' },
  { value: 'payment_delay',   label: 'Payment delay' },
  { value: 'invoice_dispute', label: 'Invoice dispute' },
  { value: 'general_enquiry', label: 'General enquiry' },
  { value: 'other',           label: 'Other' },
]

export default function Replies() {
  const [rows, setRows]       = useState([])
  const [loading, setLoading] = useState(true)
  const [loadErr, setLoadErr] = useState('')
  const [tab, setTab]         = useState('all')
  const [catFilter, setCat]   = useState('')

  const load = () => {
    setLoading(true)
    setLoadErr('')
    const request = tab === 'attention'
      ? getAttentionReplies()
      : getReplies(catFilter ? { category: catFilter } : {})
    request
      .then(r => setRows(r.data))
      .catch(e => setLoadErr(e.response?.data?.detail ?? 'Failed to load replies'))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [tab, catFilter])

  return (
    <div>
      <PageHeader title="Customer Replies" />

      {/* Segmented control + category filter */}
      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center', marginBottom: '16px' }}>
        <div
          role="tablist"
          aria-label="Reply tabs"
          style={{
            display: 'inline-flex',
            borderRadius: 'var(--radius-control)',
            overflow: 'hidden',
            border: '1px solid var(--color-separator)',
          }}
        >
          {tabDefs.map((t, i) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => { setTab(t.id); setCat('') }}
              style={{
                padding: '7px 14px',
                fontSize: '13px',
                fontWeight: '500',
                border: 'none',
                borderRight: i < tabDefs.length - 1 ? '1px solid var(--color-separator)' : 'none',
                cursor: 'pointer',
                background: tab === t.id ? 'var(--color-accent)' : 'var(--color-surface)',
                color: tab === t.id ? 'var(--color-on-accent)' : 'var(--color-text)',
                transition: 'background var(--transition-default), color var(--transition-default)',
              }}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === 'all' && (
          <div>
            <label htmlFor="reply-cat-filter" style={{
              fontSize: '11px',
              fontWeight: '500',
              color: 'var(--color-text-secondary)',
              marginRight: '6px',
            }}>
              Category:
            </label>
            <select
              id="reply-cat-filter"
              value={catFilter}
              onChange={e => setCat(e.target.value)}
              style={{
                border: '1px solid var(--color-separator)',
                borderRadius: 'var(--radius-control)',
                padding: '7px 10px',
                fontSize: '13px',
                color: 'var(--color-text)',
                background: 'var(--color-surface)',
                outline: 'none',
              }}
            >
              {categoryOptions.map(o => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>
        )}
      </div>

      {loadErr && <ErrorBanner message={loadErr} onDismiss={() => setLoadErr('')} />}
      {loading && <LoadingSkeleton rows={5} columns={9} />}

      {!loading && !loadErr && (
        <Table columns={columns} rows={rows} emptyMessage="No replies found." />
      )}
    </div>
  )
}
