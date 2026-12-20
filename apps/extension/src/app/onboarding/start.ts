import { TEMPLATES, type TemplateId, templateWorkspace } from '@/data/templates'
import { removeStarter } from '@/db/onboarding'
import { createWorkspace } from '@/db/repo'
import { markStarter } from '@/db/starter'
import type { Locale, Translate } from '@/i18n'
import type { Settings } from '@/settings/settings'
import { setActiveCategory } from '../useActive'

export type StartChoice = 'starter' | 'empty' | TemplateId

/**
 * Sets up the board picked in the welcome dialog. The starter workspace is already there; any
 * other start replaces it (unless it has been changed in the meantime, then both stay).
 */
export async function startWith(
  choice: StartChoice,
  { t, locale, settings }: { t: Translate; locale: Locale; settings: Settings | undefined },
) {
  if (choice === 'starter') return
  await removeStarter()
  const template = TEMPLATES.find((item) => item.id === choice)
  const created = await createWorkspace(
    template
      ? templateWorkspace(template, locale, t)
      : { name: t('seed.workspace'), emoji: '🏡', categoryName: t('workspace.mainCategory') },
  )
  // Until it is changed, this board counts as the first start's, like the starter it replaces.
  await markStarter(created.workspaceId)
  if (settings) await setActiveCategory(settings, created.workspaceId, created.categoryId)
}
