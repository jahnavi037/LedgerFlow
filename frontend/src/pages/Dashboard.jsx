import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getDashboardSummary } from '../api'
import '../ledgerflow.css'

const money = (v) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(Number(v) || 0)

function Row({ to, label, hint, value, tone = '' }) {
  return (
    <Link className="lf-row" to={to}>
      <span>{label}<small>{hint}</small></span>
      <strong className={tone}>{value}</strong>
    </Link>
  )
}

export default function Dashboard() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    getDashboardSummary()
      .then(r => setData(r.data))
      .catch(e => setError(e.response?.data?.detail ?? 'Failed to load summary. Check that the backend is running.'))
  }, [])

  if (error) return <div className="lf-dash"><h2>Dashboard</h2><p className="red" role="alert">{error}</p></div>
  if (!data) return <div className="lf-dash"><h2>Dashboard</h2><p className="lf-note">Loading…</p></div>

  const total = Number(data.total_invoice_value) || 0
  const collected = Number(data.total_collected) || 0
  const percent = total > 0 ? Math.min(100, Math.round((collected / total) * 100)) : 0

  return (
    <div className="lf-dash">
      <h2>Dashboard</h2>

      <section className="lf-hero" aria-label="Money flow">
        <p>Still to collect</p>
        <div className="lf-big">{money(data.total_outstanding)}</div>
        <div className="lf-meter" role="img" aria-label={`${percent}% of invoiced value collected`}>
          <i style={{ width: `${percent}%` }} />
        </div>
        <div className="lf-facts">
          <p>Invoiced<b>{money(total)}</b></p>
          <p>Collected ({percent}%)<b>{money(collected)}</b></p>
          <p>Of which overdue<b>{money(data.overdue_amount)}</b></p>
        </div>
      </section>

      <div className="lf-cols">
        <section className="lf-card">
          <h3>Needs attention</h3>
          <Row to="/reminders" label="Overdue invoices" hint={`${money(data.overdue_amount)} past due`}
            value={data.overdue_count} tone={data.overdue_count > 0 ? 'red' : 'green'} />
          <Row to="/replies" label="Pending replies" hint="Customers waiting on you"
            value={data.pending_owner_replies} tone={data.pending_owner_replies > 0 ? 'amber' : 'green'} />
        </section>
        <section className="lf-card">
          <h3>Your books</h3>
          <Row to="/invoices" label="Invoices" hint="All invoices raised" value={data.total_invoices} />
          <Row to="/customers" label="Customers" hint="Everyone you bill" value={data.total_customers} />
        </section>
      </div>
    </div>
  )
}
