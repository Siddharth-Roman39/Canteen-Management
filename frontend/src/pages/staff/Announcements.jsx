import { useEffect, useState } from 'react'
import { Megaphone, Plus } from 'lucide-react'
import toast from 'react-hot-toast'
import PageHeader from '../../components/common/PageHeader'
import Button from '../../components/common/Button'
import SearchBar from '../../components/common/SearchBar'
import Select from '../../components/common/Select'
import SkeletonLoader from '../../components/common/SkeletonLoader'
import EmptyState from '../../components/common/EmptyState'
import ErrorState from '../../components/common/ErrorState'
import AnnouncementCard from '../../components/announcements/AnnouncementCard'
import AnnouncementFormModal from '../../components/announcements/AnnouncementFormModal'
import AnnouncementDetailsModal from '../../components/announcements/AnnouncementDetailsModal'
import { useSocket } from '../../context/SocketContext'
import {
  getAnnouncements,
  createAnnouncement
} from '../../services/announcementService'

function StaffAnnouncements() {
  const { socket, reconnectTick } = useSocket()

  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  const [search, setSearch] = useState('')
  const [priority, setPriority] = useState('all')
  const [createOpen, setCreateOpen] = useState(false)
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

    socket.on('announcement:created', refresh)
    socket.on('announcement:published', refresh)
    socket.on('announcement:updated', refresh)
    socket.on('announcement:unpublished', refresh)
    socket.on('announcement:deleted', refresh)

    return () => {
      socket.off('announcement:created', refresh)
      socket.off('announcement:published', refresh)
      socket.off('announcement:updated', refresh)
      socket.off('announcement:unpublished', refresh)
      socket.off('announcement:deleted', refresh)
    }
  }, [socket])

  const handleCreate = async (formData) => {
    await createAnnouncement(formData)
    toast.success('Announcement published successfully')
    setReloadKey((k) => k + 1)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Announcements"
        description="Publish notices and view active canteen announcements."
        actions={
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="w-4 h-4" />
            Create Announcement
          </Button>
        }
      />

      <div className="bg-white rounded-xl border border-[#E5E7EB] p-4 grid grid-cols-1 md:grid-cols-3 gap-3">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search announcements..."
          className="md:col-span-2"
        />
        <Select
          value={priority}
          onChange={(e) => setPriority(e.target.value)}
          options={[
            { value: 'all', label: 'All Priorities' },
            { value: 'high', label: 'High Priority' },
            { value: 'medium', label: 'Medium Priority' },
            { value: 'low', label: 'Low Priority' }
          ]}
        />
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
          title="No published announcements"
          description="Create an announcement to notify students."
          action={
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="w-4 h-4" />
              Create Announcement
            </Button>
          }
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

      <AnnouncementFormModal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        isAdmin={false}
        onSubmit={handleCreate}
      />

      <AnnouncementDetailsModal
        isOpen={Boolean(selected)}
        onClose={() => setSelected(null)}
        announcement={selected}
      />
    </div>
  )
}

export default StaffAnnouncements
