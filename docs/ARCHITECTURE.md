# Meena Ledger – Architecture

---

## Stack Overview

| Layer | Technology | Version |
|---|---|---|
| **Backend language** | Python | 3.11+ |
| **API framework** | FastAPI | 0.168.1 |
| **ORM** | SQLAlchemy | 2.1.10 |
| **Database** | SQLite | (file: `backend/meena_ledger.db`) |
| **Data validation** | Pydantic | 2.14.4 |
| **ASGI server** | Uvicorn | 0.58.0 |
| **Frontend framework** | React | 19.3.1 |
| **Build tool** | Vite | 8.4.3 |
| **Routing** | React Router | 7.18.8 |
| **HTTP client** | Axios | 1.22.0 |
| **CSS framework** | Tailwind CSS | v4 (via `@tailwindcss/vite`) |
| **Automation** | n8n Cloud | — |
| **Environment config** | python-dotenv | 1.2.4 |

---

## Data Flow

```
                      ┌─────────────────────────┐
                      │        n8n Cloud         │
                      │  (5 automation workflows) │
                      │  - Invoice Capture        │
                      │  - Payment Recording      │
                      │  - Customer Replies       │
                      │  - Owner Telegram Bot     │
                      │  - Payment Form           │
                      └────────────┬────────────┘
                                   │ HTTPS  X-API-Key header
                                   ▼
┌──────────────────┐    HTTP     ┌─────────────────────────┐
│  React Frontend  │◄───────────►│   FastAPI Backend        │
│  localhost:5173  │  X-API-Key  │   localhost:8000         │
│                  │  header     │                          │
│  - Dashboard     │             │  - /customers/           │
│  - Customers     │             │  - /invoices/            │
│  - Invoices      │             │  - /payments/            │
│  - Payments      │             │  - /reminders/           │
│  - Reminders     │             │  - /customer-replies/    │
│  - Replies       │             │  - /dashboard/summary    │
│  - Reports       │             │  - /errors/              │
│  - Settings      │             │  - /bank-match/          │
└──────────────────┘             └────────────┬────────────┘
                                              │ SQLAlchemy ORM
                                              ▼
                                 ┌─────────────────────────┐
                                 │   SQLite Database        │
                                 │   meena_ledger.db        │
                                 │                          │
                                 │  - customers             │
                                 │  - invoices              │
                                 │  - payments              │
                                 │  - reminders             │
                                 │  - errors                │
                                 │  - customer_replies      │
                                 └─────────────────────────┘
```

---

## Database Schema

### Table: `customers`

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `customer_id` | VARCHAR(30) | PRIMARY KEY, INDEX | Business-assigned ID, e.g. `C001` |
| `name` | VARCHAR(150) | NOT NULL | Display name |
| `email` | VARCHAR(150) | nullable | Used for reminders and email matching |
| `whatsapp` | VARCHAR(30) | nullable | WhatsApp number for reminders |
| `language` | VARCHAR(30) | default `English` | Language for reminder templates |
| `risk_score` | INTEGER | nullable | Manual risk flag |

**Relationships:** one customer → many invoices; one customer → many customer_replies (by email).

---

### Table: `invoices`

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | INTEGER | PRIMARY KEY, INDEX | Auto-increment |
| `invoice_key` | VARCHAR(100) | UNIQUE, NOT NULL, INDEX | `customer_id\|invoice_no` composite key |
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
| `reminder_count` | INTEGER | default 0 | Number of reminders sent |
| `escalated` | BOOLEAN | default false | Escalation flag |
| `last_escalation` | DATETIME | nullable | Timestamp of last escalation |
| `file_link` | TEXT | nullable | URL to invoice PDF |
| `created_at` | DATETIME | server_default=now() | Record creation time |

**Unique constraint:** `(customer_id, invoice_no)` — prevents duplicate invoice numbers per customer.  
**Relationships:** one invoice → many payments; one invoice → many reminders.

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

