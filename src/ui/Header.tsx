import type { CycleStatus, Prediction } from '../domain/cycles'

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

export function Header({ status, prediction }: { status: CycleStatus; prediction: Prediction }) {
  const p = parts(status)
  const soon = status.kind === 'countdown' && status.days >= 1 && status.days <= 2
  return (
    <header className={`hero hero-${status.kind}`}>
      <h1>
        <span className="hero-pre">{p.pre}</span>{' '}
        {p.big && <><span className="hero-big">{p.big}</span>{' '}</>}
        <span className="hero-post">{p.post}</span>
      </h1>
      {status.kind !== 'none' && (
        <p className="hero-sub">
          Chu kỳ trung bình {prediction.avgCycle} ngày, hành kinh {prediction.avgPeriod} ngày
        </p>
      )}
      {soon && <p role="status" className="banner">Còn {status.days} ngày đến kỳ. Chuẩn bị sẵn băng vệ sinh nhé.</p>}
    </header>
  )
}
