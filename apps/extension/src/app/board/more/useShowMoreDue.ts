import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { getShowMoreAsk, isDue } from '@/db/showMoreAsk'
import type { Settings } from '@/settings/settings'

/** Whether the corner card that offers to show more of each group is due. */
export function useShowMoreDue(settings: Settings | undefined): boolean {
  const ask = useLiveQuery(getShowMoreAsk, [])
  const [now] = useState(Date.now)
  return !!settings && settings.itemsPerGroup !== 'all' && isDue(ask, now)
}
