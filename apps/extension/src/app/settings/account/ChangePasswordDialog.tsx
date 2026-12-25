import { Button, Modal, PasswordField, toast } from '@tabcabin/ui'
import { LoaderCircle } from 'lucide-react'
import { type FormEvent, useEffect, useState } from 'react'
import { useT } from '@/i18n'
import { ApiError, SyncClient } from '@/sync/client'
import type { Account } from '@/sync/state'

const MIN_LENGTH = 8

const ERRORS: Record<string, 'account.wrongPassword' | 'account.tooMany'> = {
  invalid_credentials: 'account.wrongPassword',
  too_many_attempts: 'account.tooMany',
}

/** A new password for an account that signs in with one. Other computers sign in again. */
export function ChangePasswordDialog({
  account,
  open,
  onOpenChange,
}: {
  account: Account
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const t = useT()
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setCurrent('')
    setNext('')
    setError(null)
  }, [open])

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (busy || !current) return
    if (next.length < MIN_LENGTH) return setError(t('account.passwordShort', { count: MIN_LENGTH }))
    setBusy(true)
    setError(null)
    try {
      await new SyncClient(account.serverUrl, account.token).changePassword(current, next)
      onOpenChange(false)
      toast({ title: t('account.passwordChanged'), tone: 'success' })
    } catch (caught) {
      const code = caught instanceof ApiError ? caught.code : ''
      setError(t(ERRORS[code] ?? 'account.failed'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal
      open={open}
      onOpenChange={(value) => !busy && onOpenChange(value)}
      title={t('account.changePassword')}
      description={t('account.changePasswordHint')}
      size="sm"
    >
      <form onSubmit={(event) => void submit(event)} className="flex flex-col gap-4">
        <PasswordField
          label={t('account.currentPassword')}
          autoComplete="current-password"
          value={current}
          onChange={(event) => setCurrent(event.target.value)}
        />
        <PasswordField
          label={t('account.newPassword')}
          autoComplete="new-password"
          value={next}
          onChange={(event) => setNext(event.target.value)}
        />
        {error && (
          <p role="alert" className="text-[13px] text-danger">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" disabled={busy} onClick={() => onOpenChange(false)}>
            {t('common.cancel')}
          </Button>
          <Button
            type="submit"
            variant="primary"
            disabled={busy || !current || !next}
            icon={
              busy ? (
                <LoaderCircle size={15} className="animate-spin motion-reduce:animate-none" />
              ) : undefined
            }
          >
            {t('account.savePassword')}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
