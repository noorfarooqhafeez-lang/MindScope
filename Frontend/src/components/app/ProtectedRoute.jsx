import { useEffect, useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { authRequest } from '../../services/auth'
import AppLayout from './AppLayout'

export default function ProtectedRoute() {
  const [session, setSession] = useState(null)
  const { pathname } = useLocation()

  useEffect(() => {
    let active = true
    authRequest('me').then(
      (user) => { if (active) setSession({ pathname, user }) },
      (error) => { if (active) setSession({ pathname, error: error.status }) },
    )
    return () => { active = false }
  }, [pathname])

  if (!session || (session.error && session.pathname !== pathname)) return <main className="auth">Checking your session...</main>
  if (session.error === 401) return <Navigate to="/login" replace />
  if (session.error) {
    return <main className="auth"><p>Unable to check your session. Please try again later.</p><Link to="/">Back to home</Link></main>
  }
  return <AppLayout user={session.user} />
}
