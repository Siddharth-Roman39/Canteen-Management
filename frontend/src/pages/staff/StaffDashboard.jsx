import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  UtensilsCrossed,
  CheckCircle2,
  XCircle,
  ClipboardList,
  ToggleLeft,
  MessageSquare,
  Megaphone,
  Clock,
  ChefHat,
  BellRing,
  ArrowRight
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useSocket } from '../../context/SocketContext'
import { getStaffDashboard } from '../../services/dashboardService'
import StatCard from '../../components/common/StatCard'
import Button from '../../components/common/Button'
import SkeletonLoader from '../../components/common/SkeletonLoader'
import ErrorState from '../../components/common/ErrorState'
import TokenBadge from '../../components/orders/TokenBadge'
import OrderStatusBadge from '../../components/orders/OrderStatusBadge'
import PriorityBadge from '../../components/announcements/PriorityBadge'
import { formatCurrency, formatDate, formatElapsedTime } from '../../utils/formatters'

const QUICK_ACTIONS = [
  {
    title: 'Orders Queue',
    description: 'Manage incoming student orders in real time.',
    to: '/staff/orders',
    icon: ClipboardList
  },
  {
    title: 'Menu Availability',
    description: 'Toggle dishes available or sold out in real time.',
    to: '/staff/menu-availability',
    icon: ToggleLeft
  },
  {
    title: 'Feedback',
    description: 'Review unread student feedback.',
    to: '/staff/feedback',
    icon: MessageSquare
  },
  {
    title: 'Announcements',
    description: 'Create and view canteen announcements.',
    to: '/staff/announcements',
    icon: Megaphone
  }
]

