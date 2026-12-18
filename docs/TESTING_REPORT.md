# Meena Ledger – Testing Report

---

## Phase 5 Manual API Tests

**Method:** Manual HTTP requests against the running backend at `http://127.0.0.1:8080` using the `X-API-Key` authentication header.  
**Commit:** `fde5c02` — _chore: Phase 5 business logic verification_  
**Date:** 18-12-2026

### Test Results

| # | Test | Endpoint | Expected | Result |
|---|---|---|---|---|
| 1 | Create test customer | `POST /customers/` (ID: TEST-AUDIT-001) | 200/201 | **PASS** |
| 2 | Create test invoice | `POST /invoices/` (INV-AUDIT-001, amount=1000) | 200/201 | **PASS** |
| 3 | Record unverified payment | `POST /payments/` (PAY-AUDIT-001, amount=400) | 200/201 | **PASS** |
| 4 | Check balance before verify | `GET /invoices/2` | balance = 1000.00 | **PASS** |
| 5 | Verify payment | `POST /payments/3/verify` | balance response = 600.00 | **PASS** |
| 6 | Confirm balance after verify | `GET /invoices/2` | balance = 600.00 | **PASS** |
| 7 | Reverse payment | `POST /payments/3/reverse` | balance response = 1000.00 | **PASS** |
| 8 | Confirm balance after reversal | `GET /invoices/2` | balance = 1000.00 | **PASS** |
| 9 | Dashboard summary | `GET /dashboard/summary` | aggregated totals returned | **PASS** |
| 10 | List customers | `GET /customers/` | TEST-AUDIT-001 present | **PASS** |
| 11 | List invoices | `GET /invoices/` | INV-AUDIT-001 present | **PASS** |
| 12 | List payments | `GET /payments/` | PAY-AUDIT-001 present | **PASS** |
| 13 | Overdue invoices | `GET /reminders/overdue` | endpoint responds | **PASS** |
| 14 | Customer replies | `GET /customer-replies/` | endpoint responds | **PASS** |
| 15 | Auth rejection | `GET /customers/` (no key) | 401 | **PASS** |

**Phase 5 result: 15/15 PASS**

### Business Logic Verification

| Rule | Verification | Result |
|---|---|---|
| Balance = amount − verified payments only | After verifying a 400 payment on a 1000 invoice: balance = 600.00 ✓ | **CORRECT** |
| Reversal restores balance | After reversing the verified payment: balance returns to 1000.00 ✓ | **CORRECT** |
| Unverified payment does not affect balance | Balance remained 1000.00 until `POST /payments/{id}/verify` was called ✓ | **CORRECT** |
| Auth rejection with no key | `GET /customers/` without header returned 401 ✓ | **CORRECT** |

---

## Phase 8 Automated pytest Results

**Framework:** pytest 9.2.0 with httpx 0.29.0  
**Commit:** `3145795` — _feat: add Phase 8 integration tests_  
**Test file:** `backend/tests/test_api.py`  
**Command run:** `python -m pytest tests/test_api.py -v`  
**Run date:** 18-12-2026  
**Result: 7 passed in 9.84s (0 failed)**

### Test Functions

| Test Function | Endpoint | Scenario | Result |
|---|---|---|---|
| `test_auth_rejection` | `GET /customers/` (no key) | No API key → 401 or 403 | **PASS** |
| `test_health` | `GET /health` | Health endpoint returns 200 | **PASS** |
| `test_create_customer` | `POST /customers/` | Create TEST-PHASE8-001; 409 on re-run is accepted | **PASS** |
| `test_search_customer` | `GET /customers/?search=TEST-PHASE8` | Search returns TEST-PHASE8-001 | **PASS** |
| `test_create_invoice` | `POST /invoices/` | Create TEST-PHASE8-INV-001; 409 on re-run is accepted | **PASS** |
| `test_create_payment` | `POST /payments/` | Record TEST-PHASE8-PAY-001 at min(100, balance); 409 on re-run is accepted | **PASS** |
| `test_dashboard_summary` | `GET /dashboard/summary` | Response contains `total_invoices` and `total_customers` keys | **PASS** |

### Test Design Notes

- The API key is loaded from `backend/.env` via `python-dotenv`; it is not hardcoded in the test file.
- All synthetic data uses `TEST-PHASE8-` prefixes to distinguish test records from production data.
- Tests are idempotent: duplicate-creation responses (HTTP 409) are accepted as a pass condition, so tests can be re-run safely without cleanup.
- `test_create_payment` reads the current invoice balance before submitting and skips if the balance is already zero, preventing overpayment errors on re-runs.
- The backend does not expose DELETE endpoints for the tested resource types, so test records persist across runs. The idempotency design above makes this safe.

---

## All Tested Endpoints — Pass/Fail Summary

| Method | Endpoint | Phase 5 | Phase 8 |
|---|---|---|---|
| `GET` | `/health` | — | PASS |
| `GET` | `/customers/` | PASS | PASS |
| `GET` | `/customers/?search=` | — | PASS |
| `POST` | `/customers/` | PASS | PASS |
| `GET` | `/invoices/` | PASS | — |
| `GET` | `/invoices/{id}` | PASS | — |
| `GET` | `/invoices/by-key/{key}` | — | PASS (via helper) |
| `POST` | `/invoices/` | PASS | PASS |
| `GET` | `/payments/` | PASS | — |
| `POST` | `/payments/` | PASS | PASS |
| `POST` | `/payments/{id}/verify` | PASS | — |
| `POST` | `/payments/{id}/reverse` | PASS | — |
| `GET` | `/reminders/overdue` | PASS | — |
| `GET` | `/customer-replies/` | PASS | — |
| `GET` | `/dashboard/summary` | PASS | PASS |

---

## Known Issues and Limitations

### No DELETE endpoints
The backend does not expose `DELETE /customers/{id}`, `DELETE /invoices/{id}`, or `DELETE /payments/{id}`. Synthetic test records (prefix `TEST-PHASE8-*` and `TEST-AUDIT-*`) persist in the database across test runs. This is a known limitation noted in the test file comments.

### No PATCH /invoices/{id}
The invoice edit endpoint was identified as missing in the Phase 1 audit but was not added in later phases, as it was not required by the core workflows. Invoice editing is therefore not available from the frontend.

### GET /database-status incomplete
The public `GET /database-status` endpoint lists only 5 tables and omits `customer_replies`. This is cosmetic and does not affect functionality.

### localStorage API key
The frontend stores the API key in `localStorage`, which is accessible to any JavaScript on the page. This is acceptable for a single-owner internal tool but should be replaced with a session-based mechanism before any shared or public deployment.

### No monthly report endpoint
The Reports page reuses `GET /dashboard/summary` data for its financial KPIs. A dedicated `/reports/monthly` endpoint with date-range filtering does not exist. Monthly breakdown charts are therefore absent from the Reports page.

### SQLite concurrency
SQLite supports only one writer at a time. Under concurrent n8n workflow triggers and simultaneous frontend usage, write operations may queue. This is not a concern for single-owner use but would require a migration to PostgreSQL for multi-user production use.

### Tests require a running server
`backend/tests/test_api.py` sends live HTTP requests to `http://127.0.0.1:8000`. The backend must be running before `pytest` is executed. There are no in-process ASGI tests (e.g., using `httpx.AsyncClient` with the FastAPI app object directly) that can run without a server.
