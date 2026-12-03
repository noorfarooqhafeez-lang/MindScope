/* ============================================================
   MindScope — Mock NLP Analysis Engine (front-end simulation)
   ------------------------------------------------------------
   Simulates the multi-stage NLP pipeline described in the
   project report: sentiment analysis, emotion classification,
   and mental-health risk assessment.

   TODO (backend sprint): replace `analyzeMessage` with a call
   to a backend endpoint `POST /api/analyze`, which will run
   the BERT-based model. The return shape is designed to match
   the planned API contract.
   ============================================================ */

import { findKnowledge } from './rag'

const LEXICON = {
  stressed: [
    'stress', 'stressed', 'stressful', 'overwhelmed', 'overwhelm', 'pressure', 'deadline',
    'deadlines', 'burnout', 'burnt', 'exhausted', 'tired', 'fatigue', 'too much',
    'can\'t cope', 'cannot cope', 'no time', 'overworked', 'swamped',
    'assignment', 'assignments', 'exam', 'exams', 'falling behind', 'fall behind',
  ],
  anxious: [
    'anxious', 'anxiety', 'worried', 'worry', 'worries', 'nervous', 'panic', 'panicking',
    'scared', 'afraid', 'fear', 'uneasy', 'restless', 'on edge', 'overthinking',
    'what if', 'dread',
  ],
  sad: [
    'sad', 'down', 'depressed', 'depression', 'lonely', 'alone', 'empty',
    'hopeless', 'cry', 'crying', 'tears', 'unhappy', 'miserable', 'worthless',
    'numb', 'grief', 'heartbroken', 'low', 'no interest', 'lost interest',
  ],
  angry: [
    'angry', 'mad', 'furious', 'frustrated', 'frustration', 'annoyed', 'irritated',
    'rage', 'hate', 'unfair', 'fed up',
  ],
  happy: [
    'happy', 'great', 'good', 'excited', 'wonderful', 'amazing', 'fantastic',
    'grateful', 'thankful', 'joy', 'proud', 'calm', 'relaxed', 'better',
    'awesome', 'glad', 'peaceful', 'hopeful',
  ],
}

const SLEEP_ISSUES = [
  'can\'t sleep', 'cannot sleep', 'insomnia', 'not sleeping', 'sleepless',
  'trouble sleeping', 'can\'t fall asleep', 'sleep properly', 'barely sleep',
]
const SURPRISE_TERMS = ['surprised', 'shocked', 'unexpected', 'suddenly', 'wow', 'stunned']
const DISGUST_TERMS = ['disgusted', 'disgust', 'gross', 'sick of', 'revolting', 'repulsed']

