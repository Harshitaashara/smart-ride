import { NavLink, Outlet, useNavigate, Link } from 'react-router-dom'
import Icon from './Icon.jsx'
import { useAuth } from '../context/useAuth.js'
import { Avatar } from './ui.jsx'
import { initials } from '../api.js'

const nav = {
  user: [
    { to: '/user', label: 'Dashboard', icon: 'dashboard', end: true },
    { to: '/user/tracking', label: 'Live Tracking', icon: 'pin' },
    { to: '/user/emergency', label: 'Emergency SOS', icon: 'alert' },
    { to: '/user/schedule', label: 'My Schedule', icon: 'calendar' },
    { to: '/user/plans', label: 'Plans & Subscribe', icon: 'card' },
    { to: '/user/payments', label: 'Payments & Invoices', icon: 'wallet' },
    { to: '/user/profile', label: 'My Profile', icon: 'user' },
    { to: '/user/complaints', label: 'Complaints', icon: 'bell' },
  ],
  driver: [
    { to: '/driver', label: 'Dashboard', icon: 'dashboard', end: true },
    { to: '/driver/tracking', label: 'Live Tracking', icon: 'pin' },
    { to: '/driver/route', label: 'My Route', icon: 'route' },
    { to: '/driver/attendance', label: 'Attendance', icon: 'calendar' },
    { to: '/driver/earnings', label: 'Earnings', icon: 'wallet' },
    { to: '/driver/onboarding', label: 'Onboarding', icon: 'doc' },
  ],
  admin: [
    { to: '/admin', label: 'Dashboard', icon: 'dashboard', end: true },
    { to: '/admin/sos', label: 'SOS Alerts', icon: 'alert' },
    { to: '/admin/users', label: 'Users', icon: 'users' },
    { to: '/admin/drivers', label: 'Drivers', icon: 'car' },
    { to: '/admin/routes', label: 'Routes', icon: 'route' },
    { to: '/admin/plans', label: 'Plans & Pricing', icon: 'card' },
    { to: '/admin/complaints', label: 'Complaints', icon: 'bell' },
    { to: '/admin/payouts', label: 'Payouts', icon: 'wallet' },
  ],
}

const roleNames = { user: 'Rider', driver: 'Driver Partner', admin: 'Administrator' }

export default function Layout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  if (!user) return null
  const items = nav[user.role] || []

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Link to="/" className="sidebar-brand">
          <Icon name="bus" size={24} />
          Smart Ride
        </Link>
        <nav className="sidebar-nav">
          <div className="nav-section">{roleNames[user.role]} portal</div>
          {items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
            >
              <Icon name={item.icon} size={18} />
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-footer">
          {user.role === 'admin' && <div className="mb">Smart Ride admin console</div>}
          <button className="btn btn-ghost btn-sm" onClick={handleLogout} style={{ color: '#c7d4f0', paddingLeft: 2 }}>
            <Icon name="logout" size={16} /> Sign out
          </button>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <h1>{roleNames[user.role]}</h1>
          <div className="row">
            <span className="small muted" style={{ display: 'none' }}></span>
            <Avatar name={user.name} />
            <div>
              <div style={{ fontWeight: 700, fontSize: 14 }}>{user.name}</div>
              <div className="small muted" style={{ fontSize: 12 }}>{initials(user.email)} {user.email}</div>
            </div>
          </div>
        </header>
        <main className="page">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
