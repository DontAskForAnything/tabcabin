# Roadmap

What's planned for TabCabin. Finished items move to the [changelog](CHANGELOG.md).

## New

- [ ] Boards on the web: sign in on the website and use it on a phone, maybe as an installable app
      (PWA)
- [ ] Big boards stay fast: a long group shows its first items and "Show N more", groups out of
      sight draw when you scroll to them; Settings sets how many items a group shows (or all), and
      someone who often clicks "Show more" gets a corner card that offers to show more by default
- [ ] Number keys 1–9 switch workspaces (in the order of the workspace menu, which shows the
      numbers)
- [ ] Delete your account from Settings → Account & sync: a clear warning that it can't be undone,
      a button that unlocks after 5 seconds, and everything on the server is removed
- [ ] Change your password from Settings → Account & sync (only for accounts that sign in with a
      password)

## Fixes

- [ ] Privacy page: ask for account deletion and questions by e-mail instead of a GitHub issue
- [ ] Sync server: limit the size of every request, not only sync uploads
- [ ] Update the sync server's and the website's dependencies
- [ ] CSV export: cells that start with `=`, `+`, `-` or `@` are not read as formulas by
      spreadsheet apps
- [ ] Importing a list of links: very long runs of spaces in a line no longer slow it down
- [ ] Sync: a computer with a wrong clock can't hide edits made on other computers
- [ ] Live sync: a change that arrives while another one is being sent is not delayed
- [ ] Narrow windows: the open-tabs panel hides itself and the board never scrolls sideways
- [ ] Sync server: remove expired sign-ins and very old deleted rows

## Polish

- [ ] End-to-end tests run on the same build as the store version
- [ ] Remove unused code

## Website

- [ ] Guides: a new one every Tuesday again (moving from Toby, your own sync server on a Raspberry
      Pi, tab groups or a tab manager, and a queue for January)
