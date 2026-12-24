import { create } from 'zustand'

/** When this page opened: items changed after it stay in view (see `visibleCount`). */
export const PAGE_OPENED = Date.now()

/**
 * Which groups show all their items, kept for as long as the page is open: a new tab starts with
 * every group short again.
 */
interface ShowMoreState {
  expanded: Record<string, boolean>
  /** After "Show fewer", only changes from then on keep items in view. */
  since: Record<string, number>
  /** Items that have to stay in view, such as a search result shown on the board. */
  reveal: Record<string, readonly string[]>
  setExpanded: (groupId: string, expanded: boolean) => void
  revealItem: (groupId: string, itemId: string) => void
}

export const useShowMoreState = create<ShowMoreState>((set) => ({
  expanded: {},
  since: {},
  reveal: {},
  setExpanded: (groupId, expanded) =>
    set((s) => ({
      expanded: { ...s.expanded, [groupId]: expanded },
      ...(expanded
        ? {}
        : { since: { ...s.since, [groupId]: Date.now() }, reveal: { ...s.reveal, [groupId]: [] } }),
    })),
  revealItem: (groupId, itemId) =>
    set((s) =>
      s.reveal[groupId]?.includes(itemId)
        ? s
        : { reveal: { ...s.reveal, [groupId]: [...(s.reveal[groupId] ?? []), itemId] } },
    ),
}))
