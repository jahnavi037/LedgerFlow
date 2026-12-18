# Meena Ledger – n8n Integration Guide

> **Source of truth:** FastAPI backend at `http://localhost:8000` (or the deployed URL stored in `API_BASE_URL`).  
> Google Sheets is used for export and reporting only. All data writes go through the FastAPI endpoints listed here.  
> Never hardcode the API key. Always read it from the n8n environment variable `API_KEY`.

---

## Authentication

Every HTTP request to the backend must include:

```
X-API-Key: {{$env.API_KEY}}
Content-Type: application/json
```

The key is stored as an n8n environment variable named `API_KEY`. Do not paste the key value into any node configuration field.

---

## Base URL

Configure the base URL as an n8n environment variable:

```
API_BASE_URL=http://localhost:8000
```

Reference it in HTTP Request nodes as `{{$env.API_BASE_URL}}`.

---

## Workflow 1 — Invoice Capture

### Purpose
Detect a new invoice file in Google Drive, extract structured data with Gemini AI, then create (or look up) the customer and record the invoice in FastAPI.

### Trigger: Google Drive — File Created/Updated

| Setting | Value |
|---|---|
| Event | File Created or Updated |
| Watch Folder | Your invoices Google Drive folder |
| Download File | Yes (pass binary to Gemini) |

### Input data shape (from Google Drive node)

```json
{
  "id": "1abc...",
  "name": "INV-2024-001.pdf",
  "mimeType": "application/pdf",
  "webViewLink": "https://drive.google.com/..."
}
```

### Processing — Step by step

**Step 1: Gemini AI — Extract Invoice Fields**

Send the file (or its text content) to Gemini with a structured extraction prompt. Example prompt:

```
Extract the following fields from this invoice and return only valid JSON (no markdown, no explanation):
{
  "invoice_no": "",
  "customer_name": "",
  "customer_id": "",
  "invoice_date": "YYYY-MM-DD",
  "due_date": "YYYY-MM-DD",
  "amount_before_tax": 0.00,
  "amount": 0.00,
  "file_link": ""
}
```

**Step 2: Check for Duplicate Invoice**

Before creating anything, check whether the invoice already exists.

- Method: `GET`
- URL: `{{$env.API_BASE_URL}}/invoices/by-key/{{$json.customer_id}}|{{$json.invoice_no}}`
- Header: `X-API-Key: {{$env.API_KEY}}`

If the response status is `200`, the invoice already exists — skip to the end and log nothing. If the response is `404`, proceed to Step 3.

**Step 3: Look Up or Create Customer**

- Method: `GET`
- URL: `{{$env.API_BASE_URL}}/customers/{{$json.customer_id}}`
- Header: `X-API-Key: {{$env.API_KEY}}`

If `404`, create the customer:

- Method: `POST`
- URL: `{{$env.API_BASE_URL}}/customers/`
- Header: `X-API-Key: {{$env.API_KEY}}`
- Body:

```json
{
  "customer_id": "{{$json.customer_id}}",
  "name": "{{$json.customer_name}}",
  "email": null,
  "whatsapp": null,
  "language": "English"
}
```

**Step 4: Create Invoice**

- Method: `POST`
- URL: `{{$env.API_BASE_URL}}/invoices/`
- Header: `X-API-Key: {{$env.API_KEY}}`
- Body:

```json
{
  "customer_id": "{{$json.customer_id}}",
  "invoice_no": "{{$json.invoice_no}}",
  "invoice_date": "{{$json.invoice_date}}",
  "due_date": "{{$json.due_date}}",
  "amount_before_tax": "{{$json.amount_before_tax}}",
  "amount": "{{$json.amount}}",
  "file_link": "{{$json.file_link}}"
}
```

### Google Sheets Column Mapping

When reading from the `Invoices` tab of `Invoice_Management_System_30_Records`, map columns to API fields as follows:

