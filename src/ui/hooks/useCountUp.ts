import { useEffect, useState } from 'react'

// Without matchMedia (very old browsers) skip the animation.
const reduced = () => typeof matchMedia !== 'function' || matchMedia('(prefers-reduced-motion: reduce)').matches

/** Counts a numeric string up from 0 on first show; anything else passes through. */
export function useCountUp(value: string | undefined, ms = 700): string | undefined {
  const target = value !== undefined && /^\d+$/.test(value) ? Number(value) : null
  const [shown, setShown] = useState<number | null>(target === null || reduced() || typeof requestAnimationFrame !== 'function' ? target : 0)
  useEffect(() => {
    if (target === null || reduced() || typeof requestAnimationFrame !== 'function') { setShown(target); return }
    let raf = 0
    const t0 = performance.now()
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / ms)
      setShown(Math.round(target * (1 - (1 - k) ** 3)))
      if (k < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [target, ms])
  return target === null ? value : String(shown ?? target)
}
