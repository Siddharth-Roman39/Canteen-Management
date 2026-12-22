import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  UtensilsCrossed,
  ShoppingCart,
  ClipboardList,
  MessageSquare,
  Megaphone,
  ArrowRight,
  Coffee,
  Cookie,
  Soup,
  IceCream
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useCart } from '../../context/CartContext'
import { useSocket } from '../../context/SocketContext'
import { getStudentDashboard } from '../../services/dashboardService'
import Button from '../../components/common/Button'
import StatCard from '../../components/common/StatCard'
import SkeletonLoader from '../../components/common/SkeletonLoader'
import ErrorState from '../../components/common/ErrorState'
import EmptyState from '../../components/common/EmptyState'
import MenuCard from '../../components/menu/MenuCard'
import TokenBadge from '../../components/orders/TokenBadge'
import OrderStatusBadge from '../../components/orders/OrderStatusBadge'
import PriorityBadge from '../../components/announcements/PriorityBadge'
import { formatCurrency, formatDate, formatDateTime } from '../../utils/formatters'

const CATEGORY_ICONS = {
  Snacks: Cookie,
  'Main Course': Soup,
  Beverages: Coffee,
  Desserts: IceCream
}

const QUICK_LINKS = [
  {
    title: 'Cart',
    description: 'Review selected items and proceed to checkout.',
    to: '/student/cart',
    icon: ShoppingCart
  },
  {
    title: 'My Orders',
    description: 'Track live order tokens and download PDF bills.',
    to: '/student/orders',
    icon: ClipboardList
  },
  {
    title: 'Feedback',
    description: 'Share feedback on dishes and service.',
    to: '/student/feedback',
    icon: MessageSquare
  },
  {
    title: 'Announcements',
    description: 'Read canteen notices and specials.',
    to: '/student/announcements',
    icon: Megaphone
  }
]

