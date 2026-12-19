import { describe, expect, it } from 'vitest'
import { daysMarried, packPhotos } from './content'

describe('pack content', () => {
  it('lists photos in numeric order', () => {
    expect(packPhotos({ 'photo:10': 'c', 'photo:2': 'b', 'photo:1': 'a', hon: 'x' })).toEqual(['a', 'b', 'c'])
  })
  it('no pack → no photos', () => expect(packPhotos(undefined)).toEqual([]))
  it('counts days married including the wedding day as day 1', () => {
    expect(daysMarried('2026-12-19', '2026-10-01')).toBe(80)
    expect(daysMarried('2026-10-01', '2026-10-01')).toBe(1)
  })
  it('returns null before the wedding or without a date', () => {
    expect(daysMarried('2026-09-30', '2026-10-01')).toBeNull()
    expect(daysMarried('2026-09-30', undefined)).toBeNull()
  })
})

import { nextAnniversary } from './content'

describe('nextAnniversary', () => {
  it('counts down to the next yearly anniversary and its year number', () => {
    expect(nextAnniversary('2026-12-19', '2018-12-31')).toEqual({ days: 12, years: 8 })
  })
  it('is 0 on the day', () => {
    expect(nextAnniversary('2026-12-31', '2018-12-31')).toEqual({ days: 0, years: 8 })
  })
  it('rolls to next year after the date', () => {
    expect(nextAnniversary('2027-01-01', '2018-12-31')).toEqual({ days: 364, years: 9 })
  })
  it('null without date', () => expect(nextAnniversary('2026-12-19', undefined)).toBeNull())
})

describe('Feb 29 anniversaries', () => {
  it('celebrates on Feb 28 in non-leap years', () => {
    expect(nextAnniversary('2027-02-28', '2020-02-29')).toEqual({ days: 0, years: 7 })
  })
})
