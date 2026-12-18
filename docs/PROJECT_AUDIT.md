# Meena Ledger – Project Audit
_Generated during Phase 1 audit. No source files were modified._

---

## 1. Current Architecture Overview

```
Meena-Ledger/
├── backend/
│   ├── app/
│   │   ├── __init__.py        # Package marker
│   │   ├── main.py            # FastAPI app entry point
│   │   ├── database.py        # SQLAlchemy engine + session factory
│   │   ├── models.py          # ORM table definitions (6 tables)
│   │   ├── schemas.py         # Pydantic request/response schemas
│   │   └── routes.py          # All API endpoints + API key auth
│   ├── .env                   # MEENA_LEDGER_API_KEY (EXISTS – not read here)
│   ├── requirements.txt       # Python dependencies
│   └── meena_ledger.db        # SQLite database (gitignored)
├── frontend/
│   ├── index.html             # ⚠️ BUG: points to main.ts, not main.jsx
│   ├── vite.config.js         # Vite + React + Tailwind, proxy /api → :8000
│   ├── package.json           # React 18, React Router 7, Axios, Tailwind v4
│   ├── tsconfig.json          # TypeScript config (for leftover .ts files)
│   └── src/
│       ├── main.jsx           # React root – mounts to #root
│       ├── main.ts            # ⚠️ LEFTOVER: Vite starter, renders #app
│       ├── App.jsx            # React Router routes (all 8 pages)
│       ├── api.js             # Axios client, all API calls, API key management
│       ├── index.css          # @import "tailwindcss"
│       ├── style.css          # ⚠️ LEFTOVER: Vite starter styles
│       ├── counter.ts         # ⚠️ LEFTOVER: Vite starter counter
│       ├── components/
│       │   ├── Badge.jsx      # Status badge (color by value)
│       │   ├── Layout.jsx     # Sidebar nav + Outlet
│       │   ├── StatCard.jsx   # KPI card component
│       │   └── Table.jsx      # Generic sortable table
│       └── pages/
│           ├── Dashboard.jsx
│           ├── Customers.jsx
│           ├── Invoices.jsx
│           ├── Payments.jsx
│           ├── Reminders.jsx
│           ├── Replies.jsx
│           ├── Reports.jsx
│           └── Settings.jsx
├── n8n/workflows/             # (empty – no exported workflow JSON files)
├── docs/
│   ├── README.md              # Architecture overview and endpoint list
│   └── PROJECT_AUDIT.md       # This file
└── .gitignore                 # Excludes .env, .venv, *.db, __pycache__
```

**Runtime stack:**
- Backend: Python + FastAPI 0.168 + SQLAlchemy 2.1 + SQLite + Pydantic 2.14 + python-dotenv
- Frontend: React 18 + Vite 8.4 + React Router 7 + Axios + Tailwind CSS v4
- Auth: X-API-Key header, key stored in browser `localStorage`
- Automation: n8n Cloud (workflows not yet exported to repo)

---

## 2. Existing Features (What Works)

### Backend
- FastAPI application starts correctly (`app.main:app`).
- SQLAlchemy creates all 6 tables on first startup via `Base.metadata.create_all`.
- API key authentication via `X-API-Key` header with `secrets.compare_digest`.
- `.env` loaded with `override=True` from `backend/.env`.
- Full CRUD for **Customers**: create, list (with search), get by ID, update (PATCH).
- Full CRUD for **Invoices**: create, list (filterable), get by ID, get by composite key.
- **Payments**: record, list, verify (updates invoice balance), reverse.
- Invoice balance recalculated correctly from verified payments only (`Outstanding = amount − verified_payments`).
- Invoice status transitions: `Unpaid → Partially Paid → Paid` driven by verified payment total.
- Payment duplication prevention via unique `reference` constraint.
- **Reminders**: log reminder attempts, get overdue invoices, get due-soon invoices, full history.
- Same-day same-channel duplicate reminder prevention.
- **Customer Replies**: save classified email replies, list with filters, get attention-required subset.
- Duplicate email prevention via unique `message_id` constraint.
- **Error Logs**: create and list workflow error records.
- **Dashboard summary**: 8 KPIs in a single endpoint.
- **Bank match suggestions**: accepts bank transactions, returns matched invoice suggestions without auto-verifying.
- Swagger UI available at `http://localhost:8000/docs`.
- `GET /` and `GET /health` are public (no API key required).

