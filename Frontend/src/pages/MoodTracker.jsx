import InsightsPage from '../components/app/InsightsPage'
import { EmotionFace } from '../components/app/AnalysisPanel'
import { EMOTION_COLORS, dayKey, lastDays, useInsights } from '../services/insights'

function dominantEmotion(entries) {
  const counts = {}
  for (const { emotion } of entries) counts[emotion] = (counts[emotion] ?? 0) + 1
  const max = Math.max(...Object.values(counts))
  return [...entries].reverse().find(({ emotion }) => counts[emotion] === max).emotion
}

export default function MoodTracker() {
  const state = useInsights()
  const entries = state.entries.filter((entry) => entry.emotion)
  const latest = entries.at(-1)

  const byDay = {}
  for (const entry of entries) (byDay[dayKey(entry.created_at)] ??= []).push(entry)

  return (
    <InsightsPage title="Mood Tracker" subtitle="Your mood over time, based on what you share in chat."
      state={{ ...state, entries }}>
      {latest && (
        <>
          <section className="insights-card">
            <span className="stat-label">Latest mood</span>
            <div className="mood-current">
              <EmotionFace emotion={latest.emotion} size={64} />
              <div>
                <div className="stat-value">{latest.emotion}</div>
                <span className="stat-label">
                  {new Date(latest.created_at).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })}
                </span>
              </div>
            </div>
          </section>

          <section className="insights-card">
            <h2>Last 14 days</h2>
            <div className="mood-days">
              {lastDays(14).map((date) => {
                const dayEntries = byDay[dayKey(date)]
                return (
                  <div key={dayKey(date)} className={`mood-day ${dayEntries ? '' : 'empty'}`}
                    title={dayEntries ? `${dayEntries.length} message(s)` : 'No chats'}>
                    {dayEntries
                      ? <EmotionFace emotion={dominantEmotion(dayEntries)} size={36} />
                      : <span className="mood-dash">–</span>}
                    <span>{date.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric' })}</span>
                  </div>
                )
              })}
            </div>
          </section>

          <section className="insights-card">
            <h2>Recent check-ins</h2>
            <ul className="mood-list">
              {entries.slice(-8).reverse().map((entry, i) => (
                <li key={`${entry.chat_id}-${entry.created_at}-${i}`}>
                  <span className="chip" style={{ background: EMOTION_COLORS[entry.emotion] ?? '#94a3b8' }}>{entry.emotion}</span>
                  <span>{new Date(entry.created_at).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })}</span>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </InsightsPage>
  )
}
