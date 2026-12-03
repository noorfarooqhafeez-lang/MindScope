import assert from 'node:assert/strict'
import { createHash, randomUUID } from 'node:crypto'
import { test } from 'node:test'
import { MongoServerError, ObjectId } from 'mongodb'
import request from 'supertest'
import { createApp } from './app.js'

function fakeDatabase() {
  const data = { users: [], sessions: [], chats: [] }
  const equal = (a, b) => String(a) === String(b)
  const matches = (item, query) => Object.entries(query).every(([key, value]) => {
    if (key === 'turns.id') return !item.turns?.some((turn) => turn.id === value.$ne)
    if (key === 'turns.499') return (item.turns?.length ?? 0) <= 499
    if (value?.$gt) return item[key] > value.$gt
    return equal(item[key], value)
  })
  return {
    data,
    collection(name) {
      return {
        async findOne(query) {
          return data[name].find((item) => matches(item, query)) ?? null
        },
        find(query) {
          return { sort: () => ({ toArray: async () => data[name].filter((item) => matches(item, query)).sort((a, b) => b.updated_at - a.updated_at) }) }
        },
        async updateOne(query, update, options = {}) {
          let item = data[name].find((entry) => matches(entry, query))
          if (!item && options.upsert) {
            if (data[name].some((entry) => equal(entry._id, query._id))) {
              throw new MongoServerError({ message: 'duplicate', code: 11000 })
            }
            item = { _id: query._id, user_id: query.user_id, ...update.$setOnInsert, turns: [] }
            data[name].push(item)
          }
          if (item) {
            Object.assign(item, update.$set)
            if (update.$push) item.turns.push(update.$push.turns)
          }
        },
        async deleteMany(query) {
          const before = data[name].length
          data[name] = data[name].filter((item) => !matches(item, query))
          return { deletedCount: before - data[name].length }
        },
        async deleteOne(query) {
          const index = data[name].findIndex((item) => matches(item, query))
          if (index === -1) return { deletedCount: 0 }
          data[name].splice(index, 1)
          return { deletedCount: 1 }
        },
      }
    },
  }
}

function userSession(db, role = 'user') {
  const user = { _id: new ObjectId(), email: `${randomUUID()}@example.com`, role }
  const token = randomUUID()
  db.data.users.push(user)
  db.data.sessions.push({
    _id: createHash('sha256').update(token).digest('hex'),
    user_id: user._id,
    expires_at: new Date(Date.now() + 60000),
  })
  return { user, cookie: `mindscope_session=${token}` }
}

const turn = {
  text: 'I feel stressed',
  reply: 'Thank you for sharing.',
  analysis: { emotion: 'Stressed', risk: 'Low', crisis: false, suggestions: ['Take a break'] },
}

test('requires authentication, user role and explicit consent', async () => {
  const db = fakeDatabase()
  const app = createApp(db)
  const regular = userSession(db)
  const professional = userSession(db, 'professional')
  const id = randomUUID()
  const turnId = randomUUID()
  assert.equal((await request(app).get('/api/chats')).status, 401)
  assert.equal((await request(app).get('/api/chats').set('Cookie', professional.cookie)).status, 403)
  assert.deepEqual((await request(app).get('/api/chats').set('Cookie', regular.cookie)).body, { consent: false, chats: [] })
  assert.equal((await request(app).put(`/api/chats/${id}/turns/${turnId}`).set('Cookie', regular.cookie).send(turn)).status, 403)
  assert.equal((await request(app).post('/api/chats/consent').set('Cookie', regular.cookie).send({ consent: false })).status, 422)
  assert.equal((await request(app).post('/api/chats/consent').set('Cookie', regular.cookie).send({ consent: true })).status, 200)
  assert.equal((await request(app).put(`/api/chats/${id}/turns/${turnId}`).set('Cookie', regular.cookie).send(turn)).status, 200)
  regular.user.role = 'admin'
  assert.equal((await request(app).get('/api/chats').set('Cookie', regular.cookie)).status, 403)
})

