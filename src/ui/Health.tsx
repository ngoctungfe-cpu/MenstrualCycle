import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, getSettings, saveWeight, updateSettings } from '../db/db'
import { addDays, type ISODate } from '../domain/dates'
import {
  ACTIVITIES, bmi, bmiBand, dailyEnergy, dailyWaterMl, foodTips, weightTrend,
  type Activity, type Phase, type WeighIn,
} from '../domain/health'
import { moodByKey, type MoodKey } from '../domain/mood'
import { MoodIcon, type Stickers } from './MoodIcon'

const Sticker = ({ mood, stickers, className }: { mood: MoodKey; stickers?: Stickers; className?: string }) =>
  <MoodIcon label={moodByKey(mood).label} stickers={stickers} className={className} />

const num = (s: string) => Number(s.replace(',', '.'))
const vi = (n: number) => n.toLocaleString('vi-VN', { maximumFractionDigits: 1 })
const liters = (ml: number) => vi(ml / 1000)

function WeightChart({ weights, today }: { weights: WeighIn[]; today: ISODate }) {
  const from = addDays(today, -90)
  const pts = weights.filter((w) => w.date >= from && w.date <= today)
  if (pts.length < 2) return null
  const kgs = pts.map((p) => p.kg)
  const lo = Math.min(...kgs) - 0.5
  const hi = Math.max(...kgs) + 0.5
  const W = 300
  const H = 90
  const x = (d: ISODate) => ((Date.parse(d) - Date.parse(from)) / (Date.parse(today) - Date.parse(from))) * W
  const y = (kg: number) => H - ((kg - lo) / (hi - lo)) * H
  const line = pts.map((p) => `${x(p.date).toFixed(1)},${y(p.kg).toFixed(1)}`).join(' ')
  const last = pts[pts.length - 1]
  return (
    <svg className="weight-chart" viewBox={`-6 -6 ${W + 12} ${H + 12}`} role="img" aria-label="Biểu đồ cân nặng 90 ngày">
      <polyline points={line} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={x(last.date)} cy={y(last.kg)} r="5" fill="var(--blood)" />
    </svg>
  )
}

