import os
import secrets
from pathlib import Path
from decimal import Decimal
from datetime import date, timedelta

from dotenv import load_dotenv
from fastapi import APIRouter, Depends, Header, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError
from sqlalchemy import func, or_

from .database import get_db
from . import models, schemas

router = APIRouter()

# ---------- API SECURITY ----------
load_dotenv(Path(__file__).resolve().parent.parent / ".env", override=True)


def verify_api_key(
    api_key: str = Header(default="", alias="X-API-Key")
):
    expected_key = os.getenv("MEENA_LEDGER_API_KEY")
    if not expected_key:
        raise HTTPException(
            status_code=500,
            detail="API authentication is not configured."
        )
    if not secrets.compare_digest(api_key, expected_key):
        raise HTTPException(
            status_code=401,
            detail="Invalid or missing API key."
        )


# ==========================================================
# CUSTOMER APIs
# ==========================================================

@router.post("/customers/", response_model=schemas.CustomerResponse)
def create_customer(
    customer: schemas.CustomerCreate,
    db: Session = Depends(get_db)
):
    existing = db.query(models.Customer).filter(
        models.Customer.customer_id == customer.customer_id
    ).first()
    if existing:
        raise HTTPException(status_code=409, detail="Customer ID already exists.")

    new_customer = models.Customer(
        customer_id=customer.customer_id,
        name=customer.name,
        email=str(customer.email) if customer.email else None,
        whatsapp=customer.whatsapp,
        language=customer.language,
        risk_score=None
    )
    db.add(new_customer)
    db.commit()
    db.refresh(new_customer)
    return new_customer


@router.get("/customers/", response_model=list[schemas.CustomerResponse])
def get_customers(
    search: str = Query(default=None, description="Search by name, email or customer_id"),
    db: Session = Depends(get_db)
):
    query = db.query(models.Customer)
    if search:
        term = f"%{search}%"
        query = query.filter(
            or_(
                models.Customer.name.ilike(term),
                models.Customer.email.ilike(term),
                models.Customer.customer_id.ilike(term)
            )
        )
    return query.all()


@router.get("/customers/{customer_id}", response_model=schemas.CustomerResponse)
def get_customer(customer_id: str, db: Session = Depends(get_db)):
    customer = db.query(models.Customer).filter(
        models.Customer.customer_id == customer_id
    ).first()
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found.")
    return customer


@router.patch("/customers/{customer_id}", response_model=schemas.CustomerResponse)
def update_customer(
    customer_id: str,
    update: schemas.CustomerUpdate,
    db: Session = Depends(get_db)
):
    customer = db.query(models.Customer).filter(
        models.Customer.customer_id == customer_id
    ).first()
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found.")

    if update.name is not None:
        customer.name = update.name
    if update.email is not None:
        customer.email = str(update.email)
    if update.whatsapp is not None:
        customer.whatsapp = update.whatsapp
    if update.language is not None:
        customer.language = update.language

    db.commit()
    db.refresh(customer)
    return customer


# ==========================================================
# INVOICE APIs
# ==========================================================

@router.post("/invoices/", response_model=schemas.InvoiceResponse)
def create_invoice(
    invoice: schemas.InvoiceCreate,
    db: Session = Depends(get_db)
):
    customer = db.query(models.Customer).filter(
        models.Customer.customer_id == invoice.customer_id
    ).first()
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found. Create the customer first.")

    if invoice.due_date < invoice.invoice_date:
        raise HTTPException(status_code=400, detail="Due date cannot be before invoice date.")

    if invoice.amount_before_tax is not None and invoice.amount_before_tax > invoice.amount:
        raise HTTPException(status_code=400, detail="Amount before tax cannot exceed total invoice amount.")

    invoice_key = f"{invoice.customer_id}|{invoice.invoice_no}"

    existing = db.query(models.Invoice).filter(
        models.Invoice.invoice_key == invoice_key
    ).first()
    if existing:
        raise HTTPException(status_code=409, detail="This invoice already exists for this customer.")

    new_invoice = models.Invoice(
        invoice_key=invoice_key,
        customer_id=invoice.customer_id,
        invoice_no=invoice.invoice_no,
        invoice_date=invoice.invoice_date,
        due_date=invoice.due_date,
        amount_before_tax=invoice.amount_before_tax,
        amount=invoice.amount,
        amount_paid=Decimal("0.00"),
        balance=invoice.amount,
        status="Unpaid",
        file_link=invoice.file_link
    )
    db.add(new_invoice)
    try:
        db.commit()
        db.refresh(new_invoice)
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Duplicate invoice detected.")
    return new_invoice