| Google Sheets Column | API Field | Notes |
|---|---|---|
| `Invoice_Number` | `invoice_no` | String |
| `Customer_Name` | `customer_name` | Used to look up or create a customer |
| `Customer_ID` | `customer_id` | Used as the primary customer identifier |
| `Invoice_Date` | `invoice_date` | Format: `YYYY-MM-DD` |
| `Due_Date` | `due_date` | Format: `YYYY-MM-DD` |
| `Amount` | `amount` | Total invoice amount including tax |
| `Amount_Before_Tax` | `amount_before_tax` | Optional; omit if not present |
| `Status` | _(read-only)_ | Used for filtering only; never sent to `POST /invoices/` |
| `File_Link` | `file_link` | Google Drive URL |

> `status` is computed by the backend from verified payments and must not be sent in the create request body.

### Duplicate Prevention

The backend rejects duplicate invoices with HTTP `409` when the composite key `customer_id|invoice_no` already exists. The workflow also performs a pre-check (`GET /invoices/by-key/...`) before attempting creation, so the same invoice is never submitted twice even on a re-trigger.

### Error Handling

On any `4xx` or `5xx` response, add an **HTTP Request** node that calls:

- Method: `POST`
- URL: `{{$env.API_BASE_URL}}/errors/`
- Header: `X-API-Key: {{$env.API_KEY}}`
- Body:

```json
{
  "source": "n8n-invoice-capture",
  "file_or_ref": "{{$json.invoice_no}}",
  "reason": "{{$json.message}}"
}
```

---

## Workflow 2 — Payment Recording

### Purpose
Capture a payment event from Google Sheets or a form submission, record the payment in FastAPI, then optionally verify it.

### Trigger: Google Sheets — Row Updated  _or_  n8n Form Submission

For Google Sheets: use the **Google Sheets Trigger** node watching the `Invoices` tab for row changes where the `Status` column changes.  
For form submissions: use the **n8n Form Trigger** node (see Workflow 5 for the form-first variant).

### Input data shape (from Google Sheets)

```json
{
  "Invoice_Number": "INV-2024-001",
  "Customer_ID": "CUST-001",
  "Payment_Reference": "PAY-REF-001",
  "Payment_Amount": "500.00",
  "Payment_Date": "2024-07-15"
}
```

### Processing — Step by step

**Step 1: Look up Invoice ID**

The payment endpoint requires a numeric `invoice_id`, not an `invoice_no` string.

- Method: `GET`
- URL: `{{$env.API_BASE_URL}}/invoices/by-key/{{$json.Customer_ID}}|{{$json.Invoice_Number}}`
- Header: `X-API-Key: {{$env.API_KEY}}`

If `404`, stop and log an error (invoice does not exist — cannot record payment against it).

**Step 2: Check for Duplicate Payment Reference**

- Method: `GET`
- URL: `{{$env.API_BASE_URL}}/payments/?invoice_id={{$json.id}}`
- Header: `X-API-Key: {{$env.API_KEY}}`

Use a **Code** node to check whether `$json.Payment_Reference` already appears in the returned list:

```js
const payments = $input.all().map(item => item.json);
const ref = $('Previous_Node').first().json.Payment_Reference;
const duplicate = payments.find(p => p.reference === ref);
if (duplicate) {
  return [{ json: { duplicate: true, payment_id: duplicate.id } }];
}
return [{ json: { duplicate: false } }];
```

If `duplicate` is `true`, skip creation.

**Step 3: Record Payment**

- Method: `POST`
- URL: `{{$env.API_BASE_URL}}/payments/`
- Header: `X-API-Key: {{$env.API_KEY}}`
- Body:

```json
{
  "reference": "{{$json.Payment_Reference}}",
  "invoice_id": "{{$json.id}}",
  "amount": "{{$json.Payment_Amount}}",
  "paid_on": "{{$json.Payment_Date}}"
}
```

Field types:
- `reference` — string, minimum 3 characters, must be unique across all payments
- `invoice_id` — integer (the `id` from the invoice lookup in Step 1)
- `amount` — decimal, greater than 0
- `paid_on` — date string `YYYY-MM-DD`

The response includes a `verification_status` of `"Pending verification"`.

**Step 4: Verify Payment (optional — owner-triggered)**

After recording, the payment can be verified to update the invoice balance:

- Method: `POST`
- URL: `{{$env.API_BASE_URL}}/payments/{{$json.id}}/verify`
- Header: `X-API-Key: {{$env.API_KEY}}`
- Body: _(empty)_