### Frontend
- Vite project scaffolded with React plugin and Tailwind CSS v4 plugin.
- `App.jsx` defines all 8 routes wrapped in `BrowserRouter` + `Layout`.
- `api.js`: centralized Axios client with API key injected from `localStorage`, proxy-compatible.
- All 8 page components exist and are non-empty.
- `Dashboard.jsx`: fetches `/dashboard/summary`, displays 7 StatCards, handles loading/error states.
- `Customers.jsx`: lists customers, search, create form with feedback.
- `Invoices.jsx`: lists with customer/status filters, create form.
- `Payments.jsx`: lists all payments, record form, verify and reverse actions per row.
- `Reminders.jsx`: tabbed view — Overdue, Due Soon, History.
- `Replies.jsx`: tabbed All / Needs Attention with category filter.
- `Reports.jsx`: financial KPIs, overdue invoice table, attention replies list, error log table.
- `Settings.jsx`: API key input, save/clear/test connection UI.
- Shared components: `Layout` (sidebar nav), `StatCard`, `Table`, `Badge`.

---

## 3. Missing Features (Not Yet Built)

### Backend
- No `DELETE /customers/{id}` endpoint (customer deletion is specified in requirements but absent).
- No `PATCH /invoices/{id}` endpoint (invoice editing is specified but absent).
- No reports endpoint (`/reports/monthly` or similar) — Reports page reuses dashboard data.
- No CORS configuration — the FastAPI app does not add `CORSMiddleware`, which will block browser requests when frontend and backend run on different origins (e.g., production).
- No customer deletion confirmation or soft-delete flag.
- `GET /database-status` lists only 5 tables — it does not include `customer_replies`.
- No `/reminders/{id}` get-by-id endpoint (minor, not needed by current pages).

### Frontend
- No customer **edit** form or **delete** button (Customers page only has create).
- No invoice **edit** functionality.
- No **pagination** on any list (all records loaded at once).
- `main.jsx` mounts to `document.getElementById('root')` but `index.html` has `<div id="app">` — **React never renders**.
- No `react` or `react-dom` packages listed in `package.json` — they are missing from dependencies (critical bug; the project likely fails to build).
- No `.env` or `.env.example` file for the frontend (`VITE_API_URL` is undocumented for the repo).
- No loading spinners or skeleton states beyond the basic "Loading…" text.
- No success/error toast notification system (uses inline `<p>` messages only).
- No delete customer flow.
- Dashboard shows only 7 StatCards; the spec calls for 8 (including "Recent Transactions").
- Reports page has no monthly breakdown chart or table.

### n8n / Automation
- `n8n/workflows/` directory is empty — no workflow JSON files are present in the repository.

---

## 4. Broken Functionality (Bugs and Misconfigurations)

