import { Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import Dashboard     from './pages/Dashboard'
import Customers     from './pages/Customers'
import Invoices      from './pages/Invoices'
import Payments      from './pages/Payments'
import Reminders     from './pages/Reminders'
import Replies       from './pages/Replies'
import Reports       from './pages/Reports'
import Settings      from './pages/Settings'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard"  element={<Dashboard />} />
        <Route path="customers"  element={<Customers />} />
        <Route path="invoices"   element={<Invoices />} />
        <Route path="payments"   element={<Payments />} />
        <Route path="reminders"  element={<Reminders />} />
        <Route path="replies"    element={<Replies />} />
        <Route path="reports"    element={<Reports />} />
        <Route path="settings"   element={<Settings />} />
      </Route>
    </Routes>
  )
}
