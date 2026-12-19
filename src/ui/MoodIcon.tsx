import { moodByLabel } from '../domain/mood'

export type Stickers = Record<string, string>

export function MoodIcon({ label, stickers, className = 'mood-icon' }: { label?: string; stickers?: Stickers; className?: string }) {
  const mood = moodByLabel(label)
  if (!mood) return null
  const src = stickers?.[mood.key]
  return src
    ? <img className={className} src={src} alt={mood.label} draggable={false} />
    : <span className={`${className} emoji`} role="img" aria-label={mood.label}>{mood.emoji}</span>
}
