# Phase 4 Review – Frontend/Backend Connection

**Reviewed commit:** `424b770` feat: phase 4 frontend-backend connection  
**Build evidence (from commit message):** `npm run build` — PASS, 695 ms, 0 errors

---

## 1. `frontend/src/api.js` — Centralized Axios Client

| Check | Result |
|---|---|
| `baseURL` reads `VITE_API_BASE_URL` | ✅ Line 4: `import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'` |
| Fallback to `http://localhost:8000` | ✅ Present via `??` operator |
| No API key hardcoded in source | ✅ Key comes from `import.meta.env.VITE_API_KEY` or `localStorage` only |
| `X-API-Key` header added via interceptor | ✅ Lines 12–16; header omitted when key is empty |
| `.env` excluded from git | ✅ `.gitignore` has `**/.env`; `git ls-files frontend/.env` returns empty |

**Minor observation (not a blocker):** `VITE_API_KEY` exposed in a `.env` file would be bundled into the client-side build and visible in the JS bundle. The comment in `api.js` warns against committing secrets, and the `.gitignore` rule excludes `.env`. The localStorage fallback is the intended production path for this owner-only tool, which the task approved.

---

## 2. Per-Page Review

### Dashboard.jsx
- **Loading state:** `useState(true)` → spinner text while fetching. ✅  
- **Error handling:** `.catch` sets `error` state; red box rendered. ✅  
- **Empty state:** `!loading && !error && !data` branch renders "No summary data available." ✅  
- **Data source:** `getDashboardSummary()` → `GET /dashboard/summary`. No hardcoded values. ✅

### Customers.jsx
- **Loading state:** `useState(true)`, "Loading customers…" text. ✅  
- **Error handling:** `.catch` → `loadErr` → red box. ✅  
- **Empty state:** `Table` renders with `emptyMessage="No customers found."` ✅  
- **Data source:** `getCustomers(search)` → `GET /customers/`. No hardcoded values. ✅

### Invoices.jsx
- **Loading state:** `useState(true)`, "Loading invoices…" text. ✅  
- **Error handling:** `.catch` → `loadErr` → red box. ✅  
- **Empty state:** `Table` with `emptyMessage="No invoices found."` ✅  
- **Data source:** `getInvoices(params)` → `GET /invoices/`. No hardcoded values. ✅

### Payments.jsx
- **Loading state:** `useState(true)`, "Loading payments…" text. ✅  
- **Error handling:** `.catch` → `loadErr` → red box; mutation errors shown inline. ✅  
- **Empty state:** `Table` with `emptyMessage="No payments found."` ✅  
- **Data source:** `getPayments()`, `recordPayment()`, `verifyPayment()`, `reversePayment()`. No hardcoded values. ✅

### Reminders.jsx
- **Loading state:** `useState(true)`, "Loading reminders…" text. ✅  
- **Error handling:** `Promise.all(...).catch` → `loadErr` → red box. ✅  
- **Empty state:** Each tab's `Table` has its own `emptyMessage`. ✅  
- **Data source:** `getDueSoon()`, `getOverdue()`, `getReminders()`. No hardcoded values. ✅

### Replies.jsx
- **Loading state:** `useState(true)`, "Loading replies…" text. ✅  
- **Error handling:** `.catch` → `loadErr` → red box. ✅  
- **Empty state:** `Table` with `emptyMessage="No replies found."` ✅  
- **Data source:** `getReplies()` / `getAttentionReplies()`. No hardcoded values. ✅

### Reports.jsx
- **Loading state:** `useState(true)`, "Loading report data…" text. ✅  
- **Error handling:** `Promise.all(...).catch` → `loadErr` → red box. ✅  
- **Empty state:** Each section has an explicit empty message; attention-replies section renders a plain text message when `replies.length === 0`. ✅  
- **Data source:** `getDashboardSummary()`, `getOverdue()`, `getAttentionReplies()`, `getErrors()`. No hardcoded values. ✅

### Settings.jsx
- **API connection test button:** ✅ Present. Calls `getDashboardSummary()` and reports success/401/500/generic error.  
- **API key management:** Save → `localStorage`; Clear → remove from `localStorage`. Key input is `type="password"`. ✅  
- **Backend URL guidance:** Shows `VITE_API_BASE_URL` env var instructions. ✅

---

## 3. No Fake/Hardcoded Production Data

Grep over all pages found no fake, mock, dummy, or sample arrays. Every `useState` for list data initialises to `[]` (empty) and is populated exclusively from API calls.

---

## 4. Build Evidence

Commit message records: `npm run build -- PASS (695ms, 0 errors)`. No re-run required per review instructions.

---

## Verdict

All Phase 4 requirements are met. No blockers identified.
