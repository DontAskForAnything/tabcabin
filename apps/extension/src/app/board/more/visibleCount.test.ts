import { describe, expect, it } from 'vitest'
import { visibleCount } from './visibleCount'

/** `changed` items were changed after the page opened, each at its own moment; `batch` all at once. */
const items = (n: number, changed: number[] = [], batch: number[] = []) =>
  Array.from({ length: n }, (_, i) => ({
    id: `i${i}`,
    updatedAt: batch.includes(i) ? 200 : changed.includes(i) ? 300 + i : 100,
  }))
const base = { limit: 20 as const, expanded: false, since: 150, reveal: new Set<string>() }

describe('visibleCount', () => {
  it('shows the first items of a long group', () => {
    expect(visibleCount(items(100), base)).toBe(20)
  })

  it('shows everything when expanded, set to all, or when only a few would be hidden', () => {
    expect(visibleCount(items(100), { ...base, expanded: true })).toBe(100)
    expect(visibleCount(items(100), { ...base, limit: 'all' })).toBe(100)
    expect(visibleCount(items(22), base)).toBe(22)
    expect(visibleCount(items(23), base)).toBe(20)
  })

  it('never hides an item changed since the page opened, nor anything before it', () => {
    expect(visibleCount(items(100, [20]), base)).toBe(21)
    expect(visibleCount(items(100, [3, 40]), base)).toBe(41)
    // Stretching to within a few of the end shows the rest too.
    expect(visibleCount(items(100, [98]), base)).toBe(100)
  })

  it('keeps a bulk change (an import, "Save all tabs") behind the button', () => {
    const many = Array.from({ length: 40 }, (_, i) => 20 + i)
    expect(visibleCount(items(100, [], many), base)).toBe(20)
    expect(visibleCount(items(100, [], many), { ...base, reveal: new Set(['i30']) })).toBe(31)
    // A note written after the import still shows.
    expect(visibleCount(items(100, [70], many), base)).toBe(71)
    // A few items moved together show.
    expect(visibleCount(items(100, [], [30, 31, 32]), base)).toBe(33)
  })

  it('shows an item that has to be seen', () => {
    expect(visibleCount(items(100), { ...base, reveal: new Set(['i60']) })).toBe(61)
  })

  it('counts changes only after the last "Show fewer"', () => {
    expect(visibleCount(items(100, [50]), { ...base, since: 400 })).toBe(20)
  })
})
