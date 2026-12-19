import { describe, expect, it } from 'vitest'
import { MESSAGES, pickMessage } from './messages'
import { MOODS } from './mood'

describe('pickMessage', () => {
  it('has messages for every mood', () => {
    for (const m of MOODS) expect(MESSAGES[m.key].length).toBeGreaterThan(0)
  })
  it('is stable for the same day', () => {
    expect(pickMessage('hon', '2026-12-19')).toBe(pickMessage('hon', '2026-12-19'))
  })
  it('returns a message from the mood list', () => {
    expect(MESSAGES['nu-hoang']).toContain(pickMessage('nu-hoang', '2026-12-20'))
  })
})
