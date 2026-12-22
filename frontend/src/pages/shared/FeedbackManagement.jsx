import { useEffect, useState } from 'react'
import {
  MessageSquare,
  Star,
  RefreshCw,
  CheckCircle2
} from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuth } from '../../context/AuthContext'
import { useSocket } from '../../context/SocketContext'
import PageHeader from '../../components/common/PageHeader'
import StatCard from '../../components/common/StatCard'
import SearchBar from '../../components/common/SearchBar'
import Select from '../../components/common/Select'
import Input from '../../components/common/Input'
import Button from '../../components/common/Button'
import Pagination from '../../components/common/Pagination'
import SkeletonLoader from '../../components/common/SkeletonLoader'
import EmptyState from '../../components/common/EmptyState'
import ErrorState from '../../components/common/ErrorState'
import FeedbackCard from '../../components/feedback/FeedbackCard'
import {
  getFeedbackList,
  getFeedbackStats,
  markFeedbackRead
} from '../../services/feedbackService'

function FeedbackManagement() {
  const { user } = useAuth()
  const { socket, reconnectTick } = useSocket()
  const isAdmin = user?.role === 'admin'

  const [items, setItems] = useState([])
  const [stats, setStats] = useState({
    totalSubmissions: 0,
    unreadCount: 0,
    averages: {
      foodQuality: 0,
      taste: 0,
      cleanliness: 0,
      serviceSpeed: 0,
      overallExperience: 0
    }
  })
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 12,
    totalPages: 1
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [markingId, setMarkingId] = useState('')

  const [search, setSearch] = useState('')
  const [rating, setRating] = useState('all')
  const [sort, setSort] = useState('newest')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [statusFilter, setStatusFilter] = useState('unread')
  const [page, setPage] = useState(1)

  useEffect(() => {
    let active = true
    const timer = setTimeout(async () => {
      try {
        const [listRes, statsRes] = await Promise.all([
          getFeedbackList({
            status: isAdmin ? statusFilter : 'unread',
            search: search.trim() || undefined,
            rating,
            sort,
            startDate: startDate || undefined,
            endDate: endDate || undefined,
            page,
            limit: 12
          }),
          getFeedbackStats()
        ])
        if (!active) return
        setItems(listRes.data?.items || [])
        setPagination(
          listRes.data?.pagination || {
            total: 0,
            page: 1,
            limit: 12,
            totalPages: 1
          }
        )
        if (statsRes.data) setStats(statsRes.data)
        setError('')
      } catch (err) {
        if (active) {
          setError(err.response?.data?.message || 'Unable to fetch feedback')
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
    isAdmin,
    statusFilter,
    search,
    rating,
    sort,
    startDate,
    endDate,
    page,
    reloadKey,
    reconnectTick
  ])

  useEffect(() => {
    if (!socket) return
    const refresh = () => setReloadKey((k) => k + 1)
    const handleStats = (nextStats) => {
      if (nextStats) setStats(nextStats)
    }

    socket.on('feedback:created', refresh)
    socket.on('feedback:read', refresh)
    socket.on('feedback:stats-updated', handleStats)

    return () => {
      socket.off('feedback:created', refresh)
      socket.off('feedback:read', refresh)
      socket.off('feedback:stats-updated', handleStats)
    }
  }, [socket])

  const handleMarkRead = async (id) => {
    setMarkingId(id)
    try {
      const res = await markFeedbackRead(id)
      toast.success(res.message || 'Feedback marked as read')
      setReloadKey((k) => k + 1)
    } catch (err) {
      toast.error(
        err.response?.data?.message || 'Unable to mark feedback as read'
      )
    } finally {
      setMarkingId('')
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Feedback Management"
        description={`${stats.unreadCount} unread feedback submission${
          stats.unreadCount === 1 ? '' : 's'
        }.`}
        actions={
          <Button
            variant="secondary"
            onClick={() => {
              setLoading(true)
              setReloadKey((k) => k + 1)
            }}
          >
            <RefreshCw className="w-4 h-4" />
            Refresh
          </Button>
        }
      />

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          title="Unread Feedback"
          value={stats.unreadCount}
          icon={MessageSquare}
          tone="warning"
        />
        <StatCard
          title="Total Feedback Received"
          value={stats.totalSubmissions}
          icon={CheckCircle2}
          tone="success"
        />
        <StatCard
          title="Avg Overall Rating"
          value={
            stats.totalSubmissions > 0
              ? `${stats.averages.overallExperience} / 5`
              : '—'
          }
          icon={Star}
        />
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-[#E5E7EB] p-4 grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <SearchBar
          value={search}
          onChange={(val) => {
            setSearch(val)
            setPage(1)
          }}
          placeholder="Search student or text..."
          className="lg:col-span-2"
        />
        {isAdmin && (
          <Select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value)
              setPage(1)
            }}
            options={[
              { value: 'unread', label: 'Unread Inbox' },
              { value: 'read', label: 'Read Archive' },
              { value: 'all', label: 'All Feedback' }
            ]}
          />
        )}
        <Select
          value={rating}
          onChange={(e) => {
            setRating(e.target.value)
            setPage(1)
          }}
          options={[
            { value: 'all', label: 'All Ratings' },
            { value: '5', label: '5 Stars' },
            { value: '4', label: '4 Stars' },
            { value: '3', label: '3 Stars' },
            { value: '2', label: '2 Stars' },
            { value: '1', label: '1 Star' }
          ]}
        />
        <Select
          value={sort}
          onChange={(e) => {
            setSort(e.target.value)
            setPage(1)
          }}
          options={[
            { value: 'newest', label: 'Newest First' },
            { value: 'oldest', label: 'Oldest First' }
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

      {/* Feedback Cards */}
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
      ) : items.length === 0 ? (
        <EmptyState
          icon={CheckCircle2}
          title={
            statusFilter === 'unread'
              ? "You're all caught up. No unread feedback."
              : 'No feedback matches your filters'
          }
          description="New student feedback submissions will appear here automatically."
        />
      ) : (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {items.map((fb) => (
              <FeedbackCard
                key={fb._id}
                feedback={fb}
                marking={markingId === fb._id}
                onMarkRead={handleMarkRead}
              />
            ))}
          </div>
          <Pagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            total={pagination.total}
            onPageChange={setPage}
          />
        </>
      )}
    </div>
  )
}

export default FeedbackManagement
