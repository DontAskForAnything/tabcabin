import { Button, Field, Modal, PasswordField, toast } from '@tabcabin/ui'
import { LoaderCircle, TriangleAlert } from 'lucide-react'
import { type FormEvent, useEffect, useState } from 'react'
import { useT } from '@/i18n'
import { ApiError, SyncClient } from '@/sync/client'
import type { Account } from '@/sync/state'
import { requestSignOut } from './requestSignOut'

/** Seconds before the delete button works, so nobody deletes an account in passing. */
const WAIT = 5

const ERRORS: Record<string, 'account.wrongPassword' | 'account.tooMany'> = {
  invalid_credentials: 'account.wrongPassword',
  too_many_attempts: 'account.tooMany',
}

/**
 * Deleting the account: a plain warning that it can't be undone, the password again (or the
 * username for accounts that sign in with Google), and a button that waits a few seconds. The
 * boards in this browser stay, signed out.
 */
export function DeleteAccountDialog({
  account,
  password,
  open,
  onOpenChange,
}: {
  account: Account
  password: boolean
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const t = useT()
  const [value, setValue] = useState('')
  const [left, setLeft] = useState(WAIT)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setValue('')
    setError(null)
    setLeft(WAIT)
    const timer = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000)
    return () => clearInterval(timer)
  }, [open])

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (left > 0 || !value || busy) return
    setBusy(true)
    setError(null)
    try {
      await new SyncClient(account.serverUrl, account.token).deleteAccount(
        password ? { password: value } : { username: value },
      )
      await requestSignOut({ remove: false, force: true })
      onOpenChange(false)
      toast({ title: t('account.deleted'), tone: 'success' })
    } catch (caught) {
      const code = caught instanceof ApiError ? caught.code : ''
      setError(
        code === 'invalid_credentials' && !password
          ? t('account.wrongUsername')
          : t(ERRORS[code] ?? 'account.failed'),
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal
      open={open}
      onOpenChange={(next) => !busy && onOpenChange(next)}
      title={t('account.deleteTitle')}
      size="md"
    >
      <form onSubmit={(event) => void submit(event)} className="flex flex-col gap-4">
        <div className="flex gap-3 rounded-[14px] bg-danger-soft p-4 text-[13.5px] leading-relaxed text-ink-2">
          <TriangleAlert size={18} className="mt-0.5 shrink-0 text-danger" aria-hidden />
          <div className="flex flex-col gap-2">
            <p className="font-semibold text-ink">{t('account.deleteLead')}</p>
            <p>{t('account.deleteText')}</p>
            <p>{t('account.deleteKeep')}</p>
          </div>
        </div>
        {password ? (
          <PasswordField
            label={t('account.deletePassword')}
            autoComplete="current-password"
            value={value}
            onChange={(event) => setValue(event.target.value)}
          />
        ) : (
          <Field
            label={t('account.deleteUsername', { username: account.user.username })}
            autoComplete="off"
            value={value}
            onChange={(event) => setValue(event.target.value)}
          />
        )}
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
            variant="danger"
            disabled={left > 0 || !value || busy}
            icon={
              busy ? (
                <LoaderCircle size={15} className="animate-spin motion-reduce:animate-none" />
              ) : undefined
            }
          >
            {left > 0 ? t('account.deleteWait', { seconds: left }) : t('account.deleteButton')}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