// "nothing makes me happy" and similar mean the opposite of the positive word
const NEGATED_POSITIVE =
  /\b(nothing (?:makes me|feels|is)|not|never|no longer|don'?t feel|can'?t feel|doesn'?t make me)\s+(?:feel\s+)?(?:happy|good|great|better|calm|relaxed|hopeful|excited)\b/g

const CRISIS_TERMS = [
  'suicide', 'suicidal', 'kill myself', 'end my life', 'end it all',
  'self-harm', 'self harm', 'hurt myself', 'want to die', 'wanna die',
  'no reason to live', 'better off without me', 'can\'t go on', 'cannot go on',
]

const POSITIVE = LEXICON.happy
const NEGATIVE = [...LEXICON.stressed, ...LEXICON.anxious, ...LEXICON.sad, ...LEXICON.angry, ...SLEEP_ISSUES]

const SUGGESTIONS = {
  Stressed: [
    'Deep breathing', 'Take short breaks', 'Talk to someone', 'Write a short to-do list',
    'Prioritize one task at a time', 'Stretch for two minutes',
  ],
  Anxious: [
    'Try 4-7-8 breathing', '5-4-3-2-1 grounding', 'Limit caffeine today',
    'Write your worries down', 'Listen to calming music', 'Take a slow walk outside',
  ],
  Sad: [
    'Reach out to a friend', 'Take a gentle walk', 'Try journaling',
    'Be kind to yourself today', 'Listen to a comforting playlist', 'Get some sunlight',
  ],
  Angry: [
    'Pause and count to ten', 'Step away briefly', 'Write it out',
    'Try slow, deep breaths', 'Do some quick physical movement', 'Talk it through when calm',
  ],
  Happy: [
    'Savor this moment', 'Note what went well', 'Share your positivity',
    'Write down three gratitudes', 'Celebrate a small win', 'Do something you enjoy',
  ],
  Neutral: [
    'Check in with yourself', 'Stay hydrated', 'Take a mindful minute',
    'Notice how your body feels', 'Take a short walk', 'Plan something to look forward to',
  ],
}

const TOPIC_SUGGESTIONS = [
  { terms: ['sleep', 'insomnia', 'tired', 'exhausted', 'can\'t sleep'], tip: 'Keep a steady sleep routine' },
  { terms: ['work', 'job', 'boss', 'deadline', 'office'], tip: 'Set boundaries for work hours' },
  { terms: ['exam', 'study', 'school', 'university', 'homework', 'assignment'], tip: 'Break studying into short sessions' },
  { terms: ['family', 'parent', 'mother', 'father', 'sibling'], tip: 'Talk openly with a trusted family member' },
  { terms: ['friend', 'relationship', 'breakup', 'partner', 'lonely', 'alone'], tip: 'Connect with someone you trust' },
  { terms: ['money', 'rent', 'bills', 'debt', 'financial'], tip: 'List your expenses to see the full picture' },
]

const REPLIES = {
  greeting: [
    "Hello! It's good to hear from you. How are you feeling right now?",
    'Hi there! This is your safe space. What is on your mind today?',
  ],
  Stressed: [
    "It sounds like you've been dealing with a lot of pressure lately. Would you like to tell me more about what's been making you feel this way?",
    "That sounds like a heavy load to carry, and it makes sense that you feel worn out. What part of it is weighing on you the most right now?",
    "Thank you for sharing that with me. It sounds like things have been piling up. When did you first start feeling this pressure?",
  ],
  Anxious: [
    "It sounds like your mind has been working overtime with worry, and that can be exhausting. Can you tell me what feels most uncertain right now?",
    "I hear you, and it's okay to feel this way. Let's slow down together. What is the biggest worry on your mind at this moment?",
    "Thank you for trusting me with this. Have you noticed anything that tends to trigger these feelings?",
  ],
  Sad: [
    "I'm really sorry you're feeling this way, and I'm glad you told me. You don't have to go through this alone. How long have you been feeling like this?",
    "It sounds like things have felt heavy for a while, and your feelings are completely valid. What usually helps you, even a little, on days like this?",
    "Thank you for opening up. Is there something specific that has been weighing on you lately?",
  ],
  Angry: [
    "It sounds like something really got to you, and that's completely understandable. What happened that brought up these feelings?",
    "Your frustration makes sense. Would it help to talk through what happened step by step?",
  ],
  Happy: [
    "That's wonderful to hear! What has been the highlight of your day?",
    "I love hearing that! Let's hold on to this feeling. What do you think contributed to it?",
  ],
  Neutral: [
    "Thank you for sharing. Could you tell me a little more about how that makes you feel?",
    "I'm listening. Is there anything else on your mind that you'd like to talk about?",
    "I appreciate you opening up. How has your week been overall?",
  ],
  crisis:
    "I'm really glad you told me, and I'm concerned about how much pain you're in. If you or someone else is in immediate danger, please contact your local emergency services now (999 in Bahrain) and reach out to someone you trust. You don't have to face this alone.",
}

// Used once the conversation is underway: reflect, reframe, and offer something practical
const FOLLOW_UPS = {
  Stressed: [
    "That makes sense, and it's a lot to hold at once. Let's try breaking it down: what is the one thing that, if it were sorted, would take the most weight off you?",
    "You're clearly carrying a lot, and you're still showing up. What is one small step you could take today, even just five minutes' worth?",
    "I'm hearing how much pressure you're under. What would you say to a friend who was in your exact situation?",
    "Thank you for staying with this. When the stress peaks, what does it feel like in your body? Noticing it can help us slow it down.",
  ],
  Anxious: [
    "I hear you. Let's separate what you can control from what you can't. Which of these worries is actually in your hands today?",
    "That sounds exhausting. Try this with me: breathe in for 4, out for 6, a few times. What do you notice once you do?",
    "Anxious thoughts often jump to the worst case. What is a more balanced way of looking at it, even if it's only slightly less scary?",
    "You're doing well by naming it. What has helped you feel even a little calmer in the past?",
  ],
  Sad: [
    "I'm here, and I'm not going anywhere. You don't have to explain it perfectly. What feels heaviest right now?",
    "Your feelings make complete sense. Be gentle with yourself today. Is there someone or something that brings you even a small bit of comfort?",
    "Thank you for trusting me with that. When did you last feel a little lighter, and what was happening then?",
    "It's okay to sit with this for a moment. What do you need most right now: to vent, to be comforted, or to find a small step forward?",
  ],
  Angry: [
    "That would frustrate anyone. Underneath anger there's often hurt or feeling unheard. Does that fit for you?",
    "Your reaction is valid. What do you wish had happened instead?",
    "Let's take the heat down a notch: a few slow breaths, then tell me what you'd like to say if there were no consequences.",
  ],
  Happy: [
    "I love hearing that! Let's make the most of it. What's one thing you can do to carry this feeling into tomorrow?",
    "That's great progress. What do you think you did that helped you get here?",
    "Celebrate that win, however small. Who would you like to share it with?",
  ],
  Neutral: [
    "I'm glad you're sharing. Tell me more about that: how did it leave you feeling?",
    "That's helpful to know. If you could change one thing about your day or week, what would it be?",
    "I'm listening. What's been taking up most of your mind lately?",
    "Thanks for telling me. Is there anything you've been meaning to say but haven't yet?",
  ],
}

const TOPIC_FOLLOW_UPS = [
  { terms: ['sleep', 'insomnia', 'can\'t sleep', 'sleepless'], text: 'How have your nights been lately, and what usually goes through your mind before bed?' },
  { terms: ['exam', 'exams', 'study', 'assignment', 'assignments', 'school', 'university'], text: 'What feels hardest about your studies right now: the workload, the time, or the fear of falling short?' },
  { terms: ['work', 'job', 'boss', 'office', 'deadline', 'deadlines'], text: 'What part of work is draining you the most at the moment?' },
  { terms: ['family', 'parent', 'mother', 'father', 'sibling'], text: 'How are things with your family right now, and what would you like to feel from them?' },
  { terms: ['friend', 'friends', 'relationship', 'breakup', 'partner'], text: 'How are the people close to you responding to how you feel?' },
  { terms: ['money', 'rent', 'bills', 'debt', 'financial'], text: 'What worries you most about the money side of things?' },
]

function buildFollowUp(emotion, text) {
  const topic = TOPIC_FOLLOW_UPS.find(({ terms }) => countHits(text, terms) > 0)
  const base = pick(FOLLOW_UPS[emotion] ?? FOLLOW_UPS.Neutral, `follow-${emotion}`)
  return topic && emotion !== 'Happy' ? `${base} ${topic.text}` : base
}

const CRISIS_SUGGESTIONS = [
  'Call a crisis helpline now',
  'Contact someone you trust',
  'Visit the nearest emergency service',
]

const counters = {}

function pick(list, key) {
  counters[key] = ((counters[key] ?? -1) + 1) % list.length
  return list[counters[key]]
}

const patterns = new Map()
function countHits(text, terms) {
  return terms.reduce((n, term) => {
    if (!patterns.has(term)) {
      patterns.set(term, new RegExp(`(?<![a-z])${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![a-z])`))
    }
    return patterns.get(term).test(text) ? n + 1 : n
  }, 0)
}

const clampScore = (value) => Math.round(Math.min(95, 5 + value * 25))

function buildEmotionScores(hits) {
  return [
    { name: 'Sadness', score: clampScore(hits.sad + hits.stressed * 0.6) },
    { name: 'Fear', score: clampScore(hits.anxious + hits.stressed * 0.5 + hits.sleep * 0.5) },
    { name: 'Anger', score: clampScore(hits.angry) },
    { name: 'Joy', score: clampScore(hits.happy) },
    { name: 'Surprise', score: clampScore(hits.surprise) },
    { name: 'Disgust', score: clampScore(hits.disgust) },
  ]
}

function buildIndicators(hits, negatives) {
  const indicators = []
  if (hits.stressed > 0) indicators.push('Stress')
  if (hits.anxious > 0 || (hits.sleep > 0 && hits.stressed > 0)) indicators.push('Anxiety')
  if (hits.sad > 0 && negatives >= 2) indicators.push('Depression')
  return indicators
}

const CONCERN = { Low: 'Low concern', Moderate: 'Moderate concern', High: 'High concern' }

function buildSuggestions(emotion, text) {
  const pool = SUGGESTIONS[emotion] ?? SUGGESTIONS.Neutral
  const topic = TOPIC_SUGGESTIONS.find(({ terms }) => countHits(text, terms) > 0)
  const start = (counters[`tips-${emotion}`] = ((counters[`tips-${emotion}`] ?? -1) + 1) % pool.length)
  const rotated = [...pool.slice(start), ...pool.slice(0, start)]
  return [...(topic ? [topic.tip] : []), ...rotated].slice(0, 3)
}

const RISK_RANK = { Low: 0, Moderate: 1, High: 2 }
const WORSENING_NOTE =
  " I've noticed things have felt heavy for a while now. Talking with a licensed professional or someone you trust could really help, and I'm still right here with you too."

function isWorsening(risk, previous) {
  if (risk === 'High') return true
  const recent = previous.slice(-2).map((p) => RISK_RANK[p?.risk] ?? 0)
  return RISK_RANK[risk] >= 1 && recent.length === 2 && recent.every((rank) => rank >= 1)
}

/**
 * Analyze a user message.
 * @param {string} rawText
 * @param {{risk: string}[]} previous analyses of earlier messages in this chat
 * @returns {{
 *   emotion: string, sentiment: 'Positive'|'Negative'|'Neutral',
 *   sentimentScore: number, risk: 'Low'|'Moderate'|'High', concern: string,
 *   emotions: {name: string, score: number}[], indicators: string[],
 *   crisis: boolean, suggestions: string[], reply: string
 * }}
 */
export function analyzeMessage(rawText, previous = []) {
  const text = rawText.toLowerCase().replace(/[\u2018\u2019]/g, "'").replace(NEGATED_POSITIVE, ' unhappy ')

  // --- Stage 1: crisis / risk screening (highest priority) ---
  const crisisHits = countHits(text, CRISIS_TERMS)
  if (crisisHits > 0) {
    return {
      emotion: 'Distressed',
      sentiment: 'Negative',
      sentimentScore: -0.9,
      risk: 'High',
      concern: CONCERN.High,
      emotions: [
        { name: 'Sadness', score: 90 }, { name: 'Fear', score: 75 }, { name: 'Anger', score: 5 },
        { name: 'Joy', score: 5 }, { name: 'Surprise', score: 5 }, { name: 'Disgust', score: 5 },
      ],
      indicators: ['Severe emotional distress'],
      crisis: true,
      suggestions: CRISIS_SUGGESTIONS,
      reply: REPLIES.crisis,
    }
  }

  // --- Stage 2: sentiment scoring ---
  const pos = countHits(text, POSITIVE)
  const neg = countHits(text, NEGATIVE)
  const total = pos + neg
  const sentimentScore = total === 0 ? 0 : (pos - neg) / total
  const sentiment =
    sentimentScore > 0.2 ? 'Positive' : sentimentScore < -0.2 ? 'Negative' : 'Neutral'

  // --- Stage 3: emotion classification ---
  const scores = Object.entries(LEXICON).map(([emotion, terms]) => [
    emotion,
    countHits(text, terms),
  ])
  scores.sort((a, b) => b[1] - a[1])
  const top = scores[0]
  const emotion =
    top[1] === 0 ? 'Neutral' : top[0][0].toUpperCase() + top[0].slice(1)

  // --- Stage 4: risk assessment ---
  let risk = 'Low'
  if (neg >= 3 || (neg >= 2 && text.length > 120)) risk = 'Moderate'
  if (emotion === 'Sad' && neg >= 2) risk = 'Moderate'

  // --- Stage 5: response generation ---
  const isGreeting =
    /^(hi|hello|hey|salam|good (morning|afternoon|evening))\b/.test(text.trim()) &&
    text.length < 40
  const known = findKnowledge(rawText, { skipMoods: previous.length > 0 })
  const baseReply = known
    ? known.entry.answer
    : isGreeting
      ? pick(REPLIES.greeting, 'greeting')
      : previous.length > 0
        ? buildFollowUp(emotion, text)
        : pick(REPLIES[emotion] ?? REPLIES.Neutral, emotion)
  const reply = isWorsening(risk, previous) && !known ? baseReply + WORSENING_NOTE : baseReply

  const hits = {
    sad: scores.find(([name]) => name === 'sad')[1],
    stressed: scores.find(([name]) => name === 'stressed')[1],
    anxious: scores.find(([name]) => name === 'anxious')[1],
    angry: scores.find(([name]) => name === 'angry')[1],
    happy: scores.find(([name]) => name === 'happy')[1],
    sleep: countHits(text, SLEEP_ISSUES),
    surprise: countHits(text, SURPRISE_TERMS),
    disgust: countHits(text, DISGUST_TERMS),
  }

  return {
    emotion,
    sentiment,
    sentimentScore: Number(sentimentScore.toFixed(2)),
    risk,
    concern: CONCERN[risk],
    emotions: buildEmotionScores(hits),
    indicators: buildIndicators(hits, neg),
    crisis: false,
    suggestions: buildSuggestions(emotion, text),
    reply,
  }
}