export function Health({ today, phase, stickers, onClose }: {
  today: ISODate; phase: Phase; stickers?: Stickers; onClose: () => void
}) {
  const settings = useLiveQuery(() => getSettings(), [])
  const weights = useLiveQuery(() => db.weights.orderBy('date').toArray(), [])
  const [height, setHeight] = useState('')
  const [birth, setBirth] = useState('')
  const [activity, setActivity] = useState<Activity>('it')
  const [kg, setKg] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [filled, setFilled] = useState(false)

  useEffect(() => {
    if (!settings || filled) return
    setHeight(settings.heightCm ? String(settings.heightCm) : '')
    setBirth(settings.birthYear ? String(settings.birthYear) : '')
    setActivity(settings.activity ?? 'it')
    setFilled(true)
  }, [settings, filled])

  if (!settings || !weights) return null

  const year = Number(today.slice(0, 4))
  const save = async () => {
    setError('')
    setNotice('')
    const h = num(height)
    const b = num(birth)
    if (height && !(h >= 100 && h <= 220)) return setError('Chiều cao chưa hợp lệ')
    if (birth && !(Number.isInteger(b) && b >= year - 90 && b <= year - 10)) return setError('Năm sinh chưa hợp lệ')
    try {
      if (kg) await saveWeight(today, num(kg))
    } catch (e) {
      return setError((e as Error).message)
    }
    await updateSettings({ heightCm: height ? h : undefined, birthYear: birth ? b : undefined, activity })
    setKg('')
    setNotice('Đã lưu 💕')
  }

  const latest = weights.filter((w) => w.date <= today).at(-1)
  const hide = !!settings.hideWeight
  const value = latest && settings.heightCm ? bmi(latest.kg, settings.heightCm) : null
  const band = value !== null ? bmiBand(value) : null
  const energy = latest && settings.heightCm && settings.birthYear
    ? dailyEnergy({ kg: latest.kg, cm: settings.heightCm, age: year - settings.birthYear, activity: settings.activity ?? 'it' })
    : null
  const trend = weightTrend(weights, today)
  const tips = foodTips(phase)

  return (
    <div className={`page health mood-${band?.mood ?? tips.mood}`}>
      <div className="topbar">
        <button className="icon-btn" aria-label="Quay lại" onClick={onClose}>‹</button>
        <span className="brand">Sức khoẻ</span>
        <span style={{ width: 44 }} />
      </div>

      {band && latest ? (
        <section className="health-card" aria-label="Thể trạng">
          <Sticker mood={band.mood} stickers={stickers} className="health-sticker" />
          <div className="health-band">
            <h2>{band.label}</h2>
            {!hide && <p className="health-bmi">BMI <strong>{vi(value!)}</strong></p>}
            <p>{band.message}</p>
          </div>
          {!hide && (
            <dl className="health-stats">
              <div><dt>Cân nặng</dt><dd>{vi(latest.kg)} kg{trend !== null && trend !== 0 && <small> ({trend > 0 ? '+' : ''}{vi(trend)} kg/30 ngày)</small>}</dd></div>
              {energy && <div><dt>Năng lượng</dt><dd>khoảng {energy} kcal/ngày</dd></div>}
              <div><dt>Nước</dt><dd>khoảng {liters(dailyWaterMl(latest.kg))} lít/ngày</dd></div>
            </dl>
          )}
          {!hide && <WeightChart weights={weights} today={today} />}
        </section>
      ) : (
        <p className="hint health-empty">Nhập chiều cao và cân nặng để xem thể trạng của vợ nha 💕</p>
      )}

      <section className="group tips" aria-label="Ăn gì hôm nay">
        <div className="tips-head">
          <Sticker mood={tips.mood} stickers={stickers} className="tips-sticker" />
          <div>
            <h2>Ăn gì hôm nay</h2>
            <p className="tips-phase">{tips.title}</p>
          </div>
        </div>
        <ul>{tips.tips.map((t) => <li key={t}>{t}</li>)}</ul>
        {tips.waterNote && (
          <p className="hint">Mấy ngày này cân có thể tăng 1–2 kg do cơ thể giữ nước. Bình thường thôi, qua kỳ là hết.</p>
        )}
      </section>

      <section className="group">
        <h2>Cập nhật</h2>
        <label className="field"><span>Cân nặng hôm nay (kg)</span>
          <input inputMode="decimal" value={kg} onChange={(e) => setKg(e.target.value)}
            placeholder={latest && !hide ? vi(latest.kg) : ''} /></label>
        <label className="field"><span>Chiều cao (cm)</span>
          <input inputMode="numeric" value={height} onChange={(e) => setHeight(e.target.value)} /></label>
        <label className="field"><span>Năm sinh</span>
          <input inputMode="numeric" value={birth} onChange={(e) => setBirth(e.target.value)} /></label>
        <div className="chips" role="group" aria-label="Mức vận động">
          {ACTIVITIES.map((a) => (
            <button key={a.key} type="button" className="chip" aria-pressed={activity === a.key}
              onClick={() => setActivity(a.key)}>{a.label}</button>
          ))}
        </div>
        {error && <p className="error" role="alert">{error}</p>}
        {notice && <p className="notice">{notice}</p>}
        <button className="btn primary wide save" onClick={save}>Lưu</button>
        <div className="switch-row hide-row">
          <span>Ẩn số cân</span>
          <button role="switch" aria-checked={hide} aria-label="Ẩn số cân" className="switch"
            onClick={() => { updateSettings({ hideWeight: !hide }).catch(() => setError('Không lưu được. Hãy thử lại.')) }} />
        </div>
      </section>

      <p className="hint disclaimer">Các con số chỉ là ước lượng để tham khảo, không thay lời khuyên của bác sĩ.</p>
    </div>
  )
}