function StaffDashboard() {
  const { user } = useAuth()
  const { socket, reconnectTick } = useSocket()
  const navigate = useNavigate()

  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  const todayFormatted = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  })

  useEffect(() => {
    let active = true
    const load = async () => {
      try {
        const response = await getStaffDashboard()
        if (active) {
          setData(response.data)
          setError('')
        }
      } catch (err) {
        if (active) {
          setError(
            err.response?.data?.message || 'Unable to load staff dashboard'
          )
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
    const refresh = () => setReloadKey((k) => k + 1)

    socket.on('order:created', refresh)
    socket.on('order:updated', refresh)
    socket.on('order:cancelled', refresh)
    socket.on('menu:availability-updated', refresh)
    socket.on('feedback:created', refresh)
    socket.on('feedback:read', refresh)
    socket.on('announcement:created', refresh)
    socket.on('announcement:published', refresh)
    socket.on('announcement:updated', refresh)
    socket.on('announcement:unpublished', refresh)
    socket.on('announcement:deleted', refresh)

    return () => {
      socket.off('order:created', refresh)
      socket.off('order:updated', refresh)
      socket.off('order:cancelled', refresh)
      socket.off('menu:availability-updated', refresh)
      socket.off('feedback:created', refresh)
      socket.off('feedback:read', refresh)
      socket.off('announcement:created', refresh)
      socket.off('announcement:published', refresh)
      socket.off('announcement:updated', refresh)
      socket.off('announcement:unpublished', refresh)
      socket.off('announcement:deleted', refresh)
    }
  }, [socket])

  const fetchDashboard = () => {
    setLoading(true)
    setError('')
    setReloadKey((k) => k + 1)
  }

  const todayOrders = data?.orderStats?.today || {}

  return (
    <div className="space-y-8">
      {/* Header */}
      <section className="bg-white rounded-xl border border-[#E5E7EB] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xs">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#1F2937]">
            Welcome, {user?.name}
          </h1>
          <p className="text-sm text-[#64748B] mt-1">
            Staff Operations Dashboard — {todayFormatted}
          </p>
        </div>
        <Button onClick={() => navigate('/staff/orders')}>
          <ClipboardList className="w-4 h-4" />
          Open Order Queue
        </Button>
      </section>

      {loading ? (
        <SkeletonLoader variant="stats" count={6} />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchDashboard} />
      ) : (
        <>
          {/* Real Today's Order Statistics */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#1F2937]">
                Today&apos;s Order Operations
              </h2>
              <button
                type="button"
                onClick={() => navigate('/staff/orders')}
                className="text-sm font-medium text-[#D32F2F] hover:underline inline-flex items-center gap-1"
              >
                Manage Queue <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
              <StatCard
                title="Orders Today"
                value={todayOrders.total ?? 0}
                icon={ClipboardList}
              />
              <StatCard
                title="Placed"
                value={todayOrders.placed ?? 0}
                icon={Clock}
                tone="warning"
              />
              <StatCard
                title="Preparing"
                value={todayOrders.preparing ?? 0}
                icon={ChefHat}
              />
              <StatCard
                title="Prepared"
                value={todayOrders.prepared ?? 0}
                icon={BellRing}
                tone="success"
              />
              <StatCard
                title="Completed Today"
                value={todayOrders.completed ?? 0}
                icon={CheckCircle2}
                tone="success"
              />
              <StatCard
                title="Cancelled Today"
                value={todayOrders.cancelled ?? 0}
                icon={XCircle}
                tone="neutral"
              />
            </div>
          </section>

          {/* Menu Statistics */}
          <section className="space-y-3">
            <h2 className="text-base font-semibold text-[#1F2937]">
              Menu Status Overview
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <StatCard
                title="Total Active Items"
                value={data?.menuStats?.totalActive ?? 0}
                icon={UtensilsCrossed}
              />
              <StatCard
                title="Available Items"
                value={data?.menuStats?.availableCount ?? 0}
                icon={CheckCircle2}
                tone="success"
              />
              <StatCard
                title="Unavailable Items"
                value={data?.menuStats?.unavailableCount ?? 0}
                icon={XCircle}
                tone="warning"
              />
            </div>
          </section>

          {/* Recent Incoming Orders & Ready for Pickup */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-xl border border-[#E5E7EB] overflow-hidden">
              <div className="px-5 py-4 border-b border-[#E5E7EB] flex items-center justify-between">
                <h3 className="text-base font-semibold text-[#1F2937]">
                  Active Queue Preview
                </h3>
                <button
                  type="button"
                  onClick={() => navigate('/staff/orders')}
                  className="text-xs font-medium text-[#D32F2F] hover:underline"
                >
                  Open Queue
                </button>
              </div>
              <div className="divide-y divide-[#E5E7EB]">
                {(data?.recentOrders || []).length === 0 ? (
                  <p className="p-5 text-sm text-[#64748B]">
                    No active orders in the queue right now.
                  </p>
                ) : (
                  data.recentOrders.map((order) => (
                    <div
                      key={order._id}
                      className="px-5 py-3.5 flex items-center justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <TokenBadge tokenNumber={order.tokenNumber} />
                          <OrderStatusBadge status={order.status} />
                        </div>
                        <p className="text-xs text-[#64748B] mt-1">
                          {order.studentId?.name || 'Student'} •{' '}
                          {formatElapsedTime(order.placedAt || order.createdAt)}
                        </p>
                      </div>
                      <span className="font-semibold text-sm text-[#1F2937]">
                        {formatCurrency(order.totalAmount)}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="bg-white rounded-xl border border-[#E5E7EB] overflow-hidden">
              <div className="px-5 py-4 border-b border-[#E5E7EB]">
                <h3 className="text-base font-semibold text-[#1F2937]">
                  Ready for Pickup
                </h3>
              </div>
              <div className="divide-y divide-[#E5E7EB]">
                {(data?.readyForPickup || []).length === 0 ? (
                  <p className="p-5 text-sm text-[#64748B]">
                    No orders waiting for pickup right now.
                  </p>
                ) : (
                  data.readyForPickup.map((order) => (
                    <div
                      key={order._id}
                      className="px-5 py-3.5 flex items-center justify-between gap-3"
                    >
                      <div>
                        <TokenBadge tokenNumber={order.tokenNumber} />
                        <p className="text-xs text-[#64748B] mt-1">
                          {order.orderNumber} •{' '}
                          {order.studentId?.name || 'Student'}
                        </p>
                      </div>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => navigate('/staff/orders')}
                      >
                        Complete
                      </Button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </section>
          {/* Feedback & Announcements */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-xl border border-[#E5E7EB] overflow-hidden">
              <div className="px-5 py-4 border-b border-[#E5E7EB] flex items-center justify-between">
                <h3 className="text-base font-semibold text-[#1F2937]">
                  Unread Feedback ({data?.feedbackSummary?.unreadCount ?? 0})
                </h3>
                <button
                  type="button"
                  onClick={() => navigate('/staff/feedback')}
                  className="text-xs font-medium text-[#D32F2F] hover:underline"
                >
                  Open Inbox
                </button>
              </div>
              <div className="divide-y divide-[#E5E7EB]">
                {(data?.feedbackSummary?.recentUnread || []).length === 0 ? (
                  <p className="p-5 text-sm text-[#64748B]">
                    You&apos;re all caught up. No unread feedback.
                  </p>
                ) : (
                  data.feedbackSummary.recentUnread.map((fb) => (
                    <div key={fb._id} className="px-5 py-3.5 text-sm space-y-1">
                      <div className="flex justify-between">
                        <span className="font-medium text-[#1F2937]">
                          {fb.studentId?.name || 'Student'}
                        </span>
                        <span className="text-xs font-semibold text-amber-600">
                          {fb.ratings?.overallExperience ?? 0} / 5 ★
                        </span>
                      </div>
                      {fb.suggestions && (
                        <p className="text-xs text-[#64748B] line-clamp-1">
                          {fb.suggestions}
                        </p>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="bg-white rounded-xl border border-[#E5E7EB] overflow-hidden">
              <div className="px-5 py-4 border-b border-[#E5E7EB] flex items-center justify-between">
                <h3 className="text-base font-semibold text-[#1F2937]">
                  Recent Announcements
                </h3>
                <button
                  type="button"
                  onClick={() => navigate('/staff/announcements')}
                  className="text-xs font-medium text-[#D32F2F] hover:underline"
                >
                  Create / View
                </button>
              </div>
              <div className="divide-y divide-[#E5E7EB]">
                {(data?.announcements || []).length === 0 ? (
                  <p className="p-5 text-sm text-[#64748B]">
                    No active announcements.
                  </p>
                ) : (
                  data.announcements.map((ann) => (
                    <div
                      key={ann._id}
                      className="px-5 py-3.5 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#1F2937] truncate">
                          {ann.title}
                        </p>
                        <p className="text-xs text-[#64748B]">
                          {formatDate(ann.publishedAt || ann.createdAt)}
                        </p>
                      </div>
                      <PriorityBadge priority={ann.priority} />
                    </div>
                  ))
                )}
              </div>
            </div>
          </section>
        </>
      )}

      {/* Quick Access */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold text-[#1F2937]">
          Quick Access
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {QUICK_ACTIONS.map((action) => {
            const Icon = action.icon
            return (
              <button
                key={action.to}
                type="button"
                onClick={() => navigate(action.to)}
                className="bg-white rounded-xl border border-[#E5E7EB] p-4 text-left hover:border-[#D32F2F]/50 hover:shadow-xs transition"
              >
                <div className="w-9 h-9 rounded-lg bg-red-50 text-[#D32F2F] flex items-center justify-center mb-3">
                  <Icon className="w-4 h-4" />
                </div>
                <h3 className="font-semibold text-sm text-[#1F2937]">
                  {action.title}
                </h3>
                <p className="text-xs text-[#64748B] mt-1 leading-relaxed">
                  {action.description}
                </p>
              </button>
            )
          })}
        </div>
      </section>
    </div>
  )
}

export default StaffDashboard
