import { useEffect, useState } from 'react'
import { getInvoices, createInvoice } from '../api'
import Table from '../components/Table'
import Badge from '../components/Badge'
import PageHeader from '../components/PageHeader'
import LoadingSkeleton from '../components/LoadingSkeleton'
import ErrorBanner from '../components/ErrorBanner'

const columns = [
  { key: 'invoice_key',  label: 'Invoice Key' },
  { key: 'invoice_no',   label: 'Invoice No' },
  { key: 'customer_id',  label: 'Customer' },
  { key: 'invoice_date', label: 'Date', tabular: true },
  { key: 'due_date',     label: 'Due Date', tabular: true },
  { key: 'amount',       label: 'Amount',  align: 'right', tabular: true, render: r => `₹${r.amount}` },
  { key: 'amount_paid',  label: 'Paid',    align: 'right', tabular: true, render: r => `₹${r.amount_paid}` },
  { key: 'balance',      label: 'Balance', align: 'right', tabular: true, render: r => `₹${r.balance}` },
  { key: 'status',       label: 'Status',  render: r => <Badge value={r.status} /> },
]

const emptyForm = {
  customer_id: '', invoice_no: '', invoice_date: '', due_date: '',
  amount_before_tax: '', amount: ''
}

const statusOptions = ['Unpaid', 'Partially Paid', 'Paid']

const inputStyle = {
  width: '100%',
  border: '1px solid var(--color-separator)',
  borderRadius: 'var(--radius-control)',
  padding: '8px 10px',
  fontSize: '13px',
  color: 'var(--color-text)',
  background: 'var(--color-bg)',
  outline: 'none',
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

export default function Invoices() {
  const [rows, setRows]           = useState([])
  const [loading, setLoading]     = useState(true)
  const [loadErr, setLoadErr]     = useState('')
  const [filterCustomer, setFC]   = useState('')
  const [filterStatus, setFS]     = useState('')
  const [form, setForm]           = useState(emptyForm)
  const [msg, setMsg]             = useState('')
  const [err, setErr]             = useState('')
  const [expanded, setExpanded]   = useState(false)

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
    <div>
      <PageHeader title="Invoices" />

      {/* Filters */}
      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center', marginBottom: '16px' }}>
        <div>
          <label htmlFor="inv-filter-customer" style={{ ...labelStyle, display: 'inline-block', marginBottom: 0, marginRight: '6px' }}>
            Customer ID
          </label>
          <input
            id="inv-filter-customer"
            style={{ ...inputStyle, width: '140px', display: 'inline-block' }}
            placeholder="Customer ID"
            value={filterCustomer}
            onChange={e => setFC(e.target.value)}
          />
        </div>

        {/* Segmented control for status */}
        <div role="group" aria-label="Filter by status" style={{ display: 'flex', borderRadius: 'var(--radius-control)', overflow: 'hidden', border: '1px solid var(--color-separator)' }}>
          {['', ...statusOptions].map(s => (
            <button
              key={s || 'all'}
              onClick={() => setFS(s)}
              style={{
                padding: '7px 12px',
                fontSize: '12px',
                fontWeight: '500',
                border: 'none',
                borderRight: s !== 'Paid' ? '1px solid var(--color-separator)' : 'none',
                cursor: 'pointer',
                background: filterStatus === s ? 'var(--color-accent)' : 'var(--color-surface)',
                color: filterStatus === s ? 'var(--color-on-accent)' : 'var(--color-text)',
                transition: 'background var(--transition-default), color var(--transition-default)',
              }}
            >
              {s || 'All'}
            </button>
          ))}
        </div>

        {(filterCustomer || filterStatus) && (
          <button
            onClick={() => { setFC(''); setFS('') }}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              fontSize: '12px',
              color: 'var(--color-text-secondary)',
              padding: '4px 8px',
            }}
          >
            Clear filters
          </button>
        )}
      </div>

      {loadErr && <ErrorBanner message={loadErr} onDismiss={() => setLoadErr('')} />}
      {loading && <LoadingSkeleton rows={5} columns={9} />}

      {!loading && !loadErr && (
        <Table columns={columns} rows={rows} emptyMessage="No invoices found." />
      )}

      {/* Add invoice card */}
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
          Add Invoice
        </button>

        {expanded && (
          <div style={{ padding: '0 16px 16px', borderTop: '1px solid var(--color-separator)' }}>
            <form onSubmit={handleCreate} style={{
              marginTop: '16px',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
              gap: '12px',
            }}>
              {[
                ['customer_id', 'Customer ID'],
                ['invoice_no', 'Invoice No'],
                ['invoice_date', 'Invoice Date (YYYY-MM-DD)'],
                ['due_date', 'Due Date (YYYY-MM-DD)'],
                ['amount_before_tax', 'Amount Before Tax (optional)'],
                ['amount', 'Total Amount'],
              ].map(([f, lbl]) => (
                <div key={f}>
                  <label htmlFor={`inv-${f}`} style={labelStyle}>{lbl}</label>
                  <input
                    id={`inv-${f}`}
                    style={inputStyle}
                    value={form[f]}
                    onChange={e => setForm({ ...form, [f]: e.target.value })}
                  />
                </div>
              ))}

              {msg && <p style={{ gridColumn: '1 / -1', fontSize: '12px', color: 'var(--color-green)', margin: 0 }}>{msg}</p>}
              {err && <p style={{ gridColumn: '1 / -1', fontSize: '12px', color: 'var(--color-red)', margin: 0 }}>{err}</p>}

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
