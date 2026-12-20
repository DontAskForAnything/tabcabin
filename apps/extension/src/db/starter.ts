import type { Category, EntityType, Group, Item, Workspace } from '@tabcabin/core'
import { db } from './db'

/**
 * The board the first start made: the starter workspace, or the one picked in the welcome dialog
 * in its place. Local only. Until something in it changes it holds nothing of the user's, so
 * signing in neither asks about it nor uploads it as a second copy of the account's boards.
 */
const STARTER_KEY = 'starter'

export interface WorkspaceRows {
  workspace: Workspace
  categories: Category[]
  groups: Group[]
  items: Item[]
}

export async function markStarter(workspaceId: string) {
  await db.meta.put({ key: STARTER_KEY, value: workspaceId })
}

/**
 * Every row of a workspace while nothing in it has changed since it was made and nothing in it
 * has a reminder, else null.
 */
export async function untouchedRows(workspaceId: string): Promise<WorkspaceRows | null> {
  const workspace = await db.workspaces.get(workspaceId)
  if (!workspace) return null
  const categories = await db.categories.where('workspaceId').equals(workspaceId).toArray()
  const groups = await db.groups
    .where('categoryId')
    .anyOf(categories.map((row) => row.id))
    .toArray()
  const items = await db.items
    .where('groupId')
    .anyOf(groups.map((row) => row.id))
    .toArray()
  const reminders = await db.reminders
    .where('itemId')
    .anyOf(items.map((row) => row.id))
    .count()
  const rows = [workspace, ...categories, ...groups, ...items]
  if (reminders > 0 || rows.some((row) => row.updatedAt > workspace.createdAt)) return null
  return { workspace, categories, groups, items }
}

/** Installs from before the mark find the starter by the time it was made. */
async function seededWorkspaceId(): Promise<string | undefined> {
  const seededAt = (await db.meta.get('seeded'))?.value
  if (typeof seededAt !== 'number') return undefined
  return (await db.workspaces.filter((row) => row.createdAt === seededAt).first())?.id
}

/** The first start's board while it is untouched, else null. */
export async function untouchedStarter(): Promise<WorkspaceRows | null> {
  const marked = (await db.meta.get(STARTER_KEY))?.value
  const id = typeof marked === 'string' ? marked : await seededWorkspaceId()
  return id ? untouchedRows(id) : null
}

/**
 * Deletes the untouched starter from this browser only, with nothing queued for sync: used when
 * the account already has boards of its own.
 */
export async function forgetUntouchedStarter() {
  await db.transaction(
    'rw',
    [db.meta, db.workspaces, db.categories, db.groups, db.items, db.reminders, db.outbox],
    async () => {
      const starter = await untouchedStarter()
      if (!starter) return
      const { workspace, categories, groups, items } = starter
      const key =
        (entity: EntityType) =>
        (row: { id: string }): [EntityType, string] => [entity, row.id]
      await Promise.all([
        db.workspaces.delete(workspace.id),
        db.categories.bulkDelete(categories.map((row) => row.id)),
        db.groups.bulkDelete(groups.map((row) => row.id)),
        db.items.bulkDelete(items.map((row) => row.id)),
        db.outbox.bulkDelete([
          key('workspace')(workspace),
          ...categories.map(key('category')),
          ...groups.map(key('group')),
          ...items.map(key('item')),
        ]),
      ])
    },
  )
}
