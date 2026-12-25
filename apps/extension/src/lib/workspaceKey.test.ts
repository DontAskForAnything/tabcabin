import { describe, expect, it } from 'vitest'
import { workspaceKey } from './workspaceKey'

const key = (
  code: string,
  mods: Partial<Record<'shiftKey' | 'ctrlKey' | 'metaKey' | 'altKey', boolean>> = {},
) => ({
  code,
  shiftKey: false,
  ctrlKey: false,
  metaKey: false,
  altKey: false,
  ...mods,
})

describe('workspaceKey', () => {
  it('reads Shift with a number key, whatever character it types', () => {
    expect(workspaceKey(key('Digit1', { shiftKey: true }))).toBe(1)
    expect(workspaceKey(key('Digit9', { shiftKey: true }))).toBe(9)
  })

  it('leaves plain numbers, 0 and other modifiers alone', () => {
    expect(workspaceKey(key('Digit2'))).toBeNull()
    expect(workspaceKey(key('Digit0', { shiftKey: true }))).toBeNull()
    expect(workspaceKey(key('Digit3', { shiftKey: true, ctrlKey: true }))).toBeNull()
    expect(workspaceKey(key('Digit3', { shiftKey: true, metaKey: true }))).toBeNull()
    expect(workspaceKey(key('KeyA', { shiftKey: true }))).toBeNull()
  })
})
