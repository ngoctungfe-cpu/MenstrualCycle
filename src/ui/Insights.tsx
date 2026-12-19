import type { Period, Prediction } from '../domain/cycles'
import type { ISODate } from '../domain/dates'
import { analyzeCycles, upcomingTodos } from '../domain/insights'
import { moodByKey } from '../domain/mood'
import { MoodIcon, type Stickers } from './MoodIcon'

const dm = (d: ISODate) => { const [, m, day] = d.split('-'); return `${day}/${m}` }

export function Insights({ periods, prediction, today, stickers }: {
  periods: Period[]; prediction: Prediction; today: ISODate; stickers?: Stickers
}) {
  const a = analyzeCycles(periods, today)
  const todos = upcomingTodos(prediction, today)
  return (
    <section className={`insights mood-${a.mood}`} aria-label="Phân tích chu kỳ">
      <div className="insights-head">
        <MoodIcon label={moodByKey(a.mood).label} stickers={stickers} className="insights-sticker" />
        <div>
          <h2>{a.title}</h2>
          {a.avgCycle !== undefined && (
            <p className="insights-stats">
              Trung bình {a.avgCycle} ngày{a.minCycle !== a.maxCycle && ` (từ ${a.minCycle} đến ${a.maxCycle})`}
              {a.avgPeriod !== undefined && `, hành kinh ${a.avgPeriod} ngày`}
            </p>
          )}
        </div>
      </div>
      <ul className="findings">
        {a.findings.map((f) => <li key={f.text} className={`finding ${f.level}`}>{f.text}</li>)}
      </ul>
      {todos.length > 0 && (
        <>
          <h3>Sắp tới nên làm</h3>
          <ul className="todos" aria-label="Sắp tới nên làm">
            {todos.map((t) => <li key={t.date + t.text}><b>{dm(t.date)}</b><span>{t.text}</span></li>)}
          </ul>
        </>
      )}
    </section>
  )
}
