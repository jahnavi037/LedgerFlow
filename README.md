# Meena Ledger

An AI-powered invoice management system that tracks customers, invoices, payments, reminders, and customer email replies through a FastAPI backend, a React dashboard, and n8n Cloud automation workflows.

---

## Prerequisites

| Tool | Minimum version |
|---|---|
| Python | 3.11 |
| Node.js | 18 |
| pip | bundled with Python 3.11 |
| npm | bundled with Node.js 18 |

---

## Installation

### 1. Get the project

Clone or download the repository so the project root is at your chosen path.

### 2. Backend setup

```bash
cd backend
pip install -r requirements.txt
```

Create the backend environment file:

```bash
# Windows
copy .env.example .env

# macOS / Linux
cp .env.example .env
```

If `.env.example` does not exist, create `backend/.env` manually:

```
MEENA_LEDGER_API_KEY=your-secret-key-here
```

Replace `your-secret-key-here` with a strong, random string. Do not commit this file to version control.

### 3. Frontend setup

```bash
cd frontend
npm install
```

Create the frontend environment file `frontend/.env`:

```
VITE_API_BASE_URL=http://localhost:8000
VITE_API_KEY=your-secret-key-here
```

Use the same key value you set in `backend/.env`.

---

## Running the Application

Open two terminals.

**Terminal 1 — Backend:**

```bash
cd backend
uvicorn app.main:app --reload --port 8000
```

**Terminal 2 — Frontend:**

```bash
cd frontend
npm run dev
```

---

## Development URLs

| Service | URL |
|---|---|
| Frontend | http://localhost:5173 |
| Backend API | http://localhost:8000 |
| Swagger UI (API docs) | http://localhost:8000/docs |
| ReDoc | http://localhost:8000/redoc |

---

## API Key

Every request to the backend (except `GET /`, `GET /health`) requires the header:

```
X-API-Key: <your key>
```

Set the key in `backend/.env`:

```
MEENA_LEDGER_API_KEY=your-secret-key-here
```

The frontend Settings page lets you enter the same key; it is stored in the browser's `localStorage` and injected automatically into every API request.

Do not hardcode the key in any source file or commit it to version control.

---

## Running Tests

Ensure the backend is running on port 8000, then:

```bash
cd backend
python -m pytest tests/test_api.py -v
```

---

## Documentation

| Document | Description |
|---|---|
| `docs/ARCHITECTURE.md` | Stack overview, data flow diagram, database schema, security model |
| `docs/N8N_INTEGRATION.md` | Full n8n workflow configuration guide (all 5 workflows) |
| `docs/TESTING_REPORT.md` | Manual and automated test results with pass/fail details |
| `docs/PROJECT_AUDIT.md` | Initial audit findings and post-implementation status |

---

## n8n Integration

Meena Ledger connects to five n8n Cloud automation workflows:

1. **Invoice Capture** — detects new invoice files in Google Drive, extracts data with Gemini AI, and creates customers and invoices via the API.
2. **Payment Recording** — captures payment events from Google Sheets or a form submission and records them via the API.
3. **Customer Replies** — classifies incoming customer emails with Gemini AI and stores the results via the API.
4. **Ledger Owner Bot** — lets the owner query live business data from Telegram.
5. **Payment Submission Form** — an n8n form where customers can submit payment claims.

See `docs/N8N_INTEGRATION.md` for full configuration instructions including all endpoint URLs, request bodies, and environment variable names.

---

## Project Structure

```
Meena-Ledger/
├── backend/
│   ├── app/
│   │   ├── main.py        # FastAPI application entry point
│   │   ├── database.py    # SQLAlchemy engine and session
│   │   ├── models.py      # ORM table definitions (6 tables)
│   │   ├── schemas.py     # Pydantic schemas
│   │   └── routes.py      # All API endpoints
│   ├── tests/
│   │   └── test_api.py    # pytest integration tests
│   ├── .env               # API key (not committed)
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── pages/         # 8 page components
│   │   ├── components/    # Shared UI components
│   │   ├── api.js         # Centralized Axios client
│   │   ├── App.jsx        # React Router configuration
│   │   └── main.jsx       # React entry point
│   ├── .env               # Frontend env vars (not committed)
│   └── package.json
├── docs/
│   ├── ARCHITECTURE.md
│   ├── N8N_INTEGRATION.md
│   ├── TESTING_REPORT.md
│   └── PROJECT_AUDIT.md
└── n8n/
    └── workflows/         # n8n workflow exports
```
