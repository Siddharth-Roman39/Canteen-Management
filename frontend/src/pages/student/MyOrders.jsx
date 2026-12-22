import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ClipboardList,
  Download,
  Eye,
  BellRing
} from 'lucide-react'
import toast from 'react-hot-toast'
import PageHeader from '../../components/common/PageHeader'
import Button from '../../components/common/Button'
import SkeletonLoader from '../../components/common/SkeletonLoader'
import EmptyState from '../../components/common/EmptyState'
import ErrorState from '../../components/common/ErrorState'
import TokenBadge from '../../components/orders/TokenBadge'
import OrderStatusBadge from '../../components/orders/OrderStatusBadge'
import PaymentStatusBadge from '../../components/orders/PaymentStatusBadge'
import RefundStatusBadge from '../../components/orders/RefundStatusBadge'
import OrderProgressTracker from '../../components/orders/OrderProgressTracker'
import OrderDetailsModal from '../../components/orders/OrderDetailsModal'
import { useSocket } from '../../context/SocketContext'
import { getMyOrders } from '../../services/orderService'
import { downloadOrderBill } from '../../services/invoiceService'
import { formatCurrency, formatDateTime } from '../../utils/formatters'

const ACTIVE_STATUSES = ['placed', 'preparing', 'prepared']

