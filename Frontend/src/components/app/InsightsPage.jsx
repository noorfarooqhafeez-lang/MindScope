import { Link } from 'react-router-dom'
import './InsightsPage.css'

export default function InsightsPage({ title, subtitle, state, requireData = true, children }) {
  let body = children
  if (!requireData) body = children
  else if (state.loading) body = <p className="insights-note">Loading...</p>
  else if (state.error) body = <p className="insights-note insights-error" role="alert">{state.error}</p>
  else if (state.consent === false) {
    body = (
      <p className="insights-note">
        Chat history storage is turned off, so there is nothing to show yet.{' '}
        <Link to="/app/chat">Open the chat</Link> to enable it.
      </p>
    )
  } else if (state.entries.length === 0) {
    body = (
      <p className="insights-note">
        No conversations analyzed yet. <Link to="/app/chat">Start a chat</Link> and this page will fill in.
      </p>
    )
  }

  return (
    <div className="insights">
      <header className="insights-header">
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </header>
      {body}
    </div>
  )
}
