import { IconArrowRight } from '../icons'
import './AnalysisPanel.css'

const FACES = {
  Happy: {
    fill: '#fcd34d',
    brows: [],
    eyes: 'arc',
    mouth: 'M16 30c3 7 13 7 16 0',
    extra: <path d="M16 30c3 7 13 7 16 0z" fill="#fff" stroke="none" />,
  },
  Sad: {
    fill: '#fcd34d',
    brows: ['M13 17l8-3', 'M35 17l-8-3'],
    mouth: 'M17 35c3-5 11-5 14 0',
    extra: <path d="M17.5 27c-1.6 2-1.6 3.4 0 4.4 1.6-1 1.6-2.4 0-4.4z" fill="#60a5fa" stroke="none" />,
  },
  Stressed: {
    fill: '#fcd34d',
    brows: ['M13 15l8 3', 'M35 15l-8 3'],
    mouth: 'M16 34c2-2 4-2 5.3 0s3.4 2 5.4 0 3.4-2 5.3 0',
    extra: <path d="M39 12c-2 3-2 5 0 6 2-1 2-3 0-6z" fill="#60a5fa" stroke="none" />,
  },
  Anxious: {
    fill: '#fcd34d',
    brows: ['M13 15l8-1.5', 'M35 15l-8-1.5'],
    wideEyes: true,
    mouth: 'M17 35c2-2 3.4-2 5 0s3.4 2 5 0 2.6-1.5 3-1',
    extra: <path d="M39 13c-2 3-2 5 0 6 2-1 2-3 0-6z" fill="#60a5fa" stroke="none" />,
  },
  Angry: {
    fill: '#f87171',
    brows: ['M13 14l8 4', 'M35 14l-8 4'],
    mouth: 'M17 35c3-4 11-4 14 0',
  },
  Distressed: {
    fill: '#fcd34d',
    brows: ['M13 17l8-4', 'M35 17l-8-4'],
    wideEyes: true,
    mouth: 'M18 36c2-5 10-5 12 0',
    extra: (
      <>
        <path d="M14 28c-1.6 2-1.6 3.4 0 4.4 1.6-1 1.6-2.4 0-4.4z" fill="#60a5fa" stroke="none" />
        <path d="M34 28c-1.6 2-1.6 3.4 0 4.4 1.6-1 1.6-2.4 0-4.4z" fill="#60a5fa" stroke="none" />
      </>
    ),
  },
  Neutral: {
    fill: '#fcd34d',
    brows: [],
    mouth: 'M19 33h10',
  },
}

/* Emoji-style face that changes with the detected emotion */
export function EmotionFace({ emotion, size = 56 }) {
  const face = FACES[emotion] ?? FACES.Neutral

  return (
    <svg className="emotion-face" width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <circle cx="24" cy="24" r="21" fill="#f59e0b" opacity="0.3" />
      <circle cx="24" cy="22" r="20" fill={face.fill} />
      {face.brows.map((d) => (
        <path key={d} d={d} stroke="#78350f" strokeWidth="2.2" strokeLinecap="round" fill="none" />
      ))}
      {face.eyes === 'arc' ? (
        <>
          <path d="M14.5 22c1-3 5-3 6 0" stroke="#78350f" strokeWidth="2.4" strokeLinecap="round" fill="none" />
          <path d="M27.5 22c1-3 5-3 6 0" stroke="#78350f" strokeWidth="2.4" strokeLinecap="round" fill="none" />
        </>
      ) : face.wideEyes ? (
        <>
          <circle cx="17.5" cy="22" r="4" fill="#fff" stroke="#78350f" strokeWidth="1.4" />
          <circle cx="30.5" cy="22" r="4" fill="#fff" stroke="#78350f" strokeWidth="1.4" />
          <circle cx="17.5" cy="22" r="1.7" fill="#78350f" />
          <circle cx="30.5" cy="22" r="1.7" fill="#78350f" />
        </>
      ) : (
        <>
          <circle cx="17.5" cy="22" r="2.4" fill="#78350f" />
          <circle cx="30.5" cy="22" r="2.4" fill="#78350f" />
        </>
      )}
      {face.extra}
      <path d={face.mouth} stroke="#78350f" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  )
}

const RISK_COLORS = { Low: 'var(--green)', Moderate: 'var(--amber)', High: 'var(--red)' }

export default function AnalysisPanel({ analysis, onViewResources }) {
  const { emotion, risk, suggestions, sentiment, concern, emotions, indicators } = analysis
  const assessed = Boolean(emotions)

  return (
    <aside className="analysis">
      <div className="analysis-card emotion-card">
        <span className="analysis-label">Emotion Detected</span>
        <EmotionFace key={emotion} emotion={emotion} />
        <span className="emotion-name">{emotion}</span>
        {sentiment && <span className="analysis-sub">Sentiment: {sentiment}</span>}
      </div>

      {assessed && (
        <div className="analysis-card">
          <span className="analysis-label">Emotion Scores</span>
          <ul className="emotion-bars">
            {emotions.map(({ name, score }) => (
              <li key={name}>
                <span>{name}</span>
                <span className="emotion-track"><span className="emotion-fill" style={{ width: `${score}%` }} /></span>
                <span className="emotion-pct">{score}%</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="analysis-card">
        <span className="analysis-label">Risk Level</span>
        <span className="risk-value">
          <span
            className="risk-dot"
            style={{ background: RISK_COLORS[risk] ?? 'var(--muted)' }}
          />
          {concern ?? risk}
        </span>
        {assessed && (
          <p className="analysis-note">
            {indicators?.length
              ? `Possible indicators: ${indicators.join(', ')}. `
              : 'No clear indicators of distress. '}
            This does not mean you have a disorder. It only reflects patterns in your message.
          </p>
        )}
      </div>

      <div className="analysis-card">
        <span className="analysis-label">Suggestions</span>
        <ul className="suggestions">
          {suggestions.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
        <button className="btn btn-primary suggestions-btn" onClick={onViewResources}>
          View Resources
          <IconArrowRight size={15} />
        </button>
      </div>

      {assessed && <p className="analysis-disclaimer">Illustrative analysis, not a clinically validated score.</p>}
    </aside>
  )
}
