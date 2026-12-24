import { type ReactNode, useEffect, useRef, useState } from 'react'
import type { BoardGroup } from '@/db/hooks'
import type { ItemsPerGroup } from '@/settings/settings'
import { useUi } from '@/state/ui'

/** How far ahead of the screen a group is drawn, so scrolling never meets an empty card. */
const AHEAD = 1200
const ROW = 58
const CHROME = 130

/**
 * A group far from the screen waits as an empty card of about its size and is drawn once it comes
 * near (then it stays). Boards with hundreds of groups open quickly this way. A group with an item
 * someone wants to see (a search result) is drawn at once.
 */
export function LazyGroup({
  group,
  eager,
  axis,
  width,
  limit,
  children,
}: {
  group: BoardGroup
  /** Drawn right away: the groups that fit on the first screen. */
  eager: boolean
  axis: 'x' | 'y'
  width?: number
  limit: ItemsPerGroup
  children: ReactNode
}) {
  const [near, setNear] = useState(eager)
  const ref = useRef<HTMLDivElement>(null)
  const wanted = useUi(
    (s) => s.flashItemId !== null && group.allItems.some((item) => item.id === s.flashItemId),
  )

  useEffect(() => {
    if (wanted) setNear(true)
  }, [wanted])

  useEffect(() => {
    const node = ref.current
    if (near || !node) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) setNear(true)
      },
      {
        // The board scrolls sideways inside its own box; elsewhere the page scrolls.
        root: node.closest<HTMLElement>('[data-lazy-root]'),
        rootMargin: axis === 'x' ? `0px ${AHEAD}px` : `${AHEAD}px 0px`,
      },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [near, axis])

  if (near || wanted) return children
  const rows = limit === 'all' ? group.items.length : Math.min(group.items.length, limit)
  return (
    <div
      ref={ref}
      aria-hidden
      data-dnd-group={group.id}
      style={{ width, height: group.collapsed ? CHROME - 40 : CHROME + rows * ROW }}
      className="shrink-0 rounded-card bg-card shadow-card"
    />
  )
}

/** How many groups fill the first screen of a board (with one or two to spare). */
export function eagerCount(axis: 'x' | 'y', groupWidth: number): number {
  if (typeof window === 'undefined') return 8
  return axis === 'x'
    ? Math.ceil(window.innerWidth / Math.max(groupWidth, 200)) + 2
    : Math.ceil(window.innerHeight / 240) + 2
}
