import { useEffect, useState } from 'react'
import { getDashboardSummary } from '../api'
import StatCard from '../components/StatCard'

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
      <h2 className="text-xl font-bold mb-6">Dashboard</h2>

      {loading && <p className="text-sm text-gray-400">Loading…</p>}

      {error && (
        <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-lg text-sm">{error}</div>
      )}

      {!loading && !error && data && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard label="Total Invoices"    value={data.total_invoices}            color="indigo" />
          <StatCard label="Invoice Value"     value={`₹${data.total_invoice_value}`} color="indigo" />
          <StatCard label="Total Collected"   value={`₹${data.total_collected}`}     color="green"  />
          <StatCard label="Outstanding"       value={`₹${data.total_outstanding}`}   color="yellow" />
          <StatCard label="Overdue Invoices"  value={data.overdue_count}             color="red"
            sub={`₹${data.overdue_amount} overdue`} />
          <StatCard label="Pending Replies"   value={data.pending_owner_replies}     color="red" />
          <StatCard label="Total Customers"   value={data.total_customers}           color="gray" />
        </div>
      )}

      {!loading && !error && !data && (
        <p className="text-sm text-gray-400">No summary data available.</p>
      )}
    </div>
  )
}