test('persists separate conversations, prevents cross-user access, and makes retries idempotent', async () => {
  const db = fakeDatabase()
  const app = createApp(db)
  const first = userSession(db)
  const second = userSession(db)
  first.user.chat_consent_at = new Date()
  second.user.chat_consent_at = new Date()
  const chatId = randomUUID()
  const otherChat = randomUUID()
  const turnId = randomUUID()
  const save = () => request(app).put(`/api/chats/${chatId}/turns/${turnId}`).set('Cookie', first.cookie).send(turn)
  assert.equal((await save()).status, 200)
  assert.equal((await save()).body.turns.length, 1)
  assert.equal((await request(app).put(`/api/chats/${chatId}/turns/${randomUUID()}`).set('Cookie', first.cookie).send({ ...turn, text: 'Second message' })).body.turns.length, 2)
  assert.equal((await request(app).put(`/api/chats/${otherChat}/turns/${randomUUID()}`).set('Cookie', second.cookie).send(turn)).status, 200)
  assert.deepEqual((await request(app).get('/api/chats').set('Cookie', first.cookie)).body.chats.map((chat) => chat.id), [chatId])
  assert.equal((await request(app).get(`/api/chats/${chatId}`).set('Cookie', first.cookie)).body.turns[1].text, 'Second message')
  assert.equal((await request(app).get(`/api/chats/${chatId}`).set('Cookie', second.cookie)).status, 404)
  assert.equal((await request(app).put(`/api/chats/${chatId}/turns/${randomUUID()}`).set('Cookie', second.cookie).send(turn)).status, 404)
  assert.equal((await request(app).put(`/api/chats/${chatId}/turns/${randomUUID()}`).set('Cookie', first.cookie).send({ ...turn, text: ' '.repeat(5) })).status, 422)
  db.data.chats[0].turns = Array.from({ length: 500 }, (_, i) => ({ id: String(i) }))
  assert.equal((await request(app).put(`/api/chats/${chatId}/turns/${randomUUID()}`).set('Cookie', first.cookie).send(turn)).status, 409)
})

test("returns mood insights only for the signed-in user's chats", async () => {
  const db = fakeDatabase()
  const app = createApp(db)
  const owner = userSession(db)
  const other = userSession(db)
  assert.deepEqual((await request(app).get('/api/chats/insights').set('Cookie', owner.cookie)).body, { consent: false, entries: [] })
  owner.user.chat_consent_at = new Date()
  other.user.chat_consent_at = new Date()
  const chatId = randomUUID()
  await request(app).put(`/api/chats/${chatId}/turns/${randomUUID()}`).set('Cookie', owner.cookie).send(turn)
  await request(app).put(`/api/chats/${randomUUID()}/turns/${randomUUID()}`).set('Cookie', other.cookie).send(turn)
  const { body } = await request(app).get('/api/chats/insights').set('Cookie', owner.cookie)
  assert.equal(body.consent, true)
  assert.equal(body.entries.length, 1)
  assert.equal(body.entries[0].chat_id, chatId)
  assert.equal(body.entries[0].emotion, 'Stressed')
  assert.equal((await request(app).get('/api/chats/insights')).status, 401)
})

test("deletes only the signed-in user's chat", async () => {
  const db = fakeDatabase()
  const app = createApp(db)
  const owner = userSession(db)
  const other = userSession(db)
  owner.user.chat_consent_at = new Date()
  other.user.chat_consent_at = new Date()
  const chatId = randomUUID()
  const turnId = randomUUID()
  await request(app).put(`/api/chats/${chatId}/turns/${turnId}`).set('Cookie', owner.cookie).send(turn)

  assert.equal((await request(app).delete(`/api/chats/${chatId}`).set('Cookie', other.cookie)).status, 404)
  assert.equal((await request(app).delete('/api/chats/not-a-uuid').set('Cookie', owner.cookie)).status, 404)
  assert.deepEqual(
    (await request(app).delete(`/api/chats/${chatId}`).set('Cookie', owner.cookie)).body,
    { deleted: true },
  )
  assert.deepEqual((await request(app).get('/api/chats').set('Cookie', owner.cookie)).body.chats, [])
})

test('deletes all of the signed-in user chats and turns history off', async () => {
  const db = fakeDatabase()
  const app = createApp(db)
  const owner = userSession(db)
  const other = userSession(db)
  owner.user.chat_consent_at = new Date()
  other.user.chat_consent_at = new Date()
  await request(app).put(`/api/chats/${randomUUID()}/turns/${randomUUID()}`).set('Cookie', owner.cookie).send(turn)
  await request(app).put(`/api/chats/${randomUUID()}/turns/${randomUUID()}`).set('Cookie', other.cookie).send(turn)
  const { body } = await request(app).delete('/api/chats').set('Cookie', owner.cookie)
  assert.deepEqual(body, { deleted: 1, consent: false })
  assert.equal(db.data.chats.length, 1)
  assert.equal(Boolean(owner.user.chat_consent_at), false)
  assert.equal((await request(app).delete('/api/chats')).status, 401)
})