@router.get("/invoices/", response_model=list[schemas.InvoiceResponse])
def get_invoices(
    customer_id: str = Query(default=None, description="Filter by customer ID"),
    status: str = Query(default=None, description="Filter by status: Unpaid, Paid, Partially Paid"),
    db: Session = Depends(get_db)
):
    query = db.query(models.Invoice)
    if customer_id:
        query = query.filter(models.Invoice.customer_id == customer_id)
    if status:
        query = query.filter(models.Invoice.status == status)
    return query.order_by(models.Invoice.due_date).all()


@router.get("/invoices/{invoice_id}", response_model=schemas.InvoiceResponse)
def get_invoice(invoice_id: int, db: Session = Depends(get_db)):
    invoice = db.query(models.Invoice).filter(
        models.Invoice.id == invoice_id
    ).first()
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found.")
    return invoice


@router.get("/invoices/by-key/{invoice_key:path}", response_model=schemas.InvoiceResponse)
def get_invoice_by_key(invoice_key: str, db: Session = Depends(get_db)):
    invoice = db.query(models.Invoice).filter(
        models.Invoice.invoice_key == invoice_key
    ).first()
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found.")
    return invoice


# ==========================================================
# PAYMENT APIs
# ==========================================================

@router.post("/payments/", response_model=schemas.PaymentResponse)
def record_payment(
    payment: schemas.PaymentCreate,
    db: Session = Depends(get_db)
):
    invoice = db.query(models.Invoice).filter(
        models.Invoice.id == payment.invoice_id
    ).first()
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found.")

    existing = db.query(models.Payment).filter(
        models.Payment.reference == payment.reference
    ).first()
    if existing:
        raise HTTPException(status_code=409, detail="Payment reference already exists.")

    if payment.amount > invoice.balance:
        raise HTTPException(
            status_code=400,
            detail=f"Payment amount {payment.amount} exceeds outstanding balance {invoice.balance}."
        )

    new_payment = models.Payment(
        reference=payment.reference,
        invoice_id=invoice.id,
        invoice_no=invoice.invoice_no,
        amount=payment.amount,
        paid_on=payment.paid_on,
        verification_status="Pending verification"
    )
    db.add(new_payment)
    db.commit()
    db.refresh(new_payment)
    return new_payment


@router.get("/payments/", response_model=list[schemas.PaymentResponse])
def get_payments(
    invoice_id: int = Query(default=None, description="Filter by invoice ID"),
    db: Session = Depends(get_db)
):
    query = db.query(models.Payment)
    if invoice_id:
        query = query.filter(models.Payment.invoice_id == invoice_id)
    return query.order_by(models.Payment.recorded_at.desc()).all()


