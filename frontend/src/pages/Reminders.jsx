import { useEffect, useState } from 'react'
import { getDueSoon, getOverdue, getReminders } from '../api'
import Table from '../components/Table'
import Badge from '../components/Badge'
import PageHeader from '../components/PageHeader'
import LoadingSkeleton from '../components/LoadingSkeleton'
import ErrorBanner from '../components/ErrorBanner'

const invoiceColumns = [
  { key: 'invoice_no',  label: 'Invoice No' },
  { key: 'customer_id', label: 'Customer' },
  { key: 'due_date',    label: 'Due Date', tabular: true },
  { key: 'balance',     label: 'Balance', align: 'right', tabular: true, render: r => `₹${r.balance}` },
  { key: 'status',      label: 'Status',  render: r => <Badge value={r.status} /> },
]

const reminderColumns = [
  { key: 'id',         label: 'ID', tabular: true },
  { key: 'invoice_id', label: 'Invoice ID', tabular: true },
  { key: 'channel',    label: 'Channel' },
  { key: 'result',     label: 'Result' },
  { key: 'sent_on',    label: 'Sent On', tabular: true,
    render: r => r.sent_on ? new Date(r.sent_on).toLocaleString() : '—' },
]

const tabDefs = [
  { id: 'overdue',  label: 'Overdue' },
  { id: 'due_soon', label: 'Due Soon' },
  { id: 'history',  label: 'History' },
]

export default function Reminders() {
  const [dueSoon, setDueSoon] = useState([])
  const [overdue, setOverdue] = useState([])
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadErr, setLoadErr] = useState('')
  const [tab, setTab]         = useState('overdue')

  useEffect(() => {
    setLoading(true)
    setLoadErr('')
    Promise.all([
      getDueSoon().then(r => setDueSoon(r.data)),
      getOverdue().then(r => setOverdue(r.data)),
      getReminders().then(r => setHistory(r.data)),
    ])
      .catch(e => setLoadErr(e.response?.data?.detail ?? 'Failed to load reminders'))
      .finally(() => setLoading(false))
  }, [])

  const countFor = { overdue: overdue.length, due_soon: dueSoon.length, history: history.length }

  return (
    <div>
      <PageHeader title="Reminders" />

      {loadErr && <ErrorBanner message={loadErr} onDismiss={() => setLoadErr('')} />}

      {/* Segmented control */}
      <div
        role="tablist"
        aria-label="Reminder tabs"
        style={{
          display: 'inline-flex',
          marginBottom: '16px',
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
            onClick={() => setTab(t.id)}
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
            {!loading && (
              <span style={{
                marginLeft: '6px',
                fontSize: '11px',
                opacity: 0.75,
              }}>
                ({countFor[t.id]})
              </span>
            )}
          </button>
        ))}
      </div>

      {loading && <LoadingSkeleton rows={5} columns={5} />}

      {!loading && !loadErr && (
        <>
          {tab === 'overdue'  && <Table columns={invoiceColumns}  rows={overdue}  emptyMessage="No overdue invoices." />}
          {tab === 'due_soon' && <Table columns={invoiceColumns}  rows={dueSoon}  emptyMessage="No invoices due soon." />}
          {tab === 'history'  && <Table columns={reminderColumns} rows={history}  emptyMessage="No reminder history." />}
        </>
      )}
    </div>
  )
}
