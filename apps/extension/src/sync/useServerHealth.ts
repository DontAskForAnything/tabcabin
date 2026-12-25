import { useEffect, useState } from 'react'
import { SyncClient } from './client'
import { isSyncServer } from './serverName'

export type Health =
  | { state: 'checking' | 'down' }
  | { state: 'ok'; version: string; google: boolean; signup: boolean; account: boolean }

/** Whether the sync server answers, and which sign-in options it offers. */
export function useServerHealth(serverUrl: string | null | undefined): Health {
  const [health, setHealth] = useState<Health>({ state: 'checking' })
  useEffect(() => {
    if (!serverUrl) return
    let cancelled = false
    setHealth({ state: 'checking' })
    new SyncClient(serverUrl)
      .health()
      .then((res) => {
        if (cancelled) return
        setHealth(
          isSyncServer(res.name)
            ? {
                state: 'ok',
                version: res.version,
                google: res.auth?.google ?? false,
                // Older servers don't say; keep offering signup there.
                signup: res.auth?.signup ?? true,
                account: res.auth?.account ?? false,
              }
            : { state: 'down' },
        )
      })
      .catch(() => !cancelled && setHealth({ state: 'down' }))
    return () => {
      cancelled = true
    }
  }, [serverUrl])
  return health
}
