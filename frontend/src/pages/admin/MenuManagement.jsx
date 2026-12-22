import { useCallback, useEffect, useState } from 'react'
import { Plus, Pencil, Trash2, UtensilsCrossed } from 'lucide-react'
import toast from 'react-hot-toast'
import PageHeader from '../../components/common/PageHeader'
import Button from '../../components/common/Button'
import SearchBar from '../../components/common/SearchBar'
import Select from '../../components/common/Select'
import DataTable from '../../components/common/DataTable'
import Pagination from '../../components/common/Pagination'
import StatusBadge from '../../components/common/StatusBadge'
import SkeletonLoader from '../../components/common/SkeletonLoader'
import EmptyState from '../../components/common/EmptyState'
import ErrorState from '../../components/common/ErrorState'
import ConfirmationDialog from '../../components/common/ConfirmationDialog'
import MenuFormModal from '../../components/menu/MenuFormModal'
import {
  getMenuItems,
  createMenuItem,
  updateMenuItem,
  deleteMenuItem,
  MENU_CATEGORIES
} from '../../services/menuService'
import { formatCurrency, formatDate, resolveAssetUrl } from '../../utils/formatters'

function MenuManagement() {
  const [items, setItems] = useState([])
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 1
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('all')
  const [availability, setAvailability] = useState('all')
  const [sort, setSort] = useState('newest')
  const [page, setPage] = useState(1)

  const [formModalOpen, setFormModalOpen] = useState(false)
  const [editingItem, setEditingItem] = useState(null)

  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const fetchMenu = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const response = await getMenuItems({
        search: search.trim() || undefined,
        category,
        availability,
        sort,
        page,
        limit: 10
      })
      setItems(response.data?.items || [])
      setPagination(
        response.data?.pagination || {
          total: 0,
          page: 1,
          limit: 10,
          totalPages: 1
        }
      )
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to fetch menu items')
    } finally {
      setLoading(false)
    }
  }, [search, category, availability, sort, page])

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchMenu()
    }, 200)
    return () => clearTimeout(timer)
  }, [fetchMenu])

  const handleOpenCreate = () => {
    setEditingItem(null)
    setFormModalOpen(true)
  }

  const handleOpenEdit = (item) => {
    setEditingItem(item)
    setFormModalOpen(true)
  }

  const handleFormSubmit = async (formData) => {
    if (editingItem) {
      await updateMenuItem(editingItem._id, formData)
      toast.success('Menu item updated successfully')
    } else {
      await createMenuItem(formData)
      toast.success('Menu item created successfully')
    }
    fetchMenu()
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await deleteMenuItem(deleteTarget._id)
      toast.success('Menu item removed successfully')
      setDeleteTarget(null)
      fetchMenu()
    } catch (err) {
      toast.error(
        err.response?.data?.message || 'Unable to remove menu item'
      )
    } finally {
      setDeleting(false)
    }
  }

  const columns = [
    {
      key: 'item',
      header: 'Item',
      render: (row) => (
        <div className="flex items-center gap-3 min-w-[200px]">
          <img
            src={resolveAssetUrl(row.imageUrl)}
            alt={row.name}
            onError={(e) => {
              e.currentTarget.style.display = 'none'
            }}
            className="w-11 h-11 rounded-lg object-cover border border-[#E5E7EB] bg-[#F8FAFC] shrink-0"
          />
          <div className="min-w-0">
            <p className="font-medium text-[#1F2937] truncate">{row.name}</p>
            <p className="text-xs text-[#64748B] truncate max-w-[240px]">
              {row.description}
            </p>
          </div>
        </div>
      )
    },
    {
      key: 'category',
      header: 'Category',
      render: (row) => <StatusBadge label={row.category} variant="neutral" />
    },
    {
      key: 'price',
      header: 'Price',
      render: (row) => (
        <span className="font-semibold text-[#1F2937]">
          {formatCurrency(row.price)}
        </span>
      )
    },
    {
      key: 'isAvailable',
      header: 'Status',
      render: (row) => (
        <StatusBadge
          label={row.isAvailable ? 'Available' : 'Unavailable'}
          variant={row.isAvailable ? 'success' : 'danger'}
        />
      )
    },
    {
      key: 'updatedAt',
      header: 'Last Updated',
      render: (row) => (
        <span className="text-xs text-[#64748B]">
          {formatDate(row.updatedAt)}
        </span>
      )
    },
    {
      key: 'actions',
      header: 'Actions',
      headerClassName: 'text-right',
      cellClassName: 'text-right',
      render: (row) => (
        <div className="inline-flex items-center justify-end gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => handleOpenEdit(row)}
          >
            <Pencil className="w-3.5 h-3.5" />
            Edit
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="text-[#DC2626] hover:bg-red-50 hover:text-[#DC2626]"
            onClick={() => setDeleteTarget(row)}
          >
            <Trash2 className="w-3.5 h-3.5" />
            Delete
          </Button>
        </div>
      )
    }
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        title="Menu Management"
        description={`Manage all canteen dishes (${pagination.total} active items).`}
        actions={
          <Button onClick={handleOpenCreate}>
            <Plus className="w-4 h-4" />
            Add Menu Item
          </Button>
        }
      />

      {/* Filters */}
      <div className="bg-white rounded-xl border border-[#E5E7EB] p-4 grid grid-cols-1 md:grid-cols-4 gap-3">
        <SearchBar
          value={search}
          onChange={(val) => {
            setSearch(val)
            setPage(1)
          }}
          placeholder="Search by item name..."
        />
        <Select
          value={category}
          onChange={(e) => {
            setCategory(e.target.value)
            setPage(1)
          }}
          options={[
            { value: 'all', label: 'All Categories' },
            ...MENU_CATEGORIES.map((c) => ({ value: c, label: c }))
          ]}
        />
        <Select
          value={availability}
          onChange={(e) => {
            setAvailability(e.target.value)
            setPage(1)
          }}
          options={[
            { value: 'all', label: 'All Availability' },
            { value: 'available', label: 'Available Only' },
            { value: 'unavailable', label: 'Unavailable Only' }
          ]}
        />
        <Select
          value={sort}
          onChange={(e) => {
            setSort(e.target.value)
            setPage(1)
          }}
          options={[
            { value: 'newest', label: 'Sort: Recently Added' },
            { value: 'name_asc', label: 'Name: A to Z' },
            { value: 'price_asc', label: 'Price: Low to High' },
            { value: 'price_desc', label: 'Price: High to Low' }
          ]}
        />
      </div>

      {/* Table */}
      {loading ? (
        <SkeletonLoader variant="table" count={6} />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchMenu} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={UtensilsCrossed}
          title="No menu items found"
          description="Add your first menu item or adjust your search filters."
          action={
            <Button onClick={handleOpenCreate}>
              <Plus className="w-4 h-4" />
              Add Menu Item
            </Button>
          }
        />
      ) : (
        <>
          <DataTable columns={columns} data={items} />
          <Pagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            total={pagination.total}
            onPageChange={setPage}
          />
        </>
      )}

      <MenuFormModal
        isOpen={formModalOpen}
        onClose={() => setFormModalOpen(false)}
        initialItem={editingItem}
        onSubmit={handleFormSubmit}
      />

      <ConfirmationDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Remove Menu Item"
        message={
          deleteTarget
            ? `Are you sure you want to remove "${deleteTarget.name}" from the active menu?`
            : ''
        }
        confirmText="Remove Item"
        loading={deleting}
      />
    </div>
  )
}

export default MenuManagement
