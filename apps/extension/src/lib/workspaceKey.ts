/**
 * Shift with a number key 1–9 goes to that workspace (the plain number keys switch categories).
 * Reads the physical key, because Shift+1 types "!" on most keyboards. Null for anything else.
 */
export function workspaceKey(
  event: Pick<KeyboardEvent, 'code' | 'shiftKey' | 'ctrlKey' | 'metaKey' | 'altKey'>,
): number | null {
  if (!event.shiftKey || event.ctrlKey || event.metaKey || event.altKey) return null
  const match = /^Digit([1-9])$/.exec(event.code)
  return match ? Number(match[1]) : null
}
