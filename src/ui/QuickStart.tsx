import { useState } from 'react'
import { db } from '../db/db'
import { addDays, type ISODate } from '../domain/dates'

const LENGTHS = [3, 4, 5, 6, 7]

export function QuickStart({ today, onDone }: { today: ISODate; onDone: () => void }) {
  const [start, setStart] = useState(addDays(today, -14))
  const [length, setLength] = useState(5)
  const [error, setError] = useState('')

  const save = async () => {
    if (!start) {
      setError('Chọn ngày bắt đầu nhé')
      return
    }
    if (start > today) {
      setError('Chọn một ngày trong quá khứ nhé')
      return
    }
    const days = Array.from({ length }, (_, i) => addDays(start, i)).filter((d) => d <= today)
    await db.days.bulkPut(days.map((date) => ({ date, period: true, symptoms: [] })))
    onDone()
  }

  return (
    <div className="page quickstart">
      <h1>Bắt đầu nhanh</h1>
      <p className="hint">Cho app biết kỳ kinh gần nhất để dự đoán kỳ tới. Sau này vẫn sửa được trên lịch.</p>
      <label className="field">
        <span>Ngày bắt đầu kỳ gần nhất</span>
        <input type="date" value={start} max={today} onChange={(e) => setStart(e.target.value)} />
      </label>
      <fieldset>
        <legend>Thường kéo dài</legend>
        <div className="chips">
          {LENGTHS.map((n) => (
            <button key={n} className="chip" aria-pressed={length === n} onClick={() => setLength(n)}>{n} ngày</button>
          ))}
        </div>
      </fieldset>
      {error && <p role="alert" className="error">{error}</p>}
      <div className="sheet-actions">
        <button className="btn ghost" onClick={onDone}>Để sau</button>
        <button className="btn primary" onClick={save}>Lưu và bắt đầu</button>
      </div>
    </div>
  )
}
