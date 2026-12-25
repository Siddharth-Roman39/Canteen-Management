import StatusBadge from '../common/StatusBadge'

const REFUND_CONFIG = {
  not_required: { label: 'No Refund', variant: 'neutral' },
  not_requested: { label: 'No Refund', variant: 'neutral' },
  pending: { label: 'Refund Initiated', variant: 'warning' },
  processing: { label: 'Refund Processing', variant: 'warning' },
  processed: { label: 'Refund Completed', variant: 'success' },
  refunded: { label: 'Refund Completed', variant: 'success' },
  failed: { label: 'Refund Failed', variant: 'danger' }
}

function RefundStatusBadge({ status }) {
  if (!status || status === 'not_requested' || status === 'not_required') {
    return null
  }
  const config = REFUND_CONFIG[status] || {
    label: status,
    variant: 'neutral'
  }
  return <StatusBadge label={config.label} variant={config.variant} />
}

export default RefundStatusBadge
