import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
import dotenv from 'dotenv'
import { MongoClient } from 'mongodb'
import { createApp } from './app.js'

dotenv.config({ path: resolve(dirname(fileURLToPath(import.meta.url)), '..', '.env'), quiet: true })

const uri = process.env.MONGODB_URI
if (!uri) throw new Error('MONGODB_URI must be set in the project .env file.')

const client = new MongoClient(uri, { serverSelectionTimeoutMS: 5000 })
try {
  await client.connect()
  const db = client.db(process.env.MONGODB_DATABASE || 'mindscope')
  await db.command({ ping: 1 })
  await db.collection('users').createIndex({ email: 1 }, { unique: true })
  await db.collection('sessions').createIndex({ expires_at: 1 }, { expireAfterSeconds: 0 })
  await db.collection('chats').createIndex({ user_id: 1, updated_at: -1 })
  const app = createApp(db, { cookieSecure: process.env.COOKIE_SECURE?.toLowerCase() === 'true' })
  const server = app.listen(8000, '127.0.0.1', () => console.log('MindScope API listening on http://127.0.0.1:8000'))
  server.on('error', async () => {
    console.error('Could not start the API server.')
    await client.close()
    process.exitCode = 1
  })
  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.on(signal, () => server.close(async () => {
      await client.close()
      process.exit(0)
    }))
  }
} catch (error) {
  await client.close()
  console.error('Could not connect to MongoDB or initialize the database.', {
    type: error.name,
    code: error.code,
  })
  process.exitCode = 1
}
