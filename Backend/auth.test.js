import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { test } from 'node:test'
import argon2 from 'argon2'
import { MongoServerError, ObjectId } from 'mongodb'
import request from 'supertest'
import { createApp } from './app.js'

function fakeDatabase() {
  const data = { users: [], sessions: [] }
  return {
    data,
    collection(name) {
      return {
        async insertOne(document) {
          if (name === 'users' && data.users.some((user) => user.email === document.email)) {
            throw new MongoServerError({ message: 'duplicate', code: 11000 })
          }
          const item = { ...document, _id: document._id ?? new ObjectId() }
          data[name].push(item)
          return { insertedId: item._id }
        },
        async findOne(query) {
          return data[name].find((item) => Object.entries(query).every(([key, value]) => {
            if (value && value.$gt) return item[key] > value.$gt
            return String(item[key]) === String(value)
          })) ?? null
        },
        async deleteOne(query) {
          const index = data[name].findIndex((item) => item._id === query._id)
          if (index >= 0) data[name].splice(index, 1)
        },
      }
    },
  }
}

const signupData = {
  email: 'User@example.com',
  phone: '+973 1234 5678',
  emergency_contact_name: 'Emergency Contact',
  emergency_contact_phone: '+973 1234 5679',
  password: 'a secure password',
}

test('signup, login, and logout preserve the authentication contract', async () => {
  const db = fakeDatabase()
  const agent = request.agent(createApp(db))
  assert.equal((await agent.get('/api/auth/me')).status, 401)
  const signup = await agent.post('/api/auth/signup').send({ ...signupData, role: 'admin' })
  assert.equal(signup.status, 201)
  assert.deepEqual(signup.body, { email: 'user@example.com', role: 'user' })
  assert.match(signup.headers['set-cookie'][0], /HttpOnly/)
  assert.match(signup.headers['set-cookie'][0], /SameSite=Strict/)
  assert.equal(db.data.users[0].emergency_contact_name, 'Emergency Contact')
  assert.equal(db.data.users[0].emergency_contact_phone, '+973 1234 5679')
  assert.equal('password' in db.data.users[0], false)
  assert.equal(await argon2.verify(db.data.users[0].password_hash, signupData.password), true)
  assert.equal((await agent.get('/api/auth/me')).status, 200)
  assert.equal((await agent.post('/api/auth/logout')).status, 200)
  assert.equal((await agent.get('/api/auth/me')).status, 401)
  assert.equal((await agent.post('/api/auth/login').send({ email: 'USER@example.com', password: 'wrong' })).status, 401)
  assert.equal((await agent.post('/api/auth/login').send({ email: 'USER@example.com', password: signupData.password })).status, 200)
  assert.deepEqual((await agent.get('/api/auth/me')).body, { email: 'user@example.com', role: 'user' })
})

test('validates input and rejects duplicate email case-insensitively', async () => {
  const agent = request(createApp(fakeDatabase()))
  for (const overrides of [
    { email: 'invalid' }, { password: 'short' }, { phone: 'invalid' },
    { emergency_contact_phone: 'invalid' }, { emergency_contact_name: '   ' },
    { emergency_contact_name: 123 },
  ]) {
    assert.equal((await agent.post('/api/auth/signup').send({ ...signupData, ...overrides })).status, 422)
  }
  assert.equal((await agent.post('/api/auth/signup').send(signupData)).status, 201)
  assert.equal((await agent.post('/api/auth/signup').send({ ...signupData, email: 'USER@example.com' })).status, 409)
})

test('reads role changes and rejects expired sessions and invalid roles', async () => {
  const db = fakeDatabase()
  const agent = request.agent(createApp(db))
  await agent.post('/api/auth/signup').send(signupData)
  const user = db.data.users[0]
  for (const role of ['professional', 'admin']) {
    user.role = role
    assert.equal((await agent.get('/api/auth/me')).body.role, role)
  }
  delete user.role
  assert.equal((await agent.get('/api/auth/me')).body.role, 'user')
  user.role = 'unexpected'
  assert.equal((await agent.get('/api/auth/me')).status, 403)
  assert.equal((await agent.post('/api/auth/login').send({ email: signupData.email, password: signupData.password })).status, 403)
  db.data.sessions[0].expires_at = new Date(Date.now() - 1000)
  assert.equal((await agent.get('/api/auth/me')).status, 401)
})

test('supports existing Python Argon2 hashes and session tokens', async () => {
  const db = fakeDatabase()
  const userId = new ObjectId()
  // Hash and password from the argon2-cffi documentation.
  db.data.users.push({
    _id: userId,
    email: 'old@example.com',
    password_hash: '$argon2id$v=19$m=65536,t=3,p=4$MIIRqgvgQbgj220jfp0MPA$YfwJSVjtjSU0zzV/P3S9nnQ/USre2wvJMjfCIjrTQbg',
  })
  const token = 'existing-session-token'
  db.data.sessions.push({
    _id: createHash('sha256').update(token).digest('hex'),
    user_id: userId,
    expires_at: new Date(Date.now() + 60000),
  })
  const app = createApp(db)
  assert.equal((await request(app).get('/api/auth/me').set('Cookie', `mindscope_session=${token}`)).status, 200)
  const login = await request(app).post('/api/auth/login').send({ email: 'old@example.com', password: 'correct horse battery staple' })
  assert.equal(login.status, 200)
  assert.deepEqual(login.body, { email: 'old@example.com', role: 'user' })
})

test('secure cookies and database errors are surfaced', async () => {
  const app = createApp(fakeDatabase(), { cookieSecure: true })
  const result = await request(app).post('/api/auth/signup').send(signupData)
  assert.match(result.headers['set-cookie'][0], /Secure/)
  const broken = createApp({ collection: () => ({ findOne: async () => { throw new MongoServerError({ message: 'private database details' }) } }) })
  const response = await request(broken).post('/api/auth/login').send({ email: signupData.email, password: signupData.password })
  assert.equal(response.status, 503)
  assert.equal(response.body.detail, 'Database unavailable. Please try again later.')
})
