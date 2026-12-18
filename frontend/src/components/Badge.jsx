const styles = {
  Paid:           'bg-green-100 text-green-700',
  'Partially Paid':'bg-blue-100 text-blue-700',
  Unpaid:         'bg-red-100 text-red-700',
  Verified:       'bg-green-100 text-green-700',
  Reversed:       'bg-gray-100 text-gray-500',
  'Pending verification': 'bg-yellow-100 text-yellow-700',
  payment_promise:'bg-blue-100 text-blue-700',
  payment_claim:  'bg-purple-100 text-purple-700',
  payment_delay:  'bg-orange-100 text-orange-700',
  invoice_dispute:'bg-red-100 text-red-700',
  general_enquiry:'bg-gray-100 text-gray-600',
  other:          'bg-gray-100 text-gray-500',
  high:           'bg-green-100 text-green-700',
  medium:         'bg-yellow-100 text-yellow-700',
  low:            'bg-gray-100 text-gray-500',
}

export default function Badge({ value }) {
  const cls = styles[value] ?? 'bg-gray-100 text-gray-600'
  return (
    <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${cls}`}>
      {value}
    </span>
  )
}
