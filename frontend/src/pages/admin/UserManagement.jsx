import { useCallback, useEffect, useState } from 'react'
import {
  Users,
  GraduationCap,
  UserCheck,
  ShieldCheck,
  Plus,
  KeyRound,
  UserX,
  UserPlus
} from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuth } from '../../context/AuthContext'
import PageHeader from '../../components/common/PageHeader'
import Button from '../../components/common/Button'
import StatCard from '../../components/common/StatCard'
import SearchBar from '../../components/common/SearchBar'
import Select from '../../components/common/Select'
import DataTable from '../../components/common/DataTable'
import Pagination from '../../components/common/Pagination'
import StatusBadge from '../../components/common/StatusBadge'
import SkeletonLoader from '../../components/common/SkeletonLoader'
import EmptyState from '../../components/common/EmptyState'
import ErrorState from '../../components/common/ErrorState'
import ConfirmationDialog from '../../components/common/ConfirmationDialog'
import AddUserModal from '../../components/users/AddUserModal'
import ResetPasswordModal from '../../components/users/ResetPasswordModal'
import {
  getUsers,
  getUserStats,
  createUser,
  updateUserStatus,
  resetStaffPassword
} from '../../services/userService'
import { formatDate } from '../../utils/formatters'

function UserManagement() {
  const { user: currentUser } = useAuth()

  const [users, setUsers] = useState([])
  const [stats, setStats] = useState({
    totalUsers: 0,
    studentCount: 0,
    staffCount: 0,
    adminCount: 0
  })
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 1
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [search, setSearch] = useState('')
  const [role, setRole] = useState('all')
  const [status, setStatus] = useState('all')
  const [sort, setSort] = useState('newest')
  const [page, setPage] = useState(1)

  const [addModalOpen, setAddModalOpen] = useState(false)
  const [statusTarget, setStatusTarget] = useState(null)
  const [updatingStatus, setUpdatingStatus] = useState(false)
  const [resetTarget, setResetTarget] = useState(null)

  const fetchAll = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [usersRes, statsRes] = await Promise.all([
        getUsers({
          search: search.trim() || undefined,
          role,
          status,
          sort,
          page,
          limit: 10
        }),
        getUserStats()
      ])

      setUsers(usersRes.data?.users || [])
      setPagination(
        usersRes.data?.pagination || {
          total: 0,
          page: 1,
          limit: 10,
          totalPages: 1
        }
      )
      setStats(
        statsRes.data || {
          totalUsers: 0,
          studentCount: 0,
          staffCount: 0,
          adminCount: 0
        }
      )
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to fetch users')
    } finally {
      setLoading(false)
    }
  }, [search, role, status, sort, page])

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchAll()
    }, 200)
    return () => clearTimeout(timer)
  }, [fetchAll])

  const handleCreateUser = async (payload) => {
    const response = await createUser(payload)
    toast.success(response.message || 'Account created successfully')
    fetchAll()
  }

  const handleConfirmStatusChange = async () => {
    if (!statusTarget) return
    setUpdatingStatus(true)
    try {
      const nextActive = !statusTarget.isActive
      const response = await updateUserStatus(statusTarget._id, nextActive)
      toast.success(
        response.message ||
          (nextActive
            ? 'Account activated successfully'
            : 'Account deactivated successfully')
      )
      setStatusTarget(null)
      fetchAll()
    } catch (err) {
      toast.error(
        err.response?.data?.message || 'Unable to update account status'
      )
    } finally {
      setUpdatingStatus(false)
    }
  }

  const handleResetPassword = async (userId, payload) => {
    const response = await resetStaffPassword(userId, payload)
    toast.success(response.message || 'Password reset successfully')
    fetchAll()
  }

  const columns = [
    {
      key: 'name',
      header: 'User',
      render: (row) => (
        <div>
          <p className="font-medium text-[#1F2937]">{row.name}</p>
          <p className="text-xs text-[#64748B]">{row.email}</p>
        </div>
      )
    },
    {
      key: 'role',
      header: 'Role',
      render: (row) => (
        <StatusBadge
          label={row.role.charAt(0).toUpperCase() + row.role.slice(1)}
          variant={row.role === 'admin' ? 'primary' : 'neutral'}
        />
      )
    },
    {
      key: 'isActive',
      header: 'Status',
      render: (row) => (
        <div className="flex items-center gap-1.5 flex-wrap">
          <StatusBadge
            label={row.isActive ? 'Active' : 'Inactive'}
            variant={row.isActive ? 'success' : 'danger'}
          />
          {row.mustChangePassword && (
            <StatusBadge label="Temp Password" variant="warning" />
          )}
        </div>
      )
    },
    {
      key: 'createdAt',
      header: 'Created',
      render: (row) => (
        <span className="text-xs text-[#64748B]">
          {formatDate(row.createdAt)}
        </span>
      )
    },
    {
      key: 'actions',
      header: 'Actions',
      headerClassName: 'text-right',
      cellClassName: 'text-right',
      render: (row) => {
        const isSelf =
          String(row._id) === String(currentUser?.id || currentUser?._id)
        return (
          <div className="inline-flex items-center justify-end gap-2">
            {row.role === 'staff' && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setResetTarget(row)}
              >
                <KeyRound className="w-3.5 h-3.5" />
                Reset Password
              </Button>
            )}

            <Button
              variant="ghost"
              size="sm"
              disabled={isSelf && row.isActive}
              title={
                isSelf && row.isActive
                  ? 'You cannot deactivate your own account'
                  : undefined
              }
              className={
                row.isActive
                  ? 'text-[#DC2626] hover:bg-red-50 hover:text-[#DC2626]'
                  : 'text-[#16A34A] hover:bg-green-50 hover:text-[#16A34A]'
              }
              onClick={() => setStatusTarget(row)}
            >
              {row.isActive ? (
                <>
                  <UserX className="w-3.5 h-3.5" />
                  Deactivate
                </>
              ) : (
                <>
                  <UserPlus className="w-3.5 h-3.5" />
                  Activate
                </>
              )}
            </Button>
          </div>
        )
      }
    }
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        title="User Management"
        description="Manage student, staff, and administrator accounts."
        actions={
          <Button onClick={() => setAddModalOpen(true)}>
            <Plus className="w-4 h-4" />
            Add User
          </Button>
        }
      />

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Users" value={stats.totalUsers} icon={Users} />
        <StatCard
          title="Students"
          value={stats.studentCount}
          icon={GraduationCap}
          tone="neutral"
        />
        <StatCard
          title="Staff Members"
          value={stats.staffCount}
          icon={UserCheck}
          tone="success"
        />
        <StatCard
          title="Administrators"
          value={stats.adminCount}
          icon={ShieldCheck}
        />
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-[#E5E7EB] p-4 grid grid-cols-1 md:grid-cols-4 gap-3">
        <SearchBar
          value={search}
          onChange={(val) => {
            setSearch(val)
            setPage(1)
          }}
          placeholder="Search by name or email..."
        />
        <Select
          value={role}
          onChange={(e) => {
            setRole(e.target.value)
            setPage(1)
          }}
          options={[
            { value: 'all', label: 'All Roles' },
            { value: 'student', label: 'Student' },
            { value: 'staff', label: 'Staff' },
            { value: 'admin', label: 'Admin' }
          ]}
        />
        <Select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value)
            setPage(1)
          }}
          options={[
            { value: 'all', label: 'All Statuses' },
            { value: 'active', label: 'Active Only' },
            { value: 'inactive', label: 'Inactive Only' }
          ]}
        />
        <Select
          value={sort}
          onChange={(e) => {
            setSort(e.target.value)
            setPage(1)
          }}
          options={[
            { value: 'newest', label: 'Registered: Newest First' },
            { value: 'oldest', label: 'Registered: Oldest First' },
            { value: 'name_asc', label: 'Name: A to Z' }
          ]}
        />
      </div>

      {/* Table */}
      {loading ? (
        <SkeletonLoader variant="table" count={6} />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchAll} />
      ) : users.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No users found"
          description="Try adjusting your search or filter criteria."
        />
      ) : (
        <>
          <DataTable columns={columns} data={users} />
          <Pagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            total={pagination.total}
            onPageChange={setPage}
          />
        </>
      )}

      <AddUserModal
        isOpen={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        onSubmit={handleCreateUser}
      />

      <ResetPasswordModal
        isOpen={Boolean(resetTarget)}
        onClose={() => setResetTarget(null)}
        user={resetTarget}
        onConfirmReset={handleResetPassword}
      />

      <ConfirmationDialog
        isOpen={Boolean(statusTarget)}
        onClose={() => setStatusTarget(null)}
        onConfirm={handleConfirmStatusChange}
        title={
          statusTarget?.isActive ? 'Deactivate Account' : 'Activate Account'
        }
        message={
          statusTarget
            ? statusTarget.isActive
              ? `Are you sure you want to deactivate ${statusTarget.name} (${statusTarget.email})? They will no longer be able to sign in.`
              : `Activate ${statusTarget.name} (${statusTarget.email}) so they can sign in again?`
            : ''
        }
        confirmText={statusTarget?.isActive ? 'Deactivate' : 'Activate'}
        variant={statusTarget?.isActive ? 'danger' : 'warning'}
        loading={updatingStatus}
      />
    </div>
  )
}

export default UserManagement
