import { Outlet, NavLink } from 'react-router-dom'

const links = [
  { to: '/dashboard', label: '📊 Dashboard' },
  { to: '/customers', label: '👥 Customers' },
  { to: '/invoices',  label: '🧾 Invoices' },
  { to: '/payments',  label: '💰 Payments' },
  { to: '/reminders', label: '🔔 Reminders' },
  { to: '/replies',   label: '📬 Replies' },
  { to: '/reports',   label: '📈 Reports' },
  { to: '/settings',  label: '⚙️ Settings' },
]

export default function Layout() {
  return (
    <div className="flex min-h-screen bg-gray-50 text-gray-800">
      {/* Sidebar */}
      <aside className="w-56 bg-white border-r border-gray-200 flex flex-col">
        <div className="px-5 py-4 border-b border-gray-200">
          <h1 className="text-lg font-bold text-indigo-700">Meena Ledger</h1>
          <p className="text-xs text-gray-400">Invoice Management</p>
        </div>
        <nav className="flex-1 py-4 space-y-1 px-3">
          {links.map(({ to, label }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center px-3 py-2 rounded-lg text-sm font-medium transition-colors ` +
                (isActive
                  ? 'bg-indigo-50 text-indigo-700'
                  : 'text-gray-600 hover:bg-gray-100')
              }
            >
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="px-5 py-3 border-t border-gray-200">
          <p className="text-xs text-gray-400">v1.0.0</p>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 p-6 overflow-auto">
        <Outlet />
      </main>
    </div>
  )
}
