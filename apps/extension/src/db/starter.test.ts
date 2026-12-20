import { beforeEach, describe, expect, it } from 'vitest'
import { startWith } from '@/app/onboarding/start'
import { db } from './db'
import { createGroup, createWorkspace } from './repo'
import { ensureSeed, type SeedText } from './seed'
import { forgetUntouchedStarter, untouchedStarter } from './starter'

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

describe('starter', () => {
  it('is the seeded workspace until something in it changes', async () => {
    const starterId = await ensureSeed(seedText)
    expect((await untouchedStarter())?.workspace.id).toBe(starterId)
    await tick()
    await createGroup((await db.categories.toArray())[0]!.id, { title: 'Mine' })
    expect(await untouchedStarter()).toBeNull()
  })

  it('is found by the seeding time on installs from before the mark', async () => {
    const starterId = await ensureSeed(seedText)
    await db.meta.delete('starter')
    expect((await untouchedStarter())?.workspace.id).toBe(starterId)
  })

  it('moves to the board picked in the welcome dialog', async () => {
    await ensureSeed(seedText)
    await startWith('empty', { t: (key) => key, locale: 'en', settings: undefined })
    const starter = await untouchedStarter()
    expect(starter?.categories).toHaveLength(1)
    expect(await db.workspaces.count()).toBe(1)
    expect(starter?.workspace.id).toBe((await db.workspaces.toArray())[0]!.id)
  })

  it('is forgotten from this browser only, with nothing left to sync', async () => {
    await ensureSeed(seedText)
    const work = await createWorkspace({ name: 'Work', categoryName: 'Today' })
    await forgetUntouchedStarter()
    expect((await db.workspaces.toArray()).map((row) => row.id)).toEqual([work.workspaceId])
    expect(await db.groups.count()).toBe(0)
    expect(await db.items.count()).toBe(0)
    const queued = await db.outbox.toArray()
    expect(queued.every((entry) => entry.type === 'put')).toBe(true)
    expect(queued.map((entry) => entry.entity).sort()).toEqual(['category', 'workspace'])
  })
})
