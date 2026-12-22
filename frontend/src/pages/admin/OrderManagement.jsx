import { useEffect, useState } from 'react'
import {
  ClipboardList,
  Clock,
  CheckCircle2,
  XCircle,
  IndianRupee,
  Eye,
  Download
} from 'lucide-react'
import toast from 'react-hot-toast'
import PageHeader from '../../components/common/PageHeader'
import StatCard from '../../components/common/StatCard'
import SearchBar from '../../components/common/SearchBar'
import Select from '../../components/common/Select'
import Input from '../../components/common/Input'
import Button from '../../components/common/Button'
import DataTable from '../../components/common/DataTable'
import Pagination from '../../components/common/Pagination'
import SkeletonLoader from '../../components/common/SkeletonLoader'
import EmptyState from '../../components/common/EmptyState'
import ErrorState from '../../components/common/ErrorState'
import ConfirmationDialog from '../../components/common/ConfirmationDialog'
import TokenBadge from '../../components/orders/TokenBadge'
import OrderStatusBadge from '../../components/orders/OrderStatusBadge'
import PaymentStatusBadge from '../../components/orders/PaymentStatusBadge'
import RefundStatusBadge from '../../components/orders/RefundStatusBadge'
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
import { downloadOrderBill } from '../../services/invoiceService'
import { formatCurrency, formatDateTime } from '../../utils/formatters'

