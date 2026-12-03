import { Outlet } from 'react-router-dom'
import { useState } from 'react'
import Sidebar from './Sidebar'
import { IconSidebar } from '../icons'
import './AppLayout.css'

export default function AppLayout({ user }) {
  const [sidebarVisible, setSidebarVisible] = useState(true)

  return (
    <div className={`app-shell ${sidebarVisible ? '' : 'sidebar-hidden'}`}>
      {sidebarVisible ? (
        <Sidebar user={user} onHide={() => setSidebarVisible(false)} />
      ) : (
        <button className="sidebar-show" onClick={() => setSidebarVisible(true)}
          aria-label="Show sidebar" title="Show sidebar">
          <IconSidebar size={20} />
        </button>
      )}
      <main className="app-main">
        <Outlet context={user} />
      </main>
    </div>
  )
}
