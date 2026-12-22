import Button from '../common/Button'

function OrderActionButtons({
  order,
  pending = false,
  onTransition,
  onCancel
}) {
  if (!order) return null

  const { status } = order

  return (
    <div className="flex flex-wrap items-center gap-2">
      {status === 'placed' && (
        <Button
          size="sm"
          loading={pending}
          onClick={() => onTransition(order, 'preparing')}
        >
          Start Preparing
        </Button>
      )}

      {status === 'preparing' && (
        <Button
          size="sm"
          loading={pending}
          onClick={() => onTransition(order, 'prepared')}
        >
          Mark as Prepared
        </Button>
      )}

      {status === 'prepared' && (
        <Button
          size="sm"
          loading={pending}
          onClick={() => onTransition(order, 'completed')}
        >
          Mark as Completed
        </Button>
      )}

      {['placed', 'preparing', 'prepared'].includes(status) && (
        <Button
          size="sm"
          variant="secondary"
          disabled={pending}
          className="text-[#DC2626] border-red-200 hover:bg-red-50"
          onClick={() => onCancel(order)}
        >
          Cancel Order
        </Button>
      )}
    </div>
  )
}

export default OrderActionButtons