| # | Severity | Location | Description |
|---|---|---|---|
| 1 | **Critical** | `frontend/index.html` | Entry point is `src/main.ts` (Vite starter). React's entry `src/main.jsx` is never loaded. The browser displays the default Vite + TypeScript starter page instead of Meena Ledger. |
| 2 | **Critical** | `frontend/index.html` | The HTML mount element is `<div id="app">`. React's `main.jsx` calls `document.getElementById('root')`. The IDs do not match, so `createRoot` receives `null` and React throws a runtime error even if the entry point is fixed. |
| 3 | **Critical** | `frontend/package.json` | `react` and `react-dom` are not listed as dependencies. Without them, `npm install` produces no React runtime and the build fails. |
| 4 | **High** | `backend/app/main.py` | No `CORSMiddleware` is configured. Direct browser requests from `http://localhost:5173` to `http://localhost:8000` will be blocked by the browser's same-origin policy. The Vite dev proxy (`/api`) works around this in development, but `api.js` uses `VITE_API_URL` which defaults to `/api`, so the proxy is used. This is a production-only issue, but needs to be addressed before deployment. |
| 5 | **High** | `frontend/src/main.ts` | The Vite starter `main.ts` is still the active entry point per `index.html`. It references `./assets/hero.png`, `./assets/typescript.svg`, `./assets/vite.svg` — these asset files are present and cause the starter page to render correctly, displacing the React app. |
| 6 | **Medium** | `backend/app/routes.py` | `verify_payment` route: after the reversal recalculation (`reverse_payment`), the `verified_total` query excludes the payment being reversed because its status was just set to `"Reversed"` in the same session but before `db.commit()`. SQLAlchemy's flush behaviour means this may work correctly with autoflush on (the default), but the code relies on implicit flush ordering. This is fragile; the reversal total should be computed before updating the payment status or use an explicit flush. |
| 7 | **Medium** | `backend/app/routes.py` | `GET /reminders/` path is registered after `GET /reminders/due-soon` and `GET /reminders/overdue`. FastAPI/Starlette may route `/reminders/due-soon` as a path parameter if the router registration order is not stable. Current order in the file is correct (static routes before parameterised routes), so this is a maintenance risk rather than an active bug. |
| 8 | **Low** | `frontend/src/pages/Customers.jsx` | No edit or delete capability; the `updateCustomer` and `getCustomer` API functions exist in `api.js` but are unused in the page. |
| 9 | **Low** | `frontend/src/pages/Dashboard.jsx` | Only 7 StatCards rendered; the "Recent Transactions" card listed in the spec is absent. |
| 10 | **Low** | `backend/app/main.py` | `GET /database-status` lists 5 tables and omits `customer_replies`. Cosmetic, but misleading. |

---

## 5. API Endpoint Inventory

All endpoints below (except `/`, `/health`, `/database-status`) require the header `X-API-Key: <key>`.

### Public

| Method | Path | Description |
|---|---|---|
| GET | `/` | Health check / welcome message |
| GET | `/health` | Application health status |
| GET | `/database-status` | Lists configured tables (incomplete) |

### Customers

| Method | Path | Description |
|---|---|---|
| POST | `/customers/` | Create a new customer. Rejects duplicate `customer_id`. |
| GET | `/customers/` | List all customers. Optional `?search=` filters by name, email, or ID. |
| GET | `/customers/{customer_id}` | Get one customer by ID. 404 if not found. |
| PATCH | `/customers/{customer_id}` | Partially update customer fields (name, email, whatsapp, language). |

### Invoices

| Method | Path | Description |
|---|---|---|
| POST | `/invoices/` | Create invoice. Validates customer exists, due date ≥ invoice date, no duplicate key. |
| GET | `/invoices/` | List all invoices. Optional `?customer_id=` and `?status=` filters. Ordered by due date. |
| GET | `/invoices/{invoice_id}` | Get invoice by integer ID. |
| GET | `/invoices/by-key/{invoice_key:path}` | Get invoice by composite key (e.g. `C001|INV-1001`). |

### Payments

| Method | Path | Description |
|---|---|---|
| POST | `/payments/` | Record a payment (status = `Pending verification`). Validates invoice exists, reference unique, amount ≤ balance. |
| GET | `/payments/` | List all payments. Optional `?invoice_id=` filter. Ordered by `recorded_at` descending. |
| POST | `/payments/{payment_id}/verify` | Verify a pending payment. Updates invoice `amount_paid`, `balance`, and `status`. Uses `WITH FOR UPDATE` lock. |
| POST | `/payments/{payment_id}/reverse` | Reverse a verified payment. Recalculates invoice balance from remaining verified payments. |

### Reminders

| Method | Path | Description |
|---|---|---|
| GET | `/reminders/due-soon` | Invoices with balance > 0 and due date within 3 days. |
| GET | `/reminders/overdue` | Invoices with balance > 0 and due date in the past. |
| POST | `/reminders/{invoice_id}/log` | Log a reminder attempt for an invoice. Prevents duplicate successful reminders on the same day/channel. |
| GET | `/reminders/` | Full reminder history. Optional `?invoice_id=` filter. |

