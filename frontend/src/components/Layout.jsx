import { useState } from 'react'
import { Outlet, NavLink } from 'react-router-dom'
import '../ledgerflow.css'

const groups = [
  ['Overview', [['dashboard', 'Dashboard', 'M3 11l9-8 9 8M5 10v10h14V10']]],
  ['Money', [
    ['invoices', 'Invoices', 'M6 3h12v18H6zM9 8h6M9 12h6M9 16h4'],
    ['payments', 'Payments', 'M3 6h18v12H3zM3 10h18'],
  ]],
  ['Communication', [
    ['reminders', 'Reminders', 'M6 16V10a6 6 0 0112 0v6l2 2H4zM10 21h4'],
    ['replies', 'Replies', 'M4 4h16v12H9l-5 4z'],
  ]],
  ['System', [
    ['customers', 'Customers', 'M9 11a4 4 0 100-8 4 4 0 000 8zM2 21a7 7 0 0114 0M17 4a4 4 0 010 7M18 14a7 7 0 014 7'],
    ['reports', 'Reports', 'M5 20v-7M12 20V4M19 20v-11'],
    ['settings', 'Settings', 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4'],
  ]],
]

export default function Layout() {
  const [open, setOpen] = useState(false)
  return (
    <div className="lf-shell">
      <div className={open ? 'lf-side open' : 'lf-side'}>
        <div className="lf-brand">LedgerFlow</div>
        <nav aria-label="Main">
          {groups.map(([title, links]) => (
            <div key={title}>
              <div className="lf-group">{title}</div>
              {links.map(([to, label, icon]) => (
                <NavLink key={to} to={`/${to}`} onClick={() => setOpen(false)}
                  className={({ isActive }) => (isActive ? 'lf-link active' : 'lf-link')}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d={icon} />
                  </svg>
                  {label}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
      </div>
      <main className="lf-main">
        <button className="lf-menu" aria-expanded={open} onClick={() => setOpen(!open)}>Menu</button>
        <Outlet />
      </main>
    </div>
  )
}
