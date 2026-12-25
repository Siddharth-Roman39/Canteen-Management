import { lazy, Suspense } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'

import { AuthProvider, useAuth } from './context/AuthContext'
import { CartProvider } from './context/CartContext'
import { SocketProvider } from './context/SocketContext'
import ProtectedRoute from './components/ProtectedRoute'
import DashboardLayout from './layouts/DashboardLayout'
import LoadingSpinner from './components/common/LoadingSpinner'

const Login = lazy(() => import('./pages/auth/Login'))
const Register = lazy(() => import('./pages/auth/Register'))
const ChangePassword = lazy(() => import('./pages/auth/ChangePassword'))

const StudentDashboard = lazy(() => import('./pages/student/StudentDashboard'))
const StudentMenu = lazy(() => import('./pages/student/StudentMenu'))
const Cart = lazy(() => import('./pages/student/Cart'))
const Checkout = lazy(() => import('./pages/student/Checkout'))
const Payment = lazy(() => import('./pages/student/Payment'))
const MyOrders = lazy(() => import('./pages/student/MyOrders'))
const StudentFeedback = lazy(() => import('./pages/student/Feedback'))
const StudentAnnouncements = lazy(() => import('./pages/student/Announcements'))

const StaffDashboard = lazy(() => import('./pages/staff/StaffDashboard'))
const StaffOrders = lazy(() => import('./pages/staff/Orders'))
const StaffAnnouncements = lazy(() => import('./pages/staff/Announcements'))

const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'))
const MenuManagement = lazy(() => import('./pages/admin/MenuManagement'))
const UserManagement = lazy(() => import('./pages/admin/UserManagement'))
const OrderManagement = lazy(() => import('./pages/admin/OrderManagement'))
const AnnouncementManagement = lazy(() =>
  import('./pages/admin/AnnouncementManagement')
)
const Analytics = lazy(() => import('./pages/admin/Analytics'))

const MenuAvailability = lazy(() => import('./pages/shared/MenuAvailability'))
const FeedbackManagement = lazy(() => import('./pages/shared/FeedbackManagement'))

function PageFallback() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <LoadingSpinner size="lg" label="Loading page..." />
    </div>
  )
}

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

            <Suspense fallback={<PageFallback />}>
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
            </Suspense>
          </CartProvider>
        </SocketProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