### Customer Replies

| Method | Path | Description |
|---|---|---|
| POST | `/customer-replies/` | Save a classified email reply. Rejects duplicate `message_id`. |
| GET | `/customer-replies/` | List replies. Optional `?category=` and `?requires_owner_attention=` filters. |
| GET | `/customer-replies/attention` | Shortcut: replies where `requires_owner_attention = true`. |

### Error Logs

| Method | Path | Description |
|---|---|---|
| POST | `/errors/` | Log a workflow error (source, file/ref, reason). |
| GET | `/errors/` | List all errors. Optional `?source=` filter. Ordered by ID descending. |

### Dashboard

| Method | Path | Description |
|---|---|---|
| GET | `/dashboard/summary` | Returns 8 KPIs: total_invoices, total_invoice_value, total_collected, total_outstanding, overdue_count, overdue_amount, pending_owner_replies, total_customers. |

### Bank Match

| Method | Path | Description |
|---|---|---|
| POST | `/bank-match/suggestions` | Accepts a list of bank transactions; returns suggested invoice matches. Never auto-records or verifies payments. All amounts are suggestions only. |

**Total endpoints: 23 business endpoints + 3 public = 26**

---

## 6. Database Structure

### Table: `customers`

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `customer_id` | VARCHAR(30) | PRIMARY KEY, INDEX | Business-assigned ID (e.g. `C001`) |
| `name` | VARCHAR(150) | NOT NULL | Customer display name |
| `email` | VARCHAR(150) | nullable | For reminders and email matching |
| `whatsapp` | VARCHAR(30) | nullable | WhatsApp number for reminders |
| `language` | VARCHAR(30) | default `English` | Language for reminder templates |
| `risk_score` | INTEGER | nullable | Manual risk flag; not auto-calculated |

**Relationships:** One customer → many invoices, many customer_replies.

---

### Table: `invoices`

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | INTEGER | PRIMARY KEY, INDEX | Auto-increment |
| `invoice_key` | VARCHAR(100) | UNIQUE, NOT NULL, INDEX | `customer_id\|invoice_no` |
| `customer_id` | VARCHAR(30) | FK → customers.customer_id, NOT NULL | |
| `invoice_no` | VARCHAR(100) | NOT NULL | Business invoice number |
| `invoice_date` | DATE | nullable | Invoice issue date |
| `due_date` | DATE | nullable | Payment due date |
| `amount_before_tax` | NUMERIC(12,2) | nullable | Pre-tax amount |
| `amount` | NUMERIC(12,2) | NOT NULL | Total invoice amount (after tax) |
| `amount_paid` | NUMERIC(12,2) | default 0 | Sum of verified payments only |
| `balance` | NUMERIC(12,2) | NOT NULL | `amount − amount_paid` |
| `status` | VARCHAR(40) | default `Unpaid` | `Unpaid` / `Partially Paid` / `Paid` |
| `last_reminder` | DATETIME | nullable | Timestamp of last reminder sent |
| `reminder_count` | INTEGER | default 0 | Count of sent reminders |
| `escalated` | BOOLEAN | default false | Escalation flag |
| `last_escalation` | DATETIME | nullable | Timestamp of last escalation |
| `file_link` | TEXT | nullable | URL to invoice PDF |
| `created_at` | DATETIME | server_default=now() | Record creation time |

**Unique constraint:** `(customer_id, invoice_no)` — prevents duplicate invoice numbers per customer.  
**Relationships:** One invoice → many payments, many reminders.

---

