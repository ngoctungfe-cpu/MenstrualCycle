import { useState } from 'react'
import { monthGrid, type ISODate } from '../domain/dates'
import type { Prediction } from '../domain/cycles'
import { WEEKDAYS } from './constants'
import { MoodIcon, type Stickers } from './MoodIcon'

export type DayKind = 'period' | 'predicted' | 'fertile' | 'ovulation' | 'today'

export function classifyDay(date: ISODate, logged: Set<ISODate>, pred: Prediction, today: ISODate): DayKind[] {
  const kinds: DayKind[] = []
  if (logged.has(date)) kinds.push('period')
  for (const c of pred.upcoming) {
    if (!logged.has(date) && date >= c.start && date <= c.end && date > today) kinds.push('predicted')
    if (date === c.ovulation) kinds.push('ovulation')
    else if (date >= c.fertileStart && date <= c.fertileEnd) kinds.push('fertile')
  }
  if (date === today) kinds.push('today')
  return kinds
}

type Props = {
  today: ISODate
  logged: Set<ISODate>
  prediction: Prediction
  onSelect: (date: ISODate) => void
  moods?: Map<ISODate, string>
  stickers?: Stickers
}

export function Calendar({ today, logged, prediction, onSelect, moods, stickers }: Props) {
  const [y0, m0] = today.split('-').map(Number)
  const [view, setView] = useState({ year: y0, month0: m0 - 1 })
  const shift = (n: number) =>
    setView(({ year, month0 }) => {
      const t = year * 12 + month0 + n
      return { year: Math.floor(t / 12), month0: t % 12 }
    })
  const cells = monthGrid(view.year, view.month0)
  const monthKey = `${view.year}-${String(view.month0 + 1).padStart(2, '0')}`

  return (
    <section className="calendar" aria-label="Lịch">
      <div className="cal-head">
        <button className="icon-btn" aria-label="Tháng trước" onClick={() => shift(-1)}>‹</button>
        <h2>Tháng {view.month0 + 1}, {view.year}</h2>
        <button className="icon-btn" aria-label="Tháng sau" onClick={() => shift(1)}>›</button>
      </div>
      <div className="cal-grid" role="grid">
        <div role="row" className="cal-row">
          {WEEKDAYS.map((w) => (
            <span key={w} role="columnheader" className="cal-wd">{w}</span>
          ))}
        </div>
        {Array.from({ length: 6 }, (_, r) => (
          <div role="row" className="cal-row" key={r}>
            {cells.slice(r * 7, r * 7 + 7).map((d) => {
              const kinds = classifyDay(d, logged, prediction, today)
              const day = Number(d.slice(8))
              const inMonth = d.startsWith(monthKey)
              return (
                <div role="gridcell" key={d} className="cal-cell">
                  <button
                    className={['day', inMonth ? '' : 'out', ...kinds].join(' ')}
                    aria-label={`${day} tháng ${Number(d.slice(5, 7))}${kinds.includes('period') ? ', có kinh' : ''}`}
                    aria-current={kinds.includes('today') ? 'date' : undefined}
                    onClick={() => onSelect(d)}
                  >
                    {day}
                    {moods?.get(d) && <MoodIcon label={moods.get(d)} stickers={stickers} className="cell-mood" />}
                  </button>
                </div>
              )
            })}
          </div>
        ))}
      </div>
      <ul className="legend">
        <li><i className="sw period" />Có kinh</li>
        <li><i className="sw predicted" />Dự kiến</li>
        <li><i className="sw fertile" />Dễ thụ thai</li>
        <li><i className="sw ovulation" />Rụng trứng</li>
      </ul>
    </section>
  )
}
