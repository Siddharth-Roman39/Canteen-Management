import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Users,
  UserCheck,
  ShieldCheck,
  UtensilsCrossed,
  CheckCircle2,
  XCircle,
  Plus,
  ToggleLeft,
  Clock,
  ClipboardList,
  IndianRupee,
  BarChart3,
  MessageSquare,
  Star
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useSocket } from '../../context/SocketContext'
import { getAdminDashboard } from '../../services/dashboardService'
import StatCard from '../../components/common/StatCard'
import Button from '../../components/common/Button'
import StatusBadge from '../../components/common/StatusBadge'
import SkeletonLoader from '../../components/common/SkeletonLoader'
import ErrorState from '../../components/common/ErrorState'
import TokenBadge from '../../components/orders/TokenBadge'
import OrderStatusBadge from '../../components/orders/OrderStatusBadge'
import PriorityBadge from '../../components/announcements/PriorityBadge'
import {
  RevenueTrendChart,
  BestSellingItemsChart
} from '../../components/analytics/AnalyticsCharts'
import {
  formatCurrency,
  formatDate,
  formatDateTime,
  resolveAssetUrl
} from '../../utils/formatters'

function AdminDashboard() {
  const { user } = useAuth()
  const { socket, reconnectTick } = useSocket()
  const navigate = useNavigate()

  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let active = true
    const load = async () => {
      try {
        const response = await getAdminDashboard()
        if (active) {
          setData(response.data)
          setError('')
        }
      } catch (err) {
        if (active) {
          setError(
            err.response?.data?.message || 'Unable to load admin dashboard'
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
    socket.on('payment:updated', refresh)
    socket.on('refund:updated', refresh)
    socket.on('feedback:created', refresh)
    socket.on('feedback:read', refresh)
    socket.on('announcement:created', refresh)
    socket.on('announcement:updated', refresh)
    socket.on('announcement:published', refresh)
    socket.on('announcement:unpublished', refresh)
    socket.on('announcement:deleted', refresh)

    return () => {
      socket.off('order:created', refresh)
      socket.off('order:updated', refresh)
      socket.off('order:cancelled', refresh)
      socket.off('payment:updated', refresh)
      socket.off('refund:updated', refresh)
      socket.off('feedback:created', refresh)
      socket.off('feedback:read', refresh)
      socket.off('announcement:created', refresh)
      socket.off('announcement:updated', refresh)
      socket.off('announcement:published', refresh)
      socket.off('announcement:unpublished', refresh)
      socket.off('announcement:deleted', refresh)
    }
  }, [socket])

  const fetchDashboard = () => {
    setLoading(true)
    setError('')
    setReloadKey((k) => k + 1)
  }

  const userStats = data?.userStats || {}
  const menuStats = data?.menuStats || {}
  const todayOrders = data?.orderStats?.today || {}
  const overallOrders = data?.orderStats?.overall || {}
  const feedbackStats = data?.feedbackStats || {
    unreadCount: 0,
    totalSubmissions: 0,
    averages: { overallExperience: 0 }
  }

  return (
    <div className="space-y-8">
      {/* Welcome & Quick Actions */}
      <section className="bg-white rounded-xl border border-[#E5E7EB] p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-2xs">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#1F2937]">
            Welcome back, {user?.name}
          </h1>
          <p className="text-sm text-[#64748B] mt-1">
            Monitor canteen orders, mock payments, menu availability, and user
            accounts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button onClick={() => navigate('/admin/orders')}>
            <ClipboardList className="w-4 h-4" />
            Manage Orders
          </Button>
          <Button
            variant="secondary"
            onClick={() => navigate('/admin/menu')}
          >
            <Plus className="w-4 h-4" />
            Add Menu Item
          </Button>
          <Button
            variant="secondary"
            onClick={() => navigate('/admin/users')}
          >
            <Users className="w-4 h-4" />
            Manage Users
          </Button>
          <Button
            variant="secondary"
            onClick={() => navigate('/admin/menu-availability')}
          >
            <ToggleLeft className="w-4 h-4" />
            Availability
          </Button>
        </div>
      </section>

      {loading ? (
        <SkeletonLoader variant="stats" count={6} />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchDashboard} />
      ) : (
        <>
          {/* Real Order & Payment Overview */}
          <section className="space-y-3">
            <h2 className="text-base font-semibold text-[#1F2937]">
              Today&apos;s Orders &amp; Mock Payments
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              <StatCard
                title="Today's Mock Payments"
                value={formatCurrency(todayOrders.netConfirmedAmount ?? 0)}
                subtitle={`Gross ${formatCurrency(
                  todayOrders.grossConfirmedAmount ?? 0
                )} | Refunded ${formatCurrency(
                  todayOrders.refundedAmount ?? 0
                )}`}
                icon={IndianRupee}
                tone="success"
              />
              <StatCard
                title="Today's Orders"
                value={todayOrders.total ?? 0}
                icon={ClipboardList}
              />
              <StatCard
                title="Active Orders"
                value={overallOrders.active ?? 0}
                icon={Clock}
                tone="warning"
              />
              <StatCard
                title="Completed Orders"
                value={overallOrders.completed ?? 0}
                icon={CheckCircle2}
                tone="success"
              />
              <StatCard
                title="Cancelled Orders"
                value={overallOrders.cancelled ?? 0}
                icon={XCircle}
                tone="neutral"
              />
            </div>
          </section>

          {/* Users & Menu Overview */}
          <section className="space-y-3">
            <h2 className="text-base font-semibold text-[#1F2937]">
              Users &amp; Menu Overview
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <StatCard
                title="Registered Students"
                value={userStats.totalStudents ?? 0}
                icon={Users}
              />
              <StatCard
                title="Active Staff Members"
                value={userStats.activeStaff ?? 0}
                icon={UserCheck}
                tone="success"
              />
              <StatCard
                title="Active Administrators"
                value={userStats.activeAdmins ?? 0}
                icon={ShieldCheck}
                tone="neutral"
              />
              <StatCard
                title="Active Menu Items"
                value={menuStats.totalActive ?? 0}
                icon={UtensilsCrossed}
              />
              <StatCard
                title="Available Menu Items"
                value={menuStats.availableCount ?? 0}
                icon={CheckCircle2}
                tone="success"
              />
              <StatCard
                title="Unavailable Menu Items"
                value={menuStats.unavailableCount ?? 0}
                icon={XCircle}
                tone="warning"
              />
            </div>
          </section>

          {/* Recent Orders */}
          <section className="bg-white rounded-xl border border-[#E5E7EB] overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E5E7EB] flex items-center justify-between">
              <h3 className="text-base font-semibold text-[#1F2937]">
                Recent Orders
              </h3>
              <button
                type="button"
                onClick={() => navigate('/admin/orders')}
                className="text-xs font-medium text-[#D32F2F] hover:underline"
              >
                View all orders
              </button>
            </div>
            <div className="divide-y divide-[#E5E7EB]">
              {(data?.recentOrders || []).length === 0 ? (
                <p className="p-5 text-sm text-[#64748B]">
                  No orders placed yet.
                </p>
              ) : (
                data.recentOrders.map((order) => (
                  <div
                    key={order._id}
                    className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-sm text-[#1F2937]">
                          {order.orderNumber}
                        </span>
                        {order.tokenNumber && (
                          <TokenBadge tokenNumber={order.tokenNumber} />
                        )}
                        <OrderStatusBadge status={order.status} />
                      </div>
                      <p className="text-xs text-[#64748B]">
                        {order.studentId?.name || 'Student'} •{' '}
                        {formatDateTime(order.placedAt || order.createdAt)}
                      </p>
                    </div>
                    <span className="font-bold text-sm text-[#1F2937]">
                      {formatCurrency(order.totalAmount)}
                    </span>
                  </div>
                ))
              )}
            </div>
          </section>

          {/* Recently Added Menu Items & Recently Registered Users */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-xl border border-[#E5E7EB] overflow-hidden">
              <div className="px-5 py-4 border-b border-[#E5E7EB] flex items-center justify-between">
                <h3 className="text-base font-semibold text-[#1F2937]">
                  Recently Added Menu Items
                </h3>
                <button
                  type="button"
                  onClick={() => navigate('/admin/menu')}
                  className="text-xs font-medium text-[#D32F2F] hover:underline"
                >
                  View all
                </button>
              </div>
              <div className="divide-y divide-[#E5E7EB]">
                {(data?.recentMenuItems || []).length === 0 ? (
                  <p className="p-5 text-sm text-[#64748B]">
                    No menu items added yet.
                  </p>
                ) : (
                  data.recentMenuItems.map((item) => (
                    <div
                      key={item._id}
                      className="px-5 py-3.5 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={resolveAssetUrl(item.imageUrl)}
                          alt={item.name}
                          onError={(e) => {
                            e.currentTarget.style.display = 'none'
                          }}
                          className="w-10 h-10 rounded-lg object-cover border border-[#E5E7EB] bg-[#F8FAFC] shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[#1F2937] truncate">
                            {item.name}
                          </p>
                          <p className="text-xs text-[#64748B]">
                            {item.category} • {formatCurrency(item.price)}
                          </p>
                        </div>
                      </div>
                      <StatusBadge
                        label={item.isAvailable ? 'Available' : 'Unavailable'}
                        variant={item.isAvailable ? 'success' : 'danger'}
                      />
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="bg-white rounded-xl border border-[#E5E7EB] overflow-hidden">
              <div className="px-5 py-4 border-b border-[#E5E7EB] flex items-center justify-between">
                <h3 className="text-base font-semibold text-[#1F2937]">
                  Recently Registered Users
                </h3>
                <button
                  type="button"
                  onClick={() => navigate('/admin/users')}
                  className="text-xs font-medium text-[#D32F2F] hover:underline"
                >
                  View all
                </button>
              </div>
              <div className="divide-y divide-[#E5E7EB]">
                {(data?.recentUsers || []).length === 0 ? (
                  <p className="p-5 text-sm text-[#64748B]">
                    No users found.
                  </p>
                ) : (
                  data.recentUsers.map((u) => (
                    <div
                      key={u._id}
                      className="px-5 py-3.5 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#1F2937] truncate">
                          {u.name}
                        </p>
                        <p className="text-xs text-[#64748B] truncate">
                          {u.email} • {formatDate(u.createdAt)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <StatusBadge
                          label={u.role}
                          variant={u.role === 'admin' ? 'primary' : 'neutral'}
                        />
                        <StatusBadge
                          label={u.isActive ? 'Active' : 'Inactive'}
                          variant={u.isActive ? 'success' : 'danger'}
                        />
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </section>
        </>
      )}

      {/* Analytics Summary & Charts */}
      {!loading && !error && (
        <>
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <StatCard
              title="Unread Feedback"
              value={feedbackStats.unreadCount ?? 0}
              subtitle={`${feedbackStats.totalSubmissions ?? 0} total submissions`}
              icon={MessageSquare}
              tone="warning"
            />
            <StatCard
              title="Avg Overall Rating"
              value={
                feedbackStats.totalSubmissions > 0
                  ? `${feedbackStats.averages?.overallExperience ?? 0} / 5`
                  : '—'
              }
              icon={Star}
              tone="success"
            />
            <div className="bg-white rounded-xl border border-[#E5E7EB] p-5 flex items-center justify-between">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-[#64748B]">
                  Detailed Analytics
                </p>
                <p className="text-sm text-[#64748B] mt-1">
                  Full reports, peak hours &amp; CSV exports.
                </p>
              </div>
              <Button size="sm" onClick={() => navigate('/admin/analytics')}>
                <BarChart3 className="w-4 h-4" />
                Open
              </Button>
            </div>
          </section>

          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <RevenueTrendChart data={data?.revenueTrend || []} />
            <BestSellingItemsChart data={data?.bestSelling || []} />
          </section>

          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-xl border border-[#E5E7EB] overflow-hidden">
              <div className="px-5 py-4 border-b border-[#E5E7EB] flex items-center justify-between">
                <h3 className="text-base font-semibold text-[#1F2937]">
                  Recent Feedback
                </h3>
                <button
                  type="button"
                  onClick={() => navigate('/admin/feedback')}
                  className="text-xs font-medium text-[#D32F2F] hover:underline"
                >
                  View all
                </button>
              </div>
              <div className="divide-y divide-[#E5E7EB]">
                {(data?.recentFeedback || []).length === 0 ? (
                  <p className="p-5 text-sm text-[#64748B]">
                    No feedback received yet.
                  </p>
                ) : (
                  data.recentFeedback.map((fb) => (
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
                  onClick={() => navigate('/admin/announcements')}
                  className="text-xs font-medium text-[#D32F2F] hover:underline"
                >
                  Manage
                </button>
              </div>
              <div className="divide-y divide-[#E5E7EB]">
                {(data?.recentAnnouncements || []).length === 0 ? (
                  <p className="p-5 text-sm text-[#64748B]">
                    No announcements created yet.
                  </p>
                ) : (
                  data.recentAnnouncements.map((ann) => (
                    <div
                      key={ann._id}
                      className="px-5 py-3.5 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#1F2937] truncate">
                          {ann.title}
                        </p>
                        <p className="text-xs text-[#64748B]">
                          {ann.isPublished ? 'Published' : 'Draft'} •{' '}
                          {formatDate(ann.createdAt)}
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
    </div>
  )
}

export default AdminDashboard
