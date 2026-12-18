"""
Integration tests for Meena Ledger API.
Requires the backend to be running on http://127.0.0.1:8000.
Run: python -m pytest tests/test_api.py -v
"""

import os
from datetime import date, timedelta
from pathlib import Path

import httpx
import pytest
from dotenv import load_dotenv

# Load API key from .env — never hardcoded
load_dotenv(Path(__file__).resolve().parent.parent / ".env", override=True)
API_KEY = os.getenv("MEENA_LEDGER_API_KEY", "")

BASE_URL = "http://127.0.0.1:8000"

AUTH_HEADERS = {"X-API-Key": API_KEY}

# Synthetic IDs used by this test suite — prefix makes them easy to identify
CUSTOMER_ID = "TEST-PHASE8-001"
INVOICE_NO = "TEST-PHASE8-INV-001"
PAYMENT_REF = "TEST-PHASE8-PAY-001"


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def authed(client: httpx.Client) -> dict:
    """Return auth headers for a client request."""
    return AUTH_HEADERS


# ---------------------------------------------------------------------------
# Test: auth rejection
# ---------------------------------------------------------------------------

def test_auth_rejection():
    """GET /customers/ with no API key must return 401 or 403."""
    with httpx.Client(base_url=BASE_URL, timeout=10) as client:
        resp = client.get("/customers/")
    assert resp.status_code in (401, 403), (
        f"Expected 401 or 403 without API key, got {resp.status_code}"
    )


# ---------------------------------------------------------------------------
# Test: health check
# ---------------------------------------------------------------------------

def test_health():
    """GET /health must return 200 if the endpoint exists."""
    with httpx.Client(base_url=BASE_URL, timeout=10) as client:
        resp = client.get("/health")
    if resp.status_code == 404:
        pytest.skip("/health endpoint does not exist")
    assert resp.status_code == 200, f"Expected 200 from /health, got {resp.status_code}"


# ---------------------------------------------------------------------------
# Test: create customer
# ---------------------------------------------------------------------------

def test_create_customer():
    """POST /customers/ must create TEST-PHASE8-001 and return 200 or 201.
    If the customer already exists (409) the test still passes — the record
    is present from a previous run.
    """
    payload = {
        "customer_id": CUSTOMER_ID,
        "name": "Test Phase8 Customer",
        "email": "test-phase8@example.com",
        "language": "English",
    }
    with httpx.Client(base_url=BASE_URL, timeout=10) as client:
        resp = client.post("/customers/", json=payload, headers=AUTH_HEADERS)
    assert resp.status_code in (200, 201, 409), (
        f"Unexpected status creating customer: {resp.status_code} — {resp.text}"
    )


# ---------------------------------------------------------------------------
# Test: search customer
# ---------------------------------------------------------------------------

def test_search_customer():
    """GET /customers/?search=TEST-PHASE8 must return 200 and contain TEST-PHASE8-001."""
    with httpx.Client(base_url=BASE_URL, timeout=10) as client:
        resp = client.get("/customers/", params={"search": "TEST-PHASE8"}, headers=AUTH_HEADERS)
    assert resp.status_code == 200, f"Expected 200, got {resp.status_code}"
    data = resp.json()
    ids = [c["customer_id"] for c in data]
    assert CUSTOMER_ID in ids, (
        f"{CUSTOMER_ID} not found in search results: {ids}"
    )


# ---------------------------------------------------------------------------
# Test: create invoice
# ---------------------------------------------------------------------------

def test_create_invoice():
    """POST /invoices/ for TEST-PHASE8-001 must return 200 or 201."""
    today = date.today()
    due = today + timedelta(days=30)
    payload = {
        "customer_id": CUSTOMER_ID,
        "invoice_no": INVOICE_NO,
        "invoice_date": today.isoformat(),
        "due_date": due.isoformat(),
        "amount": "500.00",
    }
    with httpx.Client(base_url=BASE_URL, timeout=10) as client:
        resp = client.post("/invoices/", json=payload, headers=AUTH_HEADERS)
    assert resp.status_code in (200, 201, 409), (
        f"Unexpected status creating invoice: {resp.status_code} — {resp.text}"
    )


# ---------------------------------------------------------------------------
# Helper: get the invoice ID for the test invoice
# ---------------------------------------------------------------------------

def _get_test_invoice_id() -> int:
    """Return the DB id of the test invoice, or skip if not found."""
    with httpx.Client(base_url=BASE_URL, timeout=10) as client:
        resp = client.get(
            "/invoices/by-key/" + f"{CUSTOMER_ID}|{INVOICE_NO}",
            headers=AUTH_HEADERS,
        )
    if resp.status_code == 404:
        pytest.skip(f"Test invoice {INVOICE_NO} not found — run test_create_invoice first")
    resp.raise_for_status()
    return resp.json()["id"]


# ---------------------------------------------------------------------------
# Test: create payment
# ---------------------------------------------------------------------------

def test_create_payment():
    """POST /payments/ for the test invoice must return 200 or 201."""
    invoice_id = _get_test_invoice_id()

    # Fetch current balance to avoid exceeding it
    with httpx.Client(base_url=BASE_URL, timeout=10) as client:
        inv_resp = client.get(f"/invoices/{invoice_id}", headers=AUTH_HEADERS)
    inv_resp.raise_for_status()
    balance = float(inv_resp.json()["balance"])

    if balance <= 0:
        pytest.skip("Test invoice is already fully paid; skipping payment creation")

    pay_amount = min(100.00, balance)
    payload = {
        "reference": PAYMENT_REF,
        "invoice_id": invoice_id,
        "amount": str(pay_amount),
        "paid_on": date.today().isoformat(),
    }
    with httpx.Client(base_url=BASE_URL, timeout=10) as client:
        resp = client.post("/payments/", json=payload, headers=AUTH_HEADERS)
    assert resp.status_code in (200, 201, 409), (
        f"Unexpected status creating payment: {resp.status_code} — {resp.text}"
    )


# ---------------------------------------------------------------------------
# Test: dashboard summary
# ---------------------------------------------------------------------------

def test_dashboard_summary():
    """GET /dashboard/summary must return 200 with expected keys."""
    with httpx.Client(base_url=BASE_URL, timeout=10) as client:
        resp = client.get("/dashboard/summary", headers=AUTH_HEADERS)
    assert resp.status_code == 200, f"Expected 200, got {resp.status_code}"
    data = resp.json()
    expected_keys = {"total_invoices", "total_customers"}
    missing = expected_keys - data.keys()
    assert not missing, f"Dashboard summary missing keys: {missing}"


# ---------------------------------------------------------------------------
# Cleanup note
# ---------------------------------------------------------------------------
# The backend does not expose DELETE endpoints for customers, invoices, or
# payments, so synthetic TEST-PHASE8-* records persist across runs.
# Tests are idempotent: 409 Conflict on duplicate creation is accepted as a
# pass condition, and re-runs will still validate read and dashboard endpoints.