function OrderManagement() {
  const { socket, reconnectTick } = useSocket()

  const [orders, setOrders] = useState([])
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 15,
    totalPages: 1
  })
  const [stats, setStats] = useState({
    today: { netConfirmedAmount: 0 },
    overall: { total: 0, active: 0, completed: 0, cancelled: 0 }
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [paymentStatus, setPaymentStatus] = useState('all')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [page, setPage] = useState(1)

  const [pendingIds, setPendingIds] = useState({})
  const [completeTarget, setCompleteTarget] = useState(null)
  const [cancelTarget, setCancelTarget] = useState(null)
  const [selectedOrder, setSelectedOrder] = useState(null)
  const [downloadingId, setDownloadingId] = useState('')

  useEffect(() => {
    let active = true
    const timer = setTimeout(async () => {
      try {
        const [ordersRes, statsRes] = await Promise.all([
          getOperationalOrders({
            status: statusFilter,
            paymentStatus,
            search: search.trim() || undefined,
            startDate: startDate || undefined,
            endDate: endDate || undefined,
            page,
            limit: 15
          }),
          getOrderStats()
        ])
        if (!active) return
        setOrders(ordersRes.data?.orders || [])
        setPagination(
          ordersRes.data?.pagination || {
            total: 0,
            page: 1,
            limit: 15,
            totalPages: 1
          }
        )
        if (statsRes.data) setStats(statsRes.data)
        setError('')
      } catch (err) {
        if (active) {
          setError(err.response?.data?.message || 'Unable to fetch orders')
        }
      } finally {
        if (active) setLoading(false)
      }
    }, 200)

    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [
    statusFilter,
    paymentStatus,
    search,
    startDate,
    endDate,
    page,
    reloadKey,
    reconnectTick
  ])

  useEffect(() => {
    if (!socket) return
    const refresh = () => setReloadKey((k) => k + 1)

    socket.on('order:created', refresh)
    socket.on('order:updated', refresh)
    socket.on('order:cancelled', refresh)
    socket.on('payment:updated', refresh)
    socket.on('refund:updated', refresh)

    return () => {
      socket.off('order:created', refresh)
      socket.off('order:updated', refresh)
      socket.off('order:cancelled', refresh)
      socket.off('payment:updated', refresh)
      socket.off('refund:updated', refresh)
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

  const columns = [
    {
      key: 'orderNumber',
      header: 'Order & Token',
      render: (row) => (
        <div className="space-y-1">
          <p className="font-semibold text-[#1F2937]">{row.orderNumber}</p>
          {row.tokenNumber && <TokenBadge tokenNumber={row.tokenNumber} />}
        </div>
      )
    },
    {
      key: 'student',
      header: 'Student',
      render: (row) => (
        <div>
          <p className="font-medium text-[#1F2937]">
            {row.studentId?.name || 'Student'}
          </p>
          <p className="text-xs text-[#64748B]">
            {row.items?.reduce((s, i) => s + i.quantity, 0) || 0} item(s)
          </p>
        </div>
      )
    },
    {
      key: 'amount',
      header: 'Amount',
      render: (row) => (
        <span className="font-semibold text-[#1F2937]">
          {formatCurrency(row.totalAmount)}
        </span>
      )
    },
    {
      key: 'payment',
      header: 'Payment',
      render: (row) => {
        const payment = typeof row.paymentId === 'object' ? row.paymentId : null
        return (
          <div className="flex flex-col items-start gap-1">
            {payment ? (
              <PaymentStatusBadge status={payment.status} />
            ) : (
              <span className="text-xs text-[#64748B]">—</span>
            )}
            {payment && <RefundStatusBadge status={payment.refundStatus} />}
          </div>
        )
      }
    },
    {
      key: 'status',
      header: 'Order Status',
      render: (row) => <OrderStatusBadge status={row.status} />
    },
    {
      key: 'date',
      header: 'Placed At',
      render: (row) => (
        <span className="text-xs text-[#64748B] whitespace-nowrap">
          {formatDateTime(row.placedAt || row.createdAt)}
        </span>
      )
    },
    {
      key: 'actions',
      header: 'Actions',
      headerClassName: 'text-right',
      cellClassName: 'text-right',
      render: (row) => (
        <div className="flex flex-wrap items-center justify-end gap-1.5">
          <OrderActionButtons
            order={row}
            pending={Boolean(pendingIds[row._id])}
            onTransition={executeTransition}
            onCancel={setCancelTarget}
          />
          {row.status === 'completed' && (
            <Button
              size="sm"
              variant="secondary"
              loading={downloadingId === row._id}
              onClick={() => handleDownloadBill(row)}
            >
              <Download className="w-3.5 h-3.5" />
              Bill
            </Button>
          )}
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setSelectedOrder(row)}
          >
            <Eye className="w-3.5 h-3.5" />
          </Button>
        </div>
      )
    }
  ]

  const overall = stats.overall || {}
  const today = stats.today || {}

  return (
    <div className="space-y-6">
      <PageHeader
        title="Order Management"
        description="Monitor all canteen orders, status transitions, mock payments, and bills."
      />

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard
          title="Total Orders"
          value={overall.total ?? 0}
          icon={ClipboardList}
        />
        <StatCard
          title="Active Orders"
          value={overall.active ?? 0}
          icon={Clock}
          tone="warning"
        />
        <StatCard
          title="Completed Orders"
          value={overall.completed ?? 0}
          icon={CheckCircle2}
          tone="success"
        />
        <StatCard
          title="Cancelled Orders"
          value={overall.cancelled ?? 0}
          icon={XCircle}
          tone="neutral"
        />
        <StatCard
          title="Today's Mock Payments"
          value={formatCurrency(today.netConfirmedAmount ?? 0)}
          subtitle={`Gross ${formatCurrency(today.grossConfirmedAmount ?? 0)}`}
          icon={IndianRupee}
          tone="success"
        />
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-[#E5E7EB] p-4 grid grid-cols-1 md:grid-cols-5 gap-3">
        <SearchBar
          value={search}
          onChange={(val) => {
            setSearch(val)
            setPage(1)
          }}
          placeholder="Token, order #, student..."
        />
        <Select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value)
            setPage(1)
          }}
          options={[
            { value: 'all', label: 'All Order Statuses' },
            { value: 'active', label: 'Active Only' },
            { value: 'placed', label: 'Placed' },
            { value: 'preparing', label: 'Preparing' },
            { value: 'prepared', label: 'Prepared' },
            { value: 'completed', label: 'Completed' },
            { value: 'cancelled', label: 'Cancelled' }
          ]}
        />
        <Select
          value={paymentStatus}
          onChange={(e) => {
            setPaymentStatus(e.target.value)
            setPage(1)
          }}
          options={[
            { value: 'all', label: 'All Payment Statuses' },
            { value: 'successful', label: 'Paid' },
            { value: 'failed', label: 'Failed' },
            { value: 'pending', label: 'Pending' }
          ]}
        />
        <Input
          type="date"
          value={startDate}
          onChange={(e) => {
            setStartDate(e.target.value)
            setPage(1)
          }}
          aria-label="Start date"
        />
        <Input
          type="date"
          value={endDate}
          onChange={(e) => {
            setEndDate(e.target.value)
            setPage(1)
          }}
          aria-label="End date"
        />
      </div>

      {/* Table */}
      {loading ? (
        <SkeletonLoader variant="table" count={6} />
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
          title="No orders found"
          description="Try adjusting your filters or wait for new orders."
        />
      ) : (
        <>
          <DataTable columns={columns} data={orders} />
          <Pagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            total={pagination.total}
            onPageChange={setPage}
          />
        </>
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
              } has collected Order ${completeTarget.orderNumber}?`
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
        onDownloadBill={handleDownloadBill}
        downloadingBill={downloadingId === selectedOrder?._id}
      />
    </div>
  )
}

export default OrderManagement
