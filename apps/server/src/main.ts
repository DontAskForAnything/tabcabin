import { serve } from '@hono/node-server'
import { mkdirSync } from 'node:fs'
import { createApp } from './app'
import { loadConfig } from './config'
import { openDatabase } from './db/client'
import { databaseFile } from './db/file'
import { migrationsFolder } from './paths'
import { ensureAdmin, pruneSessions } from './users'

const config = loadConfig()
mkdirSync(config.dataDir, { recursive: true })
const { db, sqlite } = openDatabase(databaseFile(config.dataDir), migrationsFolder())
const admin = await ensureAdmin(db, config.admin)
if (admin) console.log(`Created the first account: ${admin.username}`)
const app = createApp({ db, config })

// Sessions that ran out stay in the database until they are swept: at start and every six hours.
const sweep = () => pruneSessions(db)
sweep()
setInterval(sweep, 6 * 60 * 60_000).unref()

const server = serve({ fetch: app.fetch, port: config.port, hostname: config.host }, (info) => {
  console.log(`TabCabin server listening on http://${info.address}:${info.port}`)
})

function shutdown(signal: string) {
  console.log(`${signal} received, shutting down`)
  server.close(() => {
    sqlite.close()
    process.exit(0)
  })
  setTimeout(() => process.exit(1), 10_000).unref()
}
process.on('SIGTERM', () => shutdown('SIGTERM'))
process.on('SIGINT', () => shutdown('SIGINT'))
