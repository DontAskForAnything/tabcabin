import text from '../../../../CHANGELOG.md?raw'
import { parseChangelog } from './parse'

/** Every release, newest first, from the repository's CHANGELOG.md. */
export const releases = parseChangelog(text)
