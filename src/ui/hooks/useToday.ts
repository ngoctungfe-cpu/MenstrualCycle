import { useEffect, useState } from 'react'
import { todayISO, type ISODate } from '../../domain/dates'

/** Current local date that updates at midnight and when the app is resumed. */
export function useToday(): ISODate {
  const [today, setToday] = useState(todayISO)
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>
    const schedule = () => {
      const now = new Date()
      const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 1)
      timer = setTimeout(() => { setToday(todayISO()); schedule() }, next.getTime() - now.getTime())
    }
    const onVisible = () => {
      if (document.visibilityState !== 'hidden') {
        setToday(todayISO())
        clearTimeout(timer)
        schedule()
      }
    }
    schedule()
    document.addEventListener('visibilitychange', onVisible)
    return () => { clearTimeout(timer); document.removeEventListener('visibilitychange', onVisible) }
  }, [])
  return today
}
