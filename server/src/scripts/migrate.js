import mongoose from 'mongoose'
import dns from 'node:dns'
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { config } from '../config.js'

dns.setServers(['8.8.8.8', '1.1.1.1'])

const MIGRATIONS_DIR = path.resolve(process.cwd(), 'src/migrations')

async function connectWithRetry() {
  while (true) {
    try {
      if (!config.mongoUri) {
        throw new Error('MONGODB_URI is missing from .env')
      }
      await mongoose.connect(config.mongoUri, {
        dbName: config.mongoDb,
        serverSelectionTimeoutMS: 10000,
      })
      console.log('[db] MongoDB connected for migrations')
      break
    } catch (err) {
      console.error('[db] Connection failed:', err.message)
      console.log('[db] Retrying in 5 seconds...')
      await new Promise(resolve => setTimeout(resolve, 5000))
    }
  }
}

async function runMigrations() {
  await connectWithRetry()

  const db = mongoose.connection.db
  const migrationCollection = db.collection('migrations')

  const files = fs.readdirSync(MIGRATIONS_DIR)
    .filter(f => f.endsWith('.js'))
    .sort()

  console.log(`[migrate] Found ${files.length} migration file(s)`)

  for (const file of files) {
    const already = await migrationCollection.findOne({ name: file })
    if (already) {
      console.log(`[migrate] Skipping ${file} (already run)`)
      continue
    }

    console.log(`[migrate] Running ${file}...`)
    const mod = await import(pathToFileURL(path.join(MIGRATIONS_DIR, file)).href)
    if (typeof mod.up === 'function') {
      await mod.up(db)
    }

    await migrationCollection.insertOne({
      name: file,
      ranAt: new Date(),
    })
    console.log(`[migrate] Completed ${file}`)
  }

  await mongoose.disconnect()
  console.log('[migrate] All migrations processed')
}

runMigrations().catch(err => {
  console.error('[migrate] failed:', err.message)
  process.exit(1)
})
