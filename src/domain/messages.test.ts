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

describe('pickMessage with taps', () => {
  it('moves to the next message on each tap and wraps around', () => {
    const list = MESSAGES.hon
    const first = pickMessage('hon', '2026-12-19')
    const i = list.indexOf(first)
    expect(pickMessage('hon', '2026-12-19', 1)).toBe(list[(i + 1) % list.length])
    expect(pickMessage('hon', '2026-12-19', list.length)).toBe(first)
  })
})