function MyOrders() {
  const navigate = useNavigate()
  const { socket, reconnectTick } = useSocket()

  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [selectedOrder, setSelectedOrder] = useState(null)
  const [downloadingId, setDownloadingId] = useState('')

  useEffect(() => {
    let active = true
    const load = async () => {
      try {
        const res = await getMyOrders()
        if (active) {
          setOrders(res.data || [])
          setError('')
        }
      } catch (err) {
        if (active) {
          setError(err.response?.data?.message || 'Unable to fetch orders')
        }
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [reloadKey, reconnectTick])

  useEffect(() => {
    if (!socket) return

    const upsertOrder = (updated) => {
      setOrders((prev) => {
        const exists = prev.some((o) => o._id === updated._id)
        if (!exists) return [updated, ...prev]
        return prev.map((o) => (o._id === updated._id ? updated : o))
      })
      setSelectedOrder((prev) =>
        prev && prev._id === updated._id ? updated : prev
      )
    }

    const handleOrderUpdated = (updated) => {
      upsertOrder(updated)
      if (updated.status === 'preparing') {
        toast('Your order is being prepared', { icon: '👨‍🍳' })
      } else if (updated.status === 'prepared') {
        toast.success('Your order is ready for pickup!')
      } else if (updated.status === 'completed') {
        toast.success('Order completed!')
      }
    }

    const handleOrderCancelled = (updated) => {
      upsertOrder(updated)
      toast.error('An order was cancelled')
    }

    const handleRefundUpdated = () => {
      setReloadKey((k) => k + 1)
    }

    socket.on('order:created', upsertOrder)
    socket.on('order:updated', handleOrderUpdated)
    socket.on('order:cancelled', handleOrderCancelled)
    socket.on('refund:updated', handleRefundUpdated)

    return () => {
      socket.off('order:created', upsertOrder)
      socket.off('order:updated', handleOrderUpdated)
      socket.off('order:cancelled', handleOrderCancelled)
      socket.off('refund:updated', handleRefundUpdated)
    }
  }, [socket])

  const handleDownloadBill = async (order) => {
    setDownloadingId(order._id)
    try {
      await downloadOrderBill(order._id, order.orderNumber)
      toast.success('Bill downloaded successfully')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to download bill')
    } finally {
      setDownloadingId('')
    }
  }

  const activeOrders = orders.filter((o) => ACTIVE_STATUSES.includes(o.status))
  const historyOrders = orders.filter((o) => !ACTIVE_STATUSES.includes(o.status))

  return (
    <div className="space-y-8">
      <PageHeader
        title="My Orders"
        description="Track live kitchen progress and view your past canteen orders."
        actions={
          <Button onClick={() => navigate('/student/menu')}>
            Order More Food
          </Button>
        }
      />

      {loading ? (
        <SkeletonLoader variant="table" count={5} />
      ) : error ? (
        <ErrorState
          message={error}
          onRetry={() => {
            setLoading(true)
            setReloadKey((k) => k + 1)
          }}
        />
      ) : orders.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No orders yet"
          description="You haven't placed any canteen orders yet."
          action={
            <Button onClick={() => navigate('/student/menu')}>
              Browse Menu
            </Button>
          }
        />
      ) : (
        <>
          {/* Active Orders */}
          <section className="space-y-4">
            <h2 className="text-base font-semibold text-[#1F2937]">
              Active Orders ({activeOrders.length})
            </h2>

            {activeOrders.length === 0 ? (
              <div className="bg-white rounded-xl border border-[#E5E7EB] p-6 text-sm text-[#64748B]">
                You have no active orders right now.
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {activeOrders.map((order) => {
                  const payment =
                    typeof order.paymentId === 'object' ? order.paymentId : null
                  return (
                    <div
                      key={order._id}
                      className="bg-white rounded-xl border border-[#E5E7EB] p-5 space-y-4 shadow-2xs"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="text-xs text-[#64748B]">
                            {order.orderNumber} •{' '}
                            {formatDateTime(order.placedAt || order.createdAt)}
                          </p>
                          <div className="flex flex-wrap items-center gap-2 mt-1.5">
                            <TokenBadge tokenNumber={order.tokenNumber} />
                            <OrderStatusBadge status={order.status} />
                            {payment && (
                              <PaymentStatusBadge status={payment.status} />
                            )}
                          </div>
                        </div>
                        <span className="text-lg font-bold text-[#1F2937]">
                          {formatCurrency(order.totalAmount)}
                        </span>
                      </div>

                      {order.status === 'prepared' && (
                        <div className="p-3 rounded-lg bg-green-50 border border-green-200 flex items-start gap-2.5 text-xs text-green-900 font-medium">
                          <BellRing className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5" />
                          <span>
                            Your order is ready for pickup. Please collect it
                            from the canteen counter using your token number.
                          </span>
                        </div>
                      )}

                      <OrderProgressTracker status={order.status} />

                      <div className="text-sm text-[#475569] space-y-1 border-t border-[#F1F5F9] pt-3">
                        {order.items.map((item, idx) => (
                          <div
                            key={idx}
                            className="flex justify-between text-xs"
                          >
                            <span>
                              {item.name} × {item.quantity}
                            </span>
                            <span className="font-medium text-[#1F2937]">
                              {formatCurrency(item.itemTotal)}
                            </span>
                          </div>
                        ))}
                      </div>

                      {order.instructions && (
                        <p className="text-xs text-amber-800 bg-amber-50 px-3 py-2 rounded-lg border border-amber-200">
                          <strong>Instructions:</strong> {order.instructions}
                        </p>
                      )}

                      <div className="flex justify-end">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => setSelectedOrder(order)}
                        >
                          <Eye className="w-3.5 h-3.5" />
                          View Details
                        </Button>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </section>

          {/* Order History */}
          <section className="space-y-4">
            <h2 className="text-base font-semibold text-[#1F2937]">
              Order History ({historyOrders.length})
            </h2>

            {historyOrders.length === 0 ? (
              <div className="bg-white rounded-xl border border-[#E5E7EB] p-6 text-sm text-[#64748B]">
                No completed or cancelled orders yet.
              </div>
            ) : (
              <div className="bg-white rounded-xl border border-[#E5E7EB] divide-y divide-[#E5E7EB] overflow-hidden">
                {historyOrders.map((order) => {
                  const payment =
                    typeof order.paymentId === 'object' ? order.paymentId : null
                  return (
                    <div
                      key={order._id}
                      className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-sm text-[#1F2937]">
                            {order.orderNumber}
                          </span>
                          {order.tokenNumber && (
                            <TokenBadge tokenNumber={order.tokenNumber} />
                          )}
                          <OrderStatusBadge status={order.status} />
                          {payment && (
                            <RefundStatusBadge status={payment.refundStatus} />
                          )}
                        </div>
                        <p className="text-xs text-[#64748B]">
                          {order.items.length} item(s) •{' '}
                          {formatCurrency(order.totalAmount)} •{' '}
                          {order.status === 'completed'
                            ? `Completed ${formatDateTime(order.completedAt)}`
                            : `Cancelled ${formatDateTime(order.cancelledAt)}`}
                        </p>
                        {order.status === 'cancelled' &&
                          order.cancellationReason && (
                            <p className="text-xs text-[#DC2626]">
                              Reason: {order.cancellationReason}
                            </p>
                          )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => setSelectedOrder(order)}
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Details
                        </Button>
                        {order.status === 'completed' && (
                          <Button
                            size="sm"
                            loading={downloadingId === order._id}
                            onClick={() => handleDownloadBill(order)}
                          >
                            <Download className="w-3.5 h-3.5" />
                            Download Bill
                          </Button>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </section>
        </>
      )}

      <OrderDetailsModal
        isOpen={Boolean(selectedOrder)}
        onClose={() => setSelectedOrder(null)}
        order={selectedOrder}
        onDownloadBill={handleDownloadBill}
        downloadingBill={downloadingId === selectedOrder?._id}
      />
    </div>
  )
}

export default MyOrders
