import { useEffect, useState } from 'react'
import { getInvoices, createInvoice } from '../api'
import Table from '../components/Table'
import Badge from '../components/Badge'

const columns = [
  { key: 'invoice_key',  label: 'Invoice Key' },
  { key: 'invoice_no',   label: 'Invoice No' },
  { key: 'customer_id',  label: 'Customer' },
  { key: 'invoice_date', label: 'Date' },
  { key: 'due_date',     label: 'Due Date' },
  { key: 'amount',       label: 'Amount',  render: r => `₹${r.amount}` },
  { key: 'amount_paid',  label: 'Paid',    render: r => `₹${r.amount_paid}` },
  { key: 'balance',      label: 'Balance', render: r => `₹${r.balance}` },
  { key: 'status',       label: 'Status',  render: r => <Badge value={r.status} /> },
]

const emptyForm = {
  customer_id: '', invoice_no: '', invoice_date: '', due_date: '',
  amount_before_tax: '', amount: ''
}

export default function Invoices() {
  const [rows, setRows]           = useState([])
  const [loading, setLoading]     = useState(true)
  const [loadErr, setLoadErr]     = useState('')
  const [filterCustomer, setFC]   = useState('')
  const [filterStatus, setFS]     = useState('')
  const [form, setForm]           = useState(emptyForm)
  const [msg, setMsg]             = useState('')
  const [err, setErr]             = useState('')

  const load = () => {
    const params = {}
    if (filterCustomer) params.customer_id = filterCustomer
    if (filterStatus)   params.status      = filterStatus
    setLoading(true)
    setLoadErr('')
    getInvoices(params)
      .then(r => setRows(r.data))
      .catch(e => setLoadErr(e.response?.data?.detail ?? 'Failed to load invoices'))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [filterCustomer, filterStatus])

  const handleCreate = (e) => {
    e.preventDefault(); setMsg(''); setErr('')
    const payload = { ...form }
    if (!payload.amount_before_tax) delete payload.amount_before_tax
    createInvoice(payload)
      .then(() => { setMsg('Invoice created.'); setForm(emptyForm); load() })
      .catch(e  => setErr(e.response?.data?.detail ?? 'Error'))
  }

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-bold">Invoices</h2>

      <div className="flex gap-3 text-sm">
        <input className="border border-gray-300 rounded-lg px-3 py-2 w-40"
          placeholder="Customer ID" value={filterCustomer}
          onChange={e => setFC(e.target.value)} />
        <select className="border border-gray-300 rounded-lg px-3 py-2"
          value={filterStatus} onChange={e => setFS(e.target.value)}>
          <option value="">All Statuses</option>
          <option>Unpaid</option>
          <option>Partially Paid</option>
          <option>Paid</option>
        </select>
        <button className="text-gray-400 text-xs" onClick={() => { setFC(''); setFS('') }}>Clear</button>
      </div>

      {loading && <p className="text-sm text-gray-400">Loading invoices…</p>}
      {loadErr && (
        <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm">{loadErr}</div>
      )}

      {!loading && !loadErr && (
        <Table columns={columns} rows={rows} emptyMessage="No invoices found." />
      )}

      <details className="bg-white border border-gray-200 rounded-xl p-4">
        <summary className="cursor-pointer text-sm font-semibold text-indigo-700">+ Add Invoice</summary>
        <form onSubmit={handleCreate} className="mt-4 grid grid-cols-2 gap-3 text-sm">
          {[
            ['customer_id','Customer ID'],['invoice_no','Invoice No'],
            ['invoice_date','Invoice Date (YYYY-MM-DD)'],['due_date','Due Date (YYYY-MM-DD)'],
            ['amount_before_tax','Amount Before Tax (optional)'],['amount','Total Amount'],
          ].map(([f, label]) => (
            <div key={f}>
              <label className="block text-xs text-gray-500 mb-1">{label}</label>
              <input className="w-full border border-gray-300 rounded-lg px-3 py-2"
                value={form[f]} onChange={e => setForm({...form, [f]: e.target.value})} />
            </div>
          ))}
          {msg && <p className="col-span-2 text-green-600 text-xs">{msg}</p>}
          {err && <p className="col-span-2 text-red-600 text-xs">{err}</p>}
          <div className="col-span-2">
            <button className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm">Create</button>
          </div>
        </form>
      </details>
    </div>
  )
}
