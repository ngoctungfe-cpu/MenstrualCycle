const HEARTS = ['💗', '💕', '💖', '❤️', '💞', '💓', '💘']

/** A short burst of floating hearts. Change `burstKey` to play it again. */
export function HeartBurst({ burstKey, count = 7 }: { burstKey: number; count?: number }) {
  if (!burstKey) return null
  return (
    <span className="heart-burst" aria-hidden key={burstKey}>
      {Array.from({ length: count }, (_, i) => (
        <span key={i} className="heart" style={{
          '--dx': `${Math.round((i - (count - 1) / 2) * 22 + (Math.random() * 16 - 8))}px`,
          '--delay': `${i * 40}ms`,
          '--spin': `${Math.round(Math.random() * 40 - 20)}deg`,
        } as React.CSSProperties}>{HEARTS[i % HEARTS.length]}</span>
      ))}
    </span>
  )
}
