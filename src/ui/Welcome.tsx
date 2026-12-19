import { useState } from 'react'
import { pickMessage } from '../domain/messages'
import { moodByKey, type MoodKey } from '../domain/mood'
import type { ISODate } from '../domain/dates'
import { MoodIcon, type Stickers } from './MoodIcon'
import { daysMarried, nextAnniversary, packPhotos } from '../pack/content'
import { useEffect } from 'react'

export const TITLE = 'Vợ iu của Tùng'

/** A line for an anniversary within the next 30 days (meeting or wedding). */
function upcomingAnniversary(today: ISODate, pack?: Stickers): string | null {
  const items = [
    { a: nextAnniversary(today, pack?.['meta:met']), what: 'quen nhau' },
    { a: nextAnniversary(today, pack?.['meta:wedding']), what: 'ngày cưới' },
  ].filter((x) => x.a && x.a.years > 0 && x.a.days <= 30)
  items.sort((x, y) => x.a!.days - y.a!.days)
  const first = items[0]
  if (!first) return null
  const { days, years } = first.a!
  return days === 0
    ? `Hôm nay là kỷ niệm ${years} năm ${first.what} 🎉`
    : `Còn ${days} ngày nữa là kỷ niệm ${years} năm ${first.what} 🎉`
}

type Props = {
  mood: MoodKey
  today: ISODate
  stickers?: Stickers
  onEnter: () => void
  onUnlock: (pass: string) => Promise<void>
}

export function Welcome({ mood, today, stickers, onEnter, onUnlock }: Props) {
  const [pass, setPass] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const photos = packPhotos(stickers)
  const married = daysMarried(today, stickers?.['meta:wedding'])
  const together = daysMarried(today, stickers?.['meta:met'])
  const anniversary = upcomingAnniversary(today, stickers)
  const [slide, setSlide] = useState(0)
  useEffect(() => {
    if (photos.length < 2) return
    const t = setInterval(() => setSlide((i) => (i + 1) % photos.length), 4500)
    return () => clearInterval(t)
  }, [photos.length])

  const unlock = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      await onUnlock(pass)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className={`welcome mood-${mood}${photos.length ? ' has-photos' : ''}`}>
      {photos.length > 0 && (
        <div className="slideshow" aria-hidden={false}>
          {photos.map((src, i) =>
            // Keep only the current and next photo decoded to spare iPhone memory.
            i === slide || i === (slide + 1) % photos.length ? (
              <img key={i} src={src} alt={`Ảnh kỷ niệm ${i + 1}`} className={i === slide ? 'on' : ''} draggable={false} />
            ) : null,
          )}
        </div>
      )}
      <div className="welcome-sticker">
        <MoodIcon label={moodByKey(mood).label} stickers={stickers} className="welcome-img" />
      </div>
      <h1 className="welcome-title">{TITLE}</h1>
      {(together || married) && (
        <div className="welcome-counters">
          {together && <p className="welcome-married">Bên nhau {together.toLocaleString('vi-VN')} ngày ❤️</p>}
          {married && <p className="welcome-married">Cưới được {married.toLocaleString('vi-VN')} ngày 💍</p>}
        </div>
      )}
      {anniversary && <p className="welcome-anniv">{anniversary}</p>}
      <p className="welcome-msg">{pickMessage(mood, today)}</p>

      {!stickers && (
        <form className="unlock" onSubmit={unlock}>
          <label htmlFor="pass">Mật mã</label>
          <p className="hint">Nhập một lần để mở bộ sticker riêng của hai đứa.</p>
          <div className="unlock-row">
            <input id="pass" autoComplete="off" value={pass}
              onChange={(e) => setPass(e.target.value)} placeholder="Mật mã" />
            <button className="btn ghost" type="submit" disabled={busy || !pass}>Mở sticker</button>
          </div>
          {error && <p role="alert" className="error">{error}</p>}
        </form>
      )}

      <button className="btn primary wide welcome-go" onClick={onEnter}>Vào thôi</button>
    </div>
  )
}
