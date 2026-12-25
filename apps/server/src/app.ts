import { sql } from 'drizzle-orm'
import { Hono } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import { cors } from 'hono/cors'
import { secureHeaders } from 'hono/secure-headers'
import pkg from '../package.json' with { type: 'json' }
import type { Config } from './config'
import type { Db } from './db/client'
import { SignupGuard } from './auth/signupGuard'
import { authRoutes } from './routes/auth'
import { feedbackRoutes } from './routes/feedback'
import { googleRoutes } from './routes/google'
import { shareRoutes } from './routes/shares'
import { syncRoutes } from './routes/sync'
import { ChangeFeed } from './sync'

/** Largest request body outside sync uploads (sign-in, feedback, shares). */
export const MAX_BODY = 64 * 1024

export interface AppDeps {
  db: Db
  config: Config
  feed?: ChangeFeed
  /** Clock, replaceable in tests. */
  now?: () => number
  /** HTTP client for Google's token endpoint, replaceable in tests. */
  fetch?: typeof fetch
}

/**
 * Origins allowed to call the API: browser extensions, the server's own address and the website
 * (which reads shared groups).
 */
function allowedOrigin(origin: string, config: Config): string | null {
  if (/^(chrome|moz)-extension:\/\/[a-z0-9-]+$/i.test(origin)) return origin
  if (config.publicUrl && origin === config.publicUrl) return origin
  if (config.siteUrl && origin === new URL(config.siteUrl).origin) return origin
  return null
}

export function createApp({
  db,
  config,
  feed = new ChangeFeed(),
  now = Date.now,
  fetch: fetcher = fetch,
}: AppDeps) {
  const app = new Hono()

  app.use('*', secureHeaders())
  app.use(
    '*',
    cors({
      origin: (origin) => allowedOrigin(origin, config),
      allowHeaders: ['Authorization', 'Content-Type'],
      allowMethods: ['GET', 'POST', 'DELETE', 'OPTIONS'],
      maxAge: 600,
    }),
  )

  // Every request body is small except a sync upload, which has its own, larger limit. Without
  // this an unauthenticated request could make the server read any amount of data into memory.
  const smallBody = bodyLimit({
    maxSize: MAX_BODY,
    onError: (c) => c.json({ error: 'too_large' }, 413),
  })
  app.use('*', (c, next) => (c.req.path === '/sync/push' ? next() : smallBody(c, next)))

  app.get('/health', (c) => {
    db.get(sql`select 1`)
    return c.json({
      ok: true,
      name: 'tabcabin',
      version: pkg.version,
      // Lets the extension offer only the sign-in options this server has.
      auth: {
        password: true,
        google: config.google !== null,
        signup: config.allowSignup,
        // Settings can delete the account (and change its password, where it has one).
        account: true,
      },
      feedback: config.feedbackWebhook !== null,
    })
  })

  const signups = new SignupGuard(db, config)
  app.route('/auth/google', googleRoutes(db, config, now, fetcher, signups))
  app.route('/auth', authRoutes(db, config, now, signups))
  app.route('/', syncRoutes(db, config, feed, now))
  app.route('/', shareRoutes(db, config, now))
  app.route('/', feedbackRoutes(config, now, fetcher))

  // People who open the server in a browser land on the website: the server's own address goes to
  // its home page, any other address to the same path there (its 404 page for most).
  const site = config.siteUrl
  if (site) app.get('/', (c) => c.redirect(site, 302))
  app.notFound((c) =>
    site && c.req.method === 'GET' && /text\/html/.test(c.req.header('accept') ?? '')
      ? c.redirect(`${site}${c.req.path}`, 302)
      : c.json({ error: 'not_found' }, 404),
  )
  app.onError((error, c) => {
    console.error(error)
    return c.json({ error: 'internal' }, 500)
  })

  return app
}
