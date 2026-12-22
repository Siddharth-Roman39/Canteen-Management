import { useEffect, useState } from 'react'
import {
  ClipboardList,
  Clock,
  CheckCircle2,
  ChefHat,
  BellRing,
  XCircle,
  Eye
} from 'lucide-react'
import toast from 'react-hot-toast'
import PageHeader from '../../components/common/PageHeader'
import StatCard from '../../components/common/StatCard'
import SearchBar from '../../components/common/SearchBar'
import Select from '../../components/common/Select'
import Input from '../../components/common/Input'
import Button from '../../components/common/Button'
import SkeletonLoader from '../../components/common/SkeletonLoader'
import EmptyState from '../../components/common/EmptyState'
import ErrorState from '../../components/common/ErrorState'
import ConfirmationDialog from '../../components/common/ConfirmationDialog'
import TokenBadge from '../../components/orders/TokenBadge'
import OrderStatusBadge from '../../components/orders/OrderStatusBadge'
import PaymentStatusBadge from '../../components/orders/PaymentStatusBadge'
import OrderActionButtons from '../../components/orders/OrderActionButtons'
import CancellationDialog from '../../components/orders/CancellationDialog'
import OrderDetailsModal from '../../components/orders/OrderDetailsModal'
import { useSocket } from '../../context/SocketContext'
import {
  getOperationalOrders,
  getOrderStats,
  updateOrderStatus,
  cancelOrder
} from '../../services/orderService'
import {
  formatCurrency,
  formatDateTime,
  formatElapsedTime
} from '../../utils/formatters'

