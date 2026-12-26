import type { ActiveContext } from '../useActive'
import { PinnedPanel } from './PinnedPanel'
import { RailPanel } from './RailPanel'
import { useNarrowWindow } from './useNarrowWindow'

export function TabsPanel({ active }: { active: ActiveContext }) {
  // In a narrow window the board needs the room, so the panel waits in the rail.
  const narrow = useNarrowWindow()
  const mode = narrow ? 'rail' : (active.settings?.sidebarMode ?? 'pinned')
  return mode === 'rail' ? <RailPanel active={active} /> : <PinnedPanel active={active} />
}
