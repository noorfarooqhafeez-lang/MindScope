import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import InsightsPage from '../components/app/InsightsPage'
import { EmotionFace } from '../components/app/AnalysisPanel'
import { chatRequest } from '../services/chat'
import { countBy, dayKey, lastDays, useInsights } from '../services/insights'

function useRecentChats() {
  const [chats, setChats] = useState([])
  useEffect(() => {
    let active = true
    chatRequest().then((data) => { if (active) setChats(data.chats.slice(0, 5)) }, () => {})
    return () => { active = false }
  }, [])
  return chats
}

export default function Dashboard() {
  const state = useInsights()
  const recentChats = useRecentChats()
  const entries = state.entries.filter((entry) => entry.emotion)
  const latest = entries.at(-1)
  const perDay = Object.fromEntries(countBy(entries, (e) => dayKey(e.created_at)))
  const days = lastDays(7)
  const maxDay = Math.max(1, ...days.map((d) => perDay[dayKey(d)] ?? 0))
  const elevated = entries.filter((e) => e.risk === 'Moderate' || e.risk === 'High').length
  const topEmotion = countBy(entries, (e) => e.emotion)[0]?.[0]

  return (
    <InsightsPage title="Dashboard" subtitle="A quick overview of how you have been feeling."
      state={{ ...state, entries }}>
      {latest && (
        <>
          <div className="insights-grid">
            <div className="insights-card">
              <span className="stat-label">Latest mood</span>
              <div className="mood-current">
                <EmotionFace emotion={latest.emotion} size={52} />
                <span className="stat-value">{latest.emotion}</span>
              </div>
            </div>
            <div className="insights-card"><span className="stat-label">Messages analyzed</span><span className="stat-value">{entries.length}</span></div>
            <div className="insights-card"><span className="stat-label">Most common emotion</span><span className="stat-value">{topEmotion}</span></div>
            <div className="insights-card"><span className="stat-label">Moderate or high risk</span><span className="stat-value">{elevated}</span></div>
          </div>

          <section className="insights-card">
            <h2>Activity this week</h2>
            <div className="activity">
              {days.map((d) => {
                const count = perDay[dayKey(d)] ?? 0
                return (
                  <div className="activity-col" key={dayKey(d)}>
                    <span>{count}</span>
                    <div className="activity-bar" style={{ height: `${(count / maxDay) * 80}%` }} />
                    <span>{d.toLocaleDateString('en-US', { weekday: 'short' })}</span>
                  </div>
                )
              })}
            </div>
          </section>

          <section className="insights-card">
            <h2>Recent chats</h2>
            {recentChats.length === 0 ? <p>No saved chats yet.</p> : (
              <ul className="mood-list">
                {recentChats.map((chat) => (
                  <li key={chat.id}>
                    <span>{chat.title}</span>
                    <span className="stat-label">{new Date(chat.updated_at).toLocaleDateString('en-US', { dateStyle: 'medium' })}</span>
                  </li>
                ))}
              </ul>
            )}
            <Link to="/app/history">View all in History</Link>
          </section>

          <div className="dashboard-links">
            <Link className="btn btn-primary" to="/app/chat">New chat</Link>
            <Link className="btn btn-outline" to="/app/mood">Mood Tracker</Link>
            <Link className="btn btn-outline" to="/app/analytics">Analytics</Link>
          </div>
        </>
      )}
    </InsightsPage>
  )
}
