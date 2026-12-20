import { type Change, purge, type TemplateId } from '@tabcabin/core'
import { applyChanges } from './apply'
import { db } from './db'
import { untouchedRows } from './starter'

/**
 * The welcome dialog. The first start opens it next to the starter workspace; finishing or
 * closing it marks it done. Installs from before it existed have no row and never see it.
 */
export const ONBOARDING_KEY = 'onboarding'

export type Onboarding =
  { state: 'open'; starterId: string; seededAt: number; template?: TemplateId } | { state: 'done' }

export async function getOnboarding(): Promise<Onboarding | null> {
  const row = await db.meta.get(ONBOARDING_KEY)
  return (row?.value as Onboarding | undefined) ?? null
}

/** Opens the welcome dialog for a starter workspace, unless it was already seen. */
export async function openOnboarding(starterId: string, seededAt: number) {
  if (await db.meta.get(ONBOARDING_KEY)) return
  const value: Onboarding = { state: 'open', starterId, seededAt }
  await db.meta.put({ key: ONBOARDING_KEY, value })
}

/**
 * A template added from the website during the first start (often right after installing): the
 * welcome dialog then skips asking how to start.
 */
export async function startedWithTemplate(template: TemplateId) {
  const onboarding = await getOnboarding()
  if (onboarding?.state !== 'open') return
  const value: Onboarding = { ...onboarding, template }
  await db.meta.put({ key: ONBOARDING_KEY, value })
}

export async function finishOnboarding() {
  const value: Onboarding = { state: 'done' }
  await db.meta.put({ key: ONBOARDING_KEY, value })
}

/**
 * Removes the starter workspace when the user starts differently, but only while nothing in it
 * has changed since it was created. Returns whether it was removed.
 */
export async function removeStarter(): Promise<boolean> {
  const onboarding = await getOnboarding()
  if (onboarding?.state !== 'open') return false
  const rows = await untouchedRows(onboarding.starterId)
  if (!rows) return false
  const changes: Change[] = [
    ...rows.items.map((row) => purge('item', row.id)),
    ...rows.groups.map((row) => purge('group', row.id)),
    ...rows.categories.map((row) => purge('category', row.id)),
    purge('workspace', rows.workspace.id),
  ]
  await applyChanges(changes)
  return true
}