A successful verify response:

```json
{
  "message": "Payment verified successfully.",
  "payment_id": 42,
  "invoice_no": "INV-2024-001",
  "amount_verified": "500.00",
  "total_paid": "500.00",
  "balance": "0.00",
  "status": "Paid"
}
```

> Do not auto-verify unless the business rule explicitly allows it. Verification moves money from "pending" to "confirmed" and updates the invoice balance.

### Error Handling

If the invoice lookup returns `404`, the payment references an invoice that does not exist. Log to `/errors/` with `source: "n8n-payment-recording"` and stop the workflow branch.

If `POST /payments/` returns `409`, the reference already exists (duplicate). Skip silently or log a warning.

If `POST /payments/` returns `400` with detail containing "exceeds outstanding balance", the amount is too large. Log to `/errors/` and stop.

---

## Workflow 3 — Customer Replies

### Purpose
Classify incoming customer emails with Gemini AI and store the results in FastAPI so the owner dashboard shows them.

### Trigger: Gmail — New Email Received

| Setting | Value |
|---|---|
| Event | Message Received |
| Label | INBOX (or a filtered label for customer replies) |
| Download Attachments | No |

### Input data shape (from Gmail node)

```json
{
  "id": "18abc123",
  "threadId": "18abc100",
  "payload": {
    "headers": [
      { "name": "From", "value": "customer@example.com" },
      { "name": "Subject", "value": "Re: Invoice INV-2024-001" },
      { "name": "Message-ID", "value": "<unique-message-id@mail.gmail.com>" }
    ],
    "body": {
      "data": "base64-encoded-email-body"
    }
  }
}
```

### Processing — Step by step

**Step 1: Check for Duplicate Message**

- Method: `GET`
- URL: `{{$env.API_BASE_URL}}/customer-replies/?`
- Header: `X-API-Key: {{$env.API_KEY}}`

Alternatively, attempt `POST /customer-replies/` directly — the backend rejects duplicates with `409` on `message_id`. Use the error branch to silently skip `409` responses.

**Step 2: Gemini AI — Classify Email Intent**

Send the email body to Gemini with a classification prompt. Example:

```
You are a business email classifier. Analyse the following customer email and return only valid JSON (no markdown fences):
{
  "category": "payment_claim|payment_promise|payment_delay|invoice_dispute|general_enquiry|other",
  "customer_intention": "one sentence summary of what the customer wants",
  "invoice_number": "extracted invoice number or null",
  "promised_date_text": "extracted promise date as plain text or null",
  "requires_owner_attention": true or false,
  "confidence": "high|medium|low"
}

Email:
{{email_body}}
```

**Step 3: Code Node — Build Payload**

This is the exact JavaScript Code node required to parse the Gmail output and the Gemini response into the shape expected by `POST /customer-replies/`.

```javascript
// ── Inputs ──────────────────────────────────────────────
// $('Gmail').first().json  → raw Gmail message object
// $('Gemini').first().json → Gemini text response (may be wrapped in markdown)

const gmailMsg = $('Gmail').first().json;
const geminiRaw = $('Gemini').first().json.text || $('Gemini').first().json.output || '';

// 1. Extract From and Subject from the headers array
const headers = gmailMsg.payload?.headers || [];
const getHeader = (name) => {
  const h = headers.find(h => h.name.toLowerCase() === name.toLowerCase());
  return h ? h.value : null;
};

const fromHeader  = getHeader('From');     // e.g. "John Doe <john@example.com>"
const subject     = getHeader('Subject');
const messageIdHeader = getHeader('Message-ID');

// Extract plain email address from "Name <email>" format
const emailMatch = fromHeader ? fromHeader.match(/<(.+?)>/) : null;
const customerEmail = emailMatch ? emailMatch[1] : fromHeader;

// 2. Use the Gmail message id as the unique message_id
const messageId = gmailMsg.id;

// 3. Decode the email body (Gmail encodes it as base64url)
let messageBody = '';
try {
  const rawBody = gmailMsg.payload?.body?.data || '';
  messageBody = Buffer.from(rawBody.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf-8');
} catch (e) {
  messageBody = '';
}

// 4. Strip markdown code fences from Gemini output and parse JSON
let classification = {};
try {
  const cleaned = geminiRaw.replace(/```json\n?|```/g, '').trim();
  classification = JSON.parse(cleaned);
} catch (e) {
  // Fallback if Gemini response is not valid JSON
  classification = {
    category: 'other',
    customer_intention: 'Could not classify — Gemini response was not valid JSON',
    invoice_number: null,
    promised_date_text: null,
    requires_owner_attention: true,
    confidence: 'low'
  };
}

// 5. Build the final payload matching CustomerReplyCreate schema
const payload = {
  message_id:              messageId,
  thread_id:               gmailMsg.threadId || null,
  sender_email:            customerEmail,
  subject:                 subject,
  invoice_number:          classification.invoice_number || null,
  category:                classification.category,
  customer_intention:      classification.customer_intention,
  promised_date_text:      classification.promised_date_text || null,
  requires_owner_attention: classification.requires_owner_attention === true,
  confidence:              classification.confidence
};

// 6. Return as n8n item array
return [{ json: payload }];
```

