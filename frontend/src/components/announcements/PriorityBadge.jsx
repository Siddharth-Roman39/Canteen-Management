import StatusBadge from '../common/StatusBadge'

const PRIORITY_MAP = {
  high: { label: 'High Priority', variant: 'danger' },
  medium: { label: 'Medium Priority', variant: 'warning' },
  low: { label: 'Low Priority', variant: 'success' }
}

function PriorityBadge({ priority }) {
  const cfg = PRIORITY_MAP[priority] || PRIORITY_MAP.medium
  return <StatusBadge label={cfg.label} variant={cfg.variant} />
}

export default PriorityBadge