function StudentDashboard() {
  const { user } = useAuth()
  const {
    items: cartItems,
    totalQuantity,
    addItem,
    increaseQuantity,
    decreaseQuantity
  } = useCart()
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
        const response = await getStudentDashboard()
        if (active) {
          setData(response.data)
          setError('')
        }
      } catch (err) {
        if (active) {
          setError(
            err.response?.data?.message || 'Unable to load student dashboard'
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
    socket.on('announcement:published', refresh)
    socket.on('announcement:updated', refresh)
    socket.on('announcement:unpublished', refresh)
    socket.on('announcement:deleted', refresh)

    return () => {
      socket.off('order:created', refresh)
      socket.off('order:updated', refresh)
      socket.off('order:cancelled', refresh)
      socket.off('menu:availability-updated', refresh)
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

  const getCartQuantity = (menuItemId) => {
    const found = cartItems.find((c) => c.menuItemId === String(menuItemId))
    return found ? found.quantity : 0
  }

  const orderSummary = data?.orderSummary || {
    activeCount: 0,
    latestStatus: null,
    activeOrders: [],
    recentHistory: []
  }

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <section className="bg-white rounded-xl border border-[#E5E7EB] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xs">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#1F2937]">
            Welcome back, {user?.name}
          </h1>
          <p className="text-sm text-[#64748B] mt-1">
            Explore fresh dishes available at the campus canteen today.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {totalQuantity > 0 && (
            <Button
              variant="secondary"
              onClick={() => navigate('/student/cart')}
            >
              <ShoppingCart className="w-4 h-4" />
              Cart ({totalQuantity})
            </Button>
          )}
          <Button onClick={() => navigate('/student/menu')}>
            <UtensilsCrossed className="w-4 h-4" />
            Browse Menu
          </Button>
        </div>
      </section>

      {loading ? (
        <SkeletonLoader variant="cards" count={4} />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchDashboard} />
      ) : (
        <>
          {/* Order & Cart Summary */}
          <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <StatCard
              title="Active Orders"
              value={orderSummary.activeCount}
              subtitle={
                orderSummary.latestStatus
                  ? `Latest: ${orderSummary.latestStatus}`
                  : 'No active orders'
              }
              icon={ClipboardList}
            />
            <StatCard
              title="Items in Cart"
              value={totalQuantity}
              subtitle={
                totalQuantity > 0
                  ? 'Ready for checkout'
                  : 'Add items from menu'
              }
              icon={ShoppingCart}
              tone="warning"
            />
            <StatCard
              title="Available Dishes"
              value={data?.totalAvailable ?? 0}
              subtitle="Fresh on the menu"
              icon={UtensilsCrossed}
              tone="success"
            />
          </section>

          {/* Current Active Orders */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#1F2937]">
                Active Orders
              </h2>
              <button
                type="button"
                onClick={() => navigate('/student/orders')}
                className="text-sm font-medium text-[#D32F2F] hover:underline inline-flex items-center gap-1"
              >
                My Orders <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            {orderSummary.activeOrders.length === 0 ? (
              <div className="bg-white rounded-xl border border-[#E5E7EB] p-5 text-sm text-[#64748B]">
                You have no active orders right now. Browse the menu to place an
                order!
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {orderSummary.activeOrders.map((order) => (
                  <div
                    key={order._id}
                    onClick={() => navigate('/student/orders')}
                    className="bg-white rounded-xl border border-[#E5E7EB] p-4 flex items-center justify-between gap-3 cursor-pointer hover:border-[#D32F2F]/50 transition"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <TokenBadge tokenNumber={order.tokenNumber} />
                        <OrderStatusBadge status={order.status} />
                      </div>
                      <p className="text-xs text-[#64748B]">
                        {order.orderNumber} •{' '}
                        {formatDateTime(order.placedAt || order.createdAt)}
                      </p>
                    </div>
                    <span className="font-bold text-[#1F2937]">
                      {formatCurrency(order.totalAmount)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Category Shortcuts */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#1F2937]">
                Food Categories
              </h2>
              <button
                type="button"
                onClick={() => navigate('/student/menu')}
                className="text-sm font-medium text-[#D32F2F] hover:underline inline-flex items-center gap-1"
              >
                View all <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
              {(data?.categories || []).map((cat) => {
                const Icon = CATEGORY_ICONS[cat.name] || UtensilsCrossed
                return (
                  <button
                    key={cat.name}
                    type="button"
                    onClick={() =>
                      navigate(
                        `/student/menu?category=${encodeURIComponent(cat.name)}`
                      )
                    }
                    className="bg-white rounded-xl border border-[#E5E7EB] p-4 text-left hover:border-[#D32F2F]/50 hover:shadow-xs transition flex items-center gap-3.5"
                  >
                    <div className="w-10 h-10 rounded-lg bg-red-50 text-[#D32F2F] flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-sm text-[#1F2937] truncate">
                        {cat.name}
                      </p>
                      <p className="text-xs text-[#64748B]">
                        {cat.availableCount} available
                      </p>
                    </div>
                  </button>
                )
              })}
            </div>
          </section>

          {/* Available Menu Preview */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#1F2937]">
                Available Now
              </h2>
              <span className="text-xs text-[#64748B]">
                {data?.totalAvailable || 0} items ready to order
              </span>
            </div>

            {(data?.availableItems || []).length === 0 ? (
              <EmptyState
                title="No menu items available right now"
                description="Check back soon or browse the full menu."
              />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {data.availableItems.slice(0, 4).map((item) => (
                  <MenuCard
                    key={item._id}
                    item={item}
                    cartQuantity={getCartQuantity(item._id)}
                    onAddToCart={(it) => addItem(it, 1)}
                    onIncrease={increaseQuantity}
                    onDecrease={decreaseQuantity}
                  />
                ))}
              </div>
            )}
          </section>

          {/* Recent Order History */}
          {orderSummary.recentHistory.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-[#1F2937]">
                  Recent Order History
                </h2>
                <button
                  type="button"
                  onClick={() => navigate('/student/orders')}
                  className="text-sm font-medium text-[#D32F2F] hover:underline inline-flex items-center gap-1"
                >
                  View all <ArrowRight className="w-4 h-4" />
                </button>
              </div>
              <div className="bg-white rounded-xl border border-[#E5E7EB] divide-y divide-[#E5E7EB]">
                {orderSummary.recentHistory.map((order) => (
                  <div
                    key={order._id}
                    className="p-4 flex items-center justify-between gap-3 text-sm"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-[#1F2937]">
                          {order.orderNumber}
                        </span>
                        <OrderStatusBadge status={order.status} />
                      </div>
                      <p className="text-xs text-[#64748B] mt-0.5">
                        {formatDateTime(order.createdAt)}
                      </p>
                    </div>
                    <span className="font-bold text-[#1F2937]">
                      {formatCurrency(order.totalAmount)}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Latest Announcements */}
          {(data?.announcements || []).length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-[#1F2937]">
                  Latest Announcements
                </h2>
                <button
                  type="button"
                  onClick={() => navigate('/student/announcements')}
                  className="text-sm font-medium text-[#D32F2F] hover:underline inline-flex items-center gap-1"
                >
                  View all <ArrowRight className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {data.announcements.map((ann) => (
                  <div
                    key={ann._id}
                    onClick={() => navigate('/student/announcements')}
                    className={`bg-white rounded-xl border p-4 cursor-pointer hover:shadow-xs transition space-y-1.5 ${
                      ann.priority === 'high'
                        ? 'border-red-200 bg-red-50/30'
                        : 'border-[#E5E7EB]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <PriorityBadge priority={ann.priority} />
                      <span className="text-xs text-[#64748B]">
                        {formatDate(ann.publishedAt || ann.createdAt)}
                      </span>
                    </div>
                    <h3 className="font-semibold text-sm text-[#1F2937] line-clamp-1">
                      {ann.title}
                    </h3>
                    <p className="text-xs text-[#64748B] line-clamp-2">
                      {ann.description}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Quick Navigation Cards */}
          <section className="space-y-3">
            <h2 className="text-base font-semibold text-[#1F2937]">
              Quick Navigation
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {QUICK_LINKS.map((card) => {
                const Icon = card.icon
                return (
                  <button
                    key={card.to}
                    type="button"
                    onClick={() => navigate(card.to)}
                    className="bg-white rounded-xl border border-[#E5E7EB] p-4 text-left hover:border-[#D32F2F]/50 hover:shadow-xs transition"
                  >
                    <div className="w-9 h-9 rounded-lg bg-[#F8FAFC] border border-[#E5E7EB] text-[#D32F2F] flex items-center justify-center mb-3">
                      <Icon className="w-4 h-4" />
                    </div>
                    <h3 className="font-semibold text-sm text-[#1F2937]">
                      {card.title}
                    </h3>
                    <p className="text-xs text-[#64748B] mt-1 leading-relaxed">
                      {card.description}
                    </p>
                  </button>
                )
              })}
            </div>
          </section>
        </>
      )}
    </div>
  )
}

export default StudentDashboard
