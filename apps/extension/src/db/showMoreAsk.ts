import { DAY } from './activity/days'
import { db } from './db'

/**
 * Someone who often clicks "Show more" gets a corner card that offers to show more items in every
 * group. It counts the clicks of the last week; "Not now" waits a month and starts counting again,
 * an answer ends it. Kept in this browser only.
 */
const KEY = 'showMore.ask'

const CLICKS = 5
const WITHIN = 7 * DAY
const AGAIN_AFTER = 30 * DAY

export interface ShowMoreAsk {
  /** When "Show more" was clicked, newest last (only the last few are kept). */
  clicks: number[]
  state: 'counting' | 'done'
  /** After "Not now": not before this moment. */
  askAgainAt?: number
}

export function isDue(ask: ShowMoreAsk | undefined, now: number): boolean {
  if (!ask || ask.state === 'done' || now < (ask.askAgainAt ?? 0)) return false
  return ask.clicks.filter((at) => now - at <= WITHIN).length >= CLICKS
}

export async function getShowMoreAsk(): Promise<ShowMoreAsk | undefined> {
  return (await db.meta.get(KEY))?.value as ShowMoreAsk | undefined
}

async function update(change: (ask: ShowMoreAsk) => ShowMoreAsk) {
  await db.transaction('rw', db.meta, async () => {
    const ask = (await getShowMoreAsk()) ?? { clicks: [], state: 'counting' }
    await db.meta.put({ key: KEY, value: change(ask) })
  })
}

export function noteShowMore(now = Date.now()) {
  return update((ask) =>
    ask.state === 'done' ? ask : { ...ask, clicks: [...ask.clicks, now].slice(-CLICKS) },
  )
}

/** "Not now": a month of quiet, then five new clicks bring it back. */
export function askShowMoreLater(now = Date.now()) {
  return update((ask) => ({ ...ask, clicks: [], askAgainAt: now + AGAIN_AFTER }))
}

export function stopAskingShowMore() {
  return update((ask) => ({ ...ask, state: 'done' }))
}
