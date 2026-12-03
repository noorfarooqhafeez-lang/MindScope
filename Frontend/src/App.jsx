import { BrowserRouter, Routes, Route, Navigate, useOutletContext } from 'react-router-dom'
import Home from './pages/Home'
import Login from './pages/Login'
import ProtectedRoute from './components/app/ProtectedRoute'
import Chat from './pages/Chat'
import ComingSoon from './pages/ComingSoon'
import MoodTracker from './pages/MoodTracker'
import Analytics from './pages/Analytics'
import Dashboard from './pages/Dashboard'
import Resources from './pages/Resources'
import Settings from './pages/Settings'
import {
  IconChart,
  IconSettings,
} from './components/icons'

function RoleHome() {
  const user = useOutletContext()
  const paths = { user: '/app/chat', admin: '/app/admin', professional: '/app/professional' }
  return <Navigate to={paths[user.role]} replace />
}

function RoleRoute({ role, children }) {
  const user = useOutletContext()
  return user.role === role ? children : <Navigate to="/app" replace />
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<Home page="about" />} />
        <Route path="/features" element={<Home page="features" />} />
        <Route path="/resources" element={<Home page="resources" />} />
        <Route path="/contact" element={<Home page="contact" />} />
        <Route path="/privacy" element={<Home page="privacy" />} />
        <Route path="/terms" element={<Home page="terms" />} />
        <Route path="/login" element={<Login key="login" />} />
        <Route path="/signup" element={<Login key="signup" signup />} />

        <Route path="/app" element={<ProtectedRoute />}>
          <Route index element={<RoleHome />} />
          <Route element={<RoleRoute role="user"><Chat /></RoleRoute>}>
            <Route path="chat" element={null} />
            <Route path="history" element={null} />
          </Route>
          <Route path="admin" element={<RoleRoute role="admin"><ComingSoon title="Administration" icon={IconSettings} showChat={false} description="User management and anonymized analytics are not available yet." /></RoleRoute>} />
          <Route path="professional" element={<RoleRoute role="professional"><ComingSoon title="Professional workspace" icon={IconChart} showChat={false} description="User progress will only be accessible with explicit consent and professional assignment. This feature is not available yet." /></RoleRoute>} />
          <Route path="dashboard" element={<RoleRoute role="user"><Dashboard /></RoleRoute>} />
          <Route path="mood" element={<RoleRoute role="user"><MoodTracker /></RoleRoute>} />
          <Route path="analytics" element={<RoleRoute role="user"><Analytics /></RoleRoute>} />
          <Route path="resources" element={<RoleRoute role="user"><Resources /></RoleRoute>} />
                    <Route path="settings" element={<RoleRoute role="user"><Settings /></RoleRoute>} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
