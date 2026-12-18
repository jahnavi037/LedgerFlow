# Meena Ledger

AI-powered invoice management and payment follow-up system for small businesses.

## Stack

| Layer | Technology |
|---|---|
| Backend | FastAPI + Python |
| Database | SQLite (PostgreSQL for production) |
| Automation | n8n Cloud |
| AI | Google Gemini |
| Frontend | React + Tailwind CSS |

## Project Structure

```
Meena-Ledger/
├── backend/
│   ├── app/
│   │   ├── main.py        # FastAPI app, router registration
│   │   ├── database.py    # SQLAlchemy engine and session
│   │   ├── models.py      # Database table definitions
│   │   ├── schemas.py     # Pydantic request/response models
│   │   └── routes.py      # All API endpoints + API key auth
│   ├── .env               # Secret API key (never commit)
│   ├── requirements.txt
│   └── meena_ledger.db    # SQLite database (never commit)
├── frontend/              # React + Tailwind (upcoming)
├── n8n/workflows/         # n8n workflow exports
└── docs/
    └── README.md
```

## Running Locally

```powershell
cd backend
.\.venv\Scripts\Activate.ps1
python -m uvicorn app.main:app --reload
```

Swagger UI: http://127.0.0.1:8000/docs

## API Authentication

All business endpoints require the header:

```
X-API-Key: <your key from backend/.env>
```

Public endpoints (no key needed): `GET /` and `GET /health`

## API Endpoints

### Customers
| Method | Path | Description |
|---|---|---|
| POST | /customers/ | Create customer |
| GET | /customers/ | List all (supports ?search=) |
| GET | /customers/{id} | Get one customer |
| PATCH | /customers/{id} | Update customer |

### Invoices
| Method | Path | Description |
|---|---|---|
| POST | /invoices/ | Create invoice |
| GET | /invoices/ | List all (supports ?customer_id= ?status=) |
| GET | /invoices/{id} | Get by ID |
| GET | /invoices/by-key/{key} | Get by invoice_key (C001\|INV-1001) |

### Payments
| Method | Path | Description |
|---|---|---|
| POST | /payments/ | Record payment |
| GET | /payments/ | List all (supports ?invoice_id=) |
| POST | /payments/{id}/verify | Verify a payment |
| POST | /payments/{id}/reverse | Reverse a verified payment |

### Reminders
| Method | Path | Description |
|---|---|---|
| GET | /reminders/due-soon | Invoices due within 3 days |
| GET | /reminders/overdue | Overdue invoices |
| POST | /reminders/{invoice_id}/log | Log a reminder attempt |
| GET | /reminders/ | Full reminder history |

### Customer Replies
| Method | Path | Description |
|---|---|---|
| POST | /customer-replies/ | Save a classified email reply |
| GET | /customer-replies/ | List all (supports ?category= ?requires_owner_attention=) |
| GET | /customer-replies/attention | Replies needing owner attention |

### Errors & Dashboard
| Method | Path | Description |
|---|---|---|
| POST | /errors/ | Log a workflow error |
| GET | /errors/ | List errors |
| GET | /dashboard/summary | KPI summary |

## Core Business Rules

- Invoice key = `customer_id|invoice_no` (e.g. `C001|INV-1001`)
- Only **verified** payments reduce the outstanding balance
- Customer emails never automatically mark invoices as paid
- AI classifies; humans approve financial changes

## n8n Workflows

| # | Workflow | Status |
|---|---|---|
| 5 | Customer Replies | In progress |
| 6 | Owner Bot (Telegram) | Upcoming |
| 7 | Bank Match | Upcoming |
| 1 | Invoice Capture | Upcoming |
| 2 | Payment Recording | Upcoming |
| 3 | Daily Follow-up | Upcoming |
| 4 | Weekly Report | Upcoming |