@router.post("/payments/{payment_id}/verify")
def verify_payment(payment_id: int, db: Session = Depends(get_db)):
    payment = db.query(models.Payment).filter(
        models.Payment.id == payment_id
    ).with_for_update().first()
    if not payment:
        raise HTTPException(status_code=404, detail="Payment not found.")

    if payment.verification_status == "Verified":
        raise HTTPException(status_code=400, detail="Payment is already verified.")

    if payment.verification_status != "Pending verification":
        raise HTTPException(status_code=400, detail="Payment cannot be verified in its current state.")

    invoice = db.query(models.Invoice).filter(
        models.Invoice.id == payment.invoice_id
    ).with_for_update().first()
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found.")

    verified_total = db.query(
        func.coalesce(func.sum(models.Payment.amount), 0)
    ).filter(
        models.Payment.invoice_id == invoice.id,
        models.Payment.verification_status == "Verified"
    ).scalar()

    new_total = verified_total + payment.amount

    if new_total > invoice.amount:
        raise HTTPException(
            status_code=400,
            detail="Verified payments cannot exceed invoice amount."
        )

    payment.verification_status = "Verified"
    invoice.amount_paid = new_total
    invoice.balance = invoice.amount - new_total

    if invoice.balance == 0:
        invoice.status = "Paid"
    elif invoice.amount_paid > 0:
        invoice.status = "Partially Paid"
    else:
        invoice.status = "Unpaid"

    db.commit()
    return {
        "message": "Payment verified successfully.",
        "payment_id": payment.id,
        "invoice_no": invoice.invoice_no,
        "amount_verified": str(payment.amount),
        "total_paid": str(invoice.amount_paid),
        "balance": str(invoice.balance),
        "status": invoice.status
    }


@router.post("/payments/{payment_id}/reverse")
def reverse_payment(payment_id: int, db: Session = Depends(get_db)):
    payment = db.query(models.Payment).filter(
        models.Payment.id == payment_id
    ).with_for_update().first()
    if not payment:
        raise HTTPException(status_code=404, detail="Payment not found.")

    if payment.verification_status != "Verified":
        raise HTTPException(
            status_code=400,
            detail="Only verified payments can be reversed."
        )

    invoice = db.query(models.Invoice).filter(
        models.Invoice.id == payment.invoice_id
    ).with_for_update().first()
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found.")

    payment.verification_status = "Reversed"
    db.flush()  # flush status change before querying verified total

    # Recalculate from remaining verified payments
    verified_total = db.query(
        func.coalesce(func.sum(models.Payment.amount), 0)
    ).filter(
        models.Payment.invoice_id == invoice.id,
        models.Payment.verification_status == "Verified"
    ).scalar()

    invoice.amount_paid = verified_total
    invoice.balance = invoice.amount - verified_total

    if invoice.balance == invoice.amount:
        invoice.status = "Unpaid"
    elif verified_total > 0:
        invoice.status = "Partially Paid"
    else:
        invoice.status = "Unpaid"

    db.commit()
    return {
        "message": "Payment reversed successfully.",
        "payment_id": payment.id,
        "invoice_no": invoice.invoice_no,
        "total_paid": str(invoice.amount_paid),
        "balance": str(invoice.balance),
        "status": invoice.status
    }


# ==========================================================
# REMINDER APIs
# ==========================================================

@router.get("/reminders/due-soon", response_model=list[schemas.InvoiceResponse])
def get_due_soon_invoices(db: Session = Depends(get_db)):
    today = date.today()
    upcoming_date = today + timedelta(days=3)
    return db.query(models.Invoice).filter(
        models.Invoice.balance > 0,
        models.Invoice.due_date >= today,
        models.Invoice.due_date <= upcoming_date
    ).all()


@router.get("/reminders/overdue", response_model=list[schemas.InvoiceResponse])
def get_overdue_invoices(db: Session = Depends(get_db)):
    today = date.today()
    return db.query(models.Invoice).filter(
        models.Invoice.balance > 0,
        models.Invoice.due_date < today
    ).all()