function StaffOrders() {
  const { socket, reconnectTick } = useSocket()

  const [orders, setOrders] = useState([])
  const [stats, setStats] = useState({
    today: {
      total: 0,
      placed: 0,
      preparing: 0,
      prepared: 0,
      completed: 0,
      cancelled: 0
    }
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  const [statusFilter, setStatusFilter] = useState('active')
  const [search, setSearch] = useState('')
  const [dateFilter, setDateFilter] = useState('')

  const [pendingIds, setPendingIds] = useState({})
  const [completeTarget, setCompleteTarget] = useState(null)
  const [cancelTarget, setCancelTarget] = useState(null)
  const [selectedOrder, setSelectedOrder] = useState(null)

  useEffect(() => {
    let active = true
    const timer = setTimeout(async () => {
      try {
        const [ordersRes, statsRes] = await Promise.all([
          getOperationalOrders({
            status: statusFilter,
            search: search.trim() || undefined,
            date: dateFilter || undefined,
            limit: 50
          }),
          getOrderStats()
        ])
        if (!active) return
        setOrders(ordersRes.data?.orders || [])
        if (statsRes.data) setStats(statsRes.data)
        setError('')
      } catch (err) {
        if (active) {
          setError(err.response?.data?.message || 'Unable to fetch order queue')
        }
      } finally {
        if (active) setLoading(false)
      }
    }, 200)

    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [statusFilter, search, dateFilter, reloadKey, reconnectTick])

  useEffect(() => {
    if (!socket) return

    const handleNewOrder = (newOrder) => {
      toast.success(`New order #${String(newOrder.tokenNumber).padStart(3, '0')} received!`)
      setReloadKey((k) => k + 1)
    }

    const handleOrderChange = () => {
      setReloadKey((k) => k + 1)
    }

    socket.on('order:created', handleNewOrder)
    socket.on('order:updated', handleOrderChange)
    socket.on('order:cancelled', handleOrderChange)

    return () => {
      socket.off('order:created', handleNewOrder)
      socket.off('order:updated', handleOrderChange)
      socket.off('order:cancelled', handleOrderChange)
    }
  }, [socket])

  const executeTransition = async (order, nextStatus) => {
    if (nextStatus === 'completed') {
      setCompleteTarget(order)
      return
    }
    await performStatusUpdate(order._id, nextStatus)
  }

  const performStatusUpdate = async (orderId, nextStatus) => {
    if (pendingIds[orderId]) return
    setPendingIds((prev) => ({ ...prev, [orderId]: true }))

    try {
      await updateOrderStatus(orderId, nextStatus)
      toast.success(`Order marked as ${nextStatus}`)
      setReloadKey((k) => k + 1)
    } catch (err) {
      toast.error(
        err.response?.data?.message || 'Unable to update order status'
      )
      setReloadKey((k) => k + 1)
    } finally {
      setPendingIds((prev) => {
        const copy = { ...prev }
        delete copy[orderId]
        return copy
      })
    }
  }

  const handleConfirmComplete = async () => {
    if (!completeTarget) return
    const targetId = completeTarget._id
    setCompleteTarget(null)
    await performStatusUpdate(targetId, 'completed')
  }

  const handleCancelConfirm = async (orderId, reason) => {
    try {
      const res = await cancelOrder(orderId, reason)
      toast.success(res.message || 'Order cancelled')
      setReloadKey((k) => k + 1)
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to cancel order')
      throw err
    }
  }

  const today = stats.today || {}

  return (
    <div className="space-y-6">
      <PageHeader
        title="Kitchen Order Queue"
        description="Process incoming paid orders in real time from Placed to Completed."
      />

      {/* Queue Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
        <StatCard
          title="Today Total"
          value={today.total ?? 0}
          icon={ClipboardList}
        />
        <StatCard
          title="Placed"
          value={today.placed ?? 0}
          icon={Clock}
          tone="warning"
        />
        <StatCard
          title="Preparing"
          value={today.preparing ?? 0}
          icon={ChefHat}
        />
        <StatCard
          title="Prepared"
          value={today.prepared ?? 0}
          icon={BellRing}
          tone="success"
        />
        <StatCard
          title="Completed"
          value={today.completed ?? 0}
          icon={CheckCircle2}
          tone="success"
        />
        <StatCard
          title="Cancelled"
          value={today.cancelled ?? 0}
          icon={XCircle}
          tone="neutral"
        />
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-[#E5E7EB] p-4 grid grid-cols-1 md:grid-cols-4 gap-3">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search token, order #, or student..."
          className="md:col-span-2"
        />
        <Select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          options={[
            { value: 'active', label: 'All Active Orders' },
            { value: 'placed', label: 'Placed' },
            { value: 'preparing', label: 'Preparing' },
            { value: 'prepared', label: 'Prepared' },
            { value: 'completed', label: 'Completed' },
            { value: 'cancelled', label: 'Cancelled' }
          ]}
        />
        <Input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          aria-label="Filter by date"
        />
      </div>

      {/* Orders Grid */}
      {loading ? (
        <SkeletonLoader variant="cards" count={4} />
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
          title="No orders in this view"
          description="Incoming paid orders will appear here automatically."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {orders.map((order) => {
            const payment =
              typeof order.paymentId === 'object' ? order.paymentId : null
            return (
              <div
                key={order._id}
                className="bg-white rounded-xl border border-[#E5E7EB] p-5 space-y-4 shadow-2xs flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <TokenBadge
                          tokenNumber={order.tokenNumber}
                          size="lg"
                        />
                        <OrderStatusBadge status={order.status} />
                        {payment && (
                          <PaymentStatusBadge status={payment.status} />
                        )}
                      </div>
                      <p className="text-xs text-[#64748B]">
                        {order.orderNumber} •{' '}
                        <strong className="text-[#1F2937]">
                          {order.studentId?.name || 'Student'}
                        </strong>{' '}
                        • {formatDateTime(order.placedAt || order.createdAt)} (
                        {formatElapsedTime(order.placedAt || order.createdAt)})
                      </p>
                    </div>
                    <span className="text-lg font-bold text-[#1F2937]">
                      {formatCurrency(order.totalAmount)}
                    </span>
                  </div>

                  {/* Items */}
                  <div className="bg-[#F8FAFC] rounded-lg border border-[#E5E7EB] p-3 space-y-1.5">
                    {order.items.map((item, idx) => (
                      <div
                        key={idx}
                        className="flex justify-between text-sm text-[#1F2937]"
                      >
                        <span>
                          <strong className="text-[#D32F2F]">
                            {item.quantity}×
                          </strong>{' '}
                          {item.name}
                        </span>
                        <span className="text-[#64748B]">
                          {formatCurrency(item.itemTotal)}
                        </span>
                      </div>
                    ))}
                  </div>

                  {order.instructions && (
                    <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-950">
                      <strong className="uppercase text-amber-800">
                        Special Instructions:
                      </strong>{' '}
                      {order.instructions}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#F1F5F9]">
                  <OrderActionButtons
                    order={order}
                    pending={Boolean(pendingIds[order._id])}
                    onTransition={executeTransition}
                    onCancel={setCancelTarget}
                  />
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setSelectedOrder(order)}
                  >
                    <Eye className="w-4 h-4" />
                    Details
                  </Button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      <ConfirmationDialog
        isOpen={Boolean(completeTarget)}
        onClose={() => setCompleteTarget(null)}
        onConfirm={handleConfirmComplete}
        title="Confirm Order Pickup"
        message={
          completeTarget
            ? `Confirm that ${
                completeTarget.studentId?.name || 'the student'
              } has physically collected Order ${
                completeTarget.orderNumber
              } (Token #${String(completeTarget.tokenNumber).padStart(
                3,
                '0'
              )})?`
            : ''
        }
        confirmText="Mark as Completed"
        variant="warning"
      />

      <CancellationDialog
        isOpen={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        order={cancelTarget}
        onConfirm={handleCancelConfirm}
      />

      <OrderDetailsModal
        isOpen={Boolean(selectedOrder)}
        onClose={() => setSelectedOrder(null)}
        order={selectedOrder}
      />
    </div>
  )
}

export default StaffOrders
