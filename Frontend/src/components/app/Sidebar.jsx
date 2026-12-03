import { NavLink, useNavigate } from 'react-router-dom'
import Logo from '../Logo'
import { useState } from 'react'
import { authRequest } from '../../services/auth'
import {
  IconDashboard,
  IconChat,
  IconHistory,
  IconMood,
  IconChart,
  IconBook,
  IconSettings,
  IconLogout,
  IconSidebar,
} from '../icons'
import './Sidebar.css'

const NAV = [
  { to: '/app/dashboard', label: 'Dashboard', icon: IconDashboard },
  { to: '/app/chat', label: 'Chat', icon: IconChat },
  { to: '/app/history', label: 'History', icon: IconHistory },
  { to: '/app/mood', label: 'Mood Tracker', icon: IconMood },
  { to: '/app/analytics', label: 'Analytics', icon: IconChart },
  { to: '/app/resources', label: 'Resources', icon: IconBook },
  { to: '/app/settings', label: 'Settings', icon: IconSettings },
]

const ROLE_NAV = {
  user: NAV,
  admin: [{ to: '/app/admin', label: 'Administration', icon: IconSettings }],
  professional: [{ to: '/app/professional', label: 'Professional', icon: IconChart }],
}

export default function Sidebar({ user, onHide }) {
  const navigate = useNavigate()
  const [logoutError, setLogoutError] = useState('')

  const logout = async () => {
    setLogoutError('')
    try {
      await authRequest('logout', { method: 'POST' })
      navigate('/', { replace: true })
    } catch {
      setLogoutError('Could not log out. Please try again.')
    }
  }

  return (
    <aside className="sidebar">
      <div className="sidebar-brand-row">
        <div className="sidebar-logo">
          <Logo size={32} />
        </div>
        <button className="sidebar-toggle" onClick={onHide} aria-label="Hide sidebar" title="Hide sidebar">
          <IconSidebar size={20} />
        </button>
      </div>

      <nav className="sidebar-nav" aria-label="Application navigation">
        {ROLE_NAV[user.role].map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            aria-label={item.label}
            title={item.label}
            className={({ isActive }) => `side-link ${isActive ? 'active' : ''}`}
          >
            <item.icon size={20} />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      {logoutError && <p className="side-error" role="alert">{logoutError}</p>}
      <button className="side-link side-logout" onClick={logout} aria-label="Log out" title="Log out">
        <IconLogout size={20} />
        <span>Log out</span>
      </button>
    </aside>
  )
}
