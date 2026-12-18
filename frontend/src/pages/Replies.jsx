import { useEffect, useState } from 'react'
import { getReplies, getAttentionReplies } from '../api'
import Table from '../components/Table'
import Badge from '../components/Badge'

const columns = [
  { key: 'id',           label: 'ID' },
  { key: 'sender_email', label: 'Sender' },
  { key: 'subject',      label: 'Subject' },
  { key: 'invoice_number', label: 'Invoice' },
  { key: 'category',     label: 'Category',
    render: r => <Badge value={r.category} /> },
  { key: 'confidence',   label: 'Confidence',
    render: r => <Badge value={r.confidence} /> },
  { key: 'requires_owner_attention', label: 'Attention',
    render: r => r.requires_owner_attention
      ? <span className="text-red-600 font-semibold text-xs">⚠️ Yes</span>
      : <span className="text-gray-400 text-xs">No</span> },
  { key: 'customer_intention', label: 'Intention' },
  { key: 'created_at',   label: 'Received',
    render: r => r.created_at ? new Date(r.created_at).toLocaleString() : '—' },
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
    <div className="space-y-6">
      <h2 className="text-xl font-bold">Customer Replies</h2>

      <div className="flex gap-2 items-center flex-wrap">
        {['all','attention'].map(t => (
          <button key={t}
            onClick={() => { setTab(t); setCat('') }}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ` +
              (tab === t ? 'bg-indigo-600 text-white' : 'bg-white border border-gray-200 text-gray-600')}
          >
            {t === 'all' ? '📬 All Replies' : '⚠️ Needs Attention'}
          </button>
        ))}
        {tab === 'all' && (
          <select
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm ml-2"
            value={catFilter} onChange={e => setCat(e.target.value)}
          >
            <option value="">All Categories</option>
            <option value="payment_claim">payment_claim</option>
            <option value="payment_promise">payment_promise</option>
            <option value="payment_delay">payment_delay</option>
            <option value="invoice_dispute">invoice_dispute</option>
            <option value="general_enquiry">general_enquiry</option>
            <option value="other">other</option>
          </select>
        )}
      </div>

      {loading && <p className="text-sm text-gray-400">Loading replies…</p>}
      {loadErr && (
        <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm">{loadErr}</div>
      )}

      {!loading && !loadErr && (
        <Table columns={columns} rows={rows} emptyMessage="No replies found." />
      )}
    </div>
  )
}
