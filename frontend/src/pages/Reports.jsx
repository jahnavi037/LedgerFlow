import { useEffect, useState } from 'react'
import { getDashboardSummary, getOverdue, getAttentionReplies, getErrors } from '../api'
import StatCard from '../components/StatCard'
import Table from '../components/Table'
import Badge from '../components/Badge'

const overdueColumns = [
  { key: 'invoice_no',  label: 'Invoice No' },
  { key: 'customer_id', label: 'Customer' },
  { key: 'due_date',    label: 'Due Date' },
  { key: 'balance',     label: 'Balance', render: r => `₹${r.balance}` },
]

const errorColumns = [
  { key: 'id',          label: 'ID' },
  { key: 'source',      label: 'Source' },
  { key: 'file_or_ref', label: 'Reference' },
  { key: 'reason',      label: 'Reason' },
  { key: 'time',        label: 'Time',
    render: r => r.time ? new Date(r.time).toLocaleString() : '—' },
]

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
    <div className="space-y-8">
      <h2 className="text-xl font-bold">Reports</h2>

      {loading && <p className="text-sm text-gray-400">Loading report data…</p>}
      {loadErr && (
        <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm">{loadErr}</div>
      )}

      {!loading && !loadErr && (
        <>
          {summary && (
            <section>
              <h3 className="text-sm font-semibold text-gray-500 uppercase mb-3">Financial Overview</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <StatCard label="Total Collected"  value={`₹${summary.total_collected}`}  color="green" />
                <StatCard label="Outstanding"      value={`₹${summary.total_outstanding}`} color="yellow" />
                <StatCard label="Overdue Amount"   value={`₹${summary.overdue_amount}`}    color="red" />
                <StatCard label="Overdue Invoices" value={summary.overdue_count}            color="red" />
              </div>
            </section>
          )}

          <section>
            <h3 className="text-sm font-semibold text-gray-500 uppercase mb-3">
              Overdue Invoices ({overdue.length})
            </h3>
            <Table columns={overdueColumns} rows={overdue} emptyMessage="No overdue invoices. ✅" />
          </section>

          <section>
            <h3 className="text-sm font-semibold text-gray-500 uppercase mb-3">
              Replies Needing Attention ({replies.length})
            </h3>
            <div className="space-y-3">
              {replies.length === 0 ? (
                <p className="text-sm text-gray-400">No replies need your attention. ✅</p>
              ) : (
                replies.map(r => (
                  <div key={r.id} className="bg-white border border-gray-200 rounded-xl p-4 text-sm">
                    <div className="flex justify-between items-start">
                      <span className="font-medium">{r.sender_email}</span>
                      <Badge value={r.category} />
                    </div>
                    <p className="text-gray-600 mt-1">{r.customer_intention}</p>
                    {r.invoice_number && (
                      <p className="text-xs text-gray-400 mt-1">Invoice: {r.invoice_number}</p>
                    )}
                  </div>
                ))
              )}
            </div>
          </section>

          <section>
            <h3 className="text-sm font-semibold text-gray-500 uppercase mb-3">
              Workflow Errors ({errors.length})
            </h3>
            <Table columns={errorColumns} rows={errors} emptyMessage="No errors logged. ✅" />
          </section>
        </>
      )}
    </div>
  )
}
