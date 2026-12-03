import InsightsPage from '../components/app/InsightsPage'
import { useInsights } from '../services/insights'

const BY_EMOTION = {
  Stressed: [
    ['Box breathing', 'Breathe in for 4, hold for 4, out for 4, hold for 4. Repeat for two minutes.'],
    ['Brain dump', 'Write every task on paper, then circle the one that matters most today.'],
    ['Micro-break', 'Stand up, stretch your shoulders and look away from screens for a few minutes.'],
  ],
  Anxious: [
    ['5-4-3-2-1 grounding', 'Name 5 things you see, 4 you feel, 3 you hear, 2 you smell and 1 you taste.'],
    ['4-7-8 breathing', 'Breathe in for 4, hold for 7, slowly out for 8. Repeat four times.'],
    ['Worry time', 'Write your worries down and set a short window later to revisit them.'],
  ],
  Sad: [
    ['Reach out', 'Send a message to someone you trust, even a short one.'],
    ['Gentle movement', 'A ten-minute walk, ideally in daylight, can lift your mood a little.'],
    ['Journaling', 'Write what you feel without judging it. Naming feelings makes them lighter.'],
  ],
  Angry: [
    ['Pause and count', 'Count slowly to ten before you respond, then breathe out for longer than you breathe in.'],
    ['Move it out', 'A brisk walk or some quick exercise helps release tension.'],
    ['Write it out', 'Put what happened on paper, then decide what, if anything, to say.'],
  ],
  Happy: [
    ['Gratitude list', 'Write down three things that went well today.'],
    ['Savor it', 'Pause for a minute and notice what contributed to this feeling.'],
    ['Share it', 'Tell someone about it. Positive moments grow when shared.'],
  ],
  Neutral: [
    ['Mindful minute', 'Close your eyes and notice your breath and how your body feels.'],
    ['Stay hydrated', 'Drink some water and have a short walk.'],
    ['Plan something good', 'Pick one small thing to look forward to this week.'],
  ],
  Distressed: [
    ['Reach out now', 'Contact someone you trust and tell them how you feel.'],
    ['Slow your breathing', 'Breathe in for 4 and out for 6 until you feel steadier.'],
    ['Get support', 'If you may be in danger, call emergency services right away.'],
  ],
}

const GENERAL = [
  ['Sleep', 'Keep regular sleep and wake times, and avoid screens just before bed.'],
  ['Movement', 'Even a short daily walk supports mood and reduces stress.'],
  ['Connection', 'Regular contact with friends or family protects your wellbeing.'],
  ['Limit stimulants', 'Too much caffeine can worsen anxiety and sleep.'],
]

export default function Resources() {
  const state = useInsights()
  const latest = state.entries.filter((entry) => entry.emotion).at(-1)?.emotion
  const recommended = latest ? BY_EMOTION[latest] : null

  return (
    <InsightsPage title="Resources" subtitle="Self-help tools and where to find support." state={state} requireData={false}>
      {recommended && (
        <section className="insights-card resource-recommended">
          <h2>Suggested for you (based on your recent mood: {latest})</h2>
          <ul className="resource-list">
            {recommended.map(([title, text]) => <li key={title}><strong>{title}.</strong> {text}</li>)}
          </ul>
        </section>
      )}

      <section className="insights-card">
        <h2>Everyday wellbeing</h2>
        <ul className="resource-list">
          {GENERAL.map(([title, text]) => <li key={title}><strong>{title}.</strong> {text}</li>)}
        </ul>
      </section>

      <section className="insights-card">
        <h2>Professional and emergency support</h2>
        <ul className="resource-list">
          <li><strong>Emergency.</strong> If you or someone else is in immediate danger, call 999 in Bahrain, or your local emergency number elsewhere.</li>
          <li><strong>Talk to a professional.</strong> If low mood, anxiety or stress lasts for weeks or affects daily life, consider speaking with a doctor or licensed mental health professional.</li>
          <li><strong>Someone you trust.</strong> You do not have to go through this alone. Tell a friend or family member how you feel.</li>
        </ul>
        <p className="insights-note">MindScope is not a substitute for professional care.</p>
      </section>
    </InsightsPage>
  )
}
