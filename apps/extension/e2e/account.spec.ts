import { type BrowserContext, type Page } from '@playwright/test'
import { expect, test } from './fixtures'
import { accountDialog, openBoard, signIn, startSyncServer, type SyncServer } from './syncServer'

let server: SyncServer

// Each test gets its own server: deleting the account leaves nothing for the next one.
test.beforeEach(async () => {
  server = await startSyncServer()
})

test.afterEach(() => server.stop())

async function signedIn(context: BrowserContext): Promise<Page> {
  const page = await openBoard(context, server.url)
  await signIn(page)
  const keepBoth = page.getByRole('button', { name: /Keep both/ })
  const done = page.getByRole('heading', { name: 'You’re signed in' })
  await expect(keepBoth.or(done)).toBeVisible()
  if (await keepBoth.isVisible()) await keepBoth.click()
  await page.getByRole('button', { name: 'Open my boards' }).click()
  await expect(page.getByRole('heading', { name: 'Quick links' })).toBeVisible()
  return page
}

const login = (password: string) =>
  fetch(`${server.url}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'michal', password }),
  })

test('deletes the account after a pause and the password; the boards stay', async ({ context }) => {
  const page = await signedIn(context)
  const settings = await accountDialog(page)
  await settings.getByRole('button', { name: 'Delete account…' }).click()

  const dialog = page.getByRole('dialog', { name: 'Delete your account?' })
  await expect(dialog).toContainText('This can’t be undone.')
  const button = dialog.getByRole('button', { name: /^Delete account/ })
  await expect(button).toBeDisabled()
  await expect(button).toHaveText(/\(\d\)/)

  await dialog.getByLabel('Your password', { exact: true }).fill('wrong horse')
  await expect(button).toBeEnabled({ timeout: 8000 })
  await button.click()
  await expect(dialog.getByRole('alert')).toHaveText('That password isn’t right.')

  await dialog.getByLabel('Your password', { exact: true }).fill('correct horse')
  await button.click()
  await expect(page.getByText('Your account is deleted.', { exact: false })).toBeVisible()
  await expect(dialog).toBeHidden()
  expect((await login('correct horse')).status).toBe(401)

  await page.keyboard.press('Escape')
  await expect(page.getByRole('heading', { name: 'Quick links' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Sign in to sync' })).toBeVisible()
})

test('changes the password; this browser stays signed in', async ({ context }) => {
  const page = await signedIn(context)
  const settings = await accountDialog(page)
  await settings.getByRole('button', { name: 'Change password' }).click()
  const dialog = page.getByRole('dialog', { name: 'Change password' })
  const save = dialog.getByRole('button', { name: 'Change password' })

  await dialog.getByLabel('Current password', { exact: true }).fill('correct horse')
  await dialog.getByLabel('New password', { exact: true }).fill('short')
  await save.click()
  await expect(dialog.getByRole('alert')).toHaveText('Use at least 8 characters.')

  await dialog.getByLabel('Current password', { exact: true }).fill('wrong horse')
  await dialog.getByLabel('New password', { exact: true }).fill('battery staple')
  await save.click()
  await expect(dialog.getByRole('alert')).toHaveText('That password isn’t right.')

  await dialog.getByLabel('Current password', { exact: true }).fill('correct horse')
  await save.click()
  await expect(page.getByText('Password changed')).toBeVisible()
  expect((await login('correct horse')).status).toBe(401)
  expect((await login('battery staple')).status).toBe(200)
  await expect(settings.getByRole('button', { name: 'Sign out' })).toBeVisible()
})
