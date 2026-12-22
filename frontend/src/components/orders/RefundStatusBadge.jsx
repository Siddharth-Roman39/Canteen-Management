import StatusBadge from '../common/StatusBadge'

const REFUND_CONFIG = {
  not_requested: { label: 'No Refund', variant: 'neutral' },
  pending: { label: 'Refund Pending', variant: 'warning' },
  refunded: { label: 'Refunded', variant: 'success' },
  failed: { label: 'Refund Failed', variant: 'danger' }
}

function RefundStatusBadge({ status }) {
  if (!status || status === 'not_requested') return null
  const config = REFUND_CONFIG[status] || {
    label: status,
    variant: 'neutral'
  }
  return <StatusBadge label={config.label} variant={config.variant} />
}

export default RefundStatusBadge
