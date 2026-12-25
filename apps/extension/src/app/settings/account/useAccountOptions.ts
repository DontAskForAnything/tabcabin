import { useEffect, useState } from 'react'
import { SyncClient } from '@/sync/client'
import type { Account } from '@/sync/state'
import { useServerHealth } from '@/sync/useServerHealth'

export interface AccountOptions {
  /** The server can delete the account (older servers can't, so the button stays hidden). */
  canDelete: boolean
  /** The account signs in with a password: deleting asks for it, and it can be changed. */
  password: boolean | null
}

/** What Settings can do with the signed-in account on its server. */
export function useAccountOptions(account: Account): AccountOptions {
  const health = useServerHealth(account.serverUrl)
  const canDelete = health.state === 'ok' && health.account
  const [password, setPassword] = useState<boolean | null>(null)

  useEffect(() => {
    if (!canDelete || !account.token) return
    let cancelled = false
    new SyncClient(account.serverUrl, account.token)
      .me()
      .then((me) => !cancelled && setPassword(me.password ?? null))
      .catch(() => undefined)
    return () => {
      cancelled = true
    }
  }, [canDelete, account.serverUrl, account.token])

  return { canDelete, password }
}
