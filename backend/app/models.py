
from sqlalchemy import (
    Column,
    String,
    Integer,
    Date,
    DateTime,
    Numeric,
    Boolean,
    ForeignKey,
    Text,
    UniqueConstraint,
    func
)

from .database import Base


class Customer(Base):
    __tablename__ = "customers"

    customer_id = Column(String(30), primary_key=True, index=True)
    name = Column(String(150), nullable=False)
    email = Column(String(150), nullable=True)
    whatsapp = Column(String(30), nullable=True)
    language = Column(String(30), default="English")
    risk_score = Column(Integer, nullable=True)


class Invoice(Base):
    __tablename__ = "invoices"

    id = Column(Integer, primary_key=True, index=True)
    invoice_key = Column(String(100), unique=True, nullable=False, index=True)

    customer_id = Column(
        String(30),
        ForeignKey("customers.customer_id"),
        nullable=False
    )

    invoice_no = Column(String(100), nullable=False)
    invoice_date = Column(Date, nullable=True)
    due_date = Column(Date, nullable=True)

    amount_before_tax = Column(Numeric(12, 2), nullable=True)
    amount = Column(Numeric(12, 2), nullable=False)
    amount_paid = Column(Numeric(12, 2), default=0)
    balance = Column(Numeric(12, 2), nullable=False)

    status = Column(String(40), default="Unpaid")
    last_reminder = Column(DateTime, nullable=True)
    reminder_count = Column(Integer, default=0)
    escalated = Column(Boolean, default=False)
    last_escalation = Column(DateTime, nullable=True)
    file_link = Column(Text, nullable=True)

    created_at = Column(DateTime, server_default=func.now())

    __table_args__ = (
        UniqueConstraint(
            "customer_id",
            "invoice_no",
            name="uq_customer_invoice"
        ),
    )


class Payment(Base):
    __tablename__ = "payments"

    id = Column(Integer, primary_key=True, index=True)
    reference = Column(String(150), unique=True, nullable=False, index=True)

    invoice_id = Column(
        Integer,
        ForeignKey("invoices.id"),
        nullable=False
    )

    invoice_no = Column(String(100), nullable=False)
    amount = Column(Numeric(12, 2), nullable=False)
    paid_on = Column(Date, nullable=False)
    recorded_at = Column(DateTime, server_default=func.now())

    # A submitted payment is not automatically bank-verified.
    verification_status = Column(
        String(40),
        default="Pending verification"
    )


class Reminder(Base):
    __tablename__ = "reminders"

    id = Column(Integer, primary_key=True, index=True)

    invoice_id = Column(
        Integer,
        ForeignKey("invoices.id"),
        nullable=False
    )

    sent_on = Column(DateTime, server_default=func.now())
    channel = Column(String(40), nullable=False)
    result = Column(String(40), nullable=False)


class ErrorLog(Base):
    __tablename__ = "errors"

    id = Column(Integer, primary_key=True, index=True)
    time = Column(DateTime, server_default=func.now())
    source = Column(String(100), nullable=False)
    file_or_ref = Column(String(255), nullable=True)
    reason = Column(Text, nullable=False)


class CustomerReply(Base):
    __tablename__ = "customer_replies"

    id = Column(Integer, primary_key=True, index=True)

    # Prevent processing the same email twice
    message_id = Column(
        String(255),
        unique=True,
        nullable=False,
        index=True
    )

    thread_id = Column(String(255), nullable=True)

    sender_email = Column(String(255), nullable=True)
    subject = Column(String(255), nullable=True)

    invoice_number = Column(String(100), nullable=True)

    category = Column(String(50), nullable=False)

    customer_intention = Column(Text, nullable=False)

    promised_date_text = Column(String(100), nullable=True)

    requires_owner_attention = Column(
        Boolean,
        default=False
    )

    confidence = Column(String(20), nullable=False)

    created_at = Column(
        DateTime,
        server_default=func.now()
    )