@router.post("/reminders/{invoice_id}/log")
def log_reminder(
    invoice_id: int,
    reminder: schemas.ReminderCreate,
    db: Session = Depends(get_db)
):
    invoice = db.query(models.Invoice).filter(
        models.Invoice.id == invoice_id
    ).first()
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found.")

    if invoice.balance <= 0:
        raise HTTPException(
            status_code=400,
            detail="Cannot send reminder for a fully paid invoice."
        )

    # Prevent duplicate successful reminders on the same day for the same channel
    if reminder.result == "sent":
        existing = db.query(models.Reminder).filter(
            models.Reminder.invoice_id == invoice_id,
            models.Reminder.channel == reminder.channel,
            func.date(models.Reminder.sent_on) == date.today(),
            models.Reminder.result == "sent"
        ).first()
        if existing:
            raise HTTPException(
                status_code=409,
                detail="A successful reminder already exists today for this channel."
            )

    new_reminder = models.Reminder(
        invoice_id=invoice_id,
        channel=reminder.channel,
        result=reminder.result
    )
    db.add(new_reminder)

    if reminder.result == "sent":
        invoice.last_reminder = func.now()
        invoice.reminder_count = (invoice.reminder_count or 0) + 1

    db.commit()
    db.refresh(new_reminder)
    return {
        "message": "Reminder logged successfully.",
        "reminder_id": new_reminder.id,
        "invoice_id": invoice_id,
        "channel": new_reminder.channel,
        "result": new_reminder.result
    }


@router.get("/reminders/", response_model=list[schemas.ReminderResponse])
def get_reminder_history(
    invoice_id: int = Query(default=None, description="Filter by invoice ID"),
    db: Session = Depends(get_db)
):
    query = db.query(models.Reminder)
    if invoice_id:
        query = query.filter(models.Reminder.invoice_id == invoice_id)
    return query.order_by(models.Reminder.id.desc()).all()


# ==========================================================
# ERROR LOG APIs
# ==========================================================

@router.post("/errors/", response_model=schemas.ErrorLogResponse)
def log_error(
    error: schemas.ErrorLogCreate,
    db: Session = Depends(get_db)
):
    new_error = models.ErrorLog(
        source=error.source,
        file_or_ref=error.file_or_ref,
        reason=error.reason
    )
    db.add(new_error)
    db.commit()
    db.refresh(new_error)
    return new_error


@router.get("/errors/", response_model=list[schemas.ErrorLogResponse])
def get_errors(
    source: str = Query(default=None, description="Filter by source"),
    db: Session = Depends(get_db)
):
    query = db.query(models.ErrorLog)
    if source:
        query = query.filter(models.ErrorLog.source == source)
    return query.order_by(models.ErrorLog.id.desc()).all()


# ==========================================================
# CUSTOMER REPLY APIs
# ==========================================================

@router.post("/customer-replies/", response_model=schemas.CustomerReplyResponse)
def create_customer_reply(
    reply: schemas.CustomerReplyCreate,
    db: Session = Depends(get_db)
):
    # Duplicate email guard
    existing = db.query(models.CustomerReply).filter(
        models.CustomerReply.message_id == reply.message_id
    ).first()
    if existing:
        raise HTTPException(
            status_code=409,
            detail="This email has already been processed."
        )

    new_reply = models.CustomerReply(**reply.model_dump())
    db.add(new_reply)
    db.commit()
    db.refresh(new_reply)
    return new_reply


@router.get("/customer-replies/", response_model=list[schemas.CustomerReplyResponse])
def get_customer_replies(
    category: str = Query(default=None, description="Filter by category"),
    requires_owner_attention: bool = Query(default=None, description="Filter attention-required replies"),
    db: Session = Depends(get_db)
):
    query = db.query(models.CustomerReply)
    if category:
        query = query.filter(models.CustomerReply.category == category)
    if requires_owner_attention is not None:
        query = query.filter(
            models.CustomerReply.requires_owner_attention == requires_owner_attention
        )
    return query.order_by(models.CustomerReply.created_at.desc()).all()


@router.get(
    "/customer-replies/attention",
    response_model=list[schemas.CustomerReplyResponse]
)
def get_replies_needing_attention(db: Session = Depends(get_db)):
    """Returns all replies flagged for owner attention."""
    return (
        db.query(models.CustomerReply)
        .filter(models.CustomerReply.requires_owner_attention == True)
        .order_by(models.CustomerReply.created_at.desc())
        .all()
    )


# ==========================================================
# BANK MATCH APIs
# ==========================================================

