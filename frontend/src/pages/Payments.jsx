import { useEffect, useState } from 'react'
import { getPayments, recordPayment, verifyPayment, reversePayment } from '../api'
import Table from '../components/Table'
import Badge from '../components/Badge'

const emptyForm = { reference: '', invoice_id: '', amount: '', paid_on: '' }

export default function Payments() {
  const [rows, setRows]       = useState([])
  const [loading, setLoading] = useState(true)
  const [loadErr, setLoadErr] = useState('')
  const [form, setForm]       = useState(emptyForm)
  const [filterInv, setFI]    = useState('')
  const [msg, setMsg]         = useState('')
  const [err, setErr]         = useState('')

  const load = () => {
    setLoading(true)
    setLoadErr('')
    getPayments(filterInv || undefined)
      .then(r => setRows(r.data))
      .catch(e => setLoadErr(e.response?.data?.detail ?? 'Failed to load payments'))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [filterInv])

  const handleCreate = (e) => {
    e.preventDefault(); setMsg(''); setErr('')
    recordPayment({ ...form, invoice_id: parseInt(form.invoice_id), amount: parseFloat(form.amount) })
      .then(() => { setMsg('Payment recorded — pending verification.'); setForm(emptyForm); load() })
      .catch(e  => setErr(e.response?.data?.detail ?? 'Error'))
  }

  const handleVerify = (id) => {
    if (!confirm('Verify this payment? This will update the invoice balance.')) return
    verifyPayment(id)
      .then(() => { setMsg('Payment verified.'); load() })
      .catch(e => setErr(e.response?.data?.detail ?? 'Error'))
  }

  const handleReverse = (id) => {
    if (!confirm('Reverse this payment? This will remove it from the invoice balance.')) return
    reversePayment(id)
      .then(() => { setMsg('Payment reversed.'); load() })
      .catch(e => setErr(e.response?.data?.detail ?? 'Error'))
  }

  const columns = [
    { key: 'id',          label: 'ID' },
    { key: 'reference',   label: 'Reference' },
    { key: 'invoice_no',  label: 'Invoice' },
    { key: 'amount',      label: 'Amount', render: r => `₹${r.amount}` },
    { key: 'paid_on',     label: 'Paid On' },
    { key: 'verification_status', label: 'Status',
      render: r => <Badge value={r.verification_status} /> },
    { key: 'actions', label: 'Actions',
      render: r => (
        <div className="flex gap-2">
          {r.verification_status === 'Pending verification' && (
            <button onClick={() => handleVerify(r.id)}
              className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-lg hover:bg-green-200">
              Verify
            </button>
          )}
          {r.verification_status === 'Verified' && (
            <button onClick={() => handleReverse(r.id)}
              className="text-xs bg-red-100 text-red-700 px-2 py-1 rounded-lg hover:bg-red-200">
              Reverse
            </button>
          )}
        </div>
      )
    },
  ]

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-bold">Payments</h2>

      <div className="flex gap-3 text-sm items-center">
        <input className="border border-gray-300 rounded-lg px-3 py-2 w-40"
          placeholder="Filter by Invoice ID"
          value={filterInv} onChange={e => setFI(e.target.value)} />
        <button className="text-gray-400 text-xs" onClick={() => setFI('')}>Clear</button>
      </div>

      {msg && <p className="text-green-600 text-sm">{msg}</p>}
      {err && <p className="text-red-600 text-sm">{err}</p>}

      {loading && <p className="text-sm text-gray-400">Loading payments…</p>}
      {loadErr && (
        <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm">{loadErr}</div>
      )}

      {!loading && !loadErr && (
        <Table columns={columns} rows={rows} emptyMessage="No payments found." />
      )}

      <details className="bg-white border border-gray-200 rounded-xl p-4">
        <summary className="cursor-pointer text-sm font-semibold text-indigo-700">+ Record Payment</summary>
        <p className="text-xs text-yellow-700 bg-yellow-50 rounded-lg p-2 mt-3">
          ⚠️ Recording a payment does not update the invoice balance. A payment must be manually verified first.
        </p>
        <form onSubmit={handleCreate} className="mt-3 grid grid-cols-2 gap-3 text-sm">
          {[
            ['reference','Reference / UTR'],['invoice_id','Invoice ID'],
            ['amount','Amount'],['paid_on','Paid On (YYYY-MM-DD)']
          ].map(([f, label]) => (
            <div key={f}>
              <label className="block text-xs text-gray-500 mb-1">{label}</label>
              <input className="w-full border border-gray-300 rounded-lg px-3 py-2"
                value={form[f]} onChange={e => setForm({...form, [f]: e.target.value})} />
            </div>
          ))}
          <div className="col-span-2">
            <button className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm">Record</button>
          </div>
        </form>
      </details>
    </div>
  )
}
