import { useState, useEffect } from 'react'
import { Outlet, NavLink } from 'react-router-dom'

/* ── Inline SVG icons (24×24, stroke-based, no fill) ─────── */
const IconHome = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3 9.5L12 3l9 6.5V21a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9.5z"/>
    <path d="M9 22V12h6v10"/>
  </svg>
)

const IconReceipt = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="3" y="2" width="18" height="20" rx="2"/>
    <path d="M7 7h10M7 11h10M7 15h6"/>
  </svg>
)

const IconCreditCard = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="2" y="5" width="20" height="14" rx="2"/>
    <path d="M2 10h20"/>
    <path d="M6 15h2"/>
  </svg>
)

const IconBell = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>
    <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
  </svg>
)

const IconChat = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
  </svg>
)

const IconUsers = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
    <circle cx="9" cy="7" r="4"/>
    <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
    <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
  </svg>
)

const IconBarChart = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="18" y="3" width="4" height="18"/>
    <rect x="10" y="8" width="4" height="13"/>
    <rect x="2" y="13" width="4" height="8"/>
  </svg>
)

const IconGear = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="3"/>
    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>
  </svg>
)

const IconMenu = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden="true">
    <line x1="3" y1="6" x2="21" y2="6"/>
    <line x1="3" y1="12" x2="21" y2="12"/>
    <line x1="3" y1="18" x2="21" y2="18"/>
  </svg>
)

const IconClose = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden="true">
    <line x1="18" y1="6" x2="6" y2="18"/>
    <line x1="6" y1="6" x2="18" y2="18"/>
  </svg>
)

/* ── Nav groups ─────────────────────────────────────────── */
const navGroups = [
  {
    label: 'Overview',
    items: [
      { to: '/dashboard', label: 'Dashboard', Icon: IconHome },
    ],
  },
  {
    label: 'Money',
    items: [
      { to: '/invoices', label: 'Invoices', Icon: IconReceipt },
      { to: '/payments', label: 'Payments', Icon: IconCreditCard },
    ],
  },
  {
    label: 'Communication',
    items: [
      { to: '/reminders', label: 'Reminders', Icon: IconBell },
      { to: '/replies',   label: 'Replies',   Icon: IconChat },
    ],
  },
  {
    label: 'System',
    items: [
      { to: '/customers', label: 'Customers', Icon: IconUsers },
      { to: '/reports',   label: 'Reports',   Icon: IconBarChart },
      { to: '/settings',  label: 'Settings',  Icon: IconGear },
    ],
  },
]

