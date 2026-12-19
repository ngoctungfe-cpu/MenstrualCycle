import { useEffect, useState } from 'react'
import { db, saveDay, type DayLog, type Flow } from '../db/db'
import type { ISODate } from '../domain/dates'
import { FLOWS, SYMPTOMS } from './constants'
import { MOODS } from '../domain/mood'
import { MoodIcon, type Stickers } from './MoodIcon'

const WEEKDAY_NAMES = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy']

export function formatLongDate(d: ISODate): string {
  const [y, m, day] = d.split('-').map(Number)
  const wd = new Date(Date.UTC(y, m - 1, day)).getUTCDay()
  return `${WEEKDAY_NAMES[wd]}, ${day} tháng ${m}`
}

export function DayEditor({ date, onClose, stickers }: { date: ISODate; onClose: () => void; stickers?: Stickers }) {
  const [log, setLog] = useState<DayLog>({ date, period: false, symptoms: [] })

  useEffect(() => {
    let live = true
    db.days.get(date).then((l) => live && l && setLog(l))
    return () => { live = false }
  }, [date])

  const toggleSymptom = (s: string) =>
    setLog((l) => ({ ...l, symptoms: l.symptoms.includes(s) ? l.symptoms.filter((x) => x !== s) : [...l.symptoms, s] }))

  const save = async () => {
    await saveDay({
      ...log,
      flow: log.period ? log.flow : undefined,
      note: log.note?.trim() || undefined,
    })
    onClose()
  }

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-title" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-grip" aria-hidden />
        <h2 id="sheet-title">{formatLongDate(date)}</h2>

        <label className="switch-row">
          <span>Có kinh</span>
          <button
            role="switch"
            aria-checked={log.period}
            aria-label="Có kinh"
            className="switch"
            onClick={() => setLog((l) => ({ ...l, period: !l.period }))}
          />
        </label>

        {log.period && (
          <fieldset>
            <legend>Lượng máu</legend>
            <div className="chips">
              {(Object.keys(FLOWS) as Flow[]).map((f) => (
                <button key={f} className="chip" aria-pressed={log.flow === f}
                  onClick={() => setLog((l) => ({ ...l, flow: l.flow === f ? undefined : f }))}>
                  {FLOWS[f]}
                </button>
              ))}
            </div>
          </fieldset>
        )}

        <fieldset>
          <legend>Triệu chứng</legend>
          <div className="chips">
            {SYMPTOMS.map((s) => (
              <button key={s} className="chip" aria-pressed={log.symptoms.includes(s)} onClick={() => toggleSymptom(s)}>{s}</button>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend>Tâm trạng</legend>
          <div className="moods">
            {MOODS.map((m) => (
              <button key={m.key} className="mood-btn" aria-pressed={log.mood === m.label} aria-label={m.label}
                onClick={() => setLog((l) => ({ ...l, mood: l.mood === m.label ? undefined : m.label }))}>
                <MoodIcon label={m.label} stickers={stickers} className="mood-btn-img" />
                <span>{m.label}</span>
              </button>
            ))}
          </div>
        </fieldset>

        <label className="note">
          <span>Ghi chú</span>
          <textarea rows={3} value={log.note ?? ''} onChange={(e) => setLog((l) => ({ ...l, note: e.target.value }))} />
        </label>

        <div className="sheet-actions">
          <button className="btn ghost" onClick={onClose}>Đóng</button>
          <button className="btn primary" onClick={save}>Lưu</button>
        </div>
      </div>
    </div>
  )
}
