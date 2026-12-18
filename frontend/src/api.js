import axios from 'axios'

// Use VITE_API_BASE_URL env var; fall back to localhost for local dev.
// Never use the /api proxy path — n8n Cloud needs the real URL.
const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'

// API key: prefer the env variable; fall back to whatever the owner stored in localStorage.
const getKey = () =>
  import.meta.env.VITE_API_KEY || localStorage.getItem('meena_api_key') || ''

const client = axios.create({ baseURL: BASE_URL })

client.interceptors.request.use((config) => {
  const key = getKey()
  if (key) config.headers['X-API-Key'] = key
  return config
})

export default client

export const setApiKey = (key) => localStorage.setItem('meena_api_key', key)
export const clearApiKey = () => localStorage.removeItem('meena_api_key')

// ── Dashboard ────────────────────────────────────────────
export const getDashboardSummary = () => client.get('/dashboard/summary')

// ── Customers ────────────────────────────────────────────
export const getCustomers   = (search = '') =>
  client.get('/customers/', { params: search ? { search } : {} })
export const getCustomer    = (id) => client.get(`/customers/${id}`)
export const createCustomer = (data) => client.post('/customers/', data)
export const updateCustomer = (id, data) => client.patch(`/customers/${id}`, data)

// ── Invoices ─────────────────────────────────────────────
export const getInvoices   = (params = {}) => client.get('/invoices/', { params })
export const getInvoice    = (id) => client.get(`/invoices/${id}`)
export const createInvoice = (data) => client.post('/invoices/', data)

// ── Payments ─────────────────────────────────────────────
export const getPayments    = (invoice_id) =>
  client.get('/payments/', { params: invoice_id ? { invoice_id } : {} })
export const recordPayment  = (data) => client.post('/payments/', data)
export const verifyPayment  = (id) => client.post(`/payments/${id}/verify`)
export const reversePayment = (id) => client.post(`/payments/${id}/reverse`)

// ── Reminders ────────────────────────────────────────────
export const getDueSoon   = () => client.get('/reminders/due-soon')
export const getOverdue   = () => client.get('/reminders/overdue')
export const getReminders = (invoice_id) =>
  client.get('/reminders/', { params: invoice_id ? { invoice_id } : {} })
export const logReminder  = (invoice_id, data) =>
  client.post(`/reminders/${invoice_id}/log`, data)

// ── Customer Replies ──────────────────────────────────────
export const getReplies         = (params = {}) =>
  client.get('/customer-replies/', { params })
export const getAttentionReplies = () =>
  client.get('/customer-replies/attention')

// ── Errors ───────────────────────────────────────────────
export const getErrors = () => client.get('/errors/')
