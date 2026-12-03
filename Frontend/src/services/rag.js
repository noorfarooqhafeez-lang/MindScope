import knowledge from '../data/knowledge.json'

// Lightweight retrieval: TF-IDF vectors over the stored example questions,
// matched to the user's message with cosine similarity.
const STOP = new Set([
  'a', 'an', 'the', 'is', 'are', 'am', 'was', 'be', 'to', 'of', 'and', 'or', 'it', 'its', 'in', 'on',
  'at', 'for', 'with', 'do', 'does', 'did', 'you', 'your', 'my', 'me', 'i', 'we', 'this', 'that',
  'can', 'could', 'would', 'should', 'will', 'please', 'just', 'so', 'about', 'if', 'but',
  'what', 'who', 'how', 'why', 'when', 'where', 'which', 'from', 'there',
])

const QUESTION_START = /^(how|what|why|when|where|who|which|can|could|do|does|did|is|are|am|will|should|would|tell|explain|give|teach|show|help|any|got)\b/

export function tokenize(text) {
  const words = text.toLowerCase().replace(/[^a-z0-9\s-]/g, ' ').split(/\s+/).filter(Boolean)
  const meaningful = words.filter((word) => !STOP.has(word))
  return (meaningful.length ? meaningful : words).map((word) => word.replace(/(ing|ed|es|s)$/, '') || word)
}

function vectorize(tokens, idf) {
  const vector = new Map()
  for (const token of tokens) vector.set(token, (vector.get(token) ?? 0) + 1)
  let norm = 0
  for (const [token, count] of vector) {
    const weight = count * (idf.get(token) ?? 1)
    vector.set(token, weight)
    norm += weight * weight
  }
  return { vector, norm: Math.sqrt(norm) }
}

function buildIndex(entries) {
  const docs = entries.flatMap((entry) => entry.questions.map((question) => ({ entry, tokens: tokenize(question) })))
  const frequency = new Map()
  for (const { tokens } of docs) {
    for (const token of new Set(tokens)) frequency.set(token, (frequency.get(token) ?? 0) + 1)
  }
  const idf = new Map([...frequency].map(([token, n]) => [token, Math.log(1 + docs.length / n)]))
  return { idf, docs: docs.map((doc) => ({ entry: doc.entry, ...vectorize(doc.tokens, idf) })) }
}

const index = buildIndex(knowledge)

const MIN_SCORE = 0.45
const SURE_SCORE = 0.85

/** Returns the best matching knowledge entry with its score, or null. */
export function findKnowledge(message, { skipMoods = false } = {}) {
  const text = message.trim().toLowerCase()
  if (!text || text.length > 200) return null
  const query = vectorize(tokenize(text), index.idf)
  if (query.norm === 0) return null

  let best = null
  for (const doc of index.docs) {
    if (doc.norm === 0 || (skipMoods && doc.entry.statement)) continue
    let dot = 0
    for (const [token, weight] of query.vector) dot += weight * (doc.vector.get(token) ?? 0)
    const score = dot / (query.norm * doc.norm)
    if (!best || score > best.score) best = { entry: doc.entry, score }
  }
  if (!best) return null
  const isQuestion = text.includes('?') || QUESTION_START.test(text)
  const threshold = isQuestion || (best.entry.statement && text.length <= 60) ? MIN_SCORE : SURE_SCORE
  return best.score >= threshold ? best : null
}
