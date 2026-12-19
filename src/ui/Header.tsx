import { useState } from 'react'
import type { CycleStatus, Prediction } from '../domain/cycles'
import type { ISODate } from '../domain/dates'
import { pickMessage } from '../domain/messages'
import { moodByKey, type MoodKey } from '../domain/mood'
import { CycleRing } from './CycleRing'
import { MoodIcon, type Stickers } from './MoodIcon'
import { HeartBurst } from './HeartBurst'
import { useCountUp } from './hooks/useCountUp'

type Parts = { pre: string; big?: string; post: string }

function parts(s: CycleStatus): Parts {
  switch (s.kind) {
    case 'inPeriod':
      return { pre: 'Ngày thứ', big: String(s.day), post: 'của kỳ kinh' }
    case 'countdown':
      return s.days === 0
        ? { pre: 'Kỳ kinh dự kiến', post: 'bắt đầu hôm nay' }
        : { pre: 'Còn', big: String(s.days), post: 'ngày đến kỳ tiếp theo' }
    case 'late':
      return { pre: 'Trễ', big: String(s.days), post: 'ngày so với dự kiến' }
    case 'none':
      return { pre: 'Chạm vào một ngày để ghi kỳ kinh', post: '' }
  }
}

type Props = {
  status: CycleStatus
  prediction: Prediction
  today?: ISODate
  mood?: MoodKey
  stickers?: Stickers
  position?: { day: number; length: number } | null
  fertile?: { start: number; end: number } | null
}

export function Header({ status, prediction, today, mood = 'hon', stickers, position = null, fertile = null }: Props) {
  const p = parts(status)
  const [taps, setTaps] = useState(0)
  const big = useCountUp(p.big)
  const soon = status.kind === 'countdown' && status.days >= 1 && status.days <= 2
  return (
    <header className={`hero hero-${status.kind}`}>
      <CycleRing position={position} periodLength={prediction.avgPeriod} fertile={fertile}>
        <h1>
          <span className="hero-pre">{p.pre}</span>{' '}
          {p.big && <><span className="hero-big">{big}</span>{' '}</>}
          <span className="hero-post">{p.post}</span>
        </h1>
      </CycleRing>
      <button type="button" className="hero-mascot" aria-label="Chạm vào sticker" onClick={() => setTaps((t) => t + 1)}>
        <span className={`mascot-bob${taps ? ' boing' : ''}`} key={taps}>
          <MoodIcon label={moodByKey(mood).label} stickers={stickers} className="mascot-img" />
        </span>
        <HeartBurst burstKey={taps} />
      </button>
      {today && <p className="hero-msg" key={taps} aria-live="polite">{pickMessage(mood, today, taps)}</p>}
      {status.kind !== 'none' && (
        <p className="hero-sub">
          Chu kỳ trung bình {prediction.avgCycle} ngày, hành kinh {prediction.avgPeriod} ngày
        </p>
      )}
      {soon && <p role="status" className="banner">Còn {status.days} ngày đến kỳ. Chuẩn bị sẵn băng vệ sinh nhé.</p>}
    </header>
  )
}
