import { diffDays, isISODate, type ISODate } from '../domain/dates'

export type Pack = Record<string, string>

export function packPhotos(pack: Pack | undefined): string[] {
  if (!pack) return []
  return Object.keys(pack)
    .filter((k) => k.startsWith('photo:'))
    .sort((a, b) => Number(a.slice(6)) - Number(b.slice(6)))
    .map((k) => pack[k])
}

export function daysMarried(today: ISODate, wedding: string | undefined): number | null {
  if (!wedding || !isISODate(wedding) || today < wedding) return null
  return diffDays(wedding, today) + 1
}

/** Days until the next yearly anniversary of `since`, and which anniversary it is. */
export function nextAnniversary(today: ISODate, since: string | undefined): { days: number; years: number } | null {
  if (!since || !isISODate(since)) return null
  const on = (year: number) => {
    const d = `${year}${since.slice(4)}`
    return isISODate(d) ? d : `${year}-02-28` // Feb 29 in a non-leap year
  }
  const y = Number(today.slice(0, 4))
  const year = on(y) < today ? y + 1 : y
  return { days: diffDays(today, on(year)), years: year - Number(since.slice(0, 4)) }
}
