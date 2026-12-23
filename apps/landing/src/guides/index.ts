/**
 * The guides under /guides/. Each one answers a question people search for, and goes live on its
 * `published` day: the site only builds the guides whose day has come, and the Guides workflow
 * (.github/workflows/guides.yml) rebuilds the site on those mornings. The text of each guide is
 * the .astro file with the same name in this folder.
 */
export interface Guide {
  slug: string
  title: string
  /** A shorter title for search results, when `title` is longer than ~50 characters. */
  searchTitle?: string
  /** Meta description for search results (up to ~155 characters). */
  description: string
  /** One line for the list of guides. */
  summary: string
  /** Short name for the breadcrumb trail. */
  crumb: string
  /** The day it goes live, as YYYY-MM-DD (UTC). */
  published: string
  /** The day it was last changed in a way readers would notice, as YYYY-MM-DD. */
  updated?: string
  minutes: number
}

const all: Guide[] = [
  {
    slug: 'save-all-open-tabs-chrome',
    title: 'How to save all your open tabs in Chrome',
    description:
      'Three ways to save every open tab in Chrome: a bookmarks folder, a saved tab group or a board with notes and search. Step by step, with the shortcuts.',
    summary: 'A bookmarks folder, a saved tab group or a board, with the shortcuts for each.',
    crumb: 'Save all open tabs',
    published: '2026-10-18',
    minutes: 4,
  },
  {
    slug: 'export-onetab-tabs',
    title: 'How to export your tabs from OneTab',
    description:
      'Without its paid sync, OneTab keeps your tabs in one browser. Export every list to a text file in four steps, keep it as a backup and move it to a board.',
    summary: 'Keep a backup of every OneTab list and move it to a board with notes and search.',
    crumb: 'Export from OneTab',
    published: '2026-10-20',
    updated: '2026-11-02',
    minutes: 3,
  },
  {
    slug: 'sync-tabs-without-google-account',
    title: 'How to sync tabs between computers without a Google account',
    searchTitle: 'Sync tabs without a Google account: 3 ways',
    description:
      'Chrome syncs tabs only through a Google account. Three other ways to keep the same tabs on every computer: a file, a TabCabin account or your own server.',
    summary: 'A bookmarks file, an account with a username and password, or a server of your own.',
    crumb: 'Sync without a Google account',
    published: '2026-10-27',
    minutes: 4,
  },
  {
    slug: 'change-new-tab-page-chrome',
    title: 'How to change the new tab page in Chrome',
    description:
      'Chrome lets you change the look of its new tab page, not what it shows. How to customize it, and how to put your own boards of links there instead.',
    summary: 'Customize Chrome’s own page, or put your own boards there with an extension.',
    crumb: 'Change the new tab page',
    published: '2026-11-03',
    minutes: 4,
  },
  {
    slug: 'tag-bookmarks-chrome',
    title: 'How to tag bookmarks in Chrome',
    description:
      'Chrome bookmarks have folders, not tags. Three ways to tag them anyway: words in the name, a tagging extension, or boards with coloured tags and a filter.',
    summary: 'Words in the bookmark name, a tagging extension, or coloured tags with a filter.',
    crumb: 'Tag bookmarks in Chrome',
    published: '2026-12-01',
    minutes: 4,
  },
  {
    slug: 'export-toby-collections',
    title: 'How to export your collections from Toby',
    description:
      'Toby exports one workspace at a time, as JSON, HTML or a text list. How to export every collection with its notes and tags, and where to move them.',
    summary: 'Export each workspace with its notes and tags, then move it to bookmarks or a board.',
    crumb: 'Export from Toby',
    published: '2026-12-29',
    minutes: 4,
  },
  {
    slug: 'tab-sync-server-raspberry-pi',
    title: 'How to run your own tab sync server on a Raspberry Pi',
    searchTitle: 'Your own tab sync server on a Raspberry Pi',
    description:
      'Keep your tabs and boards on a Raspberry Pi at home: install Docker, start the TabCabin server with one command and build the extension with its address.',
    summary: 'Docker on a Pi, one command to start, and an extension built with your address.',
    crumb: 'Sync server on a Raspberry Pi',
    published: '2027-01-05',
    minutes: 6,
  },
  {
    slug: 'chrome-tab-groups-vs-tab-manager',
    title: 'Chrome tab groups or a tab manager: which one to use',
    searchTitle: 'Chrome tab groups vs a tab manager',
    description:
      'Tab groups organise the tabs you have open; a tab manager keeps the pages you want to come back to. What each is good for, and how to use both together.',
    summary: 'What tab groups do well, where they fall short, and how to use both together.',
    crumb: 'Tab groups or a tab manager',
    published: '2027-01-12',
    minutes: 4,
  },
]

// `astro dev` shows every guide, so the next ones can be checked before their day.
const today = new Date().toISOString().slice(0, 10)

/** The guides that are live, newest first. */
export const guides = all
  .filter((guide) => import.meta.env.DEV || guide.published <= today)
  .sort((a, b) => b.published.localeCompare(a.published))

export const guidePath = (slug: string) => `/guides/${slug}/`
