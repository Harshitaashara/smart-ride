import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './context/useAuth.js'
import Layout from './components/Layout.jsx'
import Landing from './pages/Landing.jsx'
import Login from './pages/Login.jsx'
import Signup from './pages/Signup.jsx'
import UserDashboard from './pages/user/Dashboard.jsx'
import UserProfile from './pages/user/Profile.jsx'
import UserPlans from './pages/user/Plans.jsx'
import UserSchedule from './pages/user/Schedule.jsx'
import UserPayments from './pages/user/Payments.jsx'
import UserComplaints from './pages/user/Complaints.jsx'
import UserTracking from './pages/user/Tracking.jsx'
import UserEmergency from './pages/user/Emergency.jsx'
import DriverDashboard from './pages/driver/Dashboard.jsx'
import DriverRoute from './pages/driver/Route.jsx'
import DriverAttendance from './pages/driver/Attendance.jsx'
import DriverEarnings from './pages/driver/Earnings.jsx'
import DriverOnboarding from './pages/driver/Onboarding.jsx'
import DriverTracking from './pages/driver/Tracking.jsx'
import AdminDashboard from './pages/admin/Dashboard.jsx'
import AdminUsers from './pages/admin/Users.jsx'
import AdminDrivers from './pages/admin/Drivers.jsx'
import AdminRoutes from './pages/admin/Routes.jsx'
import AdminPlans from './pages/admin/Plans.jsx'
import AdminComplaints from './pages/admin/Complaints.jsx'
import AdminPayouts from './pages/admin/Payouts.jsx'
import AdminSos from './pages/admin/Sos.jsx'

function RequireRole({ role, children }) {
  const { user, loading } = useAuth()
  if (loading) return null
  if (!user) return <Navigate to="/login" replace />
  if (user.role !== role) return <Navigate to={`/${user.role}`} replace />
  return children
}

export default function App() {
  const { user } = useAuth()

  return (
    <Routes>
      <Route path="/" element={user ? <Navigate to={`/${user.role}`} replace /> : <Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />

      <Route
        path="/user/*"
        element={
          <RequireRole role="user">
            <Layout />
          </RequireRole>
        }
      >
        <Route index element={<UserDashboard />} />
        <Route path="profile" element={<UserProfile />} />
        <Route path="plans" element={<UserPlans />} />
        <Route path="schedule" element={<UserSchedule />} />
        <Route path="payments" element={<UserPayments />} />
        <Route path="complaints" element={<UserComplaints />} />
        <Route path="tracking" element={<UserTracking />} />
        <Route path="emergency" element={<UserEmergency />} />
      </Route>

      <Route
        path="/driver/*"
        element={
          <RequireRole role="driver">
            <Layout />
          </RequireRole>
        }
      >
        <Route index element={<DriverDashboard />} />
        <Route path="route" element={<DriverRoute />} />
        <Route path="attendance" element={<DriverAttendance />} />
        <Route path="earnings" element={<DriverEarnings />} />
        <Route path="onboarding" element={<DriverOnboarding />} />
        <Route path="tracking" element={<DriverTracking />} />
      </Route>

      <Route
        path="/admin/*"
        element={
          <RequireRole role="admin">
            <Layout />
          </RequireRole>
        }
      >
        <Route index element={<AdminDashboard />} />
        <Route path="sos" element={<AdminSos />} />
        <Route path="users" element={<AdminUsers />} />
        <Route path="drivers" element={<AdminDrivers />} />
        <Route path="routes" element={<AdminRoutes />} />
        <Route path="plans" element={<AdminPlans />} />
        <Route path="complaints" element={<AdminComplaints />} />
        <Route path="payouts" element={<AdminPayouts />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