**Step 4: Store Reply**

- Method: `POST`
- URL: `{{$env.API_BASE_URL}}/customer-replies/`
- Header: `X-API-Key: {{$env.API_KEY}}`
- Body: _(pass the Code node output directly)_

Complete request body shape:

```json
{
  "message_id": "18abc123",
  "thread_id": "18abc100",
  "sender_email": "customer@example.com",
  "subject": "Re: Invoice INV-2024-001",
  "invoice_number": "INV-2024-001",
  "category": "payment_promise",
  "customer_intention": "Customer promises to pay by end of month",
  "promised_date_text": "end of month",
  "requires_owner_attention": false,
  "confidence": "high"
}
```

Valid values for `category`: `payment_claim`, `payment_promise`, `payment_delay`, `invoice_dispute`, `general_enquiry`, `other`  
Valid values for `confidence`: `high`, `medium`, `low`

### Duplicate Prevention

The `message_id` field maps to Gmail's message `id`, which is globally unique per message. The backend enforces a unique constraint on `message_id` and returns HTTP `409` if the same message is submitted twice. Configure the error branch after `POST /customer-replies/` to treat `409` as a silent skip (no error logging needed).

### Response Handling

A successful `201` response:

```json
{
  "id": 15,
  "message_id": "18abc123",
  "thread_id": "18abc100",
  "sender_email": "customer@example.com",
  "subject": "Re: Invoice INV-2024-001",
  "invoice_number": "INV-2024-001",
  "category": "payment_promise",
  "customer_intention": "Customer promises to pay by end of month",
  "promised_date_text": "end of month",
  "requires_owner_attention": false,
  "confidence": "high",
  "created_at": "2024-07-15T10:30:00"
}
```

---

## Workflow 4 — Ledger Owner Bot (Telegram)

### Purpose
Let the ledger owner query live business data from Telegram without opening the dashboard. Restricted to a single trusted chat ID.

### Trigger: Telegram — Message Received

| Setting | Value |
|---|---|
| Event | Message |
| Bot Token | Your Telegram bot token (stored as n8n credential) |

### Input data shape

```json
{
  "message": {
    "chat": { "id": 123456789 },
    "from": { "id": 123456789 },
    "text": "/summary"
  }
}
```

### Processing — Step by step

**Step 1: Verify Owner Chat ID**

Add a **Code** node or **IF** node immediately after the trigger:

```javascript
const chatId   = $json.message?.chat?.id;
const ownerId  = parseInt($env.TELEGRAM_OWNER_CHAT_ID, 10);

if (chatId !== ownerId) {
  // Not the owner — stop silently
  return [];
}

const text = ($json.message?.text || '').trim().toLowerCase();
return [{ json: { chat_id: chatId, command: text } }];
```

`TELEGRAM_OWNER_CHAT_ID` must be stored as an n8n environment variable. Never hardcode the owner's chat ID.

If the IF node output is empty (non-owner), route to a **No Operation** node. Do not reply to unknown senders.

**Step 2: Route Command to Endpoint**

