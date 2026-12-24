import { describe, expect, it } from 'vitest'
import { DAY } from './activity/days'
import { isDue, type ShowMoreAsk } from './showMoreAsk'

const now = 100 * DAY
const ask = (clicks: number[], extra: Partial<ShowMoreAsk> = {}): ShowMoreAsk => ({
  clicks,
  state: 'counting',
  ...extra,
})

describe('show more question', () => {
  it('is due after five clicks within a week', () => {
    expect(isDue(undefined, now)).toBe(false)
    expect(isDue(ask([1, 2, 3, 4].map((d) => now - d * DAY)), now)).toBe(false)
    expect(isDue(ask([0, 1, 2, 3, 4].map((d) => now - d * DAY)), now)).toBe(true)
    expect(isDue(ask([0, 1, 2, 3, 8].map((d) => now - d * DAY)), now)).toBe(false)
  })

  it('waits after "Not now" and never comes back once answered', () => {
    const clicks = [0, 0, 0, 0, 0].map(() => now)
    expect(isDue(ask(clicks, { askAgainAt: now + DAY }), now)).toBe(false)
    expect(isDue(ask(clicks, { askAgainAt: now - DAY }), now)).toBe(true)
    expect(isDue(ask(clicks, { state: 'done' }), now)).toBe(false)
  })
})
