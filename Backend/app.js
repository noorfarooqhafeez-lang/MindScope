import { createHash, randomBytes } from 'node:crypto'
import argon2 from 'argon2'
import cookieParser from 'cookie-parser'
import express from 'express'
import { MongoError } from 'mongodb'
import validator from 'validator'

const COOKIE_NAME = 'mindscope_session'
const SESSION_MS = 7 * 24 * 60 * 60 * 1000
const HASH_OPTIONS = { type: argon2.argon2id, memoryCost: 65536, timeCost: 3, parallelism: 4 }
const DUMMY_HASH = argon2.hash(randomBytes(32).toString('base64url'), HASH_OPTIONS)

function hashToken(token) {
  return createHash('sha256').update(token).digest('hex')
}

function validString(value, min, max) {
  return typeof value === 'string' && Array.from(value).length >= min && Array.from(value).length <= max
}

function validPhone(value) {
  if (!validString(value, 7, 30)) return false
  const phone = value.trim()
  const digits = phone.replace(/\D/g, '')
  return /^\+?[\d ()-]+$/.test(phone) && digits.length >= 7 && digits.length <= 15
}

function validateInput(data, signup) {
  if (!data || typeof data !== 'object' ||
      typeof data.email !== 'string' || !validator.isEmail(data.email) ||
      !validString(data.password, signup ? 8 : 1, 128)) return false
  return !signup || (
    validPhone(data.phone) &&
    validPhone(data.emergency_contact_phone) &&
    validString(data.emergency_contact_name, 1, 100) &&
    data.emergency_contact_name.trim().length > 0
  )
}

function publicUser(user) {
  const role = user.role === undefined ? 'user' : user.role
  if (!['user', 'admin', 'professional'].includes(role)) {
    console.error('An account has an unsupported role.')
    return null
  }
  return { email: user.email, role }
}