Use a **Switch** node on `{{$json.command}}` with these cases:

| Command text | Endpoint | Method |
|---|---|---|
| `/summary` or `summary` | `/dashboard/summary` | `GET` |
| `/overdue` or `overdue` | `/reminders/overdue` | `GET` |
| `/customers` or `customers` | `/customers/` | `GET` |
| `/invoices` or `invoices` | `/invoices/` | `GET` |
| `/replies` or `replies` | `/customer-replies/` | `GET` |

Default (unrecognised command): reply with the help message below.

**Step 3: HTTP Request Node (one per route)**

Each route uses an HTTP Request node:

- Method: `GET`
- URL: `{{$env.API_BASE_URL}}/dashboard/summary` _(adjust per route)_
- Header: `X-API-Key: {{$env.API_KEY}}`

**Step 4: Format Response for Telegram**

Add a **Code** node after each HTTP Request node to convert the JSON response into plain text. Telegram displays plain text well; avoid sending raw JSON.

Example formatter for `/dashboard/summary`:

```javascript
const d = $json;
const lines = [
  '📊 *Ledger Summary*',
  `Invoices: ${d.total_invoices}`,
  `Total Value: ${d.total_invoice_value}`,
  `Collected: ${d.total_collected}`,
  `Outstanding: ${d.total_outstanding}`,
  `Overdue (count): ${d.overdue_count}`,
  `Overdue (amount): ${d.overdue_amount}`,
  `Pending Replies: ${d.pending_owner_replies}`,
  `Customers: ${d.total_customers}`
];
return [{ json: { text: lines.join('\n') } }];
```

Example formatter for `/reminders/overdue` (list of invoices):

```javascript
const invoices = $input.all().map(i => i.json);
if (invoices.length === 0) {
  return [{ json: { text: '✅ No overdue invoices.' } }];
}
const lines = ['⚠️ *Overdue Invoices*'];
invoices.forEach(inv => {
  lines.push(`• ${inv.invoice_no} | ${inv.customer_id} | Balance: ${inv.balance} | Due: ${inv.due_date}`);
});
return [{ json: { text: lines.join('\n') } }];
```

Help message for unrecognised commands:

```
Commands:
/summary  – financial overview
/overdue  – overdue invoices
/customers – customer list
/invoices – invoice list
/replies  – customer email replies
```

**Step 5: Send Telegram Reply**

Use the **Telegram** node in **Send Message** mode:

| Setting | Value |
|---|---|
| Chat ID | `{{$json.chat_id}}` |
| Text | `{{$json.text}}` |
| Parse Mode | Markdown |

### Error Handling

If any HTTP Request node returns a non-`2xx` response, route the error output to a Telegram **Send Message** node that replies:

```
⚠️ Could not fetch data. Please check the backend server.
```

Log the error to `/errors/` with `source: "n8n-telegram-bot"`.

---

## Workflow 5 — Payment Submission Form

### Purpose
Provide a customer-facing n8n form where a customer can submit a payment claim. The workflow looks up the invoice, validates the data, records the payment, and responds with a confirmation or error.

### Trigger: n8n Form Submission

Configure a **Form Trigger** node with these fields:

| Field Label | Field Name | Type | Required |
|---|---|---|---|
| Customer ID | `customer_id` | Text | Yes |
| Invoice Number | `invoice_no` | Text | Yes |
| Payment Reference | `reference` | Text | Yes |
| Amount Paid | `amount` | Number | Yes |
| Payment Date | `paid_on` | Date | Yes |

### Input data shape

```json
{
  "customer_id": "CUST-001",
  "invoice_no": "INV-2024-001",
  "reference": "PAY-TRF-20240715",
  "amount": 500.00,
  "paid_on": "2024-07-15"
}
```

### Processing — Step by step

**Step 1: Look Up Invoice**

Construct the invoice key from the submitted values and look it up:

- Method: `GET`
- URL: `{{$env.API_BASE_URL}}/invoices/by-key/{{$json.customer_id}}|{{$json.invoice_no}}`
- Header: `X-API-Key: {{$env.API_KEY}}`

If `404`, return the form error response:

```
Invoice not found. Please check your Customer ID and Invoice Number.
```

