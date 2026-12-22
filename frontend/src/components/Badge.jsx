/* Display text map — never change the stored value, only what's shown */
const displayText = {
  payment_promise:        'Payment promise',
  payment_claim:          'Payment claim',
  payment_delay:          'Payment delay',
  invoice_dispute:        'Invoice dispute',
  general_enquiry:        'General enquiry',
  other:                  'Other',
  Paid:                   'Paid',
  'Partially Paid':       'Partial',
  Unpaid:                 'Unpaid',
  Verified:               'Verified',
  'Pending verification': 'Pending',
  Reversed:               'Reversed',
  high:                   'High',
  medium:                 'Medium',
  low:                    'Low',
  Overdue:                'Overdue',
  Error:                  'Error',
}

/* Color mapping: returns [background, text] */
const colorFor = (value) => {
  switch (value) {
    case 'Paid':
    case 'Verified':
    case 'high':
      return ['rgba(52,199,89,0.12)', 'var(--color-green)']

    case 'Pending verification':
    case 'Partially Paid':
    case 'medium':
    case 'payment_promise':
    case 'payment_delay':
      return ['rgba(255,149,0,0.12)', 'var(--color-orange)']

    case 'Unpaid':
    case 'Reversed':
    case 'low':
    case 'general_enquiry':
    case 'other':
      return ['rgba(142,142,147,0.12)', 'var(--color-grey)']

    case 'Overdue':
    case 'Error':
    case 'invoice_dispute':
      return ['rgba(255,59,48,0.12)', 'var(--color-red)']

    case 'payment_claim':
      return ['rgba(0,102,204,0.10)', 'var(--color-accent)']

    default:
      return ['rgba(142,142,147,0.12)', 'var(--color-grey)']
  }
}

export default function Badge({ value }) {
  const label = displayText[value] ?? value
  const [bg, fg] = colorFor(value)

  return (
    <span style={{
      display: 'inline-block',
      padding: '2px 8px',
      borderRadius: '999px',
      fontSize: '11px',
      fontWeight: '500',
      background: bg,
      color: fg,
      whiteSpace: 'nowrap',
    }}>
      {label}
    </span>
  )
}