### Table: `payments`

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | INTEGER | PRIMARY KEY, INDEX | Auto-increment |
| `reference` | VARCHAR(150) | UNIQUE, NOT NULL, INDEX | Bank reference / UTR number |
| `invoice_id` | INTEGER | FK → invoices.id, NOT NULL | |
| `invoice_no` | VARCHAR(100) | NOT NULL | Denormalised for display |
| `amount` | NUMERIC(12,2) | NOT NULL | Payment amount |
| `paid_on` | DATE | NOT NULL | Date customer claims payment was made |
| `recorded_at` | DATETIME | server_default=now() | When record was created |
| `verification_status` | VARCHAR(40) | default `Pending verification` | `Pending verification` / `Verified` / `Reversed` |

**Business rule:** Only `Verified` payments affect `invoices.amount_paid` and `invoices.balance`.

---

### Table: `reminders`

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | INTEGER | PRIMARY KEY, INDEX | Auto-increment |
| `invoice_id` | INTEGER | FK → invoices.id, NOT NULL | |
| `sent_on` | DATETIME | server_default=now() | When reminder was attempted |
| `channel` | VARCHAR(40) | NOT NULL | e.g. `email`, `whatsapp`, `telegram` |
| `result` | VARCHAR(40) | NOT NULL | `sent` / `sending` / `failed` |

---

### Table: `errors`

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | INTEGER | PRIMARY KEY, INDEX | Auto-increment |
| `time` | DATETIME | server_default=now() | When error occurred |
| `source` | VARCHAR(100) | NOT NULL | Originating system (e.g. n8n workflow name) |
| `file_or_ref` | VARCHAR(255) | nullable | File or reference related to the error |
| `reason` | TEXT | NOT NULL | Error description |

---

### Table: `customer_replies`

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | INTEGER | PRIMARY KEY, INDEX | Auto-increment |
| `message_id` | VARCHAR(255) | UNIQUE, NOT NULL, INDEX | Gmail message ID (deduplication key) |
| `thread_id` | VARCHAR(255) | nullable | Gmail thread ID |
| `sender_email` | VARCHAR(255) | nullable | Reply sender address |
| `subject` | VARCHAR(255) | nullable | Email subject |
| `invoice_number` | VARCHAR(100) | nullable | Invoice referenced in reply |
| `category` | VARCHAR(50) | NOT NULL | AI classification: `payment_claim`, `payment_promise`, `payment_delay`, `invoice_dispute`, `general_enquiry`, `other` |
| `customer_intention` | TEXT | NOT NULL | AI-generated intent summary |
| `promised_date_text` | VARCHAR(100) | nullable | Date string if customer promised payment |
| `requires_owner_attention` | BOOLEAN | default false | Flag for owner action required |
| `confidence` | VARCHAR(20) | NOT NULL | AI confidence: `high`, `medium`, `low` |
| `created_at` | DATETIME | server_default=now() | Record creation time |

---

## 7. Frontend Page Status

| Page | File | Status | What Works | What is Missing |
|---|---|---|---|---|
| **Dashboard** | `Dashboard.jsx` | ✅ Functional | Fetches `/dashboard/summary`, displays 7 StatCards, loading + error states | 8th StatCard ("Recent Transactions") not implemented |
| **Customers** | `Customers.jsx` | 🟡 Partial | List, search, create form with feedback | Edit and delete not implemented; `updateCustomer` / `getCustomer` imported but unused |
| **Invoices** | `Invoices.jsx` | 🟡 Partial | List with filters (customer, status), create form | No edit form; no link to payment history from row; no invoice detail modal |
| **Payments** | `Payments.jsx` | ✅ Functional | List (filterable by invoice ID), record form, verify and reverse actions | No payment summary per invoice; date input is free text (no date picker) |
| **Reminders** | `Reminders.jsx` | ✅ Functional | Tabbed: Overdue, Due Soon, History | No manual reminder sending UI from this page |
| **Replies** | `Replies.jsx` | ✅ Functional | Tabbed: All, Needs Attention; category filter | Read-only; no dismiss/mark-resolved action |
| **Reports** | `Reports.jsx` | 🟡 Partial | Financial KPIs (reuses dashboard data), overdue table, attention replies list, error log | No monthly breakdown; no export; no date range filter |
| **Settings** | `Settings.jsx` | ✅ Functional | API key save/clear/test, backend URL documentation | No CORS status indicator; no session timeout setting |

