import { INBOX_ID, makeWorkspace } from '@tabcabin/core'
import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '@/db/db'
import { addLinks, addNote, createWorkspace, ensureInbox } from '@/db/repo'
import { ensureSeed, type SeedText } from '@/db/seed'
import { firstSync } from './firstSync'
import { completeSignIn } from './session'
import { startServer } from './testServer'

const seedText: SeedText = {
  workspace: 'Personal',
  categories: ['Today', 'Read later', 'Projects'],
  quickLinks: 'Quick links',
  todo: 'To do',
  welcome: 'Welcome',
  readLater: 'Articles',
  tasks: ['a', 'b', 'c'],
  doneTask: 'done',
  welcomeNote: 'hi',
  tipNote: 'tip',
}

const tick = () => new Promise((resolve) => setTimeout(resolve, 5))

beforeEach(async () => {
  db.close()
  await db.delete()
  await db.open()
})

/** A server whose account already holds a workspace from another computer. */
async function accountWithBoards() {
  const server = await startServer()
  const laptop = await server.signIn()
  const row = makeWorkspace({ name: 'Laptop', position: 'a5' }, { now: Date.now() })
  await laptop.client.push([{ type: 'put', entity: 'workspace', row }])
  return { server, laptop: laptop.client }
}

async function signInHere(server: Awaited<ReturnType<typeof startServer>>) {
  const { client, token, user } = await server.signIn()
  return completeSignIn(client, { token, user, expiresAt: 0 }, null, 'password')
}

const names = async () => (await db.workspaces.toArray()).map((row) => row.name).sort()

describe('first sync', () => {
  it('takes the account’s boards without asking when this browser has only the starter', async () => {
    const { server } = await accountWithBoards()
    await ensureSeed(seedText)
    expect(await signInHere(server)).toBeNull()
    expect(await names()).toEqual(['Laptop'])
  })

  it('asks once something in the starter has changed', async () => {
    const { server } = await accountWithBoards()
    await ensureSeed(seedText)
    await tick()
    await addNote((await db.groups.toArray())[0]!.id, { text: 'mine' })
    expect(await signInHere(server)).not.toBeNull()
  })

  it('asks when pages wait in the Inbox next to the starter', async () => {
    const { server } = await accountWithBoards()
    await ensureSeed(seedText)
    await ensureInbox('Inbox')
    await addLinks(INBOX_ID, [{ url: 'https://example.com/a', title: 'A' }])
    expect(await signInHere(server)).not.toBeNull()
  })

  it('uploads the starter from the first computer of an account', async () => {
    const server = await startServer()
    await ensureSeed(seedText)
    expect(await signInHere(server)).toBeNull()
    const other = (await server.signIn()).client
    const uploaded = (await other.pull(0)).changes.filter((c) => c.entity === 'workspace')
    expect(uploaded).toHaveLength(1)
  })

  it('keeps both without a second starter when the account has boards', async () => {
    const { server, laptop } = await accountWithBoards()
    await ensureSeed(seedText)
    await createWorkspace({ name: 'Work', categoryName: 'Today' })
    await firstSync((await server.signIn()).client, 'merge')
    expect(await names()).toEqual(['Laptop', 'Work'])
    const onServer = (await laptop.pull(0)).changes.filter((c) => c.entity === 'workspace')
    expect(onServer).toHaveLength(2)
    expect(await db.outbox.count()).toBe(0)
  })
})
