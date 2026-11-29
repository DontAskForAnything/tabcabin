/**
 * Reads CHANGELOG.md (Keep a Changelog: `## [1.5.0] — 2026-11-16`, a short summary, `### Added`
 * sections with `- ` items) into releases for the /changelog/ page. Unreleased work is left out.
 */
export type Block = { kind: 'p'; html: string } | { kind: 'ul'; items: string[] }

export interface Release {
  version: string
  /** YYYY-MM-DD */
  date: string
  summary: Block[]
  sections: { title: string; blocks: Block[] }[]
}

const escapeHtml = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/** `code`, **bold**, _italic_ and [links](…) inside one line of text, as HTML. */
export function inlineMarkdown(text: string): string {
  return escapeHtml(text)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[\s(])_([^_]+)_(?=[\s.,;:)]|$)/g, '$1<em>$2</em>')
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '<a href="$2">$1</a>')
}

/** Paragraphs and bullet lists; a line indented under a bullet continues it. */
function blocks(lines: string[]): Block[] {
  const out: ({ kind: 'p'; lines: string[] } | { kind: 'ul'; items: string[] })[] = []
  let open = false
  for (const line of lines) {
    const last = out.at(-1)
    if (line.startsWith('- ')) {
      if (last?.kind === 'ul') last.items.push(line.slice(2))
      else out.push({ kind: 'ul', items: [line.slice(2)] })
      open = true
    } else if (/^\s+\S/.test(line) && last?.kind === 'ul' && open) {
      last.items[last.items.length - 1] += ` ${line.trim()}`
    } else if (line.trim() === '') {
      open = false
    } else if (last?.kind === 'p' && open) {
      last.lines.push(line.trim())
    } else {
      out.push({ kind: 'p', lines: [line.trim()] })
      open = true
    }
  }
  return out.map((block) =>
    block.kind === 'p'
      ? { kind: 'p', html: inlineMarkdown(block.lines.join(' ')) }
      : { kind: 'ul', items: block.items.map(inlineMarkdown) },
  )
}

export function parseChangelog(text: string): Release[] {
  const releases: Release[] = []
  for (const chunk of text.split(/^## /m).slice(1)) {
    const [heading = '', ...rest] = chunk.split('\n')
    const match = /^\[(\d+\.\d+\.\d+)\]\s+—\s+(\d{4}-\d{2}-\d{2})/.exec(heading)
    if (!match) continue
    // Link definitions at the end of the file are not part of the last release.
    const body = rest.filter((line) => !/^\[[^\]]+\]:\s/.test(line))
    const parts = body.join('\n').split(/^### /m)
    releases.push({
      version: match[1]!,
      date: match[2]!,
      summary: blocks(parts[0]!.split('\n')),
      sections: parts.slice(1).map((part) => {
        const [title = '', ...lines] = part.split('\n')
        return { title: title.trim(), blocks: blocks(lines) }
      }),
    })
  }
  return releases
}