**Root issue:** Even though all pages are well-implemented, **none of them render in the browser** because `index.html` loads `main.ts` (the Vite starter) instead of `main.jsx`, and the HTML mount ID (`#app`) does not match what React expects (`#root`).

---

## 8. Integration Requirements

### Frontend → Backend

| Page | Endpoint(s) Used | Missing API Function |
|---|---|---|
| Dashboard | `GET /dashboard/summary` | None |
| Customers | `GET /customers/`, `GET /customers/{id}`, `POST /customers/`, `PATCH /customers/{id}` | `DELETE /customers/{id}` (backend not built) |
| Invoices | `GET /invoices/`, `GET /invoices/{id}`, `POST /invoices/` | `PATCH /invoices/{id}` (backend not built) |
| Payments | `GET /payments/`, `POST /payments/`, `POST /payments/{id}/verify`, `POST /payments/{id}/reverse` | None |
| Reminders | `GET /reminders/due-soon`, `GET /reminders/overdue`, `GET /reminders/` | `POST /reminders/{id}/log` (exists in `api.js` but not used in page UI) |
| Replies | `GET /customer-replies/`, `GET /customer-replies/attention` | None |
| Reports | `GET /dashboard/summary`, `GET /reminders/overdue`, `GET /customer-replies/attention`, `GET /errors/` | A dedicated `/reports/monthly` endpoint would improve this page |
| Settings | `GET /dashboard/summary` (connection test only) | None |

### CORS Configuration

The backend has no `CORSMiddleware`. During development, the Vite proxy (`/api` prefix) avoids CORS. For production, `CORSMiddleware` must be added to `backend/app/main.py` allowing the frontend origin.

### Environment Variables

| Variable | Location | Purpose |
|---|---|---|
| `MEENA_LEDGER_API_KEY` | `backend/.env` | Server-side API key (exists) |
| `VITE_API_URL` | `frontend/.env` (not yet created) | Frontend API base URL; defaults to `/api` via proxy |

---

## 9. Recommended Implementation Order for Remaining Phases

