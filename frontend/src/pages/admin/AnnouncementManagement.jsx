import { useEffect, useState } from 'react'
import {
  Megaphone,
  Plus,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
  AlertTriangle,
  CheckCircle2,
  FileText
} from 'lucide-react'
import toast from 'react-hot-toast'
import PageHeader from '../../components/common/PageHeader'
import StatCard from '../../components/common/StatCard'
import Button from '../../components/common/Button'
import SearchBar from '../../components/common/SearchBar'
import Select from '../../components/common/Select'
import SkeletonLoader from '../../components/common/SkeletonLoader'
import EmptyState from '../../components/common/EmptyState'
import ErrorState from '../../components/common/ErrorState'
import ConfirmationDialog from '../../components/common/ConfirmationDialog'
import AnnouncementCard from '../../components/announcements/AnnouncementCard'
import AnnouncementFormModal from '../../components/announcements/AnnouncementFormModal'
import AnnouncementDetailsModal from '../../components/announcements/AnnouncementDetailsModal'
import { useSocket } from '../../context/SocketContext'
import {
  getAnnouncements,
  getAnnouncementStats,
  createAnnouncement,
  updateAnnouncement,
  toggleAnnouncementPublish,
  deleteAnnouncement
} from '../../services/announcementService'

function AnnouncementManagement() {
  const { socket, reconnectTick } = useSocket()

  const [items, setItems] = useState([])
  const [stats, setStats] = useState({
    totalActive: 0,
    publishedCount: 0,
    unpublishedCount: 0,
    highPriorityCount: 0
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  const [search, setSearch] = useState('')
  const [priority, setPriority] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [selected, setSelected] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    let active = true
    const timer = setTimeout(async () => {
      try {
        const [listRes, statsRes] = await Promise.all([
          getAnnouncements({
            search: search.trim() || undefined,
            priority,
            status: statusFilter
          }),
          getAnnouncementStats()
        ])
        if (!active) return
        setItems(listRes.data?.items || [])
        if (statsRes.data) setStats(statsRes.data)
        setError('')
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
  }, [search, priority, statusFilter, reloadKey, reconnectTick])

  useEffect(() => {
    if (!socket) return
    const refresh = () => setReloadKey((k) => k + 1)

    socket.on('announcement:created', refresh)
    socket.on('announcement:updated', refresh)
    socket.on('announcement:published', refresh)
    socket.on('announcement:unpublished', refresh)
    socket.on('announcement:deleted', refresh)

    return () => {
      socket.off('announcement:created', refresh)
      socket.off('announcement:updated', refresh)
      socket.off('announcement:published', refresh)
      socket.off('announcement:unpublished', refresh)
      socket.off('announcement:deleted', refresh)
    }
  }, [socket])

  const handleSubmit = async (formData) => {
    if (editing) {
      await updateAnnouncement(editing._id, formData)
      toast.success('Announcement updated successfully')
    } else {
      const res = await createAnnouncement(formData)
      toast.success(res.message || 'Announcement created')
    }
    setReloadKey((k) => k + 1)
  }

  const handleTogglePublish = async (item) => {
    try {
      const res = await toggleAnnouncementPublish(item._id, !item.isPublished)
      toast.success(res.message)
      setReloadKey((k) => k + 1)
    } catch (err) {
      toast.error(
        err.response?.data?.message || 'Unable to update publication status'
      )
    }
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await deleteAnnouncement(deleteTarget._id)
      toast.success('Announcement deleted successfully')
      setDeleteTarget(null)
      setReloadKey((k) => k + 1)
    } catch (err) {
      toast.error(
        err.response?.data?.message || 'Unable to delete announcement'
      )
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Announcement Management"
        description="Create, edit, publish, unpublish, and manage canteen announcements."
        actions={
          <Button
            onClick={() => {
              setEditing(null)
              setFormOpen(true)
            }}
          >
            <Plus className="w-4 h-4" />
            Create Announcement
          </Button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Active"
          value={stats.totalActive}
          icon={Megaphone}
        />
        <StatCard
          title="Published"
          value={stats.publishedCount}
          icon={CheckCircle2}
          tone="success"
        />
        <StatCard
          title="Unpublished Drafts"
          value={stats.unpublishedCount}
          icon={FileText}
          tone="neutral"
        />
        <StatCard
          title="High Priority"
          value={stats.highPriorityCount}
          icon={AlertTriangle}
          tone="warning"
        />
      </div>

      <div className="bg-white rounded-xl border border-[#E5E7EB] p-4 grid grid-cols-1 md:grid-cols-4 gap-3">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search title or description..."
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
        <Select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          options={[
            { value: 'all', label: 'All Statuses' },
            { value: 'published', label: 'Published' },
            { value: 'unpublished', label: 'Drafts Only' }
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
          title="No announcements found"
          description="Create your first announcement or adjust your filters."
          action={
            <Button
              onClick={() => {
                setEditing(null)
                setFormOpen(true)
              }}
            >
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
              showStatus
              onView={setSelected}
              actions={
                <div className="flex items-center gap-1">
                  <Button
                    size="sm"
                    variant="ghost"
                    title={item.isPublished ? 'Unpublish' : 'Publish'}
                    onClick={() => handleTogglePublish(item)}
                  >
                    {item.isPublished ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    title="Edit"
                    onClick={() => {
                      setEditing(item)
                      setFormOpen(true)
                    }}
                  >
                    <Pencil className="w-4 h-4" />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    title="Delete"
                    className="text-[#DC2626] hover:bg-red-50"
                    onClick={() => setDeleteTarget(item)}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              }
            />
          ))}
        </div>
      )}

      <AnnouncementFormModal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        initialAnnouncement={editing}
        isAdmin
        onSubmit={handleSubmit}
      />

      <AnnouncementDetailsModal
        isOpen={Boolean(selected)}
        onClose={() => setSelected(null)}
        announcement={selected}
      />

      <ConfirmationDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Announcement"
        message={
          deleteTarget
            ? `Are you sure you want to delete "${deleteTarget.title}"? It will be removed from student and staff views.`
            : ''
        }
        confirmText="Delete"
        loading={deleting}
      />
    </div>
  )
}

export default AnnouncementManagement
