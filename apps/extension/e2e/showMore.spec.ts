import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { type BrowserContext, type Page } from '@playwright/test'
import { expect, test } from './fixtures'

/** A bookmarks file with folders of links: "Reading" with `count`, then `extra` folders of 5. */
function bookmarks(count: number, extra = 0): string {
  const folder = (name: string, n: number, prefix: string) =>
    `<DT><H3>${name}</H3>\n<DL><p>\n${Array.from(
      { length: n },
      (_, i) => `<DT><A HREF="https://${prefix}${i}.example.com/">${prefix} ${i}</A>`,
    ).join('\n')}\n</DL><p>`
  const folders = [
    folder('Reading', count, 'Page'),
    ...Array.from({ length: extra }, (_, f) => folder(`Folder ${f}`, 5, `Far${f}-`)),
  ]
  const file = join(mkdtempSync(join(tmpdir(), 'tabcabin-more-')), 'bookmarks.html')
  writeFileSync(
    file,
    `<!DOCTYPE NETSCAPE-Bookmark-file-1>\n<DL><p>\n${folders.join('\n')}\n</DL><p>`,
  )
  return file
}

async function openSettings(page: Page, tab: string) {
  await page.getByRole('button', { name: 'More' }).first().click()
  await page.getByRole('menuitem', { name: 'Settings' }).click()
  await page.getByRole('dialog', { name: 'Settings' }).getByRole('tab', { name: tab }).click()
}

/** A board whose group "Reading" has 60 links (and `extra` small groups after it). */
async function longGroup(context: BrowserContext, extensionId: string, extra = 0) {
  const page = await context.newPage()
  await page.goto(`chrome-extension://${extensionId}/newtab.html`)
  await expect(page.getByRole('heading', { name: 'Quick links' })).toBeVisible()
  await openSettings(page, 'Data')
  await page
    .getByRole('dialog', { name: 'Settings' })
    .getByLabel('Import from a file')
    .setInputFiles(bookmarks(60, extra))
  await expect(page.getByText('Imported 1 workspace')).toBeVisible()
  await page.keyboard.press('Escape')
  const group = page.getByRole('region', { name: 'Reading' })
  return { page, group, links: group.getByRole('link', { name: /^Page \d+/ }) }
}

test('a long group shows its first links and the rest on request', async ({
  context,
  extensionId,
}) => {
  const { group, links } = await longGroup(context, extensionId)
  await expect(links).toHaveCount(20)
  await group.getByRole('button', { name: 'Show 40 more' }).click()
  await expect(links).toHaveCount(60)
  await expect(group.getByRole('link', { name: /^Page 59/ })).toBeVisible()
  await group.getByRole('button', { name: 'Show fewer' }).click()
  await expect(links).toHaveCount(20)
  await expect(group.getByRole('button', { name: 'Show 40 more' })).toBeVisible()
})

test('nothing found, saved or added hides behind "Show more"', async ({ context, extensionId }) => {
  const { page, group, links } = await longGroup(context, extensionId)
  await expect(links).toHaveCount(20)

  // A search result in the hidden part opens the group up to it.
  await page.keyboard.press('Control+k')
  await page.keyboard.type('Page 45')
  await expect(
    page
      .getByRole('dialog')
      .getByRole('button', { name: /^Page 45 / })
      .first(),
  ).toBeVisible()
  await page.keyboard.press('Control+Enter')
  await expect(group.getByRole('link', { name: /^Page 45/ })).toBeVisible()
  await expect(links).toHaveCount(46)

  // A note added at the end of the group stays in view.
  await group.getByRole('button', { name: 'Note or link' }).click()
  await group.getByPlaceholder('Write a note or paste a link…').fill('Read these first')
  await group.getByPlaceholder('Write a note or paste a link…').press('Enter')
  await expect(group.getByText('Read these first', { exact: true })).toBeVisible()
  await expect(links).toHaveCount(60)
})

test('Settings set how many items a group shows', async ({ context, extensionId }) => {
  const { page, group, links } = await longGroup(context, extensionId)
  await openSettings(page, 'General')
  await page.getByRole('radio', { name: 'All' }).click()
  await page.keyboard.press('Escape')
  await expect(links).toHaveCount(60)
  await expect(group.getByRole('button', { name: /^Show \d+ more$/ })).toHaveCount(0)

  await openSettings(page, 'General')
  await page.getByRole('radio', { name: '50' }).click()
  await page.keyboard.press('Escape')
  await expect(links).toHaveCount(50)
  await expect(group.getByRole('button', { name: 'Show 10 more' })).toBeVisible()
})

test('after a few "Show more" clicks a corner card offers to show everything', async ({
  context,
  extensionId,
}) => {
  const { page, group, links } = await longGroup(context, extensionId)
  for (let i = 0; i < 5; i++) {
    await group.getByRole('button', { name: 'Show 40 more' }).click()
    await group.getByRole('button', { name: 'Show fewer' }).click()
  }
  const card = page.getByRole('region', { name: 'Show more of each group?' })
  await expect(card).toBeVisible()
  await card.getByRole('button', { name: 'Show all' }).click()
  await expect(page.getByText('Groups show everything now')).toBeVisible()
  await expect(card).toBeHidden()
  await expect(links).toHaveCount(60)
})

test('groups far along the board are drawn when they come near or are searched for', async ({
  context,
  extensionId,
}) => {
  const { page } = await longGroup(context, extensionId, 30)
  const last = page.getByRole('region', { name: 'Folder 29' })
  await expect(last).toHaveCount(0)

  await page.keyboard.press('Control+k')
  await page.keyboard.type('Far29- 3')
  await expect(
    page
      .getByRole('dialog')
      .getByRole('button', { name: /^Far29- 3 / })
      .first(),
  ).toBeVisible()
  await page.keyboard.press('Control+Enter')
  await expect(last.getByRole('link', { name: /^Far29- 3/ })).toBeInViewport()

  // Scrolling back to the start draws the groups on the way.
  const middle = page.getByRole('region', { name: 'Folder 15' })
  await page.locator('[data-lazy-root]').evaluate((board) => board.scrollTo({ left: 0 }))
  await page
    .locator('[data-lazy-root]')
    .evaluate((board) => board.scrollTo({ left: board.scrollWidth / 2 }))
  await expect(middle.getByRole('link', { name: /^Far15- 0/ })).toBeVisible()
})
