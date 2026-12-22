import { useEffect, useState } from 'react'
import { Megaphone } from 'lucide-react'
import PageHeader from '../../components/common/PageHeader'
import SearchBar from '../../components/common/SearchBar'
import SkeletonLoader from '../../components/common/SkeletonLoader'
import EmptyState from '../../components/common/EmptyState'
import ErrorState from '../../components/common/ErrorState'
import AnnouncementCard from '../../components/announcements/AnnouncementCard'
import AnnouncementDetailsModal from '../../components/announcements/AnnouncementDetailsModal'
import { useSocket } from '../../context/SocketContext'
import { getAnnouncements } from '../../services/announcementService'

function StudentAnnouncements() {
  const { socket, reconnectTick } = useSocket()

  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  const [search, setSearch] = useState('')
  const [priority, setPriority] = useState('all')
  const [selected, setSelected] = useState(null)

  useEffect(() => {
    let active = true
    const timer = setTimeout(async () => {
      try {
        const res = await getAnnouncements({
          search: search.trim() || undefined,
          priority
        })
        if (active) {
          setItems(res.data?.items || [])
          setError('')
        }
      } catch (err) {
        if (active) {
          setError(
            err.response?.data?.message || 'Unable to load announcements'
          )
        }
      } finally {
        if (active) setLoading(false)
      }
    }, 200)

    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [search, priority, reloadKey, reconnectTick])

  useEffect(() => {
    if (!socket) return
    const refresh = () => setReloadKey((k) => k + 1)

    socket.on('announcement:published', refresh)
    socket.on('announcement:updated', refresh)
    socket.on('announcement:unpublished', refresh)
    socket.on('announcement:deleted', refresh)

    return () => {
      socket.off('announcement:published', refresh)
      socket.off('announcement:updated', refresh)
      socket.off('announcement:unpublished', refresh)
      socket.off('announcement:deleted', refresh)
    }
  }, [socket])

  return (
    <div className="space-y-6">
      <PageHeader
        title="Announcements"
        description={`Latest notices and updates from the campus canteen (${items.length} active).`}
      />

      {/* Search & Priority Filter */}
      <div className="bg-white rounded-xl border border-[#E5E7EB] p-4 space-y-3">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search announcements..."
        />
        <div className="flex flex-wrap gap-2">
          {[
            { value: 'all', label: 'All Priorities' },
            { value: 'high', label: 'High Priority' },
            { value: 'medium', label: 'Medium Priority' },
            { value: 'low', label: 'Low Priority' }
          ].map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setPriority(opt.value)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium border transition ${
                priority === opt.value
                  ? 'bg-[#D32F2F] text-white border-[#D32F2F]'
                  : 'bg-white text-[#64748B] border-[#E5E7EB] hover:bg-[#F8FAFC]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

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
          icon={Megaphone}
          title="No announcements at the moment."
          description="Check back later for canteen updates and specials."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {items.map((item) => (
            <AnnouncementCard
              key={item._id}
              announcement={item}
              onView={setSelected}
            />
          ))}
        </div>
      )}

      <AnnouncementDetailsModal
        isOpen={Boolean(selected)}
        onClose={() => setSelected(null)}
        announcement={selected}
      />
    </div>
  )
}

export default StudentAnnouncements
