import { useEffect, useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import InsightsPage from '../components/app/InsightsPage'
import { chatRequest } from '../services/chat'

export default function Settings() {
  const user = useOutletContext()
  const [saved, setSaved] = useState(null)
  const [error, setError] = useState('')
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    let active = true
    chatRequest().then(
      (data) => { if (active) setSaved({ consent: data.consent, count: data.chats.length }) },
      () => { if (active) setError('Could not load your privacy settings.') },
    )
    return () => { active = false }
  }, [])

  const deleteAll = async () => {
    setBusy(true)
    setError('')
    try {
      const result = await chatRequest('', { method: 'DELETE' })
      setSaved({ consent: false, count: 0 })
      setMessage(`Deleted ${result.deleted} chat${result.deleted === 1 ? '' : 's'} and turned history off.`)
      setConfirming(false)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <InsightsPage title="Settings" subtitle="Manage your account and privacy." requireData={false}>
      <section className="insights-card">
        <h2>Account</h2>
        <p className="settings-row"><span className="stat-label">Email</span><span>{user.email}</span></p>
        <p className="settings-row"><span className="stat-label">Account type</span><span className="chip">{user.role}</span></p>
      </section>

      <section className="insights-card">
        <h2>Privacy</h2>
        {saved === null && !error && <p className="insights-note">Loading...</p>}
        {saved && (
          <>
            <p className="settings-row">
              <span className="stat-label">Chat history storage</span>
              <span className="chip">{saved.consent ? 'On' : 'Off'}</span>
            </p>
            {saved.consent && <p className="settings-row"><span className="stat-label">Saved chats</span><span>{saved.count}</span></p>}
            <p>
              Messages, replies and analysis are stored under your account only, and are not sent to
              OpenAI. {saved.consent
                ? 'Deleting everything also turns history off.'
                : <>Turn history on from the <Link to="/app/chat">chat</Link> to see History, Mood Tracker and Analytics.</>}
            </p>
            {saved.consent && !confirming && (
              <button className="btn btn-outline settings-danger" onClick={() => { setConfirming(true); setMessage('') }}>
                Delete all chats and turn off history
              </button>
            )}
            {confirming && (
              <div className="settings-confirm" role="alertdialog" aria-label="Confirm delete all chats">
                <p><strong>Delete all {saved.count} chats?</strong> This cannot be undone.</p>
                <div className="dashboard-links">
                  <button className="btn btn-primary settings-danger-fill" onClick={deleteAll} disabled={busy}>
                    {busy ? 'Deleting...' : 'Yes, delete everything'}
                  </button>
                  <button className="btn btn-outline" onClick={() => setConfirming(false)} disabled={busy}>Cancel</button>
                </div>
              </div>
            )}
          </>
        )}
        {message && <p className="insights-note" role="status">{message}</p>}
        {error && <p className="insights-note insights-error" role="alert">{error}</p>}
      </section>

      <section className="insights-card">
        <h2>About</h2>
        <p>
          MindScope is not a clinical or emergency service. In Bahrain, call 999 in an
          emergency. See <Link to="/app/resources">Resources</Link>, the <Link to="/privacy">Privacy Policy</Link> and <Link to="/terms">Terms</Link>.
        </p>
      </section>
    </InsightsPage>
  )
}
