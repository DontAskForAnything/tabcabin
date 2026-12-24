const EASE = 'cubic-bezier(0.2, 0.75, 0.2, 1)'

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** A longer change takes a little longer, so a hundred items don't snap open. */
const duration = (distance: number) => Math.min(520, 240 + Math.abs(distance) / 10)

/** The items of the group's own list (not those inside stacks or under links). */
function rows(box: HTMLElement): HTMLElement[] {
  const list = box.querySelector<HTMLElement>('[data-list-id]')
  return list ? [...list.querySelectorAll<HTMLElement>(':scope > [data-dnd-item]')] : []
}

/**
 * Grows the box from the height it had to the one it has now, and lets the items from `from` on
 * slide in one after another.
 */
export function growFrom(box: HTMLElement, height: number, from: number) {
  if (reducedMotion()) return
  const target = box.getBoundingClientRect().height
  if (target <= height) return
  box.style.overflow = 'hidden'
  const grow = box.animate([{ height: `${height}px` }, { height: `${target}px` }], {
    duration: duration(target - height),
    easing: EASE,
  })
  grow.onfinish = grow.oncancel = () => {
    box.style.overflow = ''
  }
  rows(box)
    .slice(from)
    .forEach((row, i) =>
      row.animate(
        [
          { opacity: 0, transform: 'translateY(-4px)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 320, delay: Math.min(i * 14, 280), easing: EASE, fill: 'backwards' },
      ),
    )
}

/**
 * Shrinks the box until only its first `keep` items show, then calls `done` (which hides the
 * rest). Without motion it calls `done` right away.
 */
export function shrinkTo(box: HTMLElement, keep: number, done: () => void) {
  const last = rows(box)[keep - 1]
  if (reducedMotion() || !last) return done()
  const top = box.getBoundingClientRect().top
  const height = box.getBoundingClientRect().height
  const target = last.getBoundingClientRect().bottom - top
  box.style.overflow = 'hidden'
  const shrink = box.animate([{ height: `${height}px` }, { height: `${target}px` }], {
    duration: duration(height - target),
    easing: EASE,
    fill: 'forwards',
  })
  shrink.onfinish = () => {
    done()
    // Let React drop the hidden items before the box takes its own height again.
    requestAnimationFrame(() => {
      shrink.cancel()
      box.style.overflow = ''
    })
  }
}
