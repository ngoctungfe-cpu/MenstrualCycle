import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import { removePeriod, savePeriod } from '../db/periods'
import { DEFAULT_CYCLE, findPeriods } from '../domain/cycles'
import { addDays, type ISODate } from '../domain/dates'
import { periodRange } from '../domain/insights'
import { HeartBurst } from './HeartBurst'

const LENGTHS = [3, 4, 5, 6, 7, 8]
const dmy = (d: ISODate) => d.split('-').reverse().join('/')

export function PeriodSheet({ today, onClose }: { today: ISODate; onClose: () => void }) {
  const days = useLiveQuery(() => db.days.filter((d) => d.period).toArray(), [])
  const periods = findPeriods((days ?? []).map((d) => d.date)).reverse()
  const [start, setStart] = useState(today)
  const [length, setLength] = useState(5)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [saves, setSaves] = useState(0)
  const [confirming, setConfirming] = useState<ISODate | null>(null)

  const save = async () => {
    setError('')
    setNotice('')
    if (!start) return setError('Chọn ngày bắt đầu nhé')
    if (start > today) return setError('Chọn ngày từ hôm nay trở về trước nhé')
    await savePeriod(periodRange(start, length, today))
    setNotice(`Đã ghi kỳ ${dmy(start)}. Ghi tiếp tháng trước nếu nhớ nha.`)
    setStart(addDays(start, -DEFAULT_CYCLE))
    setSaves((n) => n + 1)
  }

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet period-sheet" role="dialog" aria-modal="true" aria-labelledby="period-title" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-grip" aria-hidden />
        <h2 id="period-title">Ghi kỳ kinh</h2>
        <p className="hint">Chọn ngày bắt đầu và số ngày, app sẽ đánh dấu cả kỳ. Ghi càng nhiều tháng cũ, phân tích càng chuẩn.</p>
        <label className="field">
          <span>Ngày bắt đầu</span>
          <input type="date" value={start} max={today} onChange={(e) => { setStart(e.target.value); setError('') }} />
        </label>
        <fieldset>
          <legend>Kéo dài</legend>
          <div className="chips">
            {LENGTHS.map((n) => (
              <button key={n} className="chip" aria-pressed={length === n} onClick={() => setLength(n)}>{n} ngày</button>
            ))}
          </div>
        </fieldset>
        {error && <p role="alert" className="error">{error}</p>}
        {notice && <p className="notice">{notice}</p>}
        <div className="sheet-actions">
          <button className="btn ghost" onClick={onClose}>Xong</button>
          <button className="btn primary burst-host" onClick={save}>Lưu kỳ này<HeartBurst burstKey={saves} /></button>
        </div>

        {periods.length > 0 && (
          <>
            <h3 className="period-list-title">Các kỳ đã ghi</h3>
            <ul className="period-list" aria-label="Các kỳ đã ghi">
              {periods.map((p) => (
                <li key={p.start}>
                  <span>{dmy(p.start)} <small>· {p.length} ngày, đến {dmy(p.end).slice(0, 5)}</small></span>
                  {confirming === p.start ? (
                    <button className="link-btn" aria-label={`Chắc chắn xoá kỳ ${dmy(p.start)}`}
                      onClick={async () => { await removePeriod(p); setConfirming(null) }}>Chắc chưa?</button>
                  ) : (
                    <button className="link-btn" aria-label={`Xoá kỳ ${dmy(p.start)}`} onClick={() => setConfirming(p.start)}>Xoá</button>
                  )}
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  )
}
