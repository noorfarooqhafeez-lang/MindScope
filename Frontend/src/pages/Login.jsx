import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Logo from '../components/Logo'
import { IconMail, IconLock, IconPhone, IconEye, IconEyeOff, IconShieldCheck } from '../components/icons'
import { authRequest } from '../services/auth'
import './Auth.css'

export default function Login({ signup = false }) {
  const [showPassword, setShowPassword] = useState(false)
  const [form, setForm] = useState({ email: '', phone: '', emergencyContactName: '', emergencyContactPhone: '', password: '', confirmPassword: '' })
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const navigate = useNavigate()

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    if (signup && form.password !== form.confirmPassword) {
      setError('Passwords do not match.')
      return
    }
    setSubmitting(true)
    try {
      const body = { email: form.email, password: form.password }
      if (signup) {
        body.phone = form.phone
        body.emergency_contact_name = form.emergencyContactName
        body.emergency_contact_phone = form.emergencyContactPhone
      }
      await authRequest(signup ? 'signup' : 'login', {
        method: 'POST',
        body: JSON.stringify(body),
      })
      navigate('/app', { replace: true })
    } catch (err) {
      setError(err.status === 422 ? 'Please check your details and try again.' : err.message || 'Unable to connect. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className={`auth ${signup ? 'auth-signup' : ''}`}>
      <div className="auth-blob auth-blob-1" />
      <div className="auth-blob auth-blob-2" />
      <div className="auth-card">
        <Link to="/" className="auth-logo"><Logo size={42} /></Link>
        <h1>{signup ? 'Create your account' : 'Welcome back'}</h1>
        <p className="auth-sub">
          {signup
            ? 'Start your journey with MindScope.'
            : 'Sign in to continue your journey to better mental well-being.'}
        </p>

        <nav className="auth-tabs" aria-label="Account access">
          <Link className={!signup ? 'active' : ''} to="/login" aria-current={!signup ? 'page' : undefined}>Login</Link>
          <Link className={signup ? 'active' : ''} to="/signup" aria-current={signup ? 'page' : undefined}>Sign Up</Link>
        </nav>

        <form onSubmit={submit} className="auth-form">
          <label className="auth-field">
            <span>Email address</span>
            <div className="auth-input">
              <IconMail size={18} />
              <input type="email" required autoComplete="email" placeholder="you@example.com"
                value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
          </label>

          {signup && (
            <>
            <label className="auth-field">
              <span>Phone number</span>
              <div className="auth-input">
                <IconPhone size={18} />
                <input type="tel" required minLength={7} maxLength={30} autoComplete="tel"
                  placeholder="+973 1234 5678" value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </div>
            </label>
            <label className="auth-field">
              <span>Emergency name</span>
              <div className="auth-input">
                <input type="text" required maxLength={100} placeholder="Contact name" aria-label="Emergency contact name"
                  value={form.emergencyContactName}
                  onChange={(e) => setForm({ ...form, emergencyContactName: e.target.value })} />
              </div>
            </label>
            <label className="auth-field">
              <span>Emergency phone</span>
              <div className="auth-input">
                <IconPhone size={18} />
                <input type="tel" required minLength={7} maxLength={30} placeholder="Contact phone number" aria-label="Emergency contact phone number"
                  value={form.emergencyContactPhone}
                  onChange={(e) => setForm({ ...form, emergencyContactPhone: e.target.value })} />
              </div>
            </label>
            </>
          )}

          <label className="auth-field">
            <span>Password</span>
            <div className="auth-input">
              <IconLock size={18} />
              <input type={showPassword ? 'text' : 'password'} required minLength={signup ? 8 : 1}
                maxLength={128} autoComplete={signup ? 'new-password' : 'current-password'}
                placeholder={signup ? 'Minimum 8 characters' : 'Your password'}
                value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
              <button type="button" className="auth-eye"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword((v) => !v)}>
                {showPassword ? <IconEyeOff size={18} /> : <IconEye size={18} />}
              </button>
            </div>
          </label>

          {signup && (
            <label className="auth-field">
              <span>Re-enter password</span>
              <div className="auth-input">
                <IconLock size={18} />
                <input type={showPassword ? 'text' : 'password'} required minLength={8} maxLength={128}
                  autoComplete="new-password" placeholder="Re-enter your password"
                  value={form.confirmPassword}
                  onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })} />
              </div>
            </label>
          )}

          {signup && <p className="auth-contact-note">Emergency contacts are saved but are not automatically called or notified.</p>}
          {error && <p className="auth-error" role="alert">{error}</p>}
          <button type="submit" className="btn btn-primary auth-submit" disabled={submitting}>
            {submitting ? 'Please wait...' : signup ? 'Create Account' : 'Sign In'}
          </button>
        </form>

        <p className="auth-privacy">
          <IconShieldCheck size={15} />
          Your password is securely hashed.
        </p>
      </div>
      <Link to="/" className="auth-back">← Back to home</Link>
    </div>
  )
}
