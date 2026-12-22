import StatusBadge from '../common/StatusBadge'

const PAYMENT_CONFIG = {
  pending: { label: 'Payment Pending', variant: 'warning' },
  successful: { label: 'Paid', variant: 'success' },
  failed: { label: 'Payment Failed', variant: 'danger' }
}

function PaymentStatusBadge({ status }) {
  const config = PAYMENT_CONFIG[status] || {
    label: status || 'Unknown',
    variant: 'neutral'
  }
  return <StatusBadge label={config.label} variant={config.variant} />
}

export default PaymentStatusBadge
