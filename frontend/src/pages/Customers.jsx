import { useEffect, useState } from 'react'
import { getCustomers, createCustomer } from '../api'
import Table from '../components/Table'
import PageHeader from '../components/PageHeader'
import LoadingSkeleton from '../components/LoadingSkeleton'
import ErrorBanner from '../components/ErrorBanner'

const columns = [
  { key: 'customer_id', label: 'ID' },
  { key: 'name',        label: 'Name' },
  { key: 'email',       label: 'Email' },
  { key: 'whatsapp',    label: 'WhatsApp' },
  { key: 'language',    label: 'Language' },
  { key: 'risk_score',  label: 'Risk Score', align: 'right', tabular: true },
]

const empty = { customer_id: '', name: '', email: '', whatsapp: '', language: 'English' }

const inputStyle = {
  width: '100%',
  border: '1px solid var(--color-separator)',
  borderRadius: 'var(--radius-control)',
  padding: '8px 10px',
  fontSize: '13px',
  color: 'var(--color-text)',
  background: 'var(--color-bg)',
  outline: 'none',
  transition: 'border-color var(--transition-default)',
}

const labelStyle = {
  display: 'block',
  fontSize: '11px',
  fontWeight: '500',
  color: 'var(--color-text-secondary)',
  marginBottom: '4px',
  textTransform: 'uppercase',
  letterSpacing: '0.05em',
}

export default function Customers() {
  const [rows, setRows]       = useState([])
  const [loading, setLoading] = useState(true)
  const [loadErr, setLoadErr] = useState('')
  const [search, setSearch]   = useState('')
  const [form, setForm]       = useState(empty)
  const [msg, setMsg]         = useState('')
  const [err, setErr]         = useState('')
  const [expanded, setExpanded] = useState(false)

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

  const searchBar = (
    <form onSubmit={handleSearch} style={{ display: 'flex', gap: '8px' }}>
      <label htmlFor="customer-search" style={{
        position: 'absolute',
        width: '1px',
        height: '1px',
        padding: 0,
        margin: '-1px',
        overflow: 'hidden',
        clip: 'rect(0,0,0,0)',
        whiteSpace: 'nowrap',
        borderWidth: 0,
      }}>Search customers</label>
      <input
        id="customer-search"
        style={{ ...inputStyle, width: '220px' }}
        placeholder="Search by name, email or ID…"
        value={search}
        onChange={e => setSearch(e.target.value)}
      />
      <button type="submit" style={{
        background: 'var(--color-accent)',
        color: 'var(--color-on-accent)',
        border: 'none',
        borderRadius: 'var(--radius-control)',
        padding: '8px 14px',
        fontSize: '13px',
        fontWeight: '500',
        cursor: 'pointer',
      }}>
        Search
      </button>
      <button type="button" style={{
        background: 'none',
        border: '1px solid var(--color-separator)',
        borderRadius: 'var(--radius-control)',
        padding: '8px 10px',
        fontSize: '13px',
        color: 'var(--color-text-secondary)',
        cursor: 'pointer',
      }}
        onClick={() => { setSearch(''); load() }}>
        Clear
      </button>
    </form>
  )

  return (
    <div>
      <PageHeader
        title="Customers"
        actions={searchBar}
      />

      {loadErr && <ErrorBanner message={loadErr} onDismiss={() => setLoadErr('')} />}
      {loading && <LoadingSkeleton rows={5} columns={6} />}

      {!loading && !loadErr && (
        <Table columns={columns} rows={rows} emptyMessage="No customers found." />
      )}

      {/* Add customer card */}
      <div style={{
        marginTop: '24px',
        background: 'var(--color-surface)',
        borderRadius: 'var(--radius-card)',
        boxShadow: 'var(--shadow-card)',
        border: '1px solid var(--color-separator)',
        overflow: 'hidden',
      }}>
        <button
          onClick={() => setExpanded(v => !v)}
          aria-expanded={expanded}
          style={{
            width: '100%',
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            padding: '14px 16px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            fontSize: '14px',
            fontWeight: '500',
            color: 'var(--color-accent)',
            textAlign: 'left',
          }}
        >
          <span aria-hidden="true" style={{ fontSize: '16px', lineHeight: 1 }}>{expanded ? '−' : '+'}</span>
          Add Customer
        </button>

        {expanded && (
          <div style={{ padding: '0 16px 16px', borderTop: '1px solid var(--color-separator)' }}>
            <form onSubmit={handleCreate} style={{
              marginTop: '16px',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
              gap: '12px',
            }}>
              {['customer_id', 'name', 'email', 'whatsapp'].map(f => (
                <div key={f}>
                  <label htmlFor={`cust-${f}`} style={labelStyle}>{f.replace('_', ' ')}</label>
                  <input
                    id={`cust-${f}`}
                    style={inputStyle}
                    value={form[f]}
                    onChange={e => setForm({ ...form, [f]: e.target.value })}
                  />
                </div>
              ))}
              <div>
                <label htmlFor="cust-language" style={labelStyle}>Language</label>
                <select
                  id="cust-language"
                  style={{ ...inputStyle }}
                  value={form.language}
                  onChange={e => setForm({ ...form, language: e.target.value })}
                >
                  <option>English</option>
                  <option>Telugu</option>
                  <option>Hindi</option>
                </select>
              </div>

              {msg && (
                <p style={{ gridColumn: '1 / -1', fontSize: '12px', color: 'var(--color-green)', margin: 0 }}>{msg}</p>
              )}
              {err && (
                <p style={{ gridColumn: '1 / -1', fontSize: '12px', color: 'var(--color-red)', margin: 0 }}>{err}</p>
              )}

              <div style={{ gridColumn: '1 / -1' }}>
                <button type="submit" style={{
                  background: 'var(--color-accent)',
                  color: 'var(--color-on-accent)',
                  border: 'none',
                  borderRadius: 'var(--radius-control)',
                  padding: '9px 18px',
                  fontSize: '13px',
                  fontWeight: '500',
                  cursor: 'pointer',
                }}>
                  Create
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  )
}
