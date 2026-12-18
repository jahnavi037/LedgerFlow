import { useEffect, useState } from 'react'
import { getCustomers, createCustomer } from '../api'
import Table from '../components/Table'

const columns = [
  { key: 'customer_id', label: 'ID' },
  { key: 'name',        label: 'Name' },
  { key: 'email',       label: 'Email' },
  { key: 'whatsapp',    label: 'WhatsApp' },
  { key: 'language',    label: 'Language' },
  { key: 'risk_score',  label: 'Risk Score' },
]

const empty = { customer_id: '', name: '', email: '', whatsapp: '', language: 'English' }

export default function Customers() {
  const [rows, setRows]       = useState([])
  const [loading, setLoading] = useState(true)
  const [loadErr, setLoadErr] = useState('')
  const [search, setSearch]   = useState('')
  const [form, setForm]       = useState(empty)
  const [msg, setMsg]         = useState('')
  const [err, setErr]         = useState('')

  const load = (s = '') => {
    setLoading(true)
    setLoadErr('')
    getCustomers(s)
      .then(r => setRows(r.data))
      .catch(e => setLoadErr(e.response?.data?.detail ?? 'Failed to load customers'))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  const handleSearch = (e) => {
    e.preventDefault()
    load(search)
  }

  const handleCreate = (e) => {
    e.preventDefault()
    setMsg(''); setErr('')
    createCustomer(form)
      .then(() => { setMsg('Customer created.'); setForm(empty); load() })
      .catch(e  => setErr(e.response?.data?.detail ?? 'Error'))
  }

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-bold">Customers</h2>

      {/* Search */}
      <form onSubmit={handleSearch} className="flex gap-2">
        <input
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm flex-1"
          placeholder="Search by name, email or ID…"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        <button className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm">Search</button>
        <button type="button" className="text-gray-500 text-sm px-2"
          onClick={() => { setSearch(''); load() }}>Clear</button>
      </form>

      {loading && <p className="text-sm text-gray-400">Loading customers…</p>}
      {loadErr && (
        <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm">{loadErr}</div>
      )}

      {!loading && !loadErr && (
        <Table columns={columns} rows={rows} emptyMessage="No customers found." />
      )}

      {/* Add customer */}
      <details className="bg-white border border-gray-200 rounded-xl p-4">
        <summary className="cursor-pointer text-sm font-semibold text-indigo-700">+ Add Customer</summary>
        <form onSubmit={handleCreate} className="mt-4 grid grid-cols-2 gap-3 text-sm">
          {['customer_id','name','email','whatsapp'].map(f => (
            <div key={f}>
              <label className="block text-xs text-gray-500 mb-1 capitalize">{f.replace('_',' ')}</label>
              <input className="w-full border border-gray-300 rounded-lg px-3 py-2"
                value={form[f]} onChange={e => setForm({...form, [f]: e.target.value})} />
            </div>
          ))}
          <div>
            <label className="block text-xs text-gray-500 mb-1">Language</label>
            <select className="w-full border border-gray-300 rounded-lg px-3 py-2"
              value={form.language} onChange={e => setForm({...form, language: e.target.value})}>
              <option>English</option>
              <option>Telugu</option>
              <option>Hindi</option>
            </select>
          </div>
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
