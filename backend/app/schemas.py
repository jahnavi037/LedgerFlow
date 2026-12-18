from typing import Literal, Optional
from pydantic import BaseModel, EmailStr, Field, ConfigDict
from datetime import date, datetime
from decimal import Decimal


# ---------- CUSTOMER SCHEMAS ----------

class CustomerCreate(BaseModel):
    customer_id: str = Field(min_length=2, max_length=30)
    name: str = Field(min_length=2, max_length=150)
    email: Optional[EmailStr] = None
    whatsapp: Optional[str] = None
    language: str = "English"


class CustomerUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=2, max_length=150)
    email: Optional[EmailStr] = None
    whatsapp: Optional[str] = None
    language: Optional[str] = None


class CustomerResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    customer_id: str
    name: str
    email: Optional[str]
    whatsapp: Optional[str]
    language: str
    risk_score: Optional[int]


# ---------- INVOICE SCHEMAS ----------

class InvoiceCreate(BaseModel):
    customer_id: str
    invoice_no: str = Field(min_length=1, max_length=100)
    invoice_date: date
    due_date: date
    amount_before_tax: Optional[Decimal] = Field(default=None, ge=0)
    amount: Decimal = Field(gt=0, max_digits=12, decimal_places=2)
    file_link: Optional[str] = None


class InvoiceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    invoice_key: str
    customer_id: str
    invoice_no: str
    invoice_date: Optional[date]
    due_date: Optional[date]
    amount_before_tax: Optional[Decimal]
    amount: Decimal
    amount_paid: Decimal
    balance: Decimal
    status: str
    reminder_count: int
    escalated: bool
    file_link: Optional[str]
    created_at: Optional[datetime]


# ---------- PAYMENT SCHEMAS ----------

class PaymentCreate(BaseModel):
    reference: str = Field(min_length=3, max_length=150)
    invoice_id: int = Field(gt=0)
    amount: Decimal = Field(gt=0, max_digits=12, decimal_places=2)
    paid_on: date


class PaymentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    reference: str
    invoice_id: int
    invoice_no: str
    amount: Decimal
    paid_on: date
    recorded_at: Optional[datetime]
    verification_status: str


# ---------- REMINDER SCHEMAS ----------

class ReminderCreate(BaseModel):
    channel: str = Field(min_length=2, max_length=40)
    result: str = Field(pattern="^(sending|sent|failed)$")


class ReminderResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    invoice_id: int
    sent_on: Optional[datetime]
    channel: str
    result: str


# ---------- ERROR LOG SCHEMAS ----------

class ErrorLogCreate(BaseModel):
    source: str = Field(min_length=1, max_length=100)
    file_or_ref: Optional[str] = None
    reason: str = Field(min_length=1)


class ErrorLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    time: Optional[datetime]
    source: str
    file_or_ref: Optional[str]
    reason: str


# ---------- CUSTOMER REPLY SCHEMAS ----------

class CustomerReplyCreate(BaseModel):
    message_id: str = Field(min_length=1, max_length=255)
    thread_id: Optional[str] = None
    sender_email: Optional[str] = None
    subject: Optional[str] = None
    invoice_number: Optional[str] = None
    category: Literal[
        "payment_claim",
        "payment_promise",
        "payment_delay",
        "invoice_dispute",
        "general_enquiry",
        "other"
    ]
    customer_intention: str = Field(min_length=1)
    promised_date_text: Optional[str] = None
    requires_owner_attention: bool = False
    confidence: Literal["high", "medium", "low"]


class CustomerReplyResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    message_id: str
    thread_id: Optional[str]
    sender_email: Optional[str]
    subject: Optional[str]
    invoice_number: Optional[str]
    category: str
    customer_intention: str
    promised_date_text: Optional[str]
    requires_owner_attention: bool
    confidence: str
    created_at: Optional[datetime]