export function createApp(db, { cookieSecure = false } = {}) {
  const app = express()
  app.disable('x-powered-by')
  app.use(express.json({ limit: '16kb' }))
  app.use(cookieParser())
  const users = db.collection('users')
  const sessions = db.collection('sessions')
  const chats = db.collection('chats')

  async function sessionUser(req) {
    const token = req.cookies[COOKIE_NAME]
    if (!token) return null
    const session = await sessions.findOne({ _id: hashToken(token), expires_at: { $gt: new Date() } })
    return session ? users.findOne({ _id: session.user_id }) : null
  }

  async function createSession(response, userId) {
    const token = randomBytes(32).toString('base64url')
    await sessions.insertOne({
      _id: hashToken(token),
      user_id: userId,
      expires_at: new Date(Date.now() + SESSION_MS),
    })
    response.cookie(COOKIE_NAME, token, {
      maxAge: SESSION_MS,
      httpOnly: true,
      secure: cookieSecure,
      sameSite: 'strict',
      path: '/',
    })
  }

  app.post('/api/auth/signup', async (req, res) => {
    if (!validateInput(req.body, true)) {
      return res.status(422).json({ detail: 'Please check your details and try again.' })
    }
    const { email, password, phone, emergency_contact_name, emergency_contact_phone } = req.body
    const normalizedEmail = email.toLowerCase()
    let result
    try {
      result = await users.insertOne({
        email: normalizedEmail,
        phone: phone.trim(),
        emergency_contact_name: emergency_contact_name.trim(),
        emergency_contact_phone: emergency_contact_phone.trim(),
        role: 'user',
        password_hash: await argon2.hash(password, HASH_OPTIONS),
      })
    } catch (error) {
      if (error.code === 11000) {
        return res.status(409).json({ detail: 'An account with this email already exists.' })
      }
      throw error
    }
    await createSession(res, result.insertedId)
    return res.status(201).json({ email: normalizedEmail, role: 'user' })
  })

  app.post('/api/auth/login', async (req, res) => {
    if (!validateInput(req.body, false)) {
      return res.status(422).json({ detail: 'Please check your details and try again.' })
    }
    const user = await users.findOne({ email: req.body.email.toLowerCase() })
    const valid = await argon2.verify(user ? user.password_hash : await DUMMY_HASH, req.body.password)
    if (!user || !valid) {
      return res.status(401).json({ detail: 'Invalid email or password.' })
    }
    const account = publicUser(user)
    if (!account) return res.status(403).json({ detail: 'This account has an unsupported role.' })
    await createSession(res, user._id)
    return res.json(account)
  })

  app.get('/api/auth/me', async (req, res) => {
    const user = await sessionUser(req)
    if (!user) return res.status(401).json({ detail: 'Not signed in.' })
    const account = publicUser(user)
    if (!account) return res.status(403).json({ detail: 'This account has an unsupported role.' })
    return res.json(account)
  })

  app.post('/api/auth/logout', async (req, res) => {
    const token = req.cookies[COOKIE_NAME]
    if (token) await sessions.deleteOne({ _id: hashToken(token) })
    res.clearCookie(COOKIE_NAME, { path: '/', httpOnly: true, sameSite: 'strict', secure: cookieSecure })
    return res.json({ message: 'Signed out.' })
  })

  const chatRouter = express.Router()
  chatRouter.use(async (req, res, next) => {
    const user = await sessionUser(req)
    if (!user) return res.status(401).json({ detail: 'Not signed in.' })
    if (publicUser(user)?.role !== 'user') return res.status(403).json({ detail: 'Access denied.' })
    req.chatUser = user
    next()
  })

  chatRouter.get('/', async (req, res) => {
    const consent = Boolean(req.chatUser.chat_consent_at)
    const history = consent
      ? await chats.find({ user_id: req.chatUser._id }, { projection: { title: 1, updated_at: 1 } })
        .sort({ updated_at: -1, _id: -1 }).toArray()
      : []
    return res.json({ consent, chats: history.map(({ _id, title, updated_at }) => ({ id: _id, title, updated_at })) })
  })

  chatRouter.get('/insights', async (req, res) => {
    if (!req.chatUser.chat_consent_at) return res.json({ consent: false, entries: [] })
    const saved = await chats.find(
      { user_id: req.chatUser._id },
      { projection: { 'turns.created_at': 1, 'turns.analysis.emotion': 1, 'turns.analysis.risk': 1 } },
    ).sort({ updated_at: -1, _id: -1 }).toArray()
    const entries = saved
      .flatMap((chat) => (chat.turns ?? []).map((turn) => ({
        chat_id: chat._id,
        created_at: turn.created_at,
        emotion: turn.analysis?.emotion,
        risk: turn.analysis?.risk,
      })))
      .sort((a, b) => new Date(a.created_at) - new Date(b.created_at))
    return res.json({ consent: true, entries })
  })

  chatRouter.post('/consent', async (req, res) => {
    if (req.body?.consent !== true) return res.status(422).json({ detail: 'Consent is required.' })
    await users.updateOne({ _id: req.chatUser._id }, { $set: { chat_consent_at: new Date() } })
    return res.json({ consent: true })
  })

  chatRouter.delete('/', async (req, res) => {
    const result = await chats.deleteMany({ user_id: req.chatUser._id })
    await users.updateOne({ _id: req.chatUser._id }, { $set: { chat_consent_at: null } })
    return res.json({ deleted: result.deletedCount, consent: false })
  })

  chatRouter.use((req, res, next) => {
    if (!req.chatUser.chat_consent_at) return res.status(403).json({ detail: 'Consent to store chat history is required.' })
    next()
  })

  const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
  chatRouter.get('/:id', async (req, res) => {
    if (!uuidPattern.test(req.params.id)) return res.status(404).json({ detail: 'Chat not found.' })
    const chat = await chats.findOne({ _id: req.params.id, user_id: req.chatUser._id })
    if (!chat) return res.status(404).json({ detail: 'Chat not found.' })
    return res.json({ id: chat._id, title: chat.title, turns: chat.turns, updated_at: chat.updated_at })
  })

  chatRouter.delete('/:id', async (req, res) => {
    if (!uuidPattern.test(req.params.id)) return res.status(404).json({ detail: 'Chat not found.' })
    const result = await chats.deleteOne({ _id: req.params.id, user_id: req.chatUser._id })
    if (result.deletedCount === 0) return res.status(404).json({ detail: 'Chat not found.' })
    return res.json({ deleted: true })
  })

  chatRouter.put('/:id/turns/:turnId', async (req, res) => {
    const { id, turnId } = req.params
    const { text, reply, analysis } = req.body ?? {}
    if (!uuidPattern.test(id) || !uuidPattern.test(turnId) ||
        !validString(text, 1, 2000) || !text.trim() ||
        !validString(reply, 1, 2000) || !reply.trim() ||
        !analysis || !validString(analysis.emotion, 1, 50) ||
        !['Low', 'Moderate', 'High'].includes(analysis.risk) ||
        typeof analysis.crisis !== 'boolean' || !Array.isArray(analysis.suggestions) ||
        analysis.suggestions.length > 10 || !analysis.suggestions.every((s) => validString(s, 1, 200))) {
      return res.status(422).json({ detail: 'Invalid chat message.' })
    }
    const now = new Date()
    const safe = {
      emotion: analysis.emotion,
      risk: analysis.risk,
      crisis: analysis.crisis,
      suggestions: analysis.suggestions,
      ...(validString(analysis.sentiment, 1, 20) && { sentiment: analysis.sentiment }),
      ...(validString(analysis.concern, 1, 30) && { concern: analysis.concern }),
      ...(Array.isArray(analysis.emotions) && analysis.emotions.length <= 10 &&
        analysis.emotions.every((e) => validString(e?.name, 1, 20) && Number.isFinite(e.score)) && {
        emotions: analysis.emotions.map(({ name, score }) => ({ name, score })),
      }),
      ...(Array.isArray(analysis.indicators) && analysis.indicators.length <= 5 &&
        analysis.indicators.every((i) => validString(i, 1, 40)) && { indicators: analysis.indicators }),
    }
    const turn = { id: turnId, text: text.trim(), reply: reply.trim(), analysis: safe, created_at: now }
    try {
      await chats.updateOne(
        { _id: id, user_id: req.chatUser._id, 'turns.id': { $ne: turnId }, 'turns.499': { $exists: false } },
        { $setOnInsert: { title: text.trim().slice(0, 60), created_at: now },
          $set: { updated_at: now }, $push: { turns: turn } },
        { upsert: true },
      )
    } catch (error) {
      if (error.code !== 11000) throw error
    }
    const chat = await chats.findOne({ _id: id, user_id: req.chatUser._id })
    if (!chat) return res.status(404).json({ detail: 'Chat not found.' })
    if (!chat.turns.some((saved) => saved.id === turnId)) {
      return res.status(409).json({ detail: 'This chat is full. Start a new chat.' })
    }
    return res.json({ id: chat._id, title: chat.title, turns: chat.turns, updated_at: chat.updated_at })
  })
  app.use('/api/chats', chatRouter)

  app.use((error, _req, res, _next) => {
    if (error instanceof MongoError) {
      console.error('A database operation failed.')
      return res.status(503).json({ detail: 'Database unavailable. Please try again later.' })
    }
    if (error.type === 'entity.parse.failed' || error.type === 'entity.too.large') {
      return res.status(error.status).json({ detail: 'Invalid request body.' })
    }
    console.error('An unexpected server error occurred.', error)
    return res.status(500).json({ detail: 'An unexpected server error occurred.' })
  })
  return app
}
