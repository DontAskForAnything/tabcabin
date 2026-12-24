import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { noteShowMore } from '@/db/showMoreAsk'
import type { ItemsPerGroup } from '@/settings/settings'
import { useUi } from '@/state/ui'
import { growFrom, shrinkTo } from './animateHeight'
import { PAGE_OPENED, useShowMoreState } from './store'
import { visibleCount } from './visibleCount'

const NONE: readonly string[] = []

/**
 * The items a long group shows before "Show more", and the button's toggle. Put `boxRef` on the
 * element around the item list: it grows and shrinks smoothly when the group opens or closes.
 */
export function useShowMore<T extends { id: string; updatedAt: number }>(
  groupId: string,
  items: T[],
  limit: ItemsPerGroup,
) {
  const expanded = useShowMoreState((s) => s.expanded[groupId] ?? false)
  const since = useShowMoreState((s) => s.since[groupId] ?? PAGE_OPENED)
  const reveal = useShowMoreState((s) => s.reveal[groupId] ?? NONE)
  const flashId = useUi((s) => s.flashItemId)
  const boxRef = useRef<HTMLDivElement>(null)
  const grownFrom = useRef<{ height: number; count: number } | null>(null)

  // A search result or a duplicate shown on the board is never left behind "Show more".
  useEffect(() => {
    if (flashId && items.some((item) => item.id === flashId))
      useShowMoreState.getState().revealItem(groupId, flashId)
  }, [flashId, items, groupId])

  const count = useMemo(
    () => visibleCount(items, { limit, expanded, since, reveal: new Set(reveal) }),
    [items, limit, expanded, since, reveal],
  )

  useLayoutEffect(() => {
    const from = grownFrom.current
    grownFrom.current = null
    if (from && boxRef.current) growFrom(boxRef.current, from.height, from.count)
  }, [count])

  const toggle = () => {
    const box = boxRef.current
    const { setExpanded } = useShowMoreState.getState()
    if (!expanded) {
      if (box) grownFrom.current = { height: box.getBoundingClientRect().height, count }
      setExpanded(groupId, true)
      void noteShowMore()
      return
    }
    const keep = visibleCount(items, {
      limit,
      expanded: false,
      since: Date.now(),
      reveal: new Set(),
    })
    const close = () => {
      setExpanded(groupId, false)
      // Back to the top of the group when it was scrolled out of sight (only up and down: the
      // board itself must not move sideways). The sticky top bar covers the top of the page.
      const card = box?.closest('section')
      const bar = parseFloat(document.documentElement.style.scrollPaddingTop) || 0
      const top = card ? card.getBoundingClientRect().top - bar : 0
      if (top < 0) window.scrollBy({ top: top - 8, behavior: 'smooth' })
    }
    if (box) shrinkTo(box, keep, close)
    else close()
  }

  // "Show fewer" only where closing would hide something.
  const closable = useMemo(
    () =>
      expanded &&
      visibleCount(items, { limit, expanded: false, since, reveal: new Set(reveal) }) <
        items.length,
    [items, limit, expanded, since, reveal],
  )

  return {
    shown: count < items.length ? items.slice(0, count) : items,
    hidden: items.length - count,
    expanded: closable,
    toggle,
    boxRef,
  }
}
