import { useEffect } from 'react'
import { isTyping, matchesShortcut } from '@/lib/keys'
import { workspaceKey } from '@/lib/workspaceKey'
import { useUi } from '@/state/ui'
import { undoLast } from '@/state/undo'
import { useBoardActions } from './board/actions'
import { setActiveCategory, setActiveWorkspace, type ActiveContext } from './useActive'

export function useGlobalShortcuts(active: ActiveContext) {
  const actions = useBoardActions(active)
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const { settings, workspace, workspaces, categories } = active
      const ui = useUi.getState()
      if (event.key === 'Escape' && ui.selection.length) {
        ui.clearSelection()
        return
      }
      // Escape in a popup only closes it.
      const inPopup =
        event.target instanceof Element &&
        !!event.target.closest('[data-radix-popper-content-wrapper], [role="dialog"]')
      if (event.key === 'Escape' && ui.tagFilter.length && !ui.modal && !inPopup) {
        ui.clearTagFilter()
        return
      }
      if (!settings) return
      const shortcuts = settings.shortcuts
      if (matchesShortcut(event, shortcuts.search)) {
        event.preventDefault()
        ui.openModal({ type: 'search' })
        return
      }
      if (matchesShortcut(event, shortcuts.workspaces)) {
        event.preventDefault()
        ui.openModal({ type: 'workspaces' })
        return
      }
      if (matchesShortcut(event, shortcuts.bin)) {
        event.preventDefault()
        ui.openModal({ type: 'bin' })
        return
      }
      if (isTyping(event) || ui.modal) return
      if ((event.metaKey || event.ctrlKey) && !event.shiftKey && event.key.toLowerCase() === 'z') {
        event.preventDefault()
        void undoLast()
        return
      }
      if (event.key === '?' && !event.metaKey && !event.ctrlKey && !event.altKey) {
        event.preventDefault()
        ui.openModal({ type: 'shortcuts' })
        return
      }
      if (matchesShortcut(event, shortcuts.newGroup)) {
        event.preventDefault()
        void actions.createGroup()
        return
      }
      const workspaceNumber = workspaceKey(event)
      if (workspaceNumber !== null) {
        const target = workspaces?.[workspaceNumber - 1]
        if (target) {
          event.preventDefault()
          void setActiveWorkspace(target.id)
        }
        return
      }
      if (
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey &&
        /^[1-9]$/.test(event.key) &&
        workspace &&
        categories
      ) {
        // Right after a workspace switch the list can still hold the previous workspace's categories.
        const target = categories[Number(event.key) - 1]
        if (target?.workspaceId === workspace.id)
          void setActiveCategory(settings, workspace.id, target.id)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [active, actions])
}
