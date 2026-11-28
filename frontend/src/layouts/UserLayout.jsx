import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import {
  Shield, LayoutDashboard, User, Monitor, Database,
  History, LogOut, ChevronRight
} from 'lucide-react'

const navItems = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/profile', icon: User, label: 'My Profile' },
  { to: '/devices', icon: Monitor, label: 'My Devices' },
  { to: '/resources', icon: Database, label: 'Resources' },
  { to: '/access-history', icon: History, label: 'Access History' },
]

export default function UserLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-logo">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              width: 32, height: 32, background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)',
              borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center'
            }}>
              <Shield size={18} color="white" />
            </div>
            <div>
              <div className="logo-title">ZeroTrust</div>
              <div className="logo-sub">Access Control</div>
            </div>
          </div>
        </div>

        <nav className="sidebar-nav">
          <div className="nav-section-label">Navigation</div>
          {navItems.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
            >
              <Icon size={16} />
              {label}
            </NavLink>
          ))}
        </nav>

        <div style={{ padding: '12px 8px', borderTop: '1px solid var(--border-primary)' }}>
          <div style={{ padding: '8px 12px', marginBottom: 4 }}>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Signed in as</div>
            <div style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-primary)' }}>{user?.username}</div>
            <div style={{ fontSize: '0.7rem', color: 'var(--accent-blue-light)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>{user?.role}</div>
          </div>
          <button className="nav-item" onClick={handleLogout} style={{ width: '100%', background: 'none', cursor: 'pointer', color: 'var(--status-deny)' }}>
            <LogOut size={16} />
            Sign Out
          </button>
        </div>
      </aside>

      <main className="main-content">
        <div className="topbar">
          <div className="topbar-title">Zero Trust Access Control System</div>
          <div className="topbar-user">
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>User Portal</div>
            <div className="topbar-avatar">{user?.username?.[0]?.toUpperCase()}</div>
          </div>
        </div>
        <div className="page-content">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