/* ── Sidebar content ─────────────────────────────────────── */
function SidebarContent({ onClose }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Brand */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '20px 16px 16px',
        borderBottom: '1px solid var(--color-separator)',
      }}>
        <div>
          <div style={{ fontSize: '17px', fontWeight: '600', color: 'var(--color-text)', letterSpacing: '-0.3px' }}>
            LedgerFlow
          </div>
          <div style={{ fontSize: '11px', color: 'var(--color-text-secondary)', marginTop: '2px' }}>
            Invoice Management
          </div>
        </div>
        {/* Close button – only shown on mobile overlay */}
        {onClose && (
          <button
            onClick={onClose}
            aria-label="Close menu"
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              color: 'var(--color-text-secondary)',
              padding: '4px',
              borderRadius: 'var(--radius-control)',
              display: 'flex',
            }}
          >
            <IconClose />
          </button>
        )}
      </div>

      {/* Nav */}
      <nav aria-label="Main navigation" style={{ flex: 1, overflowY: 'auto', padding: '8px' }}>
        {navGroups.map(group => (
          <div key={group.label} style={{ marginBottom: '4px' }}>
            <div style={{
              fontSize: '10px',
              fontWeight: '600',
              color: 'var(--color-text-secondary)',
              textTransform: 'uppercase',
              letterSpacing: '0.07em',
              padding: '8px 12px 4px',
            }}>
              {group.label}
            </div>
            {group.items.map(({ to, label, Icon }) => (
              <NavLink
                key={to}
                to={to}
                onClick={onClose}
                style={({ isActive }) => ({
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '7px 12px',
                  borderRadius: 'var(--radius-control)',
                  fontSize: '14px',
                  fontWeight: isActive ? '500' : '400',
                  color: isActive ? 'var(--color-accent)' : 'var(--color-text)',
                  background: isActive ? 'var(--color-nav-active-bg)' : 'transparent',
                  textDecoration: 'none',
                  transition: 'background var(--transition-default), color var(--transition-default)',
                  marginBottom: '1px',
                })}
              >
                <Icon />
                {label}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>

      {/* Footer */}
      <div style={{
        padding: '12px 16px',
        borderTop: '1px solid var(--color-separator)',
        fontSize: '11px',
        color: 'var(--color-text-secondary)',
      }}>
        v1.0.0
      </div>
    </div>
  )
}

/* ── Layout ─────────────────────────────────────────────── */
export default function Layout() {
  const [drawerOpen, setDrawerOpen] = useState(false)

  // Close drawer on wide viewports
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 768px)')
    const handler = (e) => { if (e.matches) setDrawerOpen(false) }
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [])

  // Lock body scroll when drawer is open
  useEffect(() => {
    if (drawerOpen) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => { document.body.style.overflow = '' }
  }, [drawerOpen])

  const sidebarStyle = {
    width: '220px',
    flexShrink: 0,
    height: '100vh',
    position: 'sticky',
    top: 0,
    overflowY: 'auto',
    // Translucent blur with solid fallback; uses token that adapts to dark mode
    background: 'var(--color-surface-blur)',
    backdropFilter: 'blur(20px)',
    WebkitBackdropFilter: 'blur(20px)',
    borderRight: '1px solid var(--color-separator)',
  }

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: 'var(--color-bg)' }}>

      {/* Desktop sidebar */}
      <aside
        aria-label="Sidebar"
        style={sidebarStyle}
        className="hidden-on-mobile"
      >
        <SidebarContent onClose={null} />
      </aside>

      {/* Mobile top bar */}
      <div style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        height: '52px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 16px',
        background: 'var(--color-surface-blur)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        borderBottom: '1px solid var(--color-separator)',
        zIndex: 100,
      }} className="show-on-mobile">
        <span style={{ fontSize: '16px', fontWeight: '600', color: 'var(--color-text)' }}>
          LedgerFlow
        </span>
        <button
          onClick={() => setDrawerOpen(true)}
          aria-label="Open menu"
          aria-expanded={drawerOpen}
          style={{
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            color: 'var(--color-text)',
            padding: '4px',
            display: 'flex',
          }}
        >
          <IconMenu />
        </button>
      </div>

      {/* Mobile drawer overlay */}
      {drawerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 200,
          }}
        >
          {/* Backdrop */}
          <div
            onClick={() => setDrawerOpen(false)}
            style={{
              position: 'absolute',
              inset: 0,
              background: 'rgba(0,0,0,0.3)',
            }}
            aria-hidden="true"
          />
          {/* Drawer panel */}
          <div style={{
            position: 'absolute',
            top: 0,
            left: 0,
            bottom: 0,
            width: '280px',
            background: 'var(--color-surface)',
            overflowY: 'auto',
          }}>
            <SidebarContent onClose={() => setDrawerOpen(false)} />
          </div>
        </div>
      )}

      {/* Main content */}
      <main style={{ flex: 1, minWidth: 0, padding: '0' }}>
        {/* Spacer for mobile top bar */}
        <div className="show-on-mobile" style={{ height: '52px' }} aria-hidden="true" />
        <div style={{ padding: '24px' }}>
          <Outlet />
        </div>
      </main>

      <style>{`
        @media (min-width: 768px) {
          .hidden-on-mobile { display: flex !important; flex-direction: column; }
          .show-on-mobile { display: none !important; }
        }
        @media (max-width: 767px) {
          .hidden-on-mobile { display: none !important; }
          .show-on-mobile { display: flex !important; }
        }
        nav a:hover {
          background: var(--color-separator) !important;
        }
        nav a:focus-visible {
          outline: 2px solid var(--color-accent);
          outline-offset: 1px;
        }
        button:focus-visible {
          outline: 2px solid var(--color-accent);
          outline-offset: 2px;
        }
      `}</style>
    </div>
  )
}
