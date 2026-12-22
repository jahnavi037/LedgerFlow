import { useEffect, useState } from 'react'
import { getPayments, recordPayment, verifyPayment, reversePayment } from '../api'
import Table from '../components/Table'
import Badge from '../components/Badge'
import PageHeader from '../components/PageHeader'
import LoadingSkeleton from '../components/LoadingSkeleton'
import ErrorBanner from '../components/ErrorBanner'

const emptyForm = { reference: '', invoice_id: '', amount: '', paid_on: '' }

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

export default function Payments() {
  const [rows, setRows]       = useState([])
  const [loading, setLoading] = useState(true)
  const [loadErr, setLoadErr] = useState('')
  const [form, setForm]       = useState(emptyForm)
  const [filterInv, setFI]    = useState('')
  const [msg, setMsg]         = useState('')
  const [err, setErr]         = useState('')
  const [expanded, setExpanded] = useState(false)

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
    { key: 'id',          label: 'ID', tabular: true },
    { key: 'reference',   label: 'Reference' },
    { key: 'invoice_no',  label: 'Invoice' },
    { key: 'amount',      label: 'Amount', align: 'right', tabular: true, render: r => `₹${r.amount}` },
    { key: 'paid_on',     label: 'Paid On', tabular: true },
    { key: 'verification_status', label: 'Status',
      render: r => <Badge value={r.verification_status} /> },
    { key: 'actions', label: 'Actions',
      render: r => (
        <div style={{ display: 'flex', gap: '6px' }}>
          {r.verification_status === 'Pending verification' && (
            <button
              onClick={() => handleVerify(r.id)}
              style={{
                fontSize: '12px',
                background: 'rgba(52,199,89,0.12)',
                color: 'var(--color-green)',
                border: '1px solid rgba(52,199,89,0.3)',
                borderRadius: 'var(--radius-control)',
                padding: '4px 10px',
                cursor: 'pointer',
                fontWeight: '500',
              }}
            >
              Verify
            </button>
          )}
          {r.verification_status === 'Verified' && (
            <button
              onClick={() => handleReverse(r.id)}
              style={{
                fontSize: '12px',
                background: 'rgba(255,59,48,0.08)',
                color: 'var(--color-red)',
                border: '1px solid rgba(255,59,48,0.2)',
                borderRadius: 'var(--radius-control)',
                padding: '4px 10px',
                cursor: 'pointer',
                fontWeight: '500',
              }}
            >
              Reverse
            </button>
          )}
        </div>
      ),
    },
  ]

  return (
    <div>
      <PageHeader title="Payments" />

      {/* Prominent notice banner */}
      <div role="note" style={{
        display: 'flex',
        alignItems: 'flex-start',
        gap: '10px',
        padding: '12px 16px',
        marginBottom: '20px',
        background: 'rgba(255,149,0,0.08)',
        border: '1px solid rgba(255,149,0,0.25)',
        borderLeft: '4px solid var(--color-orange)',
        borderRadius: 'var(--radius-control)',
        fontSize: '13px',
        color: 'var(--color-text)',
      }}>
        <span aria-hidden="true" style={{ fontSize: '16px', lineHeight: 1.3, flexShrink: 0 }}>⚠</span>
        <span>
          <strong>Recording a payment does not update the invoice balance.</strong>{' '}
          Use <strong>Verify</strong> to apply it.
        </span>
      </div>

      {/* Filter */}
      <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '16px' }}>
        <label htmlFor="pay-filter-inv" style={{ fontSize: '13px', color: 'var(--color-text-secondary)' }}>
          Invoice ID:
        </label>
        <input
          id="pay-filter-inv"
          style={{ ...inputStyle, width: '140px' }}
          placeholder="Filter by Invoice ID"
          value={filterInv}
          onChange={e => setFI(e.target.value)}
        />
        {filterInv && (
          <button onClick={() => setFI('')} style={{
            background: 'none', border: 'none', cursor: 'pointer',
            fontSize: '12px', color: 'var(--color-text-secondary)',
          }}>
            Clear
          </button>
        )}
      </div>

      {msg && <p style={{ fontSize: '13px', color: 'var(--color-green)', marginBottom: '12px' }}>{msg}</p>}
      {err && <p style={{ fontSize: '13px', color: 'var(--color-red)', marginBottom: '12px' }}>{err}</p>}

      {loadErr && <ErrorBanner message={loadErr} onDismiss={() => setLoadErr('')} />}
      {loading && <LoadingSkeleton rows={5} columns={7} />}

      {!loading && !loadErr && (
        <Table columns={columns} rows={rows} emptyMessage="No payments found." />
      )}

      {/* Record payment card */}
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
          Record Payment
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
                ['reference', 'Reference / UTR'],
                ['invoice_id', 'Invoice ID'],
                ['amount', 'Amount'],
                ['paid_on', 'Paid On (YYYY-MM-DD)'],
              ].map(([f, lbl]) => (
                <div key={f}>
                  <label htmlFor={`pay-${f}`} style={labelStyle}>{lbl}</label>
                  <input
                    id={`pay-${f}`}
                    style={inputStyle}
                    value={form[f]}
                    onChange={e => setForm({ ...form, [f]: e.target.value })}
                  />
                </div>
              ))}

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
                  Record
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  )
}
