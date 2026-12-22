import { useCallback, useEffect, useState } from 'react'
import { CheckCircle2, XCircle, UtensilsCrossed } from 'lucide-react'
import toast from 'react-hot-toast'
import PageHeader from '../../components/common/PageHeader'
import StatCard from '../../components/common/StatCard'
import SearchBar from '../../components/common/SearchBar'
import Select from '../../components/common/Select'
import SkeletonLoader from '../../components/common/SkeletonLoader'
import EmptyState from '../../components/common/EmptyState'
import ErrorState from '../../components/common/ErrorState'
import StatusBadge from '../../components/common/StatusBadge'
import AvailabilityToggle from '../../components/common/AvailabilityToggle'
import {
  getMenuItems,
  getMenuStats,
  updateMenuAvailability,
  MENU_CATEGORIES
} from '../../services/menuService'
import { formatCurrency, resolveAssetUrl } from '../../utils/formatters'

function MenuAvailability() {
  const [items, setItems] = useState([])
  const [stats, setStats] = useState({
    totalActive: 0,
    availableCount: 0,
    unavailableCount: 0
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [pendingIds, setPendingIds] = useState({})

  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('all')
  const [availability, setAvailability] = useState('all')

  const fetchData = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [menuRes, statsRes] = await Promise.all([
        getMenuItems({
          search: search.trim() || undefined,
          category,
          availability,
          sort: 'name_asc',
          limit: 100
        }),
        getMenuStats()
      ])

      setItems(menuRes.data?.items || [])
      setStats(
        statsRes.data || {
          totalActive: 0,
          availableCount: 0,
          unavailableCount: 0
        }
      )
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to fetch menu availability'
      )
    } finally {
      setLoading(false)
    }
  }, [search, category, availability])

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchData()
    }, 200)
    return () => clearTimeout(timer)
  }, [fetchData])

  const handleToggle = async (item, nextAvailable) => {
    if (pendingIds[item._id]) return

    const previousAvailable = item.isAvailable
    setPendingIds((prev) => ({ ...prev, [item._id]: true }))

    try {
      const response = await updateMenuAvailability(item._id, nextAvailable)
      const updatedItem = response.data

      setItems((prev) =>
        prev.map((entry) => (entry._id === item._id ? updatedItem : entry))
      )

      setStats((prev) => ({
        ...prev,
        availableCount:
          prev.availableCount + (nextAvailable ? 1 : -1),
        unavailableCount:
          prev.unavailableCount + (nextAvailable ? -1 : 1)
      }))

      toast.success('Availability updated successfully')
    } catch (err) {
      setItems((prev) =>
        prev.map((entry) =>
          entry._id === item._id
            ? { ...entry, isAvailable: previousAvailable }
            : entry
        )
      )
      toast.error(
        err.response?.data?.message || 'Unable to update availability'
      )
    } finally {
      setPendingIds((prev) => {
        const copy = { ...prev }
        delete copy[item._id]
        return copy
      })
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Menu Availability"
        description="Toggle live item availability for students ordering at the canteen."
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          title="Active Menu Items"
          value={stats.totalActive}
          icon={UtensilsCrossed}
        />
        <StatCard
          title="Available Now"
          value={stats.availableCount}
          icon={CheckCircle2}
          tone="success"
        />
        <StatCard
          title="Unavailable"
          value={stats.unavailableCount}
          icon={XCircle}
          tone="warning"
        />
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-[#E5E7EB] p-4 grid grid-cols-1 md:grid-cols-3 gap-3">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search menu items..."
        />
        <Select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          options={[
            { value: 'all', label: 'All Categories' },
            ...MENU_CATEGORIES.map((c) => ({ value: c, label: c }))
          ]}
        />
        <Select
          value={availability}
          onChange={(e) => setAvailability(e.target.value)}
          options={[
            { value: 'all', label: 'All Statuses' },
            { value: 'available', label: 'Available Only' },
            { value: 'unavailable', label: 'Unavailable Only' }
          ]}
        />
      </div>

      {loading ? (
        <SkeletonLoader variant="table" count={6} />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchData} />
      ) : items.length === 0 ? (
        <EmptyState
          title="No menu items match your filters"
          description="Try clearing the search or filter criteria."
        />
      ) : (
        <div className="bg-white rounded-xl border border-[#E5E7EB] divide-y divide-[#E5E7EB] overflow-hidden">
          {items.map((item) => (
            <div
              key={item._id}
              className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#F8FAFC] transition"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <img
                  src={resolveAssetUrl(item.imageUrl)}
                  alt={item.name}
                  onError={(e) => {
                    e.currentTarget.style.display = 'none'
                  }}
                  className="w-14 h-14 rounded-lg object-cover border border-[#E5E7EB] bg-[#F8FAFC] shrink-0"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-semibold text-sm text-[#1F2937] truncate">
                      {item.name}
                    </h3>
                    <StatusBadge label={item.category} variant="neutral" />
                  </div>
                  <p className="text-sm font-medium text-[#64748B] mt-0.5">
                    {formatCurrency(item.price)}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                <StatusBadge
                  label={item.isAvailable ? 'Available' : 'Unavailable'}
                  variant={item.isAvailable ? 'success' : 'danger'}
                />
                <AvailabilityToggle
                  checked={item.isAvailable}
                  loading={Boolean(pendingIds[item._id])}
                  onChange={(val) => handleToggle(item, val)}
                  label={`Toggle availability for ${item.name}`}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default MenuAvailability
