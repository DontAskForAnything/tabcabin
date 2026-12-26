import { makeWorkspace } from '@tabcabin/core'
import { eq } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'
import { records, sessions, users } from '../src/db/schema'
import { createSession, createUser, pruneSessions } from '../src/users'
import { testApp } from './helpers'

const json = (body: unknown, token: string, method = 'POST') => ({
  method,
  headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
  body: JSON.stringify(body),
})

async function signedIn(passwordAccount = true) {
  const t = testApp()
  await createUser(t.db, { username: 'anna', password: 'correct horse' })
  if (!passwordAccount) t.db.update(users).set({ passwordHash: '' }).run()
  const id = t.db.select().from(users).get()!.id
  const { token } = createSession(t.db, id, { ttlMs: 86_400_000 })
  // Something to delete with the account.
  const row = makeWorkspace({ name: 'Home', position: 'a0' }, { now: Date.now() })
  await t.app.request(
    '/sync/push',
    json({ changes: [{ type: 'put', entity: 'workspace', row }] }, token),
  )
  return { ...t, token, id }
}

describe('deleting an account', () => {
  it('needs the password, then removes the account and everything in it', async () => {
    const { app, db, token, id } = await signedIn()
    expect(
      (await app.request('/auth/me', json({ password: 'wrong horse' }, token, 'DELETE'))).status,
    ).toBe(401)
    expect(db.select().from(users).all()).toHaveLength(1)

    const res = await app.request('/auth/me', json({ password: 'correct horse' }, token, 'DELETE'))
    expect(res.status).toBe(204)
    expect(db.select().from(users).all()).toHaveLength(0)
    expect(db.select().from(records).where(eq(records.userId, id)).all()).toHaveLength(0)
    expect(
      (await app.request('/auth/me', { headers: { Authorization: `Bearer ${token}` } })).status,
    ).toBe(401)
  })

  it('stops guessing after a few wrong passwords', async () => {
    const { app, token } = await signedIn()
    for (let i = 0; i < 8; i++)
      await app.request('/auth/me', json({ password: `wrong ${i}` }, token, 'DELETE'))
    const res = await app.request('/auth/me', json({ password: 'correct horse' }, token, 'DELETE'))
    expect(res.status).toBe(429)
  })

  it('asks an account without a password to type its username', async () => {
    const { app, db, token } = await signedIn(false)
    const me = await app.request('/auth/me', { headers: { Authorization: `Bearer ${token}` } })
    expect(await me.json()).toMatchObject({ password: false })
    expect(
      (await app.request('/auth/me', json({ username: 'someone' }, token, 'DELETE'))).status,
    ).toBe(401)
    expect(
      (await app.request('/auth/me', json({ username: 'Anna' }, token, 'DELETE'))).status,
    ).toBe(204)
    expect(db.select().from(users).all()).toHaveLength(0)
  })

  it('is announced in /health', async () => {
    const { app } = testApp()
    expect(await (await app.request('/health')).json()).toMatchObject({ auth: { account: true } })
  })
})

describe('changing the password', () => {
  it('needs the current one, keeps this device and signs out the others', async () => {
    const { app, db, token, id } = await signedIn()
    const other = createSession(db, id, { ttlMs: 86_400_000 }).token
    const change = (current: string, password: string) =>
      app.request('/auth/password', json({ current, password }, token))

    expect((await change('wrong horse', 'battery staple')).status).toBe(401)
    expect((await change('correct horse', 'short')).status).toBe(400)
    expect((await change('correct horse', 'battery staple')).status).toBe(204)

    const me = (t: string) => app.request('/auth/me', { headers: { Authorization: `Bearer ${t}` } })
    expect((await me(token)).status).toBe(200)
    expect((await me(other)).status).toBe(401)
    const login = (password: string) =>
      app.request('/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'anna', password }),
      })
    expect((await login('correct horse')).status).toBe(401)
    expect((await login('battery staple')).status).toBe(200)
  })

  it('is refused for an account without a password', async () => {
    const { app, token } = await signedIn(false)
    const res = await app.request(
      '/auth/password',
      json({ current: '', password: 'battery staple' }, token),
    )
    expect(res.status).toBe(409)
  })
})

describe('old sessions', () => {
  it('are swept once they ran out, live ones stay', async () => {
    const { db, id } = await signedIn()
    createSession(db, id, { ttlMs: 1000, now: 0 })
    expect(db.select().from(sessions).all()).toHaveLength(2)
    expect(pruneSessions(db, Date.now())).toBe(1)
    expect(db.select().from(sessions).all()).toHaveLength(1)
  })
})