**Step 2: Validate Amount**

Add a **Code** node to validate the amount before submitting:

```javascript
const amount  = parseFloat($('Form').first().json.amount);
const balance = parseFloat($('InvoiceLookup').first().json.balance);

if (isNaN(amount) || amount <= 0) {
  return [{ json: { valid: false, error: 'Amount must be greater than zero.' } }];
}
if (amount > balance) {
  return [{ json: { valid: false, error: `Amount (${amount}) exceeds outstanding balance (${balance}).` } }];
}
return [{ json: { valid: true, invoice_id: $('InvoiceLookup').first().json.id } }];
```

Route `valid: false` to the form error response node.

**Step 3: Record Payment**

- Method: `POST`
- URL: `{{$env.API_BASE_URL}}/payments/`
- Header: `X-API-Key: {{$env.API_KEY}}`
- Body:

```json
{
  "reference": "{{$('Form').first().json.reference}}",
  "invoice_id": "{{$json.invoice_id}}",
  "amount": "{{$('Form').first().json.amount}}",
  "paid_on": "{{$('Form').first().json.paid_on}}"
}
```

Field types:
- `reference` — string, minimum 3 characters, globally unique across all payments
- `invoice_id` — integer (from the invoice lookup)
- `amount` — decimal string, greater than 0
- `paid_on` — date string `YYYY-MM-DD`

**Step 4: Return Form Response**

Success response shown to the form submitter:

```
✅ Payment received. Reference: {{$json.reference}}
Your payment is pending verification. You will be notified once confirmed.
```

Failure (duplicate reference — HTTP `409`):

```
⚠️ This payment reference has already been recorded. If this is a mistake, please contact us.
```

Failure (amount exceeds balance — HTTP `400`):

```
⚠️ The payment amount exceeds the outstanding invoice balance. Please re-check the amount.
```

### Duplicate Prevention

The backend enforces a unique constraint on `reference`. A second submission with the same reference returns HTTP `409`. The workflow's error branch on the `POST /payments/` node should catch `409` and show the duplicate message above without logging an error.

### Validation Summary

| Check | Where enforced |
|---|---|
| Invoice exists | `GET /invoices/by-key/...` → `404` check |
| Amount > 0 | Code node before `POST /payments/` |
| Amount ≤ balance | Code node before `POST /payments/` (also enforced by backend) |
| Unique reference | Backend unique constraint → `409` |

---

## Endpoint Reference

| Workflow | Method | Path | Schema |
|---|---|---|---|
| 1 | `GET` | `/customers/{customer_id}` | — |
| 1 | `POST` | `/customers/` | `CustomerCreate` |
| 1 | `GET` | `/invoices/by-key/{customer_id}\|{invoice_no}` | — |
| 1 | `POST` | `/invoices/` | `InvoiceCreate` |
| 2 | `GET` | `/invoices/by-key/{customer_id}\|{invoice_no}` | — |
| 2 | `POST` | `/payments/` | `PaymentCreate` |
| 2 | `POST` | `/payments/{id}/verify` | — |
| 3 | `POST` | `/customer-replies/` | `CustomerReplyCreate` |
| 4 | `GET` | `/dashboard/summary` | — |
| 4 | `GET` | `/reminders/overdue` | — |
| 4 | `GET` | `/customers/` | — |
| 4 | `GET` | `/invoices/` | — |
| 4 | `GET` | `/customer-replies/` | — |
| 5 | `GET` | `/invoices/by-key/{customer_id}\|{invoice_no}` | — |
| 5 | `POST` | `/payments/` | `PaymentCreate` |
| All | `POST` | `/errors/` | `ErrorLogCreate` |

---

## Environment Variables Required in n8n

| Variable | Description |
|---|---|
| `API_KEY` | Meena Ledger API key (`MEENA_LEDGER_API_KEY` from backend `.env`) |
| `API_BASE_URL` | Backend base URL, e.g. `http://localhost:8000` |
| `TELEGRAM_OWNER_CHAT_ID` | Numeric Telegram chat ID of the ledger owner |

Never store these values in workflow node configuration fields. Always reference them as `{{$env.VARIABLE_NAME}}`.
