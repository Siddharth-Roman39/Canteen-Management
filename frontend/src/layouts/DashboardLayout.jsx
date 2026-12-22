import { useState, useRef, useEffect } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  UtensilsCrossed,
  ShoppingCart,
  ClipboardList,
  MessageSquare,
  Megaphone,
  ToggleLeft,
  Users,
  BarChart3,
  LogOut,
  Menu,
  X,
  Utensils,
  ChevronDown,
  KeyRound
} from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'

const NAV_BY_ROLE = {
  student: [
    { label: 'Dashboard', to: '/student/dashboard', icon: LayoutDashboard },
    { label: 'Menu', to: '/student/menu', icon: UtensilsCrossed },
    { label: 'Cart', to: '/student/cart', icon: ShoppingCart },
    { label: 'My Orders', to: '/student/orders', icon: ClipboardList },
    { label: 'Feedback', to: '/student/feedback', icon: MessageSquare },
    { label: 'Announcements', to: '/student/announcements', icon: Megaphone }
  ],
  staff: [
    { label: 'Dashboard', to: '/staff/dashboard', icon: LayoutDashboard },
    { label: 'Orders', to: '/staff/orders', icon: ClipboardList },
    {
      label: 'Menu Availability',
      to: '/staff/menu-availability',
      icon: ToggleLeft
    },
    { label: 'Feedback', to: '/staff/feedback', icon: MessageSquare },
    { label: 'Announcements', to: '/staff/announcements', icon: Megaphone }
  ],
  admin: [
    { label: 'Dashboard', to: '/admin/dashboard', icon: LayoutDashboard },
    { label: 'Orders', to: '/admin/orders', icon: ClipboardList },
    { label: 'Menu Management', to: '/admin/menu', icon: UtensilsCrossed },
    {
      label: 'Menu Availability',
      to: '/admin/menu-availability',
      icon: ToggleLeft
    },
    { label: 'User Management', to: '/admin/users', icon: Users },
    {
      label: 'Feedback Management',
      to: '/admin/feedback',
      icon: MessageSquare
    },
    {
      label: 'Announcement Management',
      to: '/admin/announcements',
      icon: Megaphone
    },
    { label: 'Analytics', to: '/admin/analytics', icon: BarChart3 }
  ]
}

const ROLE_LABELS = {
  student: 'Student',
  staff: 'Staff',
  admin: 'Administrator'
}

function DashboardLayout() {
  const { user, logout } = useAuth()
  const { totalQuantity } = useCart()
  const navigate = useNavigate()
  const location = useLocation()

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const dropdownRef = useRef(null)

  const navItems = NAV_BY_ROLE[user?.role] || []

  const currentNav = navItems.find((item) =>
    location.pathname.startsWith(item.to)
  )
  const pageTitle = currentNav?.label || 'Dashboard'

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleLogout = () => {
    logout()
    toast.success('Logged out successfully')
    navigate('/login', { replace: true })
  }

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-[#E5E7EB]">
      {/* Brand */}
      <div className="h-16 px-5 flex items-center justify-between border-b border-[#E5E7EB] shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-[#D32F2F] text-white flex items-center justify-center shrink-0">
            <Utensils className="w-5 h-5" />
          </div>
          <div className="leading-tight">
            <p className="font-bold text-sm text-[#1F2937]">Campus Canteen</p>
            <p className="text-[11px] text-[#64748B]">Management System</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Close navigation menu"
          className="lg:hidden p-1.5 rounded-lg text-[#64748B] hover:bg-[#F1F5F9]"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition ${
                  isActive
                    ? 'bg-red-50 text-[#D32F2F]'
                    : 'text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#1F2937]'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate flex-1">{item.label}</span>
              {user?.role === 'student' &&
                item.to === '/student/cart' &&
                totalQuantity > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#D32F2F] text-white">
                    {totalQuantity}
                  </span>
                )}
            </NavLink>
          )
        })}
      </nav>

      {/* User Footer */}
      <div className="p-3 border-t border-[#E5E7EB] space-y-2 shrink-0">
        <div className="px-3 py-2 rounded-lg bg-[#F8FAFC] border border-[#E5E7EB]">
          <p className="text-sm font-semibold text-[#1F2937] truncate">
            {user?.name}
          </p>
          <p className="text-xs text-[#64748B] truncate">{user?.email}</p>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium text-[#DC2626] hover:bg-red-50 transition"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 fixed inset-y-0 left-0 z-30">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 lg:hidden bg-black/50"
          onClick={() => setMobileMenuOpen(false)}
        >
          <aside
            className="w-72 max-w-[85vw] h-full"
            onClick={(e) => e.stopPropagation()}
          >
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Navbar */}
        <header className="h-16 bg-white border-b border-[#E5E7EB] px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-lg text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#1F2937]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h2 className="text-base sm:text-lg font-semibold text-[#1F2937] truncate">
              {pageTitle}
            </h2>
          </div>

          {/* Profile Dropdown */}
          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setDropdownOpen((prev) => !prev)}
              className="flex items-center gap-2.5 px-3 py-1.5 rounded-lg border border-[#E5E7EB] bg-white hover:bg-[#F8FAFC] transition"
            >
              <div className="w-7 h-7 rounded-full bg-red-50 text-[#D32F2F] font-semibold text-xs flex items-center justify-center shrink-0">
                {user?.name?.charAt(0)?.toUpperCase() || 'U'}
              </div>
              <div className="hidden sm:block text-left leading-tight">
                <p className="text-sm font-medium text-[#1F2937] max-w-[140px] truncate">
                  {user?.name}
                </p>
                <p className="text-[11px] text-[#64748B]">
                  {ROLE_LABELS[user?.role] || user?.role}
                </p>
              </div>
              <ChevronDown className="w-4 h-4 text-[#64748B]" />
            </button>

            {dropdownOpen && (
              <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl border border-[#E5E7EB] shadow-lg py-1.5 z-30">
                <div className="px-4 py-2 border-b border-[#E5E7EB]">
                  <p className="text-sm font-semibold text-[#1F2937] truncate">
                    {user?.name}
                  </p>
                  <p className="text-xs text-[#64748B] truncate">
                    {user?.email}
                  </p>
                  <span className="inline-block mt-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-red-50 text-[#D32F2F]">
                    {ROLE_LABELS[user?.role] || user?.role}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setDropdownOpen(false)
                    navigate('/change-password')
                  }}
                  className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-[#1F2937] hover:bg-[#F8FAFC] transition"
                >
                  <KeyRound className="w-4 h-4 text-[#64748B]" />
                  Change Password
                </button>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-[#DC2626] hover:bg-red-50 transition"
                >
                  <LogOut className="w-4 h-4" />
                  Logout
                </button>
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

export default DashboardLayout
