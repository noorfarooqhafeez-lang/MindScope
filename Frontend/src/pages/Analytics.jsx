import InsightsPage from '../components/app/InsightsPage'
import { EMOTION_COLORS, countBy, dayKey, lastDays, useInsights } from '../services/insights'

const RISK_COLORS = { Low: '#22c55e', Moderate: '#f59e0b', High: '#ef4444' }

function Bars({ rows, total, colors }) {
  return rows.map(([label, count]) => (
    <div className="bar-row" key={label}>
      <span>{label}</span>
      <div className="bar-track">
        <div className="bar-fill" style={{ width: `${(count / total) * 100}%`, background: colors[label] ?? '#94a3b8' }} />
      </div>
      <span className="bar-count">{count} ({Math.round((count / total) * 100)}%)</span>
    </div>
  ))
}

export default function Analytics() {
  const state = useInsights()
  const entries = state.entries.filter((entry) => entry.emotion)
  const total = entries.length
  const emotions = countBy(entries, (e) => e.emotion)
  const risks = countBy(entries, (e) => e.risk)
  const chatCount = new Set(entries.map((e) => e.chat_id)).size
  const elevated = entries.filter((e) => e.risk === 'Moderate' || e.risk === 'High').length
  const perDay = countBy(entries, (e) => dayKey(e.created_at))
  const perDayMap = Object.fromEntries(perDay)
  const days = lastDays(7)
  const maxDay = Math.max(1, ...days.map((d) => perDayMap[dayKey(d)] ?? 0))

  return (
    <InsightsPage title="Analytics" subtitle="Emotion and risk trends across your conversations."
      state={{ ...state, entries }}>
      {total > 0 && (
        <>
          <div className="insights-grid">
            <div className="insights-card"><span className="stat-label">Messages analyzed</span><span className="stat-value">{total}</span></div>
            <div className="insights-card"><span className="stat-label">Conversations</span><span className="stat-value">{chatCount}</span></div>
            <div className="insights-card"><span className="stat-label">Most common emotion</span><span className="stat-value">{emotions[0][0]}</span></div>
            <div className="insights-card"><span className="stat-label">Moderate or high risk</span><span className="stat-value">{elevated}</span></div>
          </div>

          <section className="insights-card">
            <h2>Emotions</h2>
            <Bars rows={emotions} total={total} colors={EMOTION_COLORS} />
          </section>

          <section className="insights-card">
            <h2>Risk levels</h2>
            <Bars rows={risks} total={total} colors={RISK_COLORS} />
          </section>

          <section className="insights-card">
            <h2>Messages in the last 7 days</h2>
            <div className="activity">
              {days.map((d) => {
                const count = perDayMap[dayKey(d)] ?? 0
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
        </>
      )}
    </InsightsPage>
  )
}
