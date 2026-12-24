import type { ItemsPerGroup } from '@/settings/settings'

/** Hiding fewer than this is not worth it: the button takes about as much room as the items. */
const MIN_HIDDEN = 3
/**
 * One change touches all its items at the same moment. More than this many came from an import or
 * "Save all tabs", not from someone placing a few by hand: those stay behind "Show more".
 */
const MAX_CHANGED = 5

export interface VisibleOptions {
  limit: ItemsPerGroup
  /** "Show more" was clicked. */
  expanded: boolean
  /** Items changed after this moment (added, moved here, edited) are never hidden. */
  since: number
  /** Items someone has to see, such as a search result shown on the board. */
  reveal: ReadonlySet<string>
}

/**
 * How many of a group's items to show: the first `limit`, stretched to the last item that has to
 * be seen or was changed since `since` (a few at most), so nothing that was just dropped, written
 * or found ends up behind "Show more". Items are never hidden out of order.
 */
export function visibleCount(
  items: readonly { id: string; updatedAt: number }[],
  { limit, expanded, since, reveal }: VisibleOptions,
): number {
  if (expanded || limit === 'all' || items.length - limit < MIN_HIDDEN) return items.length
  const hidden = items.slice(limit)
  const batches = new Map<number, number>()
  for (const item of hidden)
    if (item.updatedAt > since) batches.set(item.updatedAt, (batches.get(item.updatedAt) ?? 0) + 1)
  const keep = (item: { id: string; updatedAt: number }) =>
    reveal.has(item.id) ||
    (item.updatedAt > since && (batches.get(item.updatedAt) ?? 0) <= MAX_CHANGED)
  let count = limit
  hidden.forEach((item, index) => {
    if (keep(item)) count = limit + index + 1
  })
  return items.length - count < MIN_HIDDEN ? items.length : count
}