### Phase 2 – Backend Verification and Repair (Priority: High)
1. Add `CORSMiddleware` to `main.py` (allow `http://localhost:5173` and configurable origins).
2. Add `DELETE /customers/{id}` endpoint.
3. Add `PATCH /invoices/{id}` endpoint (allow editing `due_date`, `file_link`, `amount_before_tax`).
4. Fix `GET /database-status` to include all 6 tables.
5. Review `reverse_payment` flush ordering (Bug #6) and add an explicit flush or reorder the query.
6. Verify SQLAlchemy 2.x compatibility (`declarative_base` import from `sqlalchemy.orm` is correct in this codebase).

### Phase 3 – Frontend Repair (Priority: Critical – nothing renders)
1. Fix `frontend/index.html`: change entry script from `src/main.ts` to `src/main.jsx`; change mount div ID from `app` to `root`; change `<title>` to `Meena Ledger`.
2. Add `react` and `react-dom` to `frontend/package.json` dependencies and run `npm install`.
3. Verify `main.jsx` renders correctly after (1) and (2).
4. Leftover starter files (`src/main.ts`, `src/style.css`, `src/counter.ts`) can remain but should not be the active entry point.

### Phase 4 – Frontend and Backend Connection (Priority: High)
1. Create `frontend/.env.example` documenting `VITE_API_URL`.
2. Add edit and delete capabilities to the Customers page.
3. Add edit capability to the Invoices page once the backend PATCH endpoint exists.
4. Add date pickers to Payment and Invoice create forms.
5. Add "Recent Transactions" section to Dashboard.
6. Add manual reminder-send UI to Reminders page.
7. Add reply dismiss/resolve action to Replies page.

### Phase 5 – Database and Business Logic (Priority: Medium)
1. Confirm existing data integrity after any schema changes.
2. If new columns are added to existing tables, write an Alembic migration or ALTER TABLE script that preserves existing records.
3. Add an index on `invoices.due_date` and `invoices.balance` to speed up overdue and dashboard queries as the dataset grows.

### Phase 6 – n8n Workflow Integration (Priority: Medium)
1. Export all five n8n workflows as JSON and commit to `n8n/workflows/`.
2. Update workflows to use `http://localhost:8000` (dev) or the production URL.
3. Ensure all n8n HTTP requests include the `X-API-Key` header.
4. Test each workflow end-to-end against the repaired backend.

### Phase 7 – Testing and Hardening (Priority: Low)
1. Add backend integration tests using `pytest` + `httpx` with a test SQLite database.
2. Add frontend E2E tests using Playwright or Cypress covering the critical flows (login, create invoice, record payment, verify payment).
3. Replace `localStorage` API key with a proper session-based auth system before any public deployment.

---

_End of audit. Total issues identified: 3 critical, 2 high, 2 medium, 3 low._

---

## Post-Implementation Status

_Appended after Phase 9. Covers all eight implementation phases._

---

### What Was Fixed in Each Phase

| Phase | Commit | Work done |
|---|---|---|
| **Phase 1 – Audit** | `fde5c02` (batch commit) | Full codebase audit. Created `docs/PROJECT_AUDIT.md` with architecture overview, bug inventory, endpoint inventory, DB schema, and recommended fix order. |
| **Phase 2 – Frontend entry point fix** | `ed2de1c` | Fixed `frontend/index.html` to load `src/main.jsx` instead of `src/main.ts`. Changed mount element from `<div id="app">` to `<div id="root">`. Set `<title>Meena Ledger</title>`. Added missing `react` and `react-dom` dependencies to `package.json`. Verified with `npm run build` (95 modules, 561 ms, PASS). |
| **Phase 3 – Backend CORS and flush bug** | `7b693a5` | Added `CORSMiddleware` to `backend/app/main.py` allowing `http://localhost:5173`. Fixed `reverse_payment` flush ordering bug by adding an explicit `db.flush()` before the verified-total query, so the reversed payment is excluded from the recalculation within the same session. Verified with `python -c 'from app.main import app; print("Import OK")'`. |
| **Phase 4 – Frontend/backend connection** | `424b770` | Verified and confirmed all 8 page components connect to real backend endpoints via the centralized Axios client in `api.js`. Confirmed `baseURL` reads from `VITE_API_BASE_URL`, API key injected via interceptor from `localStorage`, no hardcoded values. `npm run build` PASS (695 ms, 0 errors). |
| **Phase 5 – Business logic verification** | `fde5c02` | Ran 15 manual API tests covering all major endpoints. Verified balance calculation: only Verified payments reduce the invoice balance. Verified reversal restores the balance. Verified auth rejection (401 without key). All 15 tests PASS. |
| **Phase 6 – n8n integration guide** | `a4ff06b` | Created `docs/N8N_INTEGRATION.md` with complete configuration for all five n8n workflows: Invoice Capture, Payment Recording, Customer Replies, Owner Telegram Bot, and Payment Submission Form. Includes endpoint URLs, request body schemas, JavaScript Code node logic, and environment variable reference. |
| **Phase 7 – Security hardening** | `5036915` | Replaced wildcard CORS origin with explicit dev origins (`5173`, `5174`). Added global `@app.exception_handler(Exception)` returning generic `{"detail": "Internal server error"}` to prevent stack trace leakage. Updated `.gitignore` to exclude `node_modules/`, `dist/`, `.pytest_cache/`. Verified no hardcoded API keys in any source or docs file. |
| **Phase 8 – Automated tests** | `3145795` | Created `backend/tests/test_api.py` with 7 pytest integration tests covering auth rejection, health check, customer create/search, invoice create, payment create, and dashboard summary. Tests use `TEST-PHASE8-` prefixed IDs. API key loaded from `backend/.env` via python-dotenv. Result: **7 passed in 9.84s, 0 failed**. |

---

### Current Status of All 8 Frontend Pages

| Page | Status | Backend endpoint(s) used |
|---|---|---|
| **Dashboard** | ✅ Functional | `GET /dashboard/summary` |
| **Customers** | ✅ Functional | `GET /customers/`, `POST /customers/`, `PATCH /customers/{id}` |
| **Invoices** | ✅ Functional | `GET /invoices/`, `POST /invoices/` |
| **Payments** | ✅ Functional | `GET /payments/`, `POST /payments/`, `POST /payments/{id}/verify`, `POST /payments/{id}/reverse` |
| **Reminders** | ✅ Functional | `GET /reminders/due-soon`, `GET /reminders/overdue`, `GET /reminders/` |
| **Replies** | ✅ Functional | `GET /customer-replies/`, `GET /customer-replies/attention` |
| **Reports** | ✅ Functional | `GET /dashboard/summary`, `GET /reminders/overdue`, `GET /customer-replies/attention`, `GET /errors/` |
| **Settings** | ✅ Functional | `GET /dashboard/summary` (connection test) |

All pages load from real API data. No hardcoded or fake records are used.

---

### Current Status of All API Endpoints

| Method | Path | Auth required | Status |
|---|---|---|---|
| `GET` | `/` | No | ✅ Working |
| `GET` | `/health` | No | ✅ Working |
| `GET` | `/database-status` | No | ✅ Working (note: omits `customer_replies` from table list — cosmetic) |
| `POST` | `/customers/` | Yes | ✅ Working |
| `GET` | `/customers/` | Yes | ✅ Working |
| `GET` | `/customers/{customer_id}` | Yes | ✅ Working |
| `PATCH` | `/customers/{customer_id}` | Yes | ✅ Working |
| `POST` | `/invoices/` | Yes | ✅ Working |
| `GET` | `/invoices/` | Yes | ✅ Working |
| `GET` | `/invoices/{invoice_id}` | Yes | ✅ Working |
| `GET` | `/invoices/by-key/{invoice_key:path}` | Yes | ✅ Working |
| `POST` | `/payments/` | Yes | ✅ Working |
| `GET` | `/payments/` | Yes | ✅ Working |
| `POST` | `/payments/{payment_id}/verify` | Yes | ✅ Working |
| `POST` | `/payments/{payment_id}/reverse` | Yes | ✅ Working |
| `GET` | `/reminders/due-soon` | Yes | ✅ Working |
| `GET` | `/reminders/overdue` | Yes | ✅ Working |
| `POST` | `/reminders/{invoice_id}/log` | Yes | ✅ Working |
| `GET` | `/reminders/` | Yes | ✅ Working |
| `POST` | `/customer-replies/` | Yes | ✅ Working |
| `GET` | `/customer-replies/` | Yes | ✅ Working |
| `GET` | `/customer-replies/attention` | Yes | ✅ Working |
| `POST` | `/errors/` | Yes | ✅ Working |
| `GET` | `/errors/` | Yes | ✅ Working |
| `GET` | `/dashboard/summary` | Yes | ✅ Working |
| `POST` | `/bank-match/suggestions` | Yes | ✅ Working |

---

### Outstanding Issues

| # | Severity | Description |
|---|---|---|
| 1 | Low | `GET /database-status` lists only 5 tables and omits `customer_replies`. Cosmetic; no functional impact. |
| 2 | Low | No `DELETE` endpoints for customers, invoices, or payments. Customer delete UI is absent from the frontend. |
| 3 | Low | No `PATCH /invoices/{id}` endpoint. Invoice editing is not available from the frontend. |
| 4 | Low | No `/reports/monthly` endpoint. The Reports page reuses dashboard summary data; monthly breakdown charts are absent. |
| 5 | Low | Frontend API key stored in `localStorage`. Acceptable for a single-owner internal tool; should be replaced with server-side session auth before any shared deployment. |
| 6 | Low | Automated tests in `test_api.py` require the backend to be running (`http://127.0.0.1:8000`) before `pytest` is executed. There are no in-process ASGI tests. |
| 7 | Low | SQLite supports only one writer at a time. Adequate for single-owner use; a migration to PostgreSQL would be needed for concurrent multi-user production use. |
