import { Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './contexts/AuthContext'

// Public pages
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'

// User pages
import UserLayout from './layouts/UserLayout'
import UserDashboard from './pages/user/UserDashboard'
import UserProfile from './pages/user/UserProfile'
import UserDevices from './pages/user/UserDevices'
import UserResources from './pages/user/UserResources'
import UserAccessHistory from './pages/user/UserAccessHistory'

// Admin pages
import AdminLayout from './layouts/AdminLayout'
import AdminDashboard from './pages/admin/AdminDashboard'
import AdminUsers from './pages/admin/AdminUsers'
import AdminDevices from './pages/admin/AdminDevices'
import AdminResources from './pages/admin/AdminResources'
import AdminAccessRequests from './pages/admin/AdminAccessRequests'
import AdminRiskAnalysis from './pages/admin/AdminRiskAnalysis'
import AdminSecurityEvents from './pages/admin/AdminSecurityEvents'
import AdminPolicies from './pages/admin/AdminPolicies'
import AdminSimulator from './pages/admin/AdminSimulator'

function ProtectedRoute({ children, adminOnly = false }) {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  if (adminOnly && user.role !== 'admin') return <Navigate to="/dashboard" replace />
  return children
}

function AppRoutes() {
  const { user } = useAuth()

  return (
    <Routes>
      {/* Public */}
      <Route path="/login" element={user ? <Navigate to={user.role === 'admin' ? '/admin/dashboard' : '/dashboard'} replace /> : <LoginPage />} />
      <Route path="/register" element={user ? <Navigate to="/dashboard" replace /> : <RegisterPage />} />

      {/* User routes */}
      <Route path="/" element={<ProtectedRoute><UserLayout /></ProtectedRoute>}>
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<UserDashboard />} />
        <Route path="profile" element={<UserProfile />} />
        <Route path="devices" element={<UserDevices />} />
        <Route path="resources" element={<UserResources />} />
        <Route path="access-history" element={<UserAccessHistory />} />
      </Route>

      {/* Admin routes */}
      <Route path="/admin" element={<ProtectedRoute adminOnly><AdminLayout /></ProtectedRoute>}>
        <Route index element={<Navigate to="/admin/dashboard" replace />} />
        <Route path="dashboard" element={<AdminDashboard />} />
        <Route path="users" element={<AdminUsers />} />
        <Route path="devices" element={<AdminDevices />} />
        <Route path="resources" element={<AdminResources />} />
        <Route path="access-requests" element={<AdminAccessRequests />} />
        <Route path="risk-analysis" element={<AdminRiskAnalysis />} />
        <Route path="security-events" element={<AdminSecurityEvents />} />
        <Route path="policies" element={<AdminPolicies />} />
        <Route path="simulator" element={<AdminSimulator />} />
      </Route>

      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  )
}