**Business rule:** only `Verified` payments are included in `invoices.amount_paid` and `invoices.balance`.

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
| `source` | VARCHAR(100) | NOT NULL | Originating system, e.g. n8n workflow name |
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
| `invoice_number` | VARCHAR(100) | nullable | Invoice referenced in the reply |
| `category` | VARCHAR(50) | NOT NULL | AI classification: `payment_claim`, `payment_promise`, `payment_delay`, `invoice_dispute`, `general_enquiry`, `other` |
| `customer_intention` | TEXT | NOT NULL | AI-generated intent summary |
| `promised_date_text` | VARCHAR(100) | nullable | Date string if customer promised payment |
| `requires_owner_attention` | BOOLEAN | default false | Flag for owner action required |
| `confidence` | VARCHAR(20) | NOT NULL | AI confidence: `high`, `medium`, `low` |
| `created_at` | DATETIME | server_default=now() | Record creation time |

---

## API Authentication Model

All endpoints except `GET /`, `GET /health`, and `GET /database-status` require the header:

```
X-API-Key: <your-key>
```

The expected key is read from `backend/.env` at startup:

```
MEENA_LEDGER_API_KEY=your-secret-key-here
```

The key is loaded via `python-dotenv` with `override=True`. Verification uses `secrets.compare_digest` to avoid timing-attack vulnerabilities.

The frontend stores the API key in the browser's `localStorage` (set via the Settings page) and injects it into every Axios request via a request interceptor in `frontend/src/api.js`. The key is never hardcoded in source files.

n8n workflows read the key from an n8n environment variable named `API_KEY`. See `docs/N8N_INTEGRATION.md` for details.

---

## Security Model

### CORS

`CORSMiddleware` is configured in `backend/app/main.py` with:

```python
allow_origins=["http://localhost:5173", "http://localhost:5174"]
allow_credentials=False
allow_methods=["*"]
allow_headers=["*"]
```

Both development frontend origins are explicitly whitelisted. No wildcard origin (`*`) is present. Credentials are disabled, which is correct for `X-API-Key`-based auth.

### Environment Variables and Secrets

| Secret | Location | How accessed |
|---|---|---|
| `MEENA_LEDGER_API_KEY` | `backend/.env` | `python-dotenv`, never committed |
| `VITE_API_KEY` | `frontend/.env` | Vite env var, never committed |
| `VITE_API_BASE_URL` | `frontend/.env` | Vite env var |
| n8n `API_KEY` | n8n environment variables | Referenced as `{{$env.API_KEY}}` |

`.gitignore` excludes `**/.env`, `*.db`, `__pycache__/`, `node_modules/`, `dist/`, and `.pytest_cache/`.

### Error Handling

A global exception handler (`@app.exception_handler(Exception)`) returns a generic `{"detail": "Internal server error"}` JSON response for all unhandled exceptions, preventing stack traces from leaking to clients.

---

## Deployment Notes

### Local Development

**Start the backend:**

```bash
cd backend
uvicorn app.main:app --reload --port 8000
```

**Start the frontend:**

```bash
cd frontend
npm run dev
```

### Development URLs

| Service | URL |
|---|---|
| Frontend | http://localhost:5173 |
| Backend API | http://localhost:8000 |
| Swagger UI | http://localhost:8000/docs |
| ReDoc | http://localhost:8000/redoc |

### File Locations

| Item | Path |
|---|---|
| SQLite database | `backend/meena_ledger.db` |
| Backend environment | `backend/.env` |
| Frontend environment | `frontend/.env` |
| Backend entry point | `backend/app/main.py` |
| Frontend entry point | `frontend/index.html` → `frontend/src/main.jsx` |

### Production Considerations

- Replace the SQLite database with PostgreSQL or MySQL for concurrent access.
- Restrict CORS `allow_origins` to the production frontend domain.
- Store `MEENA_LEDGER_API_KEY` in a secrets manager, not a plain `.env` file.
- Run Uvicorn behind a reverse proxy (Nginx or Caddy) with TLS.
- Replace `localStorage` API key storage with a session-based mechanism.
