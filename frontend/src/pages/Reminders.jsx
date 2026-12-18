import { useEffect, useState } from 'react'
import { getDueSoon, getOverdue, getReminders } from '../api'
import Table from '../components/Table'
import Badge from '../components/Badge'

const invoiceColumns = [
  { key: 'invoice_no',  label: 'Invoice No' },
  { key: 'customer_id', label: 'Customer' },
  { key: 'due_date',    label: 'Due Date' },
  { key: 'balance',     label: 'Balance', render: r => `₹${r.balance}` },
  { key: 'status',      label: 'Status',  render: r => <Badge value={r.status} /> },
]

const reminderColumns = [
  { key: 'id',         label: 'ID' },
  { key: 'invoice_id', label: 'Invoice ID' },
  { key: 'channel',    label: 'Channel' },
  { key: 'result',     label: 'Result' },
  { key: 'sent_on',    label: 'Sent On',
    render: r => r.sent_on ? new Date(r.sent_on).toLocaleString() : '—' },
]

export default function Reminders() {
  const [dueSoon, setDueSoon]       = useState([])
  const [overdue, setOverdue]       = useState([])
  const [history, setHistory]       = useState([])
  const [loading, setLoading]       = useState(true)
  const [loadErr, setLoadErr]       = useState('')
  const [tab, setTab]               = useState('overdue')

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

  const tabs = [
    { id: 'overdue',  label: `🔴 Overdue (${overdue.length})` },
    { id: 'due_soon', label: `🟡 Due Soon (${dueSoon.length})` },
    { id: 'history',  label: '📋 History' },
  ]

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-bold">Reminders</h2>

      {loading && <p className="text-sm text-gray-400">Loading reminders…</p>}
      {loadErr && (
        <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm">{loadErr}</div>
      )}

      {!loading && !loadErr && (
        <>
          <div className="flex gap-2">
            {tabs.map(t => (
              <button key={t.id}
                onClick={() => setTab(t.id)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ` +
                  (tab === t.id ? 'bg-indigo-600 text-white' : 'bg-white border border-gray-200 text-gray-600')}
              >
                {t.label}
              </button>
            ))}
          </div>

          {tab === 'overdue'  && <Table columns={invoiceColumns}  rows={overdue}  emptyMessage="No overdue invoices." />}
          {tab === 'due_soon' && <Table columns={invoiceColumns}  rows={dueSoon}  emptyMessage="No invoices due soon." />}
          {tab === 'history'  && <Table columns={reminderColumns} rows={history}  emptyMessage="No reminder history." />}
        </>
      )}
    </div>
  )
}
