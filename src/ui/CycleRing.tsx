import type { ReactNode } from 'react'

type Props = {
  position: { day: number; length: number } | null
  periodLength: number
  /** fertile window as cycle-day numbers (1-based), if known */
  fertile: { start: number; end: number } | null
  children: ReactNode
}

const R = 108
const C = 2 * Math.PI * R

/** Arc for cycle days [from, to] (1-based, inclusive) on a ring of `len` days. */
function arc(from: number, to: number, len: number) {
  const a = Math.max(0, from - 1) / len
  const b = Math.min(len, to) / len
  return { dasharray: `${(b - a) * C} ${C}`, dashoffset: -a * C }
}

export function CycleRing({ position, periodLength, fertile, children }: Props) {
  const len = position?.length ?? 28
  const label = position ? `Ngày ${position.day} / ${position.length} của chu kỳ` : 'Chưa có dữ liệu chu kỳ'
  const day = position ? Math.min(position.day, len) : 0
  const angle = ((day - 0.5) / len) * 2 * Math.PI - Math.PI / 2
  const period = arc(1, periodLength, len)
  const fert = fertile ? arc(fertile.start, fertile.end, len) : null

  return (
    <div className="ring-wrap">
      <svg className="ring" viewBox="0 0 260 260" role="img" aria-label={label}>
        <g transform="rotate(-90 130 130)">
          <circle className="ring-track" cx="130" cy="130" r={R} />
          {position && <circle className="ring-period" cx="130" cy="130" r={R} strokeDasharray={period.dasharray} strokeDashoffset={period.dashoffset} />}
          {position && fert && <circle className="ring-fertile" cx="130" cy="130" r={R} strokeDasharray={fert.dasharray} strokeDashoffset={fert.dashoffset} />}
        </g>
        {position && (
          <circle className="ring-today" cx={130 + R * Math.cos(angle)} cy={130 + R * Math.sin(angle)} r="11" />
        )}
      </svg>
      <div className="ring-center">{children}</div>
    </div>
  )
}