@router.post("/bank-match/suggestions")
def create_match_suggestions(
    transactions: list[dict],
    db: Session = Depends(get_db)
):
    """
    Receives extracted bank transactions and returns suggested
    invoice matches. Never verifies payments automatically.
    All matches require human approval via POST /payments/{id}/verify.
    """
    suggestions = []

    for txn in transactions:
        ref = txn.get("reference", "").strip()
        amount = txn.get("amount")
        txn_date = txn.get("date")

        if not ref or not amount:
            suggestions.append({
                "transaction": txn,
                "status": "skipped",
                "reason": "Missing reference or amount"
            })
            continue

        # Check if this reference already exists as a payment
        existing_payment = db.query(models.Payment).filter(
            models.Payment.reference == ref
        ).first()

        if existing_payment:
            suggestions.append({
                "transaction": txn,
                "status": "duplicate",
                "reason": f"Reference already recorded as payment ID {existing_payment.id}",
                "existing_payment_id": existing_payment.id
            })
            continue

        # Find invoices with a matching outstanding balance
        matched_invoices = db.query(models.Invoice).filter(
            models.Invoice.balance == amount,
            models.Invoice.balance > 0
        ).all()

        if matched_invoices:
            suggestions.append({
                "transaction": txn,
                "status": "matched",
                "reason": f"Found {len(matched_invoices)} invoice(s) with balance = {amount}",
                "suggested_invoices": [
                    {
                        "invoice_id": inv.id,
                        "invoice_key": inv.invoice_key,
                        "invoice_no": inv.invoice_no,
                        "customer_id": inv.customer_id,
                        "balance": str(inv.balance),
                        "due_date": str(inv.due_date)
                    }
                    for inv in matched_invoices
                ],
                "action_required": "Owner must approve: POST /payments/ then POST /payments/{id}/verify"
            })
        else:
            suggestions.append({
                "transaction": txn,
                "status": "unmatched",
                "reason": "No invoice found with this exact balance",
                "action_required": "Review manually"
            })

    return {
        "total_transactions": len(transactions),
        "matched": sum(1 for s in suggestions if s["status"] == "matched"),
        "unmatched": sum(1 for s in suggestions if s["status"] == "unmatched"),
        "duplicates": sum(1 for s in suggestions if s["status"] == "duplicate"),
        "skipped": sum(1 for s in suggestions if s["status"] == "skipped"),
        "suggestions": suggestions,
        "warning": "These are suggestions only. No payments have been recorded or verified."
    }


# ==========================================================
# DASHBOARD SUMMARY
# ==========================================================

@router.get("/dashboard/summary")
def get_dashboard_summary(db: Session = Depends(get_db)):
    total_invoices = db.query(func.count(models.Invoice.id)).scalar()
    total_value = db.query(
        func.coalesce(func.sum(models.Invoice.amount), 0)
    ).scalar()
    total_collected = db.query(
        func.coalesce(func.sum(models.Invoice.amount_paid), 0)
    ).scalar()
    total_outstanding = db.query(
        func.coalesce(func.sum(models.Invoice.balance), 0)
    ).filter(models.Invoice.balance > 0).scalar()
    overdue_count = db.query(func.count(models.Invoice.id)).filter(
        models.Invoice.balance > 0,
        models.Invoice.due_date < date.today()
    ).scalar()
    overdue_amount = db.query(
        func.coalesce(func.sum(models.Invoice.balance), 0)
    ).filter(
        models.Invoice.balance > 0,
        models.Invoice.due_date < date.today()
    ).scalar()
    pending_replies = db.query(func.count(models.CustomerReply.id)).filter(
        models.CustomerReply.requires_owner_attention == True
    ).scalar()
    total_customers = db.query(func.count(models.Customer.customer_id)).scalar()

    return {
        "total_invoices": total_invoices,
        "total_invoice_value": str(total_value),
        "total_collected": str(total_collected),
        "total_outstanding": str(total_outstanding),
        "overdue_count": overdue_count,
        "overdue_amount": str(overdue_amount),
        "pending_owner_replies": pending_replies,
        "total_customers": total_customers
    }
