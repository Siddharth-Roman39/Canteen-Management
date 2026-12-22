import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'

import { AuthProvider, useAuth } from './context/AuthContext'
import { CartProvider } from './context/CartContext'
import { SocketProvider } from './context/SocketContext'
import ProtectedRoute from './components/ProtectedRoute'
import DashboardLayout from './layouts/DashboardLayout'
import LoadingSpinner from './components/common/LoadingSpinner'

import Login from './pages/auth/Login'
import Register from './pages/auth/Register'
import ChangePassword from './pages/auth/ChangePassword'

import StudentDashboard from './pages/student/StudentDashboard'
import StudentMenu from './pages/student/StudentMenu'
import Cart from './pages/student/Cart'
import Checkout from './pages/student/Checkout'
import Payment from './pages/student/Payment'
import MyOrders from './pages/student/MyOrders'
import StudentFeedback from './pages/student/Feedback'
import StudentAnnouncements from './pages/student/Announcements'

import StaffDashboard from './pages/staff/StaffDashboard'
import StaffOrders from './pages/staff/Orders'
import StaffAnnouncements from './pages/staff/Announcements'

import AdminDashboard from './pages/admin/AdminDashboard'
import MenuManagement from './pages/admin/MenuManagement'
import UserManagement from './pages/admin/UserManagement'
import OrderManagement from './pages/admin/OrderManagement'
import AnnouncementManagement from './pages/admin/AnnouncementManagement'
import Analytics from './pages/admin/Analytics'

import MenuAvailability from './pages/shared/MenuAvailability'
import FeedbackManagement from './pages/shared/FeedbackManagement'

// Prevent logged-in users from opening login/register
function PublicRoute({ children }) {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC]">
        <LoadingSpinner size="lg" label="Loading..." />
      </div>
    )
  }

  if (user) {
    if (user.mustChangePassword) {
      return <Navigate to="/change-password" replace />
    }
    return <Navigate to={`/${user.role}/dashboard`} replace />
  }

  return children
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <SocketProvider>
          <CartProvider>
            <Toaster position="top-right" />

            <Routes>
              {/* Default Route */}
              <Route path="/" element={<Navigate to="/login" replace />} />

              {/* Public Routes */}
              <Route
                path="/login"
                element={
                  <PublicRoute>
                    <Login />
                  </PublicRoute>
                }
              />

              <Route
                path="/register"
                element={
                  <PublicRoute>
                    <Register />
                  </PublicRoute>
                }
              />

              {/* Protected Password Change Route */}
              <Route
                element={
                  <ProtectedRoute
                    allowedRoles={['student', 'staff', 'admin']}
                    allowPasswordChangePage
                  />
                }
              >
                <Route path="/change-password" element={<ChangePassword />} />
              </Route>

              {/* Student Routes */}
              <Route element={<ProtectedRoute allowedRoles={['student']} />}>
                <Route element={<DashboardLayout />}>
                  <Route
                    path="/student/dashboard"
                    element={<StudentDashboard />}
                  />
                  <Route path="/student/menu" element={<StudentMenu />} />
                  <Route path="/student/cart" element={<Cart />} />
                  <Route path="/student/checkout" element={<Checkout />} />
                  <Route path="/student/payment" element={<Payment />} />
                  <Route path="/student/orders" element={<MyOrders />} />
                  <Route
                    path="/student/feedback"
                    element={<StudentFeedback />}
                  />
                  <Route
                    path="/student/announcements"
                    element={<StudentAnnouncements />}
                  />
                </Route>
              </Route>

              {/* Staff Routes */}
              <Route element={<ProtectedRoute allowedRoles={['staff']} />}>
                <Route element={<DashboardLayout />}>
                  <Route path="/staff/dashboard" element={<StaffDashboard />} />
                  <Route path="/staff/orders" element={<StaffOrders />} />
                  <Route
                    path="/staff/menu-availability"
                    element={<MenuAvailability />}
                  />
                  <Route
                    path="/staff/feedback"
                    element={<FeedbackManagement />}
                  />
                  <Route
                    path="/staff/announcements"
                    element={<StaffAnnouncements />}
                  />
                </Route>
              </Route>

              {/* Admin Routes */}
              <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
                <Route element={<DashboardLayout />}>
                  <Route path="/admin/dashboard" element={<AdminDashboard />} />
                  <Route path="/admin/orders" element={<OrderManagement />} />
                  <Route path="/admin/menu" element={<MenuManagement />} />
                  <Route
                    path="/admin/menu-availability"
                    element={<MenuAvailability />}
                  />
                  <Route path="/admin/users" element={<UserManagement />} />
                  <Route
                    path="/admin/feedback"
                    element={<FeedbackManagement />}
                  />
                  <Route
                    path="/admin/announcements"
                    element={<AnnouncementManagement />}
                  />
                  <Route path="/admin/analytics" element={<Analytics />} />
                </Route>
              </Route>

              {/* Invalid URL */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </CartProvider>
        </SocketProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
