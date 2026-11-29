// @ts-check
import sitemap from '@astrojs/sitemap'
import { thirdPartyLicenses } from '@tabcabin/ui/vite/licenses'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'astro/config'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { parseChangelog } from './src/changelog/parse.ts'
import { guidePath, guides } from './src/guides/index.ts'
import { versus, versusPath } from './src/versus.ts'

// Set SITE_URL to the real address when deploying (used for canonical links, Open Graph and the sitemap).
const site = process.env.SITE_URL || 'https://tabs.example.com'
const [latest] = parseChangelog(
  readFileSync(new URL('../../CHANGELOG.md', import.meta.url), 'utf8'),
)

export default defineConfig({
  site,
  // Pages live in folders (/privacy/), so every link and canonical address ends with a slash.
  trailingSlash: 'always',
  // The goodbye page opens only when the extension is removed.
  integrations: [
    sitemap({
      filter: (page) => !page.includes('/404') && !page.includes('/bye/') && !page.includes('/s/'),
      // Guides, head-to-head pages and the changelog tell search engines the day they last
      // changed, so a new one is fetched soon.
      serialize(item) {
        if (latest && item.url.endsWith('/changelog/')) return { ...item, lastmod: latest.date }
        const page =
          guides.find((entry) => item.url.endsWith(guidePath(entry.slug))) ??
          versus.find((entry) => item.url.endsWith(versusPath(entry.slug)))
        return page ? { ...item, lastmod: page.updated ?? page.published } : item
      },
    }),
  ],
  vite: {
    plugins: [
      tailwindcss(),
      thirdPartyLicenses({
        product: 'The TabCabin website',
        // Icons are inlined into the HTML at build time and motion only re-exports its parts, so
        // neither shows up in the client bundle on its own.
        extraFiles: ['lucide-static', 'motion'].map((name) =>
          createRequire(import.meta.url).resolve(`${name}/package.json`),
        ),
      }),
    ],
    server: { fs: { allow: ['../..'] } },
  },
  build: { inlineStylesheets: 'always' },
})
