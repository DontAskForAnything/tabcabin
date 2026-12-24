import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { getAsk, isDue } from '@/feedback/ask'
import { useSyncServer } from '@/sync/server'
import { useReviewsUrl } from './useReviewsUrl'

/**
 * Whether the feedback question takes the corner now (it shows only where it can rate or send).
 * Other corner cards wait while it does.
 */
export function useFeedbackShown(): boolean {
  const ask = useLiveQuery(getAsk, [])
  const server = useSyncServer()
  const reviews = useReviewsUrl()
  const [now] = useState(Date.now)
  return isDue(ask, now) && (!!reviews || !!server)
}
