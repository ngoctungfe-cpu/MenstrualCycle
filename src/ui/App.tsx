import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import { cycleStatus, findPeriods, predict } from '../domain/cycles'
import { todayISO, type ISODate } from '../domain/dates'
import { Calendar } from './Calendar'
import { DayEditor } from './DayEditor'
import { Header } from './Header'

export function App() {
  const today = todayISO()
  const days = useLiveQuery(() => db.days.toArray(), [])
  const [editing, setEditing] = useState<ISODate | null>(null)

  const { logged, prediction, status } = useMemo(() => {
    const periodDays = (days ?? []).filter((d) => d.period).map((d) => d.date)
    const periods = findPeriods(periodDays)
    const prediction = predict(periods, { today })
    return { logged: new Set(periodDays), prediction, status: cycleStatus(today, periods, prediction) }
  }, [days, today])

  if (!days) return null

  return (
    <div className="app">
      <div className="topbar">
        <span className="brand">Chu Kỳ</span>
      </div>
      <Header status={status} prediction={prediction} />
      <Calendar today={today} logged={logged} prediction={prediction} onSelect={setEditing} />
      <div className="dock">
        <button className="btn primary wide" onClick={() => setEditing(today)}>Ghi hôm nay</button>
      </div>
      {editing && <DayEditor date={editing} onClose={() => setEditing(null)} />}
    </div>
  )
}
