import StatusBadge from '../common/StatusBadge'

const STATUS_CONFIG = {
  pending_payment: { label: 'Pending Payment', variant: 'neutral' },
  placed: { label: 'Placed', variant: 'warning' },
  preparing: { label: 'Preparing', variant: 'primary' },
  prepared: { label: 'Prepared', variant: 'success' },
  completed: { label: 'Completed', variant: 'success' },
  cancelled: { label: 'Cancelled', variant: 'danger' }
}

function OrderStatusBadge({ status }) {
  const config = STATUS_CONFIG[status] || {
    label: status || 'Unknown',
    variant: 'neutral'
  }
  return <StatusBadge label={config.label} variant={config.variant} />
}

export default OrderStatusBadge
